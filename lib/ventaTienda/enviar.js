// lib/ventaTienda/enviar.js — los WhatsApp de una compra en la tienda. Salen del número de
// Mandarina por el inbox. NUNCA lanza: la venta no se cae porque un mensaje no salga.
import { ultimoEntrante, ultimaFoto, celularVip } from '../inbox-supabase'
import { telefonoInbox, canalDeTienda } from '../pedidoWebPendiente'
import { ventanaAbierta } from '../compraWeb'
import { enviarPorInbox, pedirInbox } from '../avisarCompraWeb'
import { reclamarAviso, cerrarAviso } from '../db/ventasTienda'
import { registrarEvento } from '../eventos'
import { TIENDA_VENTA } from './estados'
import { mensaje, mensajePagoRaro, plantillaLista, claveMensaje, avisoVip } from './mensajes'

async function mandar({ tel, nombre, tipo, m }) {
  const canal = canalDeTienda(TIENDA_VENTA)
  const comun = { Telefono: tel, Nombre: nombre, Canal: canal, auto: true }
  const ultimo = await ultimoEntrante(TIENDA_VENTA, tel)
  // La ventana de 24 h es de CADA número: si le escribió a otro, aquí está cerrada.
  if (ventanaAbierta(ultimo) && (!ultimo.phoneId || ultimo.phoneId === canal)) {
    const r = await enviarPorInbox(TIENDA_VENTA, { ...comun, ...(m.imagen ? { ImagenURL: m.imagen, Caption: m.texto } : { Mensaje: m.texto }) })
    return r.ok ? { ok: true, via: 'texto', wamid: r.wamid } : { ok: false, via: 'texto', motivo: r.error }
  }
  const ap = await pedirInbox(TIENDA_VENTA, `/api/plantillas?canal=${encodeURIComponent(canal)}`)
  if (!ap.ok) return { ok: false, via: 'plantilla', motivo: ap.error }
  const t = plantillaLista(tipo, ap.d?.templates)
  if (!t) return { ok: false, via: 'plantilla', motivo: 'no ha escrito en 24 h y la plantilla no está aprobada en Meta' }
  const r = await enviarPorInbox(TIENDA_VENTA, {
    ...comun, TipoMensaje: 'template', TemplateName: t.name, TemplateLang: t.language,
    TemplateBodyParams: JSON.stringify(m.parametros), TemplatePreview: m.texto,
    ...(m.imagen && { TemplateHeaderImage: m.imagen }),
  })
  return r.ok ? { ok: true, via: 'plantilla', wamid: r.wamid } : { ok: false, via: 'plantilla', motivo: r.error }
}

const anotarFallo = (venta, que, motivo) => registrarEvento({
  fuente: 'otro', nivel: 'aviso', pedidoId: venta.pedido_id, mensaje: `Compra en tienda ${venta.pedido_id || venta.id}: no salió ${que}: ${motivo}`,
})

/** Le escribe al cliente. Una vez por mensaje y por número. → { ok, via, motivo } */
export async function enviarVenta(tipo, venta, extra = {}) {
  const clave = claveMensaje(tipo, venta)
  try {
    if (!await reclamarAviso(venta.id, clave)) return { ok: false, motivo: 'ya salió o se está mandando' }
    const tel = telefonoInbox(venta.cliente.celular)
    const r = tel
      ? await mandar({ tel, nombre: venta.cliente.nombre, tipo, m: mensaje(tipo, venta, extra) }).catch((e) => ({ ok: false, motivo: e.message }))
      : { ok: false, motivo: 'sin celular usable' }
    await cerrarAviso(venta.id, clave, r.ok, r.ok ? r.via : r.motivo)
    if (!r.ok) await anotarFallo(venta, `el WhatsApp ${tipo}`, r.motivo)
    return r
  } catch (e) {
    await anotarFallo(venta, `el WhatsApp ${tipo}`, e.message)
    return { ok: false, motivo: e.message }
  }
}

const abrirPregunta = async (venta, datos) => {
  const c = await pedirInbox(TIENDA_VENTA, '/api/consultas', {
    accion: 'abrir', tipo: 'PAGO', cliente: venta.cliente.nombre, celular: venta.cliente.celular, canal: 'TIENDA', pedido_id: venta.pedido_id, ...datos,
  })
  if (!c.ok) throw new Error(c.error)
  return c.d.codigo
}

