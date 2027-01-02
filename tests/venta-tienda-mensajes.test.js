import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mensaje, TIPOS_MENSAJE, PLANTILLAS, plantillaLista, tipoDeForma, avisoVip, toca, claveMensaje } from '../lib/ventaTienda/mensajes.js'
import { cuentasDe } from '../lib/cuentasBancarias.js'

const VENTA = {
  id: 'a'.repeat(20), estado: 'ESPERA_PAGO', forma: 'TRANSFERENCIA', pedido_id: 'MAN-AUT-1', total_c: 5500, esperado_c: 4500, avisos: {},
  creada_en: '2027-01-08T15:00:00Z', cliente: { nombre: 'ana pérez', celular: '0991234567', cedula: '1712345678', email: 'a@x.com' },
  entrega: { tipo: 'RETIRO' }, compra: { lineas: [{ nombre: 'Hoodie Goku', talla: 'M', color: 'Negro', cantidad: 2 }, { nombre: 'Gorra', talla: '', color: '', cantidad: 1 }] },
}
const extra = { link: 'https://x.ec/pago/1' }

test('CUENTAS: dice TIENDA, el pedido, lo que paga hoy y las cuentas de Mandarina', () => {
  const { texto } = mensaje('CUENTAS', VENTA)
  for (const t of ['TIENDA', 'MAN-AUT-1', '$45.00', 'Ana']) assert.ok(texto.includes(t), t)
  assert.ok(!texto.includes('$55.00') || texto.includes('$10.00'), 'si nombra el total, aclara el saldo')
  for (const c of cuentasDe('MANDARINA').filter((x) => !x.qr)) { assert.ok(texto.includes(c.numero)); assert.ok(texto.includes(c.banco)) }
  assert.equal(mensaje('CUENTAS', VENTA).imagen, undefined)
  assert.match(mensaje('DEUNA', VENTA).imagen, /^https:\/\/.+\/qr-deuna\.jpg$/)
})

test('el aviso a Rodrigo se entiende solo', () => {
  const { texto } = mensaje('AVISO_VIP', VENTA, { codigo: 'P12' })
  for (const t of ['P12', 'MAN-AUT-1', 'ana pérez', '0991234567', '2 Hoodie Goku M Negro', '1 Gorra', '$45.00', 'ransferencia', '/dashboard/pedido/MAN-AUT-1', '¿Entró este pago?', 'TIENDA'])
    assert.ok(texto.includes(t), t)
  assert.equal(texto.includes('1712345678'), false)
})

test('todos: sin palabras prohibidas, y la plantilla dice lo mismo que el texto', () => {
  for (const tipo of TIPOS_MENSAJE) {
    const { texto, parametros } = mensaje(tipo, VENTA, { ...extra, codigo: 'P12' })
    assert.doesNotMatch(texto, /boceto|atrasad|undefined|null|NaN/i, tipo)
    const { nombre, cuerpo } = PLANTILLAS[tipo]
    assert.match(nombre, /^tienda_[a-z_]+$/)
    const vars = [...cuerpo.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]))
    assert.deepEqual(vars, parametros.map((_, i) => i + 1), `${tipo}: variables en orden y sin huecos`)
    assert.equal(cuerpo.replace(/\{\{(\d+)\}\}/g, (_, n) => parametros[n - 1]), texto)
    // Reglas de Meta: sin saltos dentro de una variable, y el texto no empieza ni termina con una.
    for (const p of parametros) assert.match(p, /^\S[^\n\t]*$/, `${tipo}: ${p}`)
    assert.doesNotMatch(cuerpo, /^\{\{|\}\}$/, tipo)
  }
})

