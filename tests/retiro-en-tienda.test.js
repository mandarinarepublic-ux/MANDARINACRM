import test from 'node:test'
import assert from 'node:assert/strict'
import { RETIRO_EN_TIENDA, esRetiroEnTienda } from '../lib/direccionPedido.js'

test('reconoce el retiro, también con el día y la hora agregados', () => {
  assert.ok(esRetiroEnTienda(RETIRO_EN_TIENDA.direccion))
  assert.ok(esRetiroEnTienda('Local Mandarina Republic\r\nLunes 6pm'))
})
test('una dirección normal o vacía no es retiro', () => {
  for (const t of ['', null, undefined, 'Calle principal: Olmedo', 'Lugar de referencia: frente al Local Mandarina Republic']) assert.equal(esRetiroEnTienda(t), false)
})
