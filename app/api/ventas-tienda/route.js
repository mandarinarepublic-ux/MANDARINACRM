// GET /api/ventas-tienda → { filas, abierta } las compras de la tablet, para quien lleva la tienda.
export const dynamic = 'force-dynamic'

import { rutaMostrador, json } from '@/lib/ventaTienda/ruta'
import { ventasRecientes, leerAjustes } from '@/lib/db/ventasTienda'
import { stickersDeVentas } from '@/lib/db/unidades'
import { revisarTarjeta } from '@/lib/ventaTienda/cobro'
import { waitUntil } from '@vercel/functions'
import { armarLista, grupoDe, DIAS_LISTA } from '@/lib/ventaTienda/lista'

export const GET = rutaMostrador('/api/ventas-tienda', async (_req, { usuario }) => {
  const [todas, ajustes] = await Promise.all([ventasRecientes(DIAS_LISTA), leerAjustes()])
  const ventas = todas.filter((v) => grupoDe(v))
  // Sin demorar la lista: si alguna ya pagó con tarjeta, sale en la próxima vuelta.
  waitUntil(Promise.allSettled(ventas.filter((v) => v.estado === 'ESPERA_PAGO' && v.link_id).slice(0, 10).map((v) => revisarTarjeta(v))))
  return json({ filas: armarLista(ventas, await stickersDeVentas(ventas.map((v) => v.id)), usuario), abierta: ajustes.venta === true, guardadas: ajustes.carrito === true })
})
