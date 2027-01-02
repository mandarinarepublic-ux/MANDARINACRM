// lib/r2Temporal.js — tienda-temporal/: las fotos que pasan del celular del cliente a la tablet.
// Lo ÚNICO que se puede borrar de R2, y solo dentro de esa carpeta. Los diseños no se borran (lib/r2.js).
import { AwsV4Signer } from 'aws4fetch'
import { cliente, endpoint, bucket } from './r2.js'
import { esTemporal } from './ventaTienda/foto.js'

/** Dónde subir UNA foto: la firma amarra tamaño y tipo, así que no sirve para subir otra cosa. 5 minutos. */
export async function urlSubidaTemporal(key, { tipo, bytes }) {
  if (!esTemporal(key)) throw new Error(`No se sube fuera de tienda-temporal/: ${key}`)
  const url = new URL(endpoint(key))
  url.searchParams.set('X-Amz-Expires', '300')
  const firmado = await new AwsV4Signer({
    url, method: 'PUT', headers: { 'content-type': tipo, 'content-length': String(bytes) },
    accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    service: 's3', region: 'auto', signQuery: true, allHeaders: true,
  }).sign()
  return firmado.url.toString()
}

/** Copia dentro de tienda-temporal/, con el tipo que ya se revisó. */
export async function copiarTemporal(de, a, tipo) {
  if (!esTemporal(de) || !esTemporal(a)) throw new Error('copia fuera de tienda-temporal/')
  const res = await cliente().fetch(endpoint(a), {
    method: 'PUT',
    headers: { 'x-amz-copy-source': `/${bucket()}/${de}`, 'x-amz-metadata-directive': 'REPLACE', 'content-type': tipo },
  })
  // S3 puede responder 200 con un error adentro.
  if (!res.ok || /<Error>/.test(await res.text())) throw new Error(`R2 ${res.status} al copiar ${de}`)
}

/** Los primeros bytes de un archivo, para saber qué es de verdad. */
export async function leerInicio(key, bytes) {
  const res = await cliente().fetch(endpoint(key), { headers: { range: `bytes=0-${bytes - 1}` } })
  if (!res.ok) throw new Error(`R2 ${res.status} al leer ${key}`)
  return new Uint8Array(await res.arrayBuffer()).slice(0, bytes)
}

export async function borrarTemporal(key) {
  if (!esTemporal(key)) throw new Error(`No se borra fuera de tienda-temporal/: ${key}`)
  const res = await cliente().fetch(endpoint(key), { method: 'DELETE' })
  if (!res.ok && res.status !== 404) throw new Error(`R2 ${res.status} al borrar ${key}`)
}
