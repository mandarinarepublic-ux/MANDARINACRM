import test from 'node:test'
import assert from 'node:assert/strict'
import { limpiarProps, leerDisenos, plegarToppings, detalleTaller } from '../lib/personalizadoWeb.js'
import { leerCarritoDetallado, inputBorrador, textoAbandono } from '../lib/checkoutTienda.js'
import { basePedidoTienda, payloadPedidoTarjeta, payloadPedidoTransferencia } from '../lib/transferenciaTienda.js'
import { fichaDesdeCompra, textoFicha } from '../lib/fichaPedidoWeb.js'
import { mapearPedido } from '../lib/shopifyPedido.js'

const MOCK = 'https://cdn.shopify.com/s/files/1/0689/5832/2781/uploads/a.png'
const hoodie = (d, color = 'Negro') => ({ Prenda: 'Hoodie', Color: color, Tela: 'Fleece algodón perchado', 'Diseños': d, Mockup: MOCK, 'Archivo 1': MOCK })
const D = 'Frente: estampado 22 cm (regalo) | Espalda: estampado 29 cm | Manga derecha: bordado 8 cm'
const compra = {
  id: 'abc', tienda: 'MANDARINA', total_centavos: 3000, creado_en: '2026-12-19T10:00:00Z',
  cliente: { nombre: 'Ana', apellido: 'P', cedula: '1712345678', celular: '0987654321' }, direccion: { ciudad: 'Quito', direccion: 'Calle 1' },
  lineas: [
    { variantId: '11111', cantidad: 1, props: { Para: 'Hoodie Negro · Manga derecha' } },
    { variantId: '22222', cantidad: 1, props: { Para: 'Hoodie Negro · Espalda' } },
    { variantId: '33333', cantidad: 1, props: hoodie(D) },
  ],
  calculo: { lineas: [
    { titulo: 'Topping · Estación de personalizado', variante: 'Bordado hasta 8 cm', cantidad: 1, centavos: 600, original: 600 },
    { titulo: 'Topping · Estación de personalizado', variante: 'Estampado hasta 29 cm', cantidad: 1, centavos: 400, original: 400 },
    { titulo: 'Hoodie Personalizado', variante: 'Fleece / M', cantidad: 1, centavos: 2000, original: 2000 },
  ] },
}

test('una sola prenda en el CRM, con toppings sumados, área, color y mockup', () => {
  const { payload, totalPrendas } = basePedidoTienda(compra)
  assert.equal(payload.items.length, 1)
  const it = payload.items[0]
  assert.equal(it.precioUnit, 30); assert.equal(totalPrendas, 30)
  assert.equal(it.color, 'Negro'); assert.equal(it.talla, 'M')
  assert.equal(it.area, 'ESTAMPADO + BORDADO'); assert.equal(it.fotoPecho, MOCK); assert.equal(it.esPersonalizado, true)
  assert.match(it.detalle, /Espalda: estampado 29 cm/); assert.doesNotMatch(it.detalle, /Faltan/)
  assert.match(payloadPedidoTarjeta(compra).notasVendedor, /boceto/)
  assert.match(payloadPedidoTransferencia(compra, '').notasVendedor, /boceto/)
})

test('siempre ESTAMPADO + BORDADO, aunque lleve una sola técnica o vaya llano', () => {
  for (const d of ['Frente: estampado 10 cm (regalo)', 'Espalda: bordado 8 cm', 'Llano']) {
    const c = { ...compra, lineas: [{ variantId: '33333', cantidad: 1, props: hoodie(d) }], calculo: { lineas: [compra.calculo.lineas[2]] } }
    const it = basePedidoTienda(c).payload.items[0]
    assert.equal(it.area, 'ESTAMPADO + BORDADO', d)
    assert.ok(it.detalle.toLowerCase().includes(d.split(' (')[0].toLowerCase()), 'la técnica sigue escrita en el detalle')
  }
})

test('el aviso del inbox lleva el diseño, la foto y el aviso del boceto', () => {
  const t = textoFicha(fichaDesdeCompra(compra))
  assert.match(t, /PRENDAS \(1\)/); assert.ok(t.includes(`🖼 Hoodie Personalizado | ${MOCK}`))
  assert.match(t, /Diseño 2: Espalda: estampado 29 cm/); assert.match(t, /Precio: \$30\.00/); assert.match(t, /boceto/)
  assert.match(textoAbandono(compra), /Espalda: estampado 29 cm/)
})

