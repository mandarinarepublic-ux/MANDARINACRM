// La hoja «Resumen de corte» del lote de Impresión. Los textos son los que se escriben de verdad.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { leerColor, leerTalla, leerModelo, leerPrenda, resumenCorte, paginarCorte, hexDe, SUBLIMACION } from '../lib/resumenCorte.js'

const it = (n, c, t, x = {}) => ({ PRODUCTO_NOMBRE: n, COLOR: c, TALLA: t, CANTIDAD: 1, AREA: 'ESTAMPADO', SUBESTADO: 'SOLICITADO', DETALLE_PERSONALIZADO: '', ...x })
const lee = (n, c, t = 'M', d = '', x = {}) => leerPrenda(it(n, c, t, { DETALLE_PERSONALIZADO: d, ...x }), 'MAN-AND-1')
const ped = (id, ...items) => ({ PEDIDO_ID: id, items })

test('el color se entiende como lo escriben', () => {
  const casos = { 'Negra': 'Negro', 'BIEGE CLARO': 'Beige claro', 'beige ckaro': 'Beige claro', 'azul indigo': 'Índigo', 'PALO ROSA ': 'Palo de rosa', 'rojo vino': 'Vino',
    'gris jaspeaxo': 'Gris jaspeado', 'cafe': 'Café', 'Verde olivo': 'Verde oliva', 'azul petroleo': 'Azul petróleo', 'indigo tela pique': 'Índigo', 'VINOforro capucha gris jaspeado': 'Vino' }
  for (const [e, c] of Object.entries(casos)) { assert.equal(leerColor(e)?.color, c, e); assert.ok(hexDe(c), c) }
  assert.deepEqual(leerColor('CUERPO CAFE MANGAS BEIGE OSCURO'), { color: 'Café', resto: 'MANGAS BEIGE OSCURO' })
  assert.deepEqual(leerColor('hoodie negro con forro capucha rojo'), { color: 'Negro', resto: 'con forro capucha rojo' })
  assert.equal(leerColor('Rosado')?.color, 'Rosado')
  assert.equal(leerColor('Morado')?.color, 'Morado')
})

test('lo que no se entiende NO se adivina: va a «No cortar todavía» con lo que dice', () => {
  for (const c of ['', 'tal cual diseño', 'Bicolor', 'por confirmar', 'VREDE AGUA', 'M', 'como muestra', 'Pendiente']) {
    const p = lee('HOODIE', c)
    assert.equal(p.color, '', c); assert.match(p.motivo, /color/)
  }
  assert.equal(lee('Hoodie Snoopy Rosa', 'Pendiente').color, '', '«Pendiente» manda sobre el nombre')
  assert.match(lee('HOODIE', 'Negro', 'S/M/L/XL').motivo, /la talla dice/)
  assert.match(lee('HOODIE', 'Negro', '1 AÑO', 'PENDIENTE CONFIRMAR LAS TALLAS').motivo, /por confirmar/)
  assert.match(lee('Blusa', 'Negro', '12', 'Talla 14 niña').motivo, /talla 12 y el detalle talla 14/)
  assert.equal(lee('HOODIE', 'Negro', '8', 'Talla niño 8').motivo, '')
  assert.equal(lee('BUZO', 'Negro', 'M', 'CUERPO M\nMANGAS TALLA S').motivo, '')
  assert.match(lee('CHAQUETA DZ', 'Naranja', 'XL', 'ENTREGADO D STOCK').motivo, /stock/)
})

test('si la casilla no dice color, vale el que está al final del nombre', () => {
  assert.equal(lee('Hoodie Snoopy "Alpine Racing" Rosa', 'Estampado').color, 'Rosa')
  assert.equal(lee('Buzo Navidad Max "Luces" Verde · Frente y Espalda', '').color, 'Verde')
  assert.equal(lee('Hoodie Navideño "Milk & Cookies" – Crema', '').color, 'Crema')
  const c = lee('Hoodie X-Men Cíclope Azul y Amarillo', '')
  assert.deepEqual([c.color, c.extra, c.modelo], ['Azul', 'y Amarillo', 'Hoodie X-Men Cíclope'])
  assert.equal(lee('Hoodie Ben 10 Fantasmático', '').color, '')
})

