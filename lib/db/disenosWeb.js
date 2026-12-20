// Base de contactos del personalizador (crm.disenos_web).
import { getSupabase } from '../supabase'

export async function enviadosHoy(celular) {
  const desde = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const { count, error } = await getSupabase().from('disenos_web')
    .select('id', { count: 'exact', head: true }).eq('celular', celular).gte('creado_en', desde)
  if (error) throw new Error(error.message)
  return count || 0
}

export async function crearDisenoWeb(fila) {
  const { data, error } = await getSupabase().from('disenos_web').insert(fila).select('id').single()
  if (error) throw new Error(error.message)
  return data.id
}

export async function actualizarDisenoWeb(id, cambios) {
  const { error } = await getSupabase().from('disenos_web').update(cambios).eq('id', id)
  if (error) throw new Error(error.message)
}
