import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RETIRO_EN_TIENDA, esRetiroEnTienda } from '../lib/direccionPedido.js'

test('reconoce el retiro, también con el día y la hora agregados', () => {
  assert.ok(esRetiroEnTienda(RETIRO_EN_TIENDA.direccion))
  assert.ok(esRetiroEnTienda('Local Mandarina Republic\r\nLunes 6pm'))
})
test('una dirección normal o vacía no es retiro', () => {
  for (const t of ['', null, undefined, 'Calle principal: Olmedo', 'Lugar de referencia: frente al Local Mandarina Republic']) assert.equal(esRetiroEnTienda(t), false)
})

test('☠️ la tienda web no puede usar el retiro para saltarse la revisión de datos', () => {
  const ruta = readFileSync(new URL('../app/api/pedidos/route.js', import.meta.url), 'utf8')
  assert.match(ruta, /const retiro = !esTiendaWeb && esRetiroEnTienda\(direccionTexto\)/)
  assert.equal(ruta.match(/esRetiroEnTienda\(/g).length, 1)
})
