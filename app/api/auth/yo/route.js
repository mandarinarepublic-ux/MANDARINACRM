// GET /api/auth/yo — quién soy HOY según la base (rol, tiendas, permisos) y qué
// versión del CRM está publicada. La pantalla lo consulta al abrir y cada pocos
// minutos: así un permiso nuevo aparece sin volver a entrar, y la pestaña sabe
// cuándo hay una versión nueva. También RENUEVA la sesión (una vez al día), y
// solo a quien la base confirma que existe y sigue activo. La identidad sale de la cookie firmada, nunca
// de lo que mande el navegador.
import { usuarioDeSesion, sesionActual } from '@/lib/auth'
import { firmarSesion, cookieSesion, secretoSesion, debeRenovarse } from '@/lib/sesion'
import { usuarioParaCliente } from '@/lib/sesionCliente'

export const dynamic = 'force-dynamic'

export async function GET(req) {
  const build = process.env.VERCEL_GIT_COMMIT_SHA || ''
  const auth = await usuarioDeSesion()
  const headers = { 'Cache-Control': 'no-store' }
  if (!auth.ok) return Response.json({ error: auth.error, build }, { status: auth.status, headers })
  const user = usuarioParaCliente(auth.usuario)
  const res = Response.json({ user, build }, { headers })
  if (debeRenovarse(await sesionActual())) {
    const token = await firmarSesion({ id: user.id, rol: user.rol }, secretoSesion())
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || ''
    res.headers.append('Set-Cookie', cookieSesion(token, host))
  }
  return res
}
