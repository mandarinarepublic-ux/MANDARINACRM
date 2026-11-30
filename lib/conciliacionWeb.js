// lib/conciliacionWeb.js — Conciliación diaria de las compras de la tienda web
// (30-nov-2026). Puro: sin red, sin base, sin '@/'.
//
// ☠️ Por qué existe: del 20 al 30-nov TODAS las compras con tarjeta quedaron en
// ERROR y entraron al CRM con el monto equivocado ($90 cobrados a $60), y nadie
// se enteró en 10 días. Cruzar «lo que cobró Payphone» con «lo que dice el CRM»
// una vez al día lo habría visto la primera mañana.
//
// Entra: las compras (crm.checkouts_tienda) y los pedidos del CRM que nombran.
// Sale: la lista de problemas, cada uno con su compra y qué hacer.

const MARGEN_MIN = 15 // minutos que se le dan al webhook / al proceso para terminar

const dinero = (n) => `$${Number(n || 0).toFixed(2)}`
const minutosDesde = (iso, ahora) => (ahora - Date.parse(iso || 0)) / 60000

/** ¿Payphone aprobó el cobro de esta compra? */
export function cobradoConTarjeta(c) {
  const d = c?.payphone_detalle || {}
  return !!c?.payphone_tx_id && (d.aprobada === true || d.transactionStatus === 'Approved' || c?.estado === 'PAGADO')
}

/**
 * @param {object[]} compras  filas de checkouts_tienda
 * @param {Map|object} pedidos  pedido_id → { monto_total, monto_abonado, estado_pedido }
 * @returns {{ compra, pedido, problema, detalle }[]}
 */
export function conciliar(compras, pedidos, ahora = Date.now()) {
  const leer = (id) => (pedidos instanceof Map ? pedidos.get(id) : pedidos?.[id]) || null
  const out = []
  for (const c of compras || []) {
    const tarjeta = cobradoConTarjeta(c)
    const transfer = c?.metodo === 'TRANSFERENCIA' && !!c?.comprobante_url
    if (!tarjeta && !transfer) continue // carrito sin pagar: no es asunto de esto
    const viejo = minutosDesde(c.actualizado_en || c.creado_en, ahora) > MARGEN_MIN
    const cobrado = Number(c.total_centavos || 0) / 100
    const envio = Number(c?.calculo?.envio?.centavos || 0) / 100
    const add = (problema, detalle, pedido = null) => out.push({ compra: c.id, tienda: c.tienda, pedido, problema, detalle })

    if (c.estado === 'CREANDO' && viejo) { add('a medias', 'quedó creando el pedido y no terminó'); continue }
    if (c.estado === 'ERROR') { add('en error', String(c.error || 'sin detalle').slice(0, 160)); continue }

    if (!c.crm_pedido_id) {
      if (tarjeta && viejo) add('cobrado sin pedido en el CRM', `${dinero(cobrado)} Payphone #${c.payphone_tx_id}`)
      continue
    }
    const p = leer(c.crm_pedido_id)
    if (!p) { add('el pedido del CRM no existe', `la compra apunta a ${c.crm_pedido_id}`, c.crm_pedido_id); continue }

    const total = Number(p.monto_total || 0)
    const abonado = Number(p.monto_abonado || 0)
    // Las prendas nunca pueden sumar más de lo que se cobró (era el bug del 3x2).
    if (total > cobrado + 0.01) add('CRM con monto mayor al cobrado', `CRM ${dinero(total)} · cobrado ${dinero(cobrado)}`, c.crm_pedido_id)
    // Tarjeta: el pago del CRM es exactamente lo cobrado (envío incluido).
    else if (tarjeta && Math.abs(abonado - cobrado) > 0.01 && p.estado_pedido !== 'CANCELADO') {
      add('pago del CRM distinto al cobrado', `abonado ${dinero(abonado)} · cobrado ${dinero(cobrado)}${envio ? ` (envío ${dinero(envio)})` : ''}`, c.crm_pedido_id)
    }
    if (c.estado === 'PAGADO' && !c.shopify_order_id && viejo) {
      add('sin pedido en Shopify', 'el inventario de Shopify no se descontó', c.crm_pedido_id)
    }
  }
  return out
}

/** El resumen para la alerta (Telegram vía registrarEvento). */
export function textoConciliacion(problemas, revisadas) {
  if (!problemas.length) return `Conciliación web: ${revisadas} compras revisadas, todo cuadra ✅`
  return [
    `⚠️ Conciliación web: ${problemas.length} problema(s) en ${revisadas} compras`,
    ...problemas.slice(0, 12).map((p) => `• ${p.tienda} ${p.pedido || p.compra}: ${p.problema} — ${p.detalle}`),
    problemas.length > 12 ? `… y ${problemas.length - 12} más` : '',
  ].filter(Boolean).join('\n')
}
