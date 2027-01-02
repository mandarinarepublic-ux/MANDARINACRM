// Ponerle stickers a una prenda que ya existe en Sucursal, desde «Editar» (Rodrigo, 1-ene-2027).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { escritos, resumenStickers, rechazoAlPoner } from '../lib/sticker.js'
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('solo cuentan los campos escritos', () => {
  assert.deepEqual(escritos(['147', '', ' ', 'T-0148']), ['147', 'T-0148'])
  assert.deepEqual(escritos(undefined), [])
})

test('antes de guardar dice cuántas había y cuántas quedan', () => {
  assert.deepEqual(resumenStickers(3, 2), { texto: 'Tenías 3, vas a dejar 2 con sticker.', faltan: 1 })
  assert.deepEqual(resumenStickers(2, 2), { texto: 'Tenías 2, vas a dejar 2 con sticker.', faltan: 0 })
  assert.deepEqual(resumenStickers(1, 2), { texto: 'Tenías 1, vas a dejar 2 con sticker.', faltan: 0 })
})

test('☠️ el stock no baja en silencio: con menos números que prendas hay que confirmar ESA cantidad', () => {
  const p = { stock: 3, con_sticker: false, precio: 35 }
  assert.match(rechazoAlPoner(p, 2, undefined), /Tenías 3, vas a dejar 2/)
  assert.match(rechazoAlPoner(p, 2, 2), /Tenías 3/, 'confirmó viendo otra cantidad: se vuelve a preguntar')
  assert.equal(rechazoAlPoner(p, 2, 3), null)
  assert.equal(rechazoAlPoner(p, 3, undefined), null)
  assert.equal(rechazoAlPoner(p, 4, undefined), null)
})

test('la que ya tiene stickers solo suma, sin precio no entra y la que no existe se dice', () => {
  assert.equal(rechazoAlPoner({ stock: 3, con_sticker: true, precio: 35 }, 1), null)
  assert.match(rechazoAlPoner({ stock: 1, con_sticker: false, precio: 0 }, 1), /precio/)
  assert.match(rechazoAlPoner(null, 1), /no existe/i)
})

test('la ruta revisa antes de escribir y la pantalla no pierde los números', () => {
  const r = leer('app/api/sucursal/unidades/route.js')
  assert.ok(r.indexOf('rechazoAlPoner(') > 0 && r.indexOf('rechazoAlPoner(') < r.indexOf('await registrarPrenda('))
  const c = leer('app/dashboard/catalogo/page.js')
  assert.match(c, /poner: true/)
  assert.match(c, /Sin sticker/)
  assert.match(c, /puedeInventario && !p\.CON_STICKER/)
  assert.match(leer('components/catalogo/LlegoPrenda.js'), /<NumerosSticker/)
})
