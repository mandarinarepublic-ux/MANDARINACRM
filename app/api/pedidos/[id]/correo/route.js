export const dynamic = 'force-dynamic'
export const maxDuration = 30

// POST /api/pedidos/{id}/correo — manda la hoja de la venta al cliente por correo
// (9-dic-2026). Body: { pdf: dataURL|base64, automatico: bool }.
//
// La hoja la arma el NAVEGADOR (html2canvas, igual que el ⬇️ PDF), así el
// correo lleva exactamente lo mismo que el cliente ve en el PDF y en WhatsApp.
//
// automatico = true → lo dispara la ficha recién creada (?nuevo=1). Candado en
//   la base: un solo envío automático por pedido (índice único parcial). Recargar
//   la ficha o abrirla en dos pestañas NO manda dos correos.
// automatico = false → el botón ✉️ Correo: reenvío a pedido de una persona.
// prueba = true → solo ADMIN: el correo va al email del ADMIN que la pide, nunca al cliente.

import { getPedidoById } from '@/lib/db/pedidos'
import { getClienteById } from '@/lib/db/clientes'
import { getSupabase } from '@/lib/supabase'
import { registrarEvento } from '@/lib/eventos'
import { usuarioDeSesion } from '@/lib/auth'
import { rechazoSiPedidoAjeno } from '@/lib/pedidoAjeno'
import { decidirCorreoAuto, armarCorreoVenta, base64DePdf, leerCandado, entraEnAutomatico, puedeMandarCorreo, TOPE_CORREOS_DIA, CORREO_AUTOMATICO_ACTIVO } from '@/lib/correoPedido'
import { enviarCorreo, correoConfigurado } from '@/lib/correo'

const TOPE_PDF_BYTES = 3.5 * 1024 * 1024   // Vercel corta el cuerpo en 4,5 MB

