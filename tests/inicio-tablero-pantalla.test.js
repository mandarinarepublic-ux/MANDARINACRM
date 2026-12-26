// La pantalla del tablero de ADMIN del INICIO (dic-2026).
//
//  ☠️ Un panel filtrado se ve EXACTAMENTE igual de sano que uno completo. El
//     aviso ámbar «No estás viendo todo» sigue siendo obligatorio, y ahora se
//     enciende con CUALQUIER cosa distinta de la entrada (un día, una ciudad…).
//  ☠️ Los filtros no se guardan entre visitas: devolverle a alguien un filtro
//     que no acaba de poner es fabricar el engaño que el aviso evita.
//  ☠️ Solo ADMIN: los demás roles siguen con /api/inicio, sin cambios.
//
// `node --test` no entiende `@/`: se lee el fuente y lo puro se importa relativo.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { etiquetaPeriodo } from '../lib/tablero.js'

const leer = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
const sinComentarios = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n')
const inicio = leer('../app/dashboard/page.js')
const tablero = leer('../components/inicio/TableroAdmin.js')
const barra = leer('../components/inicio/BarraFiltrosInicio.js')

test('ADMIN usa el tablero nuevo; los demás roles siguen con /api/inicio', () => {
  assert.match(tablero, /\/api\/inicio\/tablero/)
  assert.match(inicio, /\/api\/inicio\$\{/, 'los demás paneles siguen leyendo /api/inicio')
  assert.match(inicio, /<TableroAdmin /, 'page.js monta el tablero nuevo')
  // ADMIN no paga la consulta vieja que ya no usa.
  assert.match(sinComentarios(inicio), /rol === 'ADMIN'\) return <TableroAdmin/)
})

test('el aviso ámbar sigue ahí, se pinta con cualquier filtro y va antes de lo que se atenúa', () => {
  const c = sinComentarios(tablero)
  assert.match(c, /No estás viendo todo/)
  assert.match(c, /!resp\.esDeEntrada &&/)
  assert.match(c, /border-amber-500/)
  const avisoEn = c.indexOf('No estás viendo todo')
  const atenuaEn = c.indexOf("refrescando ? 'opacity-50")
  assert.ok(avisoEn > 0 && atenuaEn > 0 && avisoEn < atenuaEn)
})

test('los filtros no se guardan entre visitas', () => {
  assert.doesNotMatch(sinComentarios(barra + tablero), /localStorage/)
})

test('al cambiar de filtro no se parpadea a esqueleto', () => {
  const c = sinComentarios(tablero)
  assert.match(c, /setRefrescando\(true\)/)
  assert.match(c, /cache: 'no-store'/)
})

test('las opciones salen de los datos, no de una lista escrita', () => {
  assert.match(barra, /Object\.entries\(opciones\?\.\[campo\] \|\| \{\}\)/)
  for (const k of ['porTienda', 'porVendedor', 'porOrigen', 'porPago', 'porCiudad']) assert.match(barra, new RegExp(k))
})

