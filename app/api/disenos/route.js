// GET /api/disenos?q=texto&coleccion=anime&franquicia=Naruto&tipo=pdf&desde=0 — busca en la
// biblioteca de diseños (solo bases). Cualquier usuario con sesión. Sin `q` (o con
// menos de 3 letras) devuelve todo (o lo del filtro). Orden por fecha de carga:
// `orden=reciente` (por defecto) u `orden=antiguo`.
// Tope fijo por página: LIMITE resultados; `desde` pide la página siguiente.
// Con `resumen=1` además devuelve cuántos diseños hay por colección y franquicia,
// y por tipo de archivo (`tipos`).
import { contextoDisenos, errorDisenos } from '@/lib/disenosRuta'
import { buscarDisenos, resumenBiblioteca, tiposBiblioteca } from '@/lib/db/disenos'
import { tipoArchivo } from '@/lib/biblioteca'

export const dynamic = 'force-dynamic'

const LIMITE = 60
const COLECCIONES = new Set(['anime', 'mandarina', 'dtf', 'bordados_propios', 'otras', 'pedidos'])

export async function GET(req) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  try {
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') || '').trim().slice(0, 80)
    const coleccion = COLECCIONES.has(searchParams.get('coleccion')) ? searchParams.get('coleccion') : ''
    const franquicia = (searchParams.get('franquicia') || '').trim().slice(0, 80)
    const tipo = tipoArchivo(searchParams.get('tipo'))
    const origen = ['nuestros', 'clientes'].includes(searchParams.get('origen')) ? searchParams.get('origen') : ''
    const conResumen = searchParams.get('resumen') === '1'
    const orden = searchParams.get('orden') === 'antiguo' ? 'antiguo' : 'reciente'
    const desde = Math.min(Math.max(parseInt(searchParams.get('desde') || '0', 10) || 0, 0), 50000)
    const [disenos, resumen, tipos] = await Promise.all([
      buscarDisenos({ q: q.length >= 3 ? q : '', limite: LIMITE, desde, coleccion, franquicia, tipo, orden, origen }),
      conResumen ? resumenBiblioteca() : null,
      // Si falla el conteo por tipo, queda en ERRORES y solo desaparece ese filtro: la Biblioteca sigue.
      conResumen ? tiposBiblioteca().catch(async (e) => { await errorDisenos('GET /api/disenos (tipos)', e); return [] }) : null,
    ])
    return Response.json({ disenos, limite: LIMITE, desde, ...(resumen ? { resumen, tipos } : {}) })
  } catch (e) {
    return await errorDisenos('GET /api/disenos', e)
  }
}
