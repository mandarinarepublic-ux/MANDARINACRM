// tests/disenador-pedido.test.js — El diseñador dentro de Nueva Venta (26-dic-2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { separarImagenes, unirImagenes, urlDescarga, ponerDetalleDiseno } from '../lib/imagenesDetalle.js'
import { urlDeTienda } from '../lib/personalizadoWeb.js'

const leer = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')
const U = 'https://res.cloudinary.com/drhr3chde/image/upload/v1/mandarina-pro/diseno/a.png'
const IMGS = [{ lados: 'Frente + Manga derecha', url: U }, { lados: '', url: U.replace('a.png', 'b.png') }]

test('las imágenes van y vuelven del detalle sin perder lo escrito', () => {
  for (const texto of ['Hoodie\n• Frente · 18 cm', 'con salto al final\n', '']) {
    assert.deepEqual(separarImagenes(unirImagenes(texto, IMGS)), { texto, imagenes: IMGS })
  }
  assert.equal(unirImagenes('solo texto', []), 'solo texto')
  assert.deepEqual(separarImagenes(null), { texto: '', imagenes: [] })
})
test('lee también las líneas de los pedidos web', () => {
  assert.deepEqual(separarImagenes(`Tela: x\n📎 Imagen 1: ${U}`), { texto: 'Tela: x', imagenes: [{ lados: '', url: U }] })
})
test('☠️ un enlace ajeno no se vuelve foto ni botón Bajar', () => {
  for (const u of ['https://malo.com/a.png', 'https://res.cloudinary.com/otra/image/upload/a.png']) {
    const d = `📎 Imagen 1 (Pecho): ${u}`
    assert.deepEqual(separarImagenes(d), { texto: d, imagenes: [] })
  }
})
test('☠️ el diseñador no carga nada desde el enlace ni scripts de afuera', () => {
  assert.ok(!/location\.hash|new Function|cdnjs/.test(leer('../public/disenador/disenador.js')))
  assert.ok(!/<script[^>]+src="https?:/.test(leer('../public/disenador/index.html')))
  const csp = leer('../next.config.js').match(/script-src[^"]*/)[0]
  assert.ok(!/unsafe-inline|'unsafe-eval'/.test(csp))
})
test('bajar: solo cambia los enlaces de Cloudinary, y una sola vez', () => {
  assert.match(urlDescarga(U), /\/image\/upload\/fl_attachment\/v1\//)
  assert.equal(urlDescarga(urlDescarga(U)), urlDescarga(U))
  assert.equal(urlDescarga('https://otro.com/a.png'), 'https://otro.com/a.png')
  assert.ok(urlDeTienda(U), 'el taller tiene que poder abrirla')
})
test('☠️ reeditar cambia solo lo del diseño: lo escrito a mano se queda', () => {
  assert.equal(ponerDetalleDiseno('', null, 'A'), 'A')
  assert.equal(ponerDetalleDiseno('nota mía', null, 'A'), 'A\nnota mía')
  assert.equal(ponerDetalleDiseno('A\nnota mía', 'A', 'B $& $1'), 'B $& $1\nnota mía')
})
test('el diseñador no pide archivos que no están ni trae precios, WhatsApp o textos de la tienda', () => {
  const js = leer('../public/disenador/disenador.js')
  for (const f of new Set(js.match(/img\/est[\w-]+\.webp/g))) {
    assert.ok(existsSync(new URL(`../public/disenador/${f}`, import.meta.url)), `falta ${f}`)
  }
  assert.ok(!/593\d{9}|wa\.me\//.test(js))
  assert.match(leer('../public/disenador/index.html'), /noindex/)
})
test('Mandarina e Indstore usan el diseñador; YAW sigue con su formulario', () => {
  assert.match(leer('../components/pedido/PasoProductos.js'), /<ProductoPersonalizado[^>]*conDisenador/)
  assert.ok(!/<ProductoPersonalizado\s[^>]*conDisenador/.test(leer('../components/pedido/BuscadorProductos.js')))
})
test('☠️ celular: la prenda no cambia de tamaño con el dedo encima, y arrastrar no borra', () => {
  const p = leer('../public/disenador/puente.js')
  assert.match(p, /if \(tocando\) return[\s\S]{0,120}crm-grande/)
  assert.match(p, /Math\.hypot\(x - t\.ex, y - t\.ey\) < 25/)
  assert.match(leer('../public/disenador/puente.css'), /\.u8-riel\{position:sticky/)
})
test('Colores: la paleta va antes que las partes, y se apoya en lo que dibuja disenador.js', () => {
  const p = leer('../public/disenador/puente.js'), d = leer('../public/disenador/disenador.js')
  assert.match(p, /pal\.after\(preg, partes\)/)
  // Si la copia de la tienda cambia estos nombres, las partes dejarían de reacomodarse.
  for (const x of ['u8-gr', 'u8-partes', 'u8-pal', 'fila("Prenda"', 'fila("Capucha"', 'fila("Mangas"']) assert.ok(d.includes(x), x)
})
