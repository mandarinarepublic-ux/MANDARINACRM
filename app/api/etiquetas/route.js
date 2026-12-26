export const dynamic = 'force-dynamic'

import { usuarioDeSesion } from '@/lib/auth'
import { anotarEtiquetas, listEtiquetas } from '@/lib/db/etiquetas'
import { NO_SALIO, textoImpresion } from '@/lib/etiqueta'
import { registrarEvento } from '@/lib/eventos'
import { contextoDeError } from '@/lib/detalle-evento'

// IMPRIME ETIQUETAS: trae cédula, celular y dirección, así que solo la ve quien despacha.
const ROLES_PERMITIDOS = ['ADMIN', 'DESPACHO']
const MAX_PEDIDOS = 200   // más ids en un .in() revientan la URL de PostgREST

async function conPermiso(accion, hacer) {
  let usuario = null
  try {
    const s = await usuarioDeSesion()
    if (!s.ok) return Response.json({ error: s.error }, { status: s.status })
    usuario = s.usuario
    if (!ROLES_PERMITIDOS.includes(String(usuario.ROL).toUpperCase())) {
      return Response.json({ error: 'Esta pantalla es de despacho' }, { status: 403 })
    }
    return await hacer(usuario)
  } catch (e) {
    console.error(`${accion} /api/etiquetas:`, e)
    await registrarEvento({
      fuente: 'supabase', nivel: 'error',
      mensaje: `Las etiquetas fallaron (${accion}): ${e.message}`,
      detalle: contextoDeError({ error: e, ruta: '/api/etiquetas', usuario, params: {} }),
    })
    return Response.json({ error: e.message }, { status: 500 })
  }
}

export const GET = () => conPermiso('GET', async () => Response.json({ pedidos: await listEtiquetas() }))

// { accion: 'IMPRESA' | 'NO_SALIO', pedidos: [{ id, fundas }], medidas: { ancho, alto } }
// Quién fue sale de la sesión, nunca del cuerpo.
export const POST = (req) => conPermiso('POST', async (usuario) => {
  const b = await req.json().catch(() => null)
  const pedidos = Array.isArray(b?.pedidos) ? b.pedidos.filter((p) => typeof p?.id === 'string' && p.id) : []
  if (!['IMPRESA', NO_SALIO].includes(b?.accion) || !pedidos.length || pedidos.length > MAX_PEDIDOS) {
    return Response.json({ error: `Datos incompletos o más de ${MAX_PEDIDOS} pedidos` }, { status: 400 })
  }
  const unicos = [...new Map(pedidos.map((p) => [p.id, p])).values()]
  const anotados = await anotarEtiquetas(
    unicos.map((p) => ({ id: p.id, valor: b.accion === NO_SALIO ? NO_SALIO : textoImpresion(p.fundas, b.medidas) })),
    usuario.NOMBRE || usuario.USUARIO_ID)
  if (anotados !== unicos.length) {
    return Response.json({ error: `Solo se registraron ${anotados} de ${unicos.length} pedidos. Actualiza la lista.` }, { status: 409 })
  }
  return Response.json({ ok: true, anotados })
})
