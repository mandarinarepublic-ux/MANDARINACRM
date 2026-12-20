import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { gidDeVariante, productoDe, lugarDeFoto, terminoMandi, elegirPedidos, estadoMandi, tarjetaMandi, dichoMandi } from '../lib/mandi.js'

const src = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const HOY = new Date(2026, 11, 16)

test('el celular se busca igual con 0, sin 0 o con 593', () => {
  for (const q of ['0991234567', '991234567', '593991234567', '+593 99 123 4567', '099-123-4567'])
    assert.deepEqual(terminoMandi(q), { tipo: 'celular', termino: '991234567' }, q)
  assert.deepEqual(terminoMandi('7440'), { tipo: 'numero', termino: '7440' })
  assert.equal(terminoMandi('1712345678').tipo, 'documento')
  assert.equal(terminoMandi('man-and-7440').termino, 'MAN-AND-7440')
  assert.equal(terminoMandi('ab'), null)
})

test('un número corto trae SOLO ese pedido, no celulares que lo contienen', () => {
  const l = [{ PEDIDO_ID: 'MAN-AND-7001', ESTADO_PEDIDO: 'EN_FABRICA' }, { PEDIDO_ID: 'MAN-AND-7440', ESTADO_PEDIDO: 'COMPLETADO' }]
  assert.deepEqual(elegirPedidos(l, terminoMandi('7440')).map((p) => p.PEDIDO_ID), ['MAN-AND-7440'])
})

test('los abiertos van primero y los cancelados no salen por celular', () => {
  const l = [['A-B-3', 'COMPLETADO'], ['A-B-2', 'CANCELADO'], ['A-B-1', 'EN_FABRICA']].map(([PEDIDO_ID, ESTADO_PEDIDO]) => ({ PEDIDO_ID, ESTADO_PEDIDO }))
  assert.deepEqual(elegirPedidos(l, terminoMandi('0991234567')).map((p) => p.PEDIDO_ID), ['A-B-1', 'A-B-3'])
})

test('cerrado sin guía NO se anuncia como entregado', () => {
  const e = estadoMandi({ pedido: { estado_pedido: 'COMPLETADO' }, etapa: 4, ahora: HOY })
  assert.doesNotMatch(e.titulo + e.frase, /entregad/i)
  assert.match(e.frase, /Confirma/)
})

test('la fecha: futura, hoy, atrasada y vacía', () => {
  const f = (v) => estadoMandi({ pedido: { estado_pedido: 'EN_FABRICA', fecha_entrega_prometida: v }, etapa: 2, ahora: HOY }).frase
  assert.match(f('2026-12-21 00:00:00+00'), /lunes 21 de diciembre/)
  assert.match(f('2026-12-16T00:00:00+00:00'), /para hoy/)
  assert.match(f('2026-12-10'), /Confirma la fecha de entrega con el taller/)
  assert.doesNotMatch(f('2026-12-10'), /atras|tarde|vencid|10 de diciembre|era el/i) // el cliente lo oye
  assert.match(f(null), /No tiene fecha/)
})

test('la tarjeta no lleva cédula, dirección ni celular completo', () => {
  const t = tarjetaMandi({
    pedido: { pedido_id: 'MAN-AND-1', tienda_id: 'MANDARINA', estado_pedido: 'DESPACHO', estado_pago: 'ABONO', monto_total: 50, monto_abonado: 25 },
    items: [{ producto_nombre: 'Hoodie', cantidad: 1, foto_pecho_url: 'javascript:x' }],
    cliente: { nombre: 'Ana Paz', cedula: '1712345678', celular: '0991234567', direccion: 'Calle 1' }, guia: null, etapa: 2, ahora: HOY,
  })
  assert.doesNotMatch(JSON.stringify(t), /1712345678|991234567|Calle 1|javascript/)
  assert.equal(t.saldo, 25)
  assert.doesNotMatch(dichoMandi([t]), /25|Paz/)
})

