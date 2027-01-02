import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reducir, estadoInicial, paraServidor, unidades, totalC, quedan, ordenarTallas, tallasDe } from '../lib/ventaTienda/reductor.js'

const HOY = { origen: 'SUCURSAL', clave: 'SUC-1', nombre: 'Hoodie', talla: 'M', color: 'Negro', foto: '', precioC: 3500, hay: 2 }
const WEB = { origen: 'CATALOGO', clave: 'MANDARINA:1', nombre: 'Ugly', talla: 'L', color: '', foto: '', precioC: 3000 }
const con = (...a) => a.reduce(reducir, estadoInicial())
const agregar = (linea, cantidad = 1, numero) => ({ tipo: 'AGREGAR', linea, cantidad, numero })

test('la misma prenda y talla se junta en una línea', () => {
  const e = con(agregar(WEB), agregar(WEB, 2), agregar({ ...WEB, clave: 'MANDARINA:2', talla: 'M' }))
  assert.deepEqual(e.compra.map((l) => l.cantidad), [3, 1])
  assert.equal(unidades(e), 4)
  assert.equal(totalC(e), 12000)
  assert.equal(e.paso, 'carrito')
})

test('Llévatelo hoy no pasa del stock, contando lo que ya está en la compra', () => {
  const e = con(agregar(HOY), agregar(HOY, 5))
  assert.equal(e.compra[0].cantidad, 2)
  assert.equal(quedan(e, HOY), 0)
  assert.equal(reducir(e, { tipo: 'CANTIDAD', i: 0, cantidad: 9 }).compra[0].cantidad, 2)
  assert.equal(reducir(e, { tipo: 'CANTIDAD', i: 0, cantidad: 0 }).compra[0].cantidad, 1, 'para quitar está la ✕')
  assert.equal(con(agregar(WEB, 99)).compra[0].cantidad, 50, 'el tope del servidor')
})

test('el mismo sticker no entra dos veces; otro de la misma prenda suma', () => {
  const e = con(agregar(HOY, 1, 147), agregar(HOY, 1, 147))
  assert.deepEqual([e.compra[0].cantidad, e.compra[0].numeros], [1, [147]])
  const d = reducir(e, agregar(HOY, 1, 148))
  assert.deepEqual([d.compra[0].cantidad, d.compra[0].numeros], [2, [147, 148]])
  assert.deepEqual(reducir(d, { tipo: 'CANTIDAD', i: 0, cantidad: 1 }).compra[0].numeros, [147])
})

test('con una cualquiera ya en la compra, escanear la suya no la duplica si no hay más', () => {
  const unica = { ...HOY, hay: 1 }
  const e = con(agregar(unica), agregar(unica, 1, 147))
  assert.deepEqual([e.compra[0].cantidad, e.compra[0].numeros], [1, [147]])
})

test('lo que se manda al servidor: sin precios, y los números en su propia línea', () => {
  const e = con(agregar(HOY, 1, 147), agregar(HOY), agregar(WEB))
  assert.deepEqual(paraServidor(e).lineas, [
    { origen: 'SUCURSAL', clave: 'SUC-1', cantidad: 1, numeros: [147] }, { origen: 'SUCURSAL', clave: 'SUC-1', cantidad: 1 }, { origen: 'CATALOGO', clave: 'MANDARINA:1', cantidad: 1 },
  ])
  assert.doesNotMatch(JSON.stringify(paraServidor(e)), /precio|nombre":"Hoodie/)
})

test('cambiar la compra o la entrega borra la cotización', () => {
  const base = con(agregar(HOY), agregar(WEB), { tipo: 'COTIZADA', compra: { totalC: 6500, lineas: [] } })
  assert.ok(base.cot)
  for (const a of [{ tipo: 'CANTIDAD', i: 1, cantidad: 2 }, { tipo: 'QUITAR', i: 0 }, agregar(WEB), { tipo: 'ENTREGA', campo: 'tipo', valor: 'QUITO' }])
    assert.equal(reducir(base, a).cot, null, a.tipo)
  assert.ok(reducir(base, { tipo: 'CLIENTE', campo: 'nombre', valor: 'Ana' }).cot)
})

test('la cotización trae el precio de ahora; lo que falta se marca en su línea', () => {
  const e = con(agregar(HOY, 2), agregar(WEB), { tipo: 'COTIZADA', compra: { totalC: 9800, lineas: [{ clave: 'MANDARINA:1', unitarioC: 2800 }, { clave: 'SUC-1', unitarioC: 3500 }] } })
  assert.equal(e.compra[1].precioC, 2800)
  const f = reducir(e, { tipo: 'FALTAN', faltan: [{ clave: 'SUC-1', hay: 1 }, { clave: 'MANDARINA:1', hay: 0 }], error: 'Ya no queda' })
  assert.equal(f.paso, 'carrito')
  assert.equal(f.cot, null)
  assert.deepEqual(f.compra.map((l) => l.falta), [1, 0])
  const g = reducir(f, { tipo: 'CANTIDAD', i: 0, cantidad: 1 })
  assert.equal(g.compra[0].falta, undefined)
  assert.equal(g.compra[0].hay, 1)
})

test('☠️ reiniciar no deja NADA del cliente anterior', () => {
  const e = con(agregar(HOY), { tipo: 'CLIENTE', campo: 'nombre', valor: 'Ana' }, { tipo: 'CLIENTE', campo: 'cedula', valor: '1712345678' }, { tipo: 'ENTREGA', campo: 'direccion', valor: 'Av. Uno' },
    { tipo: 'FACTURA', valor: false }, { tipo: 'FORMA', valor: 'DEUNA' }, { tipo: 'BUSCAR', q: 'goku' }, { tipo: 'VENTA', venta: { id: 'x' } })
  assert.equal(e.paso, 'espera')
  assert.deepEqual(reducir(e, { tipo: 'REINICIAR' }), estadoInicial())
  assert.notEqual(estadoInicial().cliente, estadoInicial().cliente, 'cada vez uno nuevo')
  // Estando en la espera, los datos ya no hacen falta.
  assert.equal(JSON.stringify(e).includes('1712345678'), false)
})

test('las tallas, de chica a grande; el color se elige después', () => {
  assert.deepEqual(ordenarTallas(['XL', 'De 5 a 9 Años', 'S', '2XS', '10', '2XL', 'M']), ['De 5 a 9 Años', '10', '2XS', 'S', 'M', 'XL', '2XL'])
  const t = [{ talla: 'M', color: 'Negro', clave: 'a' }, { talla: 'S', color: 'Negro', clave: 'b' }, { talla: 'M', color: 'Rojo', clave: 'c' }]
  assert.deepEqual(tallasDe(t), [{ talla: 'S', opciones: [t[1]] }, { talla: 'M', opciones: [t[0], t[2]] }])
})

test('los datos del cliente no se guardan en el navegador ni van en la dirección', async () => {
  const { readFileSync, readdirSync } = await import('node:fs')
  const base = new URL('../components/mandi/', import.meta.url)
  const todo = readdirSync(base).map((f) => readFileSync(new URL(f, base), 'utf8')).join('\n')
  assert.doesNotMatch(todo, /localStorage|document\.title|pushState|replaceState/)
  for (const m of todo.match(/sessionStorage\.setItem\([^\n]*/g)) assert.match(m, /setItem\(CLAVE_ID, \w+\)/)
  for (const m of todo.match(/<input[\s\S]*?\/>/g)) assert.match(m, /autoComplete="off"/)
})
