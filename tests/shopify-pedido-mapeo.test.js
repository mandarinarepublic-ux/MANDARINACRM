import test from 'node:test'
import assert from 'node:assert'
import { normalizarCelular, identificacionPendiente, tallaYColor, estaPagado, mapearPedido } from '../lib/shopifyPedido.js'

test('el celular queda en 10 dígitos venga como venga', () => {
  for (const entrada of ['+593960643698', '0960643698', '+593 96 064 3698', '593960643698']) {
    assert.strictEqual(normalizarCelular(entrada), '0960643698', `falló con ${entrada}`)
  }
})

test('sin teléfono devuelve vacío, no basura', () => {
  assert.strictEqual(normalizarCelular(null), '')
  assert.strictEqual(normalizarCelular(''), '')
})

test('☠️ un número irreconocible devuelve vacío, no fabrica en silencio', () => {
  // Estos números NO se ajustan a ninguna de las tres formas válidas:
  // - 10 dígitos que empiezan en 0
  // - 12 dígitos que empiezan en 593
  // - 9 dígitos (se antepone el 0)
  assert.strictEqual(normalizarCelular('+1 415 555 0123'), '', 'teléfono extranjero')
  assert.strictEqual(normalizarCelular('123'), '', 'muy corto')
  assert.strictEqual(normalizarCelular('abcdef'), '', 'no es número')
  assert.strictEqual(normalizarCelular('1234567890123'), '', '13 dígitos, es demasiado')
})

test('☠️ la identificación lleva GUION MEDIO: el guion bajo no pasa la validación', () => {
  const id = identificacionPendiente('0960643698')
  assert.strictEqual(id, 'PENDIENTE-0960643698')
  assert.ok(/^[A-Za-z0-9-]{3,20}$/.test(id), 'tiene que pasar validarIdentificacion de PASAPORTE')
  assert.ok(!id.includes('_'), 'un guion bajo lo reprueba el formulario de edición')
})

test('☠️ sin celular usable, identificacionPendiente usa el id del pedido como respaldo', () => {
  const id = identificacionPendiente('', 7538787221597)
  assert.strictEqual(id, 'WEB-87221597', 'toma los últimos 8 dígitos del pedido')
  assert.ok(/^[A-Za-z0-9-]{3,20}$/.test(id), 'WEB-xxx pasa validarIdentificacion de PASAPORTE')
})

test('☠️ dos pedidos distintos sin teléfono dan identificaciones DISTINTAS (no se fusionan)', () => {
  const id1 = identificacionPendiente('', 7538787221597)
  const id2 = identificacionPendiente('', 7538787221598)
  assert.strictEqual(id1, 'WEB-87221597')
  assert.strictEqual(id2, 'WEB-87221598')
  assert.notStrictEqual(id1, id2, 'dos pedidos distintos NO comparten cédula')
})

test('☠️ con nombres de opción se usan los NOMBRES, nunca la posición', () => {
  const a = tallaYColor('M / Naranja', [{ name: 'Talla' }, { name: 'Color' }])
  const b = tallaYColor('Naranja / M', [{ name: 'Color' }, { name: 'Talla' }])
  assert.deepStrictEqual(a, { talla: 'M', color: 'Naranja' })
  assert.deepStrictEqual(b, { talla: 'M', color: 'Naranja' }, 'el catálogo tiene productos en los dos órdenes')
})

test('☠️ EL WEBHOOK NO MANDA LOS NOMBRES: sin ellos se reconoce la talla por su forma', () => {
  // Un line_item de webhook trae `variant_title` y nada más. Si esto se
  // resolviera por posición, la mitad del catálogo saldría con el color en
  // la talla y viceversa.
  assert.deepStrictEqual(tallaYColor('M / Naranja', []), { talla: 'M', color: 'Naranja' })
  assert.deepStrictEqual(tallaYColor('Naranja / M', []), { talla: 'M', color: 'Naranja' })
  assert.deepStrictEqual(tallaYColor('2XL / Negro', []), { talla: '2XL', color: 'Negro' })
})

test('una sola opción cae a talla', () => {
  assert.deepStrictEqual(tallaYColor('XL', []), { talla: 'XL', color: '' })
  assert.deepStrictEqual(tallaYColor('Default Title', []), { talla: '', color: '' })
})

const PEDIDO = {
  id: 7538787221597,
  name: '#1184',
  financial_status: 'paid',
  shipping_address: { name: 'Jonathan Ríos', phone: '0980446364', address1: 'Machachi', city: 'Machachi' },
  customer: { phone: null, email: 'jr@ejemplo.com' },
  line_items: [{
    title: 'Camiseta Spider-Man', variant_title: 'M / Rojo', quantity: 2,
    price: '26.00', variant_id: 111, product_id: 222,
  }],
}

test('solo `paid` cuenta como pagado', () => {
  assert.ok(estaPagado(PEDIDO))
  for (const e of ['pending', 'voided', 'refunded', 'partially_paid', null]) {
    assert.ok(!estaPagado({ ...PEDIDO, financial_status: e }), `${e} NO es pagado`)
  }
})

