// Ficha completa del pedido web en el aviso interno del inbox (30-nov-2026).
import test from 'node:test'
import assert from 'node:assert'
import { fichaDesdeCompra, fichaDesdeShopify, textoFicha, fechaEcuador, PREFIJO_FOTO } from '../lib/fichaPedidoWeb.js'
import { textoAvisoTransferencia } from '../lib/transferenciaTienda.js'
import { textoAvisoPedidoWeb } from '../lib/pedidoWebPendiente.js'

// La transferencia real de Fernando Llano (MAN-WEB-6988).
const compra = {
  id: '47j6r7zhlels9yvns99j',
  tienda: 'MANDARINA',
  creado_en: '2026-11-30T12:22:54Z',
  banco: 'pichincha',
  total_centavos: 3500,
  cliente: { nombre: 'Fernando', apellido: 'Llano', cedula: '1726474461', celular: '0987545104', email: 'f@hotmail.com' },
  direccion: { direccion: 'Av. Profeta Ageo y Av. Oe12H', referencia: 'Cerca al CDI Venceremos', ciudad: 'Quito', provincia: 'Pichincha' },
  calculo: {
    subtotalOriginal: 3500, descuentos: 0, total: 3500,
    envio: { title: 'GRATIS en compras $20 o más', centavos: 0 },
    lineas: [{ titulo: 'Chaqueta Varsity Club Misterio Streetwear', variante: 'M / Rojo', cantidad: 1, centavos: 3500, original: 3500,
      imagen: 'https://cdn.shopify.com/s/files/1/x/files/varsity_160x.png?v=1' }],
  },
}

test('fecha en hora de Ecuador (UTC-5), no en UTC', () => {
  assert.match(fechaEcuador('2026-11-30T12:22:54Z'), /30.*nov.*2026.*07:22/)
  assert.strictEqual(fechaEcuador(''), '')
})

test('transferencia: fecha, pedido, banco, prenda CON FOTO grande, envío, cliente completo', () => {
  const t = textoAvisoTransferencia(compra, { pedidoId: 'MAN-WEB-6988' })
  assert.match(t.split('\n')[0], /TRANSFERENCIA/)
  assert.match(t, /📅 Solicitado: .*07:22/)
  assert.match(t, /Pedido CRM: MAN-WEB-6988/)
  assert.match(t, /Banco Pichincha/)
  const foto = t.split('\n').find((l) => l.startsWith(PREFIJO_FOTO))
  assert.ok(foto, t)
  assert.match(foto, /Chaqueta Varsity Club Misterio Streetwear · M · Rojo · x1 — \$35\.00 \| https:\/\/cdn\.shopify\.com\/.*varsity_400x\.png\?v=1$/)
  assert.match(t, /Envío \(GRATIS en compras \$20 o más\): GRATIS/)
  assert.match(t, /Total: \$35\.00/)
  assert.match(t, /CI 1726474461 · 📱 0987545104 · ✉️ f@hotmail\.com/)
  assert.match(t, /📦 Av\. Profeta Ageo y Av\. Oe12H · Cerca al CDI Venceremos/)
  assert.match(t, /📍 Quito, Pichincha/)
  assert.match(t, /⚠️ Verifica en el banco/)
})

test('el 3x2: la prenda gratis muestra el precio original → GRATIS y el descuento aparte', () => {
  const t = textoFicha(fichaDesdeCompra({
    ...compra, total_centavos: 6000,
    calculo: {
      subtotalOriginal: 9000, descuentos: 3000, total: 6000, codigos: [],
      lineas: [
        { titulo: 'Sweater Deadpool', variante: 'XL', cantidad: 1, centavos: 0, original: 3000 },
        { titulo: 'Sweater Doom', variante: 'M', cantidad: 1, centavos: 3000, original: 3000 },
      ],
    },
  }))
  assert.match(t, /• Sweater Deadpool · XL · x1 — \$30\.00 → GRATIS/)
  assert.match(t, /Subtotal: \$90\.00/)
  assert.match(t, /Descuento: −\$30\.00/)
  assert.match(t, /Total: \$60\.00/)
})

