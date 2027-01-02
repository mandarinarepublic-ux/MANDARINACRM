// POST /api/ventas-tienda/confirmar { ventaId, monto, comprobante, foto?, notas? }
// El Loop ya revisó el comprobante: la compra de la tienda queda pagada. Nunca crea otro pedido.
// Fuera del middleware: se defiende sola con su propia clave (rutaLoop).
export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { rutaLoop, json } from '@/lib/ventaTienda/ruta'
import { leerConfirmacion, confirmarDesdeLoop } from '@/lib/ventaTienda/loop'
import { confirmarVenta } from '@/lib/ventaTienda/confirmar'
import { otroPago } from '@/lib/ventaTienda/mostrador'
import { leerVenta, reservarComprobante } from '@/lib/db/ventasTienda'
import { comprobanteUsado } from '@/lib/db/pagos'

export const POST = rutaLoop('/api/ventas-tienda/confirmar', async (req, { quien }) => {
  const { datos, error } = leerConfirmacion(await req.json().catch(() => null))
  if (error) return json({ ok: false, error }, 400)
  const r = await confirmarDesdeLoop({ datos, quien, leer: leerVenta, yaUsado: comprobanteUsado, otroPago, reservar: reservarComprobante, confirmar: confirmarVenta })
  return json(r.cuerpo, r.status)
})
