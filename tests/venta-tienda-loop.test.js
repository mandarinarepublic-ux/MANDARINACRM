// El Loop confirma la compra de la tienda: qué acepta, qué rechaza y quién puede llamar.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { leerConfirmacion, confirmarDesdeLoop, filaPendiente, leerBusqueda } from '../lib/ventaTienda/loop.js'

const ID = 'a'.repeat(20)
const V = { id: ID, estado: 'ESPERA_PAGO', forma: 'TRANSFERENCIA', esperado_c: 1750, total_c: 3500, pedido_id: 'MAN-AUT-1', creada_en: '2027-01-08T19:50:00Z', cliente: { nombre: 'Ana Pérez', cedula: '1700000000', celular: '0990000000' } }
const BODY = { ventaId: ID, monto: 17.5, comprobante: '30109987', notas: 'confirmado por QR' }
async function correr(venta, body = BODY, usado = false, { otro = null, reserva = true } = {}) {
  const llamadas = []
  const r = await confirmarDesdeLoop({
    datos: leerConfirmacion(body).datos, quien: 'Loop', leer: async () => venta, yaUsado: async () => usado,
    otroPago: async () => otro, reservar: async () => reserva,
    confirmar: async (x) => { llamadas.push(x); return { ok: true, repetida: false, pedidoId: 'MAN-AUT-1' } },
  })
  return { ...r, llamadas }
}

test('todo cuadra: confirma la misma compra, con el comprobante en la nota', async () => {
  const r = await correr(V, { ...BODY, foto: 'https://res.cloudinary.com/x/a.jpg' })
  assert.deepEqual([r.status, r.cuerpo], [200, { ok: true, repetida: false, pedidoId: 'MAN-AUT-1' }])
  assert.deepEqual(r.llamadas, [{ ventaId: ID, forma: 'TRANSFERENCIA', montoC: 1750, quien: 'Loop', comprobante: 'https://res.cloudinary.com/x/a.jpg', notas: 'Comprobante 30109987 · confirmado por QR' }])
})

test('monto distinto, aunque sea de más: 409 y nada cambia', async () => {
  for (const monto of [17.49, 17.51, 35]) {
    const r = await correr(V, { ...BODY, monto })
    assert.equal(r.status, 409)
    assert.match(r.cuerpo.error, /\$17\.50/)
    assert.equal(r.llamadas.length, 0)
  }
})

test('repetir: 200 con repetida, sin mirar el comprobante (ya es el suyo)', async () => {
  const r = await correr({ ...V, estado: 'PAGADA' }, BODY, true)
  assert.deepEqual([r.status, r.cuerpo.repetida, r.cuerpo.pedidoId, r.llamadas.length], [200, true, 'MAN-AUT-1', 0])
})

test('comprobante ya usado, compra cerrada, efectivo o inexistente: 409 y nada cambia', async () => {
  for (const [v, usado, texto] of [
    [V, true, /ya se usó/], [{ ...V, estado: 'CARRITO' }, false, /No compró/], [{ ...V, estado: 'CERRADA' }, false, /No compró/],
    [{ ...V, forma: 'EFECTIVO' }, false, /efectivo/i], [{ ...V, forma: 'TARJETA' }, false, /tarjeta/i],
  ]) {
    const r = await correr(v, BODY, usado)
    assert.equal(r.status, 409)
    assert.match(r.cuerpo.error, texto)
    assert.match(r.cuerpo.error, /Rodrigo/)
    assert.equal(r.llamadas.length, 0)
  }
  assert.equal((await correr(null)).status, 404)
})

test('el pedido ya tiene otro pago, o el comprobante lo ganó otra compra en ese instante: 409', async () => {
  for (const [extra, texto] of [[{ otro: 'Este pedido ya tiene un pago registrado. Avísale a Rodrigo.' }, /ya tiene un pago/], [{ reserva: false }, /ya se usó/]]) {
    const r = await correr(V, BODY, false, extra)
    assert.equal(r.status, 409)
    assert.match(r.cuerpo.error, texto)
    assert.equal(r.llamadas.length, 0)
  }
})

test('el mismo comprobante escrito de otra forma es el mismo', () => {
  for (const x of ['30109987', '0030109987', '301-09987', ' 30109987 ']) assert.equal(leerConfirmacion({ ...BODY, comprobante: x }).datos.comprobante, '30109987', x)
  assert.equal(leerConfirmacion({ ...BODY, comprobante: 'ab-12cd34' }).datos.comprobante, 'AB12CD34')
  assert.ok(leerConfirmacion({ ...BODY, comprobante: '00000123' }).error)
})

test('lo que llega mal escrito no pasa', () => {
  for (const malo of [null, {}, { ...BODY, ventaId: 'x' }, { ...BODY, monto: '17,5' }, { ...BODY, monto: 0 }, { ...BODY, monto: 17.505 },
    { ...BODY, comprobante: '' }, { ...BODY, comprobante: '123' }, { ...BODY, comprobante: '%%%%%%%%' }, { ...BODY, foto: 'http://x/a.jpg' }]) {
    assert.ok(leerConfirmacion(malo).error, JSON.stringify(malo))
  }
  assert.equal(leerConfirmacion({ ...BODY, monto: '17.50' }).datos.montoC, 1750)
  assert.equal(leerConfirmacion({ ...BODY, monto: 1.1 }).datos.montoC, 110)
})

test('pendientes: lo justo para reconocer la compra', () => {
  const f = filaPendiente(V, Date.parse('2027-01-08T20:00:30Z'))
  assert.deepEqual(f, { id: ID, pedidoId: 'MAN-AUT-1', esperado: 17.5, forma: 'TRANSFERENCIA', minutos: 10, estado: 'ESPERA_PAGO', nombre: 'Ana' })
  assert.deepEqual(leerBusqueda(new URLSearchParams('celular=593990000000')), { celular: '0990000000' })
  assert.deepEqual(leerBusqueda(new URLSearchParams('pedido=man-aut-1')), { pedidoId: 'MAN-AUT-1' })
  assert.deepEqual(leerBusqueda(new URLSearchParams('')), {})
  for (const q of ['celular=12', 'celular=', 'pedido=%25']) assert.ok(leerBusqueda(new URLSearchParams(q)).error, q)
})

test('☠️ su propia clave o un ADMIN; CRM_API_TOKEN no sirve', () => {
  const leer = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
  for (const r of ['confirmar', 'pendientes']) {
    const f = leer(`app/api/ventas-tienda/${r}/route.js`)
    assert.match(f, /rutaLoop\(/)
    assert.match(leer('middleware.js'), new RegExp(`'/api/ventas-tienda/${r}',`))
  }
  const c = leer('lib/ventaTienda/ruta.js')
  const f = c.slice(c.indexOf('export const rutaLoop'))
  assert.match(f, /const clave = .*\^Bearer \(\[0-9a-f\]\{64\}\)\$/)
  assert.match(f, /requireAdmin\(req\)\s+if \(!auth\.ok\) return/)
  assert.doesNotMatch(c, /process\.env\.CRM_API_TOKEN/)
  assert.doesNotMatch(leer('middleware.js'), /'\/api\/ventas-tienda',/, 'la lista entera NO es pública')
})
