// lib/avisoDispositivo.js — avisa una venta nueva a Doña Mandi, el dispositivo
// de escritorio de Rodrigo (15-dic-2026).
//
// Sale junto al Telegram de ventas (lib/telegram.js → notificarVenta). Manda SOLO
// el número de pedido: el detalle lo lee el servidor del dispositivo con una
// función de solo lectura (inbox.voz_ventas), sin datos del cliente.
//
// Config (Vercel): DISPOSITIVO_URL y DISPOSITIVO_CLAVE. Sin ellas no hace nada.
// Nada de esto rompe la venta: no lanza nunca y espera 3 segundos como máximo.

/** Tiendas que se muestran en el dispositivo. YAW no. */
const TIENDAS_DISPOSITIVO = ['MANDARINA', 'INDSTORE']
const ESPERA_MAX_MS = 3000

export async function avisarDispositivo({ pedidoId, tiendaId } = {}) {
  const url = process.env.DISPOSITIVO_URL
  const clave = process.env.DISPOSITIVO_CLAVE
  if (!url || !clave || !pedidoId || !TIENDAS_DISPOSITIVO.includes(tiendaId)) return false
  try {
    const res = await fetch(`${url}/venta`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clave}` },
      body: JSON.stringify({ pedidoId }),
      signal: AbortSignal.timeout(ESPERA_MAX_MS),
    })
    if (!res.ok) console.error('Aviso al dispositivo falló:', res.status)
    return res.ok
  } catch (e) {
    console.error('Aviso al dispositivo falló:', e?.message || e)
    return false
  }
}
