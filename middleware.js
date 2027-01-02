import { NextResponse } from 'next/server'
import { COOKIE_SESION, verificarSesion, secretoSesion } from '@/lib/sesion'
import { ROL_AUTOSERVICIO, puedeAutoservicio } from '@/lib/rutasAutoservicio'

// ── La puerta de entrada del CRM ──────────────────────────────────────────────
// Antes: TODA la API estaba abierta. `GET /api/clientes?all=1` devolvía la base
// completa de clientes (nombre, cédula, celular, dirección) a cualquiera que
// conociera la URL de producción, y `PATCH /api/pedidos/[id]` permitía escribir
// sin ser nadie.
//
// Ahora, para entrar a /api hay que ser una de dos cosas:
//   1. Una PERSONA con sesión: cookie firmada al hacer login (el navegador la
//      manda sola en cada petición del mismo origen).
//   2. Una MÁQUINA con token: `Authorization: Bearer $CRM_API_TOKEN`. Lo usan
//      los agentes de WhatsApp (mandi-agent / indx-agent) para crear pedidos.
//
// Las rutas de abajo quedan fuera porque no pueden tener sesión, y cada una se
// defiende sola (o no tiene nada que proteger).

const RUTAS_PUBLICAS = [
  '/api/auth/login',       // sin esto nadie podría entrar nunca
  '/api/auth/logout',      // borrar la cookie no necesita permiso
  // '/api/factura-callback' — SACADO de la lista pública el 11-ago-2026.
  //   Estaba abierto para que Make avisara el id de la factura. Make lleva
  //   apagado desde el 28-jul y el CRM ahora guarda la factura en el MISMO paso
  //   en que la emite (lib/datil.js), así que no le queda ni un llamador
  //   legítimo. Abierto era regalo puro: un POST sin credenciales sobrescribía
  //   `factura_id` y `factura_pdf_url` de CUALQUIER pedido —o sea, a dónde
  //   apunta el PDF que ve el cliente— y el repo es PÚBLICO, con el formato del
  //   body a la vista. Verificado en producción: respondía `ok:true` incluso
  //   para un pedido inexistente.
  //   Sigue existiendo por si hay que reconciliar a mano, pero ahora exige
  //   sesión o `Authorization: Bearer $CRM_API_TOKEN` como el resto de la API.
  '/api/shopify/sync',     // el cron de Vercel; valida su propio CRON_SECRET
  '/api/cron/pauta',       // el cron de Vercel; valida su propio CRON_SECRET
  // '/api/shopify/pedidos' — el webhook de pedidos de Shopify (28-ago-2026).
  //   Shopify no manda cookie ni Authorization: no puede tener sesión, igual
  //   que /api/shopify/sync de arriba. Se defiende SOLA: verifica el HMAC del
  //   cuerpo crudo contra el CLIENT_SECRET de la tienda del dominio ANTES de
  //   tocar nada, y sin firma válida devuelve 401 (lib/shopifyWebhook.js). Que
  //   el middleware la deje pasar no la abre, solo mueve la puerta al lugar
  //   correcto — la puerta sigue puesta, la pone otro candado.
  '/api/shopify/pedidos',
  // '/api/publico/pedido' — el seguimiento del cliente en mandarinaec.com/pedido
  //   (9-oct-2026). El cliente no tiene sesión. Se defiende SOLA: responde solo si
  //   el número Y el celular coinciden, solo MANDARINA, con límite de intentos por
  //   IP y por número, y arma la respuesta con lista blanca de campos
  //   (lib/seguimientoPublico.js). Nunca devuelve montos ni la cédula completa.
  '/api/publico/pedido',
  // '/api/publico/pago' — el pago con tarjeta dentro de la tienda (11-nov-2026).
  //   Lo llama /pagar, en el navegador del cliente, sin sesión. Se defiende SOLA:
  //   el navegador solo manda variantes y cantidades (precios y envío los calcula
  //   Shopify), cada compra se abre por un id al azar, y el pedido se crea recién
  //   cuando Payphone CONFIRMA el pago por el monto guardado (lib/procesarPagoTienda.js).
  '/api/publico/pago',
  // '/api/publico/diseno' — «Personaliza»: guarda el celular y manda el diseño por
  //   WhatsApp (19-dic-2026). Sin sesión. Se defiende SOLA: solo el origen de la
  //   tienda, tope por IP y por celular, y el texto del mensaje es fijo.
  '/api/publico/diseno',
  // '/api/publico/compra' — retomar desde el celular la compra que quedó a medias en la TIENDA
  //   (1-ene-2027). Sin sesión. Se defiende SOLA: clave al azar de 20 caracteres, 7 días, tope por IP
  //   y por compra; los precios los pone el servidor y nunca devuelve datos de la persona.
  '/api/publico/compra',
  // '/api/publico/foto' — el cliente pasa una foto de su celular a la tablet (1-ene-2027). Sin sesión.
  //   Se defiende SOLA: clave al azar, 10 minutos, 5 fotos, tope por IP. No devuelve fotos ni datos.
  '/api/publico/foto',
  // '/api/cron/carritos' — carritos sin pagar → chat PENDIENTE en el inbox. Valida CRON_SECRET.
  '/api/cron/carritos',
  // '/api/cron/pagos' — sincroniza el reporte de pagos con dLocal/Payphone 2 veces al día. Valida CRON_SECRET.
  '/api/cron/pagos',
  // '/api/cron/conciliar-web' — cruza lo cobrado en la tienda web con el CRM cada mañana. Valida CRON_SECRET.
  '/api/cron/conciliar-web',
  // '/api/cron/ventas-tienda' — cada minuto: WhatsApp y avisos de la compra en tienda que no salieron. Valida CRON_SECRET.
  '/api/cron/ventas-tienda',
  // '/api/fidelidad/canje' — los canjes del club de premios (14-oct-2026). Lo
  //   llama el SERVIDOR de la app del club, que no tiene sesión de persona. Se
  //   defiende SOLA: exige `Authorization: Bearer $FIDELIDAD_TOKEN` (comparación
  //   de largo constante; sin token configurado responde 401 a todos) y solo crea
  //   pedidos de $0 de UNA prenda (lib/canjeFidelidad.js).
  '/api/fidelidad/canje',
  // '/api/banco-consulta' — «¿entró este pago?» (25-dic-2026). La llama el loop del
  //   inbox, sin sesión. Se defiende SOLA: su propia clave (la base guarda solo el
  //   sha256) o la sesión de Rodrigo; cualquier otro recibe 401/403. Solo lee.
  '/api/banco-consulta',
  // '/api/ventas-tienda/…' — el Loop busca y confirma la compra de la TIENDA (1-ene-2027). Sin sesión.
  //   Se defienden SOLAS: clave propia (sha256 en crm.tienda_claves) o un ADMIN. Solo confirma si el
  //   valor es exacto y el comprobante no se usó. El resto de /api/ventas-tienda sigue con candado.
  '/api/ventas-tienda/confirmar',
  '/api/ventas-tienda/pendientes',
]