test('la plantilla sirve solo si tiene las mismas variables e imagen', () => {
  const t = (x) => ({ name: 'tienda_hoja', language: 'es', bodyVars: PLANTILLAS.HOJA.cuerpo.match(/\{\{/g).length, header: { format: 'IMAGE' }, ...x })
  assert.equal(plantillaLista('HOJA', [t()]).name, 'tienda_hoja')
  assert.equal(plantillaLista('HOJA', [t({ header: null })]), null)
  assert.equal(plantillaLista('HOJA', [t({ bodyVars: 1 })]), null)
  assert.equal(plantillaLista('CUENTAS', [t()]), null)
})

test('qué le toca a cada forma de pago', () => {
  assert.deepEqual(['TRANSFERENCIA', 'DEUNA', 'EFECTIVO'].map(tipoDeForma), ['CUENTAS', 'DEUNA', null])
})

test('el número corregido recibe el suyo; el anterior no vuelve a recibir nada', () => {
  const otra = { ...VENTA, cliente: { ...VENTA.cliente, celular: '0987654321' } }
  assert.notEqual(claveMensaje('CUENTAS', VENTA), claveMensaje('CUENTAS', otra))
  assert.equal(claveMensaje('CUENTAS', VENTA), claveMensaje('CUENTAS', { ...VENTA }))
})

const AHORA = Date.parse('2027-01-08T15:06:00Z')
const vip = (avisos, x = {}) => avisoVip({ ...VENTA, avisos, ...x }, AHORA)

test('aviso a Rodrigo: desde los 5 minutos, una vez; otra solo pasados 10', () => {
  assert.equal(vip({}).puede, true)
  assert.equal(avisoVip(VENTA, AHORA - 2 * 60e3).puede, false)
  assert.equal(vip({ vip1: { estado: 'ok', en: '2027-01-08T15:05:00Z', detalle: 'P12' } }).puede, false)
  const otra = vip({ vip1: { estado: 'ok', en: '2027-01-08T15:05:00Z', detalle: 'P12' } }, {})
  assert.match(otra.motivo, /avis/)
  const r = avisoVip({ ...VENTA, avisos: { vip1: { estado: 'ok', en: '2027-01-08T15:05:00Z', detalle: 'P12' } } }, AHORA + 10 * 60e3)
  assert.deepEqual([r.puede, r.clave, r.codigo], [true, 'vip2', 'P12'])
  // Falló: se reintenta el mismo, con la misma tarjeta.
  const f = vip({ vip1: { estado: 'fallo', en: '2027-01-08T15:05:30Z', detalle: 'P12 el inbox no respondió', intentos: 1 } })
  assert.deepEqual([f.puede, f.clave, f.codigo], [true, 'vip1', 'P12'])
  for (const x of [{ estado: 'PAGADA' }, { forma: 'EFECTIVO' }, { forma: 'TARJETA' }, { pedido_id: null }]) assert.equal(vip({}, x).puede, false)
})

test('el repaso de cada minuto: qué falta', () => {
  const t = (v, ahora = AHORA) => toca({ ...VENTA, ...v }, ahora)
  assert.deepEqual(t({}), ['mensaje', 'vip'])
  const k = claveMensaje('CUENTAS', VENTA)
  assert.deepEqual(t({ avisos: { [k]: { estado: 'ok' } } }), ['vip'])
  assert.deepEqual(t({ avisos: { [k]: { estado: 'fallo', intentos: 3 }, vip1: { estado: 'ok', en: '2027-01-08T15:05:00Z' } } }), [])
  assert.deepEqual(t({ avisos: { [k]: { estado: 'ok' } } }, AHORA + 2 * 3600e3), [], 'una compra vieja no despierta a nadie')
  // El segundo aviso lo pide una persona, no el repaso.
  assert.deepEqual(t({ avisos: { [k]: { estado: 'ok' }, vip1: { estado: 'ok', en: '2027-01-08T14:00:00Z' } } }), [])
  const pagada = { estado: 'PAGADA', confirmada_en: '2027-01-08T15:02:00Z', factura: true }
  assert.deepEqual(t({ ...pagada, avisos: {} }), ['avisos'])
  const ok = { estado: 'ok' }
  assert.deepEqual(t({ ...pagada, avisos: { telegram: ok, purchase: ok, factura: ok } }), [])
  assert.deepEqual(t({ ...pagada, factura: false, avisos: { telegram: ok, purchase: ok } }), [])
  assert.deepEqual(t({ ...pagada, avisos: { telegram: ok, purchase: { estado: 'fallo', intentos: 2 }, factura: ok } }), ['avisos'])
  assert.deepEqual(t({ ...pagada, avisos: { telegram: ok, purchase: ok, factura: { estado: 'enviando', intentos: 1, en: '2027-01-08T15:02:00Z' } } }), [], 'una factura a medias la mira una persona')
  assert.deepEqual(t({ estado: 'CERRADA' }), [])
})

test('el cron tiene su candado y está en vercel.json', () => {
  const leer = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
  const r = leer('app/api/cron/ventas-tienda/route.js')
  assert.match(r, /if \(!autorizado\(req\)\) return/)
  assert.ok(JSON.parse(leer('vercel.json')).crons.some((c) => c.path === '/api/cron/ventas-tienda' && c.schedule === '* * * * *'))
  assert.match(leer('middleware.js'), /'\/api\/cron\/ventas-tienda',/)
  assert.doesNotMatch(leer('lib/ventaTienda/enviar.js') + leer('lib/ventaTienda/mensajes.js'), /593\d{9}|09\d{8}/, 'ningún celular en el código')
})

test('un «nombre» con enlace o texto armado no sale en el mensaje', async () => {
  const { mensaje, puedeCorregir } = await import('../lib/ventaTienda/mensajes.js')
  const v = (nombre) => ({ cliente: { nombre, celular: '0990000000' }, pedido_id: 'MAN-X-1', esperado_c: 100, total_c: 100, forma: 'DEUNA', compra: { lineas: [] } })
  for (const malo of ['estafa.com/gana premio', 'https://x.y Ana', '*GANASTE* ya', 'a'.repeat(60) + ' b', '3M']) assert.equal(mensaje('DEUNA', v(malo)).parametros[0], 'cliente', malo)
  assert.equal(mensaje('DEUNA', v('maría-josé Pérez')).parametros[0], 'María-josé')
  const avisos = { 'cuentas:1': {}, 'deuna:1': {}, 'cuentas:2': {}, vip1: {} }
  assert.equal(puedeCorregir({ avisos }, '3'), true)
  assert.equal(puedeCorregir({ avisos: { ...avisos, 'cuentas:3': {} } }, '4'), false)
  assert.equal(puedeCorregir({ avisos: { ...avisos, 'cuentas:3': {} } }, '2'), true, 'volver a uno que ya usó')
})
