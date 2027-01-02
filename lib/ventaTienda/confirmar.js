// lib/ventaTienda/confirmar.js — el ÚNICO camino para dar por pagada una venta de la
// tablet: Jackeline (efectivo), el Loop y Rodrigo (transferencia, De Una), Payphone.
import { waitUntil } from '@vercel/functions'
import { leerVenta, confirmarEnBase, reclamarAviso, cerrarAviso, usuarioAutoservicio } from '../db/ventasTienda'
import { listarCajas } from '../db/caja'
import { getPedidoById } from '../db/pedidos'
import { logCambio } from '../pedidos'
import { decidirEmision } from '../facturas-visibilidad'
import { emitirFacturaDatil, datilDirectoActivo } from '../datil'
import { notificarVenta } from '../telegram'
import { enviarPurchase, capiConfigurado } from '../metaCapi'
import { registrarEvento } from '../eventos'
import { crearPedidoDeVenta } from './crear'
import { cerrarPreguntaVip } from './enviar'
import { TIENDA_VENTA, entregaDeVenta, tipoDePago } from './estados'

/**
 * @param {object} p  { ventaId, forma, montoC, quien, comprobante, notas }
 *   `forma` es con qué pagó DE VERDAD (puede no ser la que eligió en la tablet).
 * @returns {{ ok:true, repetida, pedidoId } | { ok:false, motivo }}
 */
export async function confirmarVenta({ ventaId, forma, montoC, quien, comprobante = '', notas = '' }) {
  const venta = await leerVenta(ventaId)
  if (!venta) return { ok: false, motivo: 'NO_EXISTE' }
  const tipo = tipoDePago(forma)
  // Antes de crear nada: un monto corto no debe dejar un pedido a medias.
  if (venta.estado === 'ESPERA_PAGO') {
    if (!Number.isInteger(montoC) || montoC < venta.esperado_c) return { ok: false, motivo: 'MONTO' }
    if (!venta.pedido_id) await crearPedidoDeVenta(venta)
  }

  const r = await confirmarEnBase({
    ventaId, tipo, monto: montoC / 100, quien, comprobante,
    vendedorPago: await quienCobra(forma),
    notas: [forma === 'DEUNA' && 'De Una', notas].filter(Boolean).join(' · '),
    entrega: entregaDeVenta(venta.compra),
  })
  if (!r.ok) return { ok: false, motivo: r.motivo }
  if (!r.repetida) {
    await logCambio(r.pedido_id, 'PAGO', 'COMPRA EN TIENDA SIN PAGAR', `${forma} $${(montoC / 100).toFixed(2)}`, quien)
    await logCambio(r.pedido_id, 'ESTADO_PEDIDO', 'PENDIENTE_FABRICA', r.estado, quien)
    // Sin demorar a quien cobra. Lo que falle queda anotado para reintentar.
    waitUntil(avisosDeVenta(ventaId))
    waitUntil(leerVenta(ventaId).then(cerrarPreguntaVip).catch((e) => console.error('cerrarPreguntaVip:', e)))
  }
  return { ok: true, repetida: r.repetida, pedidoId: r.pedido_id }
}

/** El efectivo es de la caja de la tienda, aunque la venta sea de Autoservicio. */
async function quienCobra(forma) {
  if (forma === 'EFECTIVO') {
    const caja = (await listarCajas()).find((c) => c.activa)
    if (caja) return caja.responsable_usuario_id
    await registrarEvento({ fuente: 'otro', nivel: 'aviso', mensaje: 'Compra en tienda cobrada en efectivo sin una caja activa: no entra en ningún cierre' })
  }
  return (await usuarioAutoservicio()).usuario_id
}

/** Factura, Telegram y Meta de una venta PAGADA. Cada uno sale una vez; repetirla manda solo lo que faltó. */
export async function avisosDeVenta(ventaId) {
  const venta = await leerVenta(ventaId)
  if (venta?.estado !== 'PAGADA') return
  const { compra, pedido_id: pedidoId } = venta
  const cliente = { ...venta.cliente, ciudad: venta.entrega.ciudad || '' }
  const montoTotal = compra.prendasC / 100
  const vendedor = (await usuarioAutoservicio()).nombre

  const avisos = {
    telegram: async () => {
      const ok = await notificarVenta({
        pedidoId, tiendaId: TIENDA_VENTA, vendedor, cliente: cliente.nombre, monto: compra.totalC / 100, prendas: compra.unidades,
      })
      return { ok, error: 'Telegram no respondió' }
    },
    // crm.vendedores_tienda lo marca como venta de mostrador (lib/canalVenta.js).
    purchase: async () => (capiConfigurado()
      ? enviarPurchase({ pedidoId, tiendaId: TIENDA_VENTA, cliente, montoTotal, vendedorId: vendedor,
          eventTime: Math.floor(new Date(venta.confirmada_en).getTime() / 1000) })
      : { ok: false, error: 'CAPI no configurado' }),
    factura: venta.factura && (async () => {
      if (!datilDirectoActivo()) return { ok: false, error: 'Dátil no está configurado' }
      // Alguien pudo emitirla a mano desde la ficha: una factura doble no se deshace.
      const d = decidirEmision(await getPedidoById(pedidoId))
      if (d.accion !== 'EMITIR') return { ok: d.accion === 'YA_FACTURADA', error: d.accion }
      return emitirFacturaDatil({ pedidoId, cliente, montoTotal })
    }),
  }
  for (const [clave, mandar] of Object.entries(avisos)) {
    if (!mandar) continue
    try {
      if (!await reclamarAviso(ventaId, clave)) continue
      const r = await mandar().catch((e) => ({ ok: false, error: e.message }))
      await cerrarAviso(ventaId, clave, r.ok === true, r.ok ? null : r.error)
      if (!r.ok) throw new Error(r.error)
    } catch (e) {
      await registrarEvento({ fuente: 'otro', nivel: 'error', pedidoId, mensaje: `Compra en tienda ${pedidoId}: no salió ${clave}: ${e.message}` })
    }
  }
}
