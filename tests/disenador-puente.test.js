import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { leerCompra, paraRepetir } from '../lib/ventaTienda/entrada.js'
import { PRENDAS } from '../lib/ventaTienda/personalizado.js'
import { itemsDeVenta } from '../lib/ventaTienda/estados.js'
import { lineasConPrecio } from '../lib/ventaTienda/catalogo.js'
import { calcularCompra } from '../lib/ventaTienda/precios.js'
import { reducir, estadoInicial, paraServidor } from '../lib/ventaTienda/reductor.js'
import { puedeAutoservicio } from '../lib/rutasAutoservicio.js'

const lee = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')
const puente = lee('../public/disenador/puente.js')
const U = (n) => `https://res.cloudinary.com/drhr3chde/image/upload/v1/mandarina-pro/tienda/${n}.jpg`
const linea = (x = {}) => ({
  origen: 'PERSONALIZADO', clave: 'abcde12345-M', cantidad: 1, prenda: 'hoodie-regular', talla: 'M', color: 'Negro', huella: 'h1',
  diseno: [{ vista: 'frente', tecnica: 'estampado', tipo: 'imagen', cm: 20 }],
  detalle: 'Hoodie corte regular\n• Pecho · 20 cm', notas: ['Pecho: revisar que no quede fondo'],
  fotos: { fotoPecho: U('a'), fotoEspalda: U('b') }, originales: [{ lados: 'Pecho', url: U('c') }], ...x,
})
const compra = (...l) => leerCompra({ lineas: l, entrega: { tipo: 'RETIRO' } })

