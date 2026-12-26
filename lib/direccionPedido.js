// Limpieza de la dirección del pedido. La ciudad es un campo aparte
// (`ciudad_pedido`); los borradores viejos traían una línea `CIUDAD: X` dentro
// del texto de la dirección y aquí se quita.
export function direccionSinCiudad(texto) {
  const t = String(texto ?? '').replace(/\r\n?/g, '\n')
  return t
    .split('\n')
    .filter(l => !/^\s*CIUDAD\s*:/i.test(l))
    .join('\n')
    .trim()
}

export function lineasDeTexto(texto) {
  return String(texto ?? '').replace(/\r\n?/g, '\n').split('\n')
}

/** Lo que pone el botón RETIRO EN TIENDA de Nueva Venta. */
export const RETIRO_EN_TIENDA = { ciudad: 'QUITO', direccion: 'Local Mandarina Republic' }

/**
 * ¿El pedido se retira en la tienda? Basta con que una línea sea la del local: el
 * vendedor puede agregar debajo el día y la hora.
 */
export function esRetiroEnTienda(texto) {
  return lineasDeTexto(texto).some(l => l.trim().toLowerCase() === RETIRO_EN_TIENDA.direccion.toLowerCase())
}
