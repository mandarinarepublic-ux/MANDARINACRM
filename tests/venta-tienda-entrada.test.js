import { test } from 'node:test'
import assert from 'node:assert/strict'
import { leerCompra, leerCliente, ventaPublica } from '../lib/ventaTienda/entrada.js'
import { esParaLaTienda, prendasDeHoy, modelosDe, tallasDeModelo, lineasConPrecio } from '../lib/ventaTienda/catalogo.js'
import { motivoTope } from '../lib/ventaTienda/topes.js'

const hoy = (x = {}) => ({ origen: 'SUCURSAL', clave: 'SUC-1', cantidad: 1, ...x })
const web = (x = {}) => ({ origen: 'CATALOGO', clave: 'MANDARINA:43701494284381', cantidad: 1, ...x })
const compra = (...lineas) => leerCompra({ lineas, entrega: { tipo: 'RETIRO' } })

test('☠️ el precio y el nombre que mande la tablet se ignoran', () => {
  const r = compra(web({ precio: 1, precioC: 1, unitarioC: 1, nombre: 'Gratis' }))
  assert.deepEqual(r, { lineas: [{ origen: 'CATALOGO', clave: 'MANDARINA:43701494284381', cantidad: 1 }], entrega: 'RETIRO' })
})

test('compras que no se aceptan', () => {
  assert.match(compra().error, /vacía/)
  assert.match(leerCompra(null).error, /vacía/)
  assert.match(compra(...Array.from({ length: 31 }, (_, i) => hoy({ clave: 'S' + i }))).error, /30/)
  for (const mala of [hoy({ cantidad: 0 }), hoy({ cantidad: 1.5 }), hoy({ cantidad: 51 }), hoy({ clave: '' }), hoy({ origen: 'X' }),
    web({ clave: '123' }), web({ clave: 'YAW:43701494284381' }), web({ numeros: [1] }), null]) assert.ok(compra(mala).error, JSON.stringify(mala))
  assert.ok(leerCompra({ lineas: [hoy()], entrega: { tipo: 'LUNA' } }).error)
  assert.match(compra(hoy({ cantidad: 12 }), hoy({ clave: 'SUC-2', cantidad: 9 })).error, /20/, 'nadie vacía la tienda desde la tablet')
  assert.ok(compra(hoy({ cantidad: 20 }), web({ cantidad: 30 })).lineas)
})

test('la misma prenda dos veces es una línea, con sus números', () => {
  assert.deepEqual(compra(web(), web({ cantidad: 2 })).lineas, [web({ cantidad: 3 })])
  assert.deepEqual(compra(hoy({ numeros: [147] }), hoy({ numeros: ['0148'] })).lineas, [hoy({ cantidad: 2, numeros: [147, 148] })])
  // Una escogida por número y otra cualquiera: dos líneas, porque la base exige tantos números como prendas.
  assert.deepEqual(compra(hoy({ numeros: [147] }), hoy()).lineas, [hoy({ numeros: [147] }), hoy()])
  assert.ok(compra(web({ cantidad: 30 }), web({ cantidad: 30 })).error)
  assert.match(compra(hoy({ numeros: [147] }), hoy({ clave: 'SUC-2', numeros: [147] })).error, /0147/)
  assert.ok(compra(hoy({ cantidad: 2, numeros: [147] })).error)
})

const DATOS = { nombre: '  Ana   Pérez ', cedula: '1712345678', celular: '0991234567', email: 'ANA@x.com' }
const datos = (cliente, entrega = { tipo: 'RETIRO' }, factura = true) => leerCliente({ cliente: { ...DATOS, ...cliente }, entrega }, { factura })

test('los datos del cliente, con las reglas de la web', () => {
  const r = datos({})
  assert.deepEqual(r.cliente, { nombre: 'Ana Pérez', cedula: '1712345678', celular: '0991234567', email: 'ana@x.com' })
  assert.deepEqual(r.entrega, { tipo: 'RETIRO', ciudad: '', direccion: '' })
  assert.deepEqual(Object.keys(datos({ nombre: 'Ana', cedula: '12', celular: '123', email: 'x' }).errores).sort(), ['cedula', 'celular', 'email', 'nombre'])
  assert.ok(datos({ nombre: 'Comercial', cedula: '1712345678001' }).cliente, 'una empresa puede tener un solo nombre')
})

test('el correo es obligatorio solo con factura', () => {
  assert.ok(datos({ email: '' }).errores.email)
  assert.equal(datos({ email: '' }, undefined, false).cliente.email, '')
  assert.ok(datos({ email: 'malo' }, undefined, false).errores.email, 'si lo escribe, que sirva')
})

