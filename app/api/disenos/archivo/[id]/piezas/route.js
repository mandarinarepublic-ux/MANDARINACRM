// PATCH /api/disenos/archivo/[id]/piezas — body { piezas: ['frente', …] }: qué pieza es el archivo
// (opcional; [] lo deja sin marcar). Solo quien puede subir a la biblioteca: ADMIN y DISEÑO.
import { contextoDisenos, errorDisenos, falla } from '@/lib/disenosRuta'
import { marcarPiezas } from '@/lib/db/orquestador'
import { puedeSubirBiblioteca } from '@/lib/disenos'
import { limpiarMarcas } from '@/lib/orquestador'

export const dynamic = 'force-dynamic'

export async function PATCH(req, { params }) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  if (!puedeSubirBiblioteca(ctx.usuario)) return falla('Solo ADMIN y DISEÑO marcan las piezas', 403)
  try {
    const body = await req.json().catch(() => ({}))
    if (!/^\d{1,15}$/.test(String(params.id)) || !Array.isArray(body.piezas)) return falla('Datos no válidos', 400)
    const archivo = await marcarPiezas(Number(params.id), limpiarMarcas(body.piezas))
    return archivo ? Response.json({ archivo }) : falla('Ese archivo ya no está en la biblioteca', 404)
  } catch (e) { return await errorDisenos('PATCH /api/disenos/archivo/[id]/piezas', e) }
}
