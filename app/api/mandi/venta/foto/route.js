// La foto que el cliente tiene en su celular, para el personalizado de la tablet.
// POST             → { clave, url, minutos }  lo que va en el QR
// GET ?clave=…     → { archivos: [{ n, url }] }  las que ya llegaron (la dirección sirve 10 minutos)
export const dynamic = 'force-dynamic'

import { rutaTablet, json, ID_VENTA } from '@/lib/ventaTienda/ruta'
import { crearClaveFoto, leerFotos } from '@/lib/db/fotosTienda'
import { claveTemporal, MINUTOS_FOTO } from '@/lib/ventaTienda/foto'
import { urlDescarga } from '@/lib/r2'
import { ORIGEN_CRM } from '@/lib/origenes'

const APAGADO = () => json({ error: 'El personalizado no está disponible ahora.' }, 403)

export const POST = rutaTablet('/api/mandi/venta/foto', async (_req, { ajustes }) => {
  if (!ajustes.personalizado) return APAGADO()
  const clave = await crearClaveFoto()
  return json({ clave, url: `${ORIGEN_CRM}/foto/${clave}`, minutos: MINUTOS_FOTO })
})

export const GET = rutaTablet('/api/mandi/venta/foto', async (req, { ajustes }) => {
  if (!ajustes.personalizado) return APAGADO()
  const clave = new URL(req.url).searchParams.get('clave') || ''
  const fila = ID_VENTA.test(clave) ? await leerFotos(clave) : null
  if (!fila) return json({ error: 'Ese código ya no sirve. Pide otro.' }, 404)
  const listas = fila.archivos.filter((a) => a.lista)
  return json({ archivos: await Promise.all(listas.map(async ({ n }) => ({ n, url: await urlDescarga(claveTemporal(clave, n, true), { segundos: 600 }) }))) })
})
