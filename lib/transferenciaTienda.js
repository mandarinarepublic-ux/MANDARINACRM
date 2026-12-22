// lib/transferenciaTienda.js — Reglas de la transferencia dentro de la tienda (12-nov-2026).
// Puro (sin red, sin '@/'). Spec: docs/superpowers/specs/2026-11-12-transferencia-en-tienda-design.md
//
// El cliente sube el comprobante en el recuadro → el pedido entra al CRM RETENIDO
// (PENDIENTE_FABRICA) con un pago TRANSFERENCIA en PENDIENTE. Solo un ADMIN lo
// confirma (→ producción) o lo rechaza (→ cancelado).

import { cuentaPorId, tiendaPago } from './cuentasBancarias.js'
import { normalizarCelular, tallaYColor } from './shopifyPedido.js'
import { areaWeb } from './areaAutomatica.js'
import { fichaDesdeCompra, textoFicha } from './fichaPedidoWeb.js'
import { plegarToppings, camposPersonalizados, hayPersonalizado, AVISO_BOCETO } from './personalizadoWeb.js'

/** Etiqueta del pedido de Shopify creado al confirmar: el webhook NO lo vuelve a crear. */
export const ETIQUETA_TRANSFERENCIA = 'transferencia-tienda'

/** Estados a los que un pedido NO puede pasar mientras la transferencia no esté confirmada. */
export const ESTADOS_QUE_EXIGEN_PAGO = new Set(['EN_FABRICA', 'DESPACHO', 'COMPLETADO', 'ENTREGADO'])

// Los pagos llegan en tres formas: Postgres (tipo/estado), la hoja y el pedido
// armado por lib/db/pedidos (TIPO_PAGO/ESTADO_PAGO).
const campo = (p, k) => {
  const K = k.toUpperCase()
  return String(p?.[k] ?? p?.[K] ?? p?.[`${K}_PAGO`] ?? '').toUpperCase()
}

/** ¿Hay una transferencia esperando que un ADMIN la confirme? */
export function transferenciaSinConfirmar(pagos) {
  return (Array.isArray(pagos) ? pagos : []).some(
    (p) => campo(p, 'tipo') === 'TRANSFERENCIA' && campo(p, 'estado') === 'PENDIENTE',
  )
}

/**
 * ¿Este pago suma al abonado? Todo cuenta como siempre, MENOS la transferencia
 * sin confirmar o rechazada (LINK_PAGO pendiente sigue contando: no se mueven
 * los números de cobranza que ya existen).
 */
export function cuentaComoAbono(pago) {
  if (campo(pago, 'tipo') !== 'TRANSFERENCIA') return true
  return !['PENDIENTE', 'RECHAZADO'].includes(campo(pago, 'estado'))
}

/**
 * 💳 Etiqueta del pedido de Shopify pagado con TARJETA cuyo pedido del CRM YA se
 * creó desde la compra (30-nov-2026): el webhook tampoco lo vuelve a crear.
 * Sin esta etiqueta (el CRM falló al crearlo) el webhook es el respaldo.
 */
export const ETIQUETA_PEDIDO_CRM = 'pedido-en-crm'

const etiquetasDe = (order) =>
  (Array.isArray(order?.tags) ? order.tags : String(order?.tags || '').split(','))
    .map((t) => String(t).trim().toLowerCase())

/** ¿El pedido de Shopify (webhook REST) trae nuestra etiqueta de transferencia? */
export function tieneEtiquetaTransferencia(order) {
  return etiquetasDe(order).includes(ETIQUETA_TRANSFERENCIA)
}

/** ¿El CRM ya tiene este pedido (transferencia o tarjeta de la tienda)? */
export function crmYaLoTiene(order) {
  const e = etiquetasDe(order)
  return e.includes(ETIQUETA_TRANSFERENCIA) || e.includes(ETIQUETA_PEDIDO_CRM)
}

/** Un atributo del pedido (note_attributes del webhook REST), por nombre. */
export function atributoDe(order, nombre) {
  const a = (order?.note_attributes || []).find((x) => String(x?.name || '').trim() === nombre)
  return a ? String(a.value ?? '').trim() : ''
}

export const idAvisoTransferencia = (checkoutId) => `transferencia_${checkoutId}`
export const idAvisoConfirmacion = (pagoId, accion) => `transferencia_${accion}_${pagoId}`

const dinero = (cent) => `$${(Number(cent || 0) / 100).toFixed(2)}`

/** El aviso INTERNO que ve el vendedor en el chat, junto a la foto del comprobante. */
export function textoAvisoTransferencia(c, { pedidoId } = {}) {
  // 30-nov-2026: la FICHA completa (fecha, prendas con foto, descuentos, envío,
  // cliente), igual que los demás avisos de la web. Ver lib/fichaPedidoWeb.js.
  const cuenta = cuentaPorId(c?.banco, c?.tienda)
  const banco = cuenta ? `${cuenta.banco} (${cuenta.numero ? `${cuenta.tipo} ${cuenta.numero}` : 'QR'})` : (c?.banco || '-')
  return textoFicha(fichaDesdeCompra(c, {
    titulo: '🏦 TRANSFERENCIA DESDE LA TIENDA WEB — comprobante adjunto',
    pedidoId: pedidoId || '(no se pudo crear, cargarlo a mano)',
    shopify: 'se crea al confirmar el pago',
    pago: `Transferencia · ${banco}`,
    estadoPago: '⏳ sin confirmar',
    pie: ['⚠️ Verifica en el banco que la plata entró. Un ADMIN confirma o rechaza en el CRM (sección Pagos del pedido).'],
  }))
}

