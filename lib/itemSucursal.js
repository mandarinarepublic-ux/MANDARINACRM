// La prenda que sale del stock de la sucursal, como la espera el pedido.
//
// Los nombres de campo deben ser los MISMOS que usa BuscadorProductos
// (productoNombre / detalle / imagen / fotoPecho): son los que leen ItemProducto
// y las rutas de pedidos. Con `nombre` y `descripcion` las prendas de sucursal se
// guardaban sin nombre y llegaban en blanco a la orden de fábrica.
export function itemDeSucursal(prod) {
  return {
    tipo: 'SUCURSAL',
    sucursalId: prod.ID,
    // Elegida por su número de sticker: sale esa prenda y no otra igual.
    sticker: prod.STICKER || null,
    productoNombre: prod.NOMBRE,
    talla: prod.TALLA,
    color: prod.COLOR,
    imagen: prod.FOTO_URL,
    imagenShopify: prod.FOTO_URL || null,
    fotoPecho: prod.FOTO_URL || null,
    cantidad: 1,
    precioUnit: prod.PRECIO || '',
    area: '',
    detalle: `${prod.NOMBRE} - Talla ${prod.TALLA}${prod.COLOR ? ' - ' + prod.COLOR : ''}`,
  }
}

/**
 * Lo que cada prenda de sucursal descuenta del stock. Primero las que llevan número:
 * si no, una igual sin número podría llevarse justo ese. `linea` es su puesto en el
 * pedido, desde 1: con él el servidor sabe el item_id.
 */
export function lineasDeStock(items) {
  return (items || [])
    .map((item, i) => ({ item, linea: i + 1 }))
    .filter(({ item }) => item.tipo === 'SUCURSAL' && item.sucursalId)
    .map(({ item, linea }) => ({
      id: item.sucursalId,
      ...(item.sticker ? { numeros: [item.sticker] } : { cantidad: parseInt(item.cantidad, 10) || 1 }),
      linea, item,
    }))
    .sort((a, b) => !!b.numeros - !!a.numeros)
}

export const LLAVE_COMPRA_SUCURSAL = 'sucursal_preselecc'
// Nueva Venta se lo deja a la ficha: qué prendas ya no estaban en el stock.
export const LLAVE_AVISO_STOCK = 'aviso_stock_sucursal'

/** Lo que dejó el botón Comprar de CATÁLOGO, o null si no sirve. */
export function leerCompraSucursal(guardado) {
  try {
    const p = JSON.parse(guardado)
    return p?.ID && p?.NOMBRE ? p : null
  } catch { return null }
}
