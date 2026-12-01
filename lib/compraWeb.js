// lib/compraWeb.js — Lo que se le dice al CLIENTE y al VENDEDOR cuando entra una
// compra PAGADA desde la tienda web (30-nov-2026). Puro: sin red, sin base, sin '@/'.
//
// Antes no se le decía nada a nadie: el cliente pagaba, la página le respondía
// «te escribiremos por WhatsApp» y nadie le escribía; si él escribía, el bot lo
// saludaba como a un desconocido («¿qué estás buscando?»).

import { tiendaSeguimiento } from './tiendasSeguimiento.js'
import { textoFicha } from './fichaPedidoWeb.js'

const VENTANA_MS = 24 * 3600 * 1000

/** ¿Meta deja mandarle texto libre? (escribió en las últimas 24 h) */
export function ventanaAbierta(ultimo, ahora = Date.now()) {
  const t = Date.parse(ultimo?.fecha || '')
  return Number.isFinite(t) && ahora - t < VENTANA_MS
}

const claveTienda = (tiendaId) => (String(tiendaId || '').toUpperCase().includes('IND') ? 'ind' : 'mandarina')
const primerNombre = (n) => String(n || '').trim().split(/\s+/)[0] || ''
const dinero = (n) => `$${Number(n || 0).toFixed(2)}`

/** La página pública de seguimiento de esa tienda. */
export const linkSeguimiento = (tiendaId) => `${tiendaSeguimiento(claveTienda(tiendaId)).web}/pedido`

/**
 * Las 4 variables de la plantilla de confirmación, en orden:
 * {{1}} nombre · {{2}} pedido · {{3}} monto · {{4}} link de seguimiento.
 */
export function parametrosPlantilla({ nombre, pedidoId, monto, tiendaId }) {
  return [primerNombre(nombre) || 'hola', String(pedidoId), dinero(monto), linkSeguimiento(tiendaId)]
}

/** El texto al cliente (ventana abierta) y la vista previa de la plantilla en el hilo. */
export function textoConfirmacion({ nombre, pedidoId, monto, tiendaId }) {
  const t = tiendaSeguimiento(claveTienda(tiendaId))
  const n = primerNombre(nombre)
  return [
    `Hola${n ? ` ${n}` : ''} 👋 ¡Tu pedido *${pedidoId}* está confirmado! ✅`,
    `💰 Pagado: ${dinero(monto)}`,
    '',
    `🔎 Síguelo aquí con tu número de pedido y tu celular: ${linkSeguimiento(tiendaId)}`,
    '',
    `Cualquier duda, escríbenos por aquí. ¡Gracias por comprar en ${t.corto}! 🧡`,
  ].join('\n')
}

/** El nombre de la plantilla aprobada de la tienda, o '' si todavía no hay. */
export function plantillaDe(tiendaId, env = {}) {
  const k = claveTienda(tiendaId) === 'ind' ? 'WA_PLANTILLA_PEDIDO_IND' : 'WA_PLANTILLA_PEDIDO_MANDI'
  return String(env[k] || '').trim()
}

/**
 * Qué mandar: { via: 'texto'|'plantilla'|null, motivo }.
 * Ventana abierta → texto (gratis, sin aprobación). Cerrada → solo plantilla.
 */
export function decidirEnvio({ ultimo, plantilla, ahora = Date.now() }) {
  if (ventanaAbierta(ultimo, ahora)) return { via: 'texto', motivo: 'escribió en las últimas 24 h' }
  if (plantilla) return { via: 'plantilla', motivo: 'ventana cerrada: plantilla aprobada' }
  return { via: null, motivo: 'ventana de 24 h cerrada y la plantilla de confirmación todavía no está configurada' }
}

/**
 * La nota INTERNA que ve el vendedor en el chat del cliente: así sabe que ya
 * compró (y el bot no queda como la única voz del chat). Es la FICHA completa
 * (lib/fichaPedidoWeb.js): fecha, prendas con foto, descuentos, envío, cliente.
 * @param {object} d { ficha, pedidoId, via, confirmacion }
 */
export function textoAvisoCompraPagada(d = {}) {
  return textoFicha({
    ...(d.ficha || {}),
    titulo: `🛒 COMPRA PAGADA EN LA TIENDA WEB — ${d.via || 'tarjeta'}`,
    pedidoId: d.pedidoId || '(no se pudo crear: revisar)',
    estadoPago: '✅ pagado',
    extras: [`📲 Confirmación al cliente por WhatsApp: ${d.confirmacion || 'no enviada'}`],
    pie: ['✅ Ya está pagado y en fábrica. No hace falta pedirle el pago.'],
  })
}
