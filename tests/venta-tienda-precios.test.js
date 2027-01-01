import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularCompra, aPagarC, validarCantidad } from '../lib/ventaTienda/precios.js'

const s = (c, q = 1) => ({ origen: 'SUCURSAL', clave: 's' + c, talla: 'L', cantidad: q, precioC: c })
const w = (c, q = 1) => ({ origen: 'CATALOGO', clave: 'w' + c, talla: 'M', cantidad: q, precioC: c })

test('abono: lo de hoy completo y la mitad de lo que se hace', () => {
  const k = calcularCompra({ lineas: [s(3500), w(2000)], entrega: 'RETIRO' })
  assert.deepEqual([k.totalC, k.minimoC, k.hoyC, k.hacerC, k.unidades], [5500, 4500, 3500, 2000, 2])
})

test('envío: gratis solo en MÁS de $50 y completo en el primer pago', () => {
  assert.equal(calcularCompra({ lineas: [w(5000)], entrega: 'QUITO' }).envioC, 300)
  assert.equal(calcularCompra({ lineas: [w(5001)], entrega: 'RESTO' }).envioC, 0)
  assert.equal(calcularCompra({ lineas: [w(2000)], entrega: 'RESTO' }).minimoC, 1500)
})

test('si todo se lo lleva hoy no hay abono', () => {
  const k = calcularCompra({ lineas: [s(3500)], entrega: 'RETIRO' })
  assert.equal(aPagarC(k, 'ABONO'), k.totalC)
  assert.equal(aPagarC(calcularCompra({ lineas: [w(2000)], entrega: 'RETIRO' }), 'TODO'), 2000)
})

test('el medio centavo del abono se redondea hacia arriba', () => {
  assert.equal(calcularCompra({ lineas: [w(1999)], entrega: 'RETIRO' }).minimoC, 1000)
})

test('cantidad multiplica y cada línea sale con su precio', () => {
  const k = calcularCompra({ lineas: [w(2000, 3)], entrega: 'RETIRO' })
  assert.deepEqual([k.lineas[0].unitarioC, k.lineas[0].subtotalC, k.prendasC], [2000, 6000, 6000])
})

test('cantidades raras', () => {
  assert.deepEqual([0, -1, 1.5, 'x', 51, 50, '3', null].map(validarCantidad), [null, null, null, null, null, 50, 3, null])
})

test('una entrega, un origen o un precio desconocidos no pasan en silencio', () => {
  assert.throws(() => calcularCompra({ lineas: [w(2000)], entrega: 'LUNA' }))
  assert.throws(() => calcularCompra({ lineas: [{ ...w(2000), origen: 'OTRO' }], entrega: 'RETIRO' }))
  for (const precioC of [0, -5, NaN, undefined, 10.5]) assert.throws(() => calcularCompra({ lineas: [{ ...w(1), precioC }], entrega: 'RETIRO' }))
  assert.throws(() => calcularCompra({ lineas: [{ ...w(2000), cantidad: 0 }], entrega: 'RETIRO' }))
  assert.throws(() => calcularCompra({ lineas: [], entrega: 'RETIRO' }))
})