async function mandarVip(m, codigo, foto) {
  const tel = await celularVip()
  if (!tel) throw new Error('falta vip_mandi en inbox.app_config')
  const aviso = { tel, nombre: 'Rodri VIP', tipo: 'AVISO_VIP' }
  let r = await mandar({ ...aviso, m: foto ? { ...m, imagen: foto } : m })
  // La plantilla del aviso no lleva foto, y una foto mala no puede callar el aviso.
  if (!r.ok && foto) r = await mandar({ ...aviso, m })
  if (r.ok && r.wamid) await pedirInbox(TIENDA_VENTA, '/api/consultas', { accion: 'enviada', codigo, wamid: r.wamid })
  return r
}

/** «¿Entró este pago?» a Rodrigo, con su tarjeta en los pendientes. → { ok, codigo, motivo } */
export async function avisarVip(venta, { quien }) {
  const a = avisoVip(venta)
  if (!a.puede) return { ok: false, motivo: a.motivo }
  let { codigo } = a
  try {
    if (!await reclamarAviso(venta.id, a.clave)) return { ok: false, motivo: 'Ese aviso ya se está mandando.' }
    let r
    try {
      const foto = await ultimaFoto(TIENDA_VENTA, venta.cliente.celular, venta.creada_en)
      codigo ||= await abrirPregunta(venta, {
        detalle: `Compra en la TIENDA · avisó ${quien}`, pregunta: `¿Entró este pago de $${(venta.esperado_c / 100).toFixed(2)}?`, foto_url: foto || undefined,
      })
      r = await mandarVip(mensaje('AVISO_VIP', venta, { codigo }), codigo, foto)
    } catch (e) { r = { ok: false, motivo: e.message } }
    // El código queda guardado aunque falle: el reintento no abre otra tarjeta.
    await cerrarAviso(venta.id, a.clave, r.ok, [codigo, !r.ok && r.motivo].filter(Boolean).join(' '))
    if (!r.ok) await anotarFallo(venta, 'el aviso a Rodrigo', r.motivo)
    return r.ok ? { ok: true, codigo } : { ok: false, codigo, motivo: 'No salió el aviso: llámalo.' }
  } catch (e) {
    await anotarFallo(venta, 'el aviso a Rodrigo', e.message)
    return { ok: false, motivo: 'No salió el aviso: llámalo.' }
  }
}

/** Un pago con tarjeta que no calza con su compra. Una vez por compra; NUNCA lanza. */
export async function avisarPagoRaro(venta, motivo) {
  try {
    if (!await reclamarAviso(venta.id, 'pagoraro')) return
    let codigo = /^P\d+/.exec(venta.avisos?.pagoraro?.detalle || '')?.[0]
    let r
    try {
      codigo ||= await abrirPregunta(venta, { detalle: 'Compra en la TIENDA', pregunta: motivo })
      r = await mandarVip(mensajePagoRaro(venta, motivo, codigo), codigo)
    } catch (e) { r = { ok: false, motivo: e.message } }
    await cerrarAviso(venta.id, 'pagoraro', r.ok, [codigo, !r.ok && r.motivo].filter(Boolean).join(' '))
    await registrarEvento({ fuente: 'otro', nivel: 'error', pedidoId: venta.pedido_id, mensaje: `Compra en tienda ${venta.pedido_id}: ${motivo}${r.ok ? '' : ` (y no salió el aviso a Rodrigo: ${r.motivo})`}` })
  } catch (e) { await anotarFallo(venta, 'el aviso de un pago raro', e.message) }
}

/** Ya no hay nada que preguntar: sale de los pendientes de Rodrigo. */
export async function cerrarPreguntaVip(venta, respuesta = `Confirmado en el CRM por ${venta.confirmada_por || 'el sistema'}`) {
  const codigo = Object.entries(venta.avisos || {}).filter(([k]) => /^vip\d+$/.test(k)).map(([, a]) => /^P\d+/.exec(a.detalle || '')?.[0]).find(Boolean)
  if (codigo) await pedirInbox(TIENDA_VENTA, '/api/consultas', { accion: 'cerrar', codigo, respuesta })
}
