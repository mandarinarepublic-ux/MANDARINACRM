// lib/ventaTienda/foto.js — la foto que el cliente pasa de su celular a la tablet. Reglas puras.
export const MAX_FOTOS = 5
export const MINUTOS_FOTO = 10
export const HORAS_FOTO = 24
export const MAX_BYTES_FOTO = 15 * 1024 * 1024

const letras = (b, desde, texto) => [...texto].every((c, i) => b[desde + i] === c.charCodeAt(0))
const ES = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b[0] === 0x89 && letras(b, 1, 'PNG\r\n\x1a\n'),
  'image/webp': (b) => letras(b, 0, 'RIFF') && letras(b, 8, 'WEBP'),
}

/** `cabecera` = los primeros bytes de lo que de verdad llegó; antes de subir no hay. → { ok } | { error } */
export function validarFoto({ tipo, bytes, cabecera }) {
  if (!Object.hasOwn(ES, tipo)) return { error: 'Ese archivo no es una foto. Prueba con una captura de esa foto.' }
  if (!Number.isInteger(bytes) || bytes < 1) return { error: 'La foto llegó vacía. Intenta de nuevo.' }
  if (bytes > MAX_BYTES_FOTO) return { error: 'La foto pesa más de 15 MB. Prueba con una captura de esa foto.' }
  if (cabecera && !ES[tipo](cabecera)) return { error: 'Ese archivo no es una foto. Prueba con una captura de esa foto.' }
  return { ok: true }
}

/** 200 · 404 no existe · 410 ya venció */
export const estadoClave = (fila, ahora = Date.now()) => (!fila ? 404 : Date.parse(fila.vence_en) > ahora ? 200 : 410)

/** Aparta un lugar para una foto. → { n, archivos } | { error } */
export function pedirLugar(archivos, tipo) {
  if (archivos.length >= MAX_FOTOS) return { error: `Ya están tus ${MAX_FOTOS} fotos.` }
  const n = archivos.length + 1
  return { n, archivos: [...archivos, { n, tipo, lista: false }] }
}
/** La foto `n` llegó bien. null = ese lugar no existe. */
export const confirmarLugar = (archivos, n) =>
  (archivos.some((a) => a.n === n) ? archivos.map((a) => (a.n === n ? { ...a, lista: true } : a)) : null)

/** Dónde queda en R2. `revisada` = la copia que ya nadie de afuera puede cambiar. */
export const claveTemporal = (clave, n, revisada = false) => `tienda-temporal/${clave}/${n}${revisada ? '-ok' : ''}`
export const esTemporal = (key) => /^tienda-temporal\/[a-z0-9]{20}\/[1-5](-ok)?$/.test(String(key))
