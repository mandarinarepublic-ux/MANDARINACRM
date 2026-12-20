export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { tiendaPorDominio, firmaValida, secretoDeFirma } from '@/lib/shopifyWebhook'
import { fetchFotosDeVariantes } from '@/lib/shopify'
import { mapearPedido, estaPagado, normalizarCelular } from '@/lib/shopifyPedido'
import { notificarPedidoWebSinPagar, notificarPedidoWebFallido, notificarPedidoWebCreado, notificarPedidoWebPagadoDespues } from '@/lib/telegram'
import { avisarPedidoEnInbox } from '@/lib/inbox-supabase'
import {
  textoAvisoPedidoWeb, telefonoInbox, idAvisoPedidoWeb, nombrePasarela,
  DIRECCION_INTERNO, TIPO_PEDIDO_WEB, CANAL_POR_DEFECTO,
} from '@/lib/pedidoWebPendiente'
import { firmarSesion, secretoSesion, COOKIE_SESION } from '@/lib/sesion'
import { getSupabase } from '@/lib/supabase'
import { registrarEvento } from '@/lib/eventos'
import { tieneEtiquetaTransferencia, crmYaLoTiene, atributoDe } from '@/lib/transferenciaTienda'
import { avisarCompraWeb } from '@/lib/avisarCompraWeb'
import { fichaDesdeShopify } from '@/lib/fichaPedidoWeb'
import { completarNumeroShopify } from '@/lib/inbox-supabase'
import { guardarDisenos } from '@/lib/guardarDisenoWeb'

// A Shopify SIEMPRE 200 cuando ya se hizo lo que había que hacer: si se le
// devuelve error, reintenta 19 veces y termina borrando la suscripción sola.
const ok = (detalle) => Response.json({ ok: true, ...detalle })