test('las mangas, la capucha y el cuerpo salen también del detalle', () => {
  assert.equal(lee('CAMISETA JERSEY', 'Negra', 'L', '7 CAMISETAS TODAS COLOR NEGRO\nMANGAS COLOR MENTA').extra, 'MANGAS COLOR MENTA')
  assert.equal(lee('HOODIE', 'Gris', 'M', 'HOODIE GRIS CON NEGRO').extra, 'CON NEGRO')
  assert.equal(lee('HOODIE', 'Negro', 'M', 'estampado blanco en manga derecha').extra, '')
  assert.equal(lee('Buzo Snoopy', 'Rojo', 'M', 'Buzo SIN capucha Snoopy Santa rojo').extra, '')
  const p = lee('CHAQUETA', 'Blanco con azul', 'M', 'CUERPO AZUL ELECTRICO\nMANGAS BLANCAS')
  assert.equal(p.color, 'Azul eléctrico'); assert.match(p.extra, /el pedido dice «Blanco con azul»/)
})

test('talla, tela, modelo y corte', () => {
  const t = { '8 (niño)': '8', 'NIÑO 10 AÑOS': '10', XXL: '2XL', '1 AÑO': '1', 'M HOMBRE': 'M', 'Única': '', 'XL/L/M': '', 'MASCOTA 7 KG': '', '6 meses': '' }
  for (const [e, s] of Object.entries(t)) assert.equal(leerTalla(e), s, e)
  assert.equal(lee('HOODIE PREMIUM', 'Negro').tela, 'Fleece perchado premium')
  assert.equal(lee('CAMISETA 100% ALGODON', 'Blanco', 'L', 'CAMISETA LICRA ALGODÓN').tela, 'Licra algodón / 100% algodón')
  assert.equal(lee('HOODIE PREMIUM', 'Negro', 'M', 'FORRO DE CAPUCHA TELA JERSEY AMARILLO').tela, 'Fleece perchado premium')
  assert.equal(lee('BUZO', 'Negro', 'M', 'tela normal no en peluche').tela, 'Fleece perchado')
  assert.deepEqual(leerModelo('Ugly Sweater Navideño Deadpool Xmas'), { modelo: 'Ugly Sweater', diseno: 'Deadpool' })
  assert.deepEqual(leerModelo('Hoodie Snoopy\'s "Travel Club" Azul Acero'), { modelo: 'Hoodie Snoopy', diseno: 'Travel Club' })
  assert.equal(lee('CAMISETA', 'Blanco', 'M', 'CUELLO EN V').corte, 'cuello en V')
  assert.equal(lee('Camiseta Snoopy "The Beagles" cuello en V', 'Índigo').corte, 'cuello en V')
  assert.equal(lee('Chaqueta', 'Negro', 'M', 'BOLSILLOS CON CIERRE').corte, '')
})

test('ninguna prenda desaparece y los totales cuadran', () => {
  const r = resumenCorte([
    ped('MAN-AND-1', it('HOODIE', 'Negro', 'M', { CANTIDAD: 3 }), it('ENVIO', 'N/A', 'M'), it('Gorra Naruto', 'Azul', 'Única')),
    ped('MAN-JAC-2', it('Hoodie', 'negra', 'M'), it('HOODIE', '', 'L'), it('Ugly Sweater Doom', '', 'L', { AREA: 'SUBLIMACION' })),
    ped('IND-AND-3', it('BUZO', 'Vino', '8 (niño)'), it('BUZO', 'Vino', 'M', { SUBESTADO: 'ENTREGADO_TIENDA' }), it('BUZO', 'Rojo', 'M', { SUBESTADO: 'ESTAMPADO:LISTO|BORDADO:LISTO' }),
      it('BUZO', 'Rojo', 'M', { SUBESTADO: 'ELIMINADO' })),
  ])
  assert.deepEqual([r.total, r.porCortar, r.porRevisar], [7, 6, 1])
  assert.deepEqual(r.colores.map((c) => [c.color, c.total]), [['Negro', 4], ['Vino', 1], [SUBLIMACION, 1]])
  assert.deepEqual(r.colores[0].filas.map((f) => [f.total, f.pedidos.join()]), [[4, '1,2']])
  assert.equal(Object.values(r.tallas).reduce((a, b) => a + b, 0), r.porCortar)
  assert.equal(r.hechas.length, 2); assert.equal(r.aparte.length, 1)
  assert.deepEqual(r.incluidos, ['1 (3)', '2 (3)', '3 (1)'])
})