/**
 * Lo común a los dos pagos de la tienda (transferencia y tarjeta): cliente con
 * su cédula REAL, prendas con el precio YA DESCONTADO (`calculo.lineas[].centavos`
 * es lo que Shopify cobró por esa línea) y la dirección.
 * Las líneas de Shopify (`calculo.lineas`) vienen en el MISMO orden que `lineas`.
 */
export function basePedidoTienda(c) {
  const cli = c?.cliente || {}
  const dir = c?.direccion || {}
  const calc = c?.calculo || {}
  // Cada estampado/bordado de «Personaliza» es una línea aparte: se suma a su prenda.
  const lineas = plegarToppings((c?.lineas || []).map((l, i) => ({
    ...(calc.lineas?.[i] || {}), variantId: l.variantId, props: l.props || null,
    cantidad: parseInt(l.cantidad || calc.lineas?.[i]?.cantidad || 1, 10),
  })))
  const items = lineas.map((li) => {
    const cantidad = li.cantidad
    const { talla, color } = tallaYColor(li.variante)
    return {
      productoNombre: li.titulo || `Variante ${li.variantId}`,
      talla, color,
      cantidad,
      precioUnit: Math.round(Number(li.centavos || 0) / cantidad) / 100,
      area: areaWeb(li.titulo),
      esPersonalizado: false,
      shopifyVariantId: String(li.variantId || ''),
      imagenShopify: li.imagen || '',
      ...camposPersonalizados(li),
    }
  })
  const totalPrendas = Math.round(items.reduce((s, it) => s + it.precioUnit * it.cantidad, 0) * 100) / 100
  const direccion = [dir.direccion, [dir.referencia, dir.provincia].filter(Boolean).join(' · ')]
    .map((x) => String(x || '').trim()).filter(Boolean).join('\n')
  return {
    totalPrendas,
    payload: {
      tiendaId: tiendaPago(c?.tienda),
      cliente: {
        nombre: [cli.nombre, cli.apellido].filter(Boolean).join(' ') || 'Cliente web',
        cedula: String(cli.cedula || ''),
        celular: normalizarCelular(cli.celular),
        email: cli.email || '',
        ciudad: dir.ciudad || '',
        direccion,
      },
      items,
      emitirFactura: false,
      direccionTexto: direccion,
      ciudadPedido: dir.ciudad || '',
    },
  }
}

/**
 * Lo que se le manda a /api/pedidos (como TIENDA WEB) cuando el cliente sube el
 * comprobante: el pedido RETENIDO hasta que un ADMIN confirme.
 */
export function payloadPedidoTransferencia(c, fotoUrl) {
  const cuenta = cuentaPorId(c?.banco, c?.tienda)
  const { totalPrendas, payload } = basePedidoTienda(c)
  return {
    ...payload,
    pagos: [{
      tipo: 'TRANSFERENCIA',
      monto: totalPrendas,
      fotoComprobante: fotoUrl || '',
      notas: `Transferencia ${cuenta?.banco || c?.banco || ''} · tienda web (compra ${c?.id}, total cobrado ${dinero(c?.total_centavos)}) · SIN CONFIRMAR`,
    }],
    notasVendedor: [
      `Transferencia desde la tienda web (compra ${c?.id}). ⏳ Retenido hasta que un ADMIN confirme el pago.`,
      hayPersonalizado(c?.lineas) ? AVISO_BOCETO : '',
    ].filter(Boolean).join('\n'),
    retenerTransferencia: true,
  }
}

/**
 * 💳 Pagado con TARJETA en la tienda (30-nov-2026). El CRM lo crea directo desde
 * la compra, sin esperar al webhook de Shopify (que perdía descuento, envío y
 * cédula). El pago es LO COBRADO por Payphone, envío incluido: el abono puede
 * pasar el total de prendas (mismo criterio que un vendedor que cobra el flete).
 * Tipo LINK_PAGO + estado PAGADO: cobro electrónico con tarjeta, ya cobrado.
 */
export function payloadPedidoTarjeta(c, pago = {}) {
  const { payload } = basePedidoTienda(c)
  const envio = Number(c?.calculo?.envio?.centavos || 0)
  return {
    ...payload,
    pagos: [{
      tipo: 'LINK_PAGO',
      estado: 'PAGADO',
      monto: Math.round(Number(c?.total_centavos || 0)) / 100,
      notas: [
        `Tarjeta en la tienda web · Payphone #${pago.transactionId || '-'} (autorización ${pago.authorizationCode || '-'})`,
        pago.cardBrand ? `${pago.cardBrand} ****${pago.lastDigits || ''}` : '',
        envio ? `incluye envío ${dinero(envio)}` : '',
        `compra ${c?.id}`,
      ].filter(Boolean).join(' · '),
    }],
    notasVendedor: [
      `Pagado con tarjeta en la tienda web (compra ${c?.id}, Payphone #${pago.transactionId || '-'}).`,
      hayPersonalizado(c?.lineas) ? AVISO_BOCETO : '',
    ].filter(Boolean).join('\n'),
  }
}
