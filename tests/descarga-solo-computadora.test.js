import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { esCelularPeticion, esCelularNavegador } from '../lib/dispositivo.js'

const h = (o) => new Headers(o)
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'

test('servidor: celulares bloqueados, computadoras no', () => {
  assert.equal(esCelularPeticion(h({ 'user-agent': ANDROID })), true)
  assert.equal(esCelularPeticion(h({ 'user-agent': IPHONE })), true)
  assert.equal(esCelularPeticion(h({ 'user-agent': WINDOWS, 'sec-ch-ua-mobile': '?1' })), true)
  assert.equal(esCelularPeticion(h({ 'user-agent': WINDOWS, 'sec-ch-ua-mobile': '?0' })), false)
  assert.equal(esCelularPeticion(h({ 'user-agent': MAC })), false)
  assert.equal(esCelularPeticion(h({})), false)
})

test('navegador: el iPad que dice Macintosh se delata por lo táctil', () => {
  assert.equal(esCelularNavegador({ userAgent: MAC, maxTouchPoints: 5 }), true)
  assert.equal(esCelularNavegador({ userAgent: MAC, maxTouchPoints: 0 }), false)
  assert.equal(esCelularNavegador({ userAgent: WINDOWS, userAgentData: { mobile: true } }), true)
  assert.equal(esCelularNavegador({ userAgent: WINDOWS, userAgentData: { mobile: false } }), false)
  assert.equal(esCelularNavegador(null), false)
})

test('la ruta de descarga revisa el celular ANTES de firmar la URL', () => {
  const src = readFileSync(new URL('../app/api/disenos/archivo/[id]/route.js', import.meta.url), 'utf8')
  const corte = src.indexOf('esCelularPeticion(req.headers)')
  assert.ok(corte > 0 && corte < src.indexOf('urlDescarga('), 'el bloqueo va antes de la descarga')
})
