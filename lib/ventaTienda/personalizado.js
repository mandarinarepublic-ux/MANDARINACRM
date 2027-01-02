// lib/ventaTienda/personalizado.js — cuánto cuesta una prenda personalizada. Puro, en centavos.
// Precios de /pages/personaliza de Mandarina, comparados el 1-ene-2027. ☠️ Los del diseñador
// del CRM (public/disenador) son de IND: ahí la camiseta normal dice $10.

/**
 * Lo que se vende en la tablet: una prenda sin precio aquí no se ofrece. Las claves son las
 * del diseñador; `hoodie` y `buzo` a secas son los oversize de IND. `frente` y `manga` son
 * los topes en cm de esa prenda. `tipo` es el nombre de la prenda en el taller. `porCantidad`: desde cuántas iguales, a cuánto cada una.
 */
export const PRENDAS = {
  'hoodie-regular': { nombre: 'Hoodie personalizado', tipo: 'HOODIE', precioC: 2000, porCantidad: [[24, 1500], [12, 1600], [6, 1700], [2, 1800]], frente: 22, manga: 42 },
  'buzo-regular': { nombre: 'Buzo personalizado', tipo: 'BUZO', precioC: 1800, frente: 29, manga: 40 },
  camiseta: { nombre: 'Camiseta oversize personalizada', tipo: 'CAMISETA OVERSIZE', precioC: 1500, frente: 42, manga: 10 },
  'camiseta-normal': { nombre: 'Camiseta personalizada', tipo: 'CAMISETA NORMAL', precioC: 1200, frente: 29, manga: 10 },
}
export const TALLAS_PERSONALIZADO = ['XS', 'S', 'M', 'L', 'XL', '2XL']
const EXTRA_2XL_C = 200

// [hasta cuántos cm, centavos]
const ESTAMPADO = [[10, 200], [20, 300], [29, 400], [42, 600], [50, 800], [60, 1000]]
const BORDADO = [[8, 600], [15, 1000], [25, 1800], [30, 2800]]
const TEXTO_BORDADO = [10, 500]
const REGALO = [29, 400]   // el primer estampado de hasta 29 cm; uno más grande paga la diferencia
// Bordado de mascota o foto, con la prenda incluida. 🟡 El alcance es una propuesta: falta el sí de Rodrigo.
export const MASCOTA_C = 3000
export const MASCOTA_HASTA = 15

const ESPALDA = 60
const MAX_DISENOS = 20
const tramo = (tabla, cm) => tabla.find(([hasta]) => cm <= hasta)?.[1]

function topeDe(p, { vista, tecnica }) {
  const cabe = { frente: p.frente, espalda: ESPALDA, derecha: p.manga, izquierda: p.manga }
  return Object.hasOwn(cabe, vista) ? Math.min(cabe[vista], tecnica === 'bordado' ? 30 : 60) : 0
}

function valido(p, d) {
  if (!['estampado', 'bordado'].includes(d?.tecnica) || !['imagen', 'texto'].includes(d.tipo)) return false
  if (d.mascota && (d.tecnica !== 'bordado' || d.tipo !== 'imagen')) return false
  return Number.isFinite(d.cm) && d.cm > 0 && d.cm <= topeDe(p, d)
}

const costoBordado = ({ tipo, cm }) => (tipo === 'texto' && cm <= TEXTO_BORDADO[0] ? TEXTO_BORDADO[1] : tramo(BORDADO, cm))

/** Lo que cuestan los estampados, con el regalo puesto donde más le conviene al cliente. */
function estampadosC(diseno) {
  const todos = diseno.filter((d) => d.tecnica === 'estampado').map((d) => ({ cm: d.cm, c: tramo(ESTAMPADO, d.cm) }))
  if (!todos.length) return 0
  const chicos = todos.filter((d) => d.cm <= REGALO[0]).map((d) => d.c)
  const regalo = chicos.length ? Math.max(...chicos) : REGALO[1]
  return todos.reduce((s, d) => s + d.c, 0) - regalo
}

/**
 * @param {{ prenda, talla, iguales, diseno: { vista, tecnica, tipo, cm, mascota? }[] }} p
 *   `iguales` = cuántas con el mismo diseño hay en la compra, sumando tallas.
 * @returns {{ unitarioC, detalle: { prendaC, estampadosC, bordadosC, tallaC, mascota } } | { error }}
 */
export function precioPersonalizado({ prenda, talla, diseno, iguales }) {
  const p = Object.hasOwn(PRENDAS, prenda) ? PRENDAS[prenda] : null
  if (!p) return { error: 'Esa prenda todavía no se puede personalizar aquí.' }
  if (!TALLAS_PERSONALIZADO.includes(talla)) return { error: 'Elige tu talla.' }
  if (!Number.isInteger(iguales) || iguales < 1) return { error: 'Revisa la cantidad.' }
  if (!Array.isArray(diseno) || !diseno.length) return { error: 'Ponle un diseño a tu prenda.' }
  if (diseno.length > MAX_DISENOS || !diseno.every((d) => valido(p, d))) return { error: 'Un diseño no cabe en esa prenda. Hazlo más pequeño.' }

  const mascota = diseno.filter((d) => d.mascota).sort((a, b) => b.cm - a.cm)[0]
  const prendaC = mascota
    ? MASCOTA_C + Math.max(0, tramo(BORDADO, mascota.cm) - tramo(BORDADO, MASCOTA_HASTA))
    : p.porCantidad?.find(([desde]) => iguales >= desde)?.[1] ?? p.precioC
  const bordadosC = diseno.filter((d) => d.tecnica === 'bordado' && d !== mascota).reduce((s, d) => s + costoBordado(d), 0)
  const detalle = { prendaC, estampadosC: estampadosC(diseno), bordadosC, tallaC: talla === '2XL' ? EXTRA_2XL_C : 0, mascota: Boolean(mascota) }
  return { unitarioC: detalle.prendaC + detalle.estampadosC + detalle.bordadosC + detalle.tallaC, detalle }
}

/**
 * Dos prendas son iguales si solo cambia la talla. `huella` la da el diseñador: qué hay puesto y dónde.
 * Viene de la tablet, así que sola no basta: cuentan también el diseño (en `clave`) y sus imágenes.
 */
export const claveDiseno = ({ clave, prenda, color, diseno, huella, fotos, originales }) =>
  JSON.stringify([String(clave || '').split('-')[0], Object.values(fotos || {}), (originales || []).map((o) => o.url), prenda, color, huella, (diseno || []).map((d) => [d.vista, d.tecnica, d.tipo, d.cm, Boolean(d.mascota)])])

const LADOS = { frente: 'Frente', espalda: 'Espalda', derecha: 'Manga derecha', izquierda: 'Manga izquierda' }
/** Lo que el taller tiene que leer primero, o ''. */
export const notaMascota = (diseno) => {
  const m = diseno.filter((d) => d.mascota).map((d) => `${LADOS[d.vista]} ${d.cm} cm`)
  return m.length ? `BORDADO DE MASCOTA O FOTO: ${m.join(', ')}` : ''
}
/** Qué áreas del taller la trabajan, como las escribe Nueva Venta. */
export const areaDeDiseno = (diseno) => ['ESTAMPADO', 'BORDADO'].filter((a) => diseno.some((d) => d.tecnica === a.toLowerCase())).join(' + ')
