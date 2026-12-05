// GET /api/disenos/archivo/[id]?item=<itemId>&usb=1 — registra la descarga y
// redirige (302) a una URL firmada de R2 con el nombre de archivo correcto.
// Cualquier usuario con sesión activa, y SOLO desde la computadora (celular → 403).
import { contextoDisenos, errorDisenos, falla } from '@/lib/disenosRuta'
import { archivoPorId, pedidosDeItems, registrarDescarga } from '@/lib/db/disenos'
import { getPedidoById } from '@/lib/db/pedidos'
import { urlDescarga } from '@/lib/r2'
import { nombreDescarga, nombreUsb } from '@/lib/disenos'
import { esCelularPeticion, MENSAJE_SOLO_COMPUTADORA } from '@/lib/dispositivo'

export const dynamic = 'force-dynamic'

export async function GET(req, { params }) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  const { usuario } = ctx
  // Desde el celular no se descarga (4-dic-2026). Es un enlace que se abre en el
  // navegador: se responde una página legible, no JSON.
  if (esCelularPeticion(req.headers)) {
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Descarga bloqueada</title></head><body style="font-family:system-ui,sans-serif;background:#111;color:#fff;padding:32px;text-align:center"><p style="font-size:48px;margin:0">📵</p><h1 style="font-size:20px">${MENSAJE_SOLO_COMPUTADORA}</h1><p style="color:#bbb">Abre el CRM en la computadora para bajar el archivo.</p><p><a href="javascript:history.back()" style="color:#f90">← Volver</a></p></body></html>`
    return new Response(html, { status: 403, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } })
  }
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
