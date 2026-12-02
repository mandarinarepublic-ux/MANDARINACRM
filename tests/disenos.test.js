// Pruebas de la lógica pura de la biblioteca de diseños.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  extDe, EXT_PROHIBIDAS, areasDe, claveR2, nombreDescarga, nombreUsb, estadoBloque,
  bloquesDePedido, prendasQueCubre, bloquesVisibles, puedeFijarDiseno,
  archivoDeDescarga, veredictoSubida, normalizarUsuario, puedeSubirAlgo, debeDeshacerAprobacion,
} from '../lib/disenos.js'

test('extDe: minúsculas sin punto, vacío si no tiene', () => {
  assert.equal(extDe('Logo.DST'), 'dst')
  assert.equal(extDe('a.b.PES'), 'pes')
  assert.equal(extDe('sin_extension'), '')
  assert.equal(extDe(''), '')
  assert.equal(extDe('termina.'), '')
})

test('EXT_PROHIBIDAS', () => {
  assert.deepEqual(EXT_PROHIBIDAS, ['exe', 'msi', 'bat', 'cmd', 'dll'])
})

test('areasDe: solo las áreas base', () => {
  assert.deepEqual(areasDe('ESTAMPADO + BORDADO'), ['ESTAMPADO', 'BORDADO'])
  assert.deepEqual(areasDe('sublimacion, bordado'), ['SUBLIMACION', 'BORDADO'])
  assert.deepEqual(areasDe('CORTE + BORDADO'), ['BORDADO'])
  assert.deepEqual(areasDe(''), [])
  assert.deepEqual(areasDe(null), [])
})

test('claveR2', () => {
  assert.equal(claveR2('abc123', 'dst'), 'disenos/abc123.dst')
})

test('nombreDescarga: quita caracteres prohibidos y pone producto en mayúsculas', () => {
  assert.equal(
    nombreDescarga({ itemId: 'MAN-AND-7028-02', producto: 'Hoodie: Doom/Ugly', version: 2, ext: 'pes' }),
    'MAN-AND-7028-02 HOODIE DOOMUGLY v2.pes',
  )
  assert.equal(
    nombreDescarga({ itemId: 'X-1', producto: 'Chaqueta   colegio', version: 1, ext: 'dst' }),
    'X-1 CHAQUETA COLEGIO v1.dst',
  )
})

test('nombreDescarga: máximo 120 caracteres y conserva la extensión', () => {
  const n = nombreDescarga({ itemId: 'MAN-AND-7028-02', producto: 'A'.repeat(300), version: 3, ext: 'pes' })
  assert.ok(n.length <= 120)
  assert.ok(n.endsWith(' v3.pes'))
})

test('nombreUsb: 8.3 con los últimos 7 dígitos', () => {
  assert.equal(nombreUsb({ pedidoId: 'MAN-AND-7028', itemId: 'MAN-AND-7028-02', ext: 'dst' }), 'P702802.DST')
  const n = nombreUsb({ pedidoId: 'IND-JAC-12345', itemId: 'IND-JAC-12345-11', ext: 'dst' })
  assert.match(n, /^[A-Z0-9]{1,8}\.[A-Z0-9]+$/)
  assert.equal(n, 'P1234511.DST')
  // pedido largo: solo los últimos 7 dígitos
  assert.equal(nombreUsb({ pedidoId: 'MAN-AND-123456789', itemId: 'MAN-AND-123456789-03', ext: 'pes' }), 'P5678903.PES')
})

test('estadoBloque', () => {
  assert.equal(estadoBloque({ archivoId: null }), 'sin')
  assert.equal(estadoBloque({ archivoId: 5, llevaCambios: true }), 'cambios')
  assert.equal(estadoBloque({ archivoId: 5, origenEleccion: 'sugerencia' }), 'cambios')
  assert.equal(estadoBloque({ archivoId: 5 }), 'listo')
})

const mkItems = (n, id0, producto, area, pedido = 'MAN-AND-1') =>
  Array.from({ length: n }, (_, i) => ({
    ITEM_ID: `${pedido}-${String(id0 + i).padStart(2, '0')}`, PEDIDO_ID: pedido, PRODUCTO_NOMBRE: producto, AREA: area,
  }))

test('prendasQueCubre: las 38 chaquetas, sin el hoodie', () => {
  const items = [...mkItems(38, 1, 'Chaqueta Colegio', 'BORDADO'), ...mkItems(1, 39, 'HOODIE', 'BORDADO')]
  const r = prendasQueCubre(items, 'MAN-AND-1-01', 'BORDADO')
  assert.equal(r.length, 38)
  assert.ok(!r.includes('MAN-AND-1-39'))
})

