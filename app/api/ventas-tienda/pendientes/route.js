// GET /api/ventas-tienda/pendientes → compras de la tienda que esperan una transferencia o De Una.
// ?celular= o ?pedido= busca las de un cliente, también las que ya se pagaron o se cerraron.
// Fuera del middleware: se defiende sola con su propia clave (rutaLoop).
export const dynamic = 'force-dynamic'

import { rutaLoop, json } from '@/lib/ventaTienda/ruta'
import { leerBusqueda, filaPendiente } from '@/lib/ventaTienda/loop'
import { buscarVentas } from '@/lib/db/ventasTienda'

export const GET = rutaLoop('/api/ventas-tienda/pendientes', async (req) => {
  const q = leerBusqueda(new URL(req.url).searchParams)
  if (q.error) return json({ ok: false, error: q.error }, 400)
  return json({ ok: true, compras: (await buscarVentas(q)).map((v) => filaPendiente(v)) })
})
