// La compra que el cliente dejó a medias en la tienda, desde el link de su WhatsApp.
// GET  → { estado, … } lo que puede ver (lib/ventaTienda/carrito.js, estadoPublico)
// POST { forma, modo, huella } → crea la compra nueva y le manda cómo pagar
// Sin sesión: se defiende con la clave al azar de la compra (20 caracteres), 7 días y un tope por IP.
export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { json, ID_VENTA } from '@/lib/ventaTienda/ruta'
import { revisarLimite, MENSAJE_TOPE } from '@/lib/limitePublico'
import { leerAjustes, leerVenta } from '@/lib/db/ventasTienda'
import { leerLinkPago } from '@/lib/db/linksPago'
import { ventaActual, abrirCarrito, confirmarRetomada } from '@/lib/ventaTienda/retomar'
import { estadoPublico, formasCelular } from '@/lib/ventaTienda/carrito'
import { enviarFormaDePago, revisarTarjeta } from '@/lib/ventaTienda/cobro'
import { registrarEvento } from '@/lib/eventos'

const NO_ESTA = () => json({ error: 'No encontramos esta compra. Revisa que el link esté completo.' }, 404)

const ruta = (accion, hacer) => async (req, { params }) => {
  try {
    const clave = String(params.clave || '')
    if (!ID_VENTA.test(clave)) return NO_ESTA()
    if (!(await revisarLimite({ req, accion, checkoutId: clave })).ok) return json({ error: MENSAJE_TOPE }, 429)
    const [v, ajustes] = await Promise.all([ventaActual(clave), leerAjustes()])
    return await hacer(req, v, ajustes)
  } catch (e) {
    console.error(`${req.method} /api/publico/compra:`, e)
    await registrarEvento({ fuente: 'otro', nivel: 'error', mensaje: `Compra desde el link: falló ${req.method}: ${e.message}` })
    return json({ error: 'No pudimos seguir ahora. Intenta de nuevo en un momento.' }, 500)
  }
}

async function responder(v, ajustes, extra = {}) {
  const primero = estadoPublico(v, { ajustes })
  if (!primero) return NO_ESTA()
  // Solo se cotiza lo que de verdad se puede retomar.
  const vista = primero.estado === 'CARRITO' ? extra.vista || await abrirCarrito(v) : null
  const link = primero.estado === 'ESPERA' && v.link_id ? (await leerLinkPago(v.link_id))?.link : null
  return json({ ...estadoPublico(v, { ajustes, vista, link }), ...(extra.error && { error: extra.error }) }, extra.error ? 409 : 200)
}

export const GET = ruta('compraVer', async (_req, v, ajustes) => {
  if (v?.estado === 'ESPERA_PAGO' && await revisarTarjeta(v) === 'PAGADO') v = await leerVenta(v.id)
  return responder(v, ajustes)
})

export const POST = ruta('compraPagar', async (req, v, ajustes) => {
  const body = await req.json().catch(() => null)
  // Ya la confirmó (o la pagó): se muestra cómo va, no se crea otra.
  if (estadoPublico(v, { ajustes })?.estado !== 'CARRITO') return responder(v, ajustes)
  if (!formasCelular(ajustes).includes(body?.forma)) return json({ error: 'Esa forma de pago no está disponible ahora. Elige otra.' }, 400)
  if (!['TOTAL', 'ABONO'].includes(body.modo)) return json({ error: 'Elige si pagas todo o un abono.' }, 400)
  const r = await confirmarRetomada({ carrito: v, forma: body.forma, modo: body.modo, huella: body.huella })
  if (r.motivo) return json({ error: r.motivo }, 409)
  if (r.vista) return responder(v, ajustes, { vista: r.vista, error: 'Tu compra cambió. Revísala antes de pagar.' })
  await enviarFormaDePago(r.venta)   // se espera: la pantalla necesita el link de tarjeta
  return responder(await leerVenta(r.venta.id), ajustes)
})
