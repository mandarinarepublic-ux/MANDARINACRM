// Las tres hojas del pedido (cliente / despacho / confección): qué lleva cada una.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  fotosCliente, porColor, paginarDespacho, medidaEtiqueta, direccionCorta, enlaceMapa, retiroDe, detalleRetiro,
  retiraEnOtroLugar, avisoColorPendiente, limpiarInstrucciones, MAX_INSTRUCCIONES, pagoDe, recorte, frase, nombresDe,
  pasoDe, renglones,
} from '../lib/hojasPedido.js'
import { paginarItems, ladoFotoConf, altoItemConf, altoInstrucciones, ALTO_UTIL_CONF } from '../lib/paginarItems.js'

const lee = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')
const prenda = (i, x = {}) => ({ PRODUCTO_NOMBRE: `Diseño ${i}`, COLOR: 'Negro', TALLA: 'M', CANTIDAD: 1, FOTO_PECHO_URL: `https://x/${i}.jpg`, ...x })
const n = (k, x) => Array.from({ length: k }, (_, i) => prenda(i, x))
const forma = (items) => fotosCliente(items).map((p) => p.modo || `${p.tipo}${p.columnas || ''}`).join(' ')
const dir = (DIRECCION_TEXTO, x = {}) => ({ DIRECCION_TEXTO, ...x })

test('las fotos del cliente se dividen según cuántos diseños tiene', () => {
  assert.equal(forma(n(1)), 'detalle')
  assert.equal(forma(n(2)), 'fila')
  assert.equal(forma(n(3)), 'fila')
  assert.equal(forma(n(4)), 'aparte cuadricula2')
  assert.equal(forma(n(6)), 'aparte cuadricula2')
  assert.equal(forma(n(7)), 'aparte cuadricula3')
  assert.equal(forma(n(12)), 'aparte cuadricula3')
  assert.equal(forma(n(21)), 'aparte cuadricula3 cuadricula3')
})

test('ninguna prenda se pierde entre fotos y las cantidades cuadran', () => {
  for (let k = 4; k <= 40; k++) {
    const items = n(k)
    const vistos = fotosCliente(items).filter((p) => p.tipo === 'cuadricula').flatMap((p) => p.prendas)
    assert.equal(vistos.length, k)
  }
  const dobles = fotosCliente([prenda(1), prenda(1), prenda(2, { CANTIDAD: 3 })])
  assert.deepEqual(dobles[0].prendas.map((p) => p.item.CANTIDAD), [2, 3])
})

test('el mismo diseño en muchas tallas va agrupado; con un nombre por prenda, no', () => {
  const tallas = ['L', 'M', '10', 'S', '2XL', '8', 'XS', 'XL']
  const mismo = tallas.map((TALLA) => prenda(0, { TALLA }))
  assert.equal(forma(mismo), 'aparte agrupada')
  assert.deepEqual(porColor(mismo)[0].tallas.map((t) => t.talla), ['XS', 'S', 'M', 'L', 'XL', '2XL', '8', '10'])
  assert.equal(porColor([prenda(0, { COLOR: 'V.erde pino' }), prenda(0, { COLOR: 'VERDE  PINO ' })]).length, 1)
  assert.equal(forma(mismo.map((p, i) => ({ ...p, DETALLE_PERSONALIZADO: `Nombre ${i}` }))), 'aparte cuadricula3')
  assert.equal(forma(mismo.map((p) => ({ ...p, FOTO_PECHO_URL: '' }))), 'aparte cuadricula3')
})

test('el envío cobrado como línea no es una prenda', () => {
  assert.equal(forma([prenda(1), prenda(2, { PRODUCTO_NOMBRE: 'ENVIO' })]), 'detalle')
  assert.equal(paginarDespacho([prenda(1), prenda(2, { PRODUCTO_NOMBRE: 'ENVÍO' })])[0].lineas.length, 1)
})

test('el nombre de cada prenda distingue, sin mostrarle al cliente texto de fábrica', () => {
  const h = (d) => prenda(1, { PRODUCTO_NOMBRE: 'HOODIE', DETALLE_PERSONALIZADO: d })
  assert.deepEqual(nombresDe([h('1. ANA - Hoodie rojo'), h('2. LUIS - Hoodie azul')]).map((x) => x.nombre), ['1. Ana', '2. Luis'])
  assert.deepEqual(nombresDe([h('CONFECCIÓN FRENTE'), h('CONFECCIÓN ESPALDA')]).map((x) => x.nombre), ['HOODIE', 'HOODIE'])
})

