// lib/pedidoTiendaCRM.js — Crea en el CRM el pedido de una compra de la tienda
// web, como el usuario TIENDA WEB (mismo camino que el webhook de Shopify y que
// un vendedor: POST /api/pedidos). Lo usan la transferencia y la tarjeta.

import { firmarSesion, secretoSesion, COOKIE_SESION } from './sesion'
import { getSupabase } from './supabase'

const limpio = (v) => String(v || '').replace(/[^\x21-\x7E]/g, '')

/** URL del propio CRM para llamarse a sí mismo. */
export const baseCRM = (base) => base || process.env.CRM_BASE_URL || 'https://crm.apps.mandarinaec.com'

/**
 * Devuelve { pedidoId, retenido }. Lanza si /api/pedidos no lo creó.
 * @param {object} payload  lo que espera /api/pedidos
 * @param {object} extra    columnas que /api/pedidos no acepta (origen, shopify_order_id)
 */
export async function crearPedidoTiendaCRM(payload, { base, extra = {} } = {}) {
  const idTienda = limpio(process.env.SHOPIFY_VENDEDOR_USUARIO_ID)
  if (!idTienda) throw new Error('falta SHOPIFY_VENDEDOR_USUARIO_ID')
  const token = await firmarSesion({ id: idTienda }, secretoSesion(), 1)
  const res = await fetch(`${baseCRM(base)}/api/pedidos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: `${COOKIE_SESION}=${token}` },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(`/api/pedidos ${res.status} ${(await res.text().catch(() => '')).slice(0, 160)}`)
  const d = await res.json()
  // El pedido YA existe: su número no se pierde pase lo que pase después.
  const { error } = await getSupabase().from('pedidos').update({ origen: 'tienda_web', ...extra }).eq('pedido_id', d.pedidoId)
  if (error) console.error('[pedidoTiendaCRM] origen', d.pedidoId, error.message)
  return { pedidoId: d.pedidoId, retenido: !!d.retenido }
}