test('salen todas las fotos de la prenda, con su lugar y sin repetir', () => {
  const t = tarjetaMandi({
    pedido: { pedido_id: 'MAN-AND-1', estado_pedido: 'DESPACHO' }, cliente: null, guia: null, etapa: 2, ahora: HOY,
    items: [
      { foto_pecho_url: 'https://a/1.jpg', foto_espalda_url: 'https://a/2.jpg', foto_manga_d_url: 'https://a/1.jpg', foto_manga_i_url: 'javascript:x' },
      { foto_espalda_url: 'https://a/3.jpg' }, {},
    ],
  })
  assert.deepEqual(t.prendas.map((i) => i.fotos), [
    [{ url: 'https://a/1.jpg', lugar: 'Pecho' }, { url: 'https://a/2.jpg', lugar: 'Espalda' }],
    [{ url: 'https://a/3.jpg', lugar: 'Espalda' }], [],
  ])
  assert.deepEqual(t.prendas.map((i) => i.foto), ['https://a/1.jpg', 'https://a/3.jpg', '']) // pantallas abiertas desde antes
})

test('las fotos de la tienda van después de las del pedido, sin repetir', () => {
  const t = tarjetaMandi({
    pedido: { pedido_id: 'MAN-AND-1', estado_pedido: 'DESPACHO' }, cliente: null, guia: null, etapa: 2, ahora: HOY,
    items: [{ foto_pecho_url: 'https://cdn.shopify.com/files/a.png?v=1&width=1200', galeria: [
      { url: 'https://cdn.shopify.com/files/a.png?v=2', alt: '' }, { url: 'https://cdn.shopify.com/files/b-espalda.png', alt: '' },
      { url: 'javascript:x' }, { url: 'https://cdn.shopify.com/files/c.png', alt: 'vista 3' }] }],
  })
  assert.deepEqual(t.prendas[0].fotos.map((f) => [f.lugar, Boolean(f.tienda)]), [['Pecho', false], ['Espalda', true], ['Foto 2', true]])
})

test('☠️ una prenda personalizada NO toma fotos de un producto genérico', () => {
  const cat = [
    { id: '1', title: 'Hoodie Personalizado', image: 'https://cdn.shopify.com/f/p.jpg' },
    { id: '2', title: 'Hoodie Batman', image: 'https://cdn.shopify.com/f/b.jpg?v=1' },
    { id: '3', title: 'Doble', image: 'https://cdn.shopify.com/f/x.jpg' }, { id: '4', title: 'Doble', image: 'https://cdn.shopify.com/f/x.jpg' },
  ]
  assert.equal(productoDe({ producto_nombre: 'Hoodie Personalizado' }, cat), null)
  assert.equal(productoDe({ producto_nombre: 'Buzo personalizado', foto_pecho_url: 'https://cdn.shopify.com/f/b.jpg' }, cat), null)
  assert.equal(productoDe({ producto_nombre: 'Hoodie Batman' }, cat).id, '2')
  assert.equal(productoDe({ producto_nombre: 'HOODIE', foto_pecho_url: 'https://cdn.shopify.com/f/b.jpg?v=9&width=1200' }, cat).id, '2')
  assert.equal(productoDe({ producto_nombre: 'Doble' }, cat), null) // hay duda: ninguno
  assert.equal(productoDe({ producto_nombre: 'HOODIE' }, cat), null)
})

test('el enlace al producto llega como variante o como producto_talla', () => {
  assert.equal(gidDeVariante('42489448562821'), 'gid://shopify/ProductVariant/42489448562821')
  assert.equal(gidDeVariante('7370619093125_Azul petróleo / L'), 'gid://shopify/Product/7370619093125')
  for (const v of ['', null, 'Hoodie_L']) assert.equal(gidDeVariante(v), '')
})

test('frente o espalda solo cuando la foto lo dice', () => {
  assert.equal(lugarDeFoto('Vista posterior del Hoodie Absolute Batman', 'x.jpg'), 'Espalda')
  assert.equal(lugarDeFoto('', 'https://a/ind-kith-r557-frente.jpg?v=1'), 'Frente')
  assert.equal(lugarDeFoto('Dr. Doom crema - frente y espalda', 'x.png'), '')
  assert.equal(lugarDeFoto('Hoodie vino frente al templo', 'x.png'), '')
  assert.equal(lugarDeFoto('Hoodie Minecraft - vista 2', 'background.png'), '')
})

