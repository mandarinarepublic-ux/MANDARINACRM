import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { filtrarProductos, precioDesde } from '../lib/filtrarProductos.js'
import { itemDeSucursal, leerCompraSucursal } from '../lib/itemSucursal.js'
import { COLORES_ORDENADOS, colorDeLista, filtrarColores, coloresDeTexto } from '../lib/coloresPrenda.js'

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
  assert.match(paso, /if \(v !== 'SUCURSAL' && v !== 'PERSONALIZADO'\) onTienda\?\.\(v\)/)
})

test('☠️ ocultar los productos no pierde un formulario a medias, y Siguiente lo vuelve a mostrar', () => {
  const paso = leer('../components/pedido/PasoProductos.js')
  assert.match(paso, /className=\{abierto \? 'space-y-3' : 'hidden'\}/)
  assert.match(paso, /if \(!revelar\) return\n\s+setAbierto\(true\)/)
})
test('☠️ inicio: en el celular ninguna rejilla crece más que la pantalla', () => {
  assert.ok(!/"grid md:grid-cols/.test(leer('../components/inicio/TableroAdmin.js')))
})
test('una prenda de sucursal lleva los campos que lee el pedido', () => {
  const p = { ID: 's1', NOMBRE: 'Gorra', TALLA: 'M', COLOR: 'Negro', PRECIO: 10, FOTO_URL: 'https://x/a.jpg' }
  const it = itemDeSucursal(p)
  assert.deepEqual([it.productoNombre, it.sucursalId, it.fotoPecho, it.detalle], ['Gorra', 's1', 'https://x/a.jpg', 'Gorra - Talla M - Negro'])
  assert.deepEqual(leerCompraSucursal(JSON.stringify(p)), p)
  for (const malo of [null, '', '{', '{}']) assert.equal(leerCompraSucursal(malo), null)
})
test('colores: sin tildes, combinados y sin repetidos', () => {
  assert.equal(COLORES_ORDENADOS.length, 54)
  assert.equal(new Set(COLORES_ORDENADOS.map(c => c?.nombre)).size, 54)
  assert.equal(colorDeLista('GRIS RATON').hex, '#383735')
  assert.deepEqual(filtrarColores('neon verde').map(c => c.nombre), ['Verde neón', 'Verde neón oscuro'])
  assert.deepEqual(coloresDeTexto('Negro con rojo').map(c => c.nombre), ['Negro', 'Rojo'])
  assert.deepEqual(coloresDeTexto('Celeste/blanco').map(c => c.nombre), ['Celeste', 'Blanco'])
  assert.deepEqual(coloresDeTexto('tal cual diseño'), [])
  assert.deepEqual(coloresDeTexto(''), [])
})
