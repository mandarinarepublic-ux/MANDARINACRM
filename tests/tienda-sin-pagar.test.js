// Una compra de la tablet que aún no se paga NO es un pedido para el taller ni
// para despacho. El Historial sí la muestra, con su etiqueta.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { recortarTableroPropio } from '../lib/tablero.js'
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const veces = (s, t) => s.split(t).length - 1
const FILTRO = ".eq('tienda_sin_pagar', false)"

test('las bandejas no la traen', () => {
  assert.equal(veces(leer('lib/db/despacho.js'), FILTRO), 1)
  assert.equal(veces(leer('lib/db/calendario.js'), FILTRO), 2)   // del mes y atrasados
  assert.equal(veces(leer('lib/db/tablero.js'), FILTRO), 1)
  assert.equal(veces(leer('lib/db/etiquetas.js'), FILTRO), 1)
})

test('el Historial la muestra con etiqueta', () => {
  assert.match(leer('lib/db/historial.js'), /TIENDA_SIN_PAGAR: p\.tienda_sin_pagar === true/)
  assert.match(leer('app/dashboard/historial/page.js'), /Compra en tienda sin pagar/)
})

test('recortar el tablero propio suma las ventas de Autoservicio', () => {
  const t = { porVendedor: { A: { pedidos: 2, monto: 50 }, Autoservicio: { pedidos: 1, monto: 20 }, B: {} } }
  assert.deepEqual(recortarTableroPropio(t, 'A', 'Autoservicio').porVendedor, { A: { pedidos: 3, monto: 70 } })
  assert.deepEqual(recortarTableroPropio(t, 'A').porVendedor, { A: { pedidos: 2, monto: 50 } })
  assert.deepEqual(recortarTableroPropio({ porVendedor: { Autoservicio: { pedidos: 1, monto: 20 } } }, 'A', 'Autoservicio').porVendedor, { A: { pedidos: 1, monto: 20 } })
  assert.deepEqual(recortarTableroPropio({ porVendedor: { B: {} } }, 'A', 'Autoservicio').porVendedor, {})
})

test('la ruta solo suma Autoservicio a quien lleva la caja', () => {
  const s = leer('app/api/inicio/tablero/route.js')
  assert.match(s, /propio && \(await cajaDeResponsable\(usuario\.USUARIO_ID\)\) \? NOMBRE_AUTOSERVICIO : null/)
  assert.match(s, /p_vendedor_extra: extra/)
  assert.match(s, /recortarTableroPropio\(data, usuario\.NOMBRE, extra\)/)
})
