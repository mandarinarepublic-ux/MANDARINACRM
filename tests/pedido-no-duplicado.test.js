import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { esNumeroOcupado, esClaveRepetida, claveEnvioValida } from '../lib/reintento-pedido.js'

// 4-dic-2026: MAN-JAC-6838…6841 = 4 pedidos iguales en 54 s por volver a apretar el botón.

test('clave repetida NO se confunde con número ocupado (no se reintenta con otro número)', () => {
  const clave = { code: '23505', message: 'duplicate key value violates unique constraint "pedidos_clave_envio_key"' }
  const numero = { code: '23505', message: 'duplicate key value violates unique constraint "pedidos_unique_id_key"' }
  assert.equal(esClaveRepetida(clave), true)
  assert.equal(esNumeroOcupado(clave), false)
  assert.equal(esNumeroOcupado(numero), true)
  assert.equal(esClaveRepetida(numero), false)
})

test('solo se aceptan claves con forma de UUID; lo demás = sin clave', () => {
  assert.equal(claveEnvioValida('3f1c2a9e-8b7d-4c6e-9f00-1a2b3c4d5e6f'), '3f1c2a9e-8b7d-4c6e-9f00-1a2b3c4d5e6f')
  assert.equal(claveEnvioValida(''), null)
  assert.equal(claveEnvioValida('corta'), null)
  assert.equal(claveEnvioValida("x'; drop table--aaaaaaaaaaaa"), null)
  assert.equal(claveEnvioValida(undefined), null)
})

test('el servidor busca la clave ANTES de crear y la guarda al crear', () => {
  const src = readFileSync(new URL('../app/api/pedidos/route.js', import.meta.url), 'utf8')
  const busca = src.indexOf('pedidoPorClaveEnvio(claveEnvio)')
  assert.ok(busca > 0 && busca < src.indexOf('upsertClienteByCedula('), 'busca antes de tocar nada')
  assert.match(src, /claveEnvio,\n\s*\}\), siguienteNumeroPedido\)/)
  const db = readFileSync(new URL('../lib/db/pedidos.js', import.meta.url), 'utf8')
  assert.match(db, /clave_envio: claveEnvio \|\| null/)
})

test('el formulario manda la clave, tiene candado y no reactiva el botón al crear', () => {
  const src = readFileSync(new URL('../app/dashboard/nuevo-pedido/page.js', import.meta.url), 'utf8')
  assert.match(src, /claveEnvio: claveEnvioRef\.current/)
  assert.match(src, /if \(enviandoRef\.current \|\| creadoRef\.current\) return/)
  const cuerpo = src.slice(src.indexOf('async function crearPedido()'), src.indexOf("if (!user) return null"))
  assert.doesNotMatch(cuerpo, /finally\s*\{\s*setLoading\(false\)/, 'sin finally que reactive el botón')
  assert.match(cuerpo, /emitirFactura && !repetido/)
})
