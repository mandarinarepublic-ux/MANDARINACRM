import test from 'node:test'
import assert from 'node:assert'
import {
  mesActual, mesValido, correrMes, rangoDelMes, diaYHoraEc, casillas, nombreDia, grupoDe, contar,
  juntarPorNumero, resumenMes, motivoLegible, textoGuiaCliente, plantillaGuia, parametrosGuia,
} from '../lib/guiasMes.js'

test('el mes en curso es el de Ecuador, no el de UTC', () => {
  // 31-dic 20:00 en Ecuador ya es 1-ene en UTC.
  assert.equal(mesActual(Date.parse('2027-01-01T01:00:00Z')), '2026-12')
  assert.equal(mesActual(Date.parse('2027-01-01T05:00:00Z')), '2027-01')
})

test('el rango va de medianoche a medianoche de Ecuador y cruza el año', () => {
  assert.deepEqual(rangoDelMes('2026-12'), { desde: '2026-12-01T05:00:00.000Z', hasta: '2027-01-01T05:00:00.000Z' })
  assert.equal(correrMes('2026-01', -1), '2025-12')
  assert.equal(correrMes('2026-12', 1), '2027-01')
})

test('una guía de las 20:00 se queda en su día', () => {
  assert.deepEqual(diaYHoraEc('2026-12-19T01:02:00+00:00'), { dia: '2026-12-18', hora: '20:02' })
})

test('el mes que llega del navegador se valida', () => {
  for (const m of ['2026-13', '2026-1', '', null, "2026-12'"]) assert.ok(!mesValido(m), String(m))
  assert.ok(mesValido('2026-12'))
})

test('el calendario empieza en lunes', () => {
  const d = casillas('2026-12')   // 1-dic-2026 = martes
  assert.equal(d[0], null)
  assert.equal(d[1], '2026-12-01')
  assert.equal(d.length, 32)
  assert.equal(casillas('2026-11').indexOf('2026-11-01'), 6)   // domingo
  assert.equal(casillas('2027-02').length, 28)                 // empieza en lunes
  assert.equal(nombreDia('2026-12-18'), 'viernes 18')
})

test('colores por tienda', () => {
  assert.deepEqual(['MANDARINA', 'INDSTORE', 'YAW', '', null].map(grupoDe), ['MANDARINA', 'IND', 'YAW', 'SIN', 'SIN'])
})

test('una guía en dos pedidos cuenta una vez; sin número no se juntan', () => {
  const r = juntarPorNumero([
    { id: 1, numero: '90', pedido_id: 'A' }, { id: 2, numero: '90', pedido_id: 'B' },
    { id: 3, numero: '', pedido_id: 'C' }, { id: 4, numero: '', pedido_id: 'D' },
  ])
  assert.equal(r.length, 3)
  assert.deepEqual(r[0].otros, ['B'])
})

test('el resumen cuadra con las guías', () => {
  const g = (dia, grupo, sugerido) => ({ dia, grupo, sugerido })
  const guias = [g('2026-12-18', 'MANDARINA'), g('2026-12-18', 'SIN', 'MAN-1'), g('2026-12-17', 'IND')]
  assert.equal(contar(guias).total, 3)
  assert.equal(
    resumenMes({ mes: '2026-12', guias, enCurso: true, excluidas: 1 }),
    'En diciembre van 3 guías en 2 días: 1 de Mandarina, 1 de IND y 1 sin asignar. El día más fuerte fue el viernes 18, con 2. '
    + 'De las sin asignar, 1 ya tiene un pedido propuesto. No cuento 1 guía de clientes excluidos (Klever Cevallos).',
  )
  assert.equal(resumenMes({ mes: '2026-12', guias: [], enCurso: true }), 'No hay guías todavía en diciembre.')
})

test('los motivos reales del inbox se leen en cristiano', () => {
  assert.equal(motivoLegible('duda: tiene 3 pedidos que podrían ser: el más reciente es MAN-AND-7303 — propuesto X'), 'el cliente tiene 3 pedidos que podrían ser')
  assert.match(motivoLegible('duda: encontrado solo por nombre; celular distinto (CRM 09), misma dirección, tiene 2 pedidos que podrían ser: …'), /^el nombre cuadra.*2 pedidos posibles$/)
  assert.equal(motivoLegible('su pedido ya tiene guía'), 'su pedido ya tiene guía')
  // Los del 19-dic en adelante ya vienen en claro: pasan sin tocarse.
  const nuevo = 'Ana Paz tiene 2 pedidos donde podría ir: A (listo para despacho), B (en fábrica)'
  assert.equal(motivoLegible(nuevo), nuevo)
})

test('el mensaje lleva pedido, guía y link; sin link no deja la línea suelta', () => {
  const d = { nombre: 'Pablo Díaz', pedidoId: 'MAN-AND-7347', numero: '9038', link: 'https://x/?guia=9038', tienda: 'Mandarina' }
  for (const s of ['Hola Pablo', 'MAN-AND-7347', '9038', 'https://x/?guia=9038']) assert.ok(textoGuiaCliente(d).includes(s), s)
  assert.ok(!textoGuiaCliente({ ...d, link: null }).includes('Síguela'))
})

test('la plantilla solo sirve si tiene las 4 variables que se mandan', () => {
  assert.equal(parametrosGuia({ nombre: '', pedidoId: 'A', numero: '1', link: 'l' }).length, 4)
  assert.equal(plantillaGuia([{ name: 'guia_enviada', bodyVars: 3 }, { name: 'otra', bodyVars: 4 }]), null)
  assert.ok(plantillaGuia([{ name: 'guia_enviada', bodyVars: 4 }]))
})
