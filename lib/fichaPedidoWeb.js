// lib/fichaPedidoWeb.js — La FICHA completa de un pedido de la tienda web para el
// aviso INTERNO del inbox (30-nov-2026). Puro: sin red, sin base, sin '@/'.
//
// Rodrigo: «no solo la foto del comprobante: toda la información de Shopify del
// pedido, con fotos de los productos y la fecha en que se hizo». Una sola forma
// para los tres avisos (transferencia, pagado con tarjeta, pendiente de pago),
// armada desde la COMPRA de la pasarela o desde el pedido de SHOPIFY (webhook).
//
// 🖼 Las prendas con foto van en una línea `🖼 <texto> | <url>`: el inbox la
// dibuja como miniatura (components/Components.jsx → AvisoInterno). Un inbox sin
// ese cambio la muestra como texto con el enlace: nada se rompe.

import { tallaYColor } from './shopifyPedido.js'

export const PREFIJO_FOTO = '🖼 '

const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
const dinero = (n) => `$${num(n).toFixed(2)}`
// ☠️ TODO lo que escribe el cliente pasa por acá: sin saltos de línea no puede
// fabricar una línea falsa en el aviso («✅ Ya está pagado», una foto, un ⚠️).
const limpio = (v) => String(v ?? '').replace(/[\s\u2028\u2029]+/g, ' ').trim()
// Una URL sin espacios ni «|» (separador de la línea de foto).
const urlSegura = (u) => (/^https:\/\/[^\s|]+$/.test(String(u || '')) ? String(u) : '')

/** Fecha y hora en Ecuador: «lun, 30 nov 2026, 07:22». */
export function fechaEcuador(iso) {
  const d = new Date(iso || '')
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('es-EC', {
    timeZone: 'America/Guayaquil', weekday: 'short', day: 'numeric', month: 'short',
    year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  })
}

