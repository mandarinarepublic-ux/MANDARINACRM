// POST /api/disenos/biblioteca — sube a la biblioteca un diseño SUELTO (sin pedido) o agrega
// archivos a uno existente. Solo ADMIN y DISEÑO.
// body { nombre, coleccion, origen?, franquicia?, personaje?, carpeta?, muestraMd5?,
//        archivos: [{ md5, bytes, nombre, key? }] }   — diseño nuevo
//   o  { disenoId, archivos, muestraMd5? }               — agregar a uno que ya existe
// Los archivos ya los subió el navegador a R2 (/api/disenos/subida + PUT). Aquí se
// comprueba con HEAD que cada uno llegó entero y se registra. Un archivo que la biblioteca
// ya tenía (mismo md5) NO se mueve de su diseño: vuelve en `yaEstaban`.
// Responde { diseno, archivos, yaEstaban: [{ nombre, disenoId, disenoNombre }] }.
import { contextoDisenos, errorDisenos, falla, MD5_RE, MAX_BYTES } from '@/lib/disenosRuta'
import { archivosPorMd5s, guardarDisenoBiblioteca, restaurarArchivo, restaurarDiseno } from '@/lib/db/disenos'
import { cabecera } from '@/lib/r2'
import { registrarEvento } from '@/lib/eventos'
import { claveR2, puedeSubirBiblioteca, validarSubidaBiblioteca, veredictoSubida } from '@/lib/disenos'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(req) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  const { usuario } = ctx
  if (!puedeSubirBiblioteca(usuario)) return falla('Solo ADMIN y DISEÑO suben diseños a la biblioteca', 403)
  try {
    const body = await req.json().catch(() => ({}))
    const v = validarSubidaBiblioteca(body, { md5Re: MD5_RE, maxBytes: MAX_BYTES })
    if (v.error) return falla(v.error, 400)
    const d = v.datos

    // 1) Los que ya estaban (por md5) no se vuelven a registrar.
    const existentes = await archivosPorMd5s(d.archivos.map((a) => a.md5))
    const yaEstaban = []
    const nuevos = []
    const vistos = new Set()
    for (const a of d.archivos) {
      if (vistos.has(a.md5)) continue // el mismo archivo dos veces en el lote
      vistos.add(a.md5)
      const ex = existentes.get(a.md5)
      if (ex) {
        if (ex.eliminado) await restaurarArchivo(ex.id)
        // Su diseño lo había quitado un ADMIN: subirlo otra vez lo devuelve a la biblioteca.
        if (ex.diseno?.eliminado) await restaurarDiseno(ex.diseno_id)
        yaEstaban.push({ nombre: a.nombre, disenoId: ex.diseno_id, disenoNombre: ex.diseno?.nombre || '' })
      } else {
        nuevos.push(a)
      }
    }

    // 2) Cada archivo nuevo tiene que estar ENTERO en R2 antes de registrarlo.
    for (const a of nuevos) {
      const key = claveR2(a.md5, a.ext)
      if (a.key !== key) return falla(`La llave de «${a.nombre}» no es válida`, 400)
      const cab = await cabecera(key)
      if (veredictoSubida({ md5: a.md5, bytes: a.bytes, cabecera: cab }) !== 'ok') {
        await registrarEvento({
          fuente: 'disenos', nivel: 'warn',
          mensaje: 'POST /api/disenos/biblioteca: el archivo no llegó completo a R2',
          detalle: { md5: a.md5, bytes: a.bytes, key, cabecera: cab },
        })
        return falla(`«${a.nombre}» no llegó completo, vuelve a intentar`, 409)
      }
    }

    // Todo el diseño ya estaba en la biblioteca: no se crea un diseño vacío.
    if (!nuevos.length && !d.disenoId) return Response.json({ diseno: null, archivos: [], yaEstaban })

    // 3) La foto de muestra (la subió el navegador a muestras/<md5>.webp).
    let muestraUrl = null
    // Solo la foto de una imagen que viene EN este mismo envío (no la de otro diseño).
    if (d.muestraMd5 && d.archivos.some((a) => a.md5 === d.muestraMd5)) {
      const cab = await cabecera(`muestras/${d.muestraMd5}.webp`)
      if (cab.existe && cab.bytes > 0) muestraUrl = `/api/disenos/muestra/${d.muestraMd5}`
    }

    const r = await guardarDisenoBiblioteca({ ...d, archivos: nuevos, muestraUrl, usuarioId: usuario.USUARIO_ID })
    return Response.json({ ...r, yaEstaban })
  } catch (e) {
    if (e?.status === 404) return falla(e.message, 404)
    return await errorDisenos('POST /api/disenos/biblioteca', e)
  }
}
