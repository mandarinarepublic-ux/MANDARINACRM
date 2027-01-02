// lib/db/unidades.js — un número de sticker por cada prenda de la tienda. Solo Supabase.
// Las reglas viven en la base: docs/sql/2027-01-inventario-sticker.sql
import { getSupabase } from '../supabase'

const COLS = ['numero', 'estado', 'pedido_id', 'item_id', 'venta_id', 'linea', 'motivo', 'creada_en', 'cambiada_en', 'cambiada_por'].join(',')

async function rpc(nombre, args) {
  const { data, error } = await getSupabase().rpc(nombre, args)
  if (error) throw error
  return data
}

/** La prenda y sus números, todo o nada. → { ok, id } | { ok:false, repetidos } */
export const registrarPrenda = (prenda, numeros, quien) =>
  rpc('registrar_prenda', { p_prenda: prenda, p_numeros: numeros, p_quien: quien || '' })
export const cambiarUnidad = (de, a, quien) => rpc('cambiar_unidad', { p_de: de, p_a: a, p_quien: quien || '' })
export const corregirNumero = (de, a, quien) => rpc('corregir_numero', { p_de: de, p_a: a, p_quien: quien || '' })
export const bajaUnidad = (numero, motivo, quien) => rpc('baja_unidad', { p_numero: numero, p_motivo: motivo || '', p_quien: quien || '' })

/** El número con su prenda, o null si nadie lo ha usado. */
export async function buscarUnidad(numero) {
  const { data, error } = await getSupabase().from('sucursal_unidades')
    .select([COLS, 'sucursal(*)'].join(',')).eq('numero', numero).maybeSingle()
  if (error) throw error
  return data
}

/** Todos los números de una prenda, los últimos primero. */
export async function unidadesDePrenda(sucursalId) {
  const { data, error } = await getSupabase().from('sucursal_unidades')
    .select(COLS).eq('sucursal_id', sucursalId).order('numero', { ascending: false }).limit(500)
  if (error) throw error
  return data || []
}

/** Los números que salieron en un pedido: { [item_id]: [147, 148] } */
export async function stickersDePedido(pedidoId) {
  const { data, error } = await getSupabase().from('sucursal_unidades')
    .select('numero, item_id').eq('pedido_id', pedidoId).order('numero').limit(500)
  if (error) throw error
  const r = {}
  for (const u of data || []) (r[u.item_id || ''] ||= []).push(u.numero)
  return r
}

/** Los números que tiene ahora cada compra de la tablet: { [ventaId]: { [línea]: [147] } } */
export async function stickersDeVentas(ids) {
  const r = {}
  // De a 40: cada compra lleva máximo 20 y PostgREST corta en 1000.
  for (let i = 0; i < ids.length; i += 40) {
    const { data, error } = await getSupabase().from('sucursal_unidades')
      .select('numero, venta_id, linea').in('venta_id', ids.slice(i, i + 40)).order('numero').limit(1000)
    if (error) throw error
    for (const u of data || []) ((r[u.venta_id] ||= {})[u.linea] ||= []).push(u.numero)
  }
  return r
}

/** Los números de la compra vuelven a la tienda. Repetirla no hace nada. */
export const liberarVenta = (ventaId, quien, motivo) =>
  rpc('liberar_unidades', { p_pedido: null, p_item: null, p_venta: ventaId, p_quien: quien || '', p_motivo: motivo })

/** La compra de la tablet ya tiene pedido: sus números quedan atados a cada prenda. */
export async function atarVentaAPedido(ventaId, pedidoId, itemIdDe) {
  const sb = getSupabase()
  const { data, error } = await sb.from('sucursal_unidades').select('linea').eq('venta_id', ventaId).limit(500)
  if (error) throw error
  for (const linea of new Set((data || []).map((u) => u.linea))) {
    const { error: e } = await sb.from('sucursal_unidades')
      .update({ pedido_id: pedidoId, item_id: itemIdDe(linea) }).eq('venta_id', ventaId).eq('linea', linea)
    if (e) throw e
  }
}

/** { con_sticker, stock, precio } de una prenda, o null si no existe o está archivada. */
export async function prendaDeSucursal(sucursalId) {
  const { data, error } = await getSupabase().from('sucursal').select('con_sticker, stock, precio').eq('id', sucursalId).is('archivado_en', null).maybeSingle()
  if (error) throw error
  return data
}
