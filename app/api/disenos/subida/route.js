// POST /api/disenos/subida — body { md5, bytes, nombre }.
// Si el archivo ya está en la biblioteca devuelve { existe:true, archivo } y no hay
// que subir nada; si no, una URL PUT prefirmada de 15 minutos hacia R2.
import { contextoDisenos, errorDisenos, falla, MD5_RE, MAX_BYTES } from '@/lib/disenosRuta'
import { archivoPorMd5, restaurarArchivo } from '@/lib/db/disenos'
import { urlSubida } from '@/lib/r2'
import { extDe, claveR2, EXT_PROHIBIDAS, puedeSubirAlgo } from '@/lib/disenos'

export const dynamic = 'force-dynamic'

export async function POST(req) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  // CORTE y DESPACHO nunca pueden fijar un diseño: no se les da la URL firmada.
  if (!puedeSubirAlgo(ctx.usuario)) return falla('No tienes permiso para subir archivos de diseño', 403)
  try {
    const body = await req.json().catch(() => ({}))
    const md5 = String(body.md5 ?? '').toLowerCase()
    const bytes = Number(body.bytes)
    const ext = extDe(body.nombre)

    if (!MD5_RE.test(md5)) return falla('No se pudo leer el archivo (huella inválida)', 400)
    if (!Number.isInteger(bytes) || bytes <= 0 || bytes > MAX_BYTES) {
      return falla('El archivo está vacío o pesa más de 5 GB', 400)
    }
    if (!ext) return falla('El archivo no tiene extensión', 400)
    if (EXT_PROHIBIDAS.includes(ext)) return falla(`No se aceptan archivos .${ext}`, 400)

    const archivo = await archivoPorMd5(md5)
    if (archivo) {
      // Lo están subiendo de nuevo: si estaba eliminado, vuelve a estar vigente.
      return Response.json({ existe: true, archivo: archivo.eliminado ? await restaurarArchivo(archivo.id) : archivo })
    }

    const key = claveR2(md5, ext)
    return Response.json({ existe: false, key, url: await urlSubida(key, 900) })
  } catch (e) {
    return await errorDisenos('POST /api/disenos/subida', e)
  }
}
