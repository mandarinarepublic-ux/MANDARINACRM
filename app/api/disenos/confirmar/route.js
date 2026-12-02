// POST /api/disenos/confirmar — body { md5, bytes, nombre, key?, pedidoId?, itemId?,
// area?, baseArchivoId?, soloEsta? }.
// Verifica en R2 que el archivo llegó entero, lo registra (o reutiliza el que ya
// existía por md5) y, si viene itemId+area, lo fija en las prendas que cubre.
// Sin itemId (el vendedor adjuntando en Nuevo pedido) solo registra el archivo.
import { contextoDisenos, errorDisenos, esDuenoDelPedido, falla, MD5_RE, MAX_BYTES } from '@/lib/disenosRuta'
import { archivoPorMd5, crearArchivo, fijarEnPrendas, restaurarArchivo, vinculosDePedidos } from '@/lib/db/disenos'
import { getPedidoById } from '@/lib/db/pedidos'
import { cabecera } from '@/lib/r2'
import { registrarEvento } from '@/lib/eventos'
import {
  extDe, claveR2, EXT_PROHIBIDAS, areasDe, prendasQueCubre, puedeFijarDiseno, veredictoSubida,
} from '@/lib/disenos'

export const dynamic = 'force-dynamic'

export async function POST(req) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  const { usuario } = ctx
  try {
    const body = await req.json().catch(() => ({}))
    const md5 = String(body.md5 ?? '').toLowerCase()
    const bytes = Number(body.bytes)
    const nombre = String(body.nombre ?? '')
    const ext = extDe(nombre)
    const itemId = body.itemId ? String(body.itemId) : null
    const pedidoId = body.pedidoId ? String(body.pedidoId) : null
    const baseArchivoId = body.baseArchivoId ? Number(body.baseArchivoId) : null

    if (!MD5_RE.test(md5)) return falla('No se pudo leer el archivo (huella inválida)', 400)
    if (!Number.isInteger(bytes) || bytes <= 0 || bytes > MAX_BYTES) {
      return falla('El archivo está vacío o pesa más de 5 GB', 400)
    }
    if (!ext || EXT_PROHIBIDAS.includes(ext)) return falla('Ese tipo de archivo no se acepta', 400)
    if (baseArchivoId !== null && !Number.isInteger(baseArchivoId)) return falla('El archivo base no es válido', 400)

    // 1) Validar la prenda ANTES de escribir nada.
    let pedido = null
    let item = null
    let area = null
    let esDueno = false
    if (itemId) {
      area = String(body.area ?? '').trim().toUpperCase()
      if (!pedidoId || !area) return falla('Falta el pedido o el área de la prenda', 400)
      pedido = await getPedidoById(pedidoId)
      if (!pedido) return falla('No se encontró el pedido', 404)
      item = (pedido.items || []).find((it) => it.ITEM_ID === itemId)
      if (!item) return falla('Esa prenda no es de este pedido', 400)
      if (!areasDe(item.AREA).includes(area)) return falla('Esa prenda no lleva esa área', 400)
      esDueno = esDuenoDelPedido(usuario, pedido)
      if (!puedeFijarDiseno(usuario, area, { esDuenoPedido: esDueno })) {
        return falla('No tienes permiso para fijar el diseño de esta prenda', 403)
      }
    }

    // 2) El archivo: el que ya existía por md5, o el que acaba de llegar a R2.
    let archivo = await archivoPorMd5(md5)
    // Lo están subiendo de nuevo: el archivo eliminado vuelve a estar vigente.
    if (archivo?.eliminado) archivo = await restaurarArchivo(archivo.id)
    if (!archivo) {
      const key = claveR2(md5, ext)
      if (body.key !== key) return falla('La llave del archivo no es válida', 400)
      const cab = await cabecera(key)
      if (veredictoSubida({ md5, bytes, cabecera: cab }) !== 'ok') {
        await registrarEvento({
          fuente: 'disenos', nivel: 'warn',
          mensaje: 'POST /api/disenos/confirmar: el archivo no llegó completo a R2',
          detalle: { md5, bytes, key, cabecera: cab },
        })
        return falla('El archivo no llegó completo, vuelve a intentar', 409)
      }
      archivo = await crearArchivo({
        md5, bytes, ext, nombreOriginal: nombre,
        usuarioId: usuario.USUARIO_ID,
        itemIdOrigen: itemId,
        baseArchivoId,
        nombreDiseno: item?.PRODUCTO_NOMBRE || null,
        muestraUrl: item?.FOTO_PECHO_URL || null,
        r2Key: key,
      })
    }

    // 3) Fijar en las prendas (solo si vino una prenda).
    let itemIds = []
    if (itemId) {
      // Siempre con los vínculos del pedido (un archivo nuevo no pisa prendas ya fijadas
      // de otro archivo) y con la MISMA función que usa el cliente para «Aplica a N».
      // La prenda donde se soltó entra siempre (el usuario la eligió a propósito).
      const vinculos = body.soloEsta ? [] : await vinculosDePedidos([pedidoId])
      itemIds = [...new Set([
        itemId,
        ...prendasQueCubre(pedido.items, itemId, area, vinculos, { soloEsta: !!body.soloEsta }),
      ])]
      // Un vendedor dueño (que no es del taller) fija como 'vendedor'; el taller, como 'taller'.
      const comoVendedor = esDueno && !puedeFijarDiseno(usuario, area, { esDuenoPedido: false })
      await fijarEnPrendas({
        itemIds, area, pedidoId, archivoId: archivo.id,
        origenEleccion: comoVendedor ? 'vendedor' : 'taller',
        llevaCambios: false, usuarioId: usuario.USUARIO_ID,
      })
    }

    return Response.json({ archivo, itemIds })
  } catch (e) {
    return await errorDisenos('POST /api/disenos/confirmar', e)
  }
}
