// La tira de stickers de la Zebra: etiqueta de 5 x 2 cm con MANDARINA y el número (Rodrigo, 1-ene-2027).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MEDIDA_BASE, medidaSegura, leerCuantos, leerRango, htmlStickers, anchoHoja } from '../lib/tiraStickers.js'
import { conLetra } from '../lib/sticker.js'
import { puedeAutoservicio } from '../lib/rutasAutoservicio.js'
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const cuenta = (h, re) => (h.match(re) || []).length

test('por defecto 50 x 20 mm, de a una a lo ancho', () => {
  assert.deepEqual(MEDIDA_BASE, { ancho: 50, alto: 20, columnas: 1, separacion: 2 })
  const h = htmlStickers(1, 3, MEDIDA_BASE)
  assert.match(h, /@page\{size:50mm 20mm;margin:0\}/)
  assert.equal(cuenta(h, /<section/g), 3)
  for (const n of ['T-0001', 'T-0002', 'T-0003']) assert.ok(h.includes(`>${n}<`), n)
  assert.equal(cuenta(h, /MANDARINA/g), 3)
})

test('rollo de dos a lo ancho: dos por fila y la última puede quedar a medias', () => {
  const h = htmlStickers(9, 11, { ...MEDIDA_BASE, columnas: 2 })
  assert.match(h, /@page\{size:102mm 20mm;margin:0\}/)
  assert.equal(cuenta(h, /<section/g), 2)
  assert.equal(cuenta(h, /class="stk"/g), 3)
})

test('medidas vacías o rotas quedan imprimibles y nunca pasan del ancho de la Zebra', () => {
  assert.deepEqual(medidaSegura(null), MEDIDA_BASE)
  assert.deepEqual(medidaSegura({ ancho: '', alto: 'x', columnas: '', separacion: null }), MEDIDA_BASE)
  assert.deepEqual(medidaSegura({ ancho: '50,5', alto: '20' }), { ...MEDIDA_BASE, ancho: 50.5 })
  const m = medidaSegura({ ancho: 50, alto: 20, columnas: 4, separacion: 2 })
  assert.equal(m.columnas, 2)
  assert.ok(anchoHoja(m) <= 104)
})

test('cuántos y qué rango', () => {
  assert.deepEqual([leerCuantos('100'), leerCuantos(3), leerCuantos('500')], [100, 3, 500])
  for (const x of ['', '0', '501', '1.5', '-3', 'x', null]) assert.equal(leerCuantos(x), null, String(x))
  assert.deepEqual(leerRango('T-0012', '15'), { desde: 12, hasta: 15 })
  assert.deepEqual(leerRango('12', ''), { desde: 12, hasta: 12 })
  assert.match(leerRango('', '3').error, /desde/i)
  assert.match(leerRango('15', '12').error, /menor/)
  assert.match(leerRango('15', 'abc').error, /hasta/i)
  assert.match(leerRango('1', '501').error, /500/)
})

test('lo que dice la base también sale con la T', () => {
  assert.equal(conLetra('El sticker 147 ya está usado'), 'El sticker T-0147 ya está usado')
})

test('☠️ solo la responsable de la tienda y ADMIN imprimen; la tablet no', () => {
  const r = leer('app/api/sucursal/stickers/route.js')
  for (const m of ['GET', 'POST']) {
    const f = r.slice(r.indexOf(`export async function ${m}`))
    assert.match(f.slice(0, 250), /await quienInventaria\(\)/, m)
    assert.equal(puedeAutoservicio(m, '/api/sucursal/stickers'), false)
  }
})

test('☠️ los números se reservan ANTES de imprimir, y reintentar no gasta otros', () => {
  const p = leer('app/dashboard/stickers/page.js')
  assert.ok(p.indexOf("accion: 'nuevos'") > 0 && p.indexOf("accion: 'nuevos'") < p.indexOf('.print()'))
  assert.match(p, /clave: clave\.current/)
  assert.match(leer('app/dashboard/catalogo/page.js'), /href="\/dashboard\/stickers"/)
})
