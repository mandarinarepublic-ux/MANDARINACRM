// Áreas que se corrigen solas al CREAR una prenda (4-dic-2026, pedido de Rodrigo).
//
// Los Ugly Sweater son siempre de SUBLIMACIÓN, pero entraban como
// `PRODUCTO SIN DISEÑO` (los de la web lo traen fijo, y los vendedores también
// lo elegían) o como `ESTAMPADO`, y Sublimación no los veía: el 4-dic había 48
// prendas así en 26 pedidos.
//
// Solo se aplica al crear (createItem). Si alguien después cambia el área a
// mano desde editar-pedido, se respeta.
//
// No toca combinaciones (`ESTAMPADO + BORDADO`) ni BORDADO: eso es una decisión
// a propósito del vendedor, no un descuido.

const UGLY = /ugly/i

const AREAS_A_CORREGIR = new Set(['', 'PRODUCTO SIN DISEÑO', 'PREMIUM - SIN DISEÑO', 'ESTAMPADO'])

export function areaAlCrear(productoNombre, area) {
  const a = String(area ?? '').trim()
  if (UGLY.test(String(productoNombre ?? '')) && AREAS_A_CORREGIR.has(a.toUpperCase())) {
    return 'SUBLIMACION'
  }
  return area ?? ''
}
