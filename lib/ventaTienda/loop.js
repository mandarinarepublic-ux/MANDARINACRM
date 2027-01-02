// lib/ventaTienda/loop.js — el Loop del inbox confirma la compra de la tienda. Puro.
// Ya validó el comprobante (ronda-inbox); aquí se decide si esa plata es de ESTA compra.
import { celularEC } from '../checkoutTienda.js'
import { primerNombre } from './mensajes.js'

const FORMAS = ['TRANSFERENCIA', 'DEUNA']   // las que llegan con comprobante
const NOMBRE = { EFECTIVO: 'en efectivo', TARJETA: 'con tarjeta' }
const dinero = (c) => `$${(c / 100).toFixed(2)}`

/** → { datos: { ventaId, montoC, comprobante, foto, notas } } | { error } */
export function leerConfirmacion(b) {
  const ventaId = String(b?.ventaId ?? '')
  if (!/^[a-z0-9]{20}$/.test(ventaId)) return { error: 'Falta ventaId.' }
  const monto = String(b.monto ?? '')
  const montoC = /^\d{1,5}(\.\d{1,2})?$/.test(monto) ? Math.round(Number(monto) * 100) : 0
  if (!montoC) return { error: 'Falta el monto, con punto (17.50).' }
  const escrito = String(b.comprobante ?? '').trim()
  // «0030109987», «301-09987» y «30109987» son el mismo.
  const comprobante = escrito.toUpperCase().replace(/-/g, '').replace(/^0+/, '')
  // Con pocos dígitos coincidiría con cualquier otro pago.
  if (!/^[A-Za-z0-9-]{6,60}$/.test(escrito) || comprobante.length < 6) return { error: 'Falta el número del comprobante.' }
  const foto = String(b.foto ?? '').trim()
  if (foto && !/^https:\/\/[^\s"'<>]{5,500}$/.test(foto)) return { error: 'La foto tiene que ser un enlace https.' }
  return { datos: { ventaId, montoC, comprobante, foto, notas: String(b.notas ?? '').replace(/\s+/g, ' ').trim().slice(0, 300) } }
}

/** El número, aunque en una nota vieja lo escribieran con guiones. Solo letras y dígitos: no hay nada que escapar. */
export const patronComprobante = (comprobante) => [...comprobante].join('-?')

/** `leer`, `yaUsado`, `otroPago`, `reservar` y `confirmar` tocan la base. → { status, cuerpo } */
export async function confirmarDesdeLoop({ datos, quien, leer, yaUsado, otroPago, reservar, confirmar }) {
  const no = (error, status = 409) => ({ status, cuerpo: { ok: false, error } })
  const v = await leer(datos.ventaId)
  if (!v) return no('No existe esa compra.', 404)
  if (v.estado === 'PAGADA') return { status: 200, cuerpo: { ok: true, repetida: true, pedidoId: v.pedido_id } }
  if (v.estado !== 'ESPERA_PAGO') return no('Esa compra se cerró con «No compró». No crees otro pedido: pásale el pago a Rodrigo.')
  if (!FORMAS.includes(v.forma)) return no(`Esa compra se está pagando ${NOMBRE[v.forma]}. Pásale el comprobante a Rodrigo.`)
  if (datos.montoC !== v.esperado_c) return no(`El valor no es el de esta compra: se esperaban ${dinero(v.esperado_c)} y llegaron ${dinero(datos.montoC)}. Pásale el pago a Rodrigo.`)
  if (await yaUsado(datos)) return no('Ese comprobante ya se usó en otro pago. Pásaselo a Rodrigo.')
  const otro = await otroPago(v)
  if (otro) return no(otro)
  // Último candado, en la base: dos compras a la vez no pueden usar el mismo comprobante.
  if (!await reservar(datos)) return no('Ese comprobante ya se usó en otro pago. Pásaselo a Rodrigo.')
  const r = await confirmar({
    ventaId: v.id, forma: v.forma, montoC: datos.montoC, quien, comprobante: datos.foto,
    notas: [`Comprobante ${datos.comprobante}`, datos.notas].filter(Boolean).join(' · '),
  })
  return r.ok ? { status: 200, cuerpo: r } : no('La compra cambió en este momento. Vuelve a buscarla antes de seguir.')
}

/** ?celular= · ?pedido= · nada (todas las que esperan) → { celular } | { pedidoId } | {} | { error } */
export function leerBusqueda(q) {
  if (q.has('pedido')) {
    const pedidoId = q.get('pedido').trim().toUpperCase()
    return /^[A-Z]{2,5}-[A-Z]{2,5}-\d{1,7}$/.test(pedidoId) ? { pedidoId } : { error: 'Número de pedido inválido.' }
  }
  if (!q.has('celular')) return {}
  const celular = celularEC(q.get('celular'))
  return celular ? { celular } : { error: 'Celular inválido.' }
}

export const filaPendiente = (v, ahora = Date.now()) => ({
  id: v.id, pedidoId: v.pedido_id, esperado: v.esperado_c / 100, forma: v.forma,
  minutos: Math.floor((ahora - Date.parse(v.creada_en)) / 60e3), estado: v.estado, nombre: primerNombre(v.cliente.nombre),
})
