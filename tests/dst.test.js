import test from 'node:test'
import assert from 'node:assert/strict'
import { agruparColores, coloresDeFoto, leerDST, nombreBonito } from '../lib/dst.js'

// Puntadas de 9 unidades en el formato Tajima: alcanza para un cuadrito de prueba.
const p = (b0, b2 = 0x03) => [b0, 0, b2]
const DER = p(0x04), IZQ = p(0x08), ABAJO = p(0x10), COLOR = p(0, 0xc3), FIN = p(0, 0xf3)
const dst = (...m) => Uint8Array.from([...new Array(512).fill(32), ...m.flat()])
const cuadro = dst(DER, ABAJO, IZQ, COLOR, DER, ABAJO, DER, FIN)

test('lee puntadas, hilos y medida', () => {
  const d = leerDST(cuadro)
  assert.equal(d.bloques.length, 2)
  assert.equal(d.puntadas, 4)
  assert.deepEqual(d.bloques[0].slice(0, 4), [9, 0, 9, 9])
  assert.equal(d.ancho_cm, 0.2)
})

test('un archivo vacío o dañado avisa en vez de dibujar nada', () => {
  assert.throws(() => leerDST(new Uint8Array(10)), /dañado/)
  assert.throws(() => leerDST(dst(FIN)), /puntadas/)
})

test('los colores salen de la foto; lo que no se ve queda null', () => {
  const W = 20, data = new Uint8ClampedArray(W * W * 4).fill(255)
  for (let y = 2; y < 18; y++) for (let x = 2; x < 18; x++) data.set([200, 30, 30, 255], (y * W + x) * 4)
  assert.ok(coloresDeFoto(leerDST(cuadro).bloques, { data, width: W, height: W }).includes('#c81e1e'))
  assert.deepEqual(coloresDeFoto([[0, 0, 5, 5]], { data: new Uint8ClampedArray(W * W * 4).fill(255), width: W, height: W }), [null])
})

test('hilos del mismo color se cambian juntos', () => {
  const r = agruparColores(['#ff0000', '#0000ff', '#fa0505', null])
  assert.deepEqual(r.grupo.slice(0, 3), [0, 1, 0])
  assert.ok(r.colores.every((c) => /^#[0-9a-f]{6}$/.test(c)))
})

test('el nombre del archivo queda presentable y sin signos', () => {
  assert.equal(nombreBonito('FLOR_rosa-02.dst'), 'Flor rosa 02')
  assert.equal(nombreBonito('<b>x</b>').includes('<'), false)
  assert.equal(nombreBonito(null), '')
})
