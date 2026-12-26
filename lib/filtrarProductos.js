// Buscador del paso 2 de Nueva Venta: filtra lo que ya está cargado, sin pedirle
// nada al servidor. No le importan las tildes ni el orden de las palabras.

const clave = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * @param {object[]} lista
 * @param {string} busqueda  lo que escribió el vendedor
 * @param {(p: object) => any[]} campos  en qué datos del producto se busca
 */
export function filtrarProductos(lista, busqueda, campos) {
  const palabras = clave(busqueda).split(/\s+/).filter(Boolean)
  if (!palabras.length) return lista || []
  return (lista || []).filter(p => {
    const texto = clave(campos(p).join(' '))
    return palabras.every(x => texto.includes(x))
  })
}

/** "desde $19.99", o "Sin precio". */
export function precioDesde(variants) {
  const precios = (variants || []).map(v => parseFloat(v?.price)).filter(n => n > 0)
  return precios.length ? `desde $${Math.min(...precios).toFixed(2)}` : 'Sin precio'
}
