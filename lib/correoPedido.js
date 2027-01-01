// lib/correoPedido.js — la hoja de la venta por CORREO (9-dic-2026).
//
// Lógica PURA (sin red ni base) para poder probarla: a quién se le manda, qué
// tiendas entran y qué dice el correo. El envío vive en lib/correo.js y la ruta
// en app/api/pedidos/[id]/correo/route.js.
//
// Sale al GUARDAR el pedido, en el mismo punto que la factura (la ficha recién
// creada, ?nuevo=1). Igual que la factura: si el correo falla, el pedido NO
// falla — solo se avisa y queda en el tablero de ERRORES.

import { limpiarEmail, emailPareceValido } from './email-cliente.js'
import { parseFecha } from './parseFecha.js'

/** Tiendas que mandan la hoja por correo. Rodrigo pidió solo MANDARINA (9-dic). */
export const TIENDAS_CON_CORREO = ['MANDARINA']

/** Quién puede mandar correos a clientes: ventas y ADMIN. El taller y los tokens de máquina, no. */
export function puedeMandarCorreo(usuario) {
  const rol = String(usuario?.ROL || '')
  const accesos = Array.isArray(usuario?.ACCESOS) ? usuario.ACCESOS : []
  return rol === 'ADMIN' || rol === 'VENDEDOR' || accesos.includes('VENTAS')
}

/** Tope de envíos por pedido en 24 h, sumando botón y automático. */
export const TOPE_CORREOS_DIA = 5

/**
 * Interruptor del envío AUTOMÁTICO. Apagado = solo sale con el botón ✉️ Correo.
 * Lo aprobó Rodrigo el 15-dic-2026, con la prueba en su propio buzón.
 */
export const CORREO_AUTOMATICO_ACTIVO = true

/** Desde cuándo rige. Los pedidos anteriores no mandan correo solos aunque se reenvíe su hoja. */
export const CORREO_AUTOMATICO_DESDE = '2026-12-15T23:24:00Z'

/** El automático es para ventas NUEVAS: reenviar la hoja de un pedido viejo no manda correo. */
export const HORAS_MAX_AUTOMATICO = 48

export function esVentaReciente(fechaPedido, ahora = new Date()) {
  const f = parseFecha(fechaPedido)
  if (!f) return false
  return ahora.getTime() - f.getTime() <= HORAS_MAX_AUTOMATICO * 3600 * 1000
}

/** ¿Este pedido manda la hoja solo? Venta reciente Y creada después de prenderlo. */
export function entraEnAutomatico(fechaPedido, ahora = new Date()) {
  const f = parseFecha(fechaPedido)
  return esVentaReciente(fechaPedido, ahora) && f.getTime() >= Date.parse(CORREO_AUTOMATICO_DESDE)
}

/**
 * El candado dice que ya hay un automático. ¿De verdad salió?
 * ENVIADO = sí. ENVIANDO reciente = otro lo está mandando. ENVIANDO viejo = el
 * servidor se cortó a medias y NO se sabe: no se repite solo (podría llegar
 * doble), se le dice a la persona que lo mande con el botón.
 */
export function leerCandado(fila, ahora = new Date()) {
  if (fila?.estado === 'ENVIADO') return 'enviado'
  const t = Date.parse(fila?.creado_en || '')
  return Number.isFinite(t) && ahora.getTime() - t < 2 * 60 * 1000 ? 'enviando' : 'dudoso'
}

const DATOS_TIENDA = {
  MANDARINA: {
    nombre: 'Mandarina Republic',
    web: 'https://www.mandarinaec.com',
    seguimiento: 'https://www.mandarinaec.com/pedido',
    wa: '593983745757',
    color: '#FF6B00',
  },
}

/**
 * ¿Se manda la hoja sola al guardar? Devuelve { enviar, motivo, email }.
 * `motivo` sale en pantalla cuando NO se manda: nunca en silencio.
 */
