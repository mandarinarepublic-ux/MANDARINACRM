// La ruta del tablero de ADMIN del INICIO (/api/inicio/tablero).
//
//  ☠️ Es la única puerta a los números de TODA la casa: si dejara pasar a un
//     vendedor, vería las ventas de todos. Por eso exige ADMIN contra la base.
//  ☠️ Las fechas NO se arman aquí: las resuelve lib/tablero.js, que tiene
//     pruebas. Una ruta que calculara «el mes anterior» por su cuenta volvería a
//     comparar tramos distintos.
//
// `node --test` no entiende `@/`: por eso se lee el fuente.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'

const api = readFileSync(new URL('../app/api/inicio/tablero/route.js', import.meta.url), 'utf8')
const sinComentarios = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
const codigo = sinComentarios(api)

test('ADMIN o MI_TABLERO, verificado contra la base; la identidad por cookie', () => {
  assert.match(codigo, /await usuarioDeSesion\(/)
  assert.match(codigo, /usuario\.ROL === 'ADMIN'/)
  assert.doesNotMatch(codigo, /searchParams\.get\('rol'\)/)
})

test('las fechas salen de lib/tablero, no se arman en la ruta', () => {
  assert.match(codigo, /parsearFiltros\(/)
  assert.match(codigo, /rangoComparado\(/)
  assert.match(codigo, /tramoSerieDiaria\(/)
  assert.match(codigo, /rpc\('tablero_admin'/)
})

test('el error se registra con await', () => {
  assert.match(codigo, /await registrarEvento\(/)
})

test('dynamic: nunca se cachea', () => {
  assert.match(codigo, /export const dynamic = 'force-dynamic'/)
})
