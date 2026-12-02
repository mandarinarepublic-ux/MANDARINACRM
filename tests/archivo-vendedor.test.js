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

test('la ruta de pedidos fija el archivo del vendedor en la prenda, sin romper el pedido', () => {
  const src = leer('../app/api/pedidos/route.js')
  const ini = src.indexOf('for (let i = 0; i < items.length')
  const fin = src.indexOf('// Pagos (dual-write)')
  assert.ok(ini > 0 && fin > ini, 'no se encontró el bucle de items')
  const bucle = src.slice(ini, fin)
  assert.ok(/fijarEnPrendas\(/.test(bucle), 'falta fijarEnPrendas dentro de la creación de items')
  assert.ok(/archivoPorId\(/.test(bucle), 'falta verificar el archivo con archivoPorId')
  assert.ok(/areasDe\(/.test(bucle), 'falta recorrer las áreas con areasDe')
  assert.ok(/origenEleccion:\s*'vendedor'/.test(bucle))
  assert.ok(/llevaCambios:\s*false/.test(bucle))
  assert.ok(/registrarEvento\(/.test(bucle) && /fuente:\s*'disenos'/.test(bucle), 'el fallo se registra, no se traga')
  // el usuario sale de la sesión, no del cuerpo
  assert.ok(/usuarioId:\s*usuario\.USUARIO_ID/.test(bucle) || /usuarioId:\s*vendedorId/.test(bucle))
  assert.ok(!/item\.usuarioId|body\.usuarioId/.test(bucle))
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