export async function POST(req, { params }) {
  const pedidoId = params.id
  let filaId = null
  try {
    const body = await req.json().catch(() => ({}))
    const prueba = body?.prueba === true
    const automatico = body?.automatico === true && !prueba
    // Sale del buzón oficial con un PDF armado en el navegador: solo una persona de ventas.
    const u = await usuarioDeSesion()
    if (!u.ok) return Response.json({ ok: false, error: u.error }, { status: u.status })
    if (!puedeMandarCorreo(u.usuario)) return Response.json({ ok: false, error: 'No tienes permiso para mandar correos a clientes' }, { status: 403 })
    if (prueba) {
      if (u.usuario.ROL !== 'ADMIN') return Response.json({ ok: false, error: 'La prueba es solo para ADMIN' }, { status: 403 })
    }
    if (automatico && !CORREO_AUTOMATICO_ACTIVO) {
      return Response.json({ ok: false, omitido: true, silencioso: true, error: 'el envío automático está apagado' })
    }

    const pedido = await getPedidoById(pedidoId)
    if (!pedido) return Response.json({ ok: false, error: `El pedido ${pedidoId} no existe` }, { status: 404 })
    const ajeno = await rechazoSiPedidoAjeno(pedido)
    if (ajeno) return ajeno

    if (automatico && !entraEnAutomatico(pedido.FECHA_PEDIDO)) {
      return Response.json({ ok: false, omitido: true, silencioso: true, error: 'el pedido no es reciente' })
    }

    const cliente = pedido.CLIENTE_ID ? await getClienteById(pedido.CLIENTE_ID) : null
    const decision = decidirCorreoAuto({ tiendaId: pedido.TIENDA_ID, email: prueba ? u.usuario.EMAIL : cliente?.EMAIL })
    if (!decision.enviar) {
      return Response.json({ ok: false, omitido: true, silencioso: !!decision.silencioso, error: `No se mandó el correo: ${decision.motivo}` }, { status: 200 })
    }

    if (!correoConfigurado()) {
      const mensaje = 'No se mandó la hoja por correo: falta configurar SMTP_USER / SMTP_PASS en el servidor'
      await registrarEvento({ fuente: 'correo', nivel: 'error', mensaje, pedidoId })
      return Response.json({ ok: false, error: mensaje }, { status: 503 })
    }

    const pdf = base64DePdf(body?.pdf)
    if (!pdf) return Response.json({ ok: false, error: 'No llegó el PDF de la hoja' }, { status: 400 })
    if (pdf.length * 0.75 > TOPE_PDF_BYTES) {
      return Response.json({ ok: false, error: 'La hoja pesa demasiado para mandarla por correo' }, { status: 413 })
    }

    const sb = getSupabase()

    const { count, error: errTope } = await sb.from('correos_pedido').select('id', { count: 'exact', head: true })
      .eq('pedido_id', pedidoId).gte('creado_en', new Date(Date.now() - 24 * 3600 * 1000).toISOString())
    if (errTope) throw new Error(`no se pudo revisar el tope de envíos: ${errTope.message}`)
    if (count >= TOPE_CORREOS_DIA) {
      return Response.json({ ok: false, error: `Este pedido ya tiene ${count} envíos por correo hoy. Prueba mañana o mándala por WhatsApp` }, { status: 429 })
    }

    // Reservar ANTES de mandar. Si el índice único choca, otro envío automático
    // ya salió (o está saliendo): no se manda otro.
    const { data: fila, error: errReserva } = await sb.from('correos_pedido').insert({
      pedido_id: pedidoId,
      destinatario: decision.email,
      automatico,
      ...(prueba ? { tipo: 'PRUEBA' } : {}),
      usuario: u.usuario.USUARIO_ID || u.usuario.ID || null,
    }).select('id').single()
    if (errReserva) {
      if (errReserva.code === '23505') {
        const { data: previa } = await sb.from('correos_pedido').select('estado, creado_en, destinatario')
          .eq('pedido_id', pedidoId).eq('tipo', 'HOJA_VENTA').eq('automatico', true).in('estado', ['ENVIANDO', 'ENVIADO'])
          .order('creado_en', { ascending: false }).limit(1).maybeSingle()
        const candado = leerCandado(previa)
        if (candado === 'enviado') return Response.json({ ok: true, yaEnviado: true, para: previa.destinatario })
        if (candado === 'enviando') return Response.json({ ok: false, omitido: true, error: 'la hoja se está mandando en este momento' })
        return Response.json({ ok: false, error: 'un envío anterior quedó a medias y no se sabe si llegó. Mándala con el botón ✉️ Correo' }, { status: 409 })
      }
      throw new Error(`no se pudo registrar el envío: ${errReserva.message}`)
    }
    filaId = fila.id

    const correo = armarCorreoVenta({ pedido, cliente })
    const r = await enviarCorreo({
      para: decision.email,
      asunto: prueba ? `[PRUEBA] ${correo.asunto}` : correo.asunto,
      texto: correo.texto,
      html: correo.html,
      adjuntos: [{ filename: correo.nombreArchivo, content: pdf, contentType: 'application/pdf' }],
    })

    if (!r.ok) {
      await sb.from('correos_pedido').update({ estado: 'ERROR', error: String(r.error).slice(0, 500) }).eq('id', filaId)
      await registrarEvento({ fuente: 'correo', nivel: 'error', pedidoId,
        mensaje: `La hoja NO salió por correo a ${decision.email}: ${r.error}` })
      return Response.json({ ok: false, error: r.error }, { status: 502 })
    }

    const { error: errMarca } = await sb.from('correos_pedido').update({ estado: 'ENVIADO', message_id: r.messageId, enviado_en: new Date().toISOString() }).eq('id', filaId)
    if (errMarca) await registrarEvento({ fuente: 'correo', nivel: 'aviso', pedidoId, mensaje: `La hoja SÍ salió por correo pero no se pudo anotar: ${errMarca.message}` })
    filaId = null   // ya salió: un fallo de aquí en adelante no la puede marcar como ERROR
    return Response.json({ ok: true, para: decision.email })
  } catch (e) {
    console.error('pedidos/correo error:', e)
    if (filaId) {
      await getSupabase().from('correos_pedido').update({ estado: 'ERROR', error: String(e.message).slice(0, 500) }).eq('id', filaId).then(() => {}, () => {})
    }
    await registrarEvento({ fuente: 'correo', nivel: 'error', pedidoId, mensaje: `Error mandando la hoja por correo: ${e.message}` })
    return Response.json({ ok: false, error: e.message }, { status: 500 })
  }
}
