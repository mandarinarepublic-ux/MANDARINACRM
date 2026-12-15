// GET /api/orquestador/arte/[id] — URL firmada (15 min) para que el navegador LEA un arte y arme
// la mesa, con su tamaño en píxeles. No cuenta como descarga: no toca descargas_diseno.
import { errorDisenos, falla } from '@/lib/disenosRuta'
import { contextoOrquestador } from '@/lib/orquestadorRuta'
import { archivoPorId } from '@/lib/db/disenos'
import { urlDescarga } from '@/lib/r2'
import { medidaImagen, sirveDeArte } from '@/lib/orquestador'
import { esCelularPeticion, MENSAJE_SOLO_COMPUTADORA } from '@/lib/dispositivo'

export const dynamic = 'force-dynamic'

export async function GET(req, { params }) {
  const ctx = await contextoOrquestador()
  if (!ctx.ok) return ctx.res
  if (esCelularPeticion(req.headers)) return falla(MENSAJE_SOLO_COMPUTADORA, 403)
  try {
    if (!/^\d{1,15}$/.test(String(params.id))) return falla('Archivo no válido', 400)
    const archivo = await archivoPorId(Number(params.id))
    if (!archivo || archivo.eliminado) return falla('Ese archivo ya no está en la biblioteca', 404)
    if (!sirveDeArte(archivo)) return falla('Para armar mesas el arte tiene que ser PNG, JPG o WebP', 400)
    const url = await urlDescarga(archivo.r2_key, { segundos: 900 })
    // El tamaño está al inicio del archivo: se leen 256 KB, no los 70 MB.
    const r = await fetch(url, { headers: { Range: 'bytes=0-262143' }, cache: 'no-store' })
    if (!r.ok) throw new Error(`R2 ${r.status} al leer ${archivo.r2_key}`)
    const medida = medidaImagen(new Uint8Array(await r.arrayBuffer()))
    if (!medida) return falla(`«${archivo.nombre_original}» no se puede leer como imagen`, 400)
    return Response.json({ id: archivo.id, nombre: archivo.nombre_original, url, ...medida })
  } catch (e) { return await errorDisenos('GET /api/orquestador/arte/[id]', e) }
}
