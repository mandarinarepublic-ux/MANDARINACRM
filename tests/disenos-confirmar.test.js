// El veredicto de «confirmar»: solo es 'ok' si R2 tiene el archivo con el mismo
// tamaño y el mismo md5 (ETag) que se prometió al subirlo.
import test from 'node:test'
import assert from 'node:assert'
import { veredictoSubida } from '../lib/disenos.js'

const md5 = 'd41d8cd98f00b204e9800998ecf8427e'

test('ok cuando existe, con los mismos bytes y el mismo ETag', () => {
  assert.strictEqual(veredictoSubida({ md5, bytes: 1234, cabecera: { existe: true, bytes: 1234, etag: md5 } }), 'ok')
})

test('no_llego si el ETag es distinto', () => {
  assert.strictEqual(veredictoSubida({ md5, bytes: 1234, cabecera: { existe: true, bytes: 1234, etag: 'ffff' } }), 'no_llego')
})

test('no_llego si el tamaño es distinto', () => {
  assert.strictEqual(veredictoSubida({ md5, bytes: 1234, cabecera: { existe: true, bytes: 999, etag: md5 } }), 'no_llego')
})

test('no_llego si no existe en R2 o no hay cabecera', () => {
  assert.strictEqual(veredictoSubida({ md5, bytes: 1234, cabecera: { existe: false, bytes: 0, etag: '' } }), 'no_llego')
  assert.strictEqual(veredictoSubida({ md5, bytes: 1234, cabecera: null }), 'no_llego')
})
