// La hoja de la venta por correo (9-dic-2026).
// Se vigila: a quién se le manda (solo MANDARINA, solo con email válido), que el
// correo no lleve HTML inyectado desde el nombre del cliente, y que la ruta y la
// pantalla no vuelvan a callar un envío que falló.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { decidirCorreoAuto, armarCorreoVenta, base64DePdf, leerCandado, esVentaReciente, entraEnAutomatico, CORREO_AUTOMATICO_DESDE, puedeMandarCorreo } from '../lib/correoPedido.js'

test('solo MANDARINA manda la hoja por correo', () => {
  assert.strictEqual(decidirCorreoAuto({ tiendaId: 'MANDARINA', email: 'a@b.com' }).enviar, true)
  for (const t of ['INDSTORE', 'YAW', '', undefined]) {
    const d = decidirCorreoAuto({ tiendaId: t, email: 'a@b.com' })
    assert.strictEqual(d.enviar, false)
    assert.strictEqual(d.silencioso, true, 'otra tienda no es un aviso para el vendedor')
  }
})

test('sin email o con email roto NO se manda, y se dice por qué', () => {
  const sin = decidirCorreoAuto({ tiendaId: 'MANDARINA', email: '' })
  assert.strictEqual(sin.enviar, false)
  assert.match(sin.motivo, /no tiene email/)
  assert.ok(!sin.silencioso)
  const roto = decidirCorreoAuto({ tiendaId: 'MANDARINA', email: 'juan@gmail' })
  assert.strictEqual(roto.enviar, false)
  assert.match(roto.motivo, /no es válido/)
})

test('el email se limpia antes de mandar (espacios del celular)', () => {
  const d = decidirCorreoAuto({ tiendaId: 'mandarina', email: ' Juan Pa@Hot mail.com ' })
  assert.strictEqual(d.enviar, true)
  assert.strictEqual(d.email, 'juanpa@hotmail.com')
})

test('el correo lleva el pedido, el total, el saldo y el seguimiento', () => {
  const c = armarCorreoVenta({
    pedido: { PEDIDO_ID: 'MAN-JAC-7001', TIENDA_ID: 'MANDARINA', MONTO_TOTAL: '45', MONTO_PENDIENTE: '20' },
    cliente: { NOMBRE: 'MARÍA JOSÉ PÉREZ' },
  })
  assert.strictEqual(c.asunto, 'Tu pedido MAN-JAC-7001 · Mandarina Republic')
  assert.strictEqual(c.nombreArchivo, 'MAN-JAC-7001.pdf')
  assert.match(c.texto, /Hola María/)
  assert.match(c.texto, /\$45\.00/)
  assert.match(c.texto, /Saldo pendiente: \$20\.00/)
  assert.match(c.html, /mandarinaec\.com\/pedido/)
})

test('pagado completo: no menciona saldo', () => {
  const c = armarCorreoVenta({ pedido: { PEDIDO_ID: 'X', TIENDA_ID: 'MANDARINA', MONTO_TOTAL: 30, MONTO_PENDIENTE: 0 }, cliente: {} })
  assert.doesNotMatch(c.texto, /Saldo/)
  assert.match(c.texto, /^Hola, /)
})

test('☠️ el nombre del cliente no inyecta HTML en el correo', () => {
  const c = armarCorreoVenta({ pedido: { PEDIDO_ID: '<b>X</b>', TIENDA_ID: 'MANDARINA' }, cliente: { NOMBRE: '<script>alert(1)</script>' } })
  assert.doesNotMatch(c.html, /<script>/)
  assert.doesNotMatch(c.html, /<b>X<\/b>/)
})

test('solo acepta un PDF de verdad', () => {
  assert.strictEqual(base64DePdf('data:application/pdf;filename=generated.pdf;base64,JVBERi0xLjM='), 'JVBERi0xLjM=')
  assert.strictEqual(base64DePdf('JVBERi0xLjM='), 'JVBERi0xLjM=')
  assert.strictEqual(base64DePdf('data:image/jpeg;base64,/9j/4AAQ'), null)
  assert.strictEqual(base64DePdf(''), null)
  assert.strictEqual(base64DePdf(undefined), null)
})

