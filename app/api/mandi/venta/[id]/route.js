// GET   /api/mandi/venta/:id → { venta } en qué va el pago
// PATCH /api/mandi/venta/:id { celular } | { forma } mientras espera el pago
export const dynamic = 'force-dynamic'

import { rutaTablet, json, ventaDeTablet, formaPrendida } from '@/lib/ventaTienda/ruta'
import { ventaPublica } from '@/lib/ventaTienda/entrada'
import { celularEC } from '@/lib/checkoutTienda'
import { corregirCelular, cambiarForma } from '@/lib/ventaTienda/corregir'
import { motivoTope } from '@/lib/ventaTienda/topes'
import { contarVentas } from '@/lib/db/ventasTienda'
import { puedeCorregir } from '@/lib/ventaTienda/mensajes'
import { enviarFormaDePago, revisarTarjeta } from '@/lib/ventaTienda/cobro'
import { waitUntil } from '@vercel/functions'

const NO_ESTA = () => json({ error: 'No encontramos esa compra.' }, 404)

// Aunque se apague la venta, la que ya empezó tiene que poder terminar.
export const GET = rutaTablet('/api/mandi/venta/[id]', async (_req, { params }) => {
  let v = await ventaDeTablet(params.id)
  // Con esta pantalla abierta, a Payphone se le pregunta cada 10 segundos.
  if (v?.estado === 'ESPERA_PAGO' && await revisarTarjeta(v) === 'PAGADO') v = await ventaDeTablet(params.id)
  return v ? json({ venta: ventaPublica(v) }) : NO_ESTA()
}, { apagada: true })

export const PATCH = rutaTablet('/api/mandi/venta/[id]', async (req, { params, ajustes }) => {
  const venta = await ventaDeTablet(params.id)
  if (!venta) return NO_ESTA()
  const body = await req.json().catch(() => ({}))
  let nueva
  if (body?.celular !== undefined) {
    const celular = celularEC(body.celular)
    if (!celular) return json({ error: 'Celular no válido (ej. 0987654321)' }, 400)
    if (celular !== venta.cliente.celular) {
      if (!puedeCorregir(venta, celular)) return json({ error: 'Ya corregiste el celular varias veces. Pídele ayuda a la persona de la tienda.' }, 429)
      const { porCelular } = await contarVentas(celular)
      const tope = motivoTope({ porCelular, porHora: 0 })
      if (tope) return json({ error: tope }, 429)
    }
    nueva = await corregirCelular(venta, celular)
  } else if (formaPrendida(body?.forma, ajustes)) {
    // Antes de cambiar, una última pregunta: quizá ya pagó con el link.
    nueva = body.forma !== 'TARJETA' && await revisarTarjeta(venta, { ya: true }) === 'PAGADO'
      ? await ventaDeTablet(params.id) : await cambiarForma(venta, body.forma)
  } else return json({ error: 'Esa forma de pago no está disponible ahora. Elige otra.' }, 400)
  if (!nueva) return json({ error: 'Esa compra ya no está esperando el pago.' }, 409)
  waitUntil(enviarFormaDePago(nueva))   // al número corregido; al anterior no se le escribe más
  return json({ venta: ventaPublica(nueva) })
}, { apagada: true })