test('un Ugly de la web sigue yendo a SUBLIMACION, no al combinado', () => {
  const ugly = { ...PEDIDO, line_items: [{ ...PEDIDO.line_items[0], title: 'Ugly Sweater Navideño Deadpool Xmas' }] }
  assert.strictEqual(mapearPedido(ugly, 'MANDARINA').items[0].area, 'SUBLIMACION')
})

test('el payload sale listo para /api/pedidos', () => {
  const p = mapearPedido(PEDIDO, 'MANDARINA', { 111: 'https://cdn/foto.jpg' })
  assert.strictEqual(p.tiendaId, 'MANDARINA')
  assert.strictEqual(p.cliente.cedula, 'PENDIENTE-0980446364')
  assert.strictEqual(p.cliente.nombre, 'Jonathan Ríos')
  assert.strictEqual(p.items[0].area, 'ESTAMPADO + BORDADO')
  assert.strictEqual(p.items[0].talla, 'M')
  assert.strictEqual(p.items[0].color, 'Rojo')
  assert.strictEqual(p.items[0].cantidad, 2)
  assert.strictEqual(p.items[0].precioUnit, 26)
  assert.strictEqual(p.items[0].imagenShopify, 'https://cdn/foto.jpg')
  assert.strictEqual(p.items[0].shopifyVariantId, '111')
  // pagado = abonado completo
  assert.strictEqual(p.pagos.reduce((s, x) => s + x.monto, 0), 52)
  assert.strictEqual(p.emitirFactura, false, 'estos pedidos NO se facturan en Dátil')
})

test('☠️ el pago va con `tipo`, no `metodo` — /api/pedidos lee tipo y descarta metodo en silencio', () => {
  const p = mapearPedido(PEDIDO, 'MANDARINA', {})
  assert.strictEqual(p.pagos[0].tipo, 'TRANSFERENCIA',
    'TRANSFERENCIA da estado PAGADO; LINK_PAGO lo dejaría PENDIENTE y una etiqueta nueva no aparece en los selectores')
  assert.ok(!('metodo' in p.pagos[0]), 'metodo no lo lee nadie, no hace falta mandarlo')
  assert.ok(p.pagos[0].notas.includes('Shopify'), 'la verdad del origen queda escrita en las notas')
  assert.ok(p.pagos[0].notas.includes(PEDIDO.name), 'las notas identifican el pedido de Shopify')
})

test('el teléfono sale del envío aunque el cliente no tenga', () => {
  const p = mapearPedido({ ...PEDIDO, customer: { phone: null } }, 'MANDARINA', {})
  assert.strictEqual(p.cliente.celular, '0980446364')
})

test('☠️ sin teléfono usable, mapearPedido produce cédula con WEB- (no PENDIENTE-)', () => {
  const pedidoSinTelefono = {
    ...PEDIDO,
    id: 7538787221999,
    shipping_address: { name: 'Cliente web', address1: 'Dirección', city: 'Ciudad' },
    customer: { phone: null },
  }
  const p = mapearPedido(pedidoSinTelefono, 'MANDARINA', {})
  assert.ok(p.cliente.cedula.startsWith('WEB-'), 'cédula comienza con WEB-')
  assert.strictEqual(p.cliente.cedula, 'WEB-87221999', 'toma los últimos 8 dígitos del id del pedido')
  assert.ok(/^[A-Za-z0-9-]{3,20}$/.test(p.cliente.cedula), 'pasa validarIdentificacion de PASAPORTE')
})

test('la ciudad va aparte: la dirección no lleva la ciudad pegada', () => {
  const p = mapearPedido({ ...PEDIDO, shipping_address: { ...PEDIDO.shipping_address, address1: 'Calle A y B', address2: 'Casa verde', city: 'Quito' } }, 'MANDARINA', {})
  assert.strictEqual(p.ciudadPedido, 'Quito')
  assert.strictEqual(p.direccionTexto, 'Calle A y B\nCasa verde')
  assert.strictEqual(p.cliente.direccion, 'Calle A y B\nCasa verde')
})

// ── 3x2 Black/Cyber (30-nov-2026): el descuento viene aparte, en discount_allocations ──
test('☠️ la prenda gratis del 3x2 entra en $0 y el pedido suma lo COBRADO', () => {
  const linea = (precio, desc) => ({
    title: 'Ugly Sweater', quantity: 1, price: String(precio), variant_title: 'M', variant_id: 1,
    discount_allocations: desc ? [{ amount: String(desc) }] : [],
  })
  const p = mapearPedido({ id: 1, name: '#1193', line_items: [linea(30, 30), linea(30), linea(30)] }, 'MANDARINA')
  assert.deepStrictEqual(p.items.map(i => i.precioUnit), [0, 30, 30])
  assert.strictEqual(p.pagos[0].monto, 60)
})

test('descuento repartido en una línea de varias unidades', () => {
  const p = mapearPedido({ id: 2, line_items: [{ title: 'X', quantity: 3, price: '25.00', discount_allocations: [{ amount: '15.00' }] }] }, 'INDSTORE')
  assert.strictEqual(p.items[0].precioUnit, 20)
  assert.strictEqual(p.pagos[0].monto, 60)
})

test('sin discount_allocations sigue usando el precio de lista', () => {
  const p = mapearPedido({ id: 3, line_items: [{ title: 'X', quantity: 2, price: '35.00' }] }, 'MANDARINA')
  assert.strictEqual(p.pagos[0].monto, 70)
})
