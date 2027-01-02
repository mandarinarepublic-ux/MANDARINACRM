// El stock se mueve en UNA función de la base (docs/sql/2027-01-tienda-stock.sql).
// Leer y luego escribir desde aquí vendía dos veces la última prenda.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('ajustarStock no lee el stock para escribirlo: usa crm.mover_stock', () => {
  const s = leer('lib/db/sucursal.js')
  const f = s.slice(s.indexOf('export async function ajustarStock'))
  assert.match(f, /cantidad = 1/)
  assert.match(f, /moverStock\(\[\{\s+id, cantidad,[\s\S]{0,200}\}\], accion, usuario\)/)
  assert.doesNotMatch(f, /patch\.stock/)
  assert.match(s, /rpc\('mover_stock'/)
})

test('la ruta y las dos pantallas mandan la cantidad de la línea', () => {
  assert.match(leer('app/api/sucursal/route.js'), /ajustarStock\(id, accion, usuario, cantidad/)
  assert.match(leer('app/dashboard/nuevo-pedido/page.js'), /\.\.\.linea,\s+accion: 'vender',\s+pedidoId: data\.pedidoId/)
  assert.match(leer('app/dashboard/editar-pedido/[id]/page.js'), /accion:'vender', cantidad:1/)
})

test('Nueva Venta avisa si una prenda ya no estaba en el stock', () => {
  const s = leer('app/dashboard/nuevo-pedido/page.js')
  assert.match(s, /if \(!r\.ok\) throw/)
  assert.match(s, /LLAVE_AVISO_STOCK/)
  assert.match(leer('app/dashboard/pedido/[id]/page.js'), /LLAVE_AVISO_STOCK/)
})
