// Lo común de las rutas /api/disenos: quién llama, de quién es el pedido y cómo
// responder los errores. La identidad sale SOLO de la cookie firmada.
import { usuarioDeSesion } from '@/lib/auth'
import { registrarEvento } from '@/lib/eventos'
import { identidadesDe } from '@/lib/identidad-vendedor'

/** { ok:true, usuario } (el de la base, con ROL/AREAS/ACCESOS/USUARIO_ID) o { ok:false, res }. */
export async function contextoDisenos() {
  const auth = await usuarioDeSesion()
  if (!auth.ok) return { ok: false, res: Response.json({ error: auth.error }, { status: auth.status }) }
  return { ok: true, usuario: auth.usuario }
}

/**
 * ¿Es este usuario el vendedor del pedido? `VENDEDOR_ID` guarda el nombre (a veces
 * con espacio al final) o el id: se compara con las mismas identidades que el
 * filtro de Historial (lib/identidad-vendedor.js).
 */
export function esDuenoDelPedido(usuario, pedido) {
  const v = String(pedido?.VENDEDOR_ID ?? '')
  return v !== '' && identidadesDe(usuario).includes(v)
}

/** Respuesta JSON de error con mensaje en español. */
export function falla(mensaje, status) {
  return Response.json({ error: mensaje }, { status })
}

/**
 * Anota el error en eventos_sistema y responde. Los errores con `status` (los que
 * lanzamos nosotros) muestran su mensaje; el resto es un error interno.
 */
export async function errorDisenos(ruta, e, detalle) {
  console.error(ruta + ':', e)
  await registrarEvento({
    fuente: 'disenos',
    nivel: 'error',
    mensaje: `${ruta}: ${e?.message || e}`,
    detalle: { ...(detalle || {}), stack: String(e?.stack || '').slice(0, 800) },
  })
  if (e?.status) return falla(e.message, e.status)
  return falla('No se pudo completar la operación con el archivo. Vuelve a intentar.', 500)
}

export const MD5_RE = /^[0-9a-f]{32}$/
export const MAX_BYTES = 5 * 1024 * 1024 * 1024   // 5 GB
