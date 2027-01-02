// lib/db/stickerTiras.js — Qué números de sticker ya se imprimieron. Solo Supabase.
// Las reglas viven en la base: docs/sql/2027-01-imprimir-stickers.sql
import { getSupabase } from '../supabase'

async function rpc(nombre, args) {
  const { data, error } = await getSupabase().rpc(nombre, args)
  if (error) throw error
  return data
}

/** Aparta la siguiente tira. La misma clave devuelve la misma tira. → { desde, hasta } */
export const reservarStickers = (clave, cuantos, quien) =>
  rpc('reservar_stickers', { p_clave: clave, p_cuantos: cuantos, p_quien: quien || '' })
export const reimprimirStickers = (desde, hasta, quien) =>
  rpc('reimprimir_stickers', { p_desde: desde, p_hasta: hasta, p_quien: quien || '' })

/** Las últimas tiras, la más reciente primero. */
export async function ultimasTiras() {
  const { data, error } = await getSupabase().from('sticker_tiras')
    .select('id, desde, hasta, reimpresa, quien, en').order('id', { ascending: false }).limit(10)
  if (error) throw error
  return data || []
}

/** De ese rango, los que ya están puestos en una prenda. */
export async function stickersPuestos(desde, hasta) {
  const { data, error } = await getSupabase().from('sucursal_unidades')
    .select('numero').gte('numero', desde).lte('numero', hasta).order('numero').limit(500)
  if (error) throw error
  return (data || []).map((u) => u.numero)
}
