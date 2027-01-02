// lib/ventaTienda/mensajes.js — lo que se escribe por WhatsApp en una compra de la tienda. Puro.
// `cuerpo` es a la vez el texto libre y la plantilla de Meta: si cambia aquí, hay que volver a aprobarla allá.
import { cuentasDe } from '../cuentasBancarias.js'
import { ORIGEN_CRM } from '../origenes.js'
import { TIENDA_VENTA } from './estados.js'

const RECIBIMOS = `Hola {{1}} 👋 Recibimos tu pedido {{2}}, hecho en nuestra TIENDA.

Valor a pagar: {{3}}`
const COMPROBANTE = 'Cuando pagues, responde este mensaje con la foto de tu comprobante.'

export const PLANTILLAS = {
  CUENTAS: { nombre: 'tienda_cuentas', cuerpo: `${RECIBIMOS}

Puedes transferir a cualquiera de estas cuentas: {{4}}

${COMPROBANTE}` },
  DEUNA: { nombre: 'tienda_deuna', imagen: true, cuerpo: `${RECIBIMOS}

Escanea el código y escribe ese valor.

${COMPROBANTE}` },
  TARJETA: { nombre: 'tienda_tarjeta', cuerpo: `${RECIBIMOS}

Paga aquí con tu tarjeta: {{4}}

Apenas se apruebe el pago, te confirmamos por aquí.` },
  HOJA: { nombre: 'tienda_hoja', imagen: true, cuerpo:
`Hola {{1}}, tu pago del pedido {{2}} está confirmado. Gracias por comprar en nuestra tienda.

Revisa talla, color y diseño. Si algo no está bien, escríbenos por aquí.` },
  AVISO_VIP: { nombre: 'tienda_aviso_pago', cuerpo:
`💳 PAGO {{1}} POR CONFIRMAR: el cliente está en la TIENDA

📦 Pedido: {{2}}
👤 {{3}}
🛍️ {{4}}
💰 {{5}}
🔗 {{6}}

¿Entró este pago? Responde citando este mensaje o confírmalo en el CRM.` },
  RETOMAR: { nombre: 'tienda_retomar', cuerpo:
`Hola {{1}} 👋 Guardamos la compra que armaste en nuestra TIENDA: {{2}}

Total: {{3}}

¿La terminamos? Ábrela aquí: {{4}}

El precio y las tallas se confirman al abrirla. Si tienes dudas, responde este mensaje.` },
}
export const TIPOS_MENSAJE = Object.keys(PLANTILLAS)

