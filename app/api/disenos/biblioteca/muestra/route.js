// POST /api/disenos/biblioteca/muestra — body { md5 } (huella de la IMAGEN original).
// Devuelve una URL PUT firmada (15 min) para `muestras/<md5>.webp`: la foto de muestra que
// el navegador saca de un PNG/JPG al subir un diseño. Solo ADMIN y DISEÑO.
// ☠️ Si esa foto YA existe NO se da URL ({ existe:true }): con la huella de otro diseño
// (se ve en su muestra_url) se podría pisar su foto. Las fotos no se reemplazan.
import { contextoDisenos, errorDisenos, falla, MD5_RE } from '@/lib/disenosRuta'
import { cabecera, urlSubida } from '@/lib/r2'
import { puedeSubirBiblioteca } from '@/lib/disenos'

export const dynamic = 'force-dynamic'

export async function POST(req) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  if (!puedeSubirBiblioteca(ctx.usuario)) return falla('Solo ADMIN y DISEÑO suben diseños a la biblioteca', 403)
  try {
    const body = await req.json().catch(() => ({}))
    const md5 = String(body.md5 ?? '').toLowerCase()
    if (!MD5_RE.test(md5)) return falla('Huella inválida', 400)
    const key = `muestras/${md5}.webp`
    const cab = await cabecera(key)
    if (cab.existe) return Response.json({ existe: true })
    return Response.json({ existe: false, url: await urlSubida(key, 900) })
  } catch (e) {
    return await errorDisenos('POST /api/disenos/biblioteca/muestra', e)
  }
}
