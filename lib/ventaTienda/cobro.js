// lib/ventaTienda/cobro.js — lo que el cliente necesita para pagar: las cuentas, el QR o el
// link de tarjeta. Y preguntar si ese link ya se pagó.
import { crearLinkPayphone, consultarLink } from '../payphone'
import { TIENDAS_LINK, normalizarCelular } from '../linkPago'
import { detallePayphone } from '../reportePagos'
import { crearLinkPago, actualizarEstadoLink, leerLinkPago } from '../db/linksPago'
import { reclamarAviso, cerrarAviso, ponerLink, usuarioAutoservicio, ventasConLink } from '../db/ventasTienda'
import { registrarEvento } from '../eventos'
import { confirmarVenta } from './confirmar'
import { enviarVenta, avisarPagoRaro } from './enviar'
import { tipoDeForma } from './mensajes'
import { revisar, tocaRevisar } from './tarjeta'
import { TIENDA_VENTA } from './estados'

/** El link de esta compra; lo crea una sola vez. null si no se pudo o se está creando. */
async function linkDeVenta(venta) {
  if (venta.link_id) return (await leerLinkPago(venta.link_id))?.link || null
  if (!await reclamarAviso(venta.id, 'link')) return null
  try {
    const conf = TIENDAS_LINK[TIENDA_VENTA]
    const { usuario_id, nombre } = await usuarioAutoservicio()
    const celular = normalizarCelular(venta.cliente.celular)
    const valor = venta.esperado_c / 100
    const { link, clientTransactionId } = await crearLinkPayphone({
      monto: valor, telefono: celular, storeId: process.env[conf.envStore], reference: `${conf.referencia} ${venta.pedido_id}`,
    })
    // Sin guardarlo no habría cómo saber si pagó: si esto falla, el link no se manda.
    const fila = await crearLinkPago({ vendedorId: usuario_id, vendedorNombre: nombre, tienda: TIENDA_VENTA, celular, valor, link, clientTxId: clientTransactionId })
    await ponerLink(venta.id, fila.id)
    await cerrarAviso(venta.id, 'link', true)
    return link
  } catch (e) {
    await cerrarAviso(venta.id, 'link', false, e.message)
    await registrarEvento({ fuente: 'otro', nivel: 'error', pedidoId: venta.pedido_id, mensaje: `Compra en tienda ${venta.pedido_id}: no se creó el link de tarjeta: ${e.message}` })
    return null
  }
}

/** Las cuentas, el QR o el link, según cómo eligió pagar. NUNCA lanza. */
export async function enviarFormaDePago(venta) {
  const tipo = tipoDeForma(venta.forma)
  if (!tipo || !venta.pedido_id || venta.estado !== 'ESPERA_PAGO') return null
  if (tipo !== 'TARJETA') return enviarVenta(tipo, venta)
  try {
    const link = await linkDeVenta(venta)
    return link ? enviarVenta(tipo, venta, { link }) : { ok: false, motivo: 'sin link' }
  } catch (e) {
    console.error('enviarFormaDePago:', e)
    return { ok: false, motivo: e.message }
  }
}

const EN_VIVO = {
  leerLink: leerLinkPago,
  consultar: consultarLink,
  anotar: (link, r) => actualizarEstadoLink(link.id, {
    estado: r.estado, transactionId: r.transactionId, tarjeta: r.tarjeta, valor: link.valor,
    pagadoEn: r.fecha && !Number.isNaN(Date.parse(r.fecha)) ? new Date(r.fecha).toISOString() : null,
    detalle: r.venta ? detallePayphone(r.venta) : null,
  }),
  confirmar: confirmarVenta,
  avisarRaro: avisarPagoRaro,
}

/** ¿Ya pagó con tarjeta? `ya`: pregunta aunque se haya preguntado hace un segundo. */
export async function revisarTarjeta(venta, { ya = false } = {}) {
  if (!venta.link_id) return 'PENDIENTE'
  if (!ya) {
    const link = await leerLinkPago(venta.link_id)
    if (!link || (link.estado !== 'PAGADO' && !tocaRevisar(venta, link))) return link?.estado || 'PENDIENTE'
  }
  return revisar(venta, EN_VIVO)
}

/** El repaso del cron: también las cerradas, por si pagan tarde. */
export async function revisarTarjetas() {
  const ventas = await ventasConLink()
  const r = []
  for (let i = 0; i < ventas.length; i += 5) {
    r.push(...await Promise.all(ventas.slice(i, i + 5).map((v) => revisarTarjeta(v).catch((e) => `falló: ${e.message}`))))
  }
  return ventas.map((v, i) => `${v.pedido_id}: ${r[i]}`).filter((x) => !x.endsWith('PENDIENTE'))
}
