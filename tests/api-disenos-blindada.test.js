// /api/disenos: la identidad sale SIEMPRE de la cookie (mismo criterio que
// api-cotizaciones-blindada.test.js). Se lee el fuente como texto.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const sinComentarios = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')

const raiz = new URL('../app/api/disenos', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const rutas = []
;(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n)
    if (statSync(p).isDirectory()) walk(p)
    else if (n === 'route.js') rutas.push({ p, t: sinComentarios(readFileSync(p, 'utf8')) })
  }
})(raiz)

test('existen las cuatro rutas de diseños', () => {
  const nombres = rutas.map((r) => r.p.split('\\').join('/').split('/api/disenos/')[1]).sort()
  assert.deepStrictEqual(nombres, [
    'archivo/[id]/route.js', 'confirmar/route.js', 'prenda/route.js', 'subida/route.js',
  ])
})

test('☠️ cada ruta llama a contextoDisenos( antes de tocar la base o el repositorio', () => {
  for (const { p, t } of rutas) {
    // Sin los import (que nombran el repositorio pero no lo usan).
    const cuerpo = t.replace(/^import[\s\S]*?from\s+'[^']+'\s*$/gm, '')
    const ctx = cuerpo.indexOf('contextoDisenos(')
    assert.ok(ctx >= 0, `${p} no llama a contextoDisenos(`)
    for (const peligro of ['getSupabase', 'archivoPor', 'crearArchivo', 'fijarEnPrendas',
      'vinculosDePedidos', 'marcarLlevaCambios', 'registrarDescarga', 'getPedidoById', 'cabecera(', 'urlSubida(', 'urlDescarga(']) {
      const i = cuerpo.indexOf(peligro)
      if (i >= 0) assert.ok(ctx < i, `${p} usa ${peligro} antes de contextoDisenos(`)
    }
  }
})

test('☠️ ninguna ruta lee rol/usuario/vendedor de la url', () => {
  for (const { p, t } of rutas) {
    for (const k of ['rol', 'usuario', 'vendedor', 'usuarioId', '_usuarioId']) {
      assert.ok(!new RegExp(`searchParams\\.get\\('${k}'\\)`).test(t), `${p} lee ?${k}= de la url`)
    }
  }
})

test('☠️ ninguna ruta lee usuarioId/_usuarioId del body', () => {
  for (const { p, t } of rutas) {
    assert.ok(!/body\??\.\s*_?usuarioId/.test(t), `${p} lee usuarioId del body`)
    assert.ok(!/\{[^}]*\b_?usuarioId\b[^}]*\}\s*=\s*(body|await req)/.test(t),
      `${p} desestructura usuarioId del body`)
    assert.ok(!/body\??\.\s*(rol|vendedor)\b/.test(t), `${p} lee rol/vendedor del body`)
  }
})

test('los errores se anotan con registrarEvento de fuente disenos', () => {
  for (const { p } of rutas) {
    const t = readFileSync(p, 'utf8')
    assert.ok(/await registrarEvento\(/.test(t) || /errorDisenos\(/.test(t), `${p} no anota errores`)
  }
})

test('☠️ ninguna ruta deduce el pedido del texto del item_id', () => {
  for (const { p, t } of rutas) {
    assert.ok(!/itemId\s*\.\s*(replace|split|slice)\(/.test(t), `${p} deduce el pedido del texto del item_id`)
  }
})
