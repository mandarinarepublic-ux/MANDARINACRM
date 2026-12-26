import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { filtrarProductos, precioDesde } from '../lib/filtrarProductos.js'

const leer = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')
const L = [{ t: 'Hoodie Cíclope X-Men' }, { t: 'Camiseta Goku' }]
const buscar = (q) => filtrarProductos(L, q, p => [p.t]).map(p => p.t)

test('busca sin tildes y en cualquier orden', () => {
  assert.deepEqual(buscar('ciclope hoodie'), ['Hoodie Cíclope X-Men'])
  assert.deepEqual(buscar('GOKÚ'), ['Camiseta Goku'])
  assert.deepEqual(buscar('goku hoodie'), [])
  assert.equal(buscar('  ').length, 2)
  assert.deepEqual(filtrarProductos(null, 'x', () => []), [])
})
test('precio desde: el menor, y sin precio cuando no hay', () => {
  assert.equal(precioDesde([{ price: '35.00' }, { price: '19.99' }]), 'desde $19.99')
  assert.equal(precioDesde([{ price: '0' }]), 'Sin precio')
  assert.equal(precioDesde(), 'Sin precio')
})
test('☠️ SUCURSAL y PERSONALIZADO son vistas: nunca la tienda del pedido', () => {
  const page = leer('../app/dashboard/nuevo-pedido/page.js')
  assert.ok(!/setTienda\('(SUCURSAL|PERSONALIZADO)'\)/.test(page))
  assert.match(page, /d\.tienda && d\.tienda !== 'SUCURSAL'/)
  const paso = leer('../components/pedido/PasoProductos.js')
  assert.match(paso, /if \(v !== 'SUCURSAL' && v !== 'PERSONALIZADO'\) onTienda\(v\)/)
})
