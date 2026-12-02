// GET /api/disenos/archivo/[id]?item=<itemId>&usb=1 — registra la descarga y
// redirige (302) a una URL firmada de R2 con el nombre de archivo correcto.
// Cualquier usuario con sesión activa.
import { contextoDisenos, errorDisenos, falla } from '@/lib/disenosRuta'
import { archivoPorId, pedidosDeItems, registrarDescarga } from '@/lib/db/disenos'
import { getPedidoById } from '@/lib/db/pedidos'
import { urlDescarga } from '@/lib/r2'
import { nombreDescarga, nombreUsb } from '@/lib/disenos'

export const dynamic = 'force-dynamic'

export async function GET(req, { params }) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  const { usuario } = ctx
  try {
    const id = Number(params.id)
    if (!Number.isInteger(id) || id <= 0) return falla('Archivo no válido', 400)
    const archivo = await archivoPorId(id)
    if (!archivo || archivo.eliminado) return falla('Ese archivo ya no está en la biblioteca', 404)

    const url = new URL(req.url)
    const itemId = url.searchParams.get('item') || null
    const usb = url.searchParams.get('usb') === '1'

    // El pedido del ítem se lee de la base (nunca del texto del item_id). Si el
    // ítem no existe, se descarga con el nombre original, sin error.
    let pedidoId = null
    let producto = ''
    if (itemId) {
      pedidoId = (await pedidosDeItems([itemId])).get(itemId) || null
      if (pedidoId) {
        const pedido = await getPedidoById(pedidoId).catch(() => null)
        producto = (pedido?.items || []).find((it) => it.ITEM_ID === itemId)?.PRODUCTO_NOMBRE || ''
      }
    }
    const conItem = !!pedidoId

    let descargarComo
    if (usb) {
      descargarComo = conItem
        ? nombreUsb({ pedidoId, itemId, ext: archivo.ext })
        : `${('A' + archivo.id).slice(0, 8)}.${String(archivo.ext).toUpperCase()}`
    } else if (conItem) {
      descargarComo = nombreDescarga({ itemId, producto, version: archivo.version, ext: archivo.ext })
    } else {
      descargarComo = archivo.nombre_original
    }

    await registrarDescarga({ archivoId: archivo.id, usuarioId: usuario.USUARIO_ID, itemId: conItem ? itemId : null, usb })
    return Response.redirect(await urlDescarga(archivo.r2_key, { descargarComo }), 302)
  } catch (e) {
    return await errorDisenos('GET /api/disenos/archivo/[id]', e)
  }
}
