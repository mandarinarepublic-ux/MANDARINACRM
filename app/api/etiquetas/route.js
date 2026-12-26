export const dynamic = 'force-dynamic'

import { usuarioDeSesion } from '@/lib/auth'
import { listEtiquetas } from '@/lib/db/etiquetas'
import { registrarEvento } from '@/lib/eventos'
import { contextoDeError } from '@/lib/detalle-evento'

// IMPRIME ETIQUETAS: trae cédula, celular y dirección, así que solo la ve quien despacha.
const ROLES_PERMITIDOS = ['ADMIN', 'DESPACHO']

export async function GET() {
  let usuario = null
  try {
    const s = await usuarioDeSesion()
    if (!s.ok) return Response.json({ error: s.error }, { status: s.status })
    usuario = s.usuario
    if (!ROLES_PERMITIDOS.includes(String(usuario.ROL).toUpperCase())) {
      return Response.json({ error: 'Esta pantalla es de despacho' }, { status: 403 })
    }
    return Response.json({ pedidos: await listEtiquetas() })
  } catch (e) {
    console.error('GET /api/etiquetas:', e)
    await registrarEvento({
      fuente: 'supabase', nivel: 'error',
      mensaje: `Las etiquetas fallaron al cargar: ${e.message}`,
      detalle: contextoDeError({ error: e, ruta: '/api/etiquetas', usuario, params: {} }),
    })
    return Response.json({ error: e.message }, { status: 500 })
  }
}
