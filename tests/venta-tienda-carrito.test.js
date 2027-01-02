// El carrito abandonado de la tienda: cuándo se guarda, cuándo se escribe y cómo se retoma.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { horaDeAviso, tocaAvisar, tocaCerrar, idRetomada, huellaDe, recortar, cambiosDe, estadoPublico, notaCarrito } from '../lib/ventaTienda/carrito.js'
import { reducir, estadoInicial } from '../lib/ventaTienda/reductor.js'
import { calcularCompra } from '../lib/ventaTienda/precios.js'
import { patronComprobante } from '../lib/ventaTienda/loop.js'

const ec = (s) => new Date(s.replace(' ', 'T') + ':00-05:00')
const ID = 'a'.repeat(20)
const linea = (x = {}) => ({ origen: 'SUCURSAL', clave: 'S1', nombre: 'Hoodie Naruto', talla: 'L', color: 'Negro', cantidad: 2, precioC: 3500, ...x })
const COMPRA = calcularCompra({ lineas: [linea(), linea({ origen: 'CATALOGO', clave: 'MANDARINA:11111', nombre: 'Camiseta', cantidad: 1, precioC: 2000 })], entrega: 'RETIRO' })
const V = { id: ID, estado: 'CARRITO', creada_en: '2027-01-11T19:30:00Z', carrito_desde: '2027-01-11T20:00:00Z', carrito_vence_en: '2027-01-18T20:00:00Z', carrito_avisado_en: null,
  compra: COMPRA, total_c: COMPRA.totalC, cliente: { nombre: 'Ana Pérez', cedula: '1700000000', celular: '0990000000', email: 'ana@x.ec' }, entrega: { tipo: 'RESTO', ciudad: 'Loja', direccion: 'Calle Secreta 123' } }

test('1 hora después, y de noche espera a las 9:00', () => {
  assert.equal(horaDeAviso(ec('2027-01-11 15:00')).getTime(), ec('2027-01-11 16:00').getTime())
  assert.equal(horaDeAviso(ec('2027-01-11 19:30')).getTime(), ec('2027-01-12 09:00').getTime())
  assert.equal(horaDeAviso(ec('2027-01-11 19:00')).getTime(), ec('2027-01-12 09:00').getTime(), 'a las 20:00 ya no')
  assert.equal(horaDeAviso(ec('2027-01-11 03:00')).getTime(), ec('2027-01-11 09:00').getTime())
})

test('un solo mensaje, y ninguno si no toca', () => {
  const si = { ahora: ec('2027-01-11 16:01'), comproDespues: false, conversando: false, noEscribir: false, avisadoHace7Dias: false }
  const v = { estado: 'CARRITO', carrito_desde: ec('2027-01-11 15:00'), carrito_avisado_en: null }
  assert.equal(tocaAvisar(v, si), true)
  for (const k of ['comproDespues', 'conversando', 'noEscribir', 'avisadoHace7Dias']) assert.equal(tocaAvisar(v, { ...si, [k]: true }), false, k)
  assert.equal(tocaAvisar({ ...v, carrito_avisado_en: ec('2027-01-11 16:00') }, si), false)
  assert.equal(tocaAvisar(v, { ...si, ahora: ec('2027-01-11 15:59') }), false)
  assert.equal(tocaAvisar(v, { ...si, ahora: ec('2027-01-11 21:00') }), false, 'si el cron se atrasó, de noche no')
  assert.equal(tocaAvisar(v, { ...si, ahora: ec('2027-01-13 10:00') }), false, 'encender el ajuste no escribe a carritos viejos')
  for (const estado of ['RETOMADA', 'CERRADA', 'PAGADA', 'ESPERA_PAGO']) assert.equal(tocaAvisar({ ...v, estado }, si), false, estado)
})

test('el cierre del día: a las 20:00, nunca con el cliente recién llegado', () => {
  const v = (creada) => ({ estado: 'ESPERA_PAGO', creada_en: ec(creada).toISOString() })
  assert.equal(tocaCerrar(v('2027-01-11 15:00'), ec('2027-01-11 19:59')), false)
  assert.equal(tocaCerrar(v('2027-01-11 15:00'), ec('2027-01-11 20:00')), true)
  assert.equal(tocaCerrar(v('2027-01-11 19:50'), ec('2027-01-11 20:01')), false)
  assert.equal(tocaCerrar(v('2027-01-11 19:50'), ec('2027-01-11 20:51')), true)
  assert.equal(tocaCerrar(v('2027-01-11 19:50'), ec('2027-01-12 08:00')), true)
  assert.equal(tocaCerrar({ ...v('2027-01-11 15:00'), estado: 'PAGADA' }, ec('2027-01-11 21:00')), false)
})

test('☠️ retomarlo dos veces es la misma compra: no se puede pagar doble', () => {
  assert.match(idRetomada(ID), /^[a-z0-9]{20}$/)
  assert.equal(idRetomada(ID), idRetomada(ID))
  assert.notEqual(idRetomada(ID), idRetomada('b'.repeat(20)))
  assert.notEqual(idRetomada(idRetomada(ID)), ID)
})

test('lo que ya no hay sale de la compra, y se dice', () => {
  const lineas = [{ clave: 'S1', cantidad: 2 }, { clave: 'S2', cantidad: 1 }, { clave: 'S3', cantidad: 1 }]
  assert.deepEqual(recortar(lineas, [{ clave: 'S1', hay: 1 }, { clave: 'S2', hay: 0 }]), [{ clave: 'S1', cantidad: 1 }, { clave: 'S3', cantidad: 1 }])
  assert.deepEqual(cambiosDe(COMPRA.lineas, COMPRA), [])
  const ahora = calcularCompra({ lineas: [linea({ cantidad: 1, precioC: 3600 })], entrega: 'RETIRO' })
  assert.deepEqual(cambiosDe(COMPRA.lineas, ahora), [
    'Hoodie Naruto, talla L: ahora solo queda 1.', 'Hoodie Naruto, talla L: el precio cambió de $35.00 a $36.00.', 'Camiseta, talla L: ya no hay.',
  ])
})