const FORMA = { TRANSFERENCIA: 'Transferencia', DEUNA: 'De Una', TARJETA: 'Tarjeta', EFECTIVO: 'Efectivo' }
const dinero = (c) => `$${(c / 100).toFixed(2)}`
// Meta rechaza una variable con saltos de línea o muchos espacios.
const plano = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
// Lo escribe cualquiera en la tablet y sale desde el número de Mandarina: solo letras,
// nunca un enlace ni un texto armado.
export const primerNombre = (n) => {
  const p = plano(n).split(' ')[0]
  return /^[\p{L}\p{M}'’-]{2,25}$/u.test(p) ? p[0].toUpperCase() + p.slice(1).toLowerCase() : 'cliente'
}
export const prendasDe = (v) => v.compra.lineas.map((l) => plano(`${l.cantidad} ${l.nombre} ${l.talla || ''} ${l.color || ''}`)).join(' · ')

/** → { texto, parametros, imagen? }  `extra`: { link } (TARJETA, RETOMAR) · { codigo } (AVISO_VIP) · { imagen } (HOJA) */
export function mensaje(tipo, v, { link, codigo, imagen } = {}) {
  const nombre = primerNombre(v.cliente.nombre)
  const valor = dinero(v.esperado_c)
  const cuentas = cuentasDe(TIENDA_VENTA)
  const parametros = {
    CUENTAS: () => {
      const bancos = cuentas.filter((c) => !c.qr)
      return [nombre, v.pedido_id, valor, `${bancos.map((c) => `${c.banco} ${c.tipo} ${c.numero}`).join(' · ')} · a nombre de ${bancos[0].titular}, cédula ${bancos[0].cedula}`]
    },
    DEUNA: () => [nombre, v.pedido_id, valor],
    TARJETA: () => [nombre, v.pedido_id, valor, link],
    HOJA: () => [nombre, v.pedido_id],
    AVISO_VIP: () => [codigo, v.pedido_id, `${v.cliente.nombre} · ${v.cliente.celular}`, prendasDe(v),
      `${valor} por ${FORMA[v.forma]}${v.total_c > v.esperado_c ? ` (abono de ${dinero(v.total_c)})` : ''}`,
      `${ORIGEN_CRM}/dashboard/pedido/${encodeURIComponent(v.pedido_id)}`],
    RETOMAR: () => [nombre, prendasDe(v), dinero(v.total_c), link],
  }[tipo]().map(plano)
  const img = tipo === 'DEUNA' ? ORIGEN_CRM + cuentas.find((c) => c.id === 'deuna').qr : imagen
  return {
    texto: PLANTILLAS[tipo].cuerpo.replace(/\{\{(\d+)\}\}/g, (_, n) => parametros[n - 1]),
    parametros, ...(img && { imagen: img }),
  }
}

/** Un pago con tarjeta que no calza con su compra, para Rodrigo. Usa la misma plantilla del aviso de pago. */
export function mensajePagoRaro(v, motivo, codigo) {
  const parametros = [codigo, v.pedido_id, `${v.cliente.nombre} · ${v.cliente.celular}`, prendasDe(v), motivo,
    `${ORIGEN_CRM}/dashboard/pedido/${encodeURIComponent(v.pedido_id)}`].map(plano)
  const [c, pedido, cliente, compra, que, link] = parametros
  return { parametros, texto: `⚠️ PAGO ${c}: revisar una compra de la TIENDA

📦 Pedido: ${pedido}
👤 ${cliente}
🛍️ ${compra}
💳 ${que}
🔗 ${link}

¿Qué hacemos? Responde citando este mensaje.` }
}

/** La plantilla aprobada, solo si pide lo mismo que le mandamos. */
export function plantillaLista(tipo, aprobadas) {
  const { nombre, cuerpo, imagen } = PLANTILLAS[tipo]
  const vars = new Set(cuerpo.match(/\{\{\d+\}\}/g)).size
  return (aprobadas || []).find((t) => t.name === nombre && Number(t.bodyVars) === vars && (t.header?.format === 'IMAGE') === Boolean(imagen)) || null
}

/** Lo que se le manda al cliente al elegir cómo paga. En efectivo, nada: paga ahí mismo. */
export const tipoDeForma = (forma) => ({ TRANSFERENCIA: 'CUENTAS', DEUNA: 'DEUNA', TARJETA: 'TARJETA' })[forma] || null

const MAX_NUMEROS = 3
/** ¿Se le puede escribir a otro número más por esta compra? Corregir sí; repartir mensajes, no. */
export function puedeCorregir(v, celular) {
  const numeros = new Set(Object.keys(v.avisos || {}).map((k) => /^(?:cuentas|deuna|tarjeta):(.+)$/.exec(k)?.[1]).filter(Boolean))
  return numeros.has(celular) || numeros.size < MAX_NUMEROS
}

/** Un mensaje por tipo y por número: al corregir el celular sale otra vez, al nuevo. */
export const claveMensaje = (tipo, v) => `${tipo.toLowerCase()}:${v.cliente.celular}`

const MIN = 60e3
const ESPERA_VIP = 5 * MIN
const OTRO_VIP = 10 * MIN
const edad = (iso, ahora) => ahora - Date.parse(iso)

/** ¿Se le puede avisar a Rodrigo ya? → { puede, clave, codigo } | { puede:false, motivo } */
export function avisoVip(v, ahora = Date.now()) {
  if (v.estado !== 'ESPERA_PAGO' || !v.pedido_id || !['TRANSFERENCIA', 'DEUNA'].includes(v.forma)) return { puede: false, motivo: 'Este pago no lo revisa Rodrigo.' }
  const falta = ESPERA_VIP - edad(v.creada_en, ahora)
  if (falta > 0) return { puede: false, motivo: `Espera ${Math.ceil(falta / MIN)} min: todavía lo revisa Mandi.` }
  let n = 1
  while (v.avisos?.[`vip${n + 1}`]) n++
  const ultimo = v.avisos?.[`vip${n}`]
  const codigo = Object.entries(v.avisos || {}).filter(([k]) => /^vip\d+$/.test(k)).map(([, a]) => /^P\d+/.exec(a.detalle || '')?.[0]).find(Boolean) || null
  const agotado = ultimo?.estado === 'fallo' && ultimo.intentos >= 3
  if (ultimo?.estado !== 'ok' && !agotado) return { puede: true, clave: `vip${n}`, codigo }
  if (edad(ultimo.en, ahora) < OTRO_VIP) return { puede: false, motivo: agotado ? 'No salió el aviso: llámalo.' : 'Ya se le avisó a Rodrigo hace poco.' }
  return { puede: true, clave: `vip${n + 1}`, codigo }
}

const pendiente = (a, ahora, clave) => {
  if (!a) return true
  if (a.intentos >= 3) return false
  return a.estado === 'fallo' || (a.estado === 'enviando' && clave !== 'factura' && edad(a.en, ahora) > 2 * MIN)
}

/** Lo que le falta a una venta en el repaso de cada minuto: 'mensaje' | 'vip' | 'avisos' */
export function toca(v, ahora = Date.now()) {
  const avisos = v.avisos || {}
  if (v.estado === 'PAGADA') {
    const claves = ['telegram', 'purchase', ...(v.factura ? ['factura'] : [])]
    return edad(v.confirmada_en, ahora) > MIN && claves.some((k) => pendiente(avisos[k], ahora, k)) ? ['avisos'] : []
  }
  if (v.estado !== 'ESPERA_PAGO' || edad(v.creada_en, ahora) > 60 * MIN) return []
  const r = []
  const tipo = tipoDeForma(v.forma)
  // Sin link no hay nada que mandar: si no se pudo crear en 3 intentos, lo ve una persona.
  const sinLink = tipo === 'TARJETA' && !v.link_id && !pendiente(avisos.link, ahora)
  if (tipo && !sinLink && v.pedido_id && pendiente(avisos[claveMensaje(tipo, v)], ahora)) r.push('mensaje')
  const a = avisoVip(v, ahora)
  if (a.puede && a.clave === 'vip1') r.push('vip')
  return r
}
