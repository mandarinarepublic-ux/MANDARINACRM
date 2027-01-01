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
