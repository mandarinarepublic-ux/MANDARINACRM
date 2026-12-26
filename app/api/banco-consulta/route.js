import { createHash } from 'node:crypto'
import { requireAdmin } from '@/lib/auth'
import { puedeVerBanco, validarConsulta } from '@/lib/bancoPedidos'
import { claveValida, consultarPago, guardarConsulta } from '@/lib/db/bancoPedidos'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

// POST { valor, comprobante?, nombre?, celular?, pedido?, regla_actual? } → ¿entró este pago?
//
// Está fuera del middleware porque el loop no tiene sesión. Se defiende SOLA:
//   · el loop, con SU clave (Bearer). La base guarda solo el sha256, y esa clave
//     no abre nada más del CRM. CRM_API_TOKEN aquí no sirve.
//   · Rodrigo, con su sesión.
// Solo lee; lo único que escribe es la bitácora de lo que preguntó el loop.
export async function POST(req) {
  try {
    const clave = (req.headers.get('authorization') || '').match(/^Bearer ([0-9a-f]{64})$/)?.[1]
    let loop = false
    if (clave) loop = await claveValida(createHash('sha256').update(clave).digest('hex'))
    if (!loop) {
      const auth = await requireAdmin(req)
      if (!auth.ok) return Response.json({ ok: false, error: auth.error }, { status: auth.status })
      if (!puedeVerBanco(auth.usuario)) return Response.json({ ok: false, error: 'Sin permiso' }, { status: 403 })
    }
    const { q, error } = validarConsulta(await req.json().catch(() => null))
    if (error) return Response.json({ ok: false, error }, { status: 400 })
    const r = await consultarPago(q)
    if (loop) await guardarConsulta(q, r)
    return Response.json({ ok: true, ...r })
  } catch (e) {
    // Un error NO es «no aparece»: quien pregunta tiene que saber que no se pudo mirar.
    console.error('[banco-consulta]', e.message)
    return Response.json({ ok: false, error: 'No se pudo consultar el banco. Intenta de nuevo.' }, { status: 500 })
  }
}
