import { getSupabase } from '@/lib/supabase'
import { conciliar, textoConciliacion } from '@/lib/conciliacionWeb'
import { registrarEvento } from '@/lib/eventos'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// ── Conciliación de las compras de la tienda web (30-nov-2026) ───────────────
// Cada mañana cruza lo que cobró Payphone (y las transferencias con comprobante)
// de los últimos 3 días contra el pedido del CRM. Si algo no cuadra, alerta
// (nivel error → Telegram). Lógica en lib/conciliacionWeb.js.
// ⚠️ No mira Shopify por dentro: las apps no tienen `read_orders`. Ve si la
// compra tiene número de Shopify (lo anota el webhook).

function autorizado(req) {
  const secreto = String(process.env.CRON_SECRET || '').replace(/[^\x21-\x7E]/g, '')
  if (!secreto) return process.env.VERCEL_ENV !== 'production'
  const cabecera = req.headers.get('authorization') || ''
  return cabecera === `Bearer ${secreto}`
}

export async function GET(req) {
  if (!autorizado(req)) return Response.json({ error: 'no autorizado' }, { status: 401 })
  const sb = getSupabase()
  const desde = new Date(Date.now() - 3 * 86400000).toISOString()
  const { data: compras, error } = await sb.from('checkouts_tienda')
    .select('id, tienda, creado_en, actualizado_en, estado, metodo, comprobante_url, total_centavos, calculo, payphone_tx_id, payphone_detalle, shopify_order_id, crm_pedido_id, error')
    .gte('creado_en', desde)
    .or('payphone_tx_id.not.is.null,comprobante_url.not.is.null,estado.in.(ERROR,CREANDO,PAGADO)')
    .limit(1000)
  if (error) {
    await registrarEvento({ fuente: 'otro', nivel: 'error', mensaje: `Conciliación web: no se pudieron leer las compras (${error.message})` })
    return Response.json({ ok: false, error: error.message }, { status: 500 })
  }

  const ids = [...new Set((compras || []).map((c) => c.crm_pedido_id).filter(Boolean))]
  const pedidos = new Map()
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await sb.from('pedidos').select('pedido_id, monto_total, monto_abonado, estado_pedido').in('pedido_id', ids.slice(i, i + 200))
    for (const p of data || []) pedidos.set(p.pedido_id, p)
  }

  const problemas = conciliar(compras || [], pedidos)
  const revisadas = (compras || []).length
  await registrarEvento({
    fuente: 'otro', nivel: problemas.length ? 'error' : 'ok',
    mensaje: textoConciliacion(problemas, revisadas).slice(0, 1500),
    detalle: { ruta: '/api/cron/conciliar-web', problemas },
  })
  return Response.json({ ok: true, revisadas, problemas })
}
