// Los menores que dejó la revisión del tablero del INICIO (2-dic-2026).
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { parsearFiltros, comparacionParcial, serieDiasDelPeriodo } from '../lib/tablero.js'

const leer = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
const sinComentarios = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n')
const tablero = sinComentarios(leer('../components/inicio/TableroAdmin.js'))
const tarjetas = sinComentarios(leer('../components/inicio/TarjetasKpi.js'))
const barras = sinComentarios(leer('../components/GraficoBarras.js'))
const sql = leer('../docs/sql/2026-12-01-tablero-admin.sql')
const inicio = sinComentarios(leer('../app/dashboard/page.js'))
const q = (o) => new URLSearchParams(o)

test('base parcial: la comparación que arranca antes del primer pedido se marca', () => {
  assert.strictEqual(comparacionParcial({ desde: '2026-06-01', hasta: '2026-06-30' }, '2026-06-18'), true)
  assert.strictEqual(comparacionParcial({ desde: '2026-10-01', hasta: '2026-10-31' }, '2026-06-18'), false)
  // Toda antes del primer pedido: no es parcial, es «sin datos» (base 0).
  assert.strictEqual(comparacionParcial({ desde: '2026-05-01', hasta: '2026-05-31' }, '2026-06-18'), false)
  assert.strictEqual(comparacionParcial(null, '2026-06-18'), false)
  assert.match(tablero, /comparacionParcial\(resp\.comparado, data\.primerPedido\)/)
  assert.match(tarjetas, /avisoParcial/)
})

test('Por cobrar no lleva flecha: el período anterior ya tuvo tiempo de cobrarse', () => {
  assert.match(tarjetas, /sinFlecha: true/)
  assert.match(tarjetas, /saldo de lo vendido/)
})

test('«No comparar» manda también en modo día, y no dice «sin datos»', () => {
  assert.match(tablero, /const noComparar = resp\.comparar === 'ninguno'/)
  assert.match(tablero, /modoDia && !noComparar \? promedioDiario/)
  assert.match(tarjetas, /noComparar/)
})

test('cambiar el período desde la barra olvida el día tocado', () => {
  assert.match(tablero, /const cambiarDesdeBarra = /)
  assert.match(tablero, /onCambiar=\{cambiarDesdeBarra\}/)
  assert.match(tablero, /const limpiar = \(\) => \{ setPeriodoAntesDelDia\(null\); setDiaTocado\(null\)/)
})

test('el aviso ámbar dice nombres, no claves crudas', () => {
  assert.match(tablero, /nombreDeFiltro\(/)
  assert.doesNotMatch(tablero, /map\(\(k\) => ` · \$\{filtro\[k\]\}`\)/)
})

test('un rango de más de 400 días cae al mes en curso Y lo dice', () => {
  const f = parsearFiltros(q({ desde: '2024-01-01', hasta: '2026-12-01' }), '2026-12-02')
  assert.strictEqual(f.desde, '2026-12-01')
  assert.strictEqual(f.ajuste, 'rango_largo')
  assert.strictEqual(parsearFiltros(q({ desde: 'basura', hasta: '2026-12-01' }), '2026-12-02').ajuste, 'fecha_invalida')
  assert.strictEqual(parsearFiltros(q({}), '2026-12-02').ajuste, null)
  assert.strictEqual(parsearFiltros(q({ desde: '2026-11-01', hasta: '2026-11-30' }), '2026-12-02').ajuste, null)
  assert.match(tablero, /resp\.ajuste === 'rango_largo'/)
})

test('la SQL: prendas en orden dentro del jsonb_agg y sin el comparado diario que nadie usa', () => {
  assert.match(sql, /jsonb_agg\(jsonb_build_object\('producto', producto, 'unidades', unidades, 'monto', monto\) order by unidades desc, monto desc\)/)
  assert.doesNotMatch(sql, /por_dia_cmp/)
  assert.doesNotMatch(sql, /porDiaComparado/)
})

test('días fuera de un rango a mitad de mes se apagan en el gráfico diario', () => {
  const porDia = ['2026-11-09', '2026-11-10', '2026-11-15', '2026-11-16']
    .map((dia) => ({ dia, monto: 1, pedidos: 1, unidades: 1 }))
  const s = serieDiasDelPeriodo(porDia, '2026-12-02', { desde: '2026-11-10', hasta: '2026-11-15' }, false)
  assert.deepStrictEqual(s.map((d) => Boolean(d.fuera)), [true, false, false, true])
  // En modo día NO se apaga nada: el gráfico es el mando para saltar de día.
  const m = serieDiasDelPeriodo(porDia, '2026-12-02', { desde: '2026-11-10', hasta: '2026-11-10' }, true)
  assert.ok(m.every((d) => !d.fuera))
  assert.match(barras, /d\.fuera \? 0\.25/)
})

test('page.js sin imports que no se usan', () => {
  const linea = inicio.split('\n').find((l) => l.includes("from '@/lib/parseFecha'")) || ''
  for (const n of ['parseFecha,', 'fechaISOEcuador', 'hoyEcuador']) {
    assert.ok(!linea.includes(n), `${n} se importa y no se usa`)
  }
  assert.match(linea, /formatFechaDia/)
})