// La miniatura de Shopify de 160 px se ve borrosa: se pide la de 400.
// La foto del catálogo llega en tamaño completo (MB): el CDN de Shopify la
// achica con `width`. Así la miniatura del inbox no descarga la original.
function fotoGrande(u) {
  const s = String(u || '')
  if (/_(\d{2,4})x(\.\w+)(\?|$)/.test(s)) return urlSegura(s.replace(/_(\d{2,4})x(\.\w+)(\?|$)/, '_400x$2$3'))
  if (/^https:\/\/cdn\.shopify\.com\//.test(s) && !/[?&]width=/.test(s)) return urlSegura(`${s}${s.includes('?') ? '&' : '?'}width=400`)
  return urlSegura(s)
}

/** Desde la compra de la pasarela (crm.checkouts_tienda). */
export function fichaDesdeCompra(c, extra = {}) {
  const calc = c?.calculo || {}
  const cli = c?.cliente || {}
  const dir = c?.direccion || {}
  const prendas = (calc.lineas || []).map((l) => ({
    titulo: l.titulo,
    variante: String(l.variante || '').split('/').map((s) => s.trim()).filter(Boolean).join(' · '),
    cantidad: num(l.cantidad) || 1,
    original: num(l.original ?? l.centavos) / 100,
    cobrado: num(l.centavos) / 100,
    foto: fotoGrande(l.imagen),
  }))
  const codigos = (calc.codigos || []).map((x) => (typeof x === 'string' ? x : x?.code || x?.codigo)).filter(Boolean)
  if (c?.descuento && !codigos.includes(c.descuento)) codigos.push(c.descuento)
  return {
    fecha: c?.creado_en,
    compra: c?.id,
    prendas,
    subtotalOriginal: num(calc.subtotalOriginal) / 100 || prendas.reduce((s, p) => s + p.original, 0),
    descuento: num(calc.descuentos) / 100,
    codigos,
    envio: calc.envio ? { titulo: calc.envio.title, monto: num(calc.envio.centavos) / 100 } : null,
    total: num(c?.total_centavos ?? calc.total) / 100,
    cliente: {
      nombre: [cli.nombre, cli.apellido].filter(Boolean).join(' '),
      cedula: cli.cedula, celular: cli.celular, email: cli.email,
    },
    direccion: { direccion: dir.direccion, referencia: dir.referencia, ciudad: dir.ciudad, provincia: dir.provincia },
    ...extra,
  }
}

/** Desde el pedido de Shopify (webhook REST). `fotos`: { [variantId]: url }. */
export function fichaDesdeShopify(order, fotos = {}, extra = {}) {
  const env = order?.shipping_address || {}
  const prendas = (order?.line_items || []).map((li) => {
    const cantidad = parseInt(li.quantity || 1, 10) || 1
    const original = num(li.price) * cantidad
    const desc = (li.discount_allocations || []).reduce((s, d) => s + num(d?.amount), 0)
    const { talla, color } = tallaYColor(li.variant_title)
    return {
      titulo: li.title,
      variante: [talla, color].filter(Boolean).join(' · '),
      cantidad,
      original,
      cobrado: Math.max(0, original - desc),
      foto: fotoGrande(fotos[li.variant_id] || fotos[String(li.variant_id)] || li.image?.src),
    }
  })
  const envio = (order?.shipping_lines || [])[0]
  const cedula = (order?.note_attributes || []).find((a) => /c[ée]dula/i.test(String(a?.name || '')))?.value
  return {
    fecha: order?.created_at,
    shopify: order?.name,
    prendas,
    subtotalOriginal: prendas.reduce((s, p) => s + p.original, 0),
    descuento: num(order?.total_discounts),
    codigos: (order?.discount_codes || []).map((d) => d?.code).filter(Boolean),
    envio: envio ? { titulo: envio.title, monto: num(envio.discounted_price ?? envio.price) } : null,
    total: num(order?.total_price),
    cliente: {
      nombre: env.name || [order?.customer?.first_name, order?.customer?.last_name].filter(Boolean).join(' '),
      cedula: cedula || '',
      celular: env.phone || order?.customer?.phone || order?.phone || '',
      email: order?.email || order?.customer?.email || '',
    },
    direccion: { direccion: env.address1, referencia: env.address2, ciudad: env.city, provincia: env.province },
    nota: order?.note,
    ...extra,
  }
}

/**
 * El texto del aviso.
 * f: { titulo, fecha, pedidoId, shopify, compra, pago, estadoPago, extras[], prendas[],
 *      subtotalOriginal, descuento, codigos[], envio, total, cliente, direccion, nota, pie[] }
 */
export function textoFicha(f = {}) {
  const prendas = f.prendas || []
  const lineaPrenda = (p) => {
    const precio = p.cobrado < p.original - 0.005
      ? `${dinero(p.original)} → ${p.cobrado === 0 ? 'GRATIS' : dinero(p.cobrado)}`
      : dinero(p.cobrado)
    const texto = [limpio(p.titulo) || 'Producto', limpio(p.variante)].filter(Boolean).join(' · ') + ` · x${p.cantidad || 1} — ${precio}`
    return p.foto ? `${PREFIJO_FOTO}${texto} | ${p.foto}` : `• ${texto}`
  }
  const cli = f.cliente || {}
  const dir = f.direccion || {}
  const contacto = [
    limpio(cli.cedula) && `CI ${limpio(cli.cedula)}`,
    limpio(cli.celular) && `📱 ${limpio(cli.celular)}`,
    limpio(cli.email) && `✉️ ${limpio(cli.email)}`,
  ].filter(Boolean).join(' · ')
  const lugar = [dir.ciudad, dir.provincia].filter(Boolean).join(', ')
  const hayDescuento = num(f.descuento) > 0.005
  const ids = [
    `Pedido CRM: ${limpio(f.pedidoId) || '—'}`,
    f.shopify !== undefined ? `Shopify: ${limpio(f.shopify) || '⏳ se anota en segundos'}` : null,
  ].filter(Boolean).join(' · ')

  return [
    f.titulo || '🛒 PEDIDO DE LA TIENDA WEB',
    f.fecha ? `📅 Solicitado: ${fechaEcuador(f.fecha)}` : null,
    `🧾 ${ids}`,
    f.pago ? `💳 Pago: ${limpio(f.pago)}${f.estadoPago ? ` — ${f.estadoPago}` : ''}` : null,
    ...(f.extras || []).map(limpio),
    '',
    `🛍️ PRENDAS (${prendas.reduce((s, p) => s + (p.cantidad || 1), 0)})`,
    ...(prendas.length ? prendas.map(lineaPrenda) : ['• (sin productos)']),
    '',
    (hayDescuento || f.envio) ? `Subtotal: ${dinero(f.subtotalOriginal)}` : null,
    hayDescuento ? `Descuento${f.codigos?.length ? ` (${f.codigos.map(limpio).join(', ')})` : ''}: −${dinero(f.descuento)}` : null,
    f.envio ? `Envío${f.envio.titulo ? ` (${limpio(f.envio.titulo)})` : ''}: ${num(f.envio.monto) ? dinero(f.envio.monto) : 'GRATIS'}` : null,
    `Total: ${dinero(f.total)}`,
    '',
    `👤 ${limpio(cli.nombre) || 'Cliente web'}`,
    contacto || null,
    dir.direccion ? `📦 ${[dir.direccion, dir.referencia].map(limpio).filter(Boolean).join(' · ')}` : null,
    lugar ? `📍 ${lugar}` : null,
    limpio(f.nota) ? `📝 Nota del cliente: ${limpio(f.nota)}` : null,
    ...((f.pie || []).length ? ['', ...f.pie] : []),
  ].filter((l) => l !== null && l !== undefined).join('\n')
}
