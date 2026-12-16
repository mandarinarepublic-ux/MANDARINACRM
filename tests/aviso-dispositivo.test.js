import test from 'node:test'
import assert from 'node:assert/strict'
import { notificarVenta } from '../lib/telegram.js'

const VENTA = { pedidoId: 'MAN-AND-1', tiendaId: 'MANDARINA', vendedor: 'Ana', cliente: 'Cliente Secreto', monto: 30, prendas: 1 }

/** Corre notificarVenta con un fetch falso y devuelve lo que salió a la red. */
async function correr(venta, { conDispositivo = true, falla } = {}) {
  const antes = { fetch: globalThis.fetch, env: { ...process.env }, error: console.error }
  const salidas = []
  process.env.TELEGRAM_BOT_TOKEN = 'bot'
  delete process.env.DISPOSITIVO_URL
  delete process.env.DISPOSITIVO_CLAVE
  if (conDispositivo) Object.assign(process.env, { DISPOSITIVO_URL: 'https://placa.test', DISPOSITIVO_CLAVE: 'clave' })
  console.error = () => {}
  globalThis.fetch = async (url, op) => {
    salidas.push({ url: String(url), ...op })
    if (falla && String(url).startsWith('https://placa.test')) throw new Error('apagada')
    return new Response('{}')
  }
  try {
    return { ok: await notificarVenta(venta), salidas }
  } finally {
    globalThis.fetch = antes.fetch
    console.error = antes.error
    process.env = antes.env
  }
}
const alDispositivo = (r) => r.salidas.filter((s) => s.url === 'https://placa.test/venta')

test('la venta va a Telegram y al dispositivo, que recibe SOLO el número de pedido', async () => {
  const r = await correr(VENTA)
  assert.equal(r.salidas.length, 2)
  const [aviso] = alDispositivo(r)
  assert.deepEqual(JSON.parse(aviso.body), { pedidoId: 'MAN-AND-1' })
  assert.equal(aviso.headers.Authorization, 'Bearer clave')
})

test('si el dispositivo falla, Telegram sale igual y no se lanza nada', async () => {
  const r = await correr(VENTA, { falla: true })
  assert.equal(r.ok, true)
  assert.ok(r.salidas.some((s) => s.url.includes('api.telegram.org')))
})

test('YAW no va al dispositivo, y sin configuración tampoco sale nada', async () => {
  assert.equal(alDispositivo(await correr({ ...VENTA, tiendaId: 'YAW' })).length, 0)
  assert.equal((await correr(VENTA, { conDispositivo: false })).salidas.length, 1)
})
