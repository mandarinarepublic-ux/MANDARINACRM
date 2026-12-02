// PATCH /api/disenos/prenda — body { itemIds, area, llevaCambios }.
// Marca o desmarca «lleva cambios» en esas prendas. Exige puedeFijarDiseno sobre
// el pedido de cada prenda (el vendedor, solo en los suyos).
import { contextoDisenos, errorDisenos, esDuenoDelPedido, falla } from '@/lib/disenosRuta'
import { marcarLlevaCambios, pedidosDeItems } from '@/lib/db/disenos'
import { getPedidoById } from '@/lib/db/pedidos'
import { areasDe, pedidoUnicoDeItems, puedeFijarDiseno } from '@/lib/disenos'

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

    // El pedido sale de la base (nunca del texto del item_id) y todas las prendas
    // tienen que ser de UN solo pedido.
    const unico = pedidoUnicoDeItems(itemIds, await pedidosDeItems(itemIds))
    if (!unico.ok) {
      return falla(unico.motivo === 'varios'
        ? 'Las prendas tienen que ser del mismo pedido'
        : 'Una de las prendas no existe', 400)
    }
    const pedido = await getPedidoById(unico.pedidoId)
    const esDueno = esDuenoDelPedido(usuario, pedido)
    for (const itemId of itemIds) {
      const item = (pedido?.items || []).find((it) => it.ITEM_ID === itemId)
      if (!item) return falla('Una de las prendas no existe', 400)
      if (!areasDe(item.AREA).includes(area)) return falla('Esa prenda no lleva esa área', 400)
      if (!puedeFijarDiseno(usuario, area, { esDuenoPedido: esDueno })) {
        return falla('No tienes permiso para cambiar el diseño de estas prendas', 403)
      }
    }

    await marcarLlevaCambios({ itemIds, area, valor: !!body.llevaCambios })
    return Response.json({ ok: true, itemIds })
  } catch (e) {
    return await errorDisenos('PATCH /api/disenos/prenda', e)
  }
}
