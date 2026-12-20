import { test } from 'node:test'
import assert from 'node:assert/strict'
import { leerHashPago } from '../lib/hashPago.js'

const cod = (x) => encodeURIComponent(JSON.stringify(x))

test('lee el diseño y la vista juntos', () => {
  const d = [{ v: '1', q: 1, p: { Texto: 'A&B=C' } }]
  const r = { s: 3000, l: [{ t: 'Ugly', v: 'M', q: 1, p: 3000, i: 'https://cdn.shopify.com/a.jpg?v=1' }] }
  const x = leerHashPago(`#d=${cod(d)}&r=${cod(r)}`)
  assert.deepEqual(x.detalle, d)
  assert.equal(x.vista.subtotal, 3000)
  assert.equal(x.vista.lineas[0].variante, 'M')
  assert.equal(x.vista.lineas[0].imagen, 'https://cdn.shopify.com/a.jpg?v=1&width=160')
})

test('el enlace viejo (solo d) sigue sirviendo y sin # no revienta', () => {
  assert.deepEqual(leerHashPago(`#d=${cod([{ v: '1' }])}`), { detalle: [{ v: '1' }], vista: null })
  assert.deepEqual(leerHashPago(''), { detalle: undefined, vista: null })
  assert.deepEqual(leerHashPago('#r=%7Broto'), { detalle: undefined, vista: null })
})

test('foto ajena se descarta y Default Title no se muestra', () => {
  const x = leerHashPago(`#r=${cod({ s: 1, l: [{ t: 'X', v: 'Default Title', q: 1, p: 1, i: 'https://cdn.shopify.com.malo.com/a.jpg' }] })}`)
  assert.equal(x.vista.lineas[0].imagen, null)
  assert.equal(x.vista.lineas[0].variante, '')
})
