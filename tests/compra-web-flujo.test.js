// Flujo web → CRM (30-nov-2026): pedido desde la compra, confirmación al
// cliente, nota en el inbox y conciliación diaria.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { payloadPedidoTarjeta, payloadPedidoTransferencia, crmYaLoTiene, atributoDe, ETIQUETA_PEDIDO_CRM } from '../lib/transferenciaTienda.js'
import { decidirEnvio, ventanaAbierta, parametrosPlantilla, textoConfirmacion, plantillaDe, textoAvisoCompraPagada, linkSeguimiento } from '../lib/compraWeb.js'
import { conciliar, textoConciliacion } from '../lib/conciliacionWeb.js'

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// La compra de Miguel (#1193): 3 ugly sweaters, uno gratis por el 3x2, envío gratis.
const compra = {
  id: 'ocmewx7oslzmnpuwqcs1',
  tienda: 'MANDARINA',
  total_centavos: 6000,
  cliente: { nombre: 'Miguel', apellido: 'Alcoser', cedula: '1712345678', celular: '0987050267', email: 'x@y.com' },
  direccion: { direccion: 'De los aceitunos E3-126', referencia: 'Puerta café', ciudad: 'Quito', provincia: 'Pichincha' },
  lineas: [{ variantId: 1, cantidad: 1 }, { variantId: 2, cantidad: 1 }, { variantId: 3, cantidad: 1 }],
  calculo: {
    total: 6000,
    envio: { centavos: 0 },
    lineas: [
      { titulo: 'Ugly Sweater Deadpool', variante: 'XL', cantidad: 1, centavos: 0 },
      { titulo: 'Ugly Sweater Doctor Doom', variante: 'M', cantidad: 1, centavos: 3000 },
      { titulo: 'Ugly Sweater Doctor Doom', variante: 'XL', cantidad: 1, centavos: 3000 },
    ],
  },
}
const pago = { transactionId: '94229192', authorizationCode: 'W94229192', cardBrand: 'Diners', lastDigits: '2817' }

