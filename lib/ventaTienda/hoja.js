// lib/ventaTienda/hoja.js — la hoja del cliente, como imagen, por WhatsApp. La dibuja una
// pantalla (la tablet o el celular de Jackeline) y sale una sola vez, la mande quien la mande.
import { getPedidoById } from '../db/pedidos'
import { marcarHojaEnviada } from '../db/ventasTienda'
import { uploadToCloudinary } from '../cloudinary'
import { enviarVenta } from './enviar'
import { estadoHoja, leerJpg } from './lista'

const elegir = (o, campos) => Object.fromEntries(campos.map((c) => [c, o?.[c] ?? '']))
const PEDIDO = ['PEDIDO_ID', 'TIENDA_ID', 'ESTADO_PEDIDO', 'ESTADO_PAGO', 'MONTO_TOTAL', 'MONTO_ABONADO', 'VALOR_ENVIO',
  'DIRECCION_PEDIDO', 'CIUDAD_PEDIDO', 'LATITUD', 'LONGITUD', 'FECHA_IMPRESION_PRODUCCION']
const ITEM = ['PRODUCTO_NOMBRE', 'DETALLE_PERSONALIZADO', 'TALLA', 'COLOR', 'CANTIDAD',
  'FOTO_PECHO_URL', 'FOTO_ESPALDA_URL', 'FOTO_MANGA_D_URL', 'FOTO_MANGA_I_URL']

/** Lo que pinta components/pedido/HojaCliente.js, y nada más. null si la hoja ya no está pendiente. */
export async function datosHoja(venta) {
  if (estadoHoja(venta) !== 'pendiente') return null
  const p = await getPedidoById(venta.pedido_id)
  return p && { pedido: elegir(p, PEDIDO), items: p.items.map((i) => elegir(i, ITEM)), cliente: elegir(p.cliente, ['NOMBRE', 'CIUDAD']) }
}

/** → { ok } | { ok:false, status, motivo } */
export async function recibirHoja(venta, dato) {
  if (estadoHoja(venta) !== 'pendiente') return { ok: true }   // la otra pantalla ya se encargó
  const jpg = leerJpg(dato)
  if (!jpg) return { ok: false, status: 400, motivo: 'La imagen de la hoja no llegó bien.' }
  const { url } = await uploadToCloudinary(jpg, `hoja_${venta.pedido_id}_${Date.now()}`, 'mandarina-pro/hojas-tienda')
  const r = await enviarVenta('HOJA', venta, { imagen: url })
  if (r.ok) await marcarHojaEnviada(venta.id)
  return r.ok ? { ok: true } : { ok: false, status: 502, motivo: `La hoja no salió: ${r.motivo}` }
}
