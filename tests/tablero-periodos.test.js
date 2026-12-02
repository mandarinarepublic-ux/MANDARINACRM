// Las fechas del tablero de ADMIN del INICIO: qué período se mira, contra qué
// se compara y qué tramo pinta el gráfico diario.
//
// Lo que se fija aquí son las formas de que un número MIENTA sin error:
//
//  ☠️ Comparar «del 1 al 15» contra un mes COMPLETO: el día 5 siempre parecería
//     un desastre. Se compara el mismo tramo.
//  ☠️ Un ?desde= con basura que se cuela a la base y pinta otro período del que
//     dice el título. Todo lo que no se entiende cae al mes en curso.
//  ☠️ «▲ ∞ %» cuando el período anterior vale 0 (antes de junio de 2026 no hay
//     pedidos en el CRM). Sin base, no hay porcentaje.
//  ☠️ Elegir un día y que el gráfico diario se quede con UNA barra: es el mando,
//     sigue mostrando el mes entero.
//
// `node --test` no entiende `@/`: por eso el import es relativo.
import test from 'node:test'
import assert from 'node:assert'
import { atajos, parsearFiltros, rangoComparado, tramoSerieDiaria, variacion } from '../lib/tablero.js'

const qs = (o) => new URLSearchParams(o)

test('atajos desde un hoy fijo', () => {
  const a = atajos('2026-12-01')
  assert.deepStrictEqual(a.hoy, { desde: '2026-12-01', hasta: '2026-12-01' })
  assert.deepStrictEqual(a.mes, { desde: '2026-12-01', hasta: '2026-12-01' })
  assert.deepStrictEqual(a.mesAnterior, { desde: '2026-11-01', hasta: '2026-11-30' })
  assert.deepStrictEqual(a.dias7, { desde: '2026-11-25', hasta: '2026-12-01' })
  assert.deepStrictEqual(a.anio, { desde: '2026-01-01', hasta: '2026-12-01' })
  // Enero: el mes anterior es diciembre del año pasado.
  assert.deepStrictEqual(atajos('2027-01-10').mesAnterior, { desde: '2026-12-01', hasta: '2026-12-31' })
})

test('sin parámetros = mes en curso, comparar con el anterior, de entrada', () => {
  const f = parsearFiltros(qs({}), '2026-12-15')
  assert.deepStrictEqual([f.desde, f.hasta, f.comparar, f.esDeEntrada], ['2026-12-01', '2026-12-15', 'anterior', true])
  assert.deepStrictEqual([f.tienda, f.vendedor, f.origen, f.pago, f.ciudad], [null, null, null, null, null])
})

test('basura, futuro, al revés o más de 400 días caen al mes en curso', () => {
  for (const o of [
    { desde: 'x', hasta: '2026-12-01' },
    { desde: '2026-12-01', hasta: '2027-01-01' },
    { desde: '2026-11-10', hasta: '2026-11-01' },
    { desde: '2025-01-01', hasta: '2026-12-01' },
    { desde: '2026-02-30', hasta: '2026-03-01' },
  ]) {
    const f = parsearFiltros(qs(o), '2026-12-15')
    assert.deepStrictEqual([f.desde, f.hasta], ['2026-12-01', '2026-12-15'], JSON.stringify(o))
  }
})

test('comparar desconocido cae a «anterior»; textos recortados y vacío = null', () => {
  const f = parsearFiltros(qs({ comparar: 'lo-que-sea', tienda: '  ', vendedor: 'x'.repeat(300) }), '2026-12-15')
  assert.strictEqual(f.comparar, 'anterior')
  assert.strictEqual(f.tienda, null)
  assert.strictEqual(f.vendedor.length, 120)
  assert.strictEqual(parsearFiltros(qs({ comparar: 'anio' }), '2026-12-15').comparar, 'anio')
  assert.strictEqual(parsearFiltros(qs({ comparar: 'ninguno' }), '2026-12-15').comparar, 'ninguno')
})

