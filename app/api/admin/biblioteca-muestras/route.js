// POST /api/admin/biblioteca-muestras { manifiesto: 'cargas/muestras.jsonl', desde: 0, cuantos: 2000 }
// Pone la vista previa (muestra_url) a los diseños de la carga masiva. Solo ADMIN.
// Las imágenes YA están en R2 (`muestras/<md5>.webp`, las sube el script de los discos).
// Idempotente: repetir deja lo mismo. Responde { total, desde, hasta, actualizados, siguiente }.
import { requireAdmin } from '@/lib/auth'
import { getSupabase } from '@/lib/supabase'
import { urlDescarga } from '@/lib/r2'
import { esManifiestoValido, leerMuestras } from '@/lib/cargaBiblioteca'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_TANDA = 3000

export async function POST(req) {
  const auth = await requireAdmin(req)
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status })

  const body = await req.json().catch(() => ({}))
  const manifiesto = String(body.manifiesto || '')
  if (!esManifiestoValido(manifiesto)) return Response.json({ error: 'Manifiesto inválido' }, { status: 400 })
  const desde = Math.max(0, parseInt(body.desde, 10) || 0)
  const cuantos = Math.min(MAX_TANDA, Math.max(1, parseInt(body.cuantos, 10) || 1000))

  const res = await fetch(await urlDescarga(manifiesto), { cache: 'no-store' })
  if (!res.ok) return Response.json({ error: `No se pudo leer el manifiesto (${res.status})` }, { status: 502 })
  const filas = leerMuestras(await res.text())
  const tanda = filas.slice(desde, desde + cuantos)

  // Una sola llamada por tanda: la función hace el UPDATE … FROM jsonb en la base.
  const { data, error } = await getSupabase().rpc('fijar_muestras', { filas: tanda })
  if (error) return Response.json({ error: error.message, desde }, { status: 500 })

  const hasta = desde + tanda.length
  return Response.json({ total: filas.length, desde, hasta, actualizados: data ?? 0, siguiente: hasta < filas.length ? hasta : null })
}
