// Las imágenes ORIGINALES que el vendedor puso en el diseñador (26-dic-2026).
//
// Viajan como líneas al final del detalle de la prenda, con la forma que ya usan
// los pedidos web (`detalleTaller` en lib/personalizadoWeb.js):
//   📎 Imagen 1 (Frente + Manga derecha): https://res.cloudinary.com/…
// Así producción, corte y el pedido ya saben abrirlas, sin columna nueva, y la
// hoja del cliente cambia el enlace por «ver en el sistema».
// En pantalla se separan del texto: nadie edita un enlace a mano.

import { urlDeTienda } from './personalizadoWeb.js'

const LINEA = /^📎 Imagen \d+(?: \(([^)]*)\))?: (https:\/\/\S+)$/u

/** Detalle guardado → { texto, imagenes: [{ lados, url }] }. */
export function separarImagenes(detalle) {
  const imagenes = []
  const texto = String(detalle || '').split('\n').filter((l) => {
    const m = l.match(LINEA)
    // Solo nuestras carpetas: un enlace ajeno se queda como texto, sin foto ni botón.
    if (!m || !urlDeTienda(m[2])) return true
    imagenes.push({ lados: m[1] || '', url: m[2] })
    return false
  }).join('\n')
  return { texto, imagenes }
}

/** Lo contrario: el texto con una línea por imagen al final. */
export function unirImagenes(texto, imagenes) {
  const lineas = (imagenes || []).map((a, i) => `📎 Imagen ${i + 1}${a.lados ? ` (${a.lados})` : ''}: ${a.url}`)
  return [texto, ...lineas].filter(Boolean).join('\n')
}

/** Enlace que BAJA el archivo tal como se subió, en vez de abrirlo. */
export function urlDescarga(url) {
  return String(url || '').replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?!fl_attachment)/, '$1fl_attachment/')
}

/**
 * El detalle al volver a usar el diseñador: se cambia SOLO lo que puso el diseño
 * anterior; lo que el vendedor escribió a mano se conserva.
 */
export function ponerDetalleDiseno(actual, anterior, nuevo) {
  const a = String(actual || '')
  if (anterior && a.includes(anterior)) return a.replace(anterior, () => nuevo)
  return a.trim() ? `${nuevo}\n${a}` : nuevo
}
