// GET /api/ventas-tienda → { filas, abierta } las compras de la tablet, para quien lleva la tienda.
export const dynamic = 'force-dynamic'

import { rutaMostrador, json } from '@/lib/ventaTienda/ruta'
import { ventasRecientes, leerAjustes } from '@/lib/db/ventasTienda'
import { stickersDeVentas } from '@/lib/db/unidades'
import { armarLista, grupoDe, DIAS_LISTA } from '@/lib/ventaTienda/lista'

export const GET = rutaMostrador('/api/ventas-tienda', async (_req, { usuario }) => {
  const [todas, ajustes] = await Promise.all([ventasRecientes(DIAS_LISTA), leerAjustes()])
  const ventas = todas.filter((v) => grupoDe(v))
  return json({ filas: armarLista(ventas, await stickersDeVentas(ventas.map((v) => v.id)), usuario), abierta: ajustes.venta === true })
})
