import { test } from 'node:test'
import assert from 'node:assert/strict'
import { todosListos, esLineaDeEnvio } from '../lib/todosListos.js'

const i = (producto, subestado) => ({ producto, subestado })

test('la línea del envío no frena un pedido terminado', () => {
  assert.equal(todosListos([i('BUZO', 'LISTO'), i('ENVIO', 'SOLICITADO')]), true)
  assert.equal(todosListos([i('BUZO', 'ESTAMPADO:LISTO|BORDADO:LISTO'), i('ENVÍO QUITO', 'SOLICITADO')]), true)
})

test('una prenda sin terminar sí lo frena', () => {
  assert.equal(todosListos([i('BUZO', 'LISTO'), i('HOODIE', 'SOLICITADO'), i('ENVIO', 'LISTO')]), false)
  assert.equal(todosListos([i('BUZO', 'ESTAMPADO:LISTO|BORDADO:SOLICITADO')]), false)
  assert.equal(todosListos([i('HOODIE GAMER - ENVÍO GRATIS', 'SOLICITADO'), i('BUZO', 'LISTO')]), false)
  assert.equal(todosListos([i('BUZO', null)]), false)
})

test('un pedido que solo tiene envío no se despacha solo', () => {
  assert.equal(todosListos([i('ENVIO', 'SOLICITADO')]), false)
  assert.equal(todosListos([i('ENVIO', 'LISTO')]), true)
})

test('qué es una línea de envío', () => {
  for (const x of ['ENVIO', 'ENVÍO SERVIENTREGA PROVINCIA', ' envío ']) assert.ok(esLineaDeEnvio(x), x)
  for (const x of ['BUZO', 'ENVIOS CLUB BUZO', '', null]) assert.ok(!esLineaDeEnvio(x), String(x))
})
