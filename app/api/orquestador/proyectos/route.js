// GET  /api/orquestador/proyectos — los 50 más recientes.
// POST /api/orquestador/proyectos — crea uno. La fecha la pone el servidor (hora de Ecuador).
import { errorDisenos, falla } from '@/lib/disenosRuta'
import { camposProyecto, contextoOrquestador } from '@/lib/orquestadorRuta'
import { crearProyecto, listarProyectos } from '@/lib/db/orquestador'

export const dynamic = 'force-dynamic'

export async function GET() {
  const ctx = await contextoOrquestador()
  if (!ctx.ok) return ctx.res
  try {
    return Response.json({ proyectos: await listarProyectos() })
  } catch (e) { return await errorDisenos('GET /api/orquestador/proyectos', e) }
}

export async function POST(req) {
  const ctx = await contextoOrquestador()
  if (!ctx.ok) return ctx.res
  try {
    const b = await req.json().catch(() => ({}))
    const { error, campos } = camposProyecto({ nombre: b.nombre ?? '', productos: b.productos ?? [] })
    if (error) return falla(error, 400)
    const fecha = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(new Date())
    return Response.json({ proyecto: await crearProyecto({ ...campos, fecha }, ctx.usuario.USUARIO_ID) })
  } catch (e) { return await errorDisenos('POST /api/orquestador/proyectos', e) }
}