export async function POST(req) {
  // 1) CUERPO CRUDO. Parsear antes rompe la firma.
  const crudo = await req.text()
  const dominio = req.headers.get('x-shopify-shop-domain')
  const firma = req.headers.get('x-shopify-hmac-sha256')
  // Shopify manda orders/create Y orders/paid del MISMO pedido con milisegundos
  // de diferencia. Sin ramificar por esto, los dos pasan el select de abajo a
  // la vez y los dos crean un pedido completo — el índice único llega un paso
  // tarde: impide dos FILAS iguales, pero los dos pedidos ya existen.
  const topic = String(req.headers.get('x-shopify-topic') || '').toLowerCase()

  const tienda = tiendaPorDominio(dominio)
  if (!tienda) return Response.json({ error: 'Tienda desconocida' }, { status: 401 })
  if (!await firmaValida(crudo, firma, secretoDeFirma(tienda))) {
    return Response.json({ error: 'Firma inválida' }, { status: 401 })
  }

  let order
  try { order = JSON.parse(crudo) } catch { return Response.json({ error: 'Cuerpo inválido' }, { status: 400 }) }

  const orderId = String(order.id || '')
  if (!orderId) return Response.json({ error: 'Pedido sin id' }, { status: 400 })

  // 🏦 Transferencia de la tienda (12-nov-2026): este pedido de Shopify lo creó
  // el CRM al CONFIRMAR una transferencia, y el pedido del CRM YA existe desde
  // que el cliente subió el comprobante. Crearlo acá lo metería DOS veces a
  // fábrica; tratarlo como "sin pagar" dispararía un aviso falso.
  // 💳 Lo mismo con la TARJETA de la tienda desde el 30-nov (etiqueta pedido-en-crm).
  // Y como las apps no tienen `read_orders`, la pasarela no puede leer el número
  // del pedido que crea: lo trae ESTE webhook, y se anota acá en los dos lados.
  if (crmYaLoTiene(order)) {
    const pedidoCRM = atributoDe(order, 'Pedido CRM')
    const checkout = atributoDe(order, 'Checkout')
    try {
      const sb = getSupabase()
      if (pedidoCRM) {
        await sb.from('pedidos').update({ shopify_order_id: orderId }).eq('pedido_id', pedidoCRM).is('shopify_order_id', null)
      }
      if (checkout) {
        await sb.from('checkouts_tienda').update({ shopify_order_id: orderId, shopify_order_name: order.name || null })
          .eq('id', checkout).is('shopify_order_id', null)
        // La nota del chat se escribió antes de saber el número: se completa acá.
        if (order.name) await completarNumeroShopify(`compra_web_${checkout}`, order.name)
      }
    } catch (e) {
      console.error('[shopify/pedidos] anotar número', e.message)
    }
    return ok({ ignorado: true, motivo: `${tieneEtiquetaTransferencia(order) ? 'transferencia' : 'tarjeta'} de la tienda: el CRM ya tiene el pedido`, pedidoCRM })
  }

  // ☠️ Red de seguridad: todo lo de acá para abajo puede reventar por algo que
  // no es culpa de Shopify (p.ej. firmarSesion con SESSION_SECRET vacío tira
  // "Zero-length key is not supported"). Sin este catch, un error genérico
  // hace que Shopify reintente 19 veces y termine borrando la suscripción.
  try {
    const sb = getSupabase()

    // ¿Ya entró? Cubre los reintentos de un MISMO tema (p.ej. dos orders/paid
    // del mismo pedido porque Shopify no recibió el 200 a tiempo). El índice
    // único es la red de seguridad real ante dos webhooks simultáneos; esto
    // evita el trabajo (y el aviso duplicado) en el caso normal.
    const { data: yaEsta } = await sb.from('pedidos').select('pedido_id')
      .eq('shopify_order_id', orderId).limit(1)
    if (yaEsta?.length) return ok({ duplicado: true, pedidoId: yaEsta[0].pedido_id })

    if (topic === 'orders/create') {
      // Si ya viene pagado, no se hace nada acá: lo crea orders/paid, que
      // llega aparte. Crear también acá sería el pedido duplicado de siempre.
      if (estaPagado(order)) {
        return ok({ ignorado: true, motivo: 'orders/create pagado; lo crea orders/paid' })
      }
      const env = order.shipping_address || {}
      const nombre = env.name || [order.customer?.first_name, order.customer?.last_name].filter(Boolean).join(' ')
      const celular = normalizarCelular(env.phone || order.customer?.phone || order.phone)

      // 1) La marca va PRIMERO: es lo que impide que orders/paid lo cree solo
      //    después (el vendedor lo carga a mano). Si esto falla, se sigue igual,
      //    pero queda registrado: sin marca, un pago posterior lo crearía.
      const { error: errorMarca } = await sb.from('shopify_sin_pagar').upsert(
        { shopify_order_id: orderId, tienda_id: tienda.id, order_name: order.name || null, celular: celular || null },
        { onConflict: 'shopify_order_id', ignoreDuplicates: true },
      )
      if (errorMarca) {
        await registrarEvento({ fuente: 'shopify', nivel: 'error', mensaje: `Pedido web sin pagar ${order.name}: no se guardó la marca (${errorMarca.message})` })
      }

      await notificarPedidoWebSinPagar({
        tiendaId: tienda.id,
        nombre,
        celular,
        monto: order.total_price,
        prendas: (order.line_items || []).reduce((s, i) => s + (i.quantity || 1), 0),
        urlShopify: order.order_status_url || '',
      })

      // 2) El aviso resaltado en el chat del cliente, en el inbox de la tienda.
      const cuenta = String(tienda.id).includes('IND') ? 'IND' : 'MANDI'
      // Las fotos de las prendas para la ficha (el webhook no las trae). Si
      // falla, el aviso sale igual sin fotos.
      const fotosAviso = await fetchFotosDeVariantes(tienda, (order.line_items || []).map((li) => li.variant_id).filter(Boolean)).catch(() => ({}))
      const aviso = await avisarPedidoEnInbox({
        tiendaId: tienda.id,
        telefono: telefonoInbox(celular),
        nombre,
        waMessageId: idAvisoPedidoWeb(orderId),
        texto: textoAvisoPedidoWeb(order, { ...fotosDeLineItems(order), ...fotosAviso }),
        direccion: DIRECCION_INTERNO,
        tipo: TIPO_PEDIDO_WEB,
        canalPorDefecto: CANAL_POR_DEFECTO[cuenta],
      })
      await sb.from('shopify_sin_pagar')
        .update({ aviso_inbox: aviso.ok ? 'ok' : `error: ${aviso.motivo}` })
        .eq('shopify_order_id', orderId)
      if (!aviso.ok) {
        await registrarEvento({ fuente: 'shopify', nivel: 'aviso', mensaje: `Pedido web sin pagar ${order.name}: no llegó al inbox ${cuenta} (${aviso.motivo})` })
      }
      return ok({ sinPagar: true, inbox: aviso })
    }

    if (topic !== 'orders/paid') {
      // Cualquier otro tema (o ninguno): no hay nada que hacer acá. Se deja
      // rastro (nivel 'ok': puramente informativo, no ensucia el filtro de
      // errores ni de avisos del tablero): un tema nuevo que Shopify empiece
      // a mandar no es una falla todavía, pero si nunca se registra nadie
      // nota que existe.
      await registrarEvento({
        fuente: 'shopify',
        nivel: 'ok',
        mensaje: `Webhook con tema no reconocido: '${topic || 'sin tema'}' (tienda ${tienda.id})`,
      })
      return ok({ ignorado: true, tema: topic || 'sin tema' })
    }

    // orders/paid es el ÚNICO tema que crea el pedido.
    if (!estaPagado(order)) {
      // Defensivo: un orders/paid con financial_status distinto de 'paid'
      // sería un dato raro de Shopify. No se crea nada a ciegas.
      // ☠️ Si Shopify algún día mandara los pedidos pagados con otra etiqueta,
      // esto los descartaría a TODOS en silencio — nadie se enteraría de que
      // dejaron de entrar. Por eso queda registrado, no solo devuelto en el 200.
      await registrarEvento({
        fuente: 'shopify',
        nivel: 'aviso',
        mensaje: `orders/paid de ${order.name} descartado: financial_status='${order.financial_status}' (tienda ${tienda.id})`,
      })
      return ok({ ignorado: true, motivo: 'orders/paid pero financial_status no es paid' })
    }

    // ☠️ Nació sin pagar → NO se crea solo. El vendedor tiene el aviso en el
    // inbox y lo carga con Pedido manual; crearlo acá también lo metería DOS
    // veces a fábrica (#1191 → MAN-AND-6409). Solo suena Telegram.
    const { data: nacioSinPagar, error: errorConsultaMarca } = await sb.from('shopify_sin_pagar')
      .select('shopify_order_id').eq('shopify_order_id', orderId).limit(1)
    if (errorConsultaMarca) throw errorConsultaMarca // sin saberlo, no se crea a ciegas
    if (nacioSinPagar?.length) {
      const env = order.shipping_address || {}
      await notificarPedidoWebPagadoDespues({
        tiendaId: tienda.id,
        orderName: order.name,
        cliente: env.name || order.customer?.first_name,
        monto: order.total_price,
      })
      await registrarEvento({
        fuente: 'shopify',
        nivel: 'ok',
        mensaje: `orders/paid de ${order.name} no se creó: nació sin pagar, se carga a mano (tienda ${tienda.id})`,
      })
      return ok({ creado: false, motivo: 'nació sin pagar; lo carga el vendedor' })
    }

    // La foto del producto por variante: primero la del webhook (por si algún
    // día viniera), y se completa con el catálogo lo que falte. Verificado en
    // producción con un pedido real (MAN-WEB-5812, 30-ago-2026): el webhook de
    // Shopify NO manda line_items[].image, así que fotosWebhook siempre sale
    // vacío y esto es lo que de verdad pone la foto.
    const fotosWebhook = fotosDeLineItems(order)
    const idsSinFoto = (order.line_items || [])
      .map((li) => li.variant_id)
      .filter((id) => id && !fotosWebhook[String(id)])
    const fotosCatalogo = await fetchFotosDeVariantes(tienda, idsSinFoto)
    const fotos = { ...fotosCatalogo, ...fotosWebhook }

    // 🎨 «Personaliza»: las imágenes del cliente, a nuestro Cloudinary (nunca lanza).
    const disenos = await guardarDisenos((order.line_items || []).map((li) => li.properties), `shopify_${orderId}`)
    order.line_items = (order.line_items || []).map((li, i) => (
      disenos.props[i] ? { ...li, properties: Object.entries(disenos.props[i]).map(([name, value]) => ({ name, value })) } : li
    ))
    if (disenos.fallos.length) {
      await registrarEvento({ fuente: 'shopify', nivel: 'aviso', mensaje: `Personalizado ${order.name}: archivos sin copiar, quedan en Shopify: ${disenos.fallos.join(' · ').slice(0, 300)}` })
    }

    const payload = mapearPedido(order, tienda.id, fotos)

    // Sin prendas, /api/pedidos igual crearía el pedido — y `todosItemsListos`
    // usa `.every()`, que sobre un arreglo vacío da `true`: el pedido se
    // auto-despacharía como si ya estuviera listo, sin que nadie lo tocara.
    if (!payload.items?.length) {
      await notificarPedidoWebFallido({
        tiendaId: tienda.id,
        orderName: order.name,
        motivo: 'pedido sin prendas (line_items vacío)',
      })
      return ok({ creado: false, motivo: 'sin prendas' })
    }

    // Pagado y con prendas: se crea llamando a /api/pedidos como TIENDA WEB.
    const token = await firmarSesion({ id: process.env.SHOPIFY_VENDEDOR_USUARIO_ID }, secretoSesion(), 1)
    const base = process.env.CRM_BASE_URL || `https://${req.headers.get('host')}`

    const res = await fetch(`${base}/api/pedidos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: `${COOKIE_SESION}=${token}` },
      body: JSON.stringify(payload),
    })

    // ☠️ LINKPAGO: un 401 NO lanza. Sin mirar res.ok el fallo se descarta solo.
    if (!res.ok) {
      const motivo = `${res.status} ${(await res.text().catch(() => '')).slice(0, 120)}`
      await notificarPedidoWebFallido({ tiendaId: tienda.id, orderName: order.name, motivo })
      await registrarEvento({ fuente: 'shopify', nivel: 'error', mensaje: `Pedido web ${order.name}: ${motivo}` })
      return ok({ creado: false, motivo })
    }

    const { pedidoId } = await res.json()
    // `origen` NO se puede mandar en el cuerpo: /api/pedidos no lo acepta (lo
    // calcula el servidor). Se marca acá, junto con el id de Shopify.
    const { error: errorMarcado } = await sb.from('pedidos')
      .update({ shopify_order_id: orderId, origen: 'tienda_web' })
      .eq('pedido_id', pedidoId)

    if (errorMarcado) {
      // ☠️ El pedido YA existe, creado, pero sin shopify_order_id. Si esto se
      // pierde en silencio, el próximo reintento de Shopify no lo reconoce
      // como duplicado y crea uno segundo. Tiene que hacer ruido para que
      // alguien lo concilie a mano.
      await notificarPedidoWebFallido({
        tiendaId: tienda.id,
        orderName: order.name,
        motivo: `pedido ${pedidoId} creado pero SIN marcar (shopify ${orderId}): ${errorMarcado.message}`,
      })
    }

    // Aviso PROPIO de la venta, ESPERADO. `/api/pedidos` ya manda
    // `notificarVenta()` en cada alta, pero sin `await` (fire-and-forget): en
    // serverless la función se congela apenas responde y ese aviso se puede
    // perder — justo el problema que este proyecto vino a resolver. No se
    // toca `/api/pedidos` para ponerle `await` ahí: eso haría que CADA venta
    // de las tres tiendas espere a Telegram sin timeout, y si Telegram se
    // cuelga, se cuelga el alta de pedidos entera. El webhook manda este
    // ADEMÁS, antes de responder. Puede llegar un mensaje doble por la misma
    // venta — un aviso de más es infinitamente mejor que una venta invisible.
    await notificarPedidoWebCreado({
      tiendaId: tienda.id,
      pedidoId,
      cliente: payload.cliente?.nombre,
      monto: payload.pagos?.[0]?.monto,
      prendas: payload.items.reduce((s, i) => s + (i.cantidad || 1), 0),
    })

    // Confirmación al cliente + nota en su chat (30-nov-2026). Nunca lanza.
    const aviso = await avisarCompraWeb({
      tiendaId: tienda.id,
      cliente: payload.cliente,
      pedidoId,
      monto: Number(order.total_price || payload.pagos?.[0]?.monto || 0),
      ficha: fichaDesdeShopify(order, fotos, { pago: nombrePasarela(order) }),
      via: `Shopify ${order.name || ''}`.trim(),
      idAviso: `compra_web_shopify_${orderId}`,
    })

    // Si el pedido vino de la pasarela (el CRM no pudo crearlo desde la compra),
    // se anota en la compra para que la conciliación no lo cuente como perdido.
    const checkout = atributoDe(order, 'Checkout')
    if (checkout) {
      await sb.from('checkouts_tienda').update({ crm_pedido_id: pedidoId, shopify_order_id: orderId, shopify_order_name: order.name || null })
        .eq('id', checkout).is('crm_pedido_id', null)
    }

    return ok({ creado: true, pedidoId, marcado: !errorMarcado, whatsapp: aviso.confirmacion?.enviado || false })
  } catch (e) {
    const motivo = String(e?.message || e).slice(0, 200)
    await notificarPedidoWebFallido({ tiendaId: tienda.id, orderName: order.name, motivo })
    return ok({ creado: false, motivo })
  }
}

/** La foto del producto, por variante. Viene en el propio webhook cuando existe. */
function fotosDeLineItems(order) {
  const fotos = {}
  for (const li of order.line_items || []) {
    if (li.variant_id && li.image?.src) fotos[String(li.variant_id)] = li.image.src
  }
  return fotos
}
