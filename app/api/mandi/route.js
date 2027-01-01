export const dynamic = 'force-dynamic'

import { usuarioDeSesion } from '@/lib/auth'
import { ROL_AUTOSERVICIO } from '@/lib/rutasAutoservicio'
import { buscarParaMandi } from '@/lib/db/mandi'
import { dichoMandi } from '@/lib/mandi'
import { registrarEvento } from '@/lib/eventos'
import { contextoDeError } from '@/lib/detalle-evento'

// Mandi, la ayudante de la tienda. Solo lectura, con el alcance del Historial.
// POST y no GET: el celular del cliente no debe quedar en la URL ni en los registros.
export async function POST(req) {
  const headers = { 'Cache-Control': 'no-store' }
  let usuario = null
  try {
    const auth = await usuarioDeSesion()
    if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status, headers })
    usuario = auth.usuario
    // La tablet no busca por nombre: va por /api/mandi/seguimiento (número + celular).
    if (usuario.ROL === ROL_AUTOSERVICIO) return Response.json({ error: 'Sin permiso' }, { status: 403, headers })
    const body = await req.json().catch(() => ({}))
    const r = await buscarParaMandi({ usuario, q: body?.q })
    if (r.corto) return Response.json({ error: 'Dime el celular, el número de pedido o el nombre del cliente.' }, { status: 400, headers })
    return Response.json({ ...r, dicho: dichoMandi(r.pedidos, r.buscado) }, { headers })
  } catch (e) {
    console.error('POST /api/mandi:', e)
    await registrarEvento({
      fuente: 'supabase', nivel: 'error', mensaje: `Mandi no pudo buscar un pedido: ${e.message}`,
      detalle: contextoDeError({ error: e, ruta: '/api/mandi', usuario }),
    })
    return Response.json({ error: 'No pude buscar ahora. Intenta de nuevo en un momento.' }, { status: 500, headers })
  }
}
