// GET /api/disenos/[id] — la ficha de un diseño. Cualquier usuario con sesión.
// Las últimas descargas son solo para ADMIN y se deciden con el rol de la
// cookie (nunca con un parámetro del navegador).
import { contextoDisenos, errorDisenos, falla } from '@/lib/disenosRuta'
import { fichaDiseno } from '@/lib/db/disenos'

export const dynamic = 'force-dynamic'

export async function GET(_req, { params }) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  const { usuario } = ctx
  try {
    const id = Number(params.id)
    if (!Number.isInteger(id) || id <= 0) return falla('Diseño no válido', 400)
    const ficha = await fichaDiseno(id, { conDescargas: usuario.ROL === 'ADMIN' })
    if (!ficha || ficha.eliminado) return falla('Ese diseño ya no está en la biblioteca', 404)
    return Response.json({ ficha })
  } catch (e) {
    return await errorDisenos('GET /api/disenos/[id]', e)
  }
}
