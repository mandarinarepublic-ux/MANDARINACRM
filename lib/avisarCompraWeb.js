// lib/avisarCompraWeb.js — Compra PAGADA de la tienda web: confirmación al
// cliente por WhatsApp + nota interna en su chat (30-nov-2026).
//
// El WhatsApp sale por el INBOX de la tienda (/api/saliente): ahí viven el token
// de Meta y el registro del hilo. El CRM entra como el usuario TIENDA WEB (misma
// cookie firmada que comparten CRM e inbox), que necesita INBOX_MANDARINA e
// INBOX_INDSTORE en sus accesos.
//
// NUNCA lanza: una venta no se cae porque WhatsApp falle. Lo que no salga queda
// escrito en la nota interna y en el registro de eventos.

import { firmarSesion, secretoSesion, COOKIE_SESION } from './sesion'
import { ultimoEntrante, avisarPedidoEnInbox } from './inbox-supabase'
import { telefonoInbox, canalDeTienda, DIRECCION_INTERNO, TIPO_PEDIDO_WEB } from './pedidoWebPendiente'
import { decidirEnvio, plantillaDe, parametrosPlantilla, textoConfirmacion, textoAvisoCompraPagada } from './compraWeb'
import { registrarEvento } from './eventos'

const limpio = (v) => String(v || '').replace(/[^\x21-\x7E]/g, '')
const esIND = (tiendaId) => String(tiendaId || '').toUpperCase().includes('IND')
const urlInbox = (tiendaId) => (esIND(tiendaId)
  ? (process.env.INBOX_URL_IND || 'https://ind-inbox.apps.mandarinaec.com')
  : (process.env.INBOX_URL_MANDI || 'https://inbox.apps.mandarinaec.com'))

/**
 * Llama a una ruta del inbox de la tienda con la sesión de TIENDA WEB (POST si
 * lleva body). NUNCA lanza: { ok:true, d } o { ok:false, error }.
 */
export async function pedirInbox(tiendaId, ruta, body) {
  const id = limpio(process.env.SHOPIFY_VENDEDOR_USUARIO_ID)
  if (!id) return { ok: false, error: 'falta SHOPIFY_VENDEDOR_USUARIO_ID' }
  const token = await firmarSesion({ id }, secretoSesion(), 1)
  const ctrl = new AbortController()
  const reloj = setTimeout(() => ctrl.abort(), 20000)
  try {
    const res = await fetch(`${urlInbox(tiendaId)}${ruta}`, {
      method: body ? 'POST' : 'GET',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Cookie: `${COOKIE_SESION}=${token}` },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: ctrl.signal,
    })
    const d = await res.json().catch(() => ({}))
    if (!res.ok || d?.ok === false) return { ok: false, error: `${res.status} ${d?.error || d?.motivo || ''}`.trim() }
    return { ok: true, d }
  } catch (e) {
    return { ok: false, error: e.name === 'AbortError' ? 'el inbox no respondió en 20 s' : e.message }
  } finally {
    clearTimeout(reloj)
  }
}

export async function enviarPorInbox(tiendaId, body) {
  const r = await pedirInbox(tiendaId, '/api/saliente', body)
  return r.ok ? { ok: true, wamid: r.d?.wamid || null } : r
}

/**
 * Le confirma la compra al cliente. Devuelve { enviado, via, motivo }.
 */
export async function confirmarAlCliente({ tiendaId, celular, nombre, pedidoId, monto }) {
  try {
    const tel = telefonoInbox(celular)
    if (!tel) return { enviado: false, via: null, motivo: 'sin celular usable' }
    const ultimo = await ultimoEntrante(tiendaId, tel)
    const plantilla = plantillaDe(tiendaId, process.env)
    const d = decidirEnvio({ ultimo, plantilla })
    if (!d.via) return { enviado: false, via: null, motivo: d.motivo }

    const datos = { nombre, pedidoId, monto, tiendaId }
    const texto = textoConfirmacion(datos)
    const canal = ultimo?.phoneId || canalDeTienda(tiendaId)
    const body = d.via === 'texto'
      ? { Telefono: tel, Mensaje: texto, Canal: canal }
      : {
          Telefono: tel, Canal: canal,
          TipoMensaje: 'template',
          TemplateName: plantilla,
          TemplateLang: limpio(process.env.WA_PLANTILLA_PEDIDO_IDIOMA) || 'es',
          TemplateBodyParams: JSON.stringify(parametrosPlantilla(datos)),
          TemplatePreview: texto,
        }
    const r = await enviarPorInbox(tiendaId, body)
    if (!r.ok) return { enviado: false, via: d.via, motivo: `el inbox no lo mandó: ${r.error}` }
    return { enviado: true, via: d.via, motivo: d.motivo }
  } catch (e) {
    return { enviado: false, via: null, motivo: e.message }
  }
}

/**
 * Todo lo que pasa con el cliente cuando entra una compra pagada de la web.
 * @param {object} p { tiendaId, cliente: {nombre, celular}, pedidoId, monto, ficha, via, idAviso }
 *   ficha: lib/fichaPedidoWeb.js (fichaDesdeCompra / fichaDesdeShopify)
 */
export async function avisarCompraWeb(p) {
  const conf = p.pedidoId
    ? await confirmarAlCliente({ tiendaId: p.tiendaId, celular: p.cliente?.celular, nombre: p.cliente?.nombre, pedidoId: p.pedidoId, monto: p.monto })
    : { enviado: false, via: null, motivo: 'sin pedido del CRM' }

  const confirmacion = conf.enviado
    ? `✅ enviada (${conf.via === 'plantilla' ? 'plantilla' : 'texto'})`
    : `⚠️ NO enviada — ${conf.motivo}. Escríbele tú.`

  const aviso = await avisarPedidoEnInbox({
    tiendaId: p.tiendaId,
    telefono: telefonoInbox(p.cliente?.celular),
    nombre: p.cliente?.nombre || null,
    waMessageId: p.idAviso,
    texto: textoAvisoCompraPagada({ ficha: p.ficha, pedidoId: p.pedidoId, via: p.via, confirmacion }),
    direccion: DIRECCION_INTERNO,
    tipo: TIPO_PEDIDO_WEB,
    canalPorDefecto: canalDeTienda(p.tiendaId),
  })

  if (!conf.enviado || !aviso.ok) {
    await registrarEvento({
      fuente: 'otro', nivel: 'aviso', pedidoId: p.pedidoId || undefined,
      mensaje: `Compra web ${p.pedidoId || '(sin pedido)'}: confirmación al cliente ${conf.enviado ? 'ok' : `NO enviada (${conf.motivo})`}; nota en el inbox ${aviso.ok ? 'ok' : `falló (${aviso.motivo})`}`,
    }).catch(() => {})
  }
  return { confirmacion: conf, inbox: aviso }
}
