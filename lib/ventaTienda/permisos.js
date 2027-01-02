// lib/ventaTienda/permisos.js — quién puede qué con las compras de la tablet. Puro.
// `usuario`: { ROL, responsable } (responsable = tiene a su cargo la caja de la tienda).
const ESPERA = 'ESPERA_PAGO'

const REGLAS = {
  // Jackeline recibe billetes; una transferencia, De Una o tarjeta no la da por buena ella.
  cobrar: (v, admin) => v.estado === ESPERA && (admin || v.forma === 'EFECTIVO'),
  // En una ya cerrada se puede repetir: termina de soltar la prenda si se cortó a la mitad.
  'no-compro': (v) => [ESPERA, 'CARRITO', 'CERRADA'].includes(v.estado),
  entregado: (v) => v.estado === 'PAGADA' && !v.entregada_en,
  numero: (v) => v.estado === 'PAGADA',
  hoja: (v) => v.estado === 'PAGADA',
  celular: (v) => [ESPERA, 'PAGADA'].includes(v.estado),
  avisar: (v) => v.estado === ESPERA && ['TRANSFERENCIA', 'DEUNA'].includes(v.forma),
  'a-efectivo': (v) => v.estado === ESPERA && v.forma !== 'EFECTIVO',
}
export const ACCIONES = Object.keys(REGLAS)

export const puedeVerCompras = (u) => u?.ROL === 'ADMIN' || (u?.ROL !== 'AUTOSERVICIO' && u?.responsable === true)

export const puedeAccion = (u, accion, venta) =>
  puedeVerCompras(u) && Object.hasOwn(REGLAS, accion) && Boolean(venta) && REGLAS[accion](venta, u.ROL === 'ADMIN')
