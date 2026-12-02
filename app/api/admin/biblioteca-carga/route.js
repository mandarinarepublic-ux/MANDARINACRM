// POST /api/admin/biblioteca-carga { manifiesto: 'cargas/registro-anime.jsonl', desde: 0, cuantos: 300 }
// Carga a la base una tanda de la carga masiva de la biblioteca. Solo ADMIN.
// Los archivos YA están en R2 (los subió el script de los discos); acá solo se crean las fichas.
// Idempotente: un diseño con la misma `clave_carga` no se duplica y un md5 repetido se ignora.
// Responde { total, desde, hasta, disenosNuevos, archivos, siguiente } — `siguiente` null = terminó.
import { requireAdmin } from '@/lib/auth'
import { getSupabase } from '@/lib/supabase'
import { urlDescarga } from '@/lib/r2'
import { esManifiestoValido, leerManifiesto, filaDiseno, filasArchivos, sinMd5Repetidos } from '@/lib/cargaBiblioteca'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_TANDA = 400
const LOTE = 50 // claves largas: pocas por petición para no reventar la URL

export async function POST(req) {
  const auth = await requireAdmin(req)
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status })

  const body = await req.json().catch(() => ({}))
  const manifiesto = String(body.manifiesto || '')
  if (!esManifiestoValido(manifiesto)) return Response.json({ error: 'Manifiesto inválido' }, { status: 400 })
  const desde = Math.max(0, parseInt(body.desde, 10) || 0)
  const cuantos = Math.min(MAX_TANDA, Math.max(1, parseInt(body.cuantos, 10) || 200))

  const res = await fetch(await urlDescarga(manifiesto), { cache: 'no-store' })
  if (!res.ok) return Response.json({ error: `No se pudo leer el manifiesto (${res.status})` }, { status: 502 })
  const { registros, rotas } = leerManifiesto(await res.text())
  const tanda = registros.slice(desde, desde + cuantos)

  const sb = getSupabase()
  // 1) Qué diseños de la tanda ya existen
  const idDe = new Map()
  for (let i = 0; i < tanda.length; i += LOTE) {
    const claves = tanda.slice(i, i + LOTE).map((r) => String(r.clave).slice(0, 1000))
    const { data, error } = await sb.from('disenos').select('id,clave_carga').in('clave_carga', claves).limit(LOTE)
    if (error) return Response.json({ error: error.message }, { status: 500 })
    for (const d of data || []) idDe.set(d.clave_carga, d.id)
  }
  // 2) Crear los que faltan
  const nuevos = tanda.filter((r) => !idDe.has(String(r.clave).slice(0, 1000)))
  for (let i = 0; i < nuevos.length; i += LOTE) {
    const { data, error } = await sb.from('disenos')
      .insert(nuevos.slice(i, i + LOTE).map(filaDiseno)).select('id,clave_carga')
    if (error) return Response.json({ error: error.message, desde: desde + i }, { status: 500 })
    for (const d of data || []) idDe.set(d.clave_carga, d.id)
  }
  // 3) Sus archivos (md5 repetido = ya está en la biblioteca → se ignora)
  const archivos = sinMd5Repetidos(tanda.flatMap((r) => {
    const id = idDe.get(String(r.clave).slice(0, 1000))
    return id ? filasArchivos(r, id) : []
  }))
  for (let i = 0; i < archivos.length; i += 500) {
    const { error } = await sb.from('diseno_archivos')
      .upsert(archivos.slice(i, i + 500), { onConflict: 'md5', ignoreDuplicates: true })
    if (error) return Response.json({ error: error.message, desde }, { status: 500 })
  }

  const hasta = desde + tanda.length
  return Response.json({
    total: registros.length, rotas, desde, hasta,
    disenosNuevos: nuevos.length, archivos: archivos.length,
    siguiente: hasta < registros.length ? hasta : null,
  })
}
