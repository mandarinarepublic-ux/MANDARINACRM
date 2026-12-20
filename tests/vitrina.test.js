import test from 'node:test'
import assert from 'node:assert/strict'
import { avisoDerechos, codigoWeb, idDeCodigo, indicePublico, leerPropuesta, motivoBloqueo, tipoImagen } from '../lib/vitrina.js'

const propio = { id: 7, origen: 'propio', categoria: 'disenos', coleccion: 'bordados_propios', carpeta_origen: 'Bordados/FLORES' }
const PNG = 'data:image/png;base64,' + Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').toString('base64')
const bien = { nombre: ' Rosa  roja ', categoria: 'Flores y adornos', ancho_cm: '9,5', alto_cm: 7, imagen: PNG }
const fila = (x = {}) => ({ diseno_id: 7, nombre: 'Rosa', categoria: 'Flores y adornos', ancho_cm: '9.5', alto_cm: '7.0', prenda_clara: false,
  publica_url: 'https://res.cloudinary.com/x/image/upload/v1/vitrina-web/bor-7.webp', estado: 'APROBADO', aprobado_por: 'RODRIGO', diseno: propio, ...x })

test('lo de clientes, empresas y colegios no sale nunca', () => {
  assert.equal(motivoBloqueo(propio), '')
  assert.ok(motivoBloqueo(null))
  assert.ok(motivoBloqueo({ ...propio, eliminado: true }))
  assert.ok(motivoBloqueo({ ...propio, origen: 'cliente' }))
  for (const categoria of ['clientes', 'Empresas', 'colegios']) assert.ok(motivoBloqueo({ ...propio, categoria }))
})

test('personajes, marcas y comprados avisan', () => {
  assert.equal(avisoDerechos(propio), '')
  for (const x of [{ franquicia: 'Disney' }, { origen: 'marca' }, { coleccion: 'anime' }, { carpeta_origen: 'DISEÑOS/MARCA' }]) assert.ok(avisoDerechos({ ...propio, ...x }))
})

test('la propuesta se valida y limpia', () => {
  const r = leerPropuesta(bien)
  assert.equal(r.ok, true)
  assert.equal(r.datos.nombre, 'Rosa roja')
  assert.equal(r.datos.ancho_cm, 9.5)
  assert.equal(r.datos.imagen_url, null)
  for (const x of [{ nombre: 'a' }, { nombre: '<b>x</b>' }, { categoria: 'Otra' }, { ancho_cm: 0 }, { alto_cm: 'x' }, { ancho_cm: 41 }, { imagen: '' }]) {
    assert.equal(leerPropuesta({ ...bien, ...x }).ok, false, JSON.stringify(x))
  }
  assert.equal(leerPropuesta({ ...bien, imagen: undefined }, { conImagen: true }).ok, true)
})

test('la imagen se reconoce por sus bytes, no por su etiqueta', () => {
  assert.equal(tipoImagen(PNG), 'png')
  assert.equal(tipoImagen(PNG.replace('png', 'webp')), null)
  assert.equal(tipoImagen('data:image/svg+xml;base64,PHN2Zz4='), null)
  assert.equal(tipoImagen('https://ejemplo.com/a.png'), null)
})

test('el índice público lleva SOLO los campos permitidos y solo lo aprobado', () => {
  const i = indicePublico([fila(), fila({ diseno_id: 8, estado: 'CANDIDATO' }), fila({ diseno_id: 9, estado: 'RETIRADO' }),
    fila({ diseno_id: 10, diseno: { ...propio, origen: 'cliente' } }), fila({ diseno_id: 11, publica_url: null })])
  assert.equal(i.cat.length, 1)
  assert.deepEqual(i.cat[0].d.map((d) => d.id), ['BOR-7'])
  assert.deepEqual(Object.keys(i.cat[0].d[0]).sort(), ['h', 'id', 'm', 'n', 'u', 'w'])
  assert.doesNotMatch(JSON.stringify(i), /RODRIGO|Bordados\/|aprobado|origen/)
})

test('el código BOR-n vuelve al diseño', () => {
  assert.equal(idDeCodigo(codigoWeb(123)), 123)
  assert.equal(idDeCodigo('bor 45'), 45)
  assert.equal(idDeCodigo('bordado'), null)
})
