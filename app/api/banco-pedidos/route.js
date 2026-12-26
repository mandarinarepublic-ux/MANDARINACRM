import { requireAdmin } from '@/lib/auth'
import { puedeVerBanco, esMandarina } from '@/lib/bancoPedidos'
import { listarAvisos, listarConsultas, ultimoAviso } from '@/lib/db/bancoPedidos'

export const dynamic = 'force-dynamic'

// GET → los cobros que avisó el banco (Mandarina) con su pedido, y lo que consultó
// el loop. SOLO Rodrigo: ni los otros ADMIN (lib/bancoPedidos.js).
export async function GET(req) {
  const auth = await requireAdmin(req)
  if (!auth.ok) return Response.json({ ok: false, error: auth.error }, { status: auth.status })
  if (!puedeVerBanco(auth.usuario)) return Response.json({ ok: false, error: 'Sin permiso' }, { status: 403 })
  try {
    const [avisos, consultas, corte] = await Promise.all([listarAvisos(), listarConsultas(), ultimoAviso()])
    return Response.json({ ok: true, avisos: avisos.filter(esMandarina), consultas, corte })
  } catch (e) {
    console.error('[banco-pedidos]', e.message)
    return Response.json({ ok: false, error: 'No se pudieron leer los pagos del banco' }, { status: 500 })
  }
}
