import test from 'node:test'
import assert from 'node:assert/strict'
import { celularEscrito, motivoSinFicha, claveCelular, celularSirveParaBuscar, fichasPorCelular, rellenarConFicha, mismaFicha } from '../lib/clientePorCelular.js'

const A = { CLIENTE_ID: '1', NOMBRE: 'Ana', CEDULA: '1710034065', CELULAR: '0981112223', EMAIL: '', CIUDAD: 'Quito' }
const B = { CLIENTE_ID: '2', NOMBRE: 'Beto', CEDULA: '0926687856', CELULAR: '+593 98 111 2223' }

test('el mismo celular en cualquier formato', () => {
  assert.equal(claveCelular('0981112223'), claveCelular('593981112223'))
  assert.equal(claveCelular('123'), '')
})
test('los números de relleno no buscan y los compartidos por muchas fichas no ofrecen', () => {
  assert.deepEqual(fichasPorCelular(Array(10).fill(A), '0981112223'), [])
  assert.equal(fichasPorCelular(Array(5).fill(A), '0981112223').length, 5) // se muestra la lista
  for (const c of ['0000000000', '0999999999', '']) assert.equal(celularSirveParaBuscar(c), false)
  assert.equal(celularSirveParaBuscar('0981112223'), true)
})
test('devuelve todas las fichas del celular para que el vendedor elija', () => {
  assert.deepEqual(fichasPorCelular([A, B, { CELULAR: '0990000001' }], '0981112223').map(f => f.NOMBRE), ['Ana', 'Beto'])
})
test('con una cédula ya escrita solo vale la ficha de esa cédula', () => {
  assert.deepEqual(fichasPorCelular([A, B], '0981112223', '0926687856').map(f => f.NOMBRE), ['Beto'])
  assert.deepEqual(fichasPorCelular([A, B], '0981112223', '1111111111'), [])
})
test('lo vacío de la ficha no borra lo escrito', () => {
  const r = rellenarConFicha({ nombre: 'x', email: 'a@b.com', celular: '0981112223', direccion: 'P' }, A, '')
  assert.equal(r.email, 'a@b.com'); assert.equal(r.nombre, 'Ana'); assert.equal(r.direccion, 'P')
})
test('otra cédula = otra persona; ficha sin cédula se puede completar', () => {
  assert.equal(mismaFicha('1710034065', '0926687856'), false)
  assert.equal(mismaFicha('1710034065', '1710034065 '), true)
  assert.equal(mismaFicha('', '1710034065'), true)
})

test('siempre se dice por qué no se ofreció una ficha', () => {
  assert.match(motivoSinFicha([], '0981112223'), /Cliente nuevo/)
  assert.match(motivoSinFicha(Array(10).fill(A), '0981112223'), /demasiadas fichas/)
  assert.match(motivoSinFicha([A], '0981112223'), /otra cédula/)
})

test('un celular pegado desde WhatsApp queda en formato local', () => {
  assert.equal(celularEscrito('+593 98 765 4321'), '0987654321')
  assert.equal(celularEscrito('098-765-4321'), '0987654321')
  assert.equal(celularEscrito('09876'), '09876')
})
