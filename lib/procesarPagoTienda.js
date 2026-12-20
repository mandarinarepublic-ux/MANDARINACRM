// lib/procesarPagoTienda.js — Lo que pasa cuando Payphone devuelve al cliente a
// /pagar/respuesta después de la Cajita.
//
//   1. Confirmar en Payphone (≤ 5 min o lo revierte solo).
//   2. Comprobar que lo cobrado es EXACTAMENTE el total guardado de esa compra.
//   3. Tomar la compra con candado (CREANDO) y crear el pedido PAGADO en Shopify.
//
// ☠️ Si el pago se aprobó y el pedido NO se pudo crear, hay plata cobrada sin
//    pedido: queda en ERROR con todo el detalle y sale una ALERTA (registrarEvento
//    nivel 'error' → Telegram). Nunca se revierte solo: lo decide una persona.
import { confirmarCajita } from './payphone'
import { idDeCtx } from './checkoutTienda'
import { leerCheckout, actualizarCheckout, tomarParaCrear, conDisenosGuardados } from './db/checkouts'
import { crearPedidoPagado } from './shopifyCheckout'
import { crearPedidoTiendaCRM } from './pedidoTiendaCRM'
import { payloadPedidoTarjeta } from './transferenciaTienda'
import { avisarCompraWeb } from './avisarCompraWeb'
import { fichaDesdeCompra } from './fichaPedidoWeb'
import { tiendaPago } from './cuentasBancarias'
import { getSupabase } from './supabase'
import { registrarEvento } from './eventos'

/**
 * Devuelve { estado: 'PAGADO'|'RECHAZADO'|'ERROR'|'INVALIDO', pedido?, mensaje }.
 * Idempotente: una recarga de la página no crea un segundo pedido.
 */
