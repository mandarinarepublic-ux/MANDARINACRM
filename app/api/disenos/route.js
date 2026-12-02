// GET /api/disenos?q=texto — busca en la biblioteca de diseños (solo bases).
// Cualquier usuario con sesión. Sin `q` (o con menos de 3 letras) devuelve los
// más recientes. Tope fijo: LIMITE resultados.
import { contextoDisenos, errorDisenos } from '@/lib/disenosRuta'
import { buscarDisenos } from '@/lib/db/disenos'

export const dynamic = 'force-dynamic'

const LIMITE = 60

export async function GET(req) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  try {
    const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 80)
    const disenos = await buscarDisenos({ q: q.length >= 3 ? q : '', limite: LIMITE })
    return Response.json({ disenos, limite: LIMITE })
  } catch (e) {
    return await errorDisenos('GET /api/disenos', e)
  }
}
