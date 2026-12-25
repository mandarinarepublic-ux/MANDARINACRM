import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { esManifiestoValido, leerManifiesto, filaDiseno, filasArchivos, sinMd5Repetidos } from '../lib/cargaBiblioteca.js'

const MD5 = 'fabcf2fc93d1331b37f00770a9a069fe'
const archivo = { md5: MD5, ext: 'emb', bytes: 69632, nombre_original: 'A.EMB', talla: null, ruta_origen: 'WebMandarina\\BORDADOS\\A.EMB', r2_key: `disenos/${MD5}.emb` }
const reg = { clave: 'mandarina|WebMandarina/BORDADOS|A', nombre: 'A', coleccion: 'mandarina', categoria: 'BORDADOS', franquicia: null, personaje: null, origen: 'propio', area: 'BORDADO', carpeta_origen: 'WebMandarina/BORDADOS', archivos: [archivo] }

test('solo se aceptan manifiestos de la carpeta cargas/', () => {
  assert.equal(esManifiestoValido('cargas/registro-anime.jsonl'), true)
  assert.equal(esManifiestoValido('disenos/abc.jsonl'), false)
  assert.equal(esManifiestoValido('cargas/../disenos/x.jsonl'), false)
  assert.equal(esManifiestoValido(''), false)
})

test('leerManifiesto: la última línea de una clave gana y las rotas se cuentan', () => {
  const otro = { ...reg, nombre: 'A2' }
  const { registros, rotas } = leerManifiesto([JSON.stringify(reg), '{"clave":"x", roto', JSON.stringify(otro), ''].join('\n'))
  assert.equal(registros.length, 1)
  assert.equal(registros[0].nombre, 'A2')
  assert.equal(rotas, 1)
})

test('filaDiseno normaliza origen, colección y deja la clave de carga', () => {
  const f = filaDiseno({ ...reg, origen: 'raro', coleccion: 'xyz', area: 'cualquiera' })
  assert.equal(f.origen, 'propio')
  assert.equal(f.coleccion, 'otras')
  assert.equal(f.area, null)
  assert.equal(f.clave_carga, reg.clave)
  assert.equal(f.creado_por, 'carga-inicial')
})

test('filasArchivos descarta claves R2 que no son las del md5', () => {
  const malo = { ...archivo, r2_key: 'otra/cosa.emb' }
  const filas = filasArchivos({ ...reg, archivos: [archivo, malo, { ...archivo, md5: 'XYZ' }] }, 7)
  assert.equal(filas.length, 1)
  assert.equal(filas[0].diseno_id, 7)
  assert.equal(filas[0].r2_key, `disenos/${MD5}.emb`)
})

test('sinMd5Repetidos deja uno por md5', () => {
  const filas = filasArchivos(reg, 1)
  assert.equal(sinMd5Repetidos([...filas, ...filas]).length, 1)
})

test('la ruta de carga exige ADMIN antes de leer nada', () => {
  const src = readFileSync(new URL('../app/api/admin/biblioteca-carga/route.js', import.meta.url), 'utf8')
  const iAdmin = src.indexOf('requireAdmin(req)')
  assert.ok(iAdmin > 0 && iAdmin < src.indexOf('urlDescarga('))
  assert.match(src, /esManifiestoValido\(/)
  assert.match(src, /\.limit\(/)
})

test('leerMuestras: solo las que tienen imagen, gana la última y la URL es la del CRM', async () => {
  const { leerMuestras } = await import('../lib/cargaBiblioteca.js')
  const filas = leerMuestras([
    JSON.stringify({ clave: 'a', md5: MD5, fuente: 'puntadas' }),
    JSON.stringify({ clave: 'b', error: 'sin formato con imagen' }),
    JSON.stringify({ clave: 'c', md5: 'no-es-md5' }),
    '{"clave":"d", roto',
    JSON.stringify({ clave: 'e', md5: MD5 }),
    JSON.stringify({ clave: 'e', error: 'falló al rehacer' }),
  ].join('\n'))
  assert.deepEqual(filas, [{ clave: 'a', url: `/api/disenos/muestra/${MD5}` }])
})

test('las rutas de muestras exigen sesión/ADMIN antes de firmar nada', () => {
  const m = readFileSync(new URL('../app/api/admin/biblioteca-muestras/route.js', import.meta.url), 'utf8')
  assert.ok(m.indexOf('requireAdmin(req)') > 0 && m.indexOf('requireAdmin(req)') < m.indexOf('urlDescarga('))
  const g = readFileSync(new URL('../app/api/disenos/muestra/[md5]/route.js', import.meta.url), 'utf8')
  assert.ok(g.indexOf('contextoDisenos()') > 0 && g.indexOf('contextoDisenos()') < g.indexOf('urlDescarga('))
  assert.match(g, /MD5_RE\.test/)
})

test('la colección «Diseños DTF» existe en la carga, la subida, la API y las pantallas', async () => {
  const { readFileSync } = await import('node:fs')
  const { COLECCIONES_SUBIDA, origenPorColeccion } = await import('../lib/disenos.js')
  assert.equal(filaDiseno({ ...reg, coleccion: 'dtf', origen: 'tercero' }).coleccion, 'dtf')
  assert.ok(COLECCIONES_SUBIDA.includes('dtf'))
  assert.equal(origenPorColeccion('dtf'), 'tercero')
  // Si falta en una, el filtro se ignora en silencio o el selector sale con el nombre vacío.
  for (const f of ['app/api/disenos/route.js', 'app/dashboard/biblioteca/page.js', 'app/dashboard/biblioteca/vitrina/elegir/page.js',
    'components/SubirBiblioteca.js', 'components/orquestador/ElegirDiseno.js']) {
    assert.match(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /'dtf'|dtf:/, f)
  }
})
