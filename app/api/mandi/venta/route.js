// POST /api/mandi/venta { id, lineas, entrega, cliente, factura, forma, modo, totalC } → { venta }
// `id` lo inventa la tablet: repetirlo devuelve la misma compra, nunca otra.
// `totalC` es lo que el cliente vio; solo sirve para avisarle si cambió.
export const dynamic = 'force-dynamic'

import { rutaTablet, json, respuestaFaltan, sinPersonalizado, ventaDeTablet, formaPrendida, ID_VENTA } from '@/lib/ventaTienda/ruta'
import { leerCompra, leerCliente, ventaPublica } from '@/lib/ventaTienda/entrada'
import { cotizar } from '@/lib/ventaTienda/cotizar'
import { crearVenta } from '@/lib/ventaTienda/crear'
import { motivoTope } from '@/lib/ventaTienda/topes'
import { confirmarRetomada } from '@/lib/ventaTienda/retomar'
import { idRetomada, paraTablet } from '@/lib/ventaTienda/carrito'
import { contarVentas, leerVenta } from '@/lib/db/ventasTienda'
import { enviarFormaDePago } from '@/lib/ventaTienda/cobro'
import { waitUntil } from '@vercel/functions'

export const POST = rutaTablet('/api/mandi/venta', async (req, { ajustes }) => {
  const body = await req.json().catch(() => null)
  if (!ID_VENTA.test(String(body?.id || ''))) return json({ error: 'Compra inválida' }, 400)

  // Se cayó internet al confirmar y la tablet repite: se termina la que ya estaba.
  const ya = await ventaDeTablet(body.id)
  if (ya) {
    const r = await crearVenta({ id: ya.id, compra: ya.compra, cliente: ya.cliente, entrega: ya.entrega, forma: ya.forma, modo: ya.modo_pago, factura: ya.factura })
    waitUntil(enviarFormaDePago(r.venta))
    return json({ venta: ventaPublica(r.venta), repetida: true })
  }

  // La compra a medias que Jackeline abrió en la tablet: los datos ya están en el servidor.
  if (body.retomar !== undefined) {
    const carrito = ID_VENTA.test(String(body.retomar)) ? await leerVenta(body.retomar) : null
    if (!carrito || body.id !== idRetomada(carrito.id)) return json({ error: 'Compra inválida' }, 400)
    if (!formaPrendida(body.forma, ajustes) || !['TOTAL', 'ABONO'].includes(body.modo)) return json({ error: 'Esa forma de pago no está disponible ahora. Elige otra.' }, 400)
    const r = await confirmarRetomada({ carrito, forma: body.forma, modo: body.modo, huella: body.huella })
    if (r.venta) { waitUntil(enviarFormaDePago(r.venta)); return json({ venta: ventaPublica(r.venta) }) }
    if (!r.vista?.compra) return json({ error: r.motivo || 'Ya no queda nada de esa compra. Puedes armar una nueva.' }, 409)
    return json({ error: 'Tu compra cambió. Revísala antes de pagar.', retoma: paraTablet(carrito, r.vista) }, 409)
  }

  const pedido = leerCompra(body)
  if (pedido.error) return json({ error: pedido.error }, 400)
  const apagado = sinPersonalizado(pedido, ajustes)
  if (apagado) return apagado
  // Así se hace: sin la imagen final el taller no sabría qué.
  if (pedido.lineas.some((l) => l.origen === 'PERSONALIZADO' && !l.fotos?.fotoPecho)) return json({ error: 'No llegó la imagen de tu diseño. Intenta de nuevo.' }, 400)
  const factura = body.factura === true
  const c = leerCliente(body, { factura })
  if (c.errores) return json({ error: 'Revisa tus datos.', errores: c.errores }, 400)
  if (!formaPrendida(body.forma, ajustes)) return json({ error: 'Esa forma de pago no está disponible ahora. Elige otra.' }, 400)
  if (!['TOTAL', 'ABONO'].includes(body.modo)) return json({ error: 'Elige si pagas todo o un abono.' }, 400)
  const tope = motivoTope(await contarVentas(c.cliente.celular))
  if (tope) return json({ error: tope }, 429)

  const cot = await cotizar(pedido)
  if (cot.faltan) return respuestaFaltan(cot.faltan)
  const { compra } = cot
  if (body.totalC !== compra.totalC) {
    return json({ error: `El precio cambió a $${(compra.totalC / 100).toFixed(2)}. ¿Seguimos?`, compra }, 409)
  }

  const r = await crearVenta({ id: body.id, compra, cliente: c.cliente, entrega: c.entrega, forma: body.forma, modo: body.modo, factura })
  // Alguien se llevó la última entre la cotización y este momento.
  if (r.faltan) return respuestaFaltan(r.faltan)
  waitUntil(enviarFormaDePago(r.venta))
  return json({ venta: ventaPublica(r.venta), repetida: r.repetida })
})