test('despacho: no pierde prendas y las hojas son consecutivas', () => {
  for (let k = 0; k <= 45; k++) {
    for (const ins of ['', 'Empacar para regalo']) {
      const hojas = paginarDespacho(n(k), ins)
      assert.equal(hojas.flatMap((h) => h.lineas).length, k)
      let esperado = 0
      for (const h of hojas) { assert.equal(h.offset, esperado); esperado += h.lineas.length }
    }
  }
  assert.equal(paginarDespacho(n(8)).length, 1)
  assert.equal(paginarDespacho(n(6), 'Empacar para regalo').length, 1)
  assert.equal(paginarDespacho(n(21)).length, 2)
})

test('la dirección larga achica la promoción, nunca se corta', () => {
  assert.equal(medidaEtiqueta({ nombre: 'Ana Pérez', direccion: 'Calle A y B', hayMapa: false }).franja, 'normal')
  const larga = medidaEtiqueta({ nombre: 'Ana Pérez', direccion: 'palabra '.repeat(38), hayMapa: true })
  assert.equal(larga.franja, 'chica')
  assert.ok(larga.dirPx >= 14)
  assert.equal(medidaEtiqueta({ nombre: 'YAW', direccion: 'x', promo: false }).franja, '')
  assert.equal(renglones('uno dos tres', 60, 10, 1), 3)
})

test('dirección: plantilla en pocas líneas, sin el enlace y sin perder texto', () => {
  assert.equal(direccionCorta(dir('Calle principal: A\nCalle secundaria: B\nLugar de referencia: C')), 'A y B\nRef: C')
  assert.equal(direccionCorta(dir('Calle X (ubicación: https://maps.app.goo.gl/abc1)')), 'Calle X')
  assert.equal(direccionCorta(dir('Calle X · Maps: https://maps.google.com/?q=-0.1,-78')), 'Calle X')
  assert.equal(direccionCorta(dir('Dirección: Barrio 3 de julio\nLugar de referencia: D')), 'Dirección: Barrio 3 de julio\nRef: D')
  assert.equal(enlaceMapa(dir('Calle X (ubicación: https://maps.app.goo.gl/abc1)')), 'https://maps.app.goo.gl/abc1')
  assert.match(enlaceMapa(dir('Calle X', { LATITUD: -0.18, LONGITUD: -78.47 })), /-0\.18.*-78\.47/)
  assert.equal(enlaceMapa(dir('Calle X https://evil.com/maps')), '')
  for (const malo of ['https://maps.google.evil.com/x', 'https://maps.google.com@evil.com/x', 'https://maps.app.goo.gl.evil.com/x',
    'https://google.com.evil.com/maps/x', 'http://maps.google.com/x', 'https://www.google.com/url?q=evil', 'https://maps.google.com/url?q=https://evil.com',
    `https://maps.google.com/?q=${'ñ'.repeat(300)}`]) {
    assert.equal(enlaceMapa(dir(`Calle X ${malo}`)), '', malo)
  }
  assert.equal(enlaceMapa(dir('Calle X https://www.google.com/maps?q=-0.1,-78.4')), 'https://www.google.com/maps?q=-0.1,-78.4')
  const t0 = Date.now()
  direccionCorta(dir(' '.repeat(50000) + '(' + ' \t'.repeat(50000) + 'x')); enlaceMapa(dir('https://'.repeat(20000)))
  assert.ok(Date.now() - t0 < 200, 'un texto raro no puede colgar la hoja')
})

test('retiro en tienda: reconoce lo que escriben de verdad', () => {
  for (const t of ['RETIRA LOCAL', 'Stock retirado', 'LOCAL MANDARINA REPUBLIC', 'TIENDA MANDARINA', 'SUCMANDARINA.R.',
    '4 de Nov. 6pm\nSUC.MANDARINA R.', 'Lunes 23\nSuc.\nMandarina R.', 'SYC.MANDATONA R.', 'Retiro en local IND',
    'Calle principal: Retira en tienda\nCalle secundaria: \nLugar de referencia:', '*PARA RETIRAR EN LA SEDE 6 DE DICIEMBRE*']) {
    assert.equal(retiroDe(dir(t)), 'TIENDA', t)
  }
  assert.equal(retiroDe(dir('QUITO: RETIRO EN FABRICA')), 'FABRICA')
  for (const t of ['Av. X, referencia: Local Amigo Móvil', 'Chile 814, al lado del local Atalanta', 'LOCAL NOVICOMPU', '',
    'RETIRA EN SERVIENTREGA Pedro Carbo', 'Barrio Y alado de una tienda', 'TIENDA YAW- CENTRO COMERCIAL VILLA CUMBAYA']) {
    assert.equal(retiroDe(dir(t)), '', t)
  }
})