test('prendasQueCubre: una chaqueta que ya tiene vínculo en el área no entra', () => {
  const items = [...mkItems(38, 1, 'Chaqueta Colegio', 'BORDADO'), ...mkItems(1, 39, 'HOODIE', 'BORDADO')]
  const vinculos = [{ item_id: 'MAN-AND-1-02', area: 'BORDADO' }]
  const r = prendasQueCubre(items, 'MAN-AND-1-01', 'BORDADO', vinculos)
  assert.equal(r.length, 37)
  assert.ok(!r.includes('MAN-AND-1-02'))
  // un vínculo en OTRA área no excluye
  const otra = prendasQueCubre(items, 'MAN-AND-1-01', 'BORDADO', [{ item_id: 'MAN-AND-1-02', area: 'ESTAMPADO' }])
  assert.equal(otra.length, 38)
})

test('prendasQueCubre: ignora tildes, mayúsculas y espacios; respeta área y pedido', () => {
  const items = [
    { ITEM_ID: 'P-1', PEDIDO_ID: 'P', PRODUCTO_NOMBRE: 'Camiseta Mamá', AREA: 'ESTAMPADO' },
    { ITEM_ID: 'P-2', PEDIDO_ID: 'P', PRODUCTO_NOMBRE: ' camiseta  MAMA ', AREA: 'ESTAMPADO + BORDADO' },
    { ITEM_ID: 'P-3', PEDIDO_ID: 'P', PRODUCTO_NOMBRE: 'camiseta mama', AREA: 'SUBLIMACION' },
    { ITEM_ID: 'Q-1', PEDIDO_ID: 'Q', PRODUCTO_NOMBRE: 'camiseta mama', AREA: 'ESTAMPADO' },
  ]
  assert.deepEqual(prendasQueCubre(items, 'P-1', 'ESTAMPADO'), ['P-1', 'P-2'])
})

const itemDoble = [{ ITEM_ID: 'MAN-AND-1-01', PEDIDO_ID: 'MAN-AND-1', PRODUCTO_NOMBRE: 'Hoodie', AREA: 'ESTAMPADO + BORDADO' }]
const vinc = [{
  item_id: 'MAN-AND-1-01', area: 'BORDADO', archivo_id: 5, lleva_cambios: false, origen_eleccion: 'vendedor',
  archivo: { nombre_original: 'a.dst', bytes: 10, ext: 'dst', version: 1 }, diseno: { id: 1, nombre: 'Logo' },
}]

test('bloquesDePedido: sin vínculos da un bloque "sin" por área', () => {
  const b = bloquesDePedido(itemDoble, [])
  assert.equal(b.length, 2)
  assert.ok(b.every((x) => x.estado === 'sin' && x.archivoId === null))
  assert.deepEqual(b.map((x) => x.area).sort(), ['BORDADO', 'ESTAMPADO'])
})

test('bloquesDePedido: vínculo solo en BORDADO', () => {
  const b = bloquesDePedido(itemDoble, vinc)
  assert.equal(b.length, 2)
  const bor = b.find((x) => x.area === 'BORDADO')
  const est = b.find((x) => x.area === 'ESTAMPADO')
  assert.equal(bor.estado, 'listo')
  assert.equal(bor.archivoId, 5)
  assert.equal(bor.diseno.nombre, 'Logo')
  assert.equal(est.estado, 'sin')
})

test('bloquesDePedido: agrupa prendas con el mismo archivo y las sin vínculo por producto', () => {
  const items = mkItems(3, 1, 'Chaqueta', 'BORDADO')
  const v = [1, 2].map((n) => ({ ...vinc[0], item_id: `MAN-AND-1-0${n}` }))
  const b = bloquesDePedido(items, v)
  assert.equal(b.length, 2)
  assert.deepEqual(b.find((x) => x.archivoId === 5).itemIds, ['MAN-AND-1-01', 'MAN-AND-1-02'])
  assert.deepEqual(b.find((x) => x.archivoId === null).itemIds, ['MAN-AND-1-03'])
})

test('bloquesVisibles', () => {
  const b = bloquesDePedido(itemDoble, vinc)
  const v = bloquesVisibles(b, { rol: 'DISEÑO', areas: ['BORDADO'] })
  assert.equal(v.length, 1)
  assert.equal(v[0].area, 'BORDADO')
  assert.equal(bloquesVisibles(b, { rol: 'DISEÑO', areas: [] }).length, 0)
  assert.equal(bloquesVisibles(b, { rol: 'DISEÑO', areas: ['TODAS'] }).length, 2)
  assert.equal(bloquesVisibles(b, { rol: 'ADMIN' }).length, 2)
  assert.equal(bloquesVisibles(b, { rol: 'CORTE' }).length, 2)
  assert.equal(bloquesVisibles(b, { rol: 'VENDEDOR' }).length, 0)
})

