// lib/db/fotosTienda.js — crm.fotos_tienda: las fotos que pasan del celular a la tablet.
import { randomInt } from 'node:crypto'
import { getSupabase } from '../supabase'
import { MINUTOS_FOTO, HORAS_FOTO } from '../ventaTienda/foto.js'

const falla = (error) => { if (error) throw error }
const LETRAS = 'abcdefghijklmnopqrstuvwxyz0123456789'

export async function crearClaveFoto() {
  const clave = Array.from({ length: 20 }, () => LETRAS[randomInt(LETRAS.length)]).join('')
  const { error } = await getSupabase().from('fotos_tienda').insert({ clave, vence_en: new Date(Date.now() + MINUTOS_FOTO * 60e3).toISOString() })
  falla(error)
  return clave
}

export async function leerFotos(clave) {
  const { data, error } = await getSupabase().from('fotos_tienda').select('*').eq('clave', clave).maybeSingle()
  falla(error)
  return data
}

/** Cambia la lista sin pisar otra foto que llegó a la vez. `cambio(archivos)` → { archivos, … } | { error } */
export async function cambiarFotos(clave, cambio) {
  for (let i = 0; i < 8; i++) {
    const fila = await leerFotos(clave)
    if (!fila) return { error: 'No encontramos ese código.' }
    const r = cambio(fila.archivos)
    if (r.error) return r
    const { data, error } = await getSupabase().from('fotos_tienda').update({ archivos: r.archivos, version: fila.version + 1 })
      .eq('clave', clave).eq('version', fila.version).select('clave')
    falla(error)
    if (data.length) return r
  }
  throw new Error('fotos_tienda: demasiados cambios a la vez')
}

export async function fotosViejas() {
  const { data, error } = await getSupabase().from('fotos_tienda').select('clave, archivos')
    .lt('creada_en', new Date(Date.now() - HORAS_FOTO * 3600e3).toISOString()).order('creada_en').limit(20)
  falla(error)
  return data || []
}

export async function olvidarFotos(clave) {
  const { error } = await getSupabase().from('fotos_tienda').delete().eq('clave', clave)
  falla(error)
}
