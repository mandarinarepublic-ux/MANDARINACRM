// La hoja del cliente desde la tablet, apenas entra el pago.
// GET → { hoja } con qué dibujarla · POST { imagen } la manda por WhatsApp, una sola vez.
export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { rutaTablet, json, ventaDeTablet } from '@/lib/ventaTienda/ruta'
import { datosHoja, recibirHoja } from '@/lib/ventaTienda/hoja'

const RUTA = '/api/mandi/venta/[id]/hoja'
const pagada = async (id) => {
  const v = await ventaDeTablet(id)
  return v?.estado === 'PAGADA' ? v : null
}
const NO_ESTA = () => json({ error: 'No encontramos esa compra.' }, 404)

export const GET = rutaTablet(RUTA, async (_req, { params }) => {
  const v = await pagada(params.id)
  return v ? json({ hoja: await datosHoja(v) }) : NO_ESTA()
}, { apagada: true })

export const POST = rutaTablet(RUTA, async (req, { params }) => {
  const v = await pagada(params.id)
  if (!v) return NO_ESTA()
  const { imagen } = await req.json().catch(() => null) || {}
  const r = await recibirHoja(v, imagen)
  // El motivo es para el equipo (queda en Errores); el cliente no lo necesita.
  return r.ok ? json({ ok: true }) : json({ error: 'La hoja no salió.' }, r.status)
}, { apagada: true })
