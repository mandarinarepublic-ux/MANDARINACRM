// lib/subirDiseno.js
//
// Subida de un archivo de diseño desde el navegador: huella md5 por trozos,
// consulta a /api/disenos/subida, PUT directo a R2 con progreso y confirmación.
// Sin React y sin `@/` (se prueba con `node --test`).

import SparkMD5 from 'spark-md5'
import { EXT_PROHIBIDAS, extDe } from './disenos.js'

const TROZO = 4 * 1024 * 1024
const MAX_BYTES = 5 * 1024 ** 3

/** md5 del archivo leyendo de a 4 MB, así un archivo de 1 GB no llena la memoria. */
export async function md5DeArchivo(file, onProgreso) {
  const spark = new SparkMD5.ArrayBuffer()
  const total = file.size
  for (let desde = 0; desde < total; desde += TROZO) {
    spark.append(await file.slice(desde, Math.min(desde + TROZO, total)).arrayBuffer())
    onProgreso?.(Math.min(1, (desde + TROZO) / total))
  }
  return spark.end()
}

/** '140 MB', '850 KB', '1,2 GB' (coma decimal; decimal solo en GB y MB < 10). */
export function pesoLegible(bytes) {
  const n = Number(bytes) || 0
  const dec = (v) => String(Math.round(v * 10) / 10).replace('.', ',')
  if (n >= 1024 ** 3) return `${dec(n / 1024 ** 3)} GB`
  if (n >= 1024 ** 2) {
    const mb = n / 1024 ** 2
    return mb < 10 ? `${dec(mb)} MB` : `${Math.round(mb)} MB`
  }
  if (n >= 1024) return `${Math.round(n / 1024)} KB`
  return `${n} B`
}

/** Mensaje de error si el archivo no se puede subir; '' si está bien (mismos textos que el servidor). */
export function validarArchivo(file) {
  const ext = extDe(file?.name)
  if (!ext) return 'El archivo no tiene extensión'
  if (EXT_PROHIBIDAS.includes(ext)) return `No se aceptan archivos .${ext}`
  if (!file.size || file.size > MAX_BYTES) return 'El archivo está vacío o pesa más de 5 GB'
  return ''
}

async function postJson(url, cuerpo) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const e = new Error(data.error || `Error ${res.status}`)
    e.status = res.status
    throw e
  }
  return data
}

// PUT a R2 con XMLHttpRequest (fetch no da progreso de subida).
function putR2(url, file, onProgreso) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgreso?.(e.loaded / e.total)
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      const e = new Error(`No se pudo subir el archivo (${xhr.status})`)
      e.reintentable = xhr.status >= 500
      reject(e)
    }
    xhr.onerror = () => {
      const e = new Error('Se cortó la conexión al subir el archivo')
      e.reintentable = true
      reject(e)
    }
    xhr.send(file)
  })
}

/**
 * Solo la parte de R2: huella md5 y, si la biblioteca no lo tiene, PUT directo.
 * NO registra nada en la base (eso lo hace quien llama: confirmar o biblioteca).
 * Devuelve { md5, bytes, nombre, key, existe } (`existe` = ya estaba, no se subió).
 */
export async function subirAR2(file, { onFase, md5: md5Previo } = {}) {
  const invalido = validarArchivo(file)
  if (invalido) throw new Error(invalido)

  let md5 = md5Previo
  if (!md5) {
    onFase?.('huella', 0)
    md5 = await md5DeArchivo(file, (p) => onFase?.('huella', p))
  }
  const base = { md5, bytes: file.size, nombre: file.name }

  const sub = await postJson('/api/disenos/subida', base)
  if (sub.existe) return { ...base, key: undefined, existe: true, archivo: sub.archivo }

  onFase?.('subiendo', 0)
  const alProgreso = (p) => onFase?.('subiendo', p)
  try {
    await putR2(sub.url, file, alProgreso)
  } catch (e) {
    if (!e.reintentable) throw e
    onFase?.('subiendo', 0) // un reintento automático
    await putR2(sub.url, file, alProgreso)
  }
  return { ...base, key: sub.key, existe: false }
}

/** PUT de un Blob a una URL firmada (la foto de muestra). */
export const subirBlob = (url, blob) => putR2(url, blob)

export { postJson }

/**
 * Sube un archivo y lo deja confirmado en la biblioteca.
 * onFase('huella'|'subiendo'|'confirmando', progreso 0..1)
 * Devuelve { archivo, itemIds, reutilizado }. Lanza Error con el mensaje de la ruta.
 */
export async function subirDiseno(file, { pedidoId, itemId, area, baseArchivoId, soloEsta, onFase } = {}) {
  const { md5, key, existe } = await subirAR2(file, { onFase })
  const base = { md5, bytes: file.size, nombre: file.name }
  const reutilizado = existe

  onFase?.('confirmando', 1)
  const r = await postJson('/api/disenos/confirmar', {
    ...base, key, pedidoId, itemId, area, baseArchivoId, soloEsta,
  })
  return { archivo: r.archivo, itemIds: r.itemIds ?? [], reutilizado }
}
