// Quién mueve el inventario de la tienda: la responsable de la caja y ADMIN.
import { usuarioDeSesion } from '@/lib/auth'
import { cajaDeResponsable } from '@/lib/db/caja'

/** → { ok:true, nombre } | { ok:false, status, error } */
export async function quienInventaria() {
  const auth = await usuarioDeSesion()
  if (!auth.ok) return auth
  const { ROL, USUARIO_ID, NOMBRE } = auth.usuario
  if (ROL === 'ADMIN' || await cajaDeResponsable(USUARIO_ID)) return { ok: true, nombre: NOMBRE }
  return { ok: false, status: 403, error: 'Solo la responsable de la tienda o un ADMIN mueve el inventario.' }
}
