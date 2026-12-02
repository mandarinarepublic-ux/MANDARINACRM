// Repositorio de la biblioteca de diseños: vigila por TEXTO las trampas de
// PostgREST (tope de 1000 filas, URL larga con muchos ids) y el armado de selects.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'

const sinComentarios = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
const fuente = sinComentarios(readFileSync(new URL('../lib/db/disenos.js', import.meta.url), 'utf8'))

/** Cuerpo de una función exportada, hasta la siguiente `export`. */
function cuerpoDe(nombre) {
  const i = fuente.search(new RegExp(`export (async )?function ${nombre}\\b`))
  assert.ok(i >= 0, `falta la función ${nombre}`)
  const resto = fuente.slice(i + 1)
  const j = resto.search(/\nexport /)
  return j < 0 ? resto : resto.slice(0, j)
}

test('cada .in( está dentro de un bucle por lotes de 200', () => {
  const lineas = fuente.split('\n')
  const idx = lineas.map((l, i) => (l.includes('.in(') ? i : -1)).filter((i) => i >= 0)
  assert.ok(idx.length > 0, 'se esperaban lecturas con .in(')
  for (const i of idx) {
    // Buscar hacia atrás, sin salir de la función, un `for` que avance de 200 en
    // 200 (o recorra `lotes(...)`).
    let f = i
    let ok = false
    while (f >= 0 && !/^(export )?(async )?function /.test(lineas[f])) {
      if (/\bfor\s*\(/.test(lineas[f]) && /(\+=\s*(LOTE|200)\b|of lotes\()/.test(lineas[f])) ok = true
      f--
    }
    assert.ok(ok, `.in( sin lote en la línea ${i + 1}`)
  }
  assert.match(fuente, /const LOTE = 200\b/)
})

test('ningún select( recibe una plantilla concatenada con +', () => {
  assert.ok(!/select\(\s*`[^`]*\$\{/.test(fuente), 'select con plantilla ${}')
  assert.ok(!/select\([^)]*\+/.test(fuente), 'select concatenado con +')
  assert.match(fuente, /\]\.join\(','\)/)
})

test('buscarDisenos y fichaDiseno llevan tope (.limit o .range)', () => {
  assert.match(cuerpoDe('buscarDisenos'), /\.(limit|range)\(/)
  assert.match(cuerpoDe('fichaDiseno'), /\.(limit|range)\(/)
})

test('usa getSupabase() y lanza el mensaje de Supabase', () => {
  assert.match(fuente, /getSupabase\(\)/)
  assert.match(fuente, /throw new Error\(error\.message\)/)
})
