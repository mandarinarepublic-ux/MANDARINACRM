import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { precioPersonalizado, claveDiseno, PRENDAS, TALLAS_PERSONALIZADO } from '../lib/ventaTienda/personalizado.js'
import { calcularCompra } from '../lib/ventaTienda/precios.js'

const est = (cm, vista = 'frente') => ({ vista, tecnica: 'estampado', tipo: 'imagen', cm })
const bor = (cm, x = {}) => ({ vista: 'frente', tecnica: 'bordado', tipo: 'imagen', cm, ...x })
const pr = (prenda, diseno, talla = 'M', iguales = 1) => precioPersonalizado({ prenda, talla, diseno, iguales })
const p = (...a) => pr(...a).unitarioC

test('hoodie por cantidad', () => {
  assert.deepEqual([1, 2, 5, 6, 11, 12, 23, 24].map((n) => p('hoodie-regular', [est(20)], 'M', n)), [2000, 1800, 1800, 1700, 1700, 1600, 1600, 1500])
  assert.equal(p('buzo-regular', [est(20)], 'M', 24), 1800)
  assert.equal(p('camiseta', [est(20)]), 1500)
  assert.equal(p('camiseta-normal', [est(20)]), 1200)
})
test('estampados: el primero de regalo; el grande paga la diferencia', () => {
  assert.equal(p('hoodie-regular', [est(20), est(42, 'espalda')]), 2600)
  assert.equal(p('hoodie-regular', [est(42, 'espalda')]), 2200)
  assert.equal(p('hoodie-regular', [est(10), est(29, 'espalda')]), 2200, 'se regala el más caro de los chicos')
  assert.equal(p('hoodie-regular', [est(60, 'espalda')]), 2600)
})
test('bordados de tabla y 2XL', () => {
  assert.equal(p('hoodie-regular', [bor(15)]), 3000)
  assert.equal(p('hoodie-regular', [bor(5, { tipo: 'texto' })], '2XL'), 2700)
  assert.equal(p('hoodie-regular', [bor(12, { tipo: 'texto' })]), 3000, 'texto de más de 10 cm va por la tabla')
  assert.equal(p('camiseta-normal', [bor(15)]), 2200)
})
test('mascota $30 con la prenda incluida', () => {
  assert.equal(p('hoodie-regular', [bor(15, { mascota: true })]), 3000)
  assert.equal(p('camiseta-normal', [bor(15, { mascota: true })]), 3000)            // (P) las 4 prendas
  assert.equal(p('hoodie-regular', [bor(15, { mascota: true })], 'M', 12), 3000)    // (P) no baja por cantidad
  assert.equal(p('hoodie-regular', [bor(20, { mascota: true })], '2XL'), 4000)      // (P) 30 + 8 + 2
  assert.equal(p('hoodie-regular', [bor(15, { mascota: true }), bor(8, { vista: 'derecha' })]), 3600)
  assert.equal(p('hoodie-regular', [bor(8, { mascota: true }), { ...bor(15, { mascota: true }), vista: 'espalda' }]), 3600, 'la más grande va en los $30')
})
test('medidas y datos imposibles', () => {
  for (const [que, r] of Object.entries({
    'bordado de 31': pr('hoodie-regular', [bor(31, { vista: 'espalda' })]),
    'más de lo que cabe al frente': pr('hoodie-regular', [est(30)]),
    'más de lo que cabe en la manga': pr('camiseta', [est(15, 'derecha')]),
    'sin medida': pr('hoodie-regular', [est(0)]),
    'medida NaN': pr('hoodie-regular', [est(NaN)]),
    'prenda sin precio': pr('jogger', []),
    'hoodie a secas es el oversize de IND': pr('hoodie', [est(10)]),
    'nombre heredado': pr('constructor', [est(10)]),
    'talla que no hacemos': pr('hoodie-regular', [est(10)], '9XL'),
    'vista inventada': pr('hoodie-regular', [est(10, 'capucha')]),
    'técnica inventada': pr('hoodie-regular', [{ ...est(10), tecnica: 'vinil' }]),
    'mascota en texto': pr('hoodie-regular', [bor(5, { tipo: 'texto', mascota: true })]),
    'mascota estampada': pr('hoodie-regular', [{ ...est(10), mascota: true }]),
    'sin diseño': pr('hoodie-regular', []),
    'cantidad mala': pr('hoodie-regular', [est(10)], 'M', 0),
  })) assert.ok(r.error && r.unitarioC === undefined, que)
})
test('los topes son los del diseñador', () => {
  const js = readFileSync(new URL('../public/disenador/disenador.js', import.meta.url), 'utf8')
  for (const [k, v] of Object.entries(PRENDAS)) {
    const i = [...js.matchAll(new RegExp(`^ +"?${k}"?: \\{$`, 'gm'))].map((m) => js.slice(m.index, m.index + 3500)).find((b) => b.includes('desde:'))
    assert.ok(i, `${k} no está en el diseñador`)
    assert.equal(v.frente, Number(i.match(/frenteMax: (\d+)/)[1]), k)
    assert.equal(v.manga, Number(i.match(/mangaMax: (\d+)/)[1]), k)
    for (const t of TALLAS_PERSONALIZADO) assert.ok(i.includes(`"${t}"`), `${k} ${t}`)
  }
})

const linea = (talla, cantidad, x = {}) => ({ origen: 'PERSONALIZADO', clave: `d1-${talla}`, prenda: 'hoodie-regular', color: 'Negro', talla, huella: 'h1', diseno: [est(20)], cantidad, ...x })
const compra = (...lineas) => calcularCompra({ lineas, entrega: 'RETIRO' })
test('el mismo diseño suma entre tallas; otro diseño, otro color o una mascota no', () => {
  assert.deepEqual(compra(linea('S', 2), linea('2XL', 4)).lineas.map((l) => l.unitarioC), [1700, 1900])
  assert.deepEqual(compra(linea('S', 1), linea('M', 1, { huella: 'h2' })).lineas.map((l) => l.unitarioC), [2000, 2000])
  assert.deepEqual(compra(linea('S', 1), linea('M', 1, { color: 'Rojo' })).lineas.map((l) => l.unitarioC), [2000, 2000])
  const mascota = { diseno: [bor(15, { mascota: true })] }
  assert.deepEqual(compra(linea('S', 1, mascota), linea('M', 5, mascota), linea('L', 1)).lineas.map((l) => l.unitarioC), [3000, 3000, 2000])
  assert.notEqual(claveDiseno(linea('S', 1)), claveDiseno(linea('S', 1, mascota)))
  assert.equal(claveDiseno(linea('S', 1)), claveDiseno(linea('XL', 3)))
})
test('lo personalizado se hace: entra en la mitad del abono; sin precio no se cobra', () => {
  const c = compra(linea('M', 1), { origen: 'SUCURSAL', clave: 'S1', precioC: 3500, cantidad: 1 })
  assert.deepEqual([c.hoyC, c.hacerC, c.minimoC, c.totalC], [3500, 2000, 4500, 5500])
  assert.throws(() => compra(linea('M', 1, { prenda: 'jogger' })))
  assert.equal(compra(linea('M', 1, { precioC: 1 })).totalC, 2000, 'un precio que venga en la línea no cuenta')
})
