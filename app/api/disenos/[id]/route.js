// GET /api/disenos/[id] — la ficha de un diseño. Cualquier usuario con sesión.
// Las últimas descargas son solo para ADMIN y se deciden con el rol de la
// cookie (nunca con un parámetro del navegador).
// DELETE /api/disenos/[id] — quita el diseño de la biblioteca. SOLO ADMIN (rol de la cookie).
import { contextoDisenos, errorDisenos, falla } from '@/lib/disenosRuta'
import { eliminarDiseno, fichaDiseno } from '@/lib/db/disenos'
import { registrarEvento } from '@/lib/eventos'
import { retirar } from '@/lib/db/vitrina'
import { borrarImagenes, publicarIndice } from '@/lib/vitrinaPublicar'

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

export async function DELETE(_req, { params }) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  const { usuario } = ctx
  if (usuario.ROL !== 'ADMIN') return falla('Solo ADMIN puede quitar diseños de la biblioteca', 403)
  try {
    const id = Number(params.id)
    if (!Number.isInteger(id) || id <= 0) return falla('Diseño no válido', 400)
    const ids = await eliminarDiseno(id)
    if (!ids.length) return falla('Ese diseño ya no está en la biblioteca', 404)
    // Si estaba en la web, también sale de ahí. Un fallo aquí no deshace el borrado: queda en ERRORES.
    try {
      const fuera = await retirar(ids)
      if (fuera.length) {
        await publicarIndice()
        const quedan = await borrarImagenes(fuera)
        if (quedan.length) throw new Error(`imágenes sin borrar: ${quedan.join(', ')}`)
      }
    } catch (e) {
      await registrarEvento({ fuente: 'disenos', nivel: 'error', mensaje: `Vitrina web: el diseño ${id} se borró pero sigue en la web: ${e?.message}`, detalle: { ids } })
    }
    await registrarEvento({
      fuente: 'disenos', nivel: 'ok',
      mensaje: `Diseño ${id} quitado de la biblioteca por ${usuario.NOMBRE || usuario.USUARIO_ID}`,
      detalle: { ids, usuario: usuario.USUARIO_ID },
    })
    return Response.json({ ok: true, ids })
  } catch (e) {
    return await errorDisenos('DELETE /api/disenos/[id]', e)
  }
}
