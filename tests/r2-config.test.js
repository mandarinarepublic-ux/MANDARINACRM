// lib/r2.js: acceso al bucket de diseños (R2).
// Vigila tres cosas: el bucket sale de la variable correcta, el ETag se limpia
// bien (comillas fuera, minúsculas) y NO existe ninguna función de borrar:
// los diseños no se borran del bucket desde el CRM (solo se marcan eliminado).
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { limpiarEtag } from '../lib/r2.js'

const fuente = readFileSync(new URL('../lib/r2.js', import.meta.url), 'utf8')
const sinComentarios = fuente.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')

test('el bucket sale de R2_BUCKET_DISENOS', () => {
  assert.match(sinComentarios, /process\.env\.R2_BUCKET_DISENOS/)
})

test('lib/r2.js no importa con el alias @/ (node --test no lo entiende)', () => {
  assert.doesNotMatch(sinComentarios, /from\s+['"]@\//)
})

test('no exporta ninguna función de borrar', () => {
  assert.doesNotMatch(sinComentarios, /export (async )?function (borrar|eliminar|delete)/i)
  assert.doesNotMatch(sinComentarios, /export const (borrar|eliminar|delete)/i)
  assert.doesNotMatch(sinComentarios, /method:\s*['"]DELETE['"]/)
})

test('cabecera usa HEAD y devuelve existe:false ante 404', () => {
  assert.match(sinComentarios, /HEAD/)
  assert.match(sinComentarios, /404/)
})

test('limpiarEtag quita comillas y pasa a minúsculas', () => {
  assert.strictEqual(limpiarEtag('"ABCDEF0123"'), 'abcdef0123')
  assert.strictEqual(limpiarEtag('abc123'), 'abc123')
  assert.strictEqual(limpiarEtag('W/"AbC"'), 'abc')
  assert.strictEqual(limpiarEtag('  "AbC"  '), 'abc')
  assert.strictEqual(limpiarEtag(null), '')
  assert.strictEqual(limpiarEtag(undefined), '')
})
