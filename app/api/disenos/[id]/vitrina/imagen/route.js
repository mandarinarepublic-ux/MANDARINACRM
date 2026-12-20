// La imagen que se subió para la web, ANTES de aprobarla: solo con sesión de Diseño o Administración.
import { contextoDisenos, errorDisenos, falla } from '@/lib/disenosRuta'
import { puedeSubirBiblioteca } from '@/lib/disenos'
import { tipoImagen } from '@/lib/vitrina'
import { imagenVitrina } from '@/lib/db/vitrina'

export const dynamic = 'force-dynamic'

export async function GET(_req, { params }) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx.res
  if (!puedeSubirBiblioteca(ctx.usuario)) return falla('No tienes permiso', 403)
  const id = Number(params.id)
  if (!Number.isInteger(id) || id <= 0) return falla('Diseño no válido', 400)
  try {
    const f = await imagenVitrina(id)
    const tipo = tipoImagen(f?.imagen_datos)
    if (!tipo) return falla('No hay imagen', 404)
    return new Response(Buffer.from(f.imagen_datos.split(',')[1], 'base64'), {
      headers: { 'Content-Type': `image/${tipo}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
    })
  } catch (e) { return errorDisenos('GET /api/disenos/[id]/vitrina/imagen', e) }
}
