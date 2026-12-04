// Ayudas de la pantalla Biblioteca (puras, sin React).
export const EXT_BORDADO = ['dst', 'pes', 'exp', 'jef']
export const MIN_BUSQUEDA = 3          // menos letras que esto = los más recientes
export const ESPERA_BUSQUEDA_MS = 300

const ICONOS = {
  dst: '🧵', pes: '🧵', exp: '🧵', jef: '🧵',
  ai: '✏️', eps: '✏️', svg: '✏️', cdr: '✏️', pdf: '📑',
  psd: '🖼️', png: '🖼️', jpg: '🖼️', jpeg: '🖼️',
}

/** Ícono grande para cuando el diseño no tiene foto de muestra. */
export const iconoExt = (ext) => ICONOS[String(ext || '').toLowerCase()] || '📄'

/** ¿Es un archivo de máquina de bordar (se puede bajar «para USB»)? */
export const esBordado = (ext) => EXT_BORDADO.includes(String(ext || '').toLowerCase())

/** ¿Lo escrito cuenta como búsqueda (≥ 3 letras)? Si no, se piden los más recientes. */
export const esBusqueda = (q) => String(q || '').trim().length >= MIN_BUSQUEDA

/** ¿Se creó hace menos de 7 días? */
export function esDeEstaSemana(creadoEn, ahora = Date.now()) {
  const t = new Date(creadoEn).getTime()
  return Number.isFinite(t) && ahora - t < 7 * 24 * 3600 * 1000 && ahora - t >= -3600 * 1000
}

// ── SUBIR A LA BIBLIOTECA ───────────────────────────────────────────────────

// Archivos que el navegador puede dibujar para sacar la foto de muestra.
export const EXT_IMAGEN = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg']
export const MAX_ARCHIVOS_LOTE = 2000

const extDeNombre = (n) => {
  const m = /\.([^./\\]+)$/.exec(String(n || ''))
  return m ? m[1].toLowerCase() : ''
}
/** ¿Se puede sacar la foto de muestra de este archivo en el navegador? */
export const esImagenMuestra = (nombre) => EXT_IMAGEN.includes(extDeNombre(nombre))

const sinExt = (n) => String(n || '').replace(/\.[^./\\]+$/, '')

/** Carpeta del archivo cuando se sube una carpeta entera ('ANIME/Goku/goku.ai' → 'ANIME/Goku'). */
export function carpetaDe(rutaRelativa) {
  const partes = String(rutaRelativa || '').split(/[\\/]/).filter(Boolean)
  return partes.length > 1 ? partes.slice(0, -1).join('/') : ''
}

/** Clave para juntar formatos del mismo diseño: sin tildes, mayúsculas ni separadores. */
export function claveNombre(nombre) {
  return sinExt(nombre)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[\s_\-.]+/g, ' ')
    .trim()
}

/** Nombre legible del diseño a partir del archivo ('goku_ssj-final.ai' → 'goku ssj final'). */
export function nombreLegible(nombre) {
  return sinExt(nombre).replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim() || String(nombre || '')
}

/**
 * Agrupa archivos en diseños. `archivos` = [{ nombre, ruta }] (ruta = webkitRelativePath o '').
 * Con `juntar`, los archivos de la MISMA carpeta con el mismo nombre (goku.ai + goku.dst + goku.png)
 * son un solo diseño; sin `juntar`, cada archivo es un diseño.
 * Devuelve [{ clave, nombre, carpeta, indices: [i…] }] en el orden en que aparecen.
 */
export function agruparArchivos(archivos, { juntar = true } = {}) {
  const grupos = new Map()
  archivos.forEach((a, i) => {
    const carpeta = carpetaDe(a.ruta)
    const clave = juntar ? `${carpeta.toLowerCase()}|${claveNombre(a.nombre)}` : `#${i}`
    if (!grupos.has(clave)) grupos.set(clave, { clave, nombre: nombreLegible(a.nombre), carpeta, indices: [] })
    grupos.get(clave).indices.push(i)
  })
  return [...grupos.values()]
}

/** De los archivos de un grupo, el que sirve de foto: el primer PNG/JPG…; -1 si no hay. */
export function indiceMuestra(archivos, indices) {
  return indices.find((i) => esImagenMuestra(archivos[i]?.nombre)) ?? -1
}
