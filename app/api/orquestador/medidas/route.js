// GET  /api/orquestador/medidas — medidas por talla. ADMIN y DISEÑO.
// PUT  /api/orquestador/medidas — crea o corrige una talla. SOLO ADMIN: cambia lo que se imprime.
import { errorDisenos, falla } from '@/lib/disenosRuta'
import { contextoOrquestador } from '@/lib/orquestadorRuta'
import { guardarMedida, listarMedidas } from '@/lib/db/orquestador'
import { validarMedida } from '@/lib/orquestador'
import { registrarEvento } from '@/lib/eventos'

export const dynamic = 'force-dynamic'

export async function GET() {
  const ctx = await contextoOrquestador()
  if (!ctx.ok) return ctx.res
  try {
    return Response.json({ medidas: await listarMedidas() })
  } catch (e) { return await errorDisenos('GET /api/orquestador/medidas', e) }
}

export async function PUT(req) {
  const ctx = await contextoOrquestador()
  if (!ctx.ok) return ctx.res
  if (ctx.usuario.ROL !== 'ADMIN') return falla('Solo ADMIN cambia las medidas', 403)
  try {
    const b = await req.json().catch(() => ({}))
    const m = { talla: String(b.talla ?? '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 30), orden: Number.parseInt(b.orden, 10) || 500 }
    for (const k of ['cuerpo_ancho', 'cuerpo_alto', 'manga_ancho', 'manga_alto']) m[k] = Number(b[k])
    const mal = validarMedida(m)
    if (mal) return falla(mal, 400)
    const medida = await guardarMedida(m, ctx.usuario.USUARIO_ID)
    await registrarEvento({ fuente: 'orquestador', nivel: 'ok', mensaje: `Medida de sublimación ${m.talla} guardada`, detalle: { ...m, usuario: ctx.usuario.USUARIO_ID } })
    return Response.json({ medida })
  } catch (e) { return await errorDisenos('PUT /api/orquestador/medidas', e) }
}
