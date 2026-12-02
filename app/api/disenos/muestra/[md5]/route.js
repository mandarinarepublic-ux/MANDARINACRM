// GET /api/disenos/muestra/<md5> — la imagen de vista previa de un diseño de la biblioteca.
// El bucket es privado: se responde un 302 a una URL firmada de R2 (`muestras/<md5>.webp`).
// Cualquier usuario con sesión. El 302 se guarda en el navegador casi una hora (la firma dura
// una hora), así que volver a la Biblioteca no vuelve a pasar por Vercel.
import { contextoDisenos, errorDisenos, falla, MD5_RE } from '@/lib/disenosRuta'
import { urlDescarga } from '@/lib/r2'

export const dynamic = 'force-dynamic'

export async function GET(req, { params }) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  const md5 = String(params.md5 || '').toLowerCase()
  if (!MD5_RE.test(md5)) return falla('Muestra no válida', 400)
  let url
  try { url = await urlDescarga(`muestras/${md5}.webp`, { segundos: 3600 }) }
  catch (e) { return errorDisenos('GET /api/disenos/muestra', e, { md5 }) }
  return new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'private, max-age=3000' } })
}
