// app/api/publico/pedido/route.js
//
// Seguimiento del pedido para el CLIENTE (mandarinaec.com/pedido). Pública: está
// en RUTAS_PUBLICAS del middleware y se defiende sola. Ver
// docs/superpowers/specs/2026-10-09-seguimiento-pedido-mandarina-design.md.
// La búsqueda y el límite de intentos están en lib/consultarSeguimiento.js.
export const dynamic = 'force-dynamic'

import { responderSeguimiento } from '@/lib/consultarSeguimiento'

// Orden: la IP que pone Vercel (no se falsea), x-real-ip, y al final el primer
// valor de x-forwarded-for. Se recorta a 64 para que no inflen la tabla.
function ipDe(req) {
  const h = (k) => (req.headers.get(k) || '').trim()
  const ip = h('x-vercel-forwarded-for') || h('x-real-ip')
    || h('x-forwarded-for').split(',')[0].trim() || 'desconocida'
  return ip.slice(0, 64)
}

export async function POST(req) {
  const ip = ipDe(req)
  let body = {}
  try { body = await req.json() } catch { /* cuerpo vacío o roto: cae en «no encontrado» */ }
  return responderSeguimiento({ body, ip, ruta: '/api/publico/pedido' })
}