test('con envío hacen falta ciudad y dirección; el de Quito es a Quito', () => {
  assert.deepEqual(Object.keys(datos({}, { tipo: 'RESTO' }).errores).sort(), ['ciudad', 'direccion'])
  assert.deepEqual(datos({}, { tipo: 'QUITO', ciudad: 'Loja', direccion: 'Av. Uno 123' }).entrega, { tipo: 'QUITO', ciudad: 'Quito', direccion: 'Av. Uno 123' })
  assert.ok(datos({}, { tipo: 'RESTO', ciudad: 'quito', direccion: 'Av. Uno 123' }).errores.ciudad, 'a Quito vale $3, no $5')
})

test('☠️ la venta que vuelve a la tablet va sin cédula, dirección ni correo', () => {
  const v = ventaPublica({ id: 'a', estado: 'ESPERA_PAGO', forma: 'EFECTIVO', modo_pago: 'TOTAL', turno: 3, pedido_id: null, total_c: 2000, esperado_c: 2000,
    cliente: { ...DATOS, celular: '0991234567' }, entrega: { tipo: 'RESTO', ciudad: 'Loja', direccion: 'Av. Uno' },
    compra: { lineas: [{ nombre: 'Hoodie', talla: 'M', color: '', cantidad: 1, subtotalC: 2000, foto: '' }] } })
  const s = JSON.stringify(v)
  for (const dato of ['1712345678', '0991234567', 'Av. Uno', 'Loja', 'Pérez', '@']) assert.equal(s.includes(dato), false, dato)
  assert.equal(v.celular, '··· 4567')
  assert.equal(v.turno, 3)
})

test('de IND solo ropa; nada personalizado, packs ni membresías', () => {
  for (const t of ['Hoodie Venom', 'Crewneck Snoopy', 'Jogger IND Negro', 'Conjunto "Essential"', 'Pijama Reptar 2 Piezas', 'Tee "Cardio"', 'Chaqueta Varsity Goku',
    'Hoodie Snoopy\'s "Book Club" Crema', 'Hoodie "Utility Pack"', 'Buzo Navidad Reno con Gorro', 'Chaqueta Varsity IND Lovers Club Bordada'])
    assert.equal(esParaLaTienda(t, 'INDSTORE'), true, t)
  for (const t of ['Afnan 9PM Perfume 100 ml', 'Billetera Tommy', 'Gorra McLaren', 'Llavero de Cuero', 'Pack Empresa: 12 Hoodies con tu Logo',
    'Club IND: un hoodie nuevo cada mes – Membresía', 'Kit Arma tu prenda · Full', 'Set Personalizado "Antes de Nosotros"', 'Chaqueta Varsity Fundador',
    'Conjunto Sudadera para Mí y Mi Mascota', 'Abrazo a Casa: hoodie Fundador', 'Co-diseñador IND: diseña un hoodie que saldrá a la venta', 'Medias Diablada', 'Set "Vínculo" - Crewneck & Pet Hoodie', 'Collar de Acero Dije Gorra', 'Hoodie para Perro "Brujita"', 'Hoodie para Mascota "Abajo"', 'Camiseta Fundador – Club Fundador IND 2026'])
    assert.equal(esParaLaTienda(t, 'INDSTORE'), false, t)
  assert.equal(esParaLaTienda('Gorra Lilo y Stitch', 'MANDARINA'), true)
  assert.equal(esParaLaTienda('Pijama Personalizada con tu Diseño', 'MANDARINA'), false)
  assert.equal(esParaLaTienda('Hoodie', 'YAW'), false)
})

const fila = (x) => ({ ID: 'SUC-1', NOMBRE: 'Hoodie Goku', TIENDA: 'Mandarina', PRECIO: 35, TALLA: 'M', COLOR: 'Negro', STOCK: 2, FOTO_URL: 'https://x/a.jpg', ACTIVO: 'TRUE', CON_STICKER: true, ...x })

test('Llévatelo hoy: solo con sticker, con precio y con stock; una ficha con sus tallas', () => {
  const r = prendasDeHoy([fila(), fila({ ID: 'SUC-2', TALLA: 'L', STOCK: 1 }), fila({ ID: 'SUC-3', PRECIO: 0 }), fila({ ID: 'SUC-4', STOCK: 0 }),
    fila({ ID: 'SUC-5', CON_STICKER: false }), fila({ ID: 'SUC-6', ACTIVO: 'FALSE' }), fila({ ID: 'SUC-7', PRECIO: 30 })])
  assert.equal(r.length, 2, 'otro precio es otra ficha')
  assert.deepEqual(r[0], { clave: 'SUC-1', nombre: 'Hoodie Goku', color: 'Negro', foto: 'https://x/a.jpg', precioC: 3500,
    tallas: [{ clave: 'SUC-1', talla: 'M', hay: 2 }, { clave: 'SUC-2', talla: 'L', hay: 1 }] })
})

