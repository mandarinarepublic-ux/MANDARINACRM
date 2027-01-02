import { test } from 'node:test'
import assert from 'node:assert/strict'
import { puedePasar, todoDeHoy, entregaDeVenta, itemsDeVenta, tipoDePago } from '../lib/ventaTienda/estados.js'

test('puedePasar: solo se paga lo que espera pago', () => {
  assert.equal(puedePasar('ESPERA_PAGO', 'PAGADA'), true)
  assert.equal(puedePasar('ESPERA_PAGO', 'CARRITO'), true)
  assert.equal(puedePasar('CARRITO', 'RETOMADA'), true)
  for (const [a, b] of [['CARRITO', 'PAGADA'], ['CERRADA', 'PAGADA'], ['PAGADA', 'CARRITO'], ['RETOMADA', 'PAGADA'], ['NADA', 'PAGADA']])
    assert.equal(puedePasar(a, b), false, `${a}→${b}`)
})

const HOY = { origen: 'SUCURSAL', clave: 'S1', nombre: 'Hoodie', talla: 'M', color: 'Negro', cantidad: 2, unitarioC: 2550, subtotalC: 5100, foto: 'https://x/a.jpg' }
const HACER = { origen: 'CATALOGO', clave: '123', variantId: '123', nombre: 'Ugly', talla: 'L', cantidad: 1, unitarioC: 3000, subtotalC: 3000 }

test('la entrega: lo de hoy es hoy; con algo que hacer, 3 días laborables', () => {
  const dia = '2027-01-04' // lunes
  assert.equal(todoDeHoy({ lineas: [HOY] }), true)
  assert.equal(todoDeHoy({ lineas: [HOY, HACER] }), false)
  assert.equal(todoDeHoy({ lineas: [] }), false)
  assert.equal(entregaDeVenta({ lineas: [HOY] }, dia), dia)
  assert.equal(entregaDeVenta({ lineas: [HOY, HACER] }, dia), '2027-01-07')
})

test('las prendas del pedido: lo de hoy va a mostrador y los precios salen en dólares', () => {
  const [a, b] = itemsDeVenta({ lineas: [HOY, HACER] })
  assert.deepEqual([a.area, a.subestado, a.precioUnit, a.subtotal, a.cantidad], ['ENTREGA EN TIENDA', 'ENTREGADO_TIENDA', 25.5, 51, 2])
  assert.deepEqual([b.subestado, b.precioUnit, b.shopifyVariantId, b.tiendaId], ['SOLICITADO', 30, '123', 'MANDARINA'])
  assert.notEqual(b.area, 'ENTREGA EN TIENDA')
})

test('De Una entra como transferencia', () => {
  assert.equal(tipoDePago('DEUNA'), 'TRANSFERENCIA')
  assert.equal(tipoDePago('EFECTIVO'), 'EFECTIVO')
  assert.throws(() => tipoDePago('FIADO'))
})
