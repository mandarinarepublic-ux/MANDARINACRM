// La tablet de la tienda queda sola con el cliente: su usuario entra SOLO a lo suyo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { puedeAutoservicio, ROL_AUTOSERVICIO } from '../lib/rutasAutoservicio.js'
import { ROLES, ROL_LABEL } from '../lib/roles.js'
import { getNavItems } from '../lib/menu.js'
import { decidirLimite, LIMITE, TOPE_TABLET } from '../lib/seguimientoPublico.js'
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('solo entra a lo suyo', () => {
  for (const [m, p] of [['GET', '/mandi'], ['GET', '/api/mandi/venta/catalogo'], ['POST', '/api/mandi/venta'], ['POST', '/api/mandi/seguimiento'], ['PATCH', '/api/mandi/venta/Ab_c-1'], ['GET', '/api/auth/yo']])
    assert.equal(puedeAutoservicio(m, p), true, p)
  for (const [m, p] of [['GET', '/api/clientes'], ['GET', '/api/pedidos'], ['POST', '/api/pagos'], ['POST', '/api/mandi'], ['GET', '/dashboard'], ['PATCH', '/api/sucursal'], ['GET', '/api/mandi/ventas'], ['POST', '/api/ventas-tienda/confirmar'], ['GET', '/api/mandi/venta/../../clientes'],
    ['GET', '/api/mandi/venta/%2e%2e/clientes'], ['DELETE', '/api/mandi/venta/x'], ['GET', '/api/mandi/seguimiento'], ['GET', '/mandi/otra'], ['GET', '/api/auth/yo/x'], ['GET', ''], [undefined, undefined]])
    assert.equal(puedeAutoservicio(m, p), false, String(p))
})

test('el rol existe, tiene etiqueta y no ve ninguna opción del menú', () => {
  assert.ok(ROLES.includes(ROL_AUTOSERVICIO))
  assert.ok(ROL_LABEL[ROL_AUTOSERVICIO])
  assert.deepEqual(getNavItems({ rol: ROL_AUTOSERVICIO, accesos: [] }), [])
})

test('el middleware lo revisa antes de dejar pasar una sesión', () => {
  const s = leer('middleware.js')
  const revisa = s.indexOf('puedeAutoservicio(req.method, pathname)')
  assert.ok(revisa > 0 && revisa < s.indexOf('if (sesion) return NextResponse.next()'))
})

test('la tablet tiene su propio tope, sin gastar el de la página pública', () => {
  assert.equal(decidirLimite({ intentosIp: LIMITE.porIp, fallosNumero: 0 }), 'bloqueado')
  assert.equal(decidirLimite({ intentosIp: LIMITE.porIp, fallosNumero: 0 }, TOPE_TABLET), 'ok')
  assert.equal(decidirLimite({ intentosIp: TOPE_TABLET, fallosNumero: 0 }, TOPE_TABLET), 'bloqueado')
  assert.equal(decidirLimite({ intentosIp: 0, fallosNumero: LIMITE.fallosPorNumero }, TOPE_TABLET), 'bloqueado')
})

test('el rol se da solo al crear el usuario: una sesión ya abierta lleva el rol viejo', () => {
  const s = leer('app/api/usuarios/route.js')
  const patch = s.slice(s.indexOf('export async function PATCH'))
  assert.match(patch, /rol === ROL_AUTOSERVICIO && actual\.ROL !== ROL_AUTOSERVICIO/)
})
