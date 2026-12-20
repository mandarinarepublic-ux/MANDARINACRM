// Lo que necesita el navegador para armar la imagen de la web: `?que=dst` (las puntadas), `?que=foto`
// (la muestra) o `?que=arte` (el PNG original si es liviano; si no, la muestra). Solo Diseño y Administración; el archivo nunca se hace público.
import { contextoDisenos, errorDisenos, falla } from '@/lib/disenosRuta'
import { claveR2, puedeSubirBiblioteca } from '@/lib/disenos'
import { fuenteVitrina } from '@/lib/db/vitrina'
import { leerChico } from '@/lib/r2'

export const dynamic = 'force-dynamic'
const MAX = 4_000_000 // Vercel corta la respuesta en 4,5 MB; el .DST más grande de la biblioteca pesa 1,5 MB

export async function GET(req, { params }) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  if (!puedeSubirBiblioteca(ctx.usuario)) return falla('No tienes permiso', 403)
  const id = Number(params.id)
  const que = new URL(req.url).searchParams.get('que')
  if (!Number.isInteger(id) || id <= 0 || !['dst', 'foto', 'arte'].includes(que)) return falla('Pedido no válido', 400)
  try {
    const { diseno, archivo } = await fuenteVitrina(id, que === 'dst' ? 'dst' : 'png', MAX)
    if (!diseno || diseno.eliminado) return falla('Ese diseño ya no está en la biblioteca', 404)
    if (que === 'dst' && !archivo) return falla('Este diseño no tiene archivo .DST', 404)
    const original = que === 'foto' ? null : archivo
    const md5 = /^\/api\/disenos\/muestra\/([0-9a-f]{32})$/.exec(diseno.muestra_url || '')?.[1]
    const key = original ? claveR2(original.md5, original.ext) : md5 ? `muestras/${md5}.webp` : ''
    const datos = key ? await leerChico(key, MAX) : null
    if (!datos) return falla(que === 'dst' ? 'No se encontró el archivo .DST' : 'Este diseño no tiene foto', 404)
    return new Response(datos, {
      headers: { 'Content-Type': que === 'dst' ? 'application/octet-stream' : original ? 'image/png' : 'image/webp', 'Cache-Control': 'private, max-age=600', 'X-Content-Type-Options': 'nosniff' },
    })
  } catch (e) { return errorDisenos('GET /api/disenos/[id]/vitrina/fuente', e, { id, que }) }
}