test('Modelos disponibles: la lista sin los de $0', () => {
  const p = (x) => ({ id: '79', title: 'Hoodie Goku', price: '35.00', image: 'https://x/b.jpg', tienda: 'MANDARINA', ...x })
  assert.deepEqual(modelosDe([p(), p({ id: '80', price: '0' }), p({ id: '81', title: 'Perfume X', tienda: 'INDSTORE' })]),
    [{ clave: 'MANDARINA:79', nombre: 'Hoodie Goku', foto: 'https://x/b.jpg', precioC: 3500 }])
})

const variante = (x) => ({ id: 'gid://shopify/ProductVariant/43701494284381', title: 'M / Negro', price: '35.00', availableForSale: true,
  selectedOptions: [{ name: 'Talla', value: 'M' }, { name: 'Color', value: 'Negro' }], image: null,
  product: { title: 'Hoodie Goku', status: 'ACTIVE', publishedAt: '2026-01-01', featuredImage: { url: 'https://x/c.jpg' } }, ...x })

test('las tallas de un modelo: solo lo que la web vende; un combo muestra las dos tallas', () => {
  const r = tallasDeModelo('MANDARINA', [variante(), variante({ id: 'gid://shopify/ProductVariant/2', availableForSale: false })])
  assert.deepEqual(r, [{ clave: 'MANDARINA:43701494284381', talla: 'M', color: 'Negro', precioC: 3500, foto: '' }])
  const combo = variante({ title: 'XS / L', selectedOptions: [{ name: 'Talla Goku', value: 'XS' }, { name: 'Talla Vegeta', value: 'L' }] })
  assert.deepEqual(tallasDeModelo('MANDARINA', [combo]).map((t) => [t.talla, t.color]), [['XS / L', '']])
})

test('☠️ cada línea sale con el precio de la base o de Shopify; lo que ya no se vende se dice', () => {
  const sucursal = new Map([['SUC-1', fila()]])
  const variantes = new Map([['MANDARINA:43701494284381', variante()]])
  const r = lineasConPrecio([hoy(), web({ cantidad: 2 })], { sucursal, variantes })
  assert.deepEqual(r.lineas.map((l) => [l.origen, l.nombre, l.talla, l.color, l.cantidad, l.precioC, l.foto]),
    [['SUCURSAL', 'Hoodie Goku', 'M', 'Negro', 1, 3500, 'https://x/a.jpg'], ['CATALOGO', 'Hoodie Goku', 'M', 'Negro', 2, 3500, 'https://x/c.jpg']])
  assert.equal(r.lineas[1].variantId, '43701494284381')
  const faltan = (ls, s = sucursal, v = variantes) => lineasConPrecio(ls, { sucursal: s, variantes: v }).faltan
  assert.deepEqual(faltan([hoy({ cantidad: 3 })]), [{ clave: 'SUC-1', hay: 2 }])
  assert.deepEqual(faltan([hoy({ cantidad: 2, numeros: [1, 2] }), hoy()]), [{ clave: 'SUC-1', hay: 2 }], 'dos líneas de la misma prenda se suman')
  assert.deepEqual(faltan([hoy({ clave: 'NO' })]), [{ clave: 'NO', hay: 0 }])
  assert.deepEqual(faltan([web()], sucursal, new Map()), [{ clave: 'MANDARINA:43701494284381', hay: 0 }])
  for (const product of [{ ...variante().product, status: 'DRAFT' }, { ...variante().product, publishedAt: null }, { ...variante().product, title: 'Hoodie Personalizado' }])
    assert.equal(faltan([web()], sucursal, new Map([['MANDARINA:43701494284381', variante({ product })]])).length, 1)
})

test('topes: 5 sin pagar por celular al día y 30 por hora', () => {
  assert.equal(motivoTope({ porCelular: 4, porHora: 29 }), null)
  assert.match(motivoTope({ porCelular: 5, porHora: 0 }), /celular/)
  assert.match(motivoTope({ porCelular: 0, porHora: 30 }), /muchas/)
})

test('las rutas: solo la tablet, y nada se vende con la venta apagada', async () => {
  const { readFileSync } = await import('node:fs')
  const leer = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
  const r = leer('lib/ventaTienda/ruta.js')
  assert.match(r, /await usuarioTienda\(\)/)
  for (const p of ['catalogo/', 'cotizar/', '', '[id]/']) {
    const s = leer(`app/api/mandi/venta/${p}route.js`)
    for (const m of s.match(/export const (GET|POST|PATCH) = .*/g)) assert.match(m, /= rutaTablet\(/)
  }
  for (const p of ['cotizar/', '']) assert.doesNotMatch(leer(`app/api/mandi/venta/${p}route.js`), /apagada/)
  const c = leer('app/api/mandi/venta/route.js')
  assert.ok(c.indexOf('ventaDeTablet(body.id)') < c.indexOf('leerCompra(body)'), 'repetir una compra no la vuelve a validar ni a contar')
  assert.match(c, /body\.totalC !== compra\.totalC/)
})