test('del retiro se conserva solo lo que agrega: día, hora, quién va', () => {
  const d = (t) => detalleRetiro(dir(t))
  assert.equal(d('RETIRO EN TIENDA (Av. 6 de Diciembre y Mercurio)'), '')
  assert.equal(d('Av. 6 de Diciembre\nMercurio\nRETIRA EN LOCAL MANDARINA REPUBLIC'), '')
  assert.equal(d('Calle principal: 6 de Diciembre y \nCalle secundaria:  Mercurio \nLugar de referencia: Local Mandarina'), '')
  assert.equal(d('4 de Nov. 6pm\nSUC.MANDARINA R.'), '4 de Nov. 6pm')
  assert.equal(d('Retiro en tienda Quito (6 de Diciembre y Mercurio) · lunes 22 (puede mandar Uber)'), 'lunes 22 (puede mandar Uber)')
  const ibarra = dir('Calle principal: RETIRO EN TIENDA Ibarra, Av. Bolívar\nCalle secundaria: Teodoro Gómez')
  assert.equal(retiraEnOtroLugar(ibarra), true)
  assert.match(detalleRetiro(ibarra), /Ibarra, Av\. Bolívar y Teodoro Gómez/)
  assert.equal(retiraEnOtroLugar(dir('RETIRO EN TIENDA (Av. 6 de Diciembre y Mercurio)')), false)
})

test('color pendiente: avisa con la prenda, y no molesta si está todo', () => {
  assert.equal(avisoColorPendiente(n(3)), '')
  assert.match(avisoColorPendiente([prenda(1, { COLOR: 'Pendiente' })]), /1 prenda.*Diseño 1/)
  assert.match(avisoColorPendiente([{ nombre: 'Hoodie', color: 'POR DEFINIR' }]), /Hoodie/)
})

test('instrucciones: se limpian y respetan el tope', () => {
  assert.equal(limpiarInstrucciones('  a   b \r\n\r\n\r\n c '), 'a b \n c')
  assert.equal(limpiarInstrucciones('x'.repeat(500)).length, MAX_INSTRUCCIONES)
  assert.equal(limpiarInstrucciones(null), '')
})

test('pago, pasos y textos', () => {
  assert.equal(pagoDe({ MONTO_TOTAL: '40', MONTO_ABONADO: '20', ESTADO_PAGO: 'ABONO' }).saldo, 20)
  assert.equal(pagoDe({ MONTO_TOTAL: '40', MONTO_ABONADO: '0', ESTADO_PAGO: 'PAGADO' }).pagado, true)
  assert.deepEqual([{}, { FECHA_IMPRESION_PRODUCCION: 'x' }, { ESTADO_PEDIDO: 'COMPLETADO' }].map(pasoDe), [0, 1, 2])
  assert.equal(recorte('Ugly Spider-Man Clásico (Xmas rojo y verde)', 34), 'Ugly Spider-Man Clásico…')
  assert.equal(frase('NEGRO CON ROJO'), 'Negro con rojo')
  assert.equal(frase('Ugly Deadpool Xmas'), 'Ugly Deadpool Xmas')
})

test('confección: con instrucciones siguen entrando 3 por hoja y nada se sale', () => {
  const items = n(21, { DETALLE_PERSONALIZADO: 'x'.repeat(60) })
  const ins = 'Empacar para regalo'
  const pags = paginarItems(items, ins)
  assert.equal(pags.length, 7)
  pags.forEach((p, i) => {
    const t = i === 0 ? ins : ''
    const alto = p.items.reduce((s, it) => s + altoItemConf(it, ladoFotoConf(p.items, t)), altoInstrucciones(t))
    assert.ok(alto <= ALTO_UTIL_CONF, `hoja ${i + 1}: ${alto}`)
  })
})

test('☠️ lo interno no llega a la foto del cliente', () => {
  const hoja = lee('../components/pedido/HojaCliente.js')
  for (const campo of ['CEDULA', 'INSTRUCCIONES', 'NOTAS_VENDEDOR', 'NOTAS_AREA', '.AREA']) {
    assert.ok(!hoja.includes(campo), `${campo} no es para el cliente`)
  }
  for (const f of ['HojaDespacho', 'PdfPedido']) assert.ok(!lee(`../components/pedido/${f}.js`).includes('NOTAS_VENDEDOR'), 'las notas internas nunca se imprimen')
})

test('las instrucciones viajan por todas las bandejas que las muestran', () => {
  for (const f of ['impresion', 'produccion', 'corte', 'despacho', 'pedidos']) {
    const src = lee(`../lib/db/${f}.js`)
    assert.ok(/'instrucciones'/.test(src) || /p\.instrucciones/.test(src), f)
    assert.ok(/INSTRUCCIONES: p\.instrucciones/.test(src), `${f} no la entrega`)
  }
  for (const p of ['impresion/page.js', 'produccion/page.js', 'calendario/page.js', 'pedido/[id]/page.js']) {
    const src = lee(`../app/dashboard/${p}`)
    // El contador y el render tienen que paginar igual, o se capturan hojas que no existen.
    for (const m of src.match(/paginarItems\([^\n]*?\)(?=\.|\n|\))/g) || []) assert.match(m, /INSTRUCCIONES/, `${p}: ${m}`)
  }
})
