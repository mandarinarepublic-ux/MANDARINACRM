// El evolutivo del año del tablero de ADMIN (dic-2026).
//
//  ☠️ Antes del 18-jun-2026 no hay pedidos en el CRM: esos meses NO son cero
//     ventas, son «sin datos». Pintarlos en cero se lee como un derrumbe.
//  ☠️ El mes en curso no terminó: su barra corta no es una caída.
//  ☠️ El ticket no se suma entre tiendas: es monto / pedidos del mes entero.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { serieEvolutivo } from '../lib/tablero.js'

// Conteos reales del 1-dic-2026 por tienda (INDSTORE/MANDARINA/YAW).
// El monto es inventado (60 por pedido): aquí solo importa la forma.
const PEDIDOS = {
  '2026-06': [60, 46, 16], '2026-07': [187, 116, 63], '2026-08': [150, 141, 52], '2026-09': [169, 124, 50],
  '2026-10': [158, 149, 53], '2026-11': [232, 167, 64], '2026-12': [11, 19, 8],
}
const EVOLUTIVO_2026 = Array.from({ length: 12 }, (_, i) => {
  const mes = `2026-${String(i + 1).padStart(2, '0')}`
  const [ind, man, yaw] = PEDIDOS[mes] || [0, 0, 0]
  const t = (n) => ({ monto: n * 60, pedidos: n, unidades: n * 3 })
  const porTienda = PEDIDOS[mes] ? { INDSTORE: t(ind), MANDARINA: t(man), YAW: t(yaw) } : {}
  const total = ind + man + yaw
  return { mes, monto: total * 60, pedidos: total, unidades: total * 3, porTienda }
})

test('meses antes del primer pedido salen como sin_datos, no como cero', () => {
  const s = serieEvolutivo(EVOLUTIVO_2026, 'pedidos', '2026-12-01', '2026-06-18')
  assert.strictEqual(s.length, 12)
  assert.strictEqual(s[4].estado, 'sin_datos')
  assert.strictEqual(s[4].total, null)
  assert.strictEqual(s[5].estado, 'cerrado', 'junio arranca a medias pero tiene datos')
  assert.strictEqual(s[10].estado, 'cerrado')
  assert.strictEqual(s[11].estado, 'en_curso')
})

test('ticket = monto / pedidos del mes, y null sin pedidos', () => {
  const s = serieEvolutivo(EVOLUTIVO_2026, 'ticket', '2026-12-01', '2026-06-18')
  assert.strictEqual(s[0].total, null)
  assert.strictEqual(s[10].total, 60)
  assert.deepStrictEqual(s[10].partes, {}, 'el ticket no se apila por tienda')
})

test('las partes por tienda suman el total', () => {
  for (const m of ['pedidos', 'monto', 'unidades']) {
    for (const f of serieEvolutivo(EVOLUTIVO_2026, m, '2026-12-01', '2026-06-18')) {
      if (f.estado !== 'sin_datos') assert.strictEqual(Object.values(f.partes).reduce((a, b) => a + b, 0), f.total, `${m} ${f.mes}`)
    }
  }
  assert.strictEqual(serieEvolutivo(EVOLUTIVO_2026, 'pedidos', '2026-12-01', '2026-06-18')[10].total, 463)
})

test('sin datos de entrada no revienta', () => {
  assert.deepStrictEqual(serieEvolutivo(null, 'monto', '2026-12-01', null), [])
})

const evo = readFileSync(new URL('../components/inicio/GraficoEvolutivo.js', import.meta.url), 'utf8')
const tablero = readFileSync(new URL('../components/inicio/TableroAdmin.js', import.meta.url), 'utf8')

test('el componente dice «sin datos en el CRM» y «en curso», y tiene tabla plegable', () => {
  assert.match(evo, /sin datos en el CRM/)
  assert.match(evo, /en curso/)
  assert.match(evo, /<details/)
  assert.match(evo, /aria-pressed/)
})

test('tocar un mes acota el panel a ese mes (hasta hoy si es el en curso)', () => {
  assert.match(tablero, /<GraficoEvolutivo /)
  assert.match(tablero, /onMes=\{elegirMes\}/)
  assert.match(tablero, /hasta: fin > hoy \? hoy : fin/)
})
