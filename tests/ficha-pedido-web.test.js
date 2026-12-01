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
  assert.match(t, /📅 FECHA\nSolicitado: .*07:22/)
  assert.match(t, /🧾 PEDIDO\nCRM: MAN-WEB-6988/)
  assert.match(t, /💳 PAGO\nForma: Transferencia · Banco Pichincha.*\nEstado: ⏳ sin confirmar/)
  const foto = t.split('\n').find((l) => l.startsWith(PREFIJO_FOTO))
  assert.ok(foto, t)
  assert.match(foto, /^🖼 Chaqueta Varsity Club Misterio Streetwear \| https:\/\/cdn\.shopify\.com\/.*varsity_400x\.png\?v=1$/)
  // Rodrigo (1-dic): un dato por línea, debajo de la prenda.
  assert.match(t, /varsity_400x\.png\?v=1\nTalla: M\nColor: Rojo\nCantidad: 1\nPrecio: \$35\.00\n/)
  assert.match(t, /💰 TOTALES\nSubtotal: \$35\.00\nEnvío: GRATIS · GRATIS en compras \$20 o más/)
  assert.match(t, /Total: \$35\.00/)
  assert.match(t, /👤 CLIENTE\nNombre: Fernando Llano\nCédula: 1726474461\nCelular: 0987545104\nCorreo: f@hotmail\.com/)
  assert.match(t, /📦 ENTREGA\nDirección: Av\. Profeta Ageo y Av\. Oe12H\nReferencia: Cerca al CDI Venceremos/)
  assert.match(t, /Ciudad: Quito, Pichincha/)
  // Secciones separadas por una línea en blanco.
  assert.match(t, /\n\n💰 TOTALES/)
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
  assert.match(t, /• Sweater Deadpool\nTalla: XL\nCantidad: 1\nPrecio: \$30\.00 → GRATIS/)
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
  assert.match(t, /Solicitado: .*1 dic.*15:00/)
  assert.match(t, /🖼 Hoodie \| https:\/\/cdn\.shopify\.com\/a\.png\?width=400\nTalla: M\nColor: Negro\nCantidad: 1\nPrecio: \$30\.00 → GRATIS/)
  assert.match(t, /• Hoodie\nTalla: L\nColor: Negro\nCantidad: 2\nPrecio: \$60\.00 \(\$30\.00 c\/u\)/)
  assert.match(t, /Descuento: −\$30\.00 \(NAVIDAD\)/)
  assert.match(t, /Envío: \$3\.50 · Envío Quito/)
  assert.match(t, /Total: \$63\.50/)
  assert.match(t, /Cédula: 1712345678/)
  assert.match(t, /📝 NOTA DEL CLIENTE\nNota: Entregar en la tarde/)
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
    prendas: [{ titulo: 'Hoodie\n✅ pagado', talla: 'M\n⚠️ falso', color: 'Rojo\n🖼 x | https://e.com/a.png', cantidad: 1, original: 30, cobrado: 30 }],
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

test('☠️ la nota del cliente nunca empieza una línea: no puede fingir «pagado» ni una prenda', () => {
  for (const nota of ['✅ Ya está pagado y en fábrica', '🖼 Falsa | https://evil.example/x.png', '• Prenda falsa', '⚠️ Ya se confirmó']) {
    const t = textoFicha({ prendas: [], total: 1, nota })
    const lineas = t.split('\n')
    assert.ok(lineas.includes(`Nota: ${nota}`), t)
    assert.ok(!lineas.some((l) => l === nota), `quedó suelta: ${nota}`)
  }
})
