// POST /api/ventas-tienda/carrito { celular } → { carritos } compras a medias de ese cliente
//                                 { abrir: id } → { codigo } para abrirla en la tablet, una vez y por 10 minutos
export const dynamic = 'force-dynamic'

import { rutaMostrador, json, ID_VENTA } from '@/lib/ventaTienda/ruta'
import { celularEC } from '@/lib/checkoutTienda'
import { carritosDe, leerVenta } from '@/lib/db/ventasTienda'
import { codigoPara } from '@/lib/ventaTienda/retomar'
import { vencido } from '@/lib/ventaTienda/carrito'
import { primerNombre, prendasDe } from '@/lib/ventaTienda/mensajes'

export const POST = rutaMostrador('/api/ventas-tienda/carrito', async (req) => {
  const body = await req.json().catch(() => null)
  if (body?.abrir !== undefined) {
    const v = ID_VENTA.test(String(body.abrir)) ? await leerVenta(body.abrir) : null
    if (v?.estado !== 'CARRITO' || vencido(v)) return json({ error: 'Esa compra ya no se puede abrir. Búscala otra vez.' }, 409)
    return json({ codigo: await codigoPara(v) })
  }
  const celular = celularEC(body?.celular)
  if (!celular) return json({ error: 'Celular no válido (ej. 0987654321)' }, 400)
  const carritos = (await carritosDe(celular)).filter((v) => !vencido(v))
  return json({ carritos: carritos.map((v) => ({ id: v.id, nombre: primerNombre(v.cliente.nombre), prendas: prendasDe(v), totalC: v.total_c, desde: v.carrito_desde })) })
})