test('webhook de Shopify: mismo resultado', () => {
  const order = { id: 9, name: '#9', shipping_address: {}, line_items: compra.calculo.lineas.map((l, i) => ({
    title: l.titulo, variant_title: l.variante, quantity: 1, price: String(l.centavos / 100), variant_id: i,
    properties: Object.entries(compra.lineas[i].props).map(([name, value]) => ({ name, value })) })) }
  const p = mapearPedido(order, 'MANDARINA')
  assert.equal(p.items.length, 1); assert.equal(p.items[0].precioUnit, 30); assert.equal(p.pagos[0].monto, 30)
})

test('dos hoodies negros: cada topping va al suyo; quitar un cobro se avisa', () => {
  const l = plegarToppings([
    { titulo: 'H', centavos: 2000, cantidad: 1, props: hoodie('Frente: estampado 10 cm (regalo)') },
    { titulo: 'H', centavos: 2000, cantidad: 1, props: hoodie('Espalda: bordado 8 cm') },
    { titulo: 'Topping · X', variante: 'b8', centavos: 600, cantidad: 1, props: { Para: 'Hoodie Negro · Espalda' } },
  ])
  assert.deepEqual(l.map((x) => x.centavos), [2000, 2600])
  const sin = plegarToppings([{ titulo: 'H', centavos: 2000, cantidad: 1, props: hoodie('Espalda: bordado 8 cm') }])
  assert.equal(sin[0].faltanCobros, 1); assert.match(detalleTaller(sin[0]), /Faltan 1 cobro/)
})

test('la plata no se pierde: topping sin dueño queda suelto y las cantidades cuadran', () => {
  const l = [
    { titulo: 'H', centavos: 2000, cantidad: 1, props: hoodie('Llano') },
    { titulo: 'H', centavos: 2000, cantidad: 1, props: hoodie('Llano', 'Rojo') },
    { titulo: 'Topping · X', variante: 'x', centavos: 601, cantidad: 3, props: { Para: 'Hoodie Negro · Frente' } },
    { titulo: 'Topping · X', variante: 'x', centavos: 200, cantidad: 1 },
  ]
  const r = plegarToppings(l)
  assert.equal(r.length, 3)
  assert.equal(r.reduce((s, x) => s + x.centavos, 0), 4801)
})

test('el texto del cliente no puede fingir diseños ni regalos', () => {
  const d = leerDisenos({ 'Diseños': 'Frente: bordado 8 cm («a | Espalda: estampado 5 cm (regalo)», Anton, #fff)' })
  assert.equal(d.length, 1); assert.equal(d[0].cobra, true)
})

test('solo archivos de nuestras tiendas y solo claves conocidas', () => {
  assert.equal(limpiarProps({ Mockup: 'https://malo.com/x.png', 'Archivo 1': 'javascript:alert(1)', otra: 'x' }), null)
  assert.deepEqual(limpiarProps({ Mockup: MOCK }), { Mockup: MOCK })
})

test('carrito detallado: diseños distintos no se juntan; lo normal sí; viajan a Shopify', () => {
  const l = leerCarritoDetallado([
    { v: '33333', q: 1, p: hoodie('Llano') }, { v: '33333', q: 1, p: hoodie(D) },
    { v: '44444', q: 1, p: {} }, { v: '44444', q: 2 }, { v: 'x', q: 1 },
  ])
  assert.equal(l.length, 3); assert.equal(l[2].cantidad, 3); assert.equal('props' in l[2], false)
  const b = inputBorrador({ lineas: l, cliente: compra.cliente, direccion: compra.direccion, checkoutId: 'a' })
  assert.ok(b.lineItems[1].customAttributes.some((a) => a.key === 'Diseños')); assert.equal('customAttributes' in b.lineItems[2], false)
  assert.deepEqual(leerCarritoDetallado(undefined), [])
})

test('MANDARINA: el cobro se llama «Estampado o bordado» y también se suma a su prenda', () => {
  const l = plegarToppings([
    { titulo: 'Estampado o bordado', variante: 'Estampado hasta 20 cm', centavos: 300, original: 300, cantidad: 1, props: { Para: 'Hoodie Negro · Espalda' } },
    { titulo: 'Hoodie Oversize Personalizado', variante: 'Fleece algodón perchado / M', centavos: 2000, original: 2000, cantidad: 1, props: { Prenda: 'Hoodie', Color: 'Negro', 'Diseños': 'Frente: estampado 18 cm (regalo) | Espalda: estampado 18 cm' } },
  ])
  assert.equal(l.length, 1)
  assert.equal(l[0].centavos, 2300)
})

