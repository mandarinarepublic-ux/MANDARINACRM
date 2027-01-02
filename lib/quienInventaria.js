// Quién lleva la tienda (mueve el inventario, atiende las compras de la tablet): la
// responsable de la caja y ADMIN.
import { usuarioDeSesion } from '@/lib/auth'
import { cajaDeResponsable } from '@/lib/db/caja'
import { puedeVerCompras } from '@/lib/ventaTienda/permisos'

/** → { ok:true, usuario:{ ROL, NOMBRE, USUARIO_ID, responsable } } | { ok:false, status, error } */
export async function quienLlevaTienda(error = 'Solo la responsable de la tienda o un ADMIN puede entrar aquí.') {
  const auth = await usuarioDeSesion()
  if (!auth.ok) return auth
  const { ROL, USUARIO_ID, NOMBRE } = auth.usuario
  const usuario = { ROL, USUARIO_ID, NOMBRE, responsable: ROL !== 'ADMIN' && Boolean(await cajaDeResponsable(USUARIO_ID)) }
  return puedeVerCompras(usuario) ? { ok: true, usuario } : { ok: false, status: 403, error }
}

/** → { ok:true, nombre } | { ok:false, status, error } */
export async function quienInventaria() {
  const r = await quienLlevaTienda('Solo la responsable de la tienda o un ADMIN mueve el inventario.')
  return r.ok ? { ok: true, nombre: r.usuario.NOMBRE } : r
}
