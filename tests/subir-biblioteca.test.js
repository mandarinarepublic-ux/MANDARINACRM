// Subir diseños sueltos a la Biblioteca (4-dic-2026): agrupar, permisos y validación.
import test from 'node:test'
import assert from 'node:assert/strict'
import { agruparArchivos, agruparEnUno, indicePortada, carpetaDe, claveNombre, esImagenMuestra, indiceMuestra, nombreLegible } from '../lib/biblioteca.js'
import { origenPorColeccion, puedeSubirBiblioteca, validarSubidaBiblioteca } from '../lib/disenos.js'

const md5 = 'd41d8cd98f00b204e9800998ecf8427e'

test('juntar: mismo nombre en la misma carpeta = un diseño con varios formatos', () => {
  const g = agruparArchivos([
    { nombre: 'Goku_SSJ.ai', ruta: 'ANIME/goku/Goku_SSJ.ai' },
    { nombre: 'goku ssj.DST', ruta: 'ANIME/goku/goku ssj.DST' },
    { nombre: 'goku-ssj.png', ruta: 'ANIME/goku/goku-ssj.png' },
    { nombre: 'vegeta.ai', ruta: 'ANIME/goku/vegeta.ai' },
  ])
  assert.equal(g.length, 2)
  assert.deepEqual(g[0].indices, [0, 1, 2])
  assert.equal(g[0].carpeta, 'ANIME/goku')
  assert.equal(g[0].nombre, 'Goku SSJ')
})

test('☠️ el mismo nombre en DOS carpetas son dos diseños (logo.ai de dos clientes)', () => {
  const g = agruparArchivos([
    { nombre: 'logo.ai', ruta: 'CLIENTES/Colegio A/logo.ai' },
    { nombre: 'logo.ai', ruta: 'CLIENTES/Empresa B/logo.ai' },
  ])
  assert.equal(g.length, 2)
})

test('sin juntar: cada archivo es un diseño', () => {
  const g = agruparArchivos([{ nombre: 'a.ai', ruta: '' }, { nombre: 'a.png', ruta: '' }], { juntar: false })
  assert.equal(g.length, 2)
})

test('ayudas de nombre y carpeta', () => {
  assert.equal(carpetaDe('a/b/c.ai'), 'a/b')
  assert.equal(carpetaDe('c.ai'), '')
  assert.equal(claveNombre('Escudo_Ñandú-2.AI'), 'escudo nandu 2')
  assert.equal(nombreLegible('escudo__final.pdf'), 'escudo final')
})

test('la foto de muestra sale de la primera imagen del grupo', () => {
  const a = [{ nombre: 'x.ai' }, { nombre: 'x.PNG' }, { nombre: 'x.jpg' }]
  assert.equal(indiceMuestra(a, [0, 1, 2]), 1)
  assert.equal(indiceMuestra(a, [0]), -1)
  assert.ok(esImagenMuestra('a.svg'))
  assert.ok(!esImagenMuestra('a.psd'))
})

test('solo ADMIN y DISEÑO suben a la biblioteca', () => {
  assert.ok(puedeSubirBiblioteca({ rol: 'ADMIN' }))
  assert.ok(puedeSubirBiblioteca({ ROL: 'DISEÑO' }))
  assert.ok(puedeSubirBiblioteca({ rol: 'diseno' }))
  for (const rol of ['VENDEDOR', 'CORTE', 'DESPACHO', '', null]) assert.ok(!puedeSubirBiblioteca({ rol }), rol)
})

test('origen propuesto por colección', () => {
  assert.equal(origenPorColeccion('anime'), 'personaje')
  assert.equal(origenPorColeccion('mandarina'), 'propio')
  assert.equal(origenPorColeccion('otras'), 'cliente')
})

const archivo = { md5, bytes: 10, nombre: 'goku.ai', key: `disenos/${md5}.ai` }

test('validar: diseño nuevo pide nombre y colección', () => {
  assert.match(validarSubidaBiblioteca({ coleccion: 'anime', archivos: [archivo] }).error, /nombre/)
  assert.match(validarSubidaBiblioteca({ nombre: 'Goku', coleccion: 'pedidos', archivos: [archivo] }).error, /colección/)
  const { datos } = validarSubidaBiblioteca({ nombre: '  Goku  ', coleccion: 'anime', franquicia: ' ', archivos: [archivo] })
  assert.equal(datos.nombre, 'Goku')
  assert.equal(datos.origen, 'personaje')
  assert.equal(datos.franquicia, null)
  assert.equal(datos.archivos[0].ext, 'ai')
})

test('validar: agregar a un diseño existente no pide nombre', () => {
  const { datos } = validarSubidaBiblioteca({ disenoId: '15', archivos: [archivo] })
  assert.equal(datos.disenoId, 15)
  assert.match(validarSubidaBiblioteca({ disenoId: 'x', archivos: [archivo] }).error, /diseño/)
})

test('validar: archivos malos', () => {
  const base = { nombre: 'G', coleccion: 'anime' }
  assert.match(validarSubidaBiblioteca({ ...base, archivos: [] }).error, /ningún/)
  assert.match(validarSubidaBiblioteca({ ...base, archivos: [{ ...archivo, md5: 'zz' }] }).error, /huella/)
  assert.match(validarSubidaBiblioteca({ ...base, archivos: [{ ...archivo, nombre: 'virus.exe' }] }).error, /no es un tipo/)
  assert.match(validarSubidaBiblioteca({ ...base, archivos: [{ ...archivo, bytes: 0 }] }).error, /vacío/)
  assert.match(validarSubidaBiblioteca({ ...base, archivos: Array(51).fill(archivo) }).error, /Máximo 50/)
  assert.match(validarSubidaBiblioteca({ ...base, muestraMd5: 'x', archivos: [archivo] }).error, /muestra/)
})

// ── «Un solo diseño» (7-dic-2026) ───────────────────────────────────────────
const deNombres = (...n) => n.map((nombre) => ({ nombre, ruta: '' }))

test('un solo diseño: frente, espalda y mangas quedan juntos con el nombre común', () => {
  const g = agruparEnUno(deNombres('Goku_espalda.png', 'goku frente.png', 'Goku-manga derecha.ai'))
  assert.equal(g.length, 1)
  assert.deepEqual(g[0].indices, [0, 1, 2])
  assert.equal(g[0].nombre, 'Goku')
  assert.deepEqual(agruparEnUno([]), [])
})

test('un solo diseño: si los archivos solo dicen la parte, el nombre sale de la carpeta o queda vacío', () => {
  assert.equal(agruparEnUno(deNombres('frente.png', 'espalda.png'))[0].nombre, '')
  assert.equal(agruparEnUno(deNombres('manga derecha.png', 'manga izquierda.png'))[0].nombre, '')
  assert.equal(agruparEnUno([{ nombre: 'frente.png', ruta: 'ANIME/Goku/frente.png' }, { nombre: 'espalda.png', ruta: 'ANIME/Goku/espalda.png' }])[0].nombre, 'Goku')
})

test('la foto principal propuesta es el frente, no la primera por abecedario', () => {
  assert.equal(indicePortada(deNombres('espalda.png', 'frente.ai', 'frente.png')), 2)
  assert.equal(indicePortada(deNombres('a.ai', 'b.png')), 1)
  assert.equal(indicePortada(deNombres('a.ai')), -1)
})
