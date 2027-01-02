// Quién puede qué en «Compras de la tienda», y qué sale en esa lista.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ACCIONES, puedeVerCompras, puedeAccion } from '../lib/ventaTienda/permisos.js'
import { grupoDe, armarLista, estadoHoja, leerJpg } from '../lib/ventaTienda/lista.js'
import { getNavItems } from '../lib/menu.js'

const ADMIN = { ROL: 'ADMIN', responsable: false }
const JACKELINE = { ROL: 'VENDEDOR', responsable: true }
const OTRO = { ROL: 'VENDEDOR', responsable: false }
const TABLET = { ROL: 'AUTOSERVICIO', responsable: true }   // ni aunque alguien la ponga de responsable
const AHORA = Date.parse('2027-01-08T20:00:00Z')
const V = {
  id: 'a'.repeat(20), estado: 'ESPERA_PAGO', forma: 'EFECTIVO', turno: 3, pedido_id: null, creada_en: '2027-01-08T19:50:00Z',
  cliente: { nombre: 'ana maría pérez', cedula: '1700000000', celular: '0990000000', email: 'a@b.c' },
  entrega: { tipo: 'RETIRO', ciudad: '', direccion: '' }, total_c: 3500, esperado_c: 3500, avisos: {},
  compra: { lineas: [{ origen: 'SUCURSAL', nombre: 'Hoodie', talla: 'L', color: 'Negro', cantidad: 1, foto: '' }] },
}
const de = (x) => ({ ...V, ...x })
const PAGADA = de({ estado: 'PAGADA', confirmada_en: '2027-01-08T19:55:00Z', pedido_id: 'MAN-AUT-1' })

test('la responsable cobra solo el efectivo; ADMIN, todo', () => {
  assert.equal(puedeAccion(JACKELINE, 'cobrar', V), true)
  for (const forma of ['TRANSFERENCIA', 'DEUNA', 'TARJETA']) {
    assert.equal(puedeAccion(JACKELINE, 'cobrar', de({ forma })), false, forma)
    assert.equal(puedeAccion(ADMIN, 'cobrar', de({ forma })), true, forma)
  }
  assert.equal(puedeAccion(ADMIN, 'cobrar', PAGADA), false, 'pagada no se cobra otra vez')
})

test('Autoservicio y los otros vendedores, nada', () => {
  for (const u of [TABLET, OTRO, null, {}]) {
    assert.equal(puedeVerCompras(u), false)
    for (const a of ACCIONES) for (const v of [V, PAGADA]) assert.equal(puedeAccion(u, a, v), false, a)
  }
  assert.equal(puedeVerCompras(JACKELINE), true)
  assert.equal(puedeAccion(ADMIN, 'borrar', V), false, 'una acción que no existe')
  assert.equal(puedeAccion(ADMIN, 'constructor', V), false)
})

test('entregar, cambiar el sticker y la hoja: solo con el pago confirmado', () => {
  for (const a of ['entregado', 'numero', 'hoja']) {
    assert.equal(puedeAccion(JACKELINE, a, V), false, a)
    assert.equal(puedeAccion(JACKELINE, a, PAGADA), true, a)
  }
  assert.equal(puedeAccion(JACKELINE, 'entregado', { ...PAGADA, entregada_en: '2027-01-08T19:58:00Z' }), false, 'una sola vez')
})

test('avisar y pasar a efectivo según la forma', () => {
  assert.equal(puedeAccion(JACKELINE, 'avisar', V), false)
  assert.equal(puedeAccion(JACKELINE, 'avisar', de({ forma: 'DEUNA' })), true)
  assert.equal(puedeAccion(JACKELINE, 'avisar', de({ forma: 'TARJETA' })), false)
  assert.equal(puedeAccion(JACKELINE, 'a-efectivo', V), false)
  assert.equal(puedeAccion(JACKELINE, 'a-efectivo', de({ forma: 'TARJETA' })), true)
  assert.equal(puedeAccion(JACKELINE, 'no-compro', V), true)
  assert.equal(puedeAccion(JACKELINE, 'no-compro', PAGADA), false)
  // Se cortó a la mitad: se puede repetir para soltar la prenda.
  assert.equal(puedeAccion(JACKELINE, 'no-compro', de({ estado: 'CARRITO' })), true)
  assert.equal(puedeAccion(JACKELINE, 'no-compro', de({ estado: 'RETOMADA' })), false)
})