test('varios clientes: pide elegir; ninguno: lo dice', () => {
  assert.match(dichoMandi([{ cliente: 'Ana' }, { cliente: 'Luis' }]), /Elige/)
  assert.match(dichoMandi([]), /No encontré/)
})

test('/mandi exige sesión, la API sale de la cookie y solo lee', () => {
  assert.match(src('middleware.js'), /matcher:.*'\/mandi'/)
  assert.doesNotMatch(src('middleware.js').match(/RUTAS_PUBLICAS\s*=\s*\[([\s\S]*?)\n\]/)[1], /'\/api\/mandi'/)
  assert.match(src('app/api/mandi/route.js'), /usuarioDeSesion/)
  assert.doesNotMatch(src('lib/db/mandi.js'), /\.(insert|update|upsert|delete|rpc)\(/)
})

test('al abrir renueva la sesión del CRM', () => {
  assert.match(src('app/mandi/page.js'), /fetch\('\/api\/auth\/yo'/)
})

test('se instala con su propio nombre e íconos', () => {
  // ☠️ No llamarlo /mandi.json: el matcher '/mandi' de Next también atrapa '.json' y pediría sesión.
  assert.match(src('app/mandi/layout.js'), /manifest: '\/manifest-mandi\.json'/)
  const m = JSON.parse(src('public/manifest-mandi.json'))
  assert.equal(m.start_url, '/mandi'); assert.equal(m.display, 'standalone')
  for (const i of m.icons) assert.ok(readFileSync(new URL('../public' + i.src, import.meta.url)).length > 1000, i.src)
})

test('entiende la frase completa, como la dicta la gente', () => {
  const casos = {
    'quiero saber si hay algún pedido de RODRIGO CASTILLO': ['nombre', 'RODRIGO CASTILLO'],
    '¿Quiero saber si Rodrigo Castillo tiene algún pedido?': ['nombre', 'Rodrigo Castillo'],
    'Hola Mandi, busca el pedido a nombre de María de la Torre, por favor.': ['nombre', 'María de la Torre'],
    'cómo va el pedido del señor Juan Del Pozo': ['nombre', 'Juan Del Pozo'],
    'el celular del cliente es 099 123 4567': ['celular', '991234567'],
    'en qué va el pedido número 7440 de Rodrigo': ['numero', '7440'],
    'busca el man-and-7440 por favor': ['pedido', 'MAN-AND-7440'],
    'Rosa de la Cruz': ['nombre', 'Rosa de la Cruz'],
    'Comercial S.A.': ['nombre', 'Comercial S.A'],
  }
  for (const [q, [tipo, termino]] of Object.entries(casos)) assert.deepEqual(terminoMandi(q), { tipo, termino }, q)
  assert.equal(terminoMandi('quiero saber cómo va mi pedido'), null)
})

test('un número dictado llega de muchas formas y siempre es el mismo pedido', () => {
  for (const q of [
    '7133', '71 33', '71:33', '7,133', '7.133', 'quiero saber del pedido 71:33',
    'siete mil ciento treinta y tres', 'siete uno tres tres', 'setenta y uno treinta y tres',
    '7 mil 133', '¿Cómo va el pedido siete mil ciento treinta y tres, por favor?',
  ]) assert.deepEqual(terminoMandi(q), { tipo: 'numero', termino: '7133' }, q)
  assert.equal(terminoMandi('siete mil siete').termino, '7007')
  assert.equal(terminoMandi('siete mil quinientos dieciséis').termino, '7516')
  assert.equal(terminoMandi('cero nueve nueve uno dos tres cuatro cinco seis siete').termino, '991234567')
  // Un número suelto dentro de un nombre no lo convierte en pedido.
  assert.deepEqual(terminoMandi('hay un pedido de Ana Siete'), { tipo: 'nombre', termino: 'Ana Siete' })
  assert.match(dichoMandi([], 'Ana Siete'), /«Ana Siete»/)
})
