import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const js = fs.readFileSync(new URL('../public/pago-tienda.js', import.meta.url), 'utf8')

test('el total del recuadro (centavos) se mide en dólares', () => {
  const linea = js.match(/function totalEnDolares\(.*\}/)[0]
  const totalEnDolares = new Function(linea + '\nreturn totalEnDolares')()
  assert.equal(totalEnDolares(5000), 50)
  assert.equal(totalEnDolares(9540), 95.4)
  assert.equal(totalEnDolares('3999'), 39.99)
})

test('ningún total del recuadro llega a la medición sin convertir', () => {
  assert.doesNotMatch(js, /compra\.total = Number\(/)
  assert.equal(js.match(/compra\.total = totalEnDolares\(/g).length, 2)
})
