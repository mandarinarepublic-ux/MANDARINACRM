// ORQUESTADOR IA (15-dic-2026): que no falte, no se encime y no se separe ninguna pieza.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  acomodar, artesSugeridos, cambiosDeMarca, cantidadValida, marcasPorNombre, medidaImagen, nombreMesa, piezasDeProyecto,
  puedeOrquestar, resumenCorte, revisarProyecto, validarMedida, verificarAcomodo,
} from '../lib/orquestador.js'
import { armarPdfMesa, claveImagen } from '../lib/mesaPdf.js'

const M = (talla, a, b, c, d) => ({ talla, cuerpo_ancho: a, cuerpo_alto: b, manga_ancho: c, manga_alto: d })
const MEDIDAS = [M('3 AÑOS', 39, 42, 33, 35), M('6 AÑOS', 45, 51, 41, 43), M('XS', 56, 63, 48, 56), M('S', 58, 65, 52, 57), M('M', 62, 68, 53, 62), M('L', 64, 72, 56, 63), M('XL', 70, 76, 60, 68), M('2XL', 72, 80, 62, 70)]
const TODAS = ['frente', 'espalda', 'manga_izq', 'manga_der']
const prod = (nombre, tallas, extra = {}) => ({ nombre, piezas: TODAS, tallas, artes: { frente: { id: 1 }, espalda: { id: 2 }, manga: { id: 3 } }, ...extra })

test('caso JAC: 5 prendas, 20 piezas, sin gastar más papel que el programa de Python (659 cm)', () => {
  const ps = piezasDeProyecto([prod('NARUTO', { XL: 1 }), prod('SPIDER', { '2XL': 1 }), prod('SYMBIOTE', { M: '1' }), prod('HEIDI', { L: 1 }), prod('CLASICO', { XL: 1 })], MEDIDAS)
  assert.equal(ps.length, 20)
  const a = acomodar(ps)
  assert.deepEqual(verificarAcomodo(ps, a), [])
  assert.ok(a.cm <= 659 * 1.05, `usó ${a.cm} cm`)
})

test('86 prendas mezcladas: ninguna pieza falta, se encima ni se separa más de una mesa', () => {
  const ps = piezasDeProyecto([prod('A', { S: 8, M: 14, L: 10 }), prod('B', { XS: 4, M: 12, XL: 9, '2XL': 6 }), prod('C', { '3 AÑOS': 3, '6 AÑOS': 4, L: 16 })], MEDIDAS)
  assert.equal(ps.length, 86 * 4)
  const a = acomodar(ps, { intentos: 60 })
  assert.deepEqual(verificarAcomodo(ps, a), [])
  assert.ok(a.mesas.every((m) => m.largo <= 500))
})

test('el mismo proyecto da siempre el mismo acomodo', () => {
  const ps = piezasDeProyecto([prod('A', { M: 5, XL: 3 })], MEDIDAS)
  assert.deepEqual(acomodar(ps, { intentos: 30 }), acomodar(ps, { intentos: 30 }))
})

test('solo las piezas marcadas: solo frente, solo mangas', () => {
  assert.deepEqual(piezasDeProyecto([prod('A', { M: 2 }, { piezas: ['frente'] })], MEDIDAS).map((p) => p.pieza), ['frente', 'frente'])
  const mangas = piezasDeProyecto([prod('A', { M: 1 }, { piezas: ['manga_izq', 'manga_der'], artes: { manga: { id: 3 }, manga_der: { id: 9 } } })], MEDIDAS)
  assert.deepEqual(mangas.map((p) => p.arteId), [3, 9])
})