test('Nueva Venta recibe lo mismo de siempre; lo nuevo va solo con modo=cliente', () => {
  const r = puente.slice(puente.indexOf('async function recoger'), puente.indexOf('// La X sobre el diseño'))
  for (const c of ['nombre:', 'color:', 'area:', 'detalle:', 'fotos:', 'archivos:', 'notas:']) assert.ok(r.includes(c), c)
  assert.match(puente, /var CLIENTE = \/\[\?&\]modo=cliente/)
  assert.match(r, /if \(CLIENTE\) Object\.assign\(d, \{/)
  assert.match(puente, /e\.origin !== location\.origin \|\| e\.source !== parent/, 'solo el CRM le pasa fotos')
  assert.doesNotMatch(lee('../components/pedido/DisenadorPrenda.js'), /modo=cliente/)
})
test('la tablet solo ofrece lo que tiene precio, y sale de la tabla', () => {
  assert.match(lee('../components/mandi/Personalizado.js'), /prendas=\$\{Object\.keys\(PRENDAS\)\.join\(','\)\}/)
  for (const k of Object.keys(PRENDAS)) assert.ok(PRENDAS[k].nombre && PRENDAS[k].tipo, k)
  // Los tipos que ya conoce el CRM: los mismos que pone Nueva Venta.
  for (const [k, p] of Object.entries(PRENDAS)) assert.match(puente, new RegExp(`'?${k}'?: '${p.tipo}'`))
})
test('el botón de mascota dice el precio y hasta qué tamaño vale', () => {
  assert.match(lee('../components/mandi/Personalizado.js'), /mascota=\$\{MASCOTA_C \/ 100\}&hasta=\$\{MASCOTA_HASTA\}/)
  assert.match(puente, /o\.crmMascota && hasta && Number\(r\.value\) > hasta/)
})
test('entra limpio: el nombre, el área y el precio los pone el servidor', () => {
  const r = compra(linea({ precioC: 1, nombre: 'Otro', area: 'BORDADO', foto: 'https://malo.com/x.png' }))
  assert.ok(!r.error, r.error)
  const l = r.lineas[0]
  assert.deepEqual([l.precioC, l.nombre, l.area, l.foto], [undefined, undefined, undefined, undefined])
  const { lineas } = lineasConPrecio(r.lineas, { sucursal: new Map(), variantes: new Map() })
  assert.equal(lineas[0].nombre, 'Hoodie personalizado')
  assert.equal(lineas[0].foto, U('a'))
  assert.equal(calcularCompra({ lineas, entrega: 'RETIRO' }).totalC, 2000)
})
test('lo que no cuadra no pasa', () => {
  for (const [que, x] of Object.entries({
    'la clave no es de esa talla': { talla: 'L' },
    'clave rara': { clave: '../../x-M' },
    'prenda sin precio': { prenda: 'jogger-elastico' },
    'no cabe': { diseno: [{ vista: 'frente', tecnica: 'estampado', tipo: 'imagen', cm: 40 }] },
    'sin diseño': { diseno: [] },
    'foto de afuera': { fotos: { fotoPecho: 'https://malo.com/a.jpg' } },
    'original de afuera': { originales: [{ lados: '', url: 'https://malo.com/a.jpg' }] },
    'con sticker': { numeros: [1] },
  })) assert.ok(compra(linea(x)).error, que)
  const d = compra(linea({ detalle: 'Hoodie\n📎 Imagen 1: https://malo.com/a.jpg\nver https://malo.com', color: 'x'.repeat(500) })).lineas[0]
  assert.equal(d.detalle, 'Hoodie')
  assert.ok(d.color.length <= 200)
  assert.ok(!compra(linea({ fotos: undefined, originales: undefined })).error, 'para cotizar no hacen falta las fotos')
})
test('llega al taller como en Nueva Venta, y la mascota se dice', () => {
  const r = compra(linea({ diseno: [{ vista: 'frente', tecnica: 'bordado', tipo: 'imagen', cm: 12, mascota: true }, { vista: 'espalda', tecnica: 'estampado', tipo: 'imagen', cm: 29 }] }))
  const { lineas } = lineasConPrecio(r.lineas, { sucursal: new Map(), variantes: new Map() })
  const i = itemsDeVenta(calcularCompra({ lineas, entrega: 'RETIRO' }))[0]
  assert.equal(i.productoNombre, 'HOODIE')
  assert.equal(i.area, 'ESTAMPADO + BORDADO')
  assert.equal(i.esPersonalizado, true)
  assert.equal(i.subestado, 'SOLICITADO')
  assert.deepEqual([i.fotoPecho, i.fotoEspalda, i.fotoMangaD], [U('a'), U('b'), ''])
  assert.match(i.detalle, /^BORDADO DE MASCOTA O FOTO: Frente 12 cm\nHoodie/)
  assert.match(i.detalle, /📎 Imagen 1 \(Pecho\): https:/)
  assert.equal(i.precioUnit, 30)
})
test('una compra guardada se vuelve a abrir con su diseño', () => {
  const { lineas } = lineasConPrecio(compra(linea()).lineas, { sucursal: new Map(), variantes: new Map() })
  const otra = compra(...lineas.map(paraRepetir))
  assert.ok(!otra.error, otra.error)
  assert.deepEqual(otra.lineas[0].fotos, linea().fotos)
  assert.deepEqual(paraRepetir({ origen: 'SUCURSAL', clave: 'S1', cantidad: 1, numeros: [4], nombre: 'x' }), { origen: 'SUCURSAL', clave: 'S1', cantidad: 1 })
})
test('en la tablet: varias tallas a la vez, y el precio baja solo al sumar', () => {
  const l = (talla, cantidad) => ({ ...linea(), clave: `abcde12345-${talla}`, talla, cantidad, nombre: 'Hoodie personalizado' })
  let e = reducir(estadoInicial(), { tipo: 'AGREGAR_DISENO', lineas: [l('S', 1)] })
  assert.deepEqual([e.paso, e.compra[0].precioC], ['carrito', 2000])
  e = reducir(e, { tipo: 'CANTIDAD', i: 0, cantidad: 2 })
  assert.equal(e.compra[0].precioC, 1800)
  e = reducir(e, { tipo: 'AGREGAR_DISENO', lineas: [l('M', 4)] })
  assert.deepEqual(e.compra.map((x) => x.precioC), [1700, 1700])
  e = reducir(e, { tipo: 'QUITAR', i: 1 })
  assert.deepEqual(e.compra.map((x) => x.precioC), [1800])
  const p = paraServidor(e, { abcde12345: { fotos: { fotoPecho: U('z') }, originales: [] } })
  assert.equal(p.lineas[0].fotos.fotoPecho, U('z'))
  assert.equal(p.lineas[0].precioC, undefined)
  assert.ok(!leerCompra(p).error)
})
test('la tablet no entra a las subidas del personal', () => {
  assert.ok(!puedeAutoservicio('POST', '/api/upload'))
  assert.ok(!puedeAutoservicio('POST', '/api/upload-sign'))
  assert.ok(puedeAutoservicio('POST', '/api/mandi/venta/diseno'))
  assert.match(lee('../app/api/mandi/venta/diseno/route.js'), /rutaTablet\(/)
  assert.match(lee('../app/api/mandi/venta/route.js'), /fotos\?\.fotoPecho/, 'sin la imagen final no hay pedido')
})
