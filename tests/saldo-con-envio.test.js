// El envío de las compras de la tablet entra en el SALDO, nunca en el total de prendas.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { calcularTotales } from '../lib/totalesPedido.js'
import { pagoDe } from '../lib/hojasPedido.js'
import { tieneSaldoPendiente } from '../lib/seguimientoPublico.js'
import { tarjetaMandi } from '../lib/mandi.js'

test('el envío entra en el saldo, no en el total de prendas', () => {
  const t = calcularTotales([{ SUBTOTAL: 40 }], [{ MONTO: 23 }], 3)
  assert.deepEqual(t, { montoTotal: 40, montoAbonado: 23, montoPendiente: 20, estadoPago: 'ABONO' })
  assert.equal(calcularTotales([{ SUBTOTAL: 40 }], [{ MONTO: 40 }], 3).estadoPago, 'ABONO')
  assert.equal(calcularTotales([{ SUBTOTAL: 40 }], [{ MONTO: 43 }], '3').estadoPago, 'PAGADO')
})

test('los pedidos de antes no cambian', () => {
  assert.equal(calcularTotales([{ SUBTOTAL: 40 }], [{ MONTO: 43 }]).montoPendiente, 0)
  assert.equal(pagoDe({ MONTO_TOTAL: '40', MONTO_ABONADO: '20', ESTADO_PAGO: 'ABONO' }).saldo, 20)
  assert.equal(pagoDe({ MONTO_TOTAL: '40' }).envio, 0)
})

test('hoja, seguimiento y Mandi dan el mismo saldo', () => {
  assert.equal(pagoDe({ MONTO_TOTAL: '40', MONTO_ABONADO: '40', VALOR_ENVIO: '3', ESTADO_PAGO: 'ABONO' }).saldo, 3)
  const fila = { pedido_id: 'MAN-X-1', estado_pedido: 'EN_FABRICA', monto_total: 40, monto_abonado: 40, valor_envio: 3, estado_pago: 'ABONO' }
  assert.equal(tieneSaldoPendiente(fila), true)
  assert.equal(tarjetaMandi({ pedido: fila, etapa: { etapa: 1, fechas: {} }, ahora: new Date() }).saldo, 3)
})

// Quien calcula un saldo tiene que LEER el envío: sin la columna, el saldo sale corto en silencio.
test('toda lectura que calcula saldo trae valor_envio', () => {
  for (const f of ['lib/db/mandi.js', 'lib/db/seguimiento.js', 'lib/db/impresion.js', 'lib/db/pagos.js', 'lib/db/pedidos.js', 'lib/db/totales.js'])
    assert.match(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /valor_envio|VALOR_ENVIO/, f)
})
