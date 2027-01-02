// POST /api/mandi/venta/cotizar { lineas, entrega } → { compra } con precios del servidor
export const dynamic = 'force-dynamic'

import { rutaTablet, json, respuestaFaltan, sinPersonalizado } from '@/lib/ventaTienda/ruta'
import { leerCompra } from '@/lib/ventaTienda/entrada'
import { cotizar } from '@/lib/ventaTienda/cotizar'

export const POST = rutaTablet('/api/mandi/venta/cotizar', async (req, { ajustes }) => {
  const pedido = leerCompra(await req.json().catch(() => null))
  if (pedido.error) return json({ error: pedido.error }, 400)
  const apagado = sinPersonalizado(pedido, ajustes)
  if (apagado) return apagado
  const r = await cotizar(pedido)
  return r.faltan ? respuestaFaltan(r.faltan) : json({ compra: r.compra })
})