test('un color no se parte entre hojas, salvo que solo no quepa en una', () => {
  const base = { alto: 1000, cabecera: 100, resumen: 200, tabla: 50, totales: 50 }
  const h = paginarCorte({ ...base, colores: [[300], [200, 200], [100]], cola: [40, 40] })
  assert.deepEqual(h.map((x) => x.colores.map((c) => c.i)), [[0], [1, 2]])
  assert.deepEqual(h[1].cola, [0, 1])
  const g = paginarCorte({ ...base, colores: [Array(30).fill(50)], cola: [] })
  const tramos = g.flatMap((x) => x.colores)
  assert.ok(g.length > 1); assert.equal(tramos[0].desde, 0); assert.equal(tramos.at(-1).hasta, 30)
  tramos.slice(1).forEach((x, i) => assert.equal(x.desde, tramos[i].hasta))
  // Cualquier mezcla: todo sale una sola vez y nada pasa del alto.
  for (let k = 1; k < 60; k++) {
    const colores = Array.from({ length: k }, (_, i) => Array(1 + (i * 7) % 23).fill(36 + (i % 4) * 14)), cola = Array(k).fill(22)
    const p = paginarCorte({ ...base, colores, cola })
    const filas = p.flatMap((x) => x.colores).reduce((s, c) => s + c.hasta - c.desde, 0)
    assert.equal(filas, colores.flat().length); assert.equal(p.flatMap((x) => x.cola).length, k)
    p.forEach((x, n) => {
      const y = 100 + (n ? 0 : 200) + (x.colores.length ? 100 : 0) + x.colores.reduce((s, c) => s + colores[c.i].slice(c.desde, c.hasta).reduce((a, b) => a + b, 0), 0) + x.cola.length * 22
      assert.ok(y <= 1000, `hoja ${n + 1} con ${k}: ${y}`)
    })
  }
})

test('Impresión la arma solo con los pedidos que salieron, y un fallo no tumba el lote', () => {
  const src = readFileSync(new URL('../app/dashboard/impresion/page.js', import.meta.url), 'utf8')
  assert.match(src, /setLoteCorte\(resumenCorte\(okIds\.map/)
  assert.match(src, /pdf\.movePage\(pdf\.getNumberOfPages\(\), ci \+ 1\)/)
  assert.ok(src.indexOf('resumenCorte(okIds') < src.indexOf('pdf.save('), 'va dentro del mismo PDF')
  assert.match(src, /catch \(e\) \{\s*falloCorte =/)
})

test('la tela de la casa sale sola y la escrita en el pedido manda', () => {
  const tela = (...a) => lee(...a).tela
  assert.equal(tela('Hoodie Snoopy', 'Negro'), 'Fleece perchado')
  assert.equal(tela('BUZO', 'Negro'), 'Fleece perchado')
  assert.equal(tela('CAMISETA OVERSIZE', 'Negro'), 'Jersey')
  assert.equal(tela('Ugly Sweater Doom', ''), 'Drifit')
  assert.equal(tela('Hoodie Fairy Tail sublimado', '', 'M', '', { AREA: 'SUBLIMACION' }), 'Drifit')
  assert.equal(tela('Ugly Sweater Doom', '', 'M', 'TELA PELUCHE'), 'Peluche')
  assert.equal(tela('Ugly Sweater Doom', '', 'M', 'TELA FLECE ALGODÓN'), 'Fleece perchado')
  assert.equal(tela('CAMISETA', 'blanco tela pique'), 'Piqué')
  assert.equal(tela('CAMISETA', 'Negro', 'M', 'TELA DRYFIT'), 'Drifit')
  for (const n of ['CHAQUETA SIN FORRO', 'JOGGER', 'CAMISETA POLO']) assert.equal(tela(n, 'Negro'), '', n)
  // En las viñetas solo se dice la tela cuando se sale de lo normal.
  const r = resumenCorte([ped('A-1', it('HOODIE', 'Negro', 'M'), it('HOODIE PREMIUM', 'Negro', 'M'), it('CAMISETA', 'Negro', 'M', { DETALLE_PERSONALIZADO: 'TELA JERSEY' }), it('CAMISETA', 'blanco tela pique', 'M'))])
  assert.deepEqual(r.modelos.map((m) => m.nombre).sort(), ['Camiseta', 'Camiseta piqué', 'Hoodie', 'Hoodie premium'])
})
