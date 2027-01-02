// lib/ventaTienda/crear.js — de la compra confirmada en la tablet al pedido RETENIDO.
// No pasa por POST /api/pedidos: esa ruta toma los precios del cuerpo y avisa la
// venta (Telegram, Meta) antes de que haya plata.
import { insertarVenta, actualizarEnEspera, ponerPedido, usuarioAutoservicio } from '../db/ventasTienda'
import { atarVentaAPedido } from '../db/unidades'
import { createPedido, generatePedidoId, siguienteNumeroPedido, pedidoPorClaveEnvio } from '../db/pedidos'
import { createItem, generateItemId, listItemsByPedido } from '../db/detalle'
import { findClienteByCedula, upsertClienteByCedula, updateCliente } from '../db/clientes'
import { logCambio } from '../pedidos'
import { decidirClienteWeb } from '../clienteTiendaWeb'
import { crearPedidoConReintento, esClaveRepetida } from '../reintento-pedido'
import { RETIRO_EN_TIENDA } from '../direccionPedido'
import { DIAS_ENTREGA } from '../plazoEntrega'
import { NOMBRE_AUTOSERVICIO } from '../rutasAutoservicio'
import { aPagarC } from './precios'
import { TIENDA_VENTA, entregaDeVenta, itemsDeVenta } from './estados'

/**
 * @param {object} v  { id, compra, cliente, entrega, forma, modo, factura, retomadaDe }
 *   `compra` es lo que devolvió calcularCompra en el SERVIDOR.
 * @returns {{ venta, repetida } | { faltan }}
 */
export async function crearVenta({ id, compra, cliente, entrega, forma, modo, factura, retomadaDe }) {
  const r = await insertarVenta({
    id, forma, modo_pago: modo, compra, cliente, entrega, factura: factura === true,
    total_c: compra.totalC, esperado_c: aPagarC(compra, modo), retomada_de: retomadaDe || null,
  }, NOMBRE_AUTOSERVICIO)
  if (!r.ok) return { faltan: r.faltan }
  const { venta } = r
  // En efectivo el pedido nace al cobrar. En las demás, ya: el cliente necesita el
  // número. Si antes se cortó a medias, repetir la compra lo termina.
  if (forma !== 'EFECTIVO' && !venta.pedido_id && venta.estado === 'ESPERA_PAGO') {
    venta.pedido_id = await crearPedidoDeVenta(venta)
  }
  return { venta, repetida: r.repetida }
}

async function clienteDeVenta({ cliente, entrega }) {
  const retiro = entrega.tipo === 'RETIRO'
  const datos = {
    nombre: cliente.nombre, celular: cliente.celular, email: cliente.email || '',
    // Retira en el local: esa dirección es del pedido, no del cliente.
    ciudad: retiro ? '' : entrega.ciudad, direccion: retiro ? '' : entrega.direccion,
  }
  // La tablet está en manos del público: una ficha que ya existe se llena, no se pisa.
  const existente = await findClienteByCedula(String(cliente.cedula))
  const d = decidirClienteWeb(existente, datos)
  if (d.accion === 'crear') return { clienteId: await upsertClienteByCedula(String(cliente.cedula), datos), nota: '', nueva: true }
  if (d.accion === 'completar') await updateCliente(existente.CLIENTE_ID, d.campos)
  return { clienteId: existente.CLIENTE_ID, nota: d.nota.replace('compra web', 'compra en la tablet de la tienda') }
}

/** Crea el pedido retenido de la venta. Repetirla termina lo que faltó; nunca crea dos. */
export async function crearPedidoDeVenta(venta) {
  const { compra, entrega } = venta
  const clave = `tienda-${venta.id}`
  let pedidoId = (await pedidoPorClaveEnvio(clave))?.pedido_id

  if (!pedidoId) {
    const vendedor = await usuarioAutoservicio()
    const { clienteId, nota, nueva } = await clienteDeVenta(venta)
    // Si luego corrige su celular, solo se toca una ficha que nació aquí.
    if (nueva) await actualizarEnEspera(venta.id, { cliente: { ...venta.cliente, fichaCreada: clienteId } })
    const retiro = entrega.tipo === 'RETIRO'
    const primero = await generatePedidoId(TIENDA_VENTA, vendedor.codigo)
    try {
      const creado = await crearPedidoConReintento(primero.pedidoId, primero.uniqueId, (pid, uid) => createPedido({
        pedidoId: pid, uniqueId: uid, tiendaId: TIENDA_VENTA,
        vendedorId: vendedor.nombre, clienteId,
        // Provisional: la definitiva se fija al confirmar el pago.
        fechaEntregaPrometida: entregaDeVenta(compra),
        diasCalculado: DIAS_ENTREGA, diasPrometido: DIAS_ENTREGA,
        estadoPedido: 'PENDIENTE_FABRICA', estadoPago: 'PENDIENTE',
        montoTotal: compra.prendasC / 100, montoAbonado: 0, montoPendiente: compra.totalC / 100,
        valorEnvio: compra.envioC / 100, tiendaSinPagar: true,
        facturaSolicitada: venta.factura,
        notasVendedor: ['Compra en la tablet de la TIENDA', nota, ...compra.lineas.flatMap((l) => l.notas || [])].filter(Boolean).join('\n'),
        direccionPedido: retiro ? RETIRO_EN_TIENDA.direccion : entrega.direccion,
        ciudadPedido: retiro ? RETIRO_EN_TIENDA.ciudad : entrega.ciudad,
        claveEnvio: clave,
      }), siguienteNumeroPedido)
      pedidoId = creado.pedidoId
      await logCambio(pedidoId, 'CREACION', '', 'PENDIENTE_FABRICA', vendedor.usuario_id)
    } catch (e) {
      // Dos toques en el mismo instante: el otro ganó y es el mismo pedido.
      if (!esClaveRepetida(e)) throw e
      pedidoId = (await pedidoPorClaveEnvio(clave)).pedido_id
    }
  }

  const ya = new Set((await listItemsByPedido(pedidoId, { incluirEliminados: true })).map((i) => i.ITEM_ID))
  const items = itemsDeVenta(compra)
  for (let i = 0; i < items.length; i++) {
    const itemId = generateItemId(pedidoId, i + 1)
    if (ya.has(itemId)) continue
    try {
      await createItem(pedidoId, { ...items[i], itemId })
    } catch (e) {
      if (String(e?.code) !== '23505') throw e   // la puso el otro toque
    }
  }
  // Cada número de sticker, con la prenda del pedido en que sale.
  await atarVentaAPedido(venta.id, pedidoId, (linea) => generateItemId(pedidoId, linea))
  // Al final: una venta con pedido es una venta con TODAS sus prendas, y se puede cobrar.
  await ponerPedido(venta.id, pedidoId)
  return pedidoId
}
