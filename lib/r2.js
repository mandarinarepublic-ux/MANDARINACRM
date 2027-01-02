// Bucket R2 de la Biblioteca de diseños (crm-disenos).
//
// Base: ind-vectores/lib/r2.js (mismo `prefirmar`), pero leyendo process.env y
// con el bucket fijo. El navegador sube y baja DIRECTO con URLs firmadas: los
// archivos (a veces cientos de MB) nunca pasan por Vercel.
//
// ☠️ A propósito NO hay función de borrar: un diseño se marca `eliminado` en la
// base y el archivo queda en el bucket. Borrar de R2 es irreversible.
import { AwsClient } from 'aws4fetch'

export const bucket = () => process.env.R2_BUCKET_DISENOS

export const cliente = () =>
  new AwsClient({
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    service: 's3',
    region: 'auto',
  })

export const endpoint = (key) =>
  `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${bucket()}/${key.split('/').map(encodeURIComponent).join('/')}`

async function prefirmar(method, key, segundos, extra = {}) {
  const url = new URL(endpoint(key))
  url.searchParams.set('X-Amz-Expires', String(segundos))
  for (const [k, v] of Object.entries(extra)) url.searchParams.set(k, v)
  const firmado = await cliente().sign(new Request(url, { method }), { aws: { signQuery: true } })
  return firmado.url
}

// Content-Disposition seguro: `filename` solo ASCII (sin tildes ni comillas) para
// navegadores viejos y `filename*` con el nombre real codificado (RFC 5987).
function disposicion(nombre) {
  const ascii =
    String(nombre)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7e]/g, '_')
      .replace(/["\;]/g, '_')
      .trim() || 'archivo'
  const utf8 = encodeURIComponent(String(nombre)).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
  return `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`
}

// El ETag de R2 llega entre comillas (y a veces con W/). Se guarda sin comillas
// y en minúsculas para compararlo con el MD5 que calcula el navegador.
export function limpiarEtag(valor) {
  return String(valor ?? '')
    .trim()
    .replace(/^W\//i, '')
    .replace(/^"+|"+$/g, '')
    .toLowerCase()
}

export const urlSubida = (key, segundos = 900) => prefirmar('PUT', key, segundos)

export const urlDescarga = (key, { descargarComo, segundos = 300 } = {}) =>
  prefirmar('GET', key, segundos, descargarComo ? { 'response-content-disposition': disposicion(descargarComo) } : {})

// Baja un archivo CHICO al servidor. Los grandes van directo al navegador con `urlDescarga`.
export async function leerChico(key, maxBytes) {
  const res = await cliente().fetch(endpoint(key))
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`R2 ${res.status} al leer ${key}`)
  if (Number(res.headers.get('content-length') || 0) > maxBytes) throw new Error(`${key} pesa más de ${maxBytes} bytes`)
  return res.arrayBuffer()
}

// HEAD firmado: confirma que el archivo llegó entero (tamaño y ETag) sin bajarlo.
export async function cabecera(key) {
  const res = await cliente().fetch(endpoint(key), { method: 'HEAD' })
  if (res.status === 404) return { existe: false, bytes: 0, etag: '' }
  if (!res.ok) throw new Error(`R2 ${res.status} al leer la cabecera de ${bucket()}/${key}`)
  return {
    existe: true,
    bytes: Number(res.headers.get('content-length') || 0),
    etag: limpiarEtag(res.headers.get('etag')),
  }
}
