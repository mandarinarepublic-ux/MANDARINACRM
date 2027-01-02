// lib/ventaTienda/corregir.js — lo que el cliente puede cambiar mientras espera el pago.
import { actualizarEnEspera, ponerCelular, turnoSiguiente } from '../db/ventasTienda'
import { findClienteByCedula, updateCliente } from '../db/clientes'
import { mismoCelular } from '../clienteTiendaWeb'
import { logCambio } from '../pedidos'
import { NOMBRE_AUTOSERVICIO } from '../rutasAutoservicio'
import { crearPedidoDeVenta } from './crear'

/** → la venta con el celular nuevo, o null si ya no se puede. La tablet, solo mientras espera el pago. */
export async function corregirCelular(venta, celular, { quien = NOMBRE_AUTOSERVICIO, estados = ['ESPERA_PAGO'] } = {}) {
  const antes = venta.cliente.celular
  if (celular === antes) return venta
  const nueva = await ponerCelular(venta, celular, estados)
  if (!nueva?.pedido_id) return nueva
  // La ficha se corrige solo si la creó ESTA compra: una que ya existía no se pisa (lib/clienteTiendaWeb.js).
  const ficha = await findClienteByCedula(String(venta.cliente.cedula))
  if (ficha && ficha.CLIENTE_ID === nueva.cliente.fichaCreada && mismoCelular(ficha.CELULAR, antes)) {
    await updateCliente(ficha.CLIENTE_ID, { celular })
  }
  await logCambio(nueva.pedido_id, 'CELULAR', antes, celular, quien)
  return nueva
}

/** → la venta con la forma nueva (y su pedido o turno, si le hace falta), o null. */
export async function cambiarForma(venta, forma) {
  if (forma !== venta.forma) {
    const turno = forma === 'EFECTIVO' && !venta.turno ? await turnoSiguiente() : venta.turno
    venta = await actualizarEnEspera(venta.id, { forma, turno })
    if (!venta) return null
  } else if (venta.estado !== 'ESPERA_PAGO') return null
  // Sin efectivo, el cliente necesita ya el número de pedido. Repetirlo termina lo que faltó.
  if (forma !== 'EFECTIVO' && !venta.pedido_id) venta.pedido_id = await crearPedidoDeVenta(venta)
  return venta
}