export function decidirCorreoAuto({ tiendaId, email } = {}) {
  const tienda = String(tiendaId || '').toUpperCase()
  if (!TIENDAS_CON_CORREO.includes(tienda)) {
    return { enviar: false, motivo: `la tienda ${tienda || '(sin tienda)'} no manda correo`, silencioso: true }
  }
  const limpio = limpiarEmail(email)
  if (!limpio) return { enviar: false, motivo: 'el cliente no tiene email' }
  if (!emailPareceValido(limpio)) return { enviar: false, motivo: `el email del cliente no es válido (${limpio})` }
  return { enviar: true, email: limpio }
}

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const primerNombre = (nombre) => {
  const p = String(nombre || '').trim().split(/\s+/)[0] || ''
  return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : ''
}

/** Asunto, texto plano y HTML del correo. */
export function armarCorreoVenta({ pedido, cliente } = {}) {
  const tienda = DATOS_TIENDA[String(pedido?.TIENDA_ID || '').toUpperCase()] || DATOS_TIENDA.MANDARINA
  const id = String(pedido?.PEDIDO_ID || '')
  const nombre = primerNombre(cliente?.NOMBRE)
  const saludo = nombre ? `Hola ${nombre}` : 'Hola'
  const total = Number(pedido?.MONTO_TOTAL || 0) + Number(pedido?.VALOR_ENVIO || 0)
  const pendiente = Number(pedido?.MONTO_PENDIENTE || 0)
  const plata = (n) => `$${n.toFixed(2)}`
  const wa = `https://wa.me/${tienda.wa}`

  const lineas = [
    `${saludo}, ¡gracias por tu compra en ${tienda.nombre}! 🍊`,
    '',
    `Te adjuntamos la hoja de tu pedido ${id}. Revísala con calma: si algo no está bien (talla, color, nombre o diseño), avísanos lo antes posible.`,
    '',
    `Total: ${plata(total)}` + (pendiente > 0.009 ? ` · Saldo pendiente: ${plata(pendiente)}` : ''),
    '',
    `Sigue tu pedido: ${tienda.seguimiento}`,
    `WhatsApp: ${wa}`,
    '',
    tienda.nombre,
    tienda.web,
  ]

  const html = `<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:Helvetica,Arial,sans-serif;color:#222">
<div style="max-width:560px;margin:0 auto;background:#fff">
  <div style="background:${tienda.color};padding:20px 24px;color:#fff;font-size:20px;font-weight:bold">${esc(tienda.nombre)}</div>
  <div style="padding:24px;font-size:15px;line-height:1.5">
    <p style="margin:0 0 12px">${esc(saludo)}, ¡gracias por tu compra! 🍊</p>
    <p style="margin:0 0 12px">Te adjuntamos la hoja de tu pedido <b>${esc(id)}</b>. Revísala con calma: si algo no está bien (talla, color, nombre o diseño), avísanos lo antes posible.</p>
    <p style="margin:0 0 16px">Total: <b>${plata(total)}</b>${pendiente > 0.009 ? ` · Saldo pendiente: <b>${plata(pendiente)}</b>` : ''}</p>
    <p style="margin:0 0 8px"><a href="${tienda.seguimiento}" style="display:inline-block;background:${tienda.color};color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold">Sigue tu pedido</a></p>
    <p style="margin:16px 0 0">¿Dudas? Escríbenos por <a href="${wa}" style="color:${tienda.color}">WhatsApp</a>.</p>
  </div>
  <div style="padding:16px 24px;font-size:12px;color:#888;border-top:1px solid #eee">${esc(tienda.nombre)} · <a href="${tienda.web}" style="color:#888">${tienda.web.replace(/^https?:\/\//, '')}</a></div>
</div></body></html>`

  return {
    asunto: `Tu pedido ${id} · ${tienda.nombre}`,
    texto: lineas.join('\n'),
    html,
    nombreArchivo: `${id || 'pedido'}.pdf`,
  }
}

/** El PDF llega del navegador como data URL o base64 pelado. Devuelve el base64 o null. */
export function base64DePdf(entrada) {
  const s = String(entrada || '')
  const b64 = s.startsWith('data:') ? s.slice(s.indexOf(',') + 1) : s
  if (!b64) return null
  // Un PDF empieza con "%PDF" → en base64 "JVBERi".
  if (!b64.startsWith('JVBERi')) return null
  return b64
}
