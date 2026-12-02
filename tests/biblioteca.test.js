import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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

test('esBusqueda pide 3 letras', () => {
  assert.ok(!esBusqueda(' a '))
  assert.ok(!esBusqueda('ab'))
  assert.ok(esBusqueda('abc'))
})

test('esDeEstaSemana', () => {
  const ahora = Date.parse('2026-12-02T12:00:00Z')
  assert.ok(esDeEstaSemana('2026-11-30T12:00:00Z', ahora))
  assert.ok(!esDeEstaSemana('2026-11-20T12:00:00Z', ahora))
  assert.ok(!esDeEstaSemana(null, ahora))
})

test('☠️ el umbral de búsqueda es 3 en las tres capas (UI, API y base)', async () => {
  const { readFileSync } = await import('node:fs')
  const { MIN_BUSQUEDA } = await import('../lib/biblioteca.js')
  assert.equal(MIN_BUSQUEDA, 3)
  const api = readFileSync(new URL('../app/api/disenos/route.js', import.meta.url), 'utf8')
  assert.ok(/q\.length >= 3/.test(api))
  const db = readFileSync(new URL('../lib/db/disenos.js', import.meta.url), 'utf8')
  assert.ok(/texto\.length >= 3/.test(db))
})

test('Historial con ?q= limpia los demás filtros guardados para que el pedido aparezca', () => {
  const src = readFileSync(new URL('../app/dashboard/historial/page.js', import.meta.url), 'utf8')
  const i = src.indexOf("get('q')")
  assert.ok(i > 0)
  const tramo = src.slice(i, i + 200)
  assert.match(tramo, /limpiarFiltros\(\)[\s\S]*setBusqueda\(q\)/)
})

test('el comentario de la búsqueda de la Biblioteca dice 3 letras', () => {
  const src = readFileSync(new URL('../app/dashboard/biblioteca/page.js', import.meta.url), 'utf8')
  assert.ok(!/menos de 2 letras/.test(src))
  assert.match(src, /menos de 3 letras/)
})
