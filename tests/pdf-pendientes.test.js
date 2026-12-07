// El PDF de pendientes de Producción, el botón de orden y los filtros siempre a la vista.
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { textoPdf, textoAreaEstado, urlMiniatura, fotosDe, dibujarPdfPendientes } from '../lib/pdf-pendientes.js'
import { comparadorOrden, siguienteOrden } from '../lib/orden-produccion.js'

const { jsPDF } = createRequire(import.meta.url)('jspdf')
const src = readFileSync(new URL('../app/dashboard/produccion/page.js', import.meta.url), 'utf8')

test('orden: más antiguo, más nuevo, y sin fecha al final en los dos', () => {
  const P = (id, f) => ({ PEDIDO_ID: id, FECHA_PEDIDO: f })
  const lista = [P('MAN-XAV-2', '2026-11-05T10:00:00Z'), P('X-9', ''), P('MAN-JAC-3', '2026-11-05T10:00:00Z'), P('MAN-AND-1', '2026-10-16T03:00:00Z')]
  const ids = (o) => [...lista].sort(comparadorOrden(o)).map((p) => p.PEDIDO_ID)
  assert.deepStrictEqual(ids('ANTIGUOS'), ['MAN-AND-1', 'MAN-XAV-2', 'MAN-JAC-3', 'X-9'])
  assert.deepStrictEqual(ids('NUEVOS'), ['MAN-JAC-3', 'MAN-XAV-2', 'MAN-AND-1', 'X-9'])
})

test('el botón da la vuelta y un valor raro vuelve a Urgencia', () => {
  assert.strictEqual(siguienteOrden('URGENCIA'), 'ANTIGUOS')
  assert.strictEqual(siguienteOrden('ANTIGUOS'), 'NUEVOS')
  assert.strictEqual(siguienteOrden('NUEVOS'), 'URGENCIA')
  assert.strictEqual(siguienteOrden('???'), 'URGENCIA')
})

test('los emojis se quitan; tildes, ñ y saltos de línea se quedan', () => {
  assert.strictEqual(textoPdf('🎨 Diseño “Ñandú” — sí…\nespalda'), 'Diseño "Ñandú" - sí...\nespalda')
})

test('con dos áreas dice el estado de cada una', () => {
  assert.strictEqual(textoAreaEstado({ AREA: 'ESTAMPADO + BORDADO', SUBESTADO: 'ESTAMPADO:LISTO|BORDADO:SOLICITADO' }),
    'Estampado: Listo · Bordado: Solicitado')
  assert.strictEqual(textoAreaEstado({ AREA: 'BORDADO', SUBESTADO: '' }), 'Bordado: Solicitado')
})

test('miniaturas livianas en Shopify y Cloudinary', () => {
  assert.strictEqual(urlMiniatura('https://cdn.shopify.com/a.png?v=1&width=1200'), 'https://cdn.shopify.com/a.png?v=1&width=240')
  assert.strictEqual(urlMiniatura('https://cdn.shopify.com/a.png?v=1'), 'https://cdn.shopify.com/a.png?v=1&width=240')
  assert.match(urlMiniatura('https://res.cloudinary.com/x/image/upload/v12/a.jpg'), /upload\/w_240,h_240,c_limit,q_auto,f_jpg\/v12\/a\.jpg$/)
  assert.strictEqual(urlMiniatura('https://otra.com/a.jpg'), 'https://otra.com/a.jpg')
})

const item = (extra = {}) => ({ AREA: 'BORDADO', SUBESTADO: 'SOLICITADO', PRODUCTO_NOMBRE: 'HOODIE', CANTIDAD: '1', ...extra })

// Se anota lo que se manda a escribir: el PDF comprimido no se puede leer.
function dibujar(pedidos) {
  const escrito = []
  function Espia(opciones) {
    const doc = new jsPDF(opciones)
    const original = doc.text
    doc.text = function (x, ...r) { escrito.push(String(x)); return original.call(this, x, ...r) }
    return doc
  }
  const pdf = dibujarPdfPendientes(Espia, { pedidos, titulo: 'T' })
  return { escrito, hojas: pdf.getNumberOfPages() }
}

test('salen TODOS los pedidos y prendas, aunque ocupen muchas hojas', () => {
  const pedidos = Array.from({ length: 120 }, (_, i) => ({
    PEDIDO_ID: `MAN-${i}`, itemsFiltrados: [0, 1, 2].map((n) => item({ PRODUCTO_NOMBRE: `PRENDA-${i}-${n}-` })),
  }))
  const { escrito, hojas } = dibujar(pedidos)
  const junto = escrito.join('|')
  assert.ok(hojas > 5)
  for (let i = 0; i < 120; i++) for (const n of [0, 1, 2]) assert.ok(junto.includes(`PRENDA-${i}-${n}-`))
})

test('una nota más larga que una hoja no pierde renglones', () => {
  const nota = Array.from({ length: 150 }, (_, i) => `renglon${i}.`).join('\n')
  const { escrito, hojas } = dibujar([{ PEDIDO_ID: 'A', itemsFiltrados: [item({ NOTAS_AREA: nota })] }])
  assert.ok(hojas >= 3)
  for (let i = 0; i < 150; i++) assert.ok(escrito.some((t) => t.includes(`renglon${i}.`)), `falta ${i}`)
})

test('la entrega no se corre de día y el pedido incompleto avisa', () => {
  const { escrito } = dibujar([{ PEDIDO_ID: 'A', COMPLETO: false, FECHA_ENTREGA_PROMETIDA: '2026-12-10T00:00:00+00:00', itemsFiltrados: [item()] }])
  assert.ok(escrito.some((t) => t.includes('Entrega: 10Dic2026')))
  assert.ok(escrito.some((t) => t.includes('le faltan prendas')))
})

test('la misma foto se baja una vez', () => {
  const f = { FOTO_PECHO_URL: 'https://x/a.jpg' }
  assert.deepStrictEqual(fotosDe([{ itemsFiltrados: [item(f), item(f), item()] }]), ['https://x/a.jpg'])
})

test('☠️ la pantalla manda al PDF la lista FILTRADA entera, no la página de 20', () => {
  const i = src.indexOf('await descargarPdfPendientes(')
  assert.ok(i > 0)
  const cuerpo = src.slice(src.indexOf('async function handlePdfPendientes'), i + 200)
  assert.ok(/= filtered\b/.test(cuerpo) && !/paginados/.test(cuerpo))
  assert.ok(/estado === 'INCOMPLETO'/.test(cuerpo), 'una lista incompleta no se entrega al taller como completa')
})

test('un filtro sin control a la vista sigue saliendo como chip', () => {
  assert.ok(src.includes('chipsActivos.filter(c => !conControl.includes(c.clave))'))
})