test('☠️ talla sin medida o pieza sin arte: no deja armar y dice cuál', () => {
  const r = revisarProyecto({ nombre: 'x', productos: [prod('DOOM', { '8 AÑOS': 1 }, { artes: { frente: { id: 1 }, espalda: { id: 2 } } })] }, MEDIDAS)
  assert.ok(r.errores.some((e) => e.includes('8 AÑOS') && e.includes('DOOM')))
  assert.ok(r.errores.some((e) => e.includes('manga izq')))
  const sinEspalda = revisarProyecto({ nombre: 'x', productos: [prod('DOOM', { M: 1 }, { artes: { frente: { id: 1 }, manga: { id: 2 } } })] }, MEDIDAS)
  assert.deepEqual(sinEspalda.errores, ['DOOM: falta el arte de espalda'])
})

test('☠️ cantidades raras nunca crean prendas de más', () => {
  for (const [v, n] of [['', 0], [null, 0], ['0', 0], ['3', 3], [2, 2], ['-1', null], ['1.5', null], ['1e3', null], ['abc', null]]) assert.equal(cantidadValida(v), n, String(v))
  assert.equal(piezasDeProyecto([prod('A', { M: '-1', L: '1.5' })], MEDIDAS).length, 0)
  for (const v of ['1.5', '', '-2']) assert.ok(revisarProyecto({ nombre: 'x', productos: [prod('A', { M: v })] }, MEDIDAS).errores.length, v)
  assert.deepEqual(revisarProyecto({ nombre: 'x', productos: [prod('A', { M: '1' })] }, MEDIDAS).errores, [])
})

test('☠️ una medida más grande que la mesa se rechaza, no se cuelga', () => {
  assert.equal(validarMedida(MEDIDAS[0]), '')
  assert.match(validarMedida(M('X', 160, 70, 50, 50)), /no entra/)
  assert.ok(validarMedida(M('X', 0, 70, 50, 50)))
  assert.ok(validarMedida(M('', 60, 70, 50, 50)))
  assert.throws(() => acomodar([{ id: 0, prenda: 0, w: 160, h: 170, etiqueta: 'X' }]), /no entra/)
})

test('la verificación sí detecta piezas encimadas y faltantes', () => {
  const ps = piezasDeProyecto([prod('A', { M: 1 })], MEDIDAS)
  const roto = acomodar(ps)
  Object.assign(roto.mesas[0].piezas[1], { x: roto.mesas[0].piezas[0].x, y: roto.mesas[0].piezas[0].y })
  assert.ok(verificarAcomodo(ps, roto).some((m) => m.includes('pegada')))
  const falta = acomodar(ps)
  falta.mesas[0].piezas.pop()
  assert.ok(verificarAcomodo(ps, falta).some((m) => m.startsWith('Falta')))
})

test('avisa si el arte es chico o se deforma, sin bloquear; un arte 2:3 normal no avisa', () => {
  const p = { nombre: 'x', productos: [prod('A', { XL: 1 })] }
  const bien = { 1: { ancho: 5400, alto: 8100 }, 2: { ancho: 5400, alto: 8100 }, 3: { ancho: 3720, alto: 5580 } }
  assert.deepEqual(revisarProyecto(p, MEDIDAS, bien), { errores: [], avisos: [] })
  const r = revisarProyecto(p, MEDIDAS, { ...bien, 1: { ancho: 800, alto: 900 }, 2: { ancho: 9000, alto: 4000 } })
  assert.equal(r.errores.length, 0)
  assert.equal(r.avisos.length, 2)
})

test('artes desde la Biblioteca: un archivo sirve de espalda y mangas; un PDF no se puede usar', () => {
  const a = artesSugeridos([{ id: 5, ext: 'png', nombre_original: 'b', piezas: ['espalda', 'manga'] }, { id: 4, ext: 'png', nombre_original: 'a', piezas: ['frente'] }, { id: 9, ext: 'pdf', nombre_original: 'c', piezas: ['frente'] }, { id: 6, ext: 'png', piezas: null }])
  assert.deepEqual([a.frente.id, a.espalda.id, a.manga.id], [4, 5, 5])
  assert.deepEqual(marcasPorNombre('naruto-pecho-tejido.png'), ['frente'])
  assert.deepEqual(marcasPorNombre('batman-espalda-manga.png'), ['espalda', 'manga'])
  assert.deepEqual(marcasPorNombre('iron-manga-der-guantelete.png'), ['manga_der'])
  assert.deepEqual(marcasPorNombre('goku.png'), [])
})

