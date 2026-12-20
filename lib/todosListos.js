// ¿Terminó el taller con este pedido? Base del paso automático EN_FABRICA → DESPACHO.

/**
 * ¿Esta línea es el cobro del ENVÍO y no una prenda? El taller nunca la marca LISTO y
 * frenaba pedidos terminados (21 el 19-dic-2026). Solo si EMPIEZA así: "HOODIE … ENVÍO
 * GRATIS" sí es una prenda. Misma regla que `esLineaDeEnvio` de wa-inbox-next.
 */
export const esLineaDeEnvio = (producto) =>
  /^\s*envio\b/i.test(String(producto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''))

/** Un subestado simple ('LISTO') o por áreas ('ESTAMPADO:LISTO|BORDADO:LISTO'). */
const estaListo = (subestado) => {
  const s = subestado || ''
  if (s.includes(':')) return s.split('|').every(parte => parte.split(':')[1]?.trim() === 'LISTO')
  return s === 'LISTO'
}

/**
 * @param items [{ producto, subestado }] los ítems vivos, sin los ENTREGADO_TIENDA.
 * Un pedido que SOLO tiene envío se juzga por esa línea: si se ignorara, la lista
 * quedaría vacía y `.every()` lo despacharía sin nada hecho. Una lista vacía de
 * entrada sigue dando true, como siempre.
 */
export function todosListos(items) {
  const prendas = items.filter(i => !esLineaDeEnvio(i.producto))
  return (prendas.length ? prendas : items).every(i => estaListo(i.subestado))
}
