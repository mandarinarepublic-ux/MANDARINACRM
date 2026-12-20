import test from 'node:test'
import assert from 'node:assert/strict'
import { cajaVisible, quitarFondoPixeles } from '../lib/imagenWeb.js'

const W = 20
const lienzo = (color) => { const d = new Uint8ClampedArray(W * W * 4); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) d.set(color(x, y), (y * W + x) * 4); return d }
const alfa = (d, x, y) => d[(y * W + x) * 4 + 3]
const BLANCO = [255, 255, 255, 255], ROJO = [200, 0, 0, 255]
// Un aro rojo con blanco adentro, sobre papel blanco.
const aro = () => lienzo((x, y) => { const m = Math.max(Math.abs(x - 10), Math.abs(y - 10)); return m >= 4 && m <= 6 ? ROJO : BLANCO })

test('quita el papel de afuera y respeta el blanco de adentro', () => {
  const d = aro()
  assert.equal(quitarFondoPixeles(d, W, W), 'quitado')
  assert.equal(alfa(d, 0, 0), 0)
  assert.equal(alfa(d, 10, 10), 255)
  assert.equal(alfa(d, 5, 10), 255)
  assert.deepEqual(cajaVisible(d, W, W), [4, 4, 13, 13])
})

test('si ya es transparente no toca nada', () => {
  const d = lienzo((x, y) => (x > 5 && x < 15 && y > 5 && y < 15 ? BLANCO : [0, 0, 0, 0]))
  assert.equal(quitarFondoPixeles(d, W, W), 'transparente')
  assert.equal(alfa(d, 10, 10), 255)
})

test('un fondo de varios colores no se borra a medias', () => {
  const d = lienzo((x, y) => [(x * 37) % 256, (y * 61) % 256, (x * y * 13) % 256, 255])
  assert.equal(quitarFondoPixeles(d, W, W), 'no')
  assert.equal(alfa(d, 0, 0), 255)
  assert.equal(cajaVisible(new Uint8ClampedArray(W * W * 4), W, W), null)
})
