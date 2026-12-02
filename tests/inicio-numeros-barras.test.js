// El número de cada barra, SIEMPRE visible, en el tablero del INICIO (2-dic-2026).
//
// Rodrigo: «arriba de las barras siempre esté visible el número del valor de
// esa barra». Antes el diario solo etiquetaba el máximo (31 números largos no
// caben). Ahora van todos, en formato CORTO ($2,1k) y, con muchas barras, en
// vertical: cada columna mide ~11 px en el celular.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { montoCorto, indicesEtiquetados } from '../lib/grafico.js'

const leer = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
const barras = leer('../components/GraficoBarras.js')
const evolutivo = leer('../components/inicio/GraficoEvolutivo.js')
const tablero = leer('../components/inicio/TableroAdmin.js')

test('montoCorto: corto y en formato de Ecuador', () => {
  assert.strictEqual(montoCorto(0), '$0')
  assert.strictEqual(montoCorto(850.4), '$850')
  assert.strictEqual(montoCorto(2128.58), '$2,1k')
  assert.strictEqual(montoCorto(3000), '$3k')
  assert.strictEqual(montoCorto(28011.55), '$28k')
  assert.strictEqual(montoCorto(12345), '$12,3k')
})

test('indicesEtiquetados con «todas»: cada barra con venta lleva su número', () => {
  const s = [{ monto: 5 }, { monto: 0 }, { monto: 9 }, { monto: 1 }, { monto: 2 }, { monto: 3 }, { monto: 4 }, { monto: 6 }]
  assert.deepStrictEqual(indicesEtiquetados(s, 6, true), [0, 2, 3, 4, 5, 6, 7])
  assert.deepStrictEqual(indicesEtiquetados(s), [2], 'sin «todas», como antes: solo el máximo')
})

test('GraficoBarras: prop numeroEnCada, vertical con muchas barras y cabecera más alta', () => {
  assert.match(barras, /numeroEnCada = false/)
  assert.match(barras, /indicesEtiquetados\(puntos, 6, numeroEnCada\)/)
  assert.match(barras, /writingMode: 'vertical-rl'/)
  assert.match(barras, /topeDeEscala\(puntos, numeroEnCada && vertical \? 0\.74 : undefined\)/)
})

test('el tablero lo pide, y el evolutivo pone el número de cada mes', () => {
  assert.match(tablero, /numeroEnCada/)
  assert.match(evolutivo, /numeroBarra\(f\)/)
})