test('tarjeta: el pedido del CRM sale con lo COBRADO, la cédula real y el pago ya PAGADO', () => {
  const p = payloadPedidoTarjeta(compra, pago)
  assert.deepStrictEqual(p.items.map((i) => i.precioUnit), [0, 30, 30])
  assert.strictEqual(p.items[0].talla, 'XL')
  assert.strictEqual(p.cliente.cedula, '1712345678')
  assert.strictEqual(p.pagos.length, 1)
  assert.strictEqual(p.pagos[0].tipo, 'LINK_PAGO')
  assert.strictEqual(p.pagos[0].estado, 'PAGADO')
  assert.strictEqual(p.pagos[0].monto, 60)
  assert.match(p.pagos[0].notas, /Payphone #94229192/)
  assert.ok(!p.retenerTransferencia)
})

test('tarjeta: el envío va dentro del pago (abono = lo cobrado), no como prenda', () => {
  const conEnvio = { ...compra, total_centavos: 6350, calculo: { ...compra.calculo, envio: { centavos: 350 } } }
  const p = payloadPedidoTarjeta(conEnvio, pago)
  assert.strictEqual(p.items.length, 3)
  assert.strictEqual(p.pagos[0].monto, 63.5)
  assert.match(p.pagos[0].notas, /incluye envío \$3\.50/)
})

test('compras de la web en las dos tiendas: ESTAMPADO + BORDADO, y los Ugly a SUBLIMACION', () => {
  for (const tienda of ['MANDARINA', 'INDSTORE']) {
    const calculo = { ...compra.calculo, lineas: compra.calculo.lineas.map((l, i) => (i ? l : { ...l, titulo: 'Buzo Navidad Grinch' })) }
    const esperado = ['ESTAMPADO + BORDADO', 'SUBLIMACION', 'SUBLIMACION']
    const c = { ...compra, tienda, calculo }
    assert.deepStrictEqual(payloadPedidoTarjeta(c, pago).items.map((i) => i.area), esperado)
    assert.deepStrictEqual(payloadPedidoTransferencia({ ...c, banco: 'pichincha' }, 'https://foto').items.map((i) => i.area), esperado)
  }
})

test('transferencia: sigue igual (retenida, pago pendiente por el total de prendas)', () => {
  const p = payloadPedidoTransferencia({ ...compra, banco: 'pichincha' }, 'https://foto')
  assert.strictEqual(p.retenerTransferencia, true)
  assert.strictEqual(p.pagos[0].tipo, 'TRANSFERENCIA')
  assert.strictEqual(p.pagos[0].monto, 60)
})

test('webhook: reconoce los pedidos que el CRM ya tiene y lee sus atributos', () => {
  assert.ok(crmYaLoTiene({ tags: `payphone, pago-en-tienda, ${ETIQUETA_PEDIDO_CRM}` }))
  assert.ok(crmYaLoTiene({ tags: 'transferencia-tienda' }))
  assert.ok(!crmYaLoTiene({ tags: 'payphone, pago-en-tienda' }))
  const order = { note_attributes: [{ name: 'Checkout', value: 'abc' }, { name: 'Pedido CRM', value: 'MAN-WEB-7000' }] }
  assert.strictEqual(atributoDe(order, 'Pedido CRM'), 'MAN-WEB-7000')
  assert.strictEqual(atributoDe(order, 'Checkout'), 'abc')
  assert.strictEqual(atributoDe(order, 'Nada'), '')
})

test('confirmación: ventana abierta → texto; cerrada → plantilla o nada', () => {
  const ahora = Date.parse('2026-11-30T20:00:00Z')
  const hace = (h) => ({ fecha: new Date(ahora - h * 3600000).toISOString() })
  assert.ok(ventanaAbierta(hace(2), ahora))
  assert.ok(!ventanaAbierta(hace(25), ahora))
  assert.ok(!ventanaAbierta(null, ahora))
  assert.strictEqual(decidirEnvio({ ultimo: hace(2), plantilla: '', ahora }).via, 'texto')
  assert.strictEqual(decidirEnvio({ ultimo: hace(30), plantilla: 'pedido_confirmado', ahora }).via, 'plantilla')
  const sin = decidirEnvio({ ultimo: null, plantilla: '', ahora })
  assert.strictEqual(sin.via, null)
  assert.match(sin.motivo, /plantilla/)
})

test('confirmación: textos y variables de la plantilla por tienda', () => {
  const d = { nombre: 'Henry CARRASCO', pedidoId: 'MAN-WEB-6995', monto: 60, tiendaId: 'MANDARINA' }
  assert.deepStrictEqual(parametrosPlantilla(d), ['Henry', 'MAN-WEB-6995', '$60.00', 'https://www.mandarinaec.com/pedido'])
  assert.match(textoConfirmacion(d), /MAN-WEB-6995/)
  assert.match(textoConfirmacion(d), /\$60\.00/)
  assert.strictEqual(linkSeguimiento('INDSTORE'), 'https://indlovers.com/pedido')
  assert.strictEqual(plantillaDe('INDSTORE', { WA_PLANTILLA_PEDIDO_IND: 'pedido_ok', WA_PLANTILLA_PEDIDO_MANDI: 'x' }), 'pedido_ok')
  assert.strictEqual(plantillaDe('MANDARINA', {}), '')
})

test('nota interna: dice que ya pagó y si se confirmó al cliente', () => {
  const t = textoAvisoCompraPagada({ ficha: { prendas: [{ titulo: 'Sweater', variante: 'M', cantidad: 1, original: 30, cobrado: 0 }], total: 60 }, pedidoId: 'MAN-WEB-6995', confirmacion: '⚠️ NO enviada' })
  assert.match(t, /COMPRA PAGADA/)
  assert.match(t, /MAN-WEB-6995/)
  assert.match(t, /NO enviada/)
  assert.match(t, /No hace falta pedirle el pago/)
})

test('conciliación: detecta el monto inflado del 3x2 y el cobro sin pedido', () => {
  const ahora = Date.parse('2026-12-01T13:00:00Z')
  const base = { tienda: 'MANDARINA', payphone_tx_id: '1', payphone_detalle: { aprobada: true }, actualizado_en: '2026-11-30T19:00:00Z', shopify_order_id: '9' }
  const compras = [
    { ...base, id: 'a', estado: 'PAGADO', total_centavos: 6000, crm_pedido_id: 'MAN-WEB-1' },          // inflado
    { ...base, id: 'b', estado: 'PAGADO', total_centavos: 6000, crm_pedido_id: 'MAN-WEB-2' },          // cuadra
    { ...base, id: 'c', estado: 'PAGADO', total_centavos: 4500, crm_pedido_id: null },                  // sin pedido
    { ...base, id: 'd', estado: 'ERROR', total_centavos: 4500, crm_pedido_id: null, error: 'x' },       // error
    { id: 'e', tienda: 'MANDARINA', estado: 'COTIZADO', total_centavos: 3000 },                          // carrito: no cuenta
  ]
  const pedidos = new Map([
    ['MAN-WEB-1', { monto_total: 90, monto_abonado: 90, estado_pedido: 'EN_FABRICA' }],
    ['MAN-WEB-2', { monto_total: 60, monto_abonado: 60, estado_pedido: 'EN_FABRICA' }],
  ])
  const r = conciliar(compras, pedidos, ahora)
  assert.deepStrictEqual(r.map((x) => [x.compra, x.problema]), [
    ['a', 'CRM con monto mayor al cobrado'],
    ['c', 'cobrado sin pedido en el CRM'],
    ['d', 'en error'],
  ])
  assert.match(textoConciliacion(r, 5), /3 problema/)
  assert.match(textoConciliacion([], 5), /todo cuadra/)
})

test('conciliación: le da 15 min al proceso antes de gritar', () => {
  const ahora = Date.parse('2026-12-01T13:00:00Z')
  const recien = { id: 'x', tienda: 'MANDARINA', estado: 'CREANDO', payphone_tx_id: '1', payphone_detalle: { aprobada: true }, actualizado_en: new Date(ahora - 5 * 60000).toISOString(), total_centavos: 100 }
  assert.deepStrictEqual(conciliar([recien], new Map(), ahora), [])
})

test('cron de conciliación: agendado, abierto en el middleware y con CRON_SECRET', () => {
  const crons = JSON.parse(src('vercel.json')).crons.map((c) => c.path)
  assert.ok(crons.includes('/api/cron/conciliar-web'))
  assert.match(src('middleware.js'), /'\/api\/cron\/conciliar-web'/)
  const cron = src('app/api/cron/conciliar-web/route.js')
  assert.match(cron, /CRON_SECRET/)
  assert.match(cron, /status: 401/)
})

test('/api/pedidos: solo la TIENDA WEB puede registrar un LINK_PAGO ya PAGADO', () => {
  assert.match(src('app/api/pedidos/route.js'), /esTiendaWeb && pago\.estado === 'PAGADO'/)
})