export async function procesarRespuestaPago({ id, clientTransactionId }) {
  const checkoutId = idDeCtx(clientTransactionId)
  if (!checkoutId || !id) return { estado: 'INVALIDO', mensaje: 'Faltan datos del pago' }

  const c = await leerCheckout(checkoutId)
  if (!c) return { estado: 'INVALIDO', mensaje: 'No encontramos esta compra' }
  if (c.estado === 'PAGADO') return { estado: 'PAGADO', pedido: c.crm_pedido_id || c.shopify_order_name, mensaje: 'Pago recibido' }
  if (c.estado === 'CREANDO') return { estado: 'PAGADO', pedido: null, mensaje: 'Pago recibido, estamos registrando tu pedido' }

  let pago
  try {
    pago = await confirmarCajita({ id, clientTxId: clientTransactionId })
  } catch (e) {
    await registrarEvento({
      fuente: 'otro', nivel: 'error',
      mensaje: `Pago en tienda: no se pudo confirmar en Payphone (${checkoutId}): ${e.message}`,
      detalle: { checkoutId, payphoneId: id, clientTransactionId },
    })
    await actualizarCheckout(checkoutId, { error: `confirm: ${e.message}` }).catch(() => {})
    return { estado: 'ERROR', mensaje: 'No pudimos confirmar el pago. Si se te cobró, escríbenos por WhatsApp.' }
  }

  if (!pago.aprobada) {
    await actualizarCheckout(checkoutId, {
      estado: 'COTIZADO', payphone_detalle: pago, error: `rechazado: ${pago.mensaje || pago.transactionStatus}`,
    }).catch(() => {})
    return { estado: 'RECHAZADO', mensaje: pago.mensaje || 'El pago no fue aprobado' }
  }

  // Lo cobrado tiene que ser lo guardado. Si no cuadra, NO se crea el pedido.
  if (pago.amount !== c.total_centavos) {
    await actualizarCheckout(checkoutId, {
      estado: 'ERROR', payphone_tx_id: pago.transactionId, payphone_detalle: pago,
      error: `monto distinto: cobrado ${pago.amount} vs esperado ${c.total_centavos}`,
    }).catch(() => {})
    await registrarEvento({
      fuente: 'otro', nivel: 'error',
      mensaje: `Pago en tienda COBRADO con monto distinto (${checkoutId}): $${(pago.amount / 100).toFixed(2)} vs $${((c.total_centavos || 0) / 100).toFixed(2)}. Payphone #${pago.transactionId}. Revisar a mano.`,
      detalle: { checkoutId, pago },
    })
    return { estado: 'ERROR', mensaje: 'Recibimos tu pago pero hay una diferencia en el monto. Te contactaremos por WhatsApp.' }
  }

  let tomado = await tomarParaCrear(checkoutId)
  if (!tomado) {
    // Otra pestaña/recarga ya lo está creando o lo creó.
    const ya = await leerCheckout(checkoutId)
    // ☠️ Cobrado con tarjeta DESPUÉS de haber subido un comprobante de
    // transferencia (cambió de método a medias): la plata entró dos veces o el
    // pedido existe por la otra vía. Nunca en silencio.
    if (ya?.metodo === 'TRANSFERENCIA' || ya?.comprobante_url) {
      await registrarEvento({
        fuente: 'otro', nivel: 'error', pedidoId: ya?.crm_pedido_id || undefined,
        mensaje: `☠️ Pago con TARJETA aprobado en una compra que ya tenía comprobante de transferencia (${checkoutId}): $${(pago.amount / 100).toFixed(2)}, Payphone #${pago.transactionId}. Revisar si cobró dos veces.`,
        detalle: { checkoutId, pago },
      })
      return { estado: 'PAGADO', pedido: ya?.crm_pedido_id || null, mensaje: 'Pago recibido. Te contactaremos por WhatsApp para confirmar tu pedido.' }
    }
    return { estado: 'PAGADO', pedido: ya?.crm_pedido_id || ya?.shopify_order_name || null, mensaje: 'Pago recibido' }
  }

  // 🎨 El diseño de «Personaliza», a nuestro Cloudinary antes de armar el pedido.
  tomado = await conDisenosGuardados(tomado)

  // 💳 (30-nov-2026) PRIMERO el pedido del CRM, desde la compra: trae el precio
  // con descuento, el envío, la cédula real y el cobro de Payphone. Antes lo
  // creaba el webhook de Shopify y perdía todo eso (MAN-WEB-6989: $90 en vez de $60).
  const monto = pago.amount / 100
  let crmPedidoId = null
  let falloCRM = null
  try {
    crmPedidoId = (await crearPedidoTiendaCRM(payloadPedidoTarjeta(tomado, pago))).pedidoId
    await actualizarCheckout(checkoutId, { crm_pedido_id: crmPedidoId, payphone_tx_id: pago.transactionId, payphone_detalle: pago })
  } catch (e) {
    falloCRM = e.message
  }

  // DESPUÉS Shopify (inventario y respaldo). Con pedido del CRM lleva la etiqueta
  // que hace que el webhook NO lo cree otra vez; sin él, el webhook lo crea.
  let shop = null
  let falloShopify = null
  try {
    shop = await crearPedidoPagado({
      tienda: tomado.tienda, checkout: tomado, cobradoCentavos: pago.amount, payphone: pago, crmPedidoId,
    })
  } catch (e) {
    falloShopify = e.message
  }

  if (!crmPedidoId && !shop) {
    await actualizarCheckout(checkoutId, {
      estado: 'ERROR', payphone_tx_id: pago.transactionId, payphone_detalle: pago,
      error: `crm: ${falloCRM} · shopify: ${falloShopify}`,
    }).catch(() => {})
    await registrarEvento({
      fuente: 'otro', nivel: 'error',
      mensaje: `☠️ Pago en tienda COBRADO SIN PEDIDO (${checkoutId}): $${monto.toFixed(2)}, Payphone #${pago.transactionId}. CRM: ${falloCRM} · Shopify: ${falloShopify}`,
      detalle: { checkoutId, pago, cliente: tomado.cliente },
    })
    return { estado: 'ERROR', mensaje: 'Recibimos tu pago. Estamos registrando tu pedido y te escribiremos por WhatsApp.' }
  }

  const error = [falloCRM && `crm: ${falloCRM}`, falloShopify && `shopify: ${falloShopify}`].filter(Boolean).join(' · ') || null
  await actualizarCheckout(checkoutId, {
    estado: 'PAGADO', payphone_tx_id: pago.transactionId, payphone_detalle: pago, error,
    // ☠️ Solo si se conocen: el webhook puede haberlos anotado ya, y un null acá los borraría.
    ...(shop?.orderId ? { shopify_order_id: shop.orderId, shopify_order_name: shop.orderName || null } : {}),
  }).catch(() => {})
  if (crmPedidoId && shop?.orderId) {
    await getSupabase().from('pedidos').update({ shopify_order_id: shop.orderId }).eq('pedido_id', crmPedidoId)
  }

  if (falloShopify) {
    await registrarEvento({
      fuente: 'shopify', nivel: 'error', pedidoId: crmPedidoId,
      mensaje: `Pago en tienda: ${crmPedidoId} está en el CRM y cobrado ($${monto.toFixed(2)}), pero NO se creó en Shopify (inventario sin descontar): ${falloShopify}`,
    })
  }
  if (falloCRM) {
    // El pedido de Shopify salió SIN la etiqueta: el webhook lo crea en el CRM (respaldo).
    await registrarEvento({
      fuente: 'otro', nivel: 'aviso',
      mensaje: `Pago en tienda: el CRM no creó el pedido desde la compra (${checkoutId}); lo crea el webhook de Shopify. ${falloCRM}`,
    })
  } else {
    await registrarEvento({
      fuente: 'otro', nivel: 'ok', pedidoId: crmPedidoId,
      mensaje: `Pago en tienda: ${crmPedidoId}${shop?.orderName ? ` (Shopify ${shop.orderName})` : ''} pagado con tarjeta ($${monto.toFixed(2)}, Payphone #${pago.transactionId})`,
      detalle: { checkoutId, orderId: shop?.orderId || null },
    })
  }

  // Al cliente (WhatsApp) y al vendedor (nota en el chat). Nunca lanza.
  let whatsapp = false
  if (crmPedidoId) {
    // Si el webhook de Shopify ya llegó, la compra tiene el número: va en la nota.
    // Si llega después, el webhook lo completa en la nota (carrera cubierta por los dos lados).
    const releida = shop?.orderName ? null : await leerCheckout(checkoutId).catch(() => null)
    const r = await avisarCompraWeb({
      tiendaId: tiendaPago(tomado.tienda),
      cliente: { nombre: [tomado.cliente?.nombre, tomado.cliente?.apellido].filter(Boolean).join(' '), celular: tomado.cliente?.celular },
      pedidoId: crmPedidoId,
      monto,
      // Sin read_orders el número de Shopify no se conoce acá: queda «⏳» y el
      // webhook lo escribe en la nota apenas llega (app/api/shopify/pedidos).
      ficha: fichaDesdeCompra(tomado, {
        shopify: shop?.orderName || releida?.shopify_order_name || '',
        pago: [
          `Tarjeta${pago.cardBrand ? ` ${pago.cardBrand}` : ''}${pago.lastDigits ? ` ****${pago.lastDigits}` : ''}`,
          `Payphone #${pago.transactionId} (autorización ${pago.authorizationCode || '-'})`,
        ].join(' · '),
      }),
      via: 'tarjeta (Payphone)',
      idAviso: `compra_web_${checkoutId}`,
    })
    whatsapp = !!r.confirmacion?.enviado
  }

  return { estado: 'PAGADO', pedido: crmPedidoId || shop?.orderName || null, whatsapp, mensaje: 'Pago recibido' }
}
