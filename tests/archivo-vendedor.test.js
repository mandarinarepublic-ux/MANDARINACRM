// El archivo de diseño que adjunta el vendedor en Nuevo pedido debe llegar a la
// biblioteca (R2) y no perderse como pasaba con Cloudinary (§11).
import test from 'node:test'
import assert from 'node:assert'
import { readFileSync, existsSync } from 'node:fs'

const leer = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')

test('☠️ la ruta de pedidos ya no manda el archivo a Cloudinary', () => {
  const src = leer('../app/api/pedidos/route.js')
  assert.ok(!/uploadFileToCloudinary\(item\.archivoDiseno/.test(src), 'sigue subiendo el archivo a Cloudinary')
  assert.ok(!/uploadFileToCloudinary/.test(src), 'ya no debe importar uploadFileToCloudinary')
})

test('las DOS rutas que crean prendas fijan el archivo del vendedor con la función compartida', () => {
  const nuevo = leer('../app/api/pedidos/route.js')
  const ini = nuevo.indexOf('for (let i = 0; i < items.length')
  const fin = nuevo.indexOf('// Pagos (dual-write)')
  assert.ok(ini > 0 && fin > ini, 'no se encontró el bucle de items')
  const bucle = nuevo.slice(ini, fin)
  assert.ok(/fijarArchivoDelVendedor\(/.test(bucle), 'Nuevo pedido no fija el archivo')
  assert.ok(/usuarioId:\s*vendedorId/.test(bucle))
  assert.ok(!/item\.usuarioId|body\.usuarioId/.test(bucle))

  const editar = leer('../app/api/pedidos/[id]/route.js')
  const bloque = editar.slice(editar.indexOf('if (body.nuevoItem)'), editar.indexOf('// ── Nuevo pago'))
  assert.ok(/fijarArchivoDelVendedor\(/.test(bloque), 'Editar pedido no fija el archivo')
  assert.ok(/archivoId:\s*item\.archivoDisenoId/.test(bloque))
  assert.ok(/usuarioId:\s*auth\.usuario\.USUARIO_ID/.test(bloque), 'el usuario sale de la sesión')
  assert.ok(!/_usuarioId/.test(bloque.slice(bloque.indexOf('fijarArchivoDelVendedor'), bloque.indexOf('fijarArchivoDelVendedor') + 300)))
})

test('fijarArchivoDelVendedor: verifica, recorre las áreas y nunca rompe el guardado', () => {
  const src = leer('../lib/disenosRuta.js')
  const ini = src.indexOf('export async function fijarArchivoDelVendedor')
  assert.ok(ini > 0, 'falta la función compartida')
  const f = src.slice(ini)
  assert.ok(/archivoPorId\(/.test(f) && /fijarEnPrendas\(/.test(f) && /areasDe\(/.test(f))
  assert.ok(/origenEleccion:\s*'vendedor'/.test(f) && /llevaCambios:\s*false/.test(f))
  assert.ok(/try \{/.test(f) && /catch \(e\)/.test(f), 'sin try/catch propio')
  assert.ok(/await registrarEvento\(/.test(f) && /fuente:\s*'disenos'/.test(f))
})

test('BuscadorProductos sube el archivo a la biblioteca con ZonaSubida', () => {
  const src = leer('../components/pedido/BuscadorProductos.js')
  assert.ok(!/subirArchivo/.test(src), 'sigue importando subirArchivo (Cloudinary)')
  assert.ok(/import ZonaSubida from '@\/components\/diseno\/ZonaSubida'/.test(src))
  assert.ok(/archivoDisenoId/.test(src) && /archivoDisenoNombre/.test(src))
  assert.ok(!/fotos\.archivoDiseno\b(?!Id|Nombre)/.test(src), 'sigue usando la URL archivoDiseno')
  assert.ok(/Archivo del diseño \(opcional\)/.test(src))
})

test('la prenda ya agregada (ItemProducto) tampoco sube a Cloudinary', () => {
  const src = leer('../components/pedido/ItemProducto.js')
  assert.ok(!/subirArchivo/.test(src))
  assert.ok(/ZonaSubida/.test(src))
})

test('el script de huérfanos de Cloudinary existe y pide las credenciales por entorno', () => {
  const ruta = '../scripts/cloudinary-disenos-huerfanos.mjs'
  assert.ok(existsSync(new URL(ruta, import.meta.url)))
  const src = leer(ruta)
  for (const v of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) assert.ok(src.includes(v))
  assert.ok(src.includes('mandarina-pro/diseno') && src.includes('2026-06-15'))
})
