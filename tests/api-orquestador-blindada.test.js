// /api/orquestador: rol de la cookie antes de tocar datos; las medidas solo las cambia ADMIN.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { getNavItems } from '../lib/menu.js'

const raiz = new URL('../app/api/orquestador/', import.meta.url)
const rutas = readdirSync(raiz, { recursive: true }).map(String).filter((r) => r.endsWith('route.js'))
const leer = (r) => readFileSync(new URL(r.split('\\').join('/').replace(/\[/g, '%5B').replace(/\]/g, '%5D'), raiz), 'utf8')

test('☠️ cada método del orquestador pide el rol antes que nada', () => {
  assert.equal(rutas.length, 4)
  for (const r of rutas) {
    for (const m of leer(r).split(/export async function /).slice(1)) {
      const lineas = m.split('\n')
      assert.match(lineas[1], /contextoOrquestador\(\)/, `${r} ${lineas[0]}`)
      assert.match(lineas[2], /if \(!ctx\.ok\) return ctx\.res/, `${r} ${lineas[0]}`)
    }
  }
})

test('☠️ solo ADMIN cambia medidas y leer un arte no cuenta como descarga', () => {
  const put = leer(rutas.find((r) => r.includes('medidas'))).split('export async function PUT')[1]
  assert.ok(put.indexOf("ROL !== 'ADMIN'") > 0 && put.indexOf("ROL !== 'ADMIN'") < put.indexOf('guardarMedida('))
  assert.ok(!leer(rutas.find((r) => r.includes('arte'))).includes('registrarDescarga'))
})

test('el menú lo muestra a ADMIN y DISEÑO, a nadie más', () => {
  const ve = (rol) => getNavItems({ rol, accesos: [] }).some((n) => n.href === '/dashboard/orquestador')
  assert.ok(ve('ADMIN') && ve('DISEÑO'))
  for (const rol of ['VENDEDOR', 'CORTE', 'DESPACHO', 'ESTAMPADO']) assert.ok(!ve(rol), rol)
})