test('la huella cambia si cambia lo que se va a pagar', () => {
  const con = (x) => huellaDe(calcularCompra({ lineas: [linea(x)], entrega: 'RETIRO' }))
  assert.equal(con({}), con({}))
  for (const x of [{ cantidad: 1 }, { precioC: 3600 }, { clave: 'S9' }]) assert.notEqual(con(x), con({}))
})

test('☠️ el link no muestra datos de la persona', () => {
  const ajustes = { carrito: true, transferencia: true, efectivo: true, tarjeta: false }
  const ahora = ec('2027-01-12 10:00').getTime()
  const vista = { compra: COMPRA, cambios: [], huella: 'h' }
  const r = estadoPublico(V, { ajustes, vista, ahora })
  assert.equal(r.estado, 'CARRITO')
  assert.deepEqual(r.formas, ['TRANSFERENCIA'], 'desde el celular no hay efectivo')
  const espera = { ...V, estado: 'ESPERA_PAGO', forma: 'TRANSFERENCIA', retomada_de: 'b'.repeat(20), esperado_c: 9000, pedido_id: 'MAN-AUT-9' }
  for (const x of [r, estadoPublico(espera, { ajustes, ahora }), estadoPublico({ ...espera, estado: 'PAGADA' }, { ajustes, ahora })]) {
    const t = JSON.stringify(x)
    for (const d of ['1700000000', '0990000000', 'ana@x', 'Secreta', 'Loja', 'Pérez']) assert.ok(!t.includes(d), d)
  }
  assert.equal(estadoPublico(V, { ajustes, vista, ahora: ec('2027-01-19 10:00').getTime() }).estado, 'VENCIDA')
  assert.equal(estadoPublico({ ...V, estado: 'CERRADA' }, { ajustes, ahora }).estado, 'VENCIDA')
  assert.equal(estadoPublico(V, { ajustes: { ...ajustes, carrito: false }, vista, ahora }).estado, 'APAGADA')
  assert.equal(estadoPublico({ ...espera, estado: 'PAGADA' }, { ajustes, ahora }).estado, 'PAGADA')
  assert.equal(estadoPublico(null, { ajustes, ahora }), null)
  assert.equal(estadoPublico({ ...V, estado: 'ESPERA_PAGO', carrito_desde: null }, { ajustes, ahora }), null, 'una compra normal de la tablet no se abre por aquí')
})

test('la nota para el equipo trae el link y dice que no se cree otro pedido', () => {
  const t = notaCarrito(V, 'https://crm/compra/x', true)
  for (const x of ['https://crm/compra/x', 'Hoodie Naruto', '$90.00', 'No crees']) assert.ok(t.includes(x), x)
  assert.match(notaCarrito(V, 'l', false), /NO le escribimos/)
})

test('la tablet abre el carrito directo en el pago y Volver no deja datos', () => {
  const r = { id: ID, nuevaId: idRetomada(ID), nombre: 'Ana', celular: '··· 0000', compra: COMPRA, cambios: ['x'], huella: 'h' }
  const e = reducir(estadoInicial(), { tipo: 'RETOMAR', r })
  assert.equal(e.paso, 'pago')
  assert.equal(e.cot.totalC, COMPRA.totalC)
  assert.equal(e.retoma.id, ID)
  assert.equal(reducir(e, { tipo: 'REINICIAR' }).retoma, null)
})

test('un comprobante se reconoce en las notas aunque lo escribieran con guiones', () => {
  const p = new RegExp(patronComprobante('30109987'), 'i')
  for (const x of ['Comprobante 30109987', 'n.º 301-09987 ok', '0030109987']) assert.match(x, p)
  assert.doesNotMatch('Comprobante 30109988', p)
})

test('puertas: la pública con tope, las demás con su candado', () => {
  const leer = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
  const pub = leer('app/api/publico/compra/[clave]/route.js')
  assert.match(pub, /revisarLimite\(/)
  assert.match(leer('middleware.js'), /'\/api\/publico\/compra',/)
  assert.match(leer('app/api/ventas-tienda/carrito/route.js'), /rutaMostrador\(/)
  for (const r of ['carrito', 'retomar']) assert.match(leer(`app/api/mandi/venta/${r}/route.js`), /rutaTablet\(/)
})

test('si no se pudo mirar el chat, ni se cierra la compra ni se le escribe', () => {
  const lee = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')
  const inbox = lee('../lib/inbox-supabase.js')
  const i = inbox.indexOf('export async function escribioDesde')
  assert.ok(i > 0)
  const cuerpo = inbox.slice(i, inbox.indexOf('\n}', i))
  assert.match(cuerpo, /if \(error\) throw error/)
  assert.doesNotMatch(cuerpo, /catch/, 'un error no puede pasar por «no escribió»')
  const r = lee('../lib/ventaTienda/retomar.js')
  assert.doesNotMatch(r, /ultimaFoto|ultimoEntrante/, 'esas dos callan los errores')
  assert.match(r, /escribioDesde\(TIENDA_VENTA, v\.cliente\.celular, v\.creada_en, \['imagen', 'documento'\]\)\) continue/)
})