test('un día elegido o cualquier filtro ya no es de entrada', () => {
  assert.strictEqual(parsearFiltros(qs({ desde: '2026-11-29', hasta: '2026-11-29' }), '2026-12-01').esDeEntrada, false)
  assert.strictEqual(parsearFiltros(qs({ tienda: 'YAW' }), '2026-12-01').esDeEntrada, false)
  // Pedir explícitamente el mes en curso SIGUE siendo de entrada.
  assert.strictEqual(parsearFiltros(qs({ desde: '2026-12-01', hasta: '2026-12-15' }), '2026-12-15').esDeEntrada, true)
})

test('comparar: mismo tramo del mes anterior, recortado al último día', () => {
  assert.deepStrictEqual(rangoComparado('2026-11-01', '2026-11-30', 'anterior'), { desde: '2026-10-01', hasta: '2026-10-31' })
  assert.deepStrictEqual(rangoComparado('2026-12-01', '2026-12-15', 'anterior'), { desde: '2026-11-01', hasta: '2026-11-15' })
  assert.deepStrictEqual(rangoComparado('2026-03-01', '2026-03-31', 'anterior'), { desde: '2026-02-01', hasta: '2026-02-28' })
  assert.deepStrictEqual(rangoComparado('2026-02-01', '2026-02-28', 'anterior'), { desde: '2026-01-01', hasta: '2026-01-31' })
  assert.deepStrictEqual(rangoComparado('2026-03-01', '2026-03-30', 'anterior'), { desde: '2026-02-01', hasta: '2026-02-28' })
  assert.deepStrictEqual(rangoComparado('2026-11-29', '2026-11-29', 'anterior'), { desde: '2026-11-28', hasta: '2026-11-28' })
  assert.deepStrictEqual(rangoComparado('2026-11-10', '2026-11-19', 'anterior'), { desde: '2026-10-31', hasta: '2026-11-09' })
  assert.deepStrictEqual(rangoComparado('2026-11-01', '2026-11-30', 'anio'), { desde: '2025-11-01', hasta: '2025-11-30' })
  assert.deepStrictEqual(rangoComparado('2028-02-29', '2028-02-29', 'anio'), { desde: '2027-02-28', hasta: '2027-02-28' })
  assert.strictEqual(rangoComparado('2026-11-01', '2026-11-30', 'ninguno'), null)
})

test('serie diaria: el mes entero aunque se elija un día; null si pasa de 62 días', () => {
  assert.deepStrictEqual(tramoSerieDiaria('2026-11-29', '2026-11-29', '2026-12-01'), { desde: '2026-11-01', hasta: '2026-11-30' })
  assert.deepStrictEqual(tramoSerieDiaria('2026-12-01', '2026-12-01', '2026-12-01'), { desde: '2026-12-01', hasta: '2026-12-01' })
  assert.deepStrictEqual(tramoSerieDiaria('2026-10-20', '2026-11-05', '2026-12-01'), { desde: '2026-10-01', hasta: '2026-11-30' })
  assert.strictEqual(tramoSerieDiaria('2026-01-01', '2026-12-01', '2026-12-01'), null)
})

test('variación: sin base no hay porcentaje', () => {
  assert.deepStrictEqual(variacion(28298, 24000), { pct: 18, sube: true })
  assert.deepStrictEqual(variacion(90, 100), { pct: -10, sube: false })
  assert.deepStrictEqual(variacion(100, 100), { pct: 0, sube: true })
  assert.strictEqual(variacion(500, 0), null)
  assert.strictEqual(variacion(500, null), null)
})

test('promedio diario: solo los días que ya pasaron, y null sin días', async () => {
  const { promedioDiario } = await import('../lib/tablero.js')
  const porDia = [
    { dia: '2026-12-01', monto: 100, pedidos: 2, unidades: 4 },
    { dia: '2026-12-02', monto: 300, pedidos: 4, unidades: 8 },
    { dia: '2026-12-03', monto: 0, pedidos: 0, unidades: 0 }, // mañana: no cuenta
  ]
  assert.deepStrictEqual(promedioDiario(porDia, '2026-12-02'), { monto: 200, pedidos: 3, unidades: 6 })
  assert.strictEqual(promedioDiario([], '2026-12-02'), null)
  assert.strictEqual(promedioDiario(null, '2026-12-02'), null)
})