function esPublica(pathname) {
  return RUTAS_PUBLICAS.some((r) => pathname === r || pathname.startsWith(r + '/'))
}

function tokenDeMaquina(req) {
  const esperado = String(process.env.CRM_API_TOKEN || '').replace(/[^\x21-\x7E]/g, '')
  if (!esperado) return false
  const cabecera = req.headers.get('authorization') || ''
  const recibido = cabecera.replace(/^Bearer\s+/i, '').replace(/[^\x21-\x7E]/g, '')
  // Comparación de largo constante: el tiempo de respuesta no delata aciertos.
  if (recibido.length !== esperado.length) return false
  let dif = 0
  for (let i = 0; i < recibido.length; i++) dif |= recibido.charCodeAt(i) ^ esperado.charCodeAt(i)
  return dif === 0
}

export async function middleware(req) {
  const { pathname } = req.nextUrl
  const esApi = pathname.startsWith('/api/')

  if (esApi && esPublica(pathname)) return NextResponse.next()

  const secreto = secretoSesion()

  // Sin SESSION_SECRET no se puede verificar nada. Se cierra la API antes que
  // dejarla abierta creyendo que está protegida; las páginas siguen pasando para
  // no encerrar a nadie fuera por un despiste de configuración.
  if (!secreto) {
    console.error('[middleware] falta SESSION_SECRET: la API queda cerrada')
    if (esApi) {
      return NextResponse.json({ error: 'Servidor sin sesión configurada' }, { status: 503 })
    }
    return NextResponse.next()
  }

  const sesion = await verificarSesion(req.cookies.get(COOKIE_SESION)?.value, secreto)

  // La tablet de la tienda queda sola con el cliente: solo entra a lo suyo.
  if (sesion?.rol === ROL_AUTOSERVICIO && !puedeAutoservicio(req.method, pathname)) {
    return esApi
      ? NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
      : NextResponse.redirect(new URL('/mandi', req.url))
  }
  if (sesion) return NextResponse.next()
  if (esApi && tokenDeMaquina(req)) return NextResponse.next()

  if (esApi) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  // Una página sin sesión va al login, recordando a dónde quería ir.
  //
  // Con la QUERY incluida, no solo la ruta. Antes se guardaba `pathname` pelado
  // y eso perdía los parámetros: quien abría PEDIDO MANUAL desde el inbox con la
  // cookie vencida volvía a `/dashboard/nuevo-pedido` sin `embed=1`, sin
  // `celular` y sin `nombre`. O sea: sin precarga, con el menú entero metido en
  // el panel del inbox y —lo grave— creando el pedido sin avisarle a nadie.
  //
  // Sigue siendo una ruta interna: empieza por '/' y todo lo que venga después
  // del '?' es query, así que no puede cambiar de host. `searchParams.set`
  // codifica el valor, y `volverSeguro` lo revisa igual antes de usarlo.
  const login = new URL('/', req.url)
  if (pathname !== '/') login.searchParams.set('volver', pathname + req.nextUrl.search)
  return NextResponse.redirect(login)
}

export const config = {
  matcher: ['/api/:path*', '/dashboard/:path*', '/mandi'],
}
