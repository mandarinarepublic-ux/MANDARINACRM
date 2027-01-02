// lib/ventaTienda/tarjeta.js — ¿ya pagó con el link de Payphone? Reglas puras; lo que toca
// la base y Payphone lo pone lib/ventaTienda/cobro.js.
import { HORAS_VIGENCIA } from '../payphone.js'

export const QUIEN_TARJETA = 'Payphone'
const dinero = (c) => `$${(c / 100).toFixed(2)}`
const esSuyo = (v) => v.estado === 'PAGADA' && (v.confirmada_por === QUIEN_TARJETA || v.forma === 'TARJETA')

/** ¿Vale la pena preguntarle a Payphone ahora? */
export function tocaRevisar(v, link, ahora = Date.now()) {
  if (esSuyo(v) || v.avisos?.pagoraro?.estado === 'ok') return false
  if (ahora - Date.parse(link.creado_en) > HORAS_VIGENCIA * 3600e3) return false
  // Con el cliente esperando, cada 10 s. En una ya cerrada solo falta cazar un pago tardío.
  const cada = v.estado === 'ESPERA_PAGO' ? 9e3 : 14 * 60e3
  return !link.revisado_en || ahora - Date.parse(link.revisado_en) >= cada
}

/** Pregunta, anota y confirma. → 'PAGADO' | 'PENDIENTE' | 'RECHAZADO'. Un fallo de Payphone es PENDIENTE. */
export async function revisar(v, { leerLink, consultar, anotar, confirmar, avisarRaro }) {
  const link = v.link_id ? await leerLink(v.link_id) : null
  if (!link) return 'PENDIENTE'
  let r = { estado: link.estado, transactionId: link.transaction_id }
  if (link.estado !== 'PAGADO') {
    try { r = await consultar(link.client_tx_id) } catch (e) {
      console.error('[tarjeta en tienda]', link.client_tx_id, e.message)
      return 'PENDIENTE'
    }
    await anotar(link, r)
  }
  if (r.estado !== 'PAGADO' || esSuyo(v)) return r.estado

  const pagadoC = Number(r.venta?.amount) || Math.round(Number(link.valor) * 100)
  if (v.estado === 'ESPERA_PAGO') {
    if (pagadoC !== v.esperado_c) {
      await avisarRaro(v, `Pagó con tarjeta ${dinero(pagadoC)}, pero su compra es de ${dinero(v.esperado_c)}. No se confirmó.`)
      return 'PAGADO'
    }
    const c = await confirmar({ ventaId: v.id, forma: 'TARJETA', montoC: pagadoC, quien: QUIEN_TARJETA, notas: `Payphone ${r.transactionId || ''}`.trim() })
    if (c.ok) return 'PAGADO'
  }
  await avisarRaro(v, v.estado === 'PAGADA'
    ? `Pagó con tarjeta ${dinero(pagadoC)}, pero esta compra ya estaba pagada. Es un pago de más.`
    : `Pagó con tarjeta ${dinero(pagadoC)} cuando la compra ya estaba cerrada («No compró»). El pedido no se revivió.`)
  return 'PAGADO'
}
