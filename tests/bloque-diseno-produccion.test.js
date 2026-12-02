// Bloque de diseño en Producción: se vigila leyendo el fuente (convención del repo).
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8')

test('la bandeja de Producción adjunta DISENOS con una llamada a vinculosDePedidos, sin caerse', () => {
  const src = leer('lib/db/produccion.js')
  assert.match(src, /vinculosDePedidos\(/)
  assert.equal((src.match(/vinculosDePedidos\(/g) || []).length, 1, 'una sola llamada para toda la bandeja')
  assert.match(src, /DISENOS/)
  // El fallo de la biblioteca se anota y la bandeja sigue.
  const i = src.indexOf('vinculosDePedidos(')
  const ventana = src.slice(Math.max(0, i - 200), i + 900)
  assert.match(ventana, /try\s*\{/)
  assert.match(ventana, /catch/)
  assert.match(ventana, /await registrarEvento\(/)
  assert.match(ventana, /fuente:\s*'disenos'/)
})

test('ItemCard renderiza <BloqueDiseno', () => {
  const src = leer('app/dashboard/produccion/page.js')
  assert.match(src, /import BloqueDiseno from/)
  assert.match(src, /<BloqueDiseno/)
  assert.match(src, /itemsDelPedido=/)
})

test('el CASO 2 aprueba al quedar LISTO y deshace al salir de LISTO, sin tumbar el subestado', () => {
  const src = leer('app/api/pedidos/item/[id]/route.js')
  assert.match(src, /aprobarPorListo\(/)
  assert.match(src, /deshacerAprobacion\(/)
  assert.match(src, /=== 'LISTO'/)
  assert.match(src, /!== 'LISTO'/)
  // El gancho va después de guardar el subestado, dentro de try/catch propio.
  const iGuardar = src.indexOf('await updateSubestado(id, nuevoEstado, areaRol)')
  const iGancho = src.indexOf('aprobarPorListo(')
  assert.ok(iGuardar > 0 && iGancho > iGuardar, 'el gancho va tras updateSubestado')
  const tramo = src.slice(src.lastIndexOf('try {', iGancho), iGancho)
  assert.ok(!tramo.includes('}\n'), 'aprobarPorListo está dentro de un try abierto')
  assert.match(src.slice(iGancho, iGancho + 1500), /catch[\s\S]*registrarEvento\(/)
  // El subestado anterior se lee ANTES de escribir.
  assert.ok(src.indexOf('parseSubestados(item.SUBESTADO') < iGuardar)
})

test('BloqueDiseno: descargas como <a href>, «¿Lleva cambios?» sin window.confirm', () => {
  const src = leer('components/diseno/BloqueDiseno.js')
  assert.match(src, /<a\s/)
  assert.match(src, /\/api\/disenos\/archivo\//)
  assert.match(src, /usb=1/)
  assert.match(src, /\/api\/disenos\/prenda/)
  assert.match(src, /ZonaSubida/)
  assert.ok(!/window\.confirm|\bconfirm\(/.test(src))
})

test('un solo oyente en la página; BloqueDiseno no guarda diseños en estado propio', () => {
  const pagina = leer('app/dashboard/produccion/page.js')
  assert.equal((pagina.match(/addEventListener\('disenos:actualizado'/g) || []).length, 1)
  assert.match(pagina, /itemsFiltrados: mezclar\(p\.itemsFiltrados/)
  assert.match(pagina, /items: mezclar\(p\.items/)
  const bloque = leer('components/diseno/BloqueDiseno.js')
  assert.ok(!/locales|addEventListener/.test(bloque), 'sin estado local de diseños ni oyentes')
  assert.match(bloque, /dispatchEvent\(/)
})

test('si la biblioteca falla, el evento es warn (error mandaría Telegram en cada carga)', () => {
  const src = leer('lib/db/produccion.js')
  const i = src.indexOf("fuente: 'disenos'")
  assert.match(src.slice(i, i + 80), /nivel: 'warn'/)
})

test('BloqueDiseno: subir y «¿Lleva cambios?» solo si puedeFijarDiseno; el resto solo descarga', () => {
  const src = readFileSync(new URL('../components/diseno/BloqueDiseno.js', import.meta.url), 'utf8')
  assert.match(src, /puedeFijarDiseno\(user, b\.area, \{ esDuenoPedido: false \}\)/)
  assert.match(src, /puedeFijar && <ZonaSubida/)
  assert.match(src, /b\.estado === 'sin' && puedeFijar/)
  assert.match(src, /!puedeFijar \? null/)
})

test('item/[id]: la aprobación solo se deshace al volver a un estado anterior a LISTO', () => {
  const src = readFileSync(new URL('../app/api/pedidos/item/[id]/route.js', import.meta.url), 'utf8')
  assert.match(src, /debeDeshacerAprobacion\(previo, nuevoEstado\)/)
})
