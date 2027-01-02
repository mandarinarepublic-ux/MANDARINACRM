// La tarjeta en la tienda, con un Payphone de mentira.
import test from 'node:test'
import assert from 'node:assert/strict'
import { revisar, tocaRevisar } from '../lib/ventaTienda/tarjeta.js'
import { toca, mensajePagoRaro } from '../lib/ventaTienda/mensajes.js'
import { ventaPublica } from '../lib/ventaTienda/entrada.js'

const V = { id: 'a'.repeat(20), estado: 'ESPERA_PAGO', forma: 'TARJETA', esperado_c: 3500, total_c: 3500, link_id: 7, pedido_id: 'MAN-AUT-1', avisos: {},
  creada_en: '2027-01-08T19:50:00Z', cliente: { nombre: 'Ana Pérez', celular: '0990000000' }, compra: { lineas: [{ cantidad: 1, nombre: 'Hoodie', talla: 'L' }] } }
const PAGO = { estado: 'PAGADO', transactionId: '998877', venta: { amount: 3500 } }

/** La base de mentira: confirma UNA vez, como crm.confirmar_venta_tienda. */
function mundo(venta, payphone, link = {}) {
  const m = { venta: { ...venta }, link: { id: 7, valor: 35, estado: 'PENDIENTE', client_tx_id: 'tx', ...link }, pagos: [], raros: [], consultas: 0 }
  m.revisar = () => revisar(m.venta, {
    leerLink: async () => m.link,
    consultar: async () => { m.consultas++; return typeof payphone === 'function' ? payphone() : payphone },
    anotar: async (l, r) => { m.link = { ...l, estado: r.estado, transaction_id: r.transactionId } },
    confirmar: async (x) => {
      if (m.venta.estado === 'PAGADA') return { ok: true, repetida: true }
      if (m.venta.estado !== 'ESPERA_PAGO') return { ok: false, motivo: 'CANCELADA' }
      m.venta = { ...m.venta, estado: 'PAGADA', confirmada_por: x.quien }; m.pagos.push(x)
      return { ok: true, repetida: false }
    },
    avisarRaro: async (v, motivo) => { m.raros.push(motivo) },
  })
  return m
}

test('pagado por el valor exacto: confirma una sola vez aunque pantalla y cron lleguen juntos', async () => {
  const m = mundo(V, PAGO)
  assert.deepEqual(await Promise.all([m.revisar(), m.revisar(), m.revisar()]), ['PAGADO', 'PAGADO', 'PAGADO'])
  assert.deepEqual(m.pagos, [{ ventaId: V.id, forma: 'TARJETA', montoC: 3500, quien: 'Payphone', notas: 'Payphone 998877' }])
  assert.equal(m.raros.length, 0)
  await m.revisar()
  assert.equal(m.pagos.length, 1)
  assert.equal(m.raros.length, 0, 'su propio pago no es un pago de más')
})

test('otro valor: no confirma y avisa', async () => {
  const m = mundo(V, { ...PAGO, venta: { amount: 3400 } })
  await m.revisar()
  assert.equal(m.venta.estado, 'ESPERA_PAGO')
  assert.equal(m.pagos.length, 0)
  assert.match(m.raros[0], /\$34\.00.*\$35\.00/)
})

test('después de «No compró», o ya pagada en efectivo: no revive y avisa', async () => {
  for (const x of [{ estado: 'CARRITO' }, { estado: 'CERRADA' }, { estado: 'PAGADA', forma: 'EFECTIVO', confirmada_por: 'JACKELINE' }]) {
    const m = mundo({ ...V, ...x }, PAGO)
    await m.revisar()
    assert.equal(m.venta.estado, x.estado)
    assert.equal(m.pagos.length, 0)
    assert.equal(m.raros.length, 1, x.estado)
  }
})

test('se cierra justo mientras se confirma: también avisa', async () => {
  const m = mundo(V, () => { m.venta.estado = 'CERRADA'; return PAGO })
  await m.revisar()
  assert.equal(m.pagos.length, 0)
  assert.equal(m.raros.length, 1)
})

