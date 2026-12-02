// lib/tiendasUsuario.js
// Acceso por TIENDA. Hasta ahora los checkboxes "Tiendas con acceso" de la
// pantalla de Usuarios se guardaban pero NINGUNA pantalla los leía: eran
// decorativos y un vendedor de Mandarina veía y podía registrar pedidos de
// Indstore igual.
//
// El filtro se aplica SOLO a los roles de venta. El trabajo de fábrica es
// transversal a las tiendas (quien borda, borda para las dos), así que
// producción, corte, impresión y despacho no se filtran: hacerlo dejaría sin
// trabajo visible a gente que hoy sí lo ve.

/** Roles a los que se les aplica el acceso por tienda. */
const ROLES_FILTRADOS = ['VENDEDOR', 'VENDEDOR_YAW']

/** Tiendas asignadas, normalizadas. */
export function tiendasDe(user) {
  const t = user?.tiendas
  if (Array.isArray(t)) return t.map((x) => String(x).trim().toUpperCase()).filter(Boolean)
  return String(t ?? '')
    .split(',')
    .map((x) => x.trim().toUpperCase())
    .filter(Boolean)
}

/** ¿Este usuario vende, aunque su rol no sea de venta? (permiso por persona) */
export function puedeVender(user) {
  const accesos = user?.accesos ?? user?.ACCESOS
  return (Array.isArray(accesos) ? accesos : []).includes('VENTAS')
}

/**
 * ¿Este usuario ve las ventas de TODOS, no solo las suyas? (permiso por persona)
 *
 * El rol VENDEDOR filtra el Historial por `vendedor_id`: cada quien ve lo suyo.
 * Este permiso levanta ESE filtro y nada más.
 *
 * ☠️ NO levanta el filtro por TIENDA. Son dos cosas distintas y hay que
 * mantenerlas separadas: quien lo tiene sigue viendo solo las tiendas que tenga
 * asignadas. Mezclarlas le abriría YAW (129 pedidos) a alguien que solo debía
 * ver MANDARINA e INDSTORE.
 *
 * Y NO toca "Mis Pedidos": esa pantalla significa los MÍOS. Si mostrara los de
 * todos, mentiría en su propio nombre.
 */
export function veTodasLasVentas(user) {
  const accesos = user?.accesos ?? user?.ACCESOS
  return (Array.isArray(accesos) ? accesos : []).includes('VER_TODAS_LAS_VENTAS')
}

/**
 * ¿Este usuario tiene el tablero del INICIO con SUS ventas? (permiso por persona, 2-dic-2026)
 *
 * Le da el mismo tablero que a ADMIN, pero la ruta le fija el vendedor a él
 * desde la base: nunca ve lo de otro. No depende de VER_TODAS_LAS_VENTAS.
 */
export function tieneTableroPropio(user) {
  const accesos = user?.accesos ?? user?.ACCESOS
  return (Array.isArray(accesos) ? accesos : []).includes('MI_TABLERO')
}

/**
 * ¿Hay que restringir a este usuario por tienda?
 * No, si es ADMIN, si no es un rol de venta, o si no tiene ninguna tienda
 * asignada — este último caso es deliberado: un dato faltante no debe dejar a
 * nadie sin ver su trabajo. Para restringir hay que asignar tiendas.
 *
 * ⚠️ Quien tiene el permiso VENTAS cuenta como rol de venta para esto, aunque
 * sea de DISEÑO. Si no, un diseñador con permiso de vender podría registrar una
 * venta de CUALQUIER tienda por API — incluida YAW, que no le toca. La pantalla
 * solo ofrece MANDARINA e INDSTORE, pero esconder no es restringir.
 */
export function filtraPorTienda(user) {
  if (!user || user.rol === 'ADMIN') return false
  if (!ROLES_FILTRADOS.includes(user.rol) && !puedeVender(user)) return false
  return tiendasDe(user).length > 0
}

/** ¿Este usuario puede ver/usar esta tienda? */
export function puedeVerTienda(user, tiendaId) {
  if (!filtraPorTienda(user)) return true
  return tiendasDe(user).includes(String(tiendaId ?? '').trim().toUpperCase())
}

/**
 * ¿Puede este usuario ABRIR (solo ver) este pedido? (27-nov-2026)
 *
 * Mismo alcance que el Historial: un VENDEDOR abre los suyos; con
 * VER_TODAS_LAS_VENTAS abre los de todos, pero SOLO de sus tiendas (si no, la
 * lista no le mostraría YAW y el detalle sí). Antes el detalle respondía 403
 * «es de otro vendedor» aunque el Historial se lo listara.
 *
 * Recibe el usuario como lo devuelve getUsuarioById (ROL, NOMBRE, USUARIO_ID,
 * TIENDAS en CSV, ACCESOS) y el VENDEDOR_ID / TIENDA_ID del pedido.
 */
export function puedeAbrirPedido(usuario, { vendedorId, tiendaId } = {}) {
  const rol = String(usuario?.ROL ?? usuario?.rol ?? '').toUpperCase()
  if (rol !== 'VENDEDOR') return true
  const v = String(vendedorId ?? '')
  const suyo = v !== '' && (v === String(usuario?.USUARIO_ID ?? '') || v === String(usuario?.NOMBRE ?? ''))
  if (suyo) return true
  if (!veTodasLasVentas(usuario)) return false
  return puedeVerTienda({ rol, tiendas: usuario?.TIENDAS ?? usuario?.tiendas, accesos: usuario?.ACCESOS ?? usuario?.accesos }, tiendaId)
}

/**
 * ¿Puede este usuario MODIFICAR este pedido? (27-nov-2026)
 *
 * Un VENDEDOR modifica SOLO los suyos, tenga o no VER_TODAS_LAS_VENTAS: ese
 * permiso es para MIRAR. Antes las rutas de escritura no revisaban de quién era
 * el pedido y cualquier vendedor podía cambiar uno ajeno sabiendo su número.
 * Los demás roles no se restringen aquí (cada ruta tiene sus propias reglas).
 */
export function puedeModificarPedido(usuario, { vendedorId } = {}) {
  const rol = String(usuario?.ROL ?? usuario?.rol ?? '').toUpperCase()
  if (rol !== 'VENDEDOR') return true
  const v = String(vendedorId ?? '')
  return v !== '' && (v === String(usuario?.USUARIO_ID ?? '') || v === String(usuario?.NOMBRE ?? ''))
}

/** Deja solo los pedidos de las tiendas del usuario. */
export function filtrarPedidosPorTienda(user, pedidos) {
  if (!filtraPorTienda(user)) return pedidos || []
  return (pedidos || []).filter((p) => puedeVerTienda(user, p.TIENDA_ID))
}

/**
 * Tiendas que el usuario puede elegir al registrar una venta.
 * @param {object} user
 * @param {string[]} disponibles - las que ofrece la pantalla
 */
export function tiendasDisponibles(user, disponibles) {
  if (!filtraPorTienda(user)) return disponibles
  const suyas = tiendasDe(user)
  const permitidas = disponibles.filter((t) => suyas.includes(String(t).trim().toUpperCase()))
  // Si la configuración no cuadra con lo que ofrece la pantalla, es preferible
  // dejarle todas antes que un selector vacío con el que no pueda trabajar.
  return permitidas.length > 0 ? permitidas : disponibles
}
