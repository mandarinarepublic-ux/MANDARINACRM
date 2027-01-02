// «Imprimir stickers»: la tira numerada que sale por la Zebra. Solo quien lleva la tienda y ADMIN.
import { quienInventaria } from '@/lib/quienInventaria'
import { reservarStickers, reimprimirStickers, ultimasTiras, stickersPuestos } from '@/lib/db/stickerTiras'
import { leerCuantos, leerRango } from '@/lib/tiraStickers'

export const dynamic = 'force-dynamic'

const no = (error, status = 400) => Response.json({ error }, { status })

function falla(ruta, e) {
  console.error(`${ruta} stickers:`, e)
  if (e?.code === 'P0001') return no(e.message, 409)
  // La tabla o la función todavía no existen: docs/sql/2027-01-imprimir-stickers.sql
  if (['PGRST202', 'PGRST205', '42P01', '42883'].includes(e?.code)) return no('La numeración de stickers todavía no está activada en la base. Avísale a Rodrigo.', 503)
  return no('No hay conexión con la base. Vuelve a intentar.', 500)
}

// Sin nada → { tiras } · ?desde=1&hasta=5 → { puestos } los que ya tiene una prenda
export async function GET(req) {
  try {
    const quien = await quienInventaria()
    if (!quien.ok) return no(quien.error, quien.status)
    const q = new URL(req.url).searchParams
    if (!q.has('desde')) return Response.json({ tiras: await ultimasTiras() })
    const r = leerRango(q.get('desde'), q.get('hasta'))
    if (r.error) return no(r.error)
    return Response.json({ puestos: await stickersPuestos(r.desde, r.hasta) })
  } catch (e) { return falla('GET', e) }
}

// { accion:'nuevos', clave, cuantos } · { accion:'reimprimir', desde, hasta } → { desde, hasta }
export async function POST(req) {
  try {
    const quien = await quienInventaria()
    if (!quien.ok) return no(quien.error, quien.status)
    const b = await req.json().catch(() => ({}))
    if (b?.accion === 'nuevos') {
      const cuantos = leerCuantos(b.cuantos)
      if (!cuantos) return no('Escribe cuántos stickers, de 1 a 500.')
      if (!/^[a-z0-9]{20}$/.test(b.clave || '')) return no('Vuelve a cargar la página e intenta otra vez.')
      return Response.json(await reservarStickers(b.clave, cuantos, quien.nombre))
    }
    if (b?.accion === 'reimprimir') {
      const r = leerRango(b.desde, b.hasta)
      if (r.error) return no(r.error)
      return Response.json(await reimprimirStickers(r.desde, r.hasta, quien.nombre))
    }
    return no('Acción inválida.')
  } catch (e) { return falla('POST', e) }
}
