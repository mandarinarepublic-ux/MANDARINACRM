import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validarFoto, estadoClave, pedirLugar, confirmarLugar, claveTemporal, esTemporal, MAX_FOTOS, MINUTOS_FOTO } from '../lib/ventaTienda/foto.js'

const bytes = (...b) => new Uint8Array([...b, ...Array(16).fill(0)])
const JPG = bytes(0xff, 0xd8, 0xff, 0xe0)
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
const WEBP = new Uint8Array([...'RIFF\0\0\0\0WEBPVP8 '].map((c) => c.charCodeAt(0)))
const HTML = new Uint8Array([...'<html><script>'].map((c) => c.charCodeAt(0)))
const C = 'a1b2c3d4e5f6g7h8i9j0'

test('solo entra una foto de verdad y de hasta 15 MB', () => {
  assert.deepEqual(validarFoto({ tipo: 'image/jpeg', bytes: 1000, cabecera: JPG }), { ok: true })
  assert.deepEqual(validarFoto({ tipo: 'image/png', bytes: 1000, cabecera: PNG }), { ok: true })
  assert.deepEqual(validarFoto({ tipo: 'image/webp', bytes: 15 * 1024 * 1024, cabecera: WEBP }), { ok: true })
  for (const [que, f] of Object.entries({
    'dice JPG y no lo es': { tipo: 'image/jpeg', bytes: 1000, cabecera: HTML },
    'dice JPG y es PNG': { tipo: 'image/jpeg', bytes: 1000, cabecera: PNG },
    'más de 15 MB': { tipo: 'image/jpeg', bytes: 15 * 1024 * 1024 + 1, cabecera: JPG },
    'vacía': { tipo: 'image/jpeg', bytes: 0, cabecera: new Uint8Array() },
    'SVG': { tipo: 'image/svg+xml', bytes: 100, cabecera: HTML },
    'HEIC sin convertir': { tipo: 'image/heic', bytes: 100, cabecera: HTML },
    'tipo heredado': { tipo: 'constructor', bytes: 100, cabecera: JPG },
    'RIFF que no es WebP': { tipo: 'image/webp', bytes: 100, cabecera: new Uint8Array([...'RIFF\0\0\0\0WAVEfmt '].map((c) => c.charCodeAt(0))) },
  })) assert.ok(validarFoto(f).error, que)
  // Antes de subir todavía no hay cabecera que mirar: se revisan tipo y tamaño.
  assert.deepEqual(validarFoto({ tipo: 'image/jpeg', bytes: 1000 }), { ok: true })
})

test('la clave dura 10 minutos; una inventada no da pistas', () => {
  const t = Date.parse('2027-01-04T15:00:00Z')
  const f = { vence_en: new Date(t + MINUTOS_FOTO * 60e3).toISOString(), archivos: [] }
  assert.equal(MINUTOS_FOTO, 10)
  assert.equal(estadoClave(f, t), 200)
  assert.equal(estadoClave(f, t + 10 * 60e3), 410)
  assert.equal(estadoClave(null, t), 404)
})

test('hasta 5 fotos; confirmar dos veces la misma no la repite', () => {
  let a = []
  for (let n = 1; n <= MAX_FOTOS; n++) { const r = pedirLugar(a, 'image/jpeg'); assert.equal(r.n, n); a = r.archivos }
  assert.equal(MAX_FOTOS, 5)
  assert.ok(pedirLugar(a, 'image/jpeg').error)
  a = confirmarLugar(confirmarLugar(a, 2), 2)
  assert.deepEqual(a.filter((x) => x.lista).map((x) => x.n), [2])
  assert.equal(confirmarLugar(a, 9), null)
})

test('solo se borra dentro de tienda-temporal/', () => {
  assert.equal(claveTemporal(C, 1), `tienda-temporal/${C}/1`)
  assert.ok(esTemporal(claveTemporal(C, 1)) && esTemporal(claveTemporal(C, 5, true)))
  for (const k of ['disenos/abc.png', `tienda-temporal/${C}/../../disenos/x`, `tienda-temporal/${C}/`, 'tienda-temporal/', `x/tienda-temporal/${C}/1`, `tienda-temporal/${C}/1/x`, '']) assert.ok(!esTemporal(k), k)
  const r2 = readFileSync(new URL('../lib/r2Temporal.js', import.meta.url), 'utf8')
  const i = r2.indexOf('export async function borrarTemporal')
  assert.ok(i > 0 && r2.slice(i, i + 120).includes('if (!esTemporal(key)) throw'))
  assert.equal(r2.match(/'DELETE'/g).length, 1)
})

test('las puertas', () => {
  const lee = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')
  assert.match(lee('../middleware.js'), /'\/api\/publico\/foto',/)
  assert.match(lee('../app/api/mandi/venta/foto/route.js'), /rutaTablet\(/)
  const pub = lee('../app/api/publico/foto/[clave]/route.js')
  assert.match(pub, /revisarLimite\(/)
  assert.doesNotMatch(pub, /urlDescarga|ventasTienda|ventas_tienda|\.cliente/, 'la pública no muestra fotos ni datos de la compra')
})

test('la dirección de subida solo sirve para ese tamaño y ese tipo', async () => {
  Object.assign(process.env, { R2_ACCOUNT_ID: 'c', R2_ACCESS_KEY_ID: 'a', R2_SECRET_ACCESS_KEY: 's', R2_BUCKET_DISENOS: 'b' })
  const { urlSubidaTemporal } = await import('../lib/r2Temporal.js')
  const f = async (bytes, tipo = 'image/png') => new URL(await urlSubidaTemporal(claveTemporal(C, 1), { tipo, bytes }))
  const u = await f(1000)
  assert.equal(u.searchParams.get('X-Amz-SignedHeaders'), 'content-length;content-type;host')
  assert.equal(u.searchParams.get('X-Amz-Expires'), '300')
  assert.ok(u.pathname.endsWith(`/b/tienda-temporal/${C}/1`))
  await assert.rejects(() => urlSubidaTemporal('disenos/x.png', { tipo: 'image/png', bytes: 1 }))
  const pub = readFileSync(new URL('../app/api/publico/foto/[clave]/route.js', import.meta.url), 'utf8')
  assert.doesNotMatch(pub, /urlSubida\(/)
  assert.match(pub, /finally[\s\S]{0,80}borrarTemporal\(subida\)/, 'la que llegó se borra, pase o no')
})
