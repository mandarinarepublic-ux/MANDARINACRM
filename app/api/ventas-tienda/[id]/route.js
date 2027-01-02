// GET  /api/ventas-tienda/:id → { hoja } con qué dibujar la hoja del cliente
// POST /api/ventas-tienda/:id { accion, … } → lo que puede cada quien: lib/ventaTienda/permisos.js
export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { rutaMostrador, json, ID_VENTA } from '@/lib/ventaTienda/ruta'
import { leerVenta } from '@/lib/db/ventasTienda'
import { puedeAccion } from '@/lib/ventaTienda/permisos'
import { HACER } from '@/lib/ventaTienda/mostrador'
import { datosHoja, recibirHoja } from '@/lib/ventaTienda/hoja'

const leer = async (id) => (ID_VENTA.test(String(id || '')) ? leerVenta(id) : null)
const NO_ESTA = () => json({ error: 'No encontramos esa compra.' }, 404)

export const GET = rutaMostrador('/api/ventas-tienda/[id]', async (_req, { params }) => {
  const venta = await leer(params.id)
  return venta ? json({ hoja: await datosHoja(venta) }) : NO_ESTA()
})

export const POST = rutaMostrador('/api/ventas-tienda/[id]', async (req, { params, usuario }) => {
  const venta = await leer(params.id)
  if (!venta) return NO_ESTA()
  const body = await req.json().catch(() => null) || {}
  // También sale aquí si la compra cambió mientras la persona miraba la lista.
  if (!puedeAccion(usuario, body.accion, venta)) return json({ error: 'Eso ya no se puede hacer con esta compra. Mira cómo quedó en la lista.' }, 409)
  const r = body.accion === 'hoja' ? await recibirHoja(venta, body.imagen) : await HACER[body.accion](venta, { quien: usuario.NOMBRE, body })
  return r.ok ? json(r) : json({ error: r.motivo }, r.status || 409)
})
