// POST /api/mandi/seguimiento — «Vengo por mi pedido» en la tablet de la tienda.
// El cliente está solo frente a la pantalla: número de pedido Y celular, como en
// mandarinaec.com/pedido, nunca la búsqueda abierta de /api/mandi.
export const dynamic = 'force-dynamic'

import { usuarioTienda } from '@/lib/auth'
import { responderSeguimiento } from '@/lib/consultarSeguimiento'
import { TOPE_TABLET } from '@/lib/seguimientoPublico'

export async function POST(req) {
  const auth = await usuarioTienda()
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status })
  const body = await req.json().catch(() => ({}))
  return responderSeguimiento({
    body: { numero: body?.numero, celular: body?.celular },
    // No la IP: la comparten los celulares en el Wi-Fi de la tienda, y la tablet
    // les gastaría los intentos de la página pública.
    ip: `tablet:${auth.usuario.USUARIO_ID}`.slice(0, 64),
    ruta: '/api/mandi/seguimiento',
    topeIp: TOPE_TABLET,
  })
}
