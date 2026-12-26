// BANCO Y PEDIDOS (25-dic-2026): «¿entró este pago?». Solo consulta y solo Rodrigo.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { consultar, elegirLink, leerValor, comprobanteLimpio, validarConsulta, estadoAviso, esMandarina, probableTienda, puedeVerBanco } from '../lib/bancoPedidos.js'
import { getNavItems } from '../lib/menu.js'

const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const AHORA = Date.parse('2026-12-25T23:00:00Z')
const pago = (pedido, monto, x = {}) => ({ pago_id: pedido, pedido, monto, regla: 'comprobante', tienda: 'MANDARINA', cliente: 'Ana Ruiz', celular: '0995550101', ...x })
const aviso = (x) => ({ id: 1, fecha: '2026-12-25T20:00:00Z', banco: 'Banco Pichincha', valor: 25, comprobante: '30109987', nombre: 'RUIZ MORA ANA LUCIA', pagos: [], repetidos: [], ...x })
const c = (q, avisos, extra) => consultar(q, avisos, { ahora: AHORA, ...extra })

test('valores: coma, punto, miles y basura', () => {
  assert.equal(leerValor('17,50'), 17.5); assert.equal(leerValor('$1.234,50'), 1234.5); assert.equal(leerValor('1,234.50'), 1234.5)
  assert.equal(leerValor(25), 25); assert.equal(leerValor('25'), 25)
  for (const v of ['', 'abc', 0, -5, '-5', null, NaN, '1e5']) assert.equal(leerValor(v), null, String(v))
})
test('comprobante: ceros delante no importan; muy corto no cuenta', () => {
  assert.equal(comprobanteLimpio('0030109987'), '30109987'); assert.equal(comprobanteLimpio('12345'), '')
})
test('mismo comprobante y valor, libre → sí entró y confirmar', () => {
  const r = c({ valor: 25, comprobante: '030109987' }, [aviso()])
  assert.equal(r.estado, 'si_entro'); assert.equal(r.accion, 'confirmar'); assert.equal(r.movimiento_id, 1)
})
test('Guayaquil nunca se confirma solo', () => {
  assert.equal(c({ valor: 25, comprobante: '30109987' }, [aviso({ banco: 'Banco Guayaquil' })]).accion, 'preguntar')
})
test('mismo comprobante, otro valor → no se confirma', () => {
  const r = c({ valor: 40, comprobante: '30109987' }, [aviso()])
  assert.equal(r.estado, 'otro_valor'); assert.equal(r.accion, 'preguntar'); assert.match(r.detalle, /\$25\.00, no por \$40\.00/)
})
test('ya usado, entero o en parte → no se confirma y dice en qué pedido', () => {
  const r = c({ valor: 25, comprobante: '30109987' }, [aviso({ pagos: [pago('MAN-JAC-1', 25)] })])
  assert.equal(r.estado, 'ya_usado'); assert.equal(r.accion, 'preguntar'); assert.deepEqual(r.pedidos, ['MAN-JAC-1'])
  assert.match(c({ valor: 25, comprobante: '30109987' }, [aviso({ pagos: [pago('MAN-AND-1', 10)] })]).detalle, /Quedan \$15\.00/)
})
test('DeUna: sin aviso, pero el comprobante ya está en un pedido → ya usado', () => {
  const r = c({ valor: 25, comprobante: '148000771' }, [], { registrados: [{ pedido: 'MAN-AND-9', tienda: 'MANDARINA', monto: 25, cliente: 'Ana', celular: '0995550101' }] })
  assert.equal(r.estado, 'ya_usado'); assert.deepEqual(r.pedidos, ['MAN-AND-9'])
})
test('nombre y valor → parecido, nunca confirmar; un solo nombre no alcanza', () => {
  const r = c({ valor: 25, comprobante: '4100001122', nombre: 'Ana Ruíz Mora' }, [aviso()])
  assert.equal(r.estado, 'parecido'); assert.equal(r.accion, 'preguntar')
  assert.equal(c({ valor: 25, nombre: 'Lucia' }, [aviso()]).estado, 'no_aparece')
  assert.equal(c({ valor: 25, nombre: 'Lucia Mora' }, [aviso({ fecha: '2026-11-01T00:00:00Z' })]).estado, 'no_aparece')
})
test('nada → no aparece y esperar', () => {
  assert.equal(c({ valor: 25, comprobante: '99999999' }, [aviso()]).accion, 'esperar')
})
test('link de pago: pagado y libre, usado, y sin pagar', () => {
  const l = { valor: 60, celular: '593995550105', proveedor: 'PAYPHONE', transaction_id: '95000412', creado_en: '2026-12-25T10:00:00Z', registrados: [] }
  assert.equal(c({ valor: 60 }, [], { link: { ...l, estado: 'PAGADO' } }).estado, 'si_entro')
  assert.equal(c({ valor: 60 }, [], { link: { ...l, estado: 'PAGADO', registrados: [{ pedido: 'MAN-AND-2', tienda: 'MANDARINA' }] } }).estado, 'ya_usado')
  assert.equal(c({ valor: 60 }, [aviso({ banco: 'PayPhone', valor: 60, comprobante: '0095000412', pagos: [pago('MAN-AND-3', 60)] })], { link: { ...l, estado: 'PAGADO' } }).estado, 'ya_usado')
  assert.equal(c({ valor: 60 }, [], { link: { ...l, estado: 'PENDIENTE' } }).estado, 'no_aparece')
  assert.equal(elegirLink([{ ...l, estado: 'PENDIENTE' }, { ...l, estado: 'PAGADO', registrados: [1] }, { ...l, id: 'x', estado: 'PAGADO' }]).id, 'x')
  assert.equal(elegirLink([]), null)
})
test('link pagado sin transacción o de dLocal: no se confirma solo', () => {
  const l = { valor: 60, celular: '593995550105', estado: 'PAGADO', registrados: [] }
  assert.equal(c({ valor: 60 }, [], { link: { ...l, proveedor: 'PAYPHONE', transaction_id: '95000412' } }).accion, 'confirmar')
  assert.equal(c({ valor: 60 }, [], { link: { ...l, proveedor: 'PAYPHONE', transaction_id: null } }).accion, 'preguntar')
  assert.equal(c({ valor: 60 }, [], { link: { ...l, proveedor: 'DLOCAL', transaction_id: '95000412' } }).accion, 'preguntar')
})
test('un pago de la otra tienda se niega sin mostrar de quién es', () => {
  const ind = aviso({ pagos: [pago('IND-XAV-1', 25, { tienda: 'INDSTORE', cliente: 'Secreto Uno' })] })
  for (const r of [c({ valor: 25, comprobante: '30109987' }, [ind]),
    c({ valor: 25, comprobante: '148000771' }, [], { registrados: [{ pedido: 'IND-XAV-2', tienda: 'INDSTORE', cliente: 'Secreto Dos', celular: '0995550102', monto: 25 }] })]) {
    assert.equal(r.estado, 'ya_usado'); assert.equal(r.accion, 'preguntar')
    assert.doesNotMatch(JSON.stringify(r), /IND-|Secreto|RUIZ|09955/)
  }
  const mixto = c({ valor: 25, comprobante: '30109987' }, [aviso({ pagos: [pago('MAN-AND-1', 10), pago('IND-XAV-1', 15, { tienda: 'INDSTORE', cliente: 'Secreto Tres' })] })])
  assert.equal(mixto.estado, 'ya_usado'); assert.deepEqual(mixto.pedidos, ['MAN-AND-1']); assert.doesNotMatch(JSON.stringify(mixto), /IND-|Secreto|Quedan/)
  const link = c({ valor: 60 }, [], { link: { valor: 60, celular: '1', proveedor: 'PAYPHONE', transaction_id: '95000412', estado: 'PAGADO', registrados: [{ pedido: 'IND-XAV-9', tienda: 'INDSTORE' }] } })
  assert.equal(link.estado, 'ya_usado'); assert.doesNotMatch(JSON.stringify(link), /IND-/)
  assert.equal(c({ valor: 25, nombre: 'Ana Ruiz' }, [ind]).estado, 'no_aparece')
})
test('estado del aviso: repartido cuadra, de más no', () => {
  assert.equal(estadoAviso(aviso()), 'sin')
  assert.equal(estadoAviso(aviso({ valor: 35, pagos: [pago('A', 17.5), pago('B', 17.5)] })), 'con')
  assert.equal(estadoAviso(aviso({ pagos: [pago('A', 25), pago('B', 25)] })), 'doble')
  assert.equal(estadoAviso(aviso({ pagos: [pago('A', 25)], repetidos: ['MAN-JAC-2'] })), 'doble')
})
test('solo Mandarina, y la pista de la tienda', () => {
  assert.equal(esMandarina(aviso({ pagos: [pago('IND-1', 25, { tienda: 'INDSTORE' })] })), false)
  assert.equal(esMandarina(aviso({ link_tienda: 'INDSTORE' })), false)
  assert.equal(esMandarina(aviso()), true)
  assert.equal(probableTienda(aviso()), true)
  assert.equal(probableTienda(aviso({ consultado: true })), false)
  assert.equal(probableTienda(aviso({ banco: 'PayPhone' })), false)
})
test('lo que llega por la API se valida', () => {
  assert.ok(validarConsulta(null).error); assert.ok(validarConsulta({ valor: 25 }).error)
  assert.ok(validarConsulta({ valor: 25, nombre: 'Ana' }).error); assert.ok(validarConsulta({ comprobante: '30109987' }).error)
  assert.equal(validarConsulta({ valor: '25', celular: '+593 99 555 0101' }).q.celular, '995550101')
  assert.equal(validarConsulta({ valor: 25, comprobante: '30109987', regla_actual: 'x' }).q.regla_actual, null)
})
test('SOLO Rodrigo: ni otro ADMIN ni él si deja de ser ADMIN', () => {
  assert.equal(puedeVerBanco({ USUARIO_ID: 'uuid-001', ROL: 'ADMIN' }), true)
  assert.equal(puedeVerBanco({ USUARIO_ID: 'uuid-011', ROL: 'ADMIN' }), false)
  assert.equal(puedeVerBanco({ USUARIO_ID: 'uuid-001', ROL: 'VENDEDOR' }), false)
  assert.equal(puedeVerBanco(null), false)
  const ve = (id) => getNavItems({ id, rol: 'ADMIN', accesos: [] }).some((n) => n.href === '/dashboard/banco-pedidos')
  assert.equal(ve('uuid-001'), true); assert.equal(ve('uuid-011'), false); assert.equal(ve(undefined), false)
})
test('las rutas: las dos exigen a Rodrigo, y no se registra nada en el CRM', () => {
  for (const f of ['app/api/banco-pedidos/route.js', 'app/api/banco-consulta/route.js']) assert.match(src(f), /puedeVerBanco\(auth\.usuario\)/)
  assert.doesNotMatch(src('app/api/banco-consulta/route.js'), /process\.env/)
  const db = src('lib/db/bancoPedidos.js')
  assert.doesNotMatch(db, /\.(insert|update|upsert|delete)\(/)
})