test('bloquesVisibles: acepta la forma del servidor (AREAS en CSV)', () => {
  const b = bloquesDePedido(itemDoble, vinc)
  const v = bloquesVisibles(b, { ROL: 'DISEÑO', AREAS: 'SUBLIMACION,BORDADO' })
  assert.equal(v.length, 1)
})

test('normalizarUsuario: forma servidor y forma cliente', () => {
  assert.deepEqual(
    normalizarUsuario({ ID: 'u1', ROL: 'diseño', AREAS: 'SUBLIMACION, ESTAMPADO', ACCESOS: ['VENTAS'] }),
    { id: 'u1', rol: 'DISEÑO', areas: ['SUBLIMACION', 'ESTAMPADO'], accesos: ['VENTAS'] },
  )
  assert.deepEqual(
    normalizarUsuario({ id: 'u2', rol: 'DISEÑO', areas: ['BORDADO'], accesos: [] }),
    { id: 'u2', rol: 'DISEÑO', areas: ['BORDADO'], accesos: [] },
  )
  assert.deepEqual(normalizarUsuario(null), { id: null, rol: '', areas: [], accesos: [] })
})

test('puedeFijarDiseno', () => {
  assert.equal(puedeFijarDiseno({ rol: 'CORTE' }, 'BORDADO'), false)
  assert.equal(puedeFijarDiseno({ rol: 'DESPACHO' }, 'BORDADO', { esDuenoPedido: true }), false)
  assert.equal(puedeFijarDiseno({ rol: 'VENDEDOR' }, 'BORDADO', { esDuenoPedido: false }), false)
  assert.equal(puedeFijarDiseno({ rol: 'VENDEDOR' }, 'BORDADO', { esDuenoPedido: true }), true)
  assert.equal(puedeFijarDiseno({ rol: 'VENDEDOR_YAW' }, 'BORDADO', { esDuenoPedido: true }), true)
  assert.equal(puedeFijarDiseno({ rol: 'OTRO', accesos: ['VENTAS'] }, 'BORDADO', { esDuenoPedido: true }), true)
  assert.equal(puedeFijarDiseno({ rol: 'OTRO', accesos: ['VENTAS'] }, 'BORDADO'), false)
  assert.equal(puedeFijarDiseno({ rol: 'ADMIN' }, 'BORDADO'), true)
  assert.equal(puedeFijarDiseno({ rol: 'DISEÑO', areas: ['BORDADO'] }, 'BORDADO'), true)
  assert.equal(puedeFijarDiseno({ rol: 'DISEÑO', areas: ['ESTAMPADO'] }, 'BORDADO'), false)
  assert.equal(puedeFijarDiseno({ rol: 'DISEÑO', areas: ['TODAS'] }, 'BORDADO'), true)
  assert.equal(puedeFijarDiseno({ ROL: 'DISEÑO', AREAS: 'BORDADO' }, 'BORDADO'), true)
})

test('archivoDeDescarga: siempre el fijado', () => {
  assert.equal(archivoDeDescarga({ archivo_id: 7, diseno: { archivo_aprobado_id: 9 } }), 7)
})

test('veredictoSubida: caso feliz y no_llego', () => {
  assert.equal(veredictoSubida({ md5: 'm', bytes: 10, cabecera: { existe: true, bytes: 10, etag: 'm' } }), 'ok')
  assert.equal(veredictoSubida({ md5: 'm', bytes: 10, cabecera: { existe: false } }), 'no_llego')
  assert.equal(veredictoSubida({ md5: 'm', bytes: 10, cabecera: { existe: true, bytes: 9, etag: 'm' } }), 'no_llego')
})

// ── Formatos REALES de item_id: llevan prefijo del vendedor ─────────────────
import { pedidoUnicoDeItems as _unico, nombreUsb as _usb } from '../lib/disenos.js'

test('nombreUsb con item_id real (prefijo de vendedor)', () => {
  assert.strictEqual(_usb({ pedidoId: 'MAN-JAC-6523', itemId: 'JAC-MAN-JAC-6523-01', ext: 'dst' }), 'P652301.DST')
  assert.strictEqual(_usb({ pedidoId: 'MAN-MWA-5219', itemId: 'MWA-MAN-MWA-5219-01', ext: 'dst' }), 'P521901.DST')
})

test('pedidoUnicoDeItems: todas de un pedido según el mapa de la base', () => {
  const mapa = new Map([
    ['JAC-MAN-JAC-6523-01', 'MAN-JAC-6523'], ['JAC-MAN-JAC-6523-02', 'MAN-JAC-6523'],
    ['MWA-MAN-MWA-5219-01', 'MAN-MWA-5219'],
  ])
  assert.deepStrictEqual(_unico(['JAC-MAN-JAC-6523-01', 'JAC-MAN-JAC-6523-02'], mapa), { ok: true, pedidoId: 'MAN-JAC-6523' })
  assert.deepStrictEqual(_unico(['JAC-MAN-JAC-6523-01', 'MWA-MAN-MWA-5219-01'], mapa), { ok: false, motivo: 'varios' })
  assert.deepStrictEqual(_unico(['JAC-MAN-JAC-6523-01', 'XX-99'], mapa), { ok: false, motivo: 'inexistente' })
  assert.deepStrictEqual(_unico([], mapa), { ok: false, motivo: 'inexistente' })
})