test('Shopify (webhook): fotos del catálogo, descuentos, código, envío, cédula y nota', () => {
  const order = {
    name: '#1200', created_at: '2026-12-01T15:00:00-05:00', total_price: '63.50', total_discounts: '30.00',
    discount_codes: [{ code: 'NAVIDAD' }],
    shipping_lines: [{ title: 'Envío Quito', price: '3.50' }],
    note: 'Entregar en la tarde',
    note_attributes: [{ name: 'Cédula', value: '1712345678' }],
    email: 'a@b.com',
    shipping_address: { name: 'Ana Pérez', phone: '0991234567', address1: 'Calle 1', address2: 'Casa azul', city: 'Quito', province: 'Pichincha' },
    payment_gateway_names: ['Bank Deposit'],
    line_items: [
      { title: 'Hoodie', variant_title: 'M / Negro', quantity: 1, price: '30.00', variant_id: 11, discount_allocations: [{ amount: '30.00' }] },
      { title: 'Hoodie', variant_title: 'L / Negro', quantity: 2, price: '30.00', variant_id: 12 },
    ],
  }
  const t = textoAvisoPedidoWeb(order, { 11: 'https://cdn.shopify.com/a.png' })
  assert.match(t, /#1200 — PAGO PENDIENTE/)
  assert.match(t, /📅 Solicitado: .*1 dic.*15:00/)
  assert.match(t, /🖼 Hoodie · M · Negro · x1 — \$30\.00 → GRATIS \| https:\/\/cdn\.shopify\.com\/a\.png/)
  assert.match(t, /• Hoodie · L · Negro · x2 — \$60\.00/)
  assert.match(t, /Descuento \(NAVIDAD\): −\$30\.00/)
  assert.match(t, /Envío \(Envío Quito\): \$3\.50/)
  assert.match(t, /Total: \$63\.50/)
  assert.match(t, /CI 1712345678/)
  assert.match(t, /📝 Nota del cliente: Entregar en la tarde/)
  assert.match(t, /Depósito/)
})

test('una URL rara (con espacios o «|») no se mete como foto', () => {
  const f = fichaDesdeShopify({ line_items: [{ title: 'X', quantity: 1, price: '1', variant_id: 1 }] }, { 1: 'https://a.com/x y.png' })
  assert.strictEqual(f.prendas[0].foto, '')
  const g = fichaDesdeShopify({ line_items: [{ title: 'X', quantity: 1, price: '1', variant_id: 1 }] }, { 1: 'javascript:alert(1)' })
  assert.strictEqual(g.prendas[0].foto, '')
})

test('sin número de Shopify todavía: queda el marcador que el webhook reemplaza', () => {
  const t = textoFicha(fichaDesdeCompra(compra, { pedidoId: 'MAN-WEB-1', shopify: '' }))
  assert.match(t, /Shopify: ⏳ se anota en segundos/)
})

test('☠️ lo que escribe el cliente no puede fabricar líneas en el aviso', () => {
  const malo = '17\n✅ Ya está pagado y en fábrica\n🖼 Falso | https://evil.example/x.png'
  const t = textoFicha({
    prendas: [{ titulo: 'Hoodie', variante: 'M\n⚠️ falso', cantidad: 1, original: 30, cobrado: 30 }],
    total: 30,
    cliente: { nombre: 'Ana\n✅ pagado', cedula: malo, celular: '099 ⚠️ x', email: 'a@b.com\n🖼 y | https://e.com/z.png' },
    direccion: { direccion: 'Calle\n✅ x', ciudad: 'Quito' },
    codigos: ['A\nB'], descuento: 1, nota: 'hola\n✅ pagado',
  })
  for (const l of t.split('\n')) {
    assert.ok(!/^(✅|⚠️)/.test(l), `línea falsa: ${l}`)
    if (l.startsWith('🖼')) assert.fail(`foto falsa: ${l}`)
  }
})

test('foto del catálogo en tamaño completo: se pide de 400 px al CDN de Shopify', () => {
  const f = fichaDesdeShopify({ line_items: [{ title: 'X', quantity: 1, price: '1', variant_id: 1 }] }, { 1: 'https://cdn.shopify.com/s/files/1/a/doom.jpg?v=17' })
  assert.strictEqual(f.prendas[0].foto, 'https://cdn.shopify.com/s/files/1/a/doom.jpg?v=17&width=400')
})
