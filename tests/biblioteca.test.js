import test from 'node:test'
import assert from 'node:assert/strict'
import { iconoExt, esBordado, esBusqueda, esDeEstaSemana } from '../lib/biblioteca.js'

test('esBordado reconoce las extensiones de máquina', () => {
  for (const e of ['dst', 'PES', 'exp', 'Jef']) assert.ok(esBordado(e))
  assert.ok(!esBordado('ai'))
  assert.ok(!esBordado(null))
})

test('iconoExt tiene uno por defecto', () => {
  assert.equal(iconoExt('dst'), '🧵')
  assert.equal(iconoExt('zzz'), '📄')
})

test('esBusqueda pide 2 letras', () => {
  assert.ok(!esBusqueda(' a '))
  assert.ok(esBusqueda('ab'))
})

test('esDeEstaSemana', () => {
  const ahora = Date.parse('2026-12-02T12:00:00Z')
  assert.ok(esDeEstaSemana('2026-11-30T12:00:00Z', ahora))
  assert.ok(!esDeEstaSemana('2026-11-20T12:00:00Z', ahora))
  assert.ok(!esDeEstaSemana(null, ahora))
})
