// lib/ventaTienda/carrito.js — la compra que quedó a medias en la tienda. Reglas puras.
import { createHash } from 'node:crypto'
import { fechaISOEcuador } from '../parseFecha.js'
import { prendasDe, primerNombre } from './mensajes.js'
import { oculto } from './entrada.js'

export const DIAS_CARRITO = 7
const HORA = 3600e3
const ABRE = 9, CIERRA = 20   // no se escribe de noche; a las 20:00 cierra la tienda
const ms = (f) => new Date(f).getTime()
const horaEc = (t) => new Date(t - 5 * HORA).getUTCHours()
const dia = (t) => fechaISOEcuador(new Date(t).toISOString())
const deDia = (t) => horaEc(t) >= ABRE && horaEc(t) < CIERRA
const dinero = (c) => `$${(c / 100).toFixed(2)}`

/** Una hora después; si cae de noche, a las 9:00 siguientes. */
export function horaDeAviso(carritoDesde) {
  const t = ms(carritoDesde) + HORA
  if (deDia(t)) return new Date(t)
  const manana = horaEc(t) >= CIERRA ? 24 * HORA : 0
  return new Date(Date.parse(`${dia(t + manana)}T0${ABRE}:00:00-05:00`))
}

/** ¿Ya es hora de ocuparse de este carrito? Uno viejo no: encender el ajuste no escribe a los de ayer. */
export function yaEsHora(v, ahora = Date.now()) {
  const falta = ms(ahora) - horaDeAviso(v.carrito_desde).getTime()
  return v.estado === 'CARRITO' && !v.carrito_avisado_en && falta >= 0 && falta < 12 * HORA && deDia(ms(ahora))
}

export const tocaAvisar = (v, { ahora, comproDespues, conversando, noEscribir, avisadoHace7Dias }) =>
  yaEsHora(v, ahora) && !comproDespues && !conversando && !noEscribir && !avisadoHace7Dias

/** Cierre del día: las que siguen sin pago. Con menos de una hora, el cliente puede estar ahí parado. */
export function tocaCerrar(v, ahora = Date.now()) {
  const t = ms(ahora), creada = ms(v.creada_en)
  return v.estado === 'ESPERA_PAGO' && t - creada >= HORA && (horaEc(t) >= CIERRA || dia(creada) < dia(t))
}

/**
 * El id de la compra que nace al retomar este carrito. Sale del carrito: confirmarlo dos
 * veces (celular y tienda a la vez) da la MISMA compra, no dos.
 */
export const idRetomada = (id) =>
  BigInt('0x' + createHash('sha256').update(`retomar|${id}`).digest('hex')).toString(36).slice(-20).padStart(20, '0')

/** Lo que el cliente vio antes de tocar «pagar». Si al confirmar ya no es igual, se le muestra otra vez. */
export const huellaDe = (compra) => createHash('sha256')
  .update(JSON.stringify([compra.totalC, compra.minimoC, compra.lineas.map((l) => [l.clave, l.cantidad, l.unitarioC])])).digest('hex').slice(0, 16)

/** Las líneas con lo que todavía hay. */
export function recortar(lineas, faltan) {
  const hay = new Map(faltan.map((f) => [f.clave ?? f.id, f.hay]))
  return lineas.map((l) => (hay.has(l.clave) ? { ...l, cantidad: Math.min(l.cantidad, hay.get(l.clave)) } : l)).filter((l) => l.cantidad > 0)
}

/** Lo que cambió desde que armó la compra, en palabras. `compra` null = ya no queda nada. */
export function cambiosDe(antes, compra) {
  const ahora = new Map((compra?.lineas || []).map((l) => [l.clave, l]))
  const juntas = new Map()
  for (const l of antes) juntas.set(l.clave, { ...l, cantidad: l.cantidad + (juntas.get(l.clave)?.cantidad || 0) })
  return [...juntas.values()].flatMap((l) => {
    const n = ahora.get(l.clave)
    const nombre = `${l.nombre}${l.talla ? `, talla ${l.talla}` : ''}`
    if (!n) return [`${nombre}: ya no hay.`]
    return [
      n.cantidad < l.cantidad && `${nombre}: ahora solo ${n.cantidad === 1 ? 'queda 1' : `quedan ${n.cantidad}`}.`,
      n.unitarioC !== l.unitarioC && `${nombre}: el precio cambió de ${dinero(l.unitarioC)} a ${dinero(n.unitarioC)}.`,
    ].filter(Boolean)
  })
}

export const vencido = (v, ahora = Date.now()) => !(ms(v.carrito_vence_en) > ahora)

const DESDE_CELULAR = { TRANSFERENCIA: 'transferencia', DEUNA: 'deuna', TARJETA: 'tarjeta' }   // el efectivo es en la tienda
export const formasCelular = (ajustes) => Object.keys(DESDE_CELULAR).filter((f) => ajustes[DESDE_CELULAR[f]] === true)

const prendas = (compra) => compra.lineas.map(({ origen, nombre, talla, color, cantidad, subtotalC, foto }) => ({ origen, nombre, talla, color, cantidad, subtotalC, foto }))
export const vistaPublica = ({ compra, cambios, huella }) => ({
  lineas: compra ? prendas(compra) : [], cambios, huella,
  ...(compra && { totalC: compra.totalC, minimoC: compra.minimoC, hacerC: compra.hacerC, envioC: compra.envioC }),
})

/** Lo que ve quien abre el link. Nunca nombre completo, cédula, celular, correo ni dirección. null = no existe. */
export function estadoPublico(v, { ajustes, vista, link, ahora = Date.now() }) {
  if (!v || !(v.carrito_desde || v.retomada_de)) return null
  if (v.estado === 'PAGADA') return { estado: 'PAGADA', pedidoId: v.pedido_id }
  if (v.estado === 'ESPERA_PAGO') return { estado: 'ESPERA', forma: v.forma, esperadoC: v.esperado_c, pedidoId: v.pedido_id, link: link || null }
  if (v.estado !== 'CARRITO' || vencido(v, ahora)) return { estado: 'VENCIDA' }
  if (!ajustes.carrito) return { estado: 'APAGADA' }
  return { estado: 'CARRITO', formas: formasCelular(ajustes), ...(vista && vistaPublica(vista)) }
}

/** La compra a medias que la tablet abre con un código. Los datos de la persona se quedan en el servidor. */
export const paraTablet = (v, vista) => ({
  id: v.id, nuevaId: idRetomada(v.id), nombre: primerNombre(v.cliente.nombre), celular: oculto(v.cliente.celular), ...vista,
})

/** La nota INTERNA en el chat, para el equipo y el Loop. */
export const notaCarrito = (v, link, escrito) => `🛒 COMPRA SIN TERMINAR EN LA TIENDA
${prendasDe(v)}
Total: ${dinero(v.total_c)}
${escrito ? 'Ya le escribimos una vez con su link.' : 'NO le escribimos: ya estaba conversando o no salió el mensaje.'}

Si la quiere, mándale este link (es solo de esta persona): ${link}
No crees el pedido a mano: nace solo cuando confirma ahí.`
