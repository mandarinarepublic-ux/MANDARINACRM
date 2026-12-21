// La prenda de «Personaliza» y sus estampados van atados en el carrito (21-dic-2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { plegarToppings, faltanEstampados } from '../lib/personalizadoWeb.js'

const js = fs.readFileSync(new URL('../public/pago-tienda.js', import.meta.url), 'utf8')
const trozo = js.slice(js.indexOf('// <armado>'), js.indexOf('// </armado>'))
const cambiosArmado = new Function(trozo + '\nreturn cambiosArmado')()

const COB = JSON.stringify([['111111', 'Hoodie Negro · Frente'], ['222222', 'Hoodie Negro · Espalda']])
const prenda = (key, q, extra = {}) => ({ key, variant_id: 900001, quantity: q, properties: { Prenda: 'Hoodie', _grupo: 'g1', _cobros: COB, ...extra } })
const top = (key, v, para, q) => ({ key, variant_id: Number(v), quantity: q, properties: { Para: para, _grupo: 'g1' } })

test('un carrito que cuadra no se toca', () => {
  const c = cambiosArmado([prenda('a', 2), top('b', '111111', 'Hoodie Negro · Frente', 2), top('c', '222222', 'Hoodie Negro · Espalda', 2)])
  assert.deepEqual(c, { updates: {}, add: [], que: '' })
})

test('si borró un estampado, vuelve con la cantidad de prendas', () => {
  const c = cambiosArmado([prenda('a', 1), prenda('a2', 2, { x: 1 }), top('b', '111111', 'Hoodie Negro · Frente', 3)])
  assert.equal(c.que, 'repuso')
  assert.deepEqual(c.add, [{ id: 222222, quantity: 3, properties: { Para: 'Hoodie Negro · Espalda', _grupo: 'g1' } }])
})

test('si subió la cantidad de la prenda o bajó la del estampado, se ajusta', () => {
  const c = cambiosArmado([prenda('a', 3), top('b', '111111', 'Hoodie Negro · Frente', 1), top('c', '222222', 'Hoodie Negro · Espalda', 5)])
  assert.deepEqual(c.updates, { b: 3, c: 3 })
})

test('si borró la prenda, sus estampados se van', () => {
  const c = cambiosArmado([top('b', '111111', 'Hoodie Negro · Frente', 1), { key: 'z', variant_id: 5, quantity: 1, properties: {} }])
  assert.deepEqual(c, { updates: { b: 0 }, add: [], que: 'huerfanos' })
})

test('un estampado de más (otro Para) se quita; lo de otros grupos y lo normal no se toca', () => {
  const otro = { key: 'o', variant_id: 111111, quantity: 4, properties: { Para: 'x', _grupo: 'g2', _cobros: '[]' } }
  const c = cambiosArmado([prenda('a', 1), top('b', '111111', 'Hoodie Negro · Frente', 1), top('c', '222222', 'Hoodie Negro · Espalda', 1), top('d', '333333', 'Hoodie Negro · Manga', 1), otro])
  assert.deepEqual(c.updates, { d: 0 })
})

test('_cobros que no se entiende: no se toca nada', () => {
  const c = cambiosArmado([prenda('a', 1, { _cobros: 'basura' }), top('b', '111111', 'Hoodie Negro · Frente', 7)])
  assert.deepEqual(c, { updates: {}, add: [], que: '' })
})

test('la ventana de pago ve los estampados que faltan', () => {
  const hoodie = { titulo: 'Hoodie Oversize Personalizado', cantidad: 2, centavos: 4000, props: { Prenda: 'Hoodie', Color: 'Negro', 'Diseños': 'Frente: estampado 22 cm (regalo) | Espalda: estampado 18 cm' } }
  const t = (n) => ({ titulo: 'Estampado o bordado', variante: 'Estampado hasta 20 cm', cantidad: n, centavos: 300 * n, props: { Para: 'Hoodie Negro · Espalda' } })
  assert.equal(faltanEstampados(plegarToppings([hoodie, t(2)])), 0)
  assert.equal(faltanEstampados(plegarToppings([hoodie, t(1)])), 1)
  assert.equal(faltanEstampados(plegarToppings([hoodie])), 2)
  assert.equal(faltanEstampados(plegarToppings([{ titulo: 'Camiseta', cantidad: 1, centavos: 1500, props: null }])), 0)
})
