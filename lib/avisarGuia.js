// lib/avisarGuia.js — Botón «WhatsApp» de una guía (19-dic-2026): le manda la
// guía al cliente de ESE pedido, por el inbox de su tienda.
//
//   Chat abierto (escribió en las últimas 24 h) → foto de la guía + texto.
//   Chat cerrado → la plantilla aprobada PLANTILLA_GUIA, si ya existe en la
//                  cuenta del número. Si no, se dice y la pantalla ofrece wa.me.
//
// Sale con auto:true: avisar la guía no es atender el chat, así que no apaga la
// IA ni cancela el flujo del cliente.

import { ultimoEntrante, guiaYaEnChat } from './inbox-supabase'
import { telefonoInbox, canalDeTienda } from './pedidoWebPendiente'
import { tiendaSeguimiento } from './tiendasSeguimiento.js'
import { ventanaAbierta } from './compraWeb'
import { enviarPorInbox, pedirInbox } from './avisarCompraWeb'
import { urlRastreoGuia } from './rastreoGuia'
import { guiaPorId, avisoPrevio, CAMPO_WHATSAPP } from './db/guias-mes'
import { logCambio } from './db/logs'
import { textoGuiaCliente, parametrosGuia, plantillaGuia } from './guiasMes'

async function buscarPlantilla(tiendaId, canales) {
  for (const canal of [...new Set(canales.filter(Boolean))]) {
    const r = await pedirInbox(tiendaId, `/api/plantillas?canal=${encodeURIComponent(canal)}`)
    const t = r.ok && plantillaGuia(r.d?.templates)
    if (t) return { nombre: t.name, idioma: t.language, canal }
  }
  return null
}

/** Lo que se va a mandar, sin mandarlo. null = la guía no existe o no le toca. */
export async function prepararAvisoGuia({ usuario, guiaId }) {
  const g = await guiaPorId({ usuario, guiaId })
  if (!g) return null
  const tel = telefonoInbox(g.celular)
  const link = urlRastreoGuia(g.numero, g.transportista)
  const tienda = g.grupo === 'YAW' ? 'YAW' : tiendaSeguimiento(g.grupo === 'IND' ? 'ind' : 'mandarina').corto
  const datos = { nombre: g.cliente, pedidoId: g.pedido_id, numero: g.numero, link, tienda }
  const base = { guia: g, tel, texto: textoGuiaCliente(datos), foto: '', via: null, motivo: '', yaEnviada: '', datos }
  if (!tel) return { ...base, motivo: 'El cliente no tiene un celular de Ecuador en el pedido.' }
  if (!link) return { ...base, motivo: 'Esta guía no tiene un número de Servientrega que se pueda rastrear.' }

  const previo = await avisoPrevio(g.pedido_id, g.numero)
  if (g.grupo === 'YAW') return { ...base, yaEnviada: previo, motivo: 'YAW no tiene inbox de WhatsApp.' }
  const [ultimo, enChat] = await Promise.all([ultimoEntrante(g.tienda_id, tel), guiaYaEnChat(g.tienda_id, tel, g.numero)])
  const yaEnviada = previo || enChat
  const principal = canalDeTienda(g.tienda_id)
  if (ventanaAbierta(ultimo)) return { ...base, yaEnviada, via: 'texto', foto: g.foto, canal: ultimo.phoneId || principal }
  const plantilla = await buscarPlantilla(g.tienda_id, [ultimo?.phoneId, principal])
  if (plantilla) return { ...base, yaEnviada, via: 'plantilla', plantilla, canal: plantilla.canal }
  return { ...base, yaEnviada, motivo: 'El cliente no escribe hace más de 24 horas y la plantilla de guía todavía no está aprobada en Meta.' }
}

/** Manda la guía. { ok:true, via, enviada } o { ok:false, status, error }. */
export async function enviarAvisoGuia({ usuario, guiaId, repetir = false }) {
  const a = await prepararAvisoGuia({ usuario, guiaId })
  if (!a) return { ok: false, status: 404, error: 'No encontré esa guía' }
  if (!a.via) return { ok: false, status: 409, error: a.motivo }
  if (a.yaEnviada && !repetir) return { ok: false, status: 409, error: 'A este cliente ya se le mandó esta guía.' }

  const comun = { Telefono: a.tel, Nombre: a.guia.cliente, Canal: a.canal, auto: true }
  let body = { ...comun, Mensaje: a.texto }
  if (a.foto) body = { ...comun, ImagenURL: a.foto, Caption: a.texto }
  if (a.via === 'plantilla') {
    body = {
      ...comun, TipoMensaje: 'template', TemplateName: a.plantilla.nombre, TemplateLang: a.plantilla.idioma,
      TemplateBodyParams: JSON.stringify(parametrosGuia(a.datos)), TemplatePreview: a.texto,
    }
  }
  const r = await enviarPorInbox(a.guia.tienda_id, body)
  if (!r.ok) return { ok: false, status: 502, error: `No salió el WhatsApp: ${r.error}` }
  await logCambio(a.guia.pedido_id, CAMPO_WHATSAPP, a.via, a.guia.numero, usuario.USUARIO_ID)
  return { ok: true, via: a.via, enviada: new Date().toISOString() }
}
