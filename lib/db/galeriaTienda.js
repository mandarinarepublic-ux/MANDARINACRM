// lib/db/galeriaTienda.js — las fotos que el producto tiene en la tienda Shopify,
// para que en Mandi se vea el frente y la espalda de la prenda (20-dic-2026).
// Solo lectura. NO-THROW: sin galería el pedido se muestra igual, con sus propias fotos.
import { getSupabase } from '../supabase'
import { shopifyGraphQLPorTienda } from '../shopify'
import { registrarEvento } from '../eventos'
import { archivoDe, esGenerico, gidDeVariante, productoDe } from '../mandi'

const TIENDAS = new Set(['MANDARINA', 'INDSTORE'])
const ESPERA_MS = 4000 // el cliente está delante: mejor sin galería que esperando
const MAX_BUSQUEDAS = 15

const CAMPOS = 'id title media(first: 12) { nodes { ... on MediaImage { alt image { url } } } }'
const GALERIA_QUERY = [
  'query Galeria($ids: [ID!]!) { nodes(ids: $ids) {',
  `... on Product { ${CAMPOS} }`,
  `... on ProductVariant { id product { ${CAMPOS} } }`,
  '} }',
].join('\n')

async function catalogoPara(tienda, items) {
  const sb = getSupabase()
  const base = () => sb.from('productos_shopify').select('id,title,image').eq('tienda', tienda)
  const nombres = [...new Set(items.map((i) => String(i.producto_nombre || '').trim()).filter(Boolean))].slice(0, MAX_BUSQUEDAS)
  const archivos = [...new Set(items.map((i) => i.foto_pecho_url).filter((u) => /cdn\.shopify\.com/.test(u || '')).map(archivoDe))]
    .filter((a) => /^[\w.-]+$/.test(a)).slice(0, MAX_BUSQUEDAS)
  const partes = await Promise.all([
    ...nombres.map((n) => base().eq('title', n).limit(3)),
    ...archivos.map((a) => base().like('image', `%/${a}%`).limit(5)), // `_` es comodín: productoDe compara exacto
  ])
  const porId = new Map()
  for (const r of partes) {
    if (r.error) throw r.error
    for (const p of r.data || []) porId.set(p.id, p)
  }
  return [...porId.values()]
}

async function buscar(tienda, items) {
  const gidDe = new Map()
  const sinVariante = []
  for (const i of items) {
    if (esGenerico(i.producto_nombre)) continue
    const gid = gidDeVariante(i.shopify_variant_id)
    if (gid) gidDe.set(i, gid)
    else sinVariante.push(i)
  }
  if (sinVariante.length) {
    const catalogo = await catalogoPara(tienda, sinVariante)
    for (const i of sinVariante) {
      const p = productoDe(i, catalogo)
      if (p) gidDe.set(i, `gid://shopify/Product/${p.id}`)
    }
  }
  if (!gidDe.size) return items
  const ids = [...new Set(gidDe.values())].slice(0, 50)
  const data = await shopifyGraphQLPorTienda(tienda, GALERIA_QUERY, { ids })
  const galerias = new Map()
  for (const n of data?.nodes || []) {
    const producto = n?.product || n
    if (!producto?.media || esGenerico(producto.title)) continue
    galerias.set(n.id, producto.media.nodes.filter((m) => m?.image?.url).map((m) => ({ url: m.image.url, alt: m.alt || '' })))
  }
  return items.map((i) => ({ ...i, galeria: galerias.get(gidDe.get(i)) || [] }))
}

export async function galeriasDeTienda(tienda, items) {
  if (!TIENDAS.has(tienda) || !items?.length) return items
  let reloj
  try {
    const limite = new Promise((_, no) => { reloj = setTimeout(() => no(new Error(`Shopify tardó más de ${ESPERA_MS / 1000} s`)), ESPERA_MS) })
    return await Promise.race([buscar(tienda, items), limite])
  } catch (e) {
    console.error('galeriasDeTienda:', e?.message || e)
    await registrarEvento({ fuente: 'shopify', nivel: 'aviso', mensaje: `Mandi no pudo traer las fotos de la tienda: ${e?.message || e}`, detalle: { tienda } })
    return items
  } finally { clearTimeout(reloj) }
}
