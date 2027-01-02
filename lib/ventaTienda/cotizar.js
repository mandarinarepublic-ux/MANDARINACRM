// lib/ventaTienda/cotizar.js — el precio de la compra lo ponen la base y Shopify, leídos AHORA.
import { listSucursal } from '../db/sucursal'
import { shopifyGraphQLPorTienda } from '../shopify'
import { calcularCompra } from './precios'
import { lineasConPrecio, tallasDeModelo, esParaLaTienda } from './catalogo'

const VARIANTE = `id title price availableForSale selectedOptions { name value } image { url }`
const PRODUCTO = `title status publishedAt featuredImage { url }`

/** Las variantes pedidas, por clave «TIENDA:id». Las que no existen no vienen. */
async function variantesDe(claves) {
  const porTienda = {}
  for (const c of new Set(claves)) (porTienda[c.split(':')[0]] ||= []).push(c)
  const r = new Map()
  await Promise.all(Object.entries(porTienda).map(async ([tienda, cs]) => {
    const d = await shopifyGraphQLPorTienda(tienda,
      `query($ids: [ID!]!) { nodes(ids: $ids) { ... on ProductVariant { ${VARIANTE} product { ${PRODUCTO} } } } }`,
      { ids: cs.map((c) => `gid://shopify/ProductVariant/${c.split(':')[1]}`) })
    cs.forEach((c, i) => { if (d.nodes[i]?.id) r.set(c, d.nodes[i]) })
  }))
  return r
}

/** Un modelo abierto en la tablet, con sus tallas. null = ya no se vende. */
export async function abrirModelo(clave) {
  const [tienda, id] = String(clave).split(':')
  const { product: p } = await shopifyGraphQLPorTienda(tienda,
    `query($id: ID!) { product(id: $id) { ${PRODUCTO} variants(first: 250) { nodes { ${VARIANTE} } } } }`,
    { id: `gid://shopify/Product/${id}` })
  if (p?.status !== 'ACTIVE' || !p.publishedAt || !esParaLaTienda(p.title, tienda)) return null
  const tallas = tallasDeModelo(tienda, p.variants.nodes)
  return tallas.length ? { clave, nombre: p.title, foto: p.featuredImage?.url || '', tallas } : null
}

/** @param {{ lineas, entrega }} pedido  lo que devolvió leerCompra → { compra } | { faltan } */
export async function cotizar({ lineas, entrega }) {
  const deWeb = lineas.filter((l) => l.origen === 'CATALOGO').map((l) => l.clave)
  const deTienda = lineas.some((l) => l.origen === 'SUCURSAL')
  const [filas, variantes] = await Promise.all([deTienda ? listSucursal() : [], deWeb.length ? variantesDe(deWeb) : new Map()])
  const r = lineasConPrecio(lineas, { sucursal: new Map(filas.map((p) => [p.ID, p])), variantes })
  return r.faltan ? r : { compra: calcularCompra({ lineas: r.lineas, entrega }) }
}
