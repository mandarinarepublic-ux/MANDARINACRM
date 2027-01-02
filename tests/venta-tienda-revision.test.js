// Lo que encontró la revisión final de la venta en la tablet (1-ene-2027).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { leerCompra } from '../lib/ventaTienda/entrada.js'
import { calcularCompra } from '../lib/ventaTienda/precios.js'
import { puedeAccion } from '../lib/ventaTienda/permisos.js'
import { estadoHoja } from '../lib/ventaTienda/lista.js'
import { sinPagarEnTienda, mueveElPago } from '../lib/ventaTienda/estados.js'

const lee = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')
const B = 'https://res.cloudinary.com/drhr3chde/image/upload/'
const linea = (x = {}) => ({
  origen: 'PERSONALIZADO', clave: 'abcde12345-M', cantidad: 1, prenda: 'hoodie-regular', talla: 'M', color: 'Negro', huella: 'h1',
  diseno: [{ vista: 'frente', tecnica: 'estampado', tipo: 'imagen', cm: 20 }], ...x,
})
const compra = (...lineas) => leerCompra({ lineas, entrega: { tipo: 'RETIRO' } })

test('solo entran imágenes de la carpeta de la tablet, mirando la dirección final', () => {
  const con = (u) => compra(linea({ fotos: { fotoPecho: u } }))
  assert.ok(!con(`${B}v1/mandarina-pro/tienda/a_1.jpg`).error)
  assert.ok(!con(`${B}mandarina-pro/tienda/a-1.png`).error)
  for (const u of ['v1/mandarina-pro/tienda/../../otra/a.jpg', 'v1/otra/a.jpg?x=/mandarina-pro/tienda/', 'v1/otra/a.jpg#/mandarina-pro/tienda/b.jpg',
    'l_fetch:aHR0/mandarina-pro/tienda/a.jpg', 'v1/mandarina-pro/tienda/sub/a.jpg', 'v1/mandarina-pro/tienda/a.jpg?x=1']) assert.ok(con(B + u).error, u)
})

test('el descuento por cantidad no se gana repitiendo la huella con otro diseño', () => {
  const unit = (...l) => calcularCompra({ lineas: l, entrega: 'RETIRO' }).lineas.map((x) => x.unitarioC)
  assert.deepEqual(unit(linea(), linea({ clave: 'abcde12345-S', talla: 'S' })), [1800, 1800], 'el mismo diseño en dos tallas')
  assert.deepEqual(unit(linea(), linea({ clave: 'zzzzz12345-S', talla: 'S' })), [2000, 2000], 'otro diseño')
  const f = (n) => ({ fotos: { fotoPecho: `${B}v1/mandarina-pro/tienda/${n}.jpg` } })
  assert.deepEqual(unit(linea(f('a')), linea({ clave: 'abcde12345-S', talla: 'S', ...f('b') })), [2000, 2000], 'el mismo id con otra imagen')
})

test('con el personalizado apagado tampoco se guarda ni se retoma', () => {
  assert.match(lee('../app/api/mandi/venta/carrito/route.js'), /sinPersonalizado\(pedido, ajustes\)/)
  const abrir = lee('../lib/ventaTienda/retomar.js')
  assert.match(abrir.slice(abrir.indexOf('export async function abrir('), abrir.indexOf('export const abrirCarrito')), /leerAjustes\(\)[\s\S]*personalizado[\s\S]*PERSONALIZADO/)
})

test('un pago o un cambio de estado por el camino viejo no traba la compra de la tablet', () => {
  assert.match(sinPagarEnTienda({ TIENDA_SIN_PAGAR: 'TRUE' }), /Compras de la tienda/)
  assert.equal(sinPagarEnTienda({ TIENDA_SIN_PAGAR: 'FALSE' }), null)
  assert.equal(sinPagarEnTienda({}), null)
  assert.equal(sinPagarEnTienda(null), null)
  const pagos = lee('../app/api/pagos/route.js')
  assert.ok(pagos.indexOf('sinPagarEnTienda(') > 0 && pagos.indexOf('sinPagarEnTienda(') < pagos.indexOf('uploadToCloudinary('), 'antes de subir o guardar nada')
  const ped = lee('../app/api/pedidos/[id]/route.js')
  const patch = ped.slice(ped.indexOf('export async function PATCH'))
  for (const b of [{ nuevoPago: { monto: 5 } }, { ESTADO_PEDIDO: 'EN_FABRICA' }, { ESTADO_PEDIDO: 'COMPLETADO' }, { MONTO_TOTAL: 0 }, { MONTO_ABONADO: '35' }, { MONTO_PENDIENTE: 0 }, { ESTADO_PAGO: 'PAGADO' }, { GUIA_NUMERO: '1' }]) assert.equal(mueveElPago(b), true, JSON.stringify(b))
  for (const b of [{}, { ESTADO_PEDIDO: 'CANCELADO' }, { CIUDAD_PEDIDO: 'Quito' }, { NOTA: 'x' }]) assert.equal(mueveElPago(b), false, JSON.stringify(b))
  assert.match(patch, /if \(mueveElPago\(body\)\)/)
  assert.ok(patch.indexOf('sinPagarEnTienda(') > 0 && patch.indexOf('sinPagarEnTienda(') < patch.indexOf('updatePedido('), 'antes de escribir')
  // «Pago registrado» solo si el servidor lo registró.
  const ed = lee('../app/dashboard/editar-pedido/[id]/page.js')
  assert.match(ed.slice(ed.indexOf('async function addPago'), ed.indexOf("setSuccess('Pago registrado')")), /if \(!r\.ok\)/)
})

test('el celular mal escrito se corrige también en efectivo y ya pagada', () => {
  const V = { estado: 'PAGADA', forma: 'EFECTIVO', pedido_id: 'MAN-AUT-1', confirmada_en: new Date().toISOString(), cliente: { celular: '0990000000' }, avisos: { 'hoja:0990000000': { estado: 'ok' } } }
  const J = { ROL: 'VENDEDOR', responsable: true }
  for (const estado of ['ESPERA_PAGO', 'PAGADA']) assert.equal(puedeAccion(J, 'celular', { ...V, estado }), true, estado)
  for (const estado of ['CARRITO', 'CERRADA', 'RETOMADA']) assert.equal(puedeAccion(J, 'celular', { ...V, estado }), false, estado)
  assert.equal(puedeAccion({ ROL: 'AUTOSERVICIO', responsable: true }, 'celular', V), false)
  assert.equal(estadoHoja(V), 'enviada')
  assert.equal(estadoHoja({ ...V, cliente: { celular: '0991111111' } }), 'pendiente', 'al número nuevo la hoja sale otra vez')
  const esp = lee('../components/mandi/Espera.js')
  assert.match(esp.slice(esp.indexOf("v.forma === 'EFECTIVO'"), esp.indexOf('const al =')), /<Corregir/)
  const pago = lee('../components/mandi/Pago.js')
  assert.doesNotMatch(pago, /e\.forma !== 'EFECTIVO' &&/, 'en efectivo también ve a qué celular se le escribe')
  assert.match(lee('../app/dashboard/compras-tienda/page.js'), /hacer\('celular'/)
})

test('sin internet la tablet espera, y no promete un mensaje que no salió', () => {
  assert.match(lee('../components/mandi/ModoTienda.js'), /if \(limpia \|\| cortada\) return/)
  const esp = lee('../components/mandi/Espera.js')
  assert.ok(esp.indexOf('!v.pedidoId') > 0 && esp.indexOf('!v.pedidoId') < esp.indexOf('Te enviamos las cuentas'))
})
