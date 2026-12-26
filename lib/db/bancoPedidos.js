// lib/db/bancoPedidos.js — Avisos del banco (esquema `mandarinamoney`), solo por RPC.
// SQL: docs/sql/2026-12-25-banco-pedidos.sql
import { getSupabase } from '../supabase'
import { consultarLink } from '../payphone'
import { consultar, elegirLink, comprobanteLimpio } from '../bancoPedidos'

async function rpc(fn, args) {
  const { data, error } = await getSupabase().schema('public').rpc(fn, args)
  if (error) throw new Error(`${fn}: ${error.message}`)
  return data
}

export const listarAvisos = async () => (await rpc('mm_banco_pedidos')) || []
export const listarConsultas = async () => (await rpc('mm_consultas', { p_limite: 200 })) || []
export const ultimoAviso = () => rpc('mm_corte')
export const claveValida = async (sha256) => (await rpc('mm_clave_ok', { p_sha256: sha256 })) === true
const registradosCon = async (comp) => (comp ? (await rpc('mm_comprobante_registrado', { p_comprobante: comp })) || [] : [])

/**
 * El link de pago de ese celular y valor (Mandarina, 15 días). Si sigue pendiente
 * se le pregunta a Payphone en ese momento. No escribe nada: eso lo hace el cron.
 */
async function linkDe(q) {
  if (!q.celular) return null
  const { data, error } = await getSupabase().from('links_pago')
    .select('client_tx_id,creado_en,celular,valor,estado,transaction_id,proveedor')
    .eq('tienda', 'MANDARINA').eq('valor', q.valor).like('celular', `%${q.celular}`)
    .gte('creado_en', new Date(Date.now() - 15 * 86400000).toISOString())
    .order('creado_en', { ascending: false }).limit(3)
  if (error) throw new Error(`links_pago: ${error.message}`)
  const links = await Promise.all((data || []).map(async (l) => {
    if (l.estado !== 'PAGADO' && l.proveedor === 'PAYPHONE') {
      const r = await consultarLink(l.client_tx_id)
      l = { ...l, estado: r.estado, transaction_id: r.transactionId || l.transaction_id }
    }
    if (l.estado !== 'PAGADO') return { ...l, registrados: [] }
    // ¿Ya se usó? Por n.º de transacción y, como la nota puede no traerlo, por celular y valor.
    const [tx, cel] = await Promise.all([
      registradosCon(comprobanteLimpio(l.transaction_id)),
      rpc('mm_link_registrado', { p_celular: q.celular, p_valor: l.valor, p_desde: l.creado_en }),
    ])
    return { ...l, registrados: tx.length ? tx : cel || [] }
  }))
  return elegirLink(links)
}

/** La consulta completa. Si algo falla LANZA: nunca se responde «no aparece» por un error. */
export async function consultarPago(q) {
  const [avisos, registrados] = await Promise.all([listarAvisos(), registradosCon(comprobanteLimpio(q.comprobante))])
  const r = consultar(q, avisos, { registrados })
  // Payphone se consulta solo si el banco no lo resolvió: una caída suya no estorba lo demás.
  if (!['no_aparece', 'parecido'].includes(r.estado)) return r
  const link = await linkDe(q)
  return link ? consultar(q, avisos, { registrados, link }) : r
}

export const guardarConsulta = (q, r) => rpc('mm_consulta_guardar', { p: {
  origen: 'loop', valor: q.valor, comprobante: q.comprobante || null, nombre: q.nombre || null, celular: q.celular || null,
  pedido: q.pedido || null, estado: r.estado, detalle: r.detalle, movimiento_id: r.movimiento_id, regla_actual: q.regla_actual,
} })