test('marcar un arte le quita la marca al anterior del mismo diseño y conserva las otras', () => {
  const fs = [{ id: 1, piezas: ['espalda', 'manga'] }, { id: 2, piezas: null }]
  assert.deepEqual(cambiosDeMarca(fs, fs[1], 'manga'), [{ id: 1, piezas: ['espalda'] }, { id: 2, piezas: ['manga'] }])
  assert.deepEqual(cambiosDeMarca(fs, fs[0], 'manga'), [])
})

test('lo marcado manda sobre lo que diga el nombre del archivo', () => {
  const a = artesSugeridos([{ id: 1, ext: 'png', nombre_original: 'x', piezas: ['frente'] }, { id: 8, ext: 'png', nombre_original: 'viejo-pecho.png' }, { id: 9, ext: 'png', nombre_original: 'a-espalda.png' }])
  assert.deepEqual([a.frente.id, a.espalda.id], [1, 9])
})

test('corte por talla, nombre del archivo, tamaño de imagen y permisos', () => {
  assert.deepEqual(resumenCorte([prod('A', { M: 2 }), prod('B', { M: 1 }, { piezas: ['frente'] })], MEDIDAS), [{ talla: 'M', prendas: 3, frente: 3, espalda: 2, mangas: 4 }])
  assert.equal(nombreMesa({ nombre: 'Ugly: lunes/1', fecha: '2026-12-15' }, 0, 4, 486), 'Ugly lunes 1 2026-12-15 - Mesa 1 de 4 - 158x486.pdf')
  const png = new Uint8Array(30)
  png.set([0x89, 0x50, 0x4e, 0x47], 0)
  png.set([0, 0, 0x15, 0x18], 16)
  png.set([0, 0, 0x1f, 0xa4], 20)
  assert.deepEqual(medidaImagen(png), { ancho: 5400, alto: 8100 })
  assert.equal(medidaImagen(new Uint8Array(40)), null)
  assert.ok(puedeOrquestar('ADMIN') && puedeOrquestar('DISEÑO') && !puedeOrquestar('VENDEDOR') && !puedeOrquestar(null))
})

test('PDF de la mesa: tamaño real, un arte repetido va una sola vez y el índice apunta bien', () => {
  const k = claveImagen(1, false)
  const g = claveImagen(1, true)
  const im = { jpeg: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), ancho: 10, alto: 10 }
  const et = { bits: new Uint8Array([255, 255]), ancho: 8, alto: 2 }
  const base = { ancho: 60, alto: 70 }
  const trozos = armarPdfMesa({
    largo: 200,
    colocadas: [{ ...base, x: 2, y: 3, clave: k, etiqueta: 'A' }, { ...base, x: 64, y: 3, clave: k, etiqueta: 'B' }, { x: 2, y: 75, ancho: 70, alto: 60, clave: g, etiqueta: 'A' }],
    imagenes: new Map([[k, im], [g, im]]),
    etiquetas: new Map([['A', et], ['B', et]]),
  })
  const t = Buffer.concat(trozos).toString('latin1')
  assert.ok(t.startsWith('%PDF-1.4') && t.endsWith('%%EOF\n'))
  assert.ok(t.includes('/MediaBox[0 0 4478.740 5669.291]')) // 158 × 200 cm en puntos
  assert.equal(t.match(/DCTDecode/g).length, 2)
  assert.equal(t.match(/\/a0 Do/g).length, 2)
  const xref = Number(/startxref\n(\d+)/.exec(t)[1])
  assert.ok(t.slice(xref).startsWith('xref'))
  ;[...t.slice(xref).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => assert.ok(t.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)))
  assert.throws(() => armarPdfMesa({ largo: 9, colocadas: [{ clave: 'z', etiqueta: 'A' }], imagenes: new Map(), etiquetas: new Map() }))
})
