// Lista los archivos de diseño que los vendedores subieron a Cloudinary desde
// 2026-06-15 y que NUNCA llegaron a una prenda (el bug del §11: se subían a
// `mandarina-pro/diseno` desde el navegador, pero el servidor los perdía).
// Se rescatan en la fase 2, en la carga inicial de la biblioteca.
//
// Uso (credenciales por entorno, NO se leen de .env.local):
//   CLOUDINARY_CLOUD_NAME=... CLOUDINARY_API_KEY=... CLOUDINARY_API_SECRET=... \
//     node scripts/cloudinary-disenos-huerfanos.mjs
// Escribe cloudinary-disenos-huerfanos.csv en la carpeta actual.
import { writeFileSync } from 'node:fs'

const PREFIJO = 'mandarina-pro/diseno'   // = `mandarina-pro/${tipo}` de /api/upload-sign
const DESDE = '2026-06-15'
const SALIDA = 'cloudinary-disenos-huerfanos.csv'

const cloud = process.env.CLOUDINARY_CLOUD_NAME
const key = process.env.CLOUDINARY_API_KEY
const secret = process.env.CLOUDINARY_API_SECRET
if (!cloud || !key || !secret) {
  console.error('Faltan variables de entorno: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET.')
  console.error('Pásalas al correr el script (vercel env pull deja los secretos vacíos).')
  process.exit(1)
}
const auth = 'Basic ' + Buffer.from(`${key}:${secret}`).toString('base64')

async function listar(tipo) {
  const filas = []
  let cursor = ''
  do {
    const url = new URL(`https://api.cloudinary.com/v1_1/${cloud}/resources/${tipo}`)
    url.searchParams.set('type', 'upload')
    url.searchParams.set('prefix', PREFIJO)
    url.searchParams.set('max_results', '500')
    if (cursor) url.searchParams.set('next_cursor', cursor)
    const res = await fetch(url, { headers: { Authorization: auth } })
    if (!res.ok) throw new Error(`Cloudinary ${tipo}: ${res.status} ${await res.text()}`)
    const data = await res.json()
    for (const r of data.resources || []) {
      if (String(r.created_at || '').slice(0, 10) >= DESDE) {
        filas.push({ public_id: r.public_id, bytes: r.bytes, creado: r.created_at, url: r.secure_url })
      }
    }
    cursor = data.next_cursor || ''
  } while (cursor)
  return filas
}

const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

const todas = []
for (const tipo of ['raw', 'image']) {
  const f = await listar(tipo)
  console.log(`${tipo}: ${f.length}`)
  todas.push(...f)
}
todas.sort((a, b) => a.creado.localeCompare(b.creado))
const lineas = ['public_id,bytes,creado,url', ...todas.map(r => [r.public_id, r.bytes, r.creado, r.url].map(csv).join(','))]
writeFileSync(SALIDA, lineas.join('\n') + '\n', 'utf8')
console.log(`Total: ${todas.length} archivos desde ${DESDE} -> ${SALIDA}`)
