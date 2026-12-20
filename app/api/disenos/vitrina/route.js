// «Exponer a web»: la lista de candidatos y publicados. ADMIN y DISEÑO la ven; SOLO ADMIN aprueba.
// GET  → { filas, esAdmin }
// POST { accion:'aprobar'|'retirar'|'publicar', ids:[…] } → { ok, listos, fallos, enWeb, avisoIndice }
import { contextoDisenos, errorDisenos, falla } from '@/lib/disenosRuta'
import { puedeSubirBiblioteca } from '@/lib/disenos'
import { avisoDerechos, motivoBloqueo, MAX_POR_TANDA } from '@/lib/vitrina'
import { filaVitrina, imagenVitrina, listarVitrina, marcarAprobado, retirar } from '@/lib/db/vitrina'
import { publicarImagen, publicarIndice } from '@/lib/vitrinaPublicar'
import { registrarEvento } from '@/lib/eventos'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET() {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  if (!puedeSubirBiblioteca(ctx.usuario)) return falla('Solo Diseño y Administración ven esta pantalla', 403)
  try {
    const filas = (await listarVitrina()).map(({ diseno, ...f }) => ({ ...f, bloqueo: motivoBloqueo(diseno), aviso: avisoDerechos(diseno) }))
    return Response.json({ filas, esAdmin: ctx.usuario.ROL === 'ADMIN' })
  } catch (e) { return errorDisenos('GET /api/disenos/vitrina', e) }
}

async function aprobar(id, quien) {
  const fila = await filaVitrina(id)
  if (!fila) throw new Error('ya no es candidato')
  const bloqueo = motivoBloqueo(fila.diseno)
  if (bloqueo) throw new Error(bloqueo)
  const img = await imagenVitrina(id)
  await marcarAprobado(id, await publicarImagen(id, img.imagen_datos || img.imagen_url), quien)
}

export async function POST(req) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  const { usuario } = ctx
  if (usuario.ROL !== 'ADMIN') return falla('Solo un administrador aprueba lo que sale en la web', 403)
  const body = await req.json().catch(() => ({}))
  const accion = body?.accion
  const ids = [...new Set(Array.isArray(body?.ids) ? body.ids.map(Number) : [])]
  if (!['aprobar', 'retirar', 'publicar'].includes(accion)) return falla('Acción no válida', 400)
  if (accion !== 'publicar' && (!ids.length || ids.length > MAX_POR_TANDA || ids.some((n) => !Number.isInteger(n) || n <= 0))) {
    return falla(`Elige de 1 a ${MAX_POR_TANDA} diseños`, 400)
  }
  try {
    const quien = String(usuario.NOMBRE || usuario.USUARIO_ID)
    let listos = []
    const fallos = []
    if (accion === 'aprobar') {
      const r = await Promise.allSettled(ids.map((id) => aprobar(id, quien)))
      r.forEach((x, i) => (x.status === 'fulfilled' ? listos.push(ids[i]) : fallos.push({ id: ids[i], error: x.reason?.message || 'error' })))
    } else if (accion === 'retirar') listos = await retirar(ids)

    // La base ya quedó bien; si el índice falla se avisa y se puede repetir con «publicar».
    let enWeb = null, avisoIndice = ''
    try { enWeb = await publicarIndice() } catch (e) {
      avisoIndice = 'Se guardó, pero la web todavía no se actualizó. Toca «Actualizar la web».'
      await registrarEvento({ fuente: 'disenos', nivel: 'error', mensaje: `Vitrina web: no se publicó el índice: ${e?.message}`, detalle: { accion, ids } })
    }
    await registrarEvento({
      fuente: 'disenos', nivel: fallos.length ? 'aviso' : 'ok',
      mensaje: `Vitrina web: ${quien} · ${accion} ${listos.length}${fallos.length ? ` · ${fallos.length} con error` : ''}`, detalle: { ids, fallos, enWeb },
    })
    return Response.json({ ok: !fallos.length && !avisoIndice, listos, fallos, enWeb, avisoIndice })
  } catch (e) { return errorDisenos('POST /api/disenos/vitrina', e, { accion, ids }) }
}
