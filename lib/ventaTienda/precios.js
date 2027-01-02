// lib/ventaTienda/precios.js — cuánto cuesta una compra de la tablet. Puro.
// Todo en CENTAVOS enteros. `precioC` lo pone el servidor; del navegador solo
// llegan qué, talla y cantidad.
import { MAX_CANTIDAD } from '../checkoutTienda.js'
import { precioPersonalizado, claveDiseno } from './personalizado.js'

export const ENTREGAS = ['RETIRO', 'QUITO', 'RESTO']
const ENVIO_C = { RETIRO: 0, QUITO: 300, RESTO: 500 }
const ENVIO_GRATIS_DESDE_C = 5000   // gratis en MÁS de $50, no en $50 justos

/** Entero de 1 a MAX_CANTIDAD, o null. */
export function validarCantidad(n) {
  const v = typeof n === 'string' && /^\d+$/.test(n) ? Number(n) : n
  return Number.isInteger(v) && v >= 1 && v <= MAX_CANTIDAD ? v : null
}

function unitarioDe(linea, iguales) {
  if (linea.origen === 'PERSONALIZADO') {
    const r = precioPersonalizado({ ...linea, iguales: iguales.get(claveDiseno(linea)) })
    if (r.error) throw new Error(`Personalizado: ${r.error}`)
    return r.unitarioC
  }
  if (linea.origen !== 'SUCURSAL' && linea.origen !== 'CATALOGO') throw new Error(`Origen desconocido: ${linea.origen}`)
  if (!Number.isInteger(linea.precioC) || linea.precioC <= 0) throw new Error(`Prenda sin precio: ${linea.clave}`)
  return linea.precioC
}

/** Cuántas iguales hay de cada diseño: el hoodie baja de precio por cantidad, sumando tallas. */
function contarIguales(lineas) {
  const n = new Map()
  for (const l of lineas) if (l.origen === 'PERSONALIZADO') n.set(claveDiseno(l), (n.get(claveDiseno(l)) || 0) + validarCantidad(l.cantidad))
  return n
}

/** La compra de la tablet con el precio de lo personalizado al día: cambia al sumar o quitar. */
export function repreciar(lineas) {
  const iguales = contarIguales(lineas)
  return lineas.map((l) => (l.origen === 'PERSONALIZADO' ? { ...l, precioC: unitarioDe(l, iguales) } : l))
}

/** Precios, envío y abono mínimo de una compra. Lanza si algo no cuadra: nunca cobra a medias. */
export function calcularCompra({ lineas, entrega }) {
  if (!ENTREGAS.includes(entrega)) throw new Error(`Entrega desconocida: ${entrega}`)
  if (!lineas?.length) throw new Error('La compra está vacía')
  for (const l of lineas) if (!validarCantidad(l.cantidad)) throw new Error(`Cantidad inválida: ${l.clave}`)
  const iguales = contarIguales(lineas)
  const conPrecio = lineas.map((l) => {
    const cantidad = validarCantidad(l.cantidad)
    const unitarioC = unitarioDe(l, iguales)
    return { ...l, cantidad, unitarioC, subtotalC: unitarioC * cantidad }
  })
  const suma = (f) => conPrecio.filter(f).reduce((s, l) => s + l.subtotalC, 0)
  const hoyC = suma((l) => l.origen === 'SUCURSAL')
  const hacerC = suma((l) => l.origen !== 'SUCURSAL')
  const prendasC = hoyC + hacerC
  const envioC = prendasC > ENVIO_GRATIS_DESDE_C ? 0 : ENVIO_C[entrega]
  return {
    lineas: conPrecio, prendasC, envioC, hoyC, hacerC,
    totalC: prendasC + envioC,
    // Lo que se lleva hoy y el envío van completos; de lo que se hace, la mitad.
    minimoC: hoyC + envioC + Math.ceil(hacerC / 2),
    unidades: conPrecio.reduce((s, l) => s + l.cantidad, 0),
  }
}

export const aPagarC = (compra, modo) => (modo === 'ABONO' ? compra.minimoC : compra.totalC)
