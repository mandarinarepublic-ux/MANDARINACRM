export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { sesionActual } from '@/lib/auth'
import { getUsuarioById } from '@/lib/db/usuarios'
import { consultarGuias } from '@/lib/db/consulta-guias'
import { guiasDelMes, puedeAsignar } from '@/lib/db/guias-mes'
import { prepararAvisoGuia, enviarAvisoGuia } from '@/lib/avisarGuia'
import { pedirInbox } from '@/lib/avisarCompraWeb'
import { logCambio } from '@/lib/db/logs'
import { mesValido } from '@/lib/guiasMes'
import { registrarEvento } from '@/lib/eventos'
import { contextoDeError } from '@/lib/detalle-evento'

// 🚚 Guías. La identidad sale de la cookie firmada y el alcance es el del
// Historial: un vendedor ve y avisa solo lo suyo.
//   GET  ?q=…            → en qué guía salió un pedido (todo el histórico)
//   GET  ?mes=AAAA-MM    → las guías del mes, para el calendario
//   GET  ?aviso=<guiaId> → qué WhatsApp le llegaría al cliente (NO manda nada)
//   POST { accion:'whatsapp', guiaId, repetir }  → mandárselo
//   POST { accion:'asignar', numero, pedidoId }  → empatar (solo ADMIN y DESPACHO)
async function quien() {
  const sesion = await sesionActual()
  if (!sesion?.id) return { res: Response.json({ error: 'No autenticado' }, { status: 401 }) }
  const usuario = await getUsuarioById(sesion.id)
  if (!usuario) return { res: Response.json({ error: 'Sesion invalida, vuelve a entrar' }, { status: 401 }) }
  if (usuario.ACTIVO !== 'TRUE') return { res: Response.json({ error: 'Usuario desactivado' }, { status: 403 }) }
  return { usuario }
}

async function fallo(e, usuario, params) {
  console.error('/api/guias:', e)
  await registrarEvento({
    fuente: 'supabase', nivel: 'error',
    mensaje: `La consulta de guias fallo: ${e.message}`,
    detalle: contextoDeError({ error: e, ruta: '/api/guias', usuario, params }),
  })
  return Response.json({ error: e.message }, { status: 500 })
}

export async function GET(req) {
  let usuario = null
  const params = Object.fromEntries(new URL(req.url).searchParams)
  try {
    const s = await quien()
    if (s.res) return s.res
    usuario = s.usuario

    if (params.mes !== undefined) {
      if (!mesValido(params.mes)) return Response.json({ error: 'Mes invalido' }, { status: 400 })
      return Response.json(await guiasDelMes({ usuario, mes: params.mes }))
    }
    if (params.aviso !== undefined) {
      const a = await prepararAvisoGuia({ usuario, guiaId: params.aviso })
      if (!a) return Response.json({ error: 'No encontré esa guía' }, { status: 404 })
      return Response.json({ via: a.via, motivo: a.motivo, tel: a.tel, texto: a.texto, conFoto: !!a.foto, yaEnviada: a.yaEnviada })
    }
    return Response.json(await consultarGuias({ usuario, q: String(params.q ?? '').slice(0, 80) }))
  } catch (e) { return fallo(e, usuario, params) }
}

export async function POST(req) {
  let usuario = null
  const body = await req.json().catch(() => ({}))
  try {
    const s = await quien()
    if (s.res) return s.res
    usuario = s.usuario

    if (body?.accion === 'whatsapp') {
      const r = await enviarAvisoGuia({ usuario, guiaId: body.guiaId, repetir: body.repetir === true })
      return Response.json(r, { status: r.ok ? 200 : r.status })
    }
    if (body?.accion === 'asignar') {
      if (!puedeAsignar(usuario)) return Response.json({ error: 'Solo ADMIN o DESPACHO asignan guías' }, { status: 403 })
      const numero = String(body.numero ?? '').trim()
      const pedidoId = String(body.pedidoId ?? '').trim()
      if (!numero || !pedidoId) return Response.json({ error: 'Falta la guía o el pedido' }, { status: 400 })
      // Asigna el INBOX (lib/guias-registro.js): ahí viven la foto, los excluidos
      // y el paso a COMPLETADO. Copiarlo acá sería tener la regla en dos sitios.
      const r = await pedirInbox('MANDARINA', '/api/guias', { accion: 'asignar', numero, pedidoId })
      if (!r.ok) return Response.json({ error: `No se pudo asignar: ${r.error}` }, { status: 502 })
      await logCambio(pedidoId, 'GUIA_ASIGNADA', '', numero, usuario.USUARIO_ID)
      return Response.json({ ok: true, estado: r.d?.estado || '', faltan: Number(r.d?.faltan) || 0 })
    }
    return Response.json({ error: 'Accion desconocida' }, { status: 400 })
  } catch (e) { return fallo(e, usuario, { accion: body?.accion }) }
}