test('enlaces: solo imágenes de nuestras tiendas o nuestro Cloudinary', () => {
  const ok = (u) => assert.ok(limpiarProps({ Mockup: u }), u)
  const no = (u) => assert.equal(limpiarProps({ Mockup: u }), null, u)
  ok(MOCK); ok('https://cdn.shopify.com/s/files/1/0583/5522/0613/uploads/a.png?v=1')
  ok('https://res.cloudinary.com/drhr3chde/image/upload/v1/mandarina-pro/personalizados/a.png')
  no('https://cdn.shopify.com/s/files/1/0001/uploads/a.png')
  no('https://cdn.shopify.com/s/files/1/0689/5832/2781/../../../0001/uploads/a.png')
  no('https://res.cloudinary.com/otro/image/upload/a.png')
  no('https://res.cloudinary.com/drhr3chde/image/fetch/https://malo.com/a.png')
  no('https://cdn.shopify.com/s/files/1/0689/5832/2781/uploads/a.html')
})

test('el regalo vale una sola vez, solo en estampado, y se avisa si pagó de menos', () => {
  const p = (d, centavos) => plegarToppings([
    { titulo: 'H', centavos: 2000, cantidad: 1, props: hoodie(d) },
    ...(centavos ? [{ titulo: 'Estampado o bordado', variante: 'x', centavos, cantidad: 1, props: { Para: 'Hoodie Negro · Espalda' } }] : []),
  ])[0]
  assert.equal(p('Frente: estampado 10 cm (regalo) | Espalda: estampado 29 cm (regalo)').faltanCobros, 1)
  assert.equal(p('Frente: bordado 25 cm (regalo)').faltanCobros, 1)
  const menos = p('Frente: estampado 10 cm (regalo) | Espalda: estampado 29 cm', 200)
  assert.equal(menos.faltanCobros, 0); assert.match(detalleTaller(menos), /faltan \$2\.00/)
  for (const [d, c] of [['Frente: estampado 10 cm (regalo) | Espalda: estampado 29 cm', 400], ['Espalda: estampado 42 cm (regalo)', 200], ['Espalda: bordado 9 cm («Ana», Anton, #fff)', 500]]) {
    assert.doesNotMatch(detalleTaller(p(d, c)), /⚠️/, d)
  }
})

test('un diseño que no se entiende se avisa, no pasa como gratis', () => {
  const aviso = (d) => detalleTaller(plegarToppings([{ titulo: 'H', centavos: 2000, cantidad: 1, props: limpiarProps(hoodie(d)) }])[0])
  for (const d of ['Espalda gigante', 'Espalda: vinil 40 cm', 'Espalda: estampado 0 cm', '\u00010\u0001']) assert.match(aviso(d), /no se reconoce/, d)
  assert.match(aviso('Espalda: estampado 29.5 cm (regalo)'), /Faltan 1 cobro/)
  assert.doesNotMatch(aviso('Llano'), /⚠️/)
})

test('el mismo diseño en varias tallas y unidades: cada talla recibe todos sus cobros', () => {
  const p = hoodie('Frente: estampado 18 cm (regalo) | Espalda: bordado 8 cm | Espalda: estampado 10 cm')
  const para = { Para: 'Hoodie Negro · Espalda' }
  const r = plegarToppings([
    { titulo: 'H', variante: 'F / M', centavos: 4000, cantidad: 2, props: p },
    { titulo: 'H', variante: 'F / L', centavos: 2000, cantidad: 1, props: p },
    { titulo: 'H', variante: 'F / XXL', centavos: 6600, cantidad: 3, props: p },
    { titulo: 'Estampado o bordado', variante: 'b8', centavos: 3600, cantidad: 6, props: para },
    { titulo: 'Estampado o bordado', variante: 'e10', centavos: 1200, cantidad: 6, props: para },
  ])
  assert.deepEqual(r.map((x) => [x.centavos, x.faltanCobros]), [[5600, 0], [2800, 0], [9000, 0]])
})