test('cambió a efectivo pero pagó con el link: vale, y queda como tarjeta', async () => {
  const m = mundo({ ...V, forma: 'EFECTIVO' }, PAGO)
  assert.equal(await m.revisar(), 'PAGADO')
  assert.equal(m.pagos[0].forma, 'TARJETA')
})

test('Payphone caído o rechazada: sigue pendiente y no se toca nada', async () => {
  const caido = mundo(V, () => { throw new Error('HTTP 500') })
  assert.equal(await caido.revisar(), 'PENDIENTE')
  assert.equal(caido.venta.estado, 'ESPERA_PAGO')
  const no = mundo(V, { estado: 'RECHAZADO', transactionId: '1' })
  assert.equal(await no.revisar(), 'RECHAZADO')
  assert.equal(no.venta.estado, 'ESPERA_PAGO')
  assert.equal(await mundo({ ...V, link_id: null }, PAGO).revisar(), 'PENDIENTE')
})

test('el reporte de pagos ya lo marcó PAGADO: se confirma sin volver a preguntar', async () => {
  const m = mundo(V, PAGO, { estado: 'PAGADO', transaction_id: '5' })
  assert.equal(await m.revisar(), 'PAGADO')
  assert.equal(m.consultas, 0)
  assert.equal(m.pagos.length, 1)
})

test('cada cuánto se pregunta', () => {
  const ahora = Date.parse('2027-01-08T20:00:00Z')
  const t = (v, hace, cada) => tocaRevisar({ ...V, ...v }, { creado_en: V.creada_en, revisado_en: hace == null ? null : new Date(ahora - hace * 1e3).toISOString() }, ahora, cada)
  assert.equal(t({}, null), true)
  assert.equal(t({}, 5), false, 'la pantalla pregunta cada 5 s; a Payphone, cada 10')
  assert.equal(t({}, 10), true)
  assert.equal(t({ estado: 'CARRITO' }, 60), false)
  assert.equal(t({ estado: 'CARRITO' }, 15 * 60), true)
  assert.equal(t({ estado: 'PAGADA', confirmada_por: 'Payphone' }, null), false)
  assert.equal(t({ avisos: { pagoraro: { estado: 'ok' } }, estado: 'CERRADA' }, null), false, 'ya se avisó')
  assert.equal(tocaRevisar(V, { creado_en: '2027-01-06T19:00:00Z' }, ahora), false, 'el link venció a las 48 h')
})

test('el link que no salió lo repite el cron, y la tablet lo dice', () => {
  const ahora = Date.parse('2027-01-08T19:53:00Z')
  assert.deepEqual(toca(V, ahora), ['mensaje'])
  assert.deepEqual(toca({ ...V, avisos: { 'tarjeta:0990000000': { estado: 'ok' } } }, ahora), [])
  assert.deepEqual(toca({ ...V, link_id: null, avisos: { link: { estado: 'fallo', intentos: 1 } } }, ahora), ['mensaje'])
  assert.deepEqual(toca({ ...V, link_id: null, avisos: { link: { estado: 'fallo', intentos: 3 } } }, ahora), [])
  assert.equal(ventaPublica({ ...V, avisos: { link: { estado: 'fallo', intentos: 1 } } }).whatsapp, 'fallo')
  assert.equal(JSON.stringify(ventaPublica(V)).includes('link'), false)
})

test('el aviso de un pago raro se entiende solo', () => {
  const m = mensajePagoRaro(V, 'Pagó con tarjeta $35.00 después de «No compró».', 'P9')
  for (const x of ['P9', 'MAN-AUT-1', 'Ana Pérez', '0990000000', 'después de «No compró»', '/dashboard/pedido/MAN-AUT-1']) assert.ok(m.texto.includes(x), x)
  assert.equal(m.parametros.length, 6)
})
