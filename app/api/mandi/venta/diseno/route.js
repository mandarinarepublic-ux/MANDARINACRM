// POST /api/mandi/venta/diseno { filename } → firma para subir UNA imagen del personalizado.
// La tablet no entra a las subidas del personal: aquí la carpeta es fija y solo pasan imágenes.
export const dynamic = 'force-dynamic'

import { rutaTablet, json } from '@/lib/ventaTienda/ruta'
import { revisarLimite, MENSAJE_TOPE } from '@/lib/limitePublico'
import { firmarSubida } from '@/lib/firmaCloudinary'

export const POST = rutaTablet('/api/mandi/venta/diseno', async (req, { ajustes }) => {
  if (!ajustes.personalizado) return json({ error: 'El personalizado no está disponible ahora.' }, 403)
  if (!(await revisarLimite({ req, accion: 'disenoTablet' })).ok) return json({ error: MENSAJE_TOPE }, 429)
  const body = await req.json().catch(() => null)
  // Un número al azar en el nombre: dos imágenes en el mismo instante no se pisan.
  const filename = `${Math.random().toString(36).slice(2, 8)}-${String(body?.filename ?? '').slice(-60)}`
  const firma = firmarSubida({ tipo: 'tienda', filename, formatos: 'jpg,png,svg,webp' })
  if (!firma) throw new Error('Cloudinary no configurado')
  return json(firma)
})
