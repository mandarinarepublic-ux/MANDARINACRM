// PATCH /api/disenos/prenda — body { itemIds, area, llevaCambios }.
// Marca o desmarca «lleva cambios» en esas prendas. Exige puedeFijarDiseno sobre
// el pedido de cada prenda (el vendedor, solo en los suyos).
import { contextoDisenos, errorDisenos, esDuenoDelPedido, falla } from '@/lib/disenosRuta'
import { marcarLlevaCambios } from '@/lib/db/disenos'
import { getPedidoById } from '@/lib/db/pedidos'
import { areasDe, puedeFijarDiseno } from '@/lib/disenos'

export const dynamic = 'force-dynamic'

export async function PATCH(req) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  const { usuario } = ctx
  try {
    const body = await req.json().catch(() => ({}))
    const area = String(body.area ?? '').trim().toUpperCase()
    const itemIds = Array.isArray(body.itemIds) ? [...new Set(body.itemIds.map(String))] : []
    if (!itemIds.length || itemIds.length > 200 || !area) return falla('Faltan las prendas o el área', 400)

    // Cada prenda se valida contra su pedido (el pedido sale del código del ítem).
    const pedidos = new Map()
    for (const itemId of itemIds) {
      const pedidoId = itemId.replace(/-\d+$/, '')
      if (!pedidos.has(pedidoId)) pedidos.set(pedidoId, await getPedidoById(pedidoId).catch(() => null))
      const pedido = pedidos.get(pedidoId)
      const item = (pedido?.items || []).find((it) => it.ITEM_ID === itemId)
      if (!item) return falla('Una de las prendas no existe', 400)
      if (!areasDe(item.AREA).includes(area)) return falla('Esa prenda no lleva esa área', 400)
      if (!puedeFijarDiseno(usuario, area, { esDuenoPedido: esDuenoDelPedido(usuario, pedido) })) {
        return falla('No tienes permiso para cambiar el diseño de estas prendas', 403)
      }
    }

    await marcarLlevaCambios({ itemIds, area, valor: !!body.llevaCambios })
    return Response.json({ ok: true, itemIds })
  } catch (e) {
    return await errorDisenos('PATCH /api/disenos/prenda', e)
  }
}
