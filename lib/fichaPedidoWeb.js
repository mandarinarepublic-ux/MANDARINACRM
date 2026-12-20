// lib/fichaPedidoWeb.js — La FICHA completa de un pedido de la tienda web para el
// aviso INTERNO del inbox (30-nov-2026). Puro: sin red, sin base, sin '@/'.
//
// Rodrigo: «no solo la foto del comprobante: toda la información de Shopify del
// pedido, con fotos de los productos y la fecha en que se hizo». Una sola forma
// para los tres avisos (transferencia, pagado con tarjeta, pendiente de pago),
// armada desde la COMPRA de la pasarela o desde el pedido de SHOPIFY (webhook).
//
// 🖼 Las prendas con foto van en una línea `🖼 <texto> | <url>`: el inbox la
// dibuja como miniatura (components/Components.jsx → AvisoInterno). Un inbox sin
// ese cambio la muestra como texto con el enlace: nada se rompe.

import { tallaYColor } from './shopifyPedido.js'
import { plegarToppings, limpiarProps, detalleInbox, hayPersonalizado, AVISO_BOCETO } from './personalizadoWeb.js'

export const PREFIJO_FOTO = '🖼 '

const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
const dinero = (n) => `$${num(n).toFixed(2)}`
// ☠️ TODO lo que escribe el cliente pasa por acá: sin saltos de línea no puede
// fabricar una línea falsa en el aviso («✅ Ya está pagado», una foto, un ⚠️).
const limpio = (v) => String(v ?? '').replace(/[\s\u2028\u2029]+/g, ' ').trim()
// Una URL sin espacios ni «|» (separador de la línea de foto).
const urlSegura = (u) => (/^https:\/\/[^\s|]+$/.test(String(u || '')) ? String(u) : '')

/** Fecha y hora en Ecuador: «lun, 30 nov 2026, 07:22». */
export function fechaEcuador(iso) {
  const d = new Date(iso || '')
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('es-EC', {
    timeZone: 'America/Guayaquil', weekday: 'short', day: 'numeric', month: 'short',
    year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  })
}

