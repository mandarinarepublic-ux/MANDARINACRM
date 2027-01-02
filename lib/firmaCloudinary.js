// lib/firmaCloudinary.js — la firma con la que el navegador sube DIRECTO a Cloudinary.
// El secreto nunca sale del servidor. Mismo esquema que /api/upload:
//   sha1( parámetros en orden alfabético + <apiSecret> )
import { createHash } from 'node:crypto'

/** `formatos` (p. ej. 'jpg,png') limita qué se puede subir con esa firma. null = Cloudinary sin configurar. */
export function firmarSubida({ tipo, filename = '', formatos = '' }, env = process.env) {
  const cloudName = env.CLOUDINARY_CLOUD_NAME
  const apiKey = env.CLOUDINARY_API_KEY
  const apiSecret = env.CLOUDINARY_API_SECRET
  if (!cloudName || !apiKey || !apiSecret) return null
  const folder = `mandarina-pro/${tipo}`
  const base = (filename || tipo).replace(/\.[^.]+$/, '').replace(/[^\w-]/g, '_') || tipo
  const timestamp = Math.round(Date.now() / 1000)
  const publicId = `${folder}/${base}_${Date.now()}`
  // NO se firman: file, cloud_name, resource_type ni api_key (Cloudinary los excluye).
  const firmado = `${formatos ? `allowed_formats=${formatos}&` : ''}folder=${folder}&public_id=${publicId}&timestamp=${timestamp}`
  const signature = createHash('sha1').update(firmado + apiSecret).digest('hex')
  return { cloudName, apiKey, timestamp, folder, publicId, signature, ...(formatos && { formatos }) }
}
