// crm.disenos_vitrina (docs/sql/2026-12-20-vitrina-web.sql): qué diseños salen en la web.
import { getSupabase } from '../supabase.js'

const DISENO = ['id', 'nombre', 'origen', 'categoria', 'coleccion', 'franquicia', 'personaje', 'carpeta_origen', 'muestra_url', 'eliminado'].join(',')
// Sin `imagen_datos`: pesa hasta 2,7 MB por fila. Se pide aparte, de una en una.
const COLS = ['diseno_id', 'nombre', 'categoria', 'ancho_cm', 'alto_cm', 'prenda_clara', 'tecnica', 'imagen_url', 'publica_url',
  'estado', 'propuesto_por', 'propuesto_en', 'aprobado_por', 'aprobado_en', `diseno:disenos(${DISENO})`].join(',')

const ver = ({ data, error }) => { if (error) throw new Error(error.message); return data }

/** Todas las filas, en páginas: PostgREST corta en 1000 sin avisar. */
export async function listarVitrina() {
  const todo = []
  for (let i = 0; ; i += 1000) {
    const t = ver(await getSupabase().from('disenos_vitrina').select(COLS).order('propuesto_en', { ascending: false }).order('diseno_id').range(i, i + 999))
    todo.push(...t)
    if (t.length < 1000) return todo
  }
}

export const filaVitrina = async (id) => ver(await getSupabase().from('disenos_vitrina').select(COLS).eq('diseno_id', id).maybeSingle())
export const imagenVitrina = async (id) => ver(await getSupabase().from('disenos_vitrina').select('imagen_datos,imagen_url,propuesto_en').eq('diseno_id', id).maybeSingle())
export const disenoParaVitrina = async (id) => ver(await getSupabase().from('disenos').select(DISENO).eq('id', id).maybeSingle())

/** El diseño y su archivo más pesado de ese tipo que quepa en `max`: el .DST de más puntadas o el PNG de mejor calidad. */
export async function fuenteVitrina(id, ext, max) {
  const [diseno, a] = await Promise.all([
    disenoParaVitrina(id),
    getSupabase().from('diseno_archivos').select('md5,ext').eq('diseno_id', id).eq('ext', ext).eq('eliminado', false).lte('bytes', max).order('bytes', { ascending: false }).limit(1),
  ])
  return { diseno, archivo: ver(a)[0] || null }
}

/** Crea o vuelve a proponer: SIEMPRE queda CANDIDATO (un cambio se aprueba de nuevo). Devuelve la versión (propuesto_en). */
export async function proponer(id, datos, quien) {
  return ver(await getSupabase().from('disenos_vitrina').upsert({
    diseno_id: id, ...datos, estado: 'CANDIDATO', publica_url: null, propuesto_por: quien, propuesto_en: new Date().toISOString(),
    aprobado_por: null, aprobado_en: null,
  }, { onConflict: 'diseno_id' }).select('propuesto_en').single()).propuesto_en
}

/** Candidato o quitado, pero solo si sigue siendo el MISMO que se revisó (`version` = propuesto_en). Devuelve si cambió. */
export async function marcarAprobado(id, version, publicaUrl, quien) {
  return ver(await getSupabase().from('disenos_vitrina').update({ estado: 'APROBADO', publica_url: publicaUrl, aprobado_por: quien, aprobado_en: new Date().toISOString() })
    .eq('diseno_id', id).neq('estado', 'APROBADO').eq('propuesto_en', version).select('diseno_id')).length === 1
}

/** Saca de la web. Devuelve los ids que cambiaron. */
export async function retirar(ids) {
  return ver(await getSupabase().from('disenos_vitrina').update({ estado: 'RETIRADO', publica_url: null }).in('diseno_id', ids).neq('estado', 'RETIRADO').select('diseno_id')).map((f) => f.diseno_id)
}
