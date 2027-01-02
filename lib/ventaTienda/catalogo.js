// lib/ventaTienda/catalogo.js — qué se ofrece en la tablet y a qué precio. Puro.
import { PRENDAS } from './personalizado.js'
import { tallaYColor } from '../shopifyPedido.js'

const ROPA = /\b(hoodies?|buzos?|camisetas?|crewnecks?|sudaderas?|su[eé]ter|joggers?|conjuntos?|set|chaquetas?|chompas?|varsity|bomber|tee|t-shirt|jersey|pijamas?|quarter zip|pantaloneta)(?![\wáéíóúñ])/i
// Piden un diseño o datos que la tablet no toma, o no son una prenda.
const APARTE = /personaliz|^(pack|kit|club)(?![\wáéíóúñ])|\b(empresa|fundador\w*|membres[ií]a|mascotas?|pet|perro|dise[ñn]ador|dise[ñn]a)(?![\wáéíóúñ])/i

/** ¿Este producto de la web se vende en la tablet? De IND, solo ropa. */
export function esParaLaTienda(titulo, tienda) {
  const t = String(titulo || '')
  if (tienda === 'MANDARINA') return !/personaliz/i.test(t)
  return tienda === 'INDSTORE' && ROPA.test(t) && !APARTE.test(t)
}

const centavos = (v) => Math.round(Number(v) * 100) || 0

const seVendeHoy = (p) => p?.CON_STICKER === true && p.ACTIVO === 'TRUE' && p.STOCK > 0 && centavos(p.PRECIO) > 0

/** «Llévatelo hoy»: una ficha por prenda, color y precio, con las tallas que hay. */
export function prendasDeHoy(filas) {
  const fichas = new Map()
  for (const p of filas.filter(seVendeHoy)) {
    const precioC = centavos(p.PRECIO)
    const k = [p.NOMBRE, p.COLOR, p.TIENDA, precioC].join('|').toLowerCase()
    if (!fichas.has(k)) fichas.set(k, { clave: p.ID, nombre: p.NOMBRE, color: p.COLOR || '', foto: p.FOTO_URL || '', precioC, tallas: [] })
    fichas.get(k).tallas.push({ clave: p.ID, talla: p.TALLA || '', hay: p.STOCK })
  }
  return [...fichas.values()]
}

/** «Modelos disponibles»: la lista. Las tallas y el precio que se cobra salen de Shopify al abrir uno. */
export function modelosDe(productos) {
  return productos
    .filter((p) => esParaLaTienda(p.title, p.tienda) && centavos(p.price) > 0)
    .map((p) => ({ clave: `${p.tienda}:${p.id}`, nombre: p.title, foto: p.image || '', precioC: centavos(p.price) }))
}

const idCorto = (gid) => String(gid).split('/').pop()

function tallaDe(v) {
  const opciones = v.selectedOptions || []
  // Un combo trae dos tallas: se muestran las dos, no una como si fuera color.
  if (opciones.filter((o) => /talla|size|tama/i.test(o.name)).length > 1) return { talla: v.title, color: '' }
  return tallaYColor(v.title, opciones)
}

const seVendeEnLaWeb = (v) => v?.availableForSale === true && centavos(v.price) > 0

export function tallasDeModelo(tienda, variantes) {
  return variantes.filter(seVendeEnLaWeb).map((v) => ({
    clave: `${tienda}:${idCorto(v.id)}`, ...tallaDe(v), precioC: centavos(v.price), foto: v.image?.url || '',
  }))
}

/**
 * Las líneas de la compra con el nombre y el precio que dicen la base y Shopify.
 * @returns {{ lineas } | { faltan: [{ clave, hay }] }}  `hay` = cuántas quedan (0 = ya no se vende)
 */
export function lineasConPrecio(lineas, { sucursal, variantes }) {
  const faltan = []
  const pedidas = {}
  for (const l of lineas) pedidas[l.clave] = (pedidas[l.clave] || 0) + l.cantidad
  const listas = lineas.map((l) => {
    // Se hace: no hay nada que se agote. Su precio sale de la tabla, en calcularCompra.
    if (l.origen === 'PERSONALIZADO') return { ...l, nombre: PRENDAS[l.prenda].nombre, foto: l.fotos?.fotoPecho || '' }
    if (l.origen === 'SUCURSAL') {
      const p = sucursal.get(l.clave)
      const hay = seVendeHoy(p) ? p.STOCK : 0
      if (hay < pedidas[l.clave]) return void faltan.push({ clave: l.clave, hay })
      return { ...l, nombre: p.NOMBRE, talla: p.TALLA || '', color: p.COLOR || '', foto: p.FOTO_URL || '', precioC: centavos(p.PRECIO) }
    }
    const v = variantes.get(l.clave)
    const producto = v?.product
    if (!seVendeEnLaWeb(v) || producto?.status !== 'ACTIVE' || !producto.publishedAt || !esParaLaTienda(producto.title, l.clave.split(':')[0])) {
      return void faltan.push({ clave: l.clave, hay: 0 })
    }
    return { ...l, nombre: producto.title, ...tallaDe(v), foto: v.image?.url || producto.featuredImage?.url || '', precioC: centavos(v.price), variantId: idCorto(v.id) }
  })
  if (!faltan.length) return { lineas: listas }
  return { faltan: [...new Map(faltan.map((f) => [f.clave, f])).values()] }
}
