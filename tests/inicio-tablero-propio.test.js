// El tablero del INICIO para un vendedor con el permiso MI_TABLERO (2-dic-2026).
//
//  ☠️ Ve SOLO sus ventas. El vendedor lo fija el SERVIDOR con el usuario de la
//     base (su NOMBRE, que es lo que guarda `pedidos.vendedor_id`); lo que mande
//     el navegador en `?vendedor=` se ignora.
//  ☠️ `porVendedor` de crm.tablero_admin ignora a propósito el filtro de
//     vendedor (para saltar de uno a otro). Sin recortarlo, ella vería cuánto
//     vendió cada compañero aunque todo lo demás fuera suyo.
//
// `node --test` no entiende `@/`: lo puro se importa relativo, lo demás se lee.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { recortarTableroPropio } from '../lib/tablero.js'
import { tieneTableroPropio } from '../lib/tiendasUsuario.js'

const leer = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
const sinComentarios = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n')
const ruta = sinComentarios(leer('../app/api/inicio/tablero/route.js'))
const tablero = sinComentarios(leer('../components/inicio/TableroAdmin.js'))
const barra = sinComentarios(leer('../components/inicio/BarraFiltrosInicio.js'))
const inicio = sinComentarios(leer('../app/dashboard/page.js'))
const usuarios = leer('../app/dashboard/usuarios/page.js')

test('el permiso MI_TABLERO se lee de accesos, en las dos formas del usuario', () => {
  assert.strictEqual(tieneTableroPropio({ accesos: ['VER_TODAS_LAS_VENTAS', 'MI_TABLERO'] }), true)
  assert.strictEqual(tieneTableroPropio({ ACCESOS: ['MI_TABLERO'] }), true)
  assert.strictEqual(tieneTableroPropio({ accesos: ['VER_TODAS_LAS_VENTAS'] }), false)
  assert.strictEqual(tieneTableroPropio(null), false)
})

test('recortar: porVendedor queda solo con lo suyo y lo demás no se toca', () => {
  const t = {
    kpis: { monto: 10 },
    porVendedor: { 'JACKELINE BARRETO': { monto: 10, pedidos: 1 }, 'CAMILA': { monto: 99, pedidos: 9 } },
    porTienda: { MANDARINA: { monto: 10, pedidos: 1 } },
  }
  const r = recortarTableroPropio(t, 'JACKELINE BARRETO')
  assert.deepStrictEqual(Object.keys(r.porVendedor), ['JACKELINE BARRETO'])
  assert.deepStrictEqual(r.kpis, { monto: 10 })
  assert.deepStrictEqual(r.porTienda, t.porTienda)
  assert.deepStrictEqual(recortarTableroPropio({ porVendedor: { CAMILA: {} } }, 'X').porVendedor, {})
  assert.strictEqual(recortarTableroPropio(null, 'X'), null)
})

test('la ruta: ADMIN ve todo; con MI_TABLERO el vendedor lo pone la base', () => {
  assert.match(ruta, /await usuarioDeSesion\(/)
  assert.match(ruta, /tieneTableroPropio\(/)
  assert.match(ruta, /status: 403/)
  // El vendedor del navegador se borra ANTES de leer los filtros.
  assert.match(ruta, /searchParams\.delete\('vendedor'\)/)
  assert.match(ruta, /p_vendedor: propio \? usuario\.NOMBRE : f\.vendedor/)
  assert.match(ruta, /recortarTableroPropio\(data, usuario\.NOMBRE, extra\)/)
})

test('la pantalla: sin selector de vendedor, sin top vendedores, sin accesos de admin', () => {
  assert.match(tablero, /export default function TableroAdmin\(\{ user, propio = false \}\)/)
  assert.match(tablero, /sinVendedor=\{propio\}/)
  assert.match(barra, /sinVendedor/)
  assert.match(tablero, /!propio && \(/)
  assert.match(tablero, /Solo tus ventas/)
})

test('INICIO: ADMIN y quien tiene MI_TABLERO montan el tablero; no piden /api/inicio', () => {
  assert.match(inicio, /tieneTableroPropio\(user\)\) return <TableroAdmin user=\{user\} propio \/>/)
  assert.match(inicio, /if \(!user \|\| user\.rol === 'ADMIN' \|\| tieneTableroPropio\(user\)\) return/)
})

test('el permiso se marca por persona en Usuarios', () => {
  assert.match(usuarios, /\['MI_TABLERO', /)
})

test('sin NOMBRE en la base no hay tablero propio: falla CERRADO, no abre toda la casa', () => {
  // `p_vendedor: undefined` llega como null a la base = SIN filtro = todo.
  assert.match(ruta, /if \(propio && !String\(usuario\.NOMBRE \|\| ''\)\.trim\(\)\)/)
})
