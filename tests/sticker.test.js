// El número del sticker se escribe a mano: se acepta como lo escriba Jackeline.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { leerNumero, leerNumeros, verNumero } from '../lib/sticker.js'

test('leer el número', () => {
  for (const t of ['147', '0147', ' 0147 ', '#147', 'N.º 0147', 147, 'T-0147', 't-147', 'T0147', 't 147', 'T–0147']) assert.equal(leerNumero(t), 147, String(t))
  for (const t of ['', '0', '-3', '14 7', '1.5', '1234567', 'hoodie', '147a', 'T-', 'T-0', 'TT-147', null, undefined, 1.5]) assert.equal(leerNumero(t), null, String(t))
})

test('mostrarlo siempre con cuatro cifras o más', () => {
  assert.equal(verNumero(7), 'T-0007')
  assert.equal(verNumero(12345), 'T-12345')
})

test('varios a la vez: ninguno inválido ni repetido', () => {
  assert.deepEqual(leerNumeros(['147', '0148']), { numeros: [147, 148] })
  assert.match(leerNumeros(['147', '']).error, /Falta el número.*2/)
  assert.match(leerNumeros(['147', '0147']).error, /dos veces el T-0147/)
  assert.match(leerNumeros([]).error, /Falta/)
  assert.match(leerNumeros(Array.from({ length: 101 }, (_, i) => i + 1)).error, /100/)
})
