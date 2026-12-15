// lib/db/orquestador.js — datos del ORQUESTADOR IA (SOLO Supabase).
// Tablas: crm.medidas_sublimacion, crm.orquestador_proyectos y la columna
// crm.diseno_archivos.piezas (docs/sql/2026-12-15-orquestador.sql).
import { getSupabase } from '../supabase.js'

const MEDIDA_COLS = ['talla', 'orden', 'cuerpo_ancho', 'cuerpo_alto', 'manga_ancho', 'manga_alto'].join(',')
const LISTA_COLS = ['id', 'nombre', 'fecha', 'cm', 'mesas_listas', 'creado_por', 'actualizado_en'].join(',')
const PROYECTO_COLS = ['id', 'nombre', 'fecha', 'productos', 'medidas', 'acomodo', 'cm', 'mesas_listas', 'actualizado_en'].join(',')

const datos = ({ data, error }) => {
  if (error) throw new Error(error.message)
  return data
}

export async function listarMedidas() {
  return datos(await getSupabase().from('medidas_sublimacion').select(MEDIDA_COLS).order('orden').limit(200)) || []
}

/** Crea o corrige la medida de una talla. */
export async function guardarMedida({ talla, orden, cuerpo_ancho, cuerpo_alto, manga_ancho, manga_alto }, usuarioId) {
  return datos(await getSupabase().from('medidas_sublimacion').upsert({
    talla, orden, cuerpo_ancho, cuerpo_alto, manga_ancho, manga_alto,
    actualizado_por: usuarioId, actualizado_en: new Date().toISOString(),
  }, { onConflict: 'talla' }).select(MEDIDA_COLS).single())
}

/** Los 50 proyectos más recientes (sin el acomodo, que pesa). */
export async function listarProyectos() {
  return datos(await getSupabase().from('orquestador_proyectos').select(LISTA_COLS)
    .eq('eliminado', false).order('actualizado_en', { ascending: false }).limit(50)) || []
}

export async function proyectoPorId(id) {
  return datos(await getSupabase().from('orquestador_proyectos').select(PROYECTO_COLS)
    .eq('id', id).eq('eliminado', false).maybeSingle())
}

export async function crearProyecto(campos, usuarioId) {
  return datos(await getSupabase().from('orquestador_proyectos')
    .insert({ ...campos, creado_por: usuarioId }).select(PROYECTO_COLS).single())
}

/** Cambia un proyecto vivo. Devuelve null si ya no existe. */
export async function cambiarProyecto(id, campos) {
  return datos(await getSupabase().from('orquestador_proyectos')
    .update({ ...campos, actualizado_en: new Date().toISOString() })
    .eq('id', id).eq('eliminado', false).select(PROYECTO_COLS).maybeSingle())
}

/** Marca qué piezas es un archivo de la Biblioteca ([] = sin marcar). */
export async function marcarPiezas(archivoId, piezas) {
  return datos(await getSupabase().from('diseno_archivos')
    .update({ piezas: piezas.length ? piezas : null })
    .eq('id', archivoId).eq('eliminado', false).select(['id', 'piezas'].join(',')).maybeSingle())
}