test('cada filtro activo es una pastilla que se quita, y hay Limpiar', () => {
  assert.match(barra, /aria-label=\{`Quitar filtro/)
  assert.match(barra, /Limpiar/)
  // Los atajos de período.
  for (const t of ['Hoy', '7 días', 'Este mes', 'Mes anterior', 'Este año']) assert.match(barra, new RegExp(`'${t}'`))
})

test('etiqueta del período: corta y sin ambigüedad', () => {
  assert.strictEqual(etiquetaPeriodo('2026-11-29', '2026-11-29'), '29 nov 2026')
  assert.strictEqual(etiquetaPeriodo('2026-11-01', '2026-11-30'), 'noviembre 2026')
  assert.strictEqual(etiquetaPeriodo('2026-12-01', '2026-12-15'), '1–15 dic 2026')
  assert.strictEqual(etiquetaPeriodo('2026-11-25', '2026-12-01'), '25 nov – 1 dic 2026')
  assert.strictEqual(etiquetaPeriodo('2025-12-20', '2026-01-05'), '20 dic 2025 – 5 ene 2026')
})

const tarjetas = leer('../components/inicio/TarjetasKpi.js')

test('tocar un día pone desde = hasta = ese día y no recorta la serie', () => {
  assert.match(tablero, /onSeleccionar=\{elegirDia\}/)
  assert.match(tablero, /desde: dia, hasta: dia/)
  // Volver a tocar el día marcado regresa a lo que se miraba antes.
  assert.match(tablero, /periodoAntesDelDia/)
  // El gráfico diario es el MANDO: pinta la serie de la base, no el período
  // (los días fuera de un rango a mitad de mes solo se apagan, 2-dic-2026).
  assert.match(tablero, /serieDiasDelPeriodo\(data\.porDia, hoy, periodo, modoDia\)/)
})

test('sin base de comparación lo dice en palabras', () => {
  assert.match(tarjetas, /sin datos para comparar/)
})

test('en modo día compara contra el día promedio', () => {
  assert.match(tarjetas, /día promedio del mes/)
  assert.match(tablero, /promedioDiario\(data\.porDia, hoy, periodo\.desde\)/)
})

test('seis tarjetas: monto, pedidos, unidades, ticket, cobrado y por cobrar', () => {
  for (const t of ['Monto', 'Pedidos', 'Unidades', 'Ticket promedio', 'Cobrado', 'Por cobrar']) assert.match(tarjetas, new RegExp(`'${t}'`))
})

test('la línea del día dice pedidos, unidades y monto', () => {
  assert.match(tablero, /pedidos · \{/)
  assert.match(tablero, /unidades · \{/)
})

const reparto = leer('../components/inicio/RepartoBarra.js')

test('los atrasados muestran el celular completo, los días y el monto', () => {
  assert.match(tablero, /\.CELULAR/)
  assert.match(tablero, /diasDeAtraso\(/)
  // Son ~170: se ven los 10 más viejos y se dice cuántos quedan.
  assert.match(tablero, /atrasados\.slice\(0, 10\)/)
  assert.match(tablero, /y \$\{atrasados\.length - 10\} más/)
})

test('sin_rastro se nombra, no se esconde', () => {
  assert.match(reparto + leer('../components/inicio/BarraFiltrosInicio.js'), /Sin rastro \(no se registró\)/)
  assert.match(tablero, /ETIQUETAS_ORIGEN/)
})

test('☠️ celular: los filtros se pliegan, pero lo que está filtrado sigue a la vista', () => {
  assert.match(barra, /aria-controls="filtros-inicio"/)
  const panel = barra.slice(barra.indexOf('id="filtros-inicio"'), barra.indexOf('Fuera del panel a propósito'))
  assert.ok(panel.includes('tablero-comparar') && !panel.includes('Quitar filtro'))
  assert.match(barra, /top-\[var\(--alto-cabecera-movil\)\] md:top-0/)
})

test('tocar un segmento del reparto aplica ese filtro', () => {
  assert.match(reparto, /aria-pressed=\{sel\}/)
  assert.match(tablero, /<RepartoBarra[^>]*onElegir=\{\(v\) => alternar\('tienda', v\)\}/)
  assert.match(tablero, /<RepartoBarra[^>]*onElegir=\{\(v\) => alternar\('origen', v\)\}/)
})

test('las prendas que más se venden', () => {
  assert.match(tablero, /Prendas que más se venden/)
  assert.match(tablero, /data\.topPrendas/)
})

test('días de atraso: diferencia de calendario, sin zona horaria', async () => {
  const { diasDeAtraso } = await import('../lib/tablero.js')
  assert.strictEqual(diasDeAtraso('2026-11-29', '2026-12-01'), 2)
  assert.strictEqual(diasDeAtraso('2026-11-29T00:00:00', '2026-12-01'), 2)
  assert.strictEqual(diasDeAtraso(null, '2026-12-01'), null)
})

// ─── Revisión final (1-dic-2026) ───────────────────────────────────────────

test('el día 1 «Este mes» NO es modo día: solo lo es un día TOCADO en el gráfico', () => {
  // ☠️ El 1-dic «Este mes» = {12-01, 12-01}. Con `desde === hasta` las cuatro
  // tarjetas decían «= 0 % vs. día promedio» (el promedio era el propio día).
  const c = sinComentarios(tablero)
  assert.doesNotMatch(c, /const modoDia = periodo\.desde === periodo\.hasta\s*$/m)
  assert.match(c, /const modoDia = diaTocado === periodo\.desde && periodo\.desde === periodo\.hasta/)
  // Y el promedio no incluye al día que se compara.
  assert.match(c, /promedioDiario\(data\.porDia, hoy, periodo\.desde\)/)
})

test('una respuesta vieja no pisa a una nueva', () => {
  const c = sinComentarios(tablero)
  assert.match(c, /const pedido = \+\+ultimoPedido\.current/)
  assert.match(c, /if \(pedido !== ultimoPedido\.current\) return/)
})

test('un cambio rápido no deshace el período que aún no confirma la base', () => {
  assert.match(barra, /desde: filtro\.desde \?\? periodo\.desde, hasta: filtro\.hasta \?\? periodo\.hasta/)
  assert.match(tablero, /desde: f\.desde \?\? periodo\.desde, hasta: f\.hasta \?\? periodo\.hasta/)
})

test('escribir la fecha con el teclado no se resetea ni manda basura', () => {
  // Chrome dispara onChange con «0002-11-05» mientras se escribe el año.
  assert.match(barra, /defaultValue=\{periodo\.desde\}/)
  assert.match(barra, /key=\{`d-\$\{periodo\.desde\}`\}/)
  assert.match(barra, /fechaCompleta\(e\.target\.value\)/)
})

test('promedio diario sin el día que se compara', async () => {
  const { promedioDiario } = await import('../lib/tablero.js')
  const porDia = [
    { dia: '2026-12-01', monto: 100, pedidos: 2, unidades: 4 },
    { dia: '2026-12-02', monto: 300, pedidos: 4, unidades: 8 },
  ]
  assert.deepStrictEqual(promedioDiario(porDia, '2026-12-02', '2026-12-02'), { monto: 100, pedidos: 2, unidades: 4 })
  assert.strictEqual(promedioDiario(porDia.slice(0, 1), '2026-12-01', '2026-12-01'), null, 'sin otros días no hay base')
})
