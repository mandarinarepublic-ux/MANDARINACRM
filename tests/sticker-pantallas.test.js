// El número de sticker en las pantallas: «Llegó una prenda», CATÁLOGO, Nueva Venta, Editar y la hoja.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { itemDeSucursal, lineasDeStock } from '../lib/itemSucursal.js'
import { textoStickers } from '../lib/sticker.js'
import { lineaFunda } from '../lib/hojasPedido.js'
import { puedeAutoservicio } from '../lib/rutasAutoservicio.js'
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const P = { ID: 's1', NOMBRE: 'Hoodie', TALLA: 'L', PRECIO: 35, FOTO_URL: '' }

test('la prenda elegida por número lleva su sticker; la elegida por foto no', () => {
  assert.equal(itemDeSucursal({ ...P, STICKER: 147 }).sticker, 147)
  assert.equal(itemDeSucursal(P).sticker, null)
})

test('☠️ el stock sale primero de las que llevan número, cada una con su puesto en el pedido', () => {
  const items = [{ tipo: 'SHOPIFY' }, { ...itemDeSucursal(P), cantidad: '2' }, itemDeSucursal({ ...P, STICKER: 147 })]
  assert.deepEqual(lineasDeStock(items).map(({ item, ...l }) => l), [
    { id: 's1', numeros: [147], linea: 3 },
    { id: 's1', cantidad: 2, linea: 2 },
  ])
})

test('el texto del sticker', () => {
  assert.equal(textoStickers([147]), 'Sticker T-0147')
  assert.equal(textoStickers([148, 147]), 'Stickers T-0147, T-0148')
  assert.equal(textoStickers([]), '')
  assert.equal(textoStickers(undefined), '')
})

test('la hoja de despacho reserva el alto del sticker', () => {
  const largo = 'Hoodie oversize premium edición especial con capucha doble forro'
  const sin = lineaFunda({ PRODUCTO_NOMBRE: largo, COLOR: 'Negro', AREA: 'ENTREGA EN TIENDA', TALLA: 'L' })
  const con = lineaFunda({ PRODUCTO_NOMBRE: largo, COLOR: 'Negro', AREA: 'ENTREGA EN TIENDA', TALLA: 'L', STICKERS: [147] })
  assert.equal(con.sticker, 'Sticker T-0147')
  assert.ok(con.alto >= sin.alto)
  assert.ok(lineaFunda({ PRODUCTO_NOMBRE: largo, STICKERS: Array.from({ length: 30 }, (_, i) => i + 1) }).alto > sin.alto)
  assert.match(leer('components/pedido/HojaDespacho.js'), /l\.sticker/)
})

test('con número la cantidad no se cambia, y la copia no se lleva el número', () => {
  assert.match(leer('components/pedido/ItemProducto.js'), /disabled=\{!!item\.sticker\}/)
  const nv = leer('app/dashboard/nuevo-pedido/page.js')
  assert.match(nv.slice(nv.indexOf('function duplicarItem')), /^[\s\S]{0,300}sticker: null/)
  assert.match(nv, /items\.some\(i => i\.sticker === prod\.STICKER\)/)
})

test('☠️ solo la responsable de la caja y ADMIN registran, corrigen o dan de baja', () => {
  const r = leer('app/api/sucursal/unidades/route.js')
  for (const m of ['POST', 'PATCH']) {
    const f = r.slice(r.indexOf(`export async function ${m}`))
    assert.match(f.slice(0, 250), /await quienInventaria\(\)/, m)
  }
  const q = leer('lib/quienInventaria.js')
  assert.match(q, /quienInventaria\(\) \{\s+const r = await quienLlevaTienda\(/)
  assert.match(q, /responsable: .*cajaDeResponsable\(USUARIO_ID\)/)
  assert.match(q, /return puedeVerCompras\(usuario\) \? /)   // ADMIN y la responsable: tests/venta-tienda-permisos
  for (const m of ['GET', 'POST', 'PATCH']) for (const u of ['/api/sucursal', '/api/sucursal/unidades']) assert.equal(puedeAutoservicio(m, u), false)
})

test('«Llegó una prenda» no se guarda dos veces ni pierde lo escrito', () => {
  const c = leer('components/catalogo/LlegoPrenda.js')
  assert.match(c, /guardandoRef\.current\) return/)
  assert.match(leer('components/catalogo/NumerosSticker.js'), /inputMode="numeric"/)
  assert.match(c, /capture="environment"/)
})

test('☠️ nadie ata un sticker a un pedido ajeno ni devuelve prendas sin permiso', () => {
  const r = leer('app/api/sucursal/route.js')
  const f = r.slice(r.indexOf("if (accion === 'vender'"), r.indexOf('await ajustarStock('))
  assert.match(f, /if \(accion !== 'vender'\) \{\s+const quien = await quienInventaria\(\)\s+if \(!quien\.ok\) return/)
  assert.match(f, /\(numeros \|\| itemId \|\| linea !== undefined\) && !pedidoId/)
  assert.match(f, /stickersDePedido\(pedido\.PEDIDO_ID\)/)
  assert.equal(r.match(/await quienInventaria\(\)/g).length, 3, 'crear, editar y devolver')
  assert.match(f, /rechazoSiPedidoAjeno\(pedido\)/)
  assert.match(f, /pedido\.items\.some\(\(i\) => i\.ITEM_ID === item\)/)
  assert.match(r, /ajustarStock\(id, accion, autor/)
  assert.match(f, /auth\.ok \? auth\.usuario\.NOMBRE : usuario/)
})
