// lib/rutasAutoservicio.js
// Qué puede abrir el usuario de la tablet de la tienda (rol AUTOSERVICIO).
// Lista BLANCA: el cliente se queda solo con esa pantalla, así que una ruta
// nueva nace cerrada para él. La aplica middleware.js.

export const ROL_AUTOSERVICIO = 'AUTOSERVICIO'
// Como se llama su usuario: así queda en pedidos.vendedor_id.
export const NOMBRE_AUTOSERVICIO = 'Autoservicio'

const PERMITIDAS = [
  [['GET'], /^\/mandi$/],
  [['GET'], /^\/api\/auth\/yo$/],                 // renueva la sesión al abrir
  [['POST'], /^\/api\/mandi\/seguimiento$/],      // «Vengo por mi pedido»: número + celular
  [['GET', 'POST', 'PATCH'], /^\/api\/mandi\/venta(\/[\w-]+)*$/],
]

export function puedeAutoservicio(metodo, pathname) {
  return PERMITIDAS.some(([metodos, ruta]) => metodos.includes(metodo) && ruta.test(String(pathname ?? '')))
}
