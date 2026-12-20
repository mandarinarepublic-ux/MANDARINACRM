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

/** Tipo de archivo para el filtro: minúsculas, JPEG = JPG; '' si no parece una extensión. */
export function tipoArchivo(ext) {
  const e = String(ext || '').trim().toLowerCase()
  if (!/^[a-z0-9]{1,10}$/.test(e)) return ''
  return e === 'jpeg' ? 'jpg' : e
}

/** Todo lo que se puede imprimir: el filtro «dtf» de la vitrina web. */
const EXT_DTF = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'pdf', 'ai', 'psd', 'eps', 'tif', 'tiff']

/** Extensiones guardadas que cubre un tipo del filtro ('jpg' → jpg y jpeg · 'dtf' → todo lo imprimible). */
export const extsDeTipo = (tipo) => (tipo === 'dtf' ? EXT_DTF : tipo === 'jpg' ? ['jpg', 'jpeg'] : [tipo])

/** Opciones del filtro [[ext, n]…] de la colección elegida ('' = todas), de más a menos diseños. */
export function opcionesTipo(tipos, coleccion = '') {
  const suma = {}
  for (const t of tipos) if (!coleccion || t.coleccion === coleccion) suma[t.ext] = (suma[t.ext] || 0) + t.n
  return Object.entries(suma).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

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

// ── «Un solo diseño»: frente + espalda + mangas (7-dic-2026) ────────────────

const PALABRAS_PARTE = new Set(['frente', 'frontal', 'delante', 'delantera', 'pecho', 'front', 'espalda', 'atras', 'back',
  'manga', 'mangas', 'sleeve', 'izquierda', 'izquierdo', 'izq', 'derecha', 'derecho', 'der', 'gorro', 'capucha', 'bolsillo'])
const PALABRAS_FRENTE = ['frente', 'frontal', 'delante', 'delantera', 'pecho', 'front']
const palabras = (nombre) => nombreLegible(nombre).split(/[\s-]+/).filter(Boolean)
const simple = (palabra) => palabra.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const sinPartes = (lista) => lista.filter((x) => !PALABRAS_PARTE.has(simple(x))).join(' ')

/** La foto principal propuesta: la imagen que diga «frente» o «pecho»; si no, la primera imagen; -1 si no hay. */
export function indicePortada(archivos) {
  const imagenes = archivos.map((_, i) => i).filter((i) => esImagenMuestra(archivos[i].nombre))
  return imagenes.find((i) => palabras(archivos[i].nombre).some((x) => PALABRAS_FRENTE.includes(simple(x)))) ?? imagenes[0] ?? -1
}

/**
 * TODOS los archivos como un solo diseño. El nombre propuesto es lo que tienen en común
 * («goku frente» + «goku espalda» → «goku»). Si solo se llaman «frente» y «espalda», usa la
 * carpeta, y sin carpeta queda VACÍO a propósito: la pantalla no deja subir sin nombre.
 */
export function agruparEnUno(archivos) {
  if (!archivos.length) return []
  const carpetas = new Set(archivos.map((a) => carpetaDe(a.ruta)))
  const carpeta = carpetas.size === 1 ? [...carpetas][0] : ''
  const listas = archivos.map((a) => palabras(a.nombre))
  let n = 0
  while (listas.every((l) => l[n] && simple(l[n]) === simple(listas[0][n]))) n++
  const nombre = sinPartes(listas[0].slice(0, n))
    || sinPartes(listas[Math.max(0, indicePortada(archivos))])
    || nombreLegible(carpeta.split('/').pop())
  return [{ clave: 'uno', nombre, carpeta, indices: archivos.map((_, i) => i) }]
}
