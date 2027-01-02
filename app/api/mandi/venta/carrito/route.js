// POST /api/mandi/venta/carrito { id, lineas, entrega, cliente, factura } → { guardada }
// La tablet se reinició sola con los datos ya escritos: la compra queda para retomarla.
export const dynamic = 'force-dynamic'

import { rutaTablet, json, sinPersonalizado, ID_VENTA } from '@/lib/ventaTienda/ruta'
import { leerCompra, leerCliente } from '@/lib/ventaTienda/entrada'
import { motivoTope } from '@/lib/ventaTienda/topes'
import { contarVentas } from '@/lib/db/ventasTienda'
import { guardarAbandonada } from '@/lib/ventaTienda/retomar'

export const POST = rutaTablet('/api/mandi/venta/carrito', async (req, { ajustes }) => {
  if (!ajustes.carrito) return json({ guardada: false })
  const body = await req.json().catch(() => null)
  if (!ID_VENTA.test(String(body?.id || ''))) return json({ error: 'Compra inválida' }, 400)
  const pedido = leerCompra(body)
  const factura = body.factura === true
  const c = leerCliente(body, { factura })
  if (!pedido.error && sinPersonalizado(pedido, ajustes)) return json({ guardada: false })
  if (!pedido.error && pedido.lineas.some((l) => l.origen === 'PERSONALIZADO' && !l.fotos?.fotoPecho)) return json({ guardada: false })
  // Con los datos a medias no se guarda nada: se borra, como siempre.
  if (pedido.error || c.errores || motivoTope(await contarVentas(c.cliente.celular))) return json({ guardada: false })
  return json({ guardada: await guardarAbandonada({ id: body.id, pedido, cliente: c.cliente, entrega: c.entrega, factura }) })
})
