// lib/ventaTienda/mostrador.js — lo que hace Jackeline con una compra de la tablet.
// Cada función: { ok:true, … } | { ok:false, motivo } (motivo en palabras, para la pantalla).
import { waitUntil } from '@vercel/functions'
import { leerAjustes, actualizarEnEspera, marcarEntregada } from '../db/ventasTienda'
import { liberarVenta, cambiarUnidad, stickersDeVentas } from '../db/unidades'
import { listPagosByPedido } from '../db/pagos'
import { getPedidoById, setEstado } from '../db/pedidos'
import { logCambio } from '../pedidos'
import { leerNumero } from '../sticker'
import { ultimaFoto } from '../inbox-supabase'
import { confirmarVenta } from './confirmar'
import { celularEC } from '../checkoutTienda'
import { revisarTarjeta, enviarFormaDePago } from './cobro'
import { cambiarForma, corregirCelular } from './corregir'
import { avisarVip, cerrarPreguntaVip } from './enviar'
import { DIAS_CARRITO } from './carrito'
import { TIENDA_VENTA } from './estados'

const no = (motivo) => ({ ok: false, motivo })
const YA_NO = 'Esta compra ya cambió. Mira cómo quedó en la lista.'

/** Plata que ya entró por otro lado: no se cobra dos veces ni se anula sin que lo vea Rodrigo. */
export async function otroPago(venta) {
  // Una última pregunta a Payphone: si pagó por el valor justo, la compra queda confirmada aquí mismo.
  if (await revisarTarjeta(venta, { ya: true }) === 'PAGADO') return 'Ya pagó con el link de tarjeta. No le cobres: mira cómo quedó en la lista.'
  const pagos = venta.pedido_id ? await listPagosByPedido(venta.pedido_id) : []
  return pagos.some((p) => p.ESTADO_PAGO !== 'RECHAZADO') ? 'Este pedido ya tiene un pago registrado. Avísale a Rodrigo.' : null
}

async function cobrar(venta, { quien, body }) {
  // Lo que la persona leyó en el botón tiene que ser lo que se registra.
  if (body.forma !== venta.forma || body.montoC !== venta.esperado_c) return no(YA_NO)
  const otro = await otroPago(venta)
  if (otro) return no(otro)
  const r = await confirmarVenta({
    ventaId: venta.id, forma: venta.forma, montoC: venta.esperado_c, quien,
    comprobante: venta.forma === 'EFECTIVO' ? '' : await ultimaFoto(TIENDA_VENTA, venta.cliente.celular, venta.creada_en),
    notas: `Compra en la tienda · lo confirmó ${quien}`,
  })
  return r.ok ? { ok: true, pedidoId: r.pedidoId } : no(YA_NO)
}

async function noCompro(venta, { quien }) {
  if (venta.estado === 'ESPERA_PAGO') {
    const otro = await otroPago(venta)
    if (otro) return no(otro)
    const { carrito } = await leerAjustes()
    // Primero el estado: si el pago entra en este instante, gana uno solo de los dos.
    const nueva = await actualizarEnEspera(venta.id, carrito
      ? { estado: 'CARRITO', carrito_desde: new Date().toISOString(), carrito_vence_en: new Date(Date.now() + DIAS_CARRITO * 86400e3).toISOString() }
      : { estado: 'CERRADA' })
    if (!nueva) return no(YA_NO)
    venta = nueva
    waitUntil(cerrarPreguntaVip(venta, `No compró: lo marcó ${quien}`).catch((e) => console.error('cerrarPreguntaVip:', e)))
  }
  // Si algo de aquí falla, la prenda sigue apartada y la lista deja repetirlo.
  const pedido = venta.pedido_id ? await getPedidoById(venta.pedido_id) : null
  if (pedido?.TIENDA_SIN_PAGAR === 'TRUE' && pedido.ESTADO_PEDIDO !== 'CANCELADO') {
    await setEstado(venta.pedido_id, 'CANCELADO')
    await logCambio(venta.pedido_id, 'ESTADO_PEDIDO', pedido.ESTADO_PEDIDO, 'CANCELADO', quien)
  }
  await liberarVenta(venta.id, quien, 'no compró')
  return { ok: true }
}

async function aEfectivo(venta, { quien }) {
  const otro = await otroPago(venta)
  if (otro) return no(otro)
  const antes = venta.forma
  const nueva = await cambiarForma(venta, 'EFECTIVO')
  if (!nueva) return no(YA_NO)
  if (nueva.pedido_id) await logCambio(nueva.pedido_id, 'FORMA_PAGO', antes, 'EFECTIVO', quien)
  return { ok: true }
}

async function cambiarNumero(venta, { quien, body }) {
  const de = leerNumero(body.de), a = leerNumero(body.a)
  if (!de || !a) return no('Escribe el número del sticker de la prenda que entregaste.')
  const suyos = Object.values((await stickersDeVentas([venta.id]))[venta.id] || {}).flat()
  if (!suyos.includes(de)) return no(YA_NO)
  if (suyos.includes(a)) return no('Ese sticker ya es de esta misma compra.')
  await cambiarUnidad(de, a, quien)
  return { ok: true }
}

/** El cliente lo escribió mal. Pagada, la hoja sale sola otra vez, al número nuevo (es una por número). */
async function cambiarCelular(venta, { quien, body }) {
  const celular = celularEC(body.celular)
  if (!celular) return no('Celular no válido (ej. 0987654321)')
  const nueva = await corregirCelular(venta, celular, { quien, estados: ['ESPERA_PAGO', 'PAGADA'] })
  if (!nueva) return no(YA_NO)
  waitUntil(enviarFormaDePago(nueva))
  return { ok: true }
}

export const HACER = {
  cobrar, 'no-compro': noCompro, 'a-efectivo': aEfectivo, numero: cambiarNumero, celular: cambiarCelular,
  entregado: async (venta, { quien }) => (await marcarEntregada(venta.id, quien) ? { ok: true } : no(YA_NO)),
  avisar: (venta, { quien }) => avisarVip(venta, { quien }),
}
