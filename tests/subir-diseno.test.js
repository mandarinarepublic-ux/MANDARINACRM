import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { md5DeArchivo, pesoLegible, validarArchivo } from '../lib/subirDiseno.js'

test('md5DeArchivo: texto corto', async () => {
  const blob = new Blob(['hola mundo'])
  assert.equal(await md5DeArchivo(blob), '0ad066a5d29f3f2a2a1c7c17dd082a79')
})

test('md5DeArchivo: 9 MB de ceros, el troceo no altera la huella y avisa progreso', async () => {
  const buf = Buffer.alloc(9 * 1024 * 1024)
  const esperado = createHash('md5').update(buf).digest('hex')
  const avances = []
  assert.equal(await md5DeArchivo(new Blob([buf]), (p) => avances.push(p)), esperado)
  assert.equal(avances.length, 3)
  assert.equal(avances.at(-1), 1)
})

test('pesoLegible: coma decimal, decimales solo en GB y MB < 10', () => {
  assert.equal(pesoLegible(140 * 1024 * 1024), '140 MB')
  assert.equal(pesoLegible(850 * 1024), '850 KB')
  assert.equal(pesoLegible(1.2 * 1024 ** 3), '1,2 GB')
  assert.equal(pesoLegible(2.5 * 1024 * 1024), '2,5 MB')
  assert.equal(pesoLegible(500), '500 B')
})

test('validarArchivo: rechaza extensiones prohibidas y archivos vacíos', () => {
  assert.match(validarArchivo({ name: 'virus.EXE', size: 10 }), /No se aceptan archivos \.exe/)
  assert.match(validarArchivo({ name: 'sin_ext', size: 10 }), /extensión/)
  assert.match(validarArchivo({ name: 'a.ai', size: 0 }), /vacío/)
  assert.equal(validarArchivo({ name: 'a.ai', size: 10 }), '')
})