// La miniatura de Shopify de 160 px se ve borrosa: se pide la de 400.
// La foto del catálogo llega en tamaño completo (MB): el CDN de Shopify la
// achica con `width`. Así la miniatura del inbox no descarga la original.
function fotoGrande(u) {
  const s = String(u || '')
  if (/_(\d{2,4})x(\.\w+)(\?|$)/.test(s)) return urlSegura(s.replace(/_(\d{2,4})x(\.\w+)(\?|$)/, '_400x$2$3'))
  if (/^https:\/\/cdn\.shopify\.com\//.test(s) && !/[?&]width=/.test(s)) return urlSegura(`${s}${s.includes('?') ? '&' : '?'}width=400`)
  return urlSegura(s)
}

/** Desde la compra de la pasarela (crm.checkouts_tienda). */
export function fichaDesdeCompra(c, extra = {}) {
  const calc = c?.calculo || {}
  const cli = c?.cliente || {}
  const dir = c?.direccion || {}
  const lineas = plegarToppings((calc.lineas || []).map((l, i) => ({ ...l, props: c?.lineas?.[i]?.props || null })))
  const prendas = lineas.map((l) => ({
    titulo: l.titulo,
    ...tallaYColor(l.variante),
    ...(l.props?.Color ? { color: l.props.Color } : {}),
    detalles: detalleInbox(l),
    cantidad: num(l.cantidad) || 1,
    original: num(l.original ?? l.centavos) / 100,
    cobrado: num(l.centavos) / 100,
    foto: urlSegura(l.props?.Mockup) || fotoGrande(l.imagen),
  }))
  const codigos = (calc.codigos || []).map((x) => (typeof x === 'string' ? x : x?.code || x?.codigo)).filter(Boolean)
  if (c?.descuento && !codigos.includes(c.descuento)) codigos.push(c.descuento)
  return {
    fecha: c?.creado_en,
    personalizado: hayPersonalizado(lineas),
    compra: c?.id,
    prendas,
    subtotalOriginal: num(calc.subtotalOriginal) / 100 || prendas.reduce((s, p) => s + p.original, 0),
    descuento: num(calc.descuentos) / 100,
    codigos,
    envio: calc.envio ? { titulo: calc.envio.title, monto: num(calc.envio.centavos) / 100 } : null,
    total: num(c?.total_centavos ?? calc.total) / 100,
    cliente: {
      nombre: [cli.nombre, cli.apellido].filter(Boolean).join(' '),
      cedula: cli.cedula, celular: cli.celular, email: cli.email,
    },
    direccion: { direccion: dir.direccion, referencia: dir.referencia, ciudad: dir.ciudad, provincia: dir.provincia },
    ...extra,
  }
}

/** Desde el pedido de Shopify (webhook REST). `fotos`: { [variantId]: url }. */
export function fichaDesdeShopify(order, fotos = {}, extra = {}) {
  const env = order?.shipping_address || {}
  const lineas = plegarToppings((order?.line_items || []).map((li) => {
    const cantidad = parseInt(li.quantity || 1, 10) || 1
    const original = Math.round(num(li.price) * cantidad * 100)
    const desc = Math.round((li.discount_allocations || []).reduce((s, d) => s + num(d?.amount), 0) * 100)
    return {
      titulo: li.title, variante: li.variant_title || '', cantidad, original,
      centavos: Math.max(0, original - desc), props: limpiarProps(li.properties),
      foto: fotos[li.variant_id] || fotos[String(li.variant_id)] || li.image?.src,
    }
  }))
  const prendas = lineas.map((l) => ({
    titulo: l.titulo,
    ...tallaYColor(l.variante),
    ...(l.props?.Color ? { color: l.props.Color } : {}),
    detalles: detalleInbox(l),
    cantidad: l.cantidad,
    original: l.original / 100,
    cobrado: l.centavos / 100,
    foto: urlSegura(l.props?.Mockup) || fotoGrande(l.foto),
  }))
  const envio = (order?.shipping_lines || [])[0]
  const cedula = (order?.note_attributes || []).find((a) => /c[ée]dula/i.test(String(a?.name || '')))?.value
  return {
    fecha: order?.created_at,
    personalizado: hayPersonalizado(lineas),
    shopify: order?.name,
    prendas,
    subtotalOriginal: prendas.reduce((s, p) => s + p.original, 0),
    descuento: num(order?.total_discounts),
    codigos: (order?.discount_codes || []).map((d) => d?.code).filter(Boolean),
    envio: envio ? { titulo: envio.title, monto: num(envio.discounted_price ?? envio.price) } : null,
    total: num(order?.total_price),
    cliente: {
      nombre: env.name || [order?.customer?.first_name, order?.customer?.last_name].filter(Boolean).join(' '),
      cedula: cedula || '',
      celular: env.phone || order?.customer?.phone || order?.phone || '',
      email: order?.email || order?.customer?.email || '',
    },
    direccion: { direccion: env.address1, referencia: env.address2, ciudad: env.city, provincia: env.province },
    nota: order?.note,
    ...extra,
  }
}

/**
 * El texto del aviso.
 * f: { titulo, fecha, pedidoId, shopify, compra, pago, estadoPago, extras[], prendas[],
 *      subtotalOriginal, descuento, codigos[], envio, total, cliente, direccion, nota, pie[] }
 */
//
// FORMATO (1-dic-2026, a pedido de Rodrigo: «más espaciado, con jerarquía,
// Talla: X ENTER Color: Y»). Secciones separadas por una línea en blanco, cada
// una con su TÍTULO EN MAYÚSCULAS y debajo «Etiqueta: valor», un dato por línea.
// El inbox (AvisoInterno) dibuja el título en negrita, la etiqueta apagada y
// cada prenda como tarjeta: la foto a la izquierda y sus líneas al lado.
export function textoFicha(f = {}) {
  const prendas = f.prendas || []
  const kv = (k, v) => (limpio(v) ? `${k}: ${limpio(v)}` : null)
  const bloquePrenda = (p) => {
    const cant = p.cantidad || 1
    const precio = p.cobrado < p.original - 0.005
      ? `${dinero(p.original)} → ${p.cobrado === 0 ? 'GRATIS' : dinero(p.cobrado)}`
      : dinero(p.cobrado)
    const titulo = limpio(p.titulo) || 'Producto'
    return [
      p.foto ? `${PREFIJO_FOTO}${titulo} | ${p.foto}` : `• ${titulo}`,
      kv('Talla', p.talla),
      kv('Color', p.color),
      `Cantidad: ${cant}`,
      `Precio: ${precio}${cant > 1 && p.cobrado > 0 ? ` (${dinero(p.cobrado / cant)} c/u)` : ''}`,
      ...(p.detalles || []).map(limpio),
    ]
  }
  const cli = f.cliente || {}
  const dir = f.direccion || {}
  const lugar = [dir.ciudad, dir.provincia].map(limpio).filter(Boolean).join(', ')
  const hayDescuento = num(f.descuento) > 0.005
  const seccion = (titulo, lineas) => {
    const l = lineas.filter((x) => x !== null && x !== undefined && x !== false)
    return l.length ? ['', titulo, ...l] : []
  }

  return [
    f.titulo || '🛒 PEDIDO DE LA TIENDA WEB',
    ...seccion('📅 FECHA', [f.fecha ? `Solicitado: ${fechaEcuador(f.fecha)}` : null]),
    ...seccion('🧾 PEDIDO', [
      `CRM: ${limpio(f.pedidoId) || '—'}`,
      f.shopify !== undefined ? `Shopify: ${limpio(f.shopify) || '⏳ se anota en segundos'}` : null,
    ]),
    ...seccion('💳 PAGO', [
      kv('Forma', f.pago),
      f.estadoPago ? `Estado: ${f.estadoPago}` : null,
      ...(f.extras || []).map(limpio),
    ]),
    '',
    `🛍️ PRENDAS (${prendas.reduce((s, p) => s + (p.cantidad || 1), 0)})`,
    ...(prendas.length
      ? prendas.flatMap((p) => ['', ...bloquePrenda(p).filter(Boolean)])
      : ['', '• (sin productos)']),
    ...seccion('💰 TOTALES', [
      (hayDescuento || f.envio) ? `Subtotal: ${dinero(f.subtotalOriginal)}` : null,
      hayDescuento ? `Descuento: −${dinero(f.descuento)}${f.codigos?.length ? ` (${f.codigos.map(limpio).join(', ')})` : ''}` : null,
      f.envio ? `Envío: ${num(f.envio.monto) ? dinero(f.envio.monto) : 'GRATIS'}${limpio(f.envio.titulo) ? ` · ${limpio(f.envio.titulo)}` : ''}` : null,
      `Total: ${dinero(f.total)}`,
    ]),
    ...seccion('👤 CLIENTE', [
      `Nombre: ${limpio(cli.nombre) || 'Cliente web'}`,
      kv('Cédula', cli.cedula),
      kv('Celular', cli.celular),
      kv('Correo', cli.email),
    ]),
    ...seccion('📦 ENTREGA', [
      kv('Dirección', dir.direccion),
      kv('Referencia', dir.referencia),
      lugar ? `Ciudad: ${lugar}` : null,
    ]),
    // ☠️ Siempre con etiqueta delante: una línea que EMPIEZA con texto del
    // cliente podría ser «✅ Ya está pagado» o «🖼 x | url» (tarjeta de prenda falsa).
    ...seccion('📝 NOTA DEL CLIENTE', [kv('Nota', f.nota)]),
    ...(f.personalizado ? ['', AVISO_BOCETO] : []),
    ...((f.pie || []).length ? ['', ...f.pie] : []),
  ].filter((l) => l !== null && l !== undefined).join('\n')
}