// ── Ola final: subir en un bloque 🟡 cubre todo el bloque ──────────────────
test('prendasQueCubre: bloque 🟡 de 5 prendas con el archivo 10 → subir en una cubre las 5', () => {
  const items = mkItems(5, 1, 'Chaqueta', 'BORDADO')
  const vinculos = items.map((it) => ({ item_id: it.ITEM_ID, area: 'BORDADO', archivo_id: 10, lleva_cambios: true }))
  assert.deepEqual(prendasQueCubre(items, 'MAN-AND-1-03', 'BORDADO', vinculos), items.map((i) => i.ITEM_ID))
})

test('prendasQueCubre: con soloEsta cubre solo la prenda soltada', () => {
  const items = mkItems(5, 1, 'Chaqueta', 'BORDADO')
  const vinculos = items.map((it) => ({ item_id: it.ITEM_ID, area: 'BORDADO', archivo_id: 10, lleva_cambios: true }))
  assert.deepEqual(prendasQueCubre(items, 'MAN-AND-1-03', 'BORDADO', vinculos, { soloEsta: true }), ['MAN-AND-1-03'])
})

test('prendasQueCubre: el bloque son las del MISMO archivo, no las de otro archivo ni sin vínculo', () => {
  const items = mkItems(4, 1, 'Chaqueta', 'BORDADO')
  const vinculos = [
    { item_id: 'MAN-AND-1-01', area: 'BORDADO', archivo_id: 10 },
    { item_id: 'MAN-AND-1-02', area: 'BORDADO', archivo_id: 10 },
    { item_id: 'MAN-AND-1-03', area: 'BORDADO', archivo_id: 99 },
    // la 04 no tiene vínculo
  ]
  assert.deepEqual(prendasQueCubre(items, 'MAN-AND-1-01', 'BORDADO', vinculos), ['MAN-AND-1-01', 'MAN-AND-1-02'])
})

test('prendasQueCubre: prenda sin vínculo sigue la regla R5 (mismo producto sin vínculo)', () => {
  const items = mkItems(4, 1, 'Chaqueta', 'BORDADO')
  const vinculos = [{ item_id: 'MAN-AND-1-02', area: 'BORDADO', archivo_id: 10 }]
  assert.deepEqual(
    prendasQueCubre(items, 'MAN-AND-1-01', 'BORDADO', vinculos),
    ['MAN-AND-1-01', 'MAN-AND-1-03', 'MAN-AND-1-04'],
  )
})

test('puedeSubirAlgo: CORTE y DESPACHO nunca; ADMIN, DISEÑO y vendedores sí', () => {
  assert.equal(puedeSubirAlgo({ rol: 'CORTE' }), false)
  assert.equal(puedeSubirAlgo({ ROL: 'DESPACHO' }), false)
  assert.equal(puedeSubirAlgo({ rol: 'ADMIN' }), true)
  assert.equal(puedeSubirAlgo({ rol: 'DISEÑO', areas: ['BORDADO'] }), true)
  assert.equal(puedeSubirAlgo({ rol: 'VENDEDOR' }), true)
  assert.equal(puedeSubirAlgo({ rol: 'VENDEDOR_YAW' }), true)
  assert.equal(puedeSubirAlgo({ rol: 'OTRO', accesos: ['VENTAS'] }), true)
  assert.equal(puedeSubirAlgo({ rol: 'OTRO' }), false)
  assert.equal(puedeSubirAlgo(null), false)
})

test('debeDeshacerAprobacion: solo al volver a un estado ANTERIOR a LISTO', () => {
  assert.equal(debeDeshacerAprobacion('LISTO', 'EN_PROCESO'), true)
  assert.equal(debeDeshacerAprobacion('LISTO', 'SOLICITADO'), true)
  assert.equal(debeDeshacerAprobacion('LISTO', 'ENVIADO_APROBACION'), true)
  assert.equal(debeDeshacerAprobacion('LISTO', 'ENTREGADO_TIENDA'), false)
  assert.equal(debeDeshacerAprobacion('LISTO', 'ELIMINADO'), false)
  assert.equal(debeDeshacerAprobacion('LISTO', 'LISTO'), false)
  assert.equal(debeDeshacerAprobacion('EN_PROCESO', 'SOLICITADO'), false)
  assert.equal(debeDeshacerAprobacion('LISTO', 'ESTADO_RARO'), false)
})
