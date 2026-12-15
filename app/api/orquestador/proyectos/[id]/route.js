// GET   /api/orquestador/proyectos/[id] — el proyecto completo.
// PATCH /api/orquestador/proyectos/[id] — nombre, productos, acomodo aceptado, mesas ya guardadas
//       o { eliminado:true } (sale de la lista; no se borra de la base).
import { errorDisenos, falla } from '@/lib/disenosRuta'
import { camposProyecto, contextoOrquestador } from '@/lib/orquestadorRuta'
import { cambiarProyecto, proyectoPorId } from '@/lib/db/orquestador'

export const dynamic = 'force-dynamic'

const idDe = (params) => (/^\d{1,15}$/.test(String(params.id)) ? Number(params.id) : 0)

export async function GET(_req, { params }) {
  const ctx = await contextoOrquestador()
  if (!ctx.ok) return ctx.res
  try {
    const proyecto = idDe(params) ? await proyectoPorId(idDe(params)) : null
    return proyecto ? Response.json({ proyecto }) : falla('Ese proyecto ya no existe', 404)
  } catch (e) { return await errorDisenos('GET /api/orquestador/proyectos/[id]', e) }
}

export async function PATCH(req, { params }) {
  const ctx = await contextoOrquestador()
  if (!ctx.ok) return ctx.res
  try {
    const { error, campos } = camposProyecto(await req.json().catch(() => ({})))
    if (error) return falla(error, 400)
    if (!Object.keys(campos).length) return falla('No hay nada que guardar', 400)
    if (!idDe(params)) return falla('Ese proyecto ya no existe', 404)
    if (campos.eliminado) return (await cambiarProyecto(idDe(params), campos)) ? Response.json({ ok: true }) : falla('Ese proyecto ya no existe', 404)
    const proyecto = await cambiarProyecto(idDe(params), campos)
    return proyecto ? Response.json({ proyecto }) : falla('Ese proyecto ya no existe', 404)
  } catch (e) { return await errorDisenos('PATCH /api/orquestador/proyectos/[id]', e) }
}
