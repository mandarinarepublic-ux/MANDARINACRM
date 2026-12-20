// Publica la vitrina en Cloudinary: una copia de cada imagen aprobada y el índice que lee la tienda.
import crypto from 'node:crypto'
import { indicePublico } from './vitrina.js'
import { listarVitrina } from './db/vitrina.js'

const CARPETA = 'vitrina-web'

async function llamar(accion, campos) {
  const { CLOUDINARY_CLOUD_NAME: nube, CLOUDINARY_API_KEY: llave, CLOUDINARY_API_SECRET: secreto } = process.env
  if (!nube || !llave || !secreto) throw new Error('Falta configurar Cloudinary')
  const { file, ...resto } = campos
  const firmados = { ...resto, invalidate: 'true', timestamp: String(Math.round(Date.now() / 1000)) }
  const texto = Object.keys(firmados).sort().map((k) => `${k}=${firmados[k]}`).join('&')
  const fd = new FormData()
  for (const [k, v] of Object.entries(firmados)) fd.append(k, v)
  fd.append('api_key', llave)
  fd.append('signature', crypto.createHash('sha1').update(texto + secreto).digest('hex'))
  if (file) fd.append('file', file)
  const res = await fetch(`https://api.cloudinary.com/v1_1/${nube}/${accion}`, { method: 'POST', body: fd, signal: AbortSignal.timeout(25000) })
  const d = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`Cloudinary ${res.status}: ${d?.error?.message || 'sin detalle'}`)
  return d
}

async function subir(tipo, campos) {
  const d = await llamar(`${tipo}/upload`, { ...campos, overwrite: 'true' })
  if (!d.secure_url) throw new Error('Cloudinary no devolvió la dirección')
  return d.secure_url
}

/** Borra la copia pública: quitar de la web es quitar también la imagen, no solo esconderla. */
export async function borrarImagen(id) {
  const d = await llamar('image/destroy', { public_id: `${CARPETA}/bor-${id}` })
  if (d.result !== 'ok' && d.result !== 'not found') throw new Error(`Cloudinary no borró la imagen: ${d.result}`)
}

/** Borra varias y devuelve los ids que no se pudieron. */
export async function borrarImagenes(ids) {
  const r = await Promise.allSettled(ids.map(borrarImagen))
  return ids.filter((_, i) => r[i].status === 'rejected')
}

/** Copia pública de una imagen (data URI o URL). El nombre público es solo el id. */
export const publicarImagen = (id, origen) => subir('image', { public_id: `${CARPETA}/bor-${id}`, file: origen })

/** Rehace el índice entero desde la base (repetirlo no hace daño). Devuelve cuántos diseños quedaron. */
export async function publicarIndice() {
  const indice = indicePublico(await listarVitrina())
  await subir('raw', { public_id: `${CARPETA}/indice.json`, file: new Blob([JSON.stringify(indice)], { type: 'application/json' }) })
  return indice.cat.reduce((s, c) => s + c.d.length, 0)
}