test('la ruta reserva ANTES de mandar y registra los fallos', () => {
  const src = readFileSync(new URL('../app/api/pedidos/[id]/correo/route.js', import.meta.url), 'utf8')
  const reserva = src.indexOf(".from('correos_pedido').insert(")
  const envio = src.indexOf('await enviarCorreo(')
  assert.ok(reserva > 0 && envio > reserva, 'la reserva (candado) va antes del envío')
  assert.match(src, /'23505'/, 'el choque del índice único = ya enviado, no error')
  assert.match(src, /nivel: 'error'/, 'un fallo queda en el tablero de ERRORES')
  assert.match(src, /rechazoSiPedidoAjeno/, 'un vendedor solo manda sus pedidos')
})

test('la pantalla manda el correo sola al crear y muestra el resultado', () => {
  const src = readFileSync(new URL('../app/dashboard/pedido/[id]/page.js', import.meta.url), 'utf8')
  assert.match(src, /enviarCorreoHoja\(\{ automatico: true \}\)/)
  assert.match(src, /!isNew \|\| correoAutoRef\.current/)
  assert.match(src, /La hoja NO salió por correo/)
})

test('☠️ un envío cortado a medias NO se cuenta como enviado', () => {
  const ahora = new Date('2026-12-15T18:00:00Z')
  assert.strictEqual(leerCandado({ estado: 'ENVIADO', creado_en: '2026-12-15T10:00:00Z' }, ahora), 'enviado')
  assert.strictEqual(leerCandado({ estado: 'ENVIANDO', creado_en: '2026-12-15T17:59:30Z' }, ahora), 'enviando')
  assert.strictEqual(leerCandado({ estado: 'ENVIANDO', creado_en: '2026-12-15T17:00:00Z' }, ahora), 'dudoso')
  assert.strictEqual(leerCandado(null, ahora), 'dudoso')
})

test('el automático es solo para ventas recientes', () => {
  const ahora = new Date('2026-12-15T18:00:00Z')
  assert.strictEqual(esVentaReciente('2026-12-15T10:00:00+00:00', ahora), true)
  assert.strictEqual(esVentaReciente('2026-12-10T10:00:00+00:00', ahora), false)
  assert.strictEqual(esVentaReciente('', ahora), false)
})

test('☠️ la prueba exige ADMIN y nunca usa el email del cliente', () => {
  const src = readFileSync(new URL('../app/api/pedidos/[id]/correo/route.js', import.meta.url), 'utf8')
  assert.match(src, /ROL !== 'ADMIN'/)
  assert.match(src, /email: prueba \? u\.usuario\.EMAIL : cliente\?\.EMAIL/)
})

test('☠️ el taller y las máquinas no mandan correos desde el buzón oficial', () => {
  assert.strictEqual(puedeMandarCorreo({ ROL: 'ADMIN' }), true)
  assert.strictEqual(puedeMandarCorreo({ ROL: 'VENDEDOR' }), true)
  assert.strictEqual(puedeMandarCorreo({ ROL: 'DISEÑO', ACCESOS: ['VENTAS'] }), true)
  for (const ROL of ['DISEÑO', 'DESPACHO', 'CORTE']) assert.strictEqual(puedeMandarCorreo({ ROL, ACCESOS: [] }), false)
  assert.strictEqual(puedeMandarCorreo(null), false)
})

test('los pedidos anteriores a prender el automático no mandan correo solos', () => {
  const desde = Date.parse(CORREO_AUTOMATICO_DESDE)
  const ahora = new Date(desde + 3600 * 1000)
  assert.strictEqual(entraEnAutomatico(new Date(desde - 60000).toISOString(), ahora), false)
  assert.strictEqual(entraEnAutomatico(new Date(desde + 60000).toISOString(), ahora), true)
  assert.strictEqual(entraEnAutomatico('', ahora), false)
})

test('en la hoja del cliente el detalle no se llama "Instrucciones"; en la de fábrica sí', () => {
  const lee = (f) => readFileSync(new URL(`../components/pedido/${f}.js`, import.meta.url), 'utf8')
  assert.match(lee('HojaCliente'), /item\.DETALLE_PERSONALIZADO/)
  assert.doesNotMatch(lee('HojaCliente'), />[^<{]*Instrucciones/)
  assert.match(lee('PdfPedido'), /titulo="📋 Instrucciones"/)
})
