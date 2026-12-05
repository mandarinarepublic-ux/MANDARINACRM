import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { areaAlCrear } from '../lib/areaAutomatica.js'

test('Ugly Sweater sin diseño, vacío o estampado → SUBLIMACION', () => {
  // Nombres reales que entraron mal el 4-dic-2026.
  assert.equal(areaAlCrear('Ugly Sweater Navideño Batman Gold', 'PRODUCTO SIN DISEÑO'), 'SUBLIMACION')
  assert.equal(areaAlCrear('Buzo Navidad "Snoopy Christmas" Ugly Sweater Negro', 'PRODUCTO SIN DISEÑO'), 'SUBLIMACION')
  assert.equal(areaAlCrear('BUZO NAVIDAD GRINCH UGLY SWEATER', 'ESTAMPADO'), 'SUBLIMACION')
  assert.equal(areaAlCrear('UGLY SWEATER', ''), 'SUBLIMACION')
  assert.equal(areaAlCrear('Ugly Sweaters - Jack Skellington', 'PREMIUM - SIN DISEÑO'), 'SUBLIMACION')
})

test('lo que el vendedor eligió a propósito se respeta', () => {
  assert.equal(areaAlCrear('Ugly Sweater Marvel', 'SUBLIMACION'), 'SUBLIMACION')
  assert.equal(areaAlCrear('Ugly Sweater bordado', 'BORDADO'), 'BORDADO')
  assert.equal(areaAlCrear('Ugly Sweater Marvel', 'ESTAMPADO + BORDADO'), 'ESTAMPADO + BORDADO')
  assert.equal(areaAlCrear('Ugly Sweater', 'ENTREGA EN TIENDA'), 'ENTREGA EN TIENDA')
})

test('las demás prendas no cambian', () => {
  assert.equal(areaAlCrear('Suéter Bordado Premium Ecuador', 'BORDADO'), 'BORDADO')
  assert.equal(areaAlCrear('Hoodie Premium', 'PRODUCTO SIN DISEÑO'), 'PRODUCTO SIN DISEÑO')
  assert.equal(areaAlCrear('Camiseta', undefined), '')
})

test('createItem usa la regla (único punto donde nacen las prendas)', () => {
  const src = readFileSync(new URL('../lib/db/detalle.js', import.meta.url), 'utf8')
  assert.match(src, /const area = areaAlCrear\(productoNombre,/)
})