test('en qué parte de la lista va cada compra', () => {
  const g = (v) => grupoDe(v, AHORA)
  assert.equal(g(V), 'esperan')
  assert.equal(g(de({ creada_en: '2027-01-06T19:50:00Z' })), 'esperan', 'sin cerrar no se pierde de vista')
  assert.equal(g(PAGADA), 'entregar')
  assert.equal(g({ ...PAGADA, compra: { lineas: [{ origen: 'CATALOGO', cantidad: 1 }] } }), 'listas', 'nada que entregar hoy')
  assert.equal(g({ ...PAGADA, entregada_en: '2027-01-08T19:58:00Z' }), 'listas')
  assert.equal(g({ ...PAGADA, creada_en: '2027-01-07T19:00:00Z', entregada_en: '2027-01-07T19:58:00Z' }), null, 'la de ayer ya no')
  assert.equal(g({ ...PAGADA, creada_en: '2027-01-07T19:00:00Z' }), 'entregar', 'pagada ayer y sin entregar')
  // A las 19:30 de Ecuador ya es mañana en UTC.
  assert.equal(grupoDe(de({ estado: 'CARRITO' }), Date.parse('2027-01-09T00:30:00Z')), 'listas')
})

test('la fila lleva lo justo: primer nombre, sin cédula, correo ni dirección', () => {
  const [f] = armarLista([de({ entrega: { tipo: 'QUITO', ciudad: 'Quito', direccion: 'Calle Falsa 123' } })], { [V.id]: { 1: [147] } }, JACKELINE, AHORA)
  assert.equal(f.nombre, 'Ana')
  assert.equal(f.celular, '0990000000')
  assert.deepEqual(f.lineas[0].stickers, [147])
  assert.deepEqual(f.acciones, ['cobrar', 'no-compro', 'celular'])
  assert.doesNotMatch(JSON.stringify(f), /1700000000|a@b\.c|Falsa|pérez/i)
})

test('«No compró» solo se repite si quedó una prenda apartada', () => {
  const c = de({ estado: 'CARRITO' })
  assert.deepEqual(armarLista([c], {}, JACKELINE, AHORA)[0].acciones, [])
  assert.deepEqual(armarLista([c], { [V.id]: { 1: [147] } }, JACKELINE, AHORA)[0].acciones, ['no-compro'])
})

test('orden: la que más espera, primero; las terminadas, al revés', () => {
  const ids = armarLista([
    de({ id: 'c', creada_en: '2027-01-08T19:58:00Z' }), { ...PAGADA, id: 'p' }, de({ id: 'b', creada_en: '2027-01-08T19:40:00Z' }),
    de({ id: 'x', estado: 'CERRADA', creada_en: '2027-01-08T15:00:00Z' }), de({ id: 'y', estado: 'CERRADA', creada_en: '2027-01-08T16:00:00Z' }),
  ], {}, ADMIN, AHORA).map((f) => f.id)
  assert.deepEqual(ids, ['p', 'b', 'c', 'y', 'x'])
})

test('la hoja: pendiente, enviada o sin salida', () => {
  const k = 'hoja:0990000000'
  const h = (avisos, mas) => estadoHoja({ ...PAGADA, avisos, ...mas }, AHORA)
  assert.equal(estadoHoja(V, AHORA), null)
  assert.equal(h({}), 'pendiente')
  assert.equal(h({ [k]: { estado: 'ok' } }), 'enviada')
  assert.equal(h({ [k]: { estado: 'fallo', intentos: 1 } }), 'pendiente')
  assert.equal(h({ [k]: { estado: 'fallo', intentos: 3 } }), 'fallo')
  assert.equal(h({ [k]: { estado: 'enviando', intentos: 1, en: '2027-01-08T19:59:30Z' } }), 'enviando')
  assert.equal(h({}, { confirmada_en: '2027-01-06T19:55:00Z' }), 'fallo', 'dos días después ya no sale sola')
})

test('la hoja que sube la pantalla tiene que ser un JPG', () => {
  const jpg = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64')}`
  assert.equal(leerJpg(jpg), jpg)
  for (const malo of [null, '', 'https://otro.sitio/x.jpg', 'data:image/jpeg;base64,aG9sYQ==', jpg.replace('jpeg', 'svg+xml'), `${jpg}"><b>`]) assert.equal(leerJpg(malo), null)
  assert.equal(leerJpg(jpg + 'A'.repeat(4.5e6)), null, 'demasiado pesada')
})

test('sale en el menú de la responsable y de ADMIN, no en el de los demás', () => {
  const ve = (u) => getNavItems(u).some((n) => n.href === '/dashboard/compras-tienda')
  assert.equal(ve({ rol: 'ADMIN', accesos: [] }), true)
  assert.equal(ve({ rol: 'VENDEDOR', accesos: ['CAJA'] }), true)
  assert.equal(ve({ rol: 'VENDEDOR', accesos: [] }), false)
  assert.equal(ve({ rol: 'DESPACHO', accesos: [] }), false)
})
