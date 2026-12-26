import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import {
  htmlEtiquetas, medidasSeguras, fundasSeguras, faltantes, direccionEnUnaLinea, estadoImpresion, textoImpresion, NO_SALIO, TIENDAS_ETIQUETA, MEDIDAS_BASE,
} from '../lib/etiqueta.js'
import { getNavItems } from '../lib/menu.js'

const P = { PEDIDO_ID: 'MAN-AND-1', TIENDA_ID: 'MANDARINA', CLIENTE: 'Ana', CEDULA: '0900000000', CELULAR: '0995550123', DIRECCION: 'Calle A', CIUDAD: 'Quito', PRENDAS: 1 }
const cuantas = (h) => h.match(/<section class="etq">/g).length

test('una etiqueta por funda, numeradas', () => {
  const h = htmlEtiquetas([{ ...P, FUNDAS: 3 }, P], MEDIDAS_BASE)
  assert.equal(cuantas(h), 4)
  assert.ok(h.includes('Funda 3 de 3') && h.includes('Funda 1 de 1'))
  assert.ok(h.includes('1 prenda<br>'))
})

test('la medida elegida manda en la página', () => {
  assert.ok(htmlEtiquetas([P], { ancho: 80, alto: 120.5 }).includes('@page{size:80mm 120.5mm;margin:0}'))
})

test('medidas vacías, rotas o fuera de rango quedan imprimibles', () => {
  assert.deepEqual(medidasSeguras({ ancho: '', alto: 'x' }), MEDIDAS_BASE)
  assert.deepEqual(medidasSeguras(null), MEDIDAS_BASE)
  assert.deepEqual(medidasSeguras({ ancho: 500, alto: 1 }), { ancho: 104, alto: 50 })
  assert.deepEqual(medidasSeguras({ ancho: '99,5', alto: '150' }), { ancho: 99.5, alto: 150 })
  assert.deepEqual([0, '', 'x', 2.9, 999].map(fundasSeguras), [1, 1, 1, 2, 20])
})

test('☠️ lo que escribió el cliente nunca entra como HTML', () => {
  const h = htmlEtiquetas([{ ...P, CLIENTE: '<img src=x onerror=alert(1)>', DIRECCION: '"><script>1</script>' }], MEDIDAS_BASE)
  assert.ok(!h.includes('<img src=x') && !h.includes('<script'))
})

test('cada tienda con su logo y su remitente, y los archivos existen', () => {
  const ind = htmlEtiquetas([{ ...P, TIENDA_ID: 'INDSTORE' }], MEDIDAS_BASE)
  assert.ok(ind.includes('indlovers.com') && !ind.includes('Mandarina Republic'))
  for (const t of Object.values(TIENDAS_ETIQUETA)) assert.ok(existsSync(new URL('../public' + t.logo, import.meta.url)))
  assert.ok(existsSync(new URL('../public/fonts/archivo-etiqueta.woff2', import.meta.url)))
})

test('el courier solo sale si ya se sabe', () => {
  assert.ok(!htmlEtiquetas([P], MEDIDAS_BASE).includes('<div class="courier">'))
  assert.ok(htmlEtiquetas([{ ...P, TRANSPORTISTA: 'RETIRO_TIENDA' }], MEDIDAS_BASE).includes('RETIRO EN TIENDA'))
})

test('dirección en una línea y faltantes', () => {
  assert.equal(direccionEnUnaLinea('Calle A\r\n\n  N3-4 \nRef: esquina.'), 'Calle A, N3-4, Ref: esquina.')
  assert.deepEqual(faltantes({ ...P, CIUDAD: ' ', CEDULA: null }), ['cédula', 'ciudad'])
})

test('solo ADMIN y DESPACHO: menú y API dicen lo mismo', () => {
  const ve = (rol) => getNavItems({ rol }).some((n) => n.href === '/dashboard/etiquetas')
  assert.ok(ve('ADMIN') && ve('DESPACHO') && !ve('VENDEDOR') && !ve('DISEÑO'))
  assert.match(readFileSync(new URL('../app/api/etiquetas/route.js', import.meta.url), 'utf8'), /ROLES_PERMITIDOS = \['ADMIN', 'DESPACHO'\]/)
})

test('pendiente o impreso sale de la bitácora, y NO_SALIO anula solo la última', () => {
  const l = (log_id, valor_despues) => ({ log_id, valor_despues, fecha: `2026-12-2${log_id}`, usuario: `U${log_id}` })
  assert.equal(estadoImpresion([]).VECES, 0)
  assert.equal(estadoImpresion(undefined).VECES, 0)
  assert.deepEqual(estadoImpresion([l(2, 'x'), l(1, 'x')]), { IMPRESA_EL: '2026-12-22', IMPRESA_POR: 'U2', VECES: 2 })
  assert.equal(estadoImpresion([l(1, 'x'), l(2, NO_SALIO)]).VECES, 0)
  assert.equal(estadoImpresion([l(1, 'x'), l(2, 'x'), l(3, NO_SALIO)]).IMPRESA_POR, 'U1')
  assert.equal(estadoImpresion([l(1, NO_SALIO), l(2, 'x')]).VECES, 1)
})

test('lo que se anota se entiende en la bitácora', () => {
  assert.equal(textoImpresion(1, MEDIDAS_BASE), '1 etiqueta de 100 x 150 mm')
  assert.equal(textoImpresion('2', { ancho: 100, alto: 75 }), '2 etiquetas de 100 x 75 mm')
  assert.match(readFileSync(new URL('../app/dashboard/pedido/[id]/page.js', import.meta.url), 'utf8'), /c==='ETIQUETA'/)
})
