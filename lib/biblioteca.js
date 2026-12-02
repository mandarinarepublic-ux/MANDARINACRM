// Ayudas de la pantalla Biblioteca (puras, sin React).
export const EXT_BORDADO = ['dst', 'pes', 'exp', 'jef']
export const MIN_BUSQUEDA = 2          // menos letras que esto = los más recientes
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

/** ¿Lo escrito cuenta como búsqueda (≥ 2 letras)? Si no, se piden los más recientes. */
export const esBusqueda = (q) => String(q || '').trim().length >= MIN_BUSQUEDA

/** ¿Se creó hace menos de 7 días? */
export function esDeEstaSemana(creadoEn, ahora = Date.now()) {
  const t = new Date(creadoEn).getTime()
  return Number.isFinite(t) && ahora - t < 7 * 24 * 3600 * 1000 && ahora - t >= -3600 * 1000
}
