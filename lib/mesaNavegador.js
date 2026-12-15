// ORQUESTADOR IA, lado navegador: baja los artes de R2, los reduce a 150 puntos por pulgada, arma el
// PDF de cada mesa y lo guarda en la carpeta elegida. Todo en la computadora de quien da clic:
// los archivos pesan demasiado para pasar por Vercel.
import { armarPdfMesa, claveImagen } from './mesaPdf.js'

const PPP = 150
const CALIDAD_JPG = 0.95
const px = (cm) => Math.round((cm / 2.54) * PPP)

async function pedirArte(id) {
  const r = await fetch(`/api/orquestador/arte/${id}`, { cache: 'no-store' })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'No se pudo leer un arte')
  return j
}

/** { [id]: { ancho, alto } } de los artes usados, para avisar antes de armar. */
export async function tamanosDeArtes(ids) {
  const out = {}
  const cola = [...new Set(ids)]
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (cola.length) {
      const id = cola.shift()
      out[id] = await pedirArte(id)
    }
  }))
  return out
}

async function bajarArte(id) {
  for (let intento = 1; ; intento++) {
    try {
      const { url } = await pedirArte(id) // la firma dura 15 minutos: se pide justo antes de usarla
      // Sin caché: si el navegador guardó el archivo al mostrarlo, esa copia viene sin permiso de lectura.
      const r = await fetch(url, { cache: 'no-store' })
      if (!r.ok) throw new Error(`No se pudo bajar un arte (${r.status})`)
      return await r.blob()
    } catch (e) {
      if (intento >= 3) throw e
      await new Promise((ok) => setTimeout(ok, 1500 * intento))
    }
  }
}

const aBlob = (canvas, tipo, calidad) => new Promise((ok, mal) => canvas.toBlob((b) => (b ? ok(b) : mal(new Error('El navegador se quedó sin memoria al preparar un arte'))), tipo, calidad))

// El arte al tamaño más grande que se usa en la mesa (nunca más grande que el original).
async function prepararArte(bm, w, h, girada) {
  const aw = Math.min(bm.width, px(w))
  const ah = Math.min(bm.height, px(h))
  const canvas = document.createElement('canvas')
  canvas.width = girada ? ah : aw
  canvas.height = girada ? aw : ah
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  if (girada) { ctx.translate(0, aw); ctx.rotate(-Math.PI / 2) }
  ctx.drawImage(bm, 0, 0, aw, ah)
  const blob = await aBlob(canvas, 'image/jpeg', CALIDAD_JPG)
  const im = { jpeg: new Uint8Array(await blob.arrayBuffer()), ancho: canvas.width, alto: canvas.height }
  canvas.width = canvas.height = 0 // libera la memoria ya, sin esperar al navegador
  return im
}

/** La etiqueta en ESPEJO (se lee bien una vez impresa), en 1 bit. */
function etiquetaEspejo(texto) {
  const FUENTE = 'bold 100px Arial, Helvetica, sans-serif'
  const canvas = document.createElement('canvas')
  let ctx = canvas.getContext('2d')
  ctx.font = FUENTE
  const ancho = Math.ceil(ctx.measureText(texto).width) + 10
  const alto = 112
  canvas.width = ancho
  canvas.height = alto
  ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, ancho, alto)
  ctx.translate(ancho, 0)
  ctx.scale(-1, 1)
  ctx.fillStyle = '#000'
  ctx.font = FUENTE
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(texto, 5, 88)
  const d = ctx.getImageData(0, 0, ancho, alto).data
  const fila = Math.ceil(ancho / 8)
  const bits = new Uint8Array(fila * alto).fill(255)
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      if (d[(y * ancho + x) * 4] < 128) bits[y * fila + (x >> 3)] &= ~(0x80 >> (x & 7))
    }
  }
  return { bits, ancho, alto }
}

/**
 * Arma el PDF de una mesa. `guardados` (Map id → Blob) conserva los artes que sirven para las
 * mesas que siguen. onAvance(0..1). Devuelve un Blob.
 */
export async function armarMesa(mesa, piezas, guardados, onAvance = () => {}) {
  const porId = new Map(piezas.map((p) => [p.id, p]))
  const porArte = new Map()
  const colocadas = mesa.piezas.map((q) => {
    const p = porId.get(q.id)
    const clave = claveImagen(p.arteId, q.girada)
    if (!porArte.has(p.arteId)) porArte.set(p.arteId, new Map())
    const usos = porArte.get(p.arteId)
    const u = usos.get(q.girada) || { w: 0, h: 0 }
    usos.set(q.girada, { w: Math.max(u.w, p.w), h: Math.max(u.h, p.h) })
    return { x: q.x, y: q.y, ancho: q.ancho, alto: q.alto, clave, etiqueta: p.etiqueta }
  })
  const imagenes = new Map()
  let hechos = 0
  for (const [id, usos] of porArte) {
    if (!guardados.has(id)) guardados.set(id, await bajarArte(id))
    const bm = await createImageBitmap(guardados.get(id))
    try {
      for (const [girada, { w, h }] of usos) imagenes.set(claveImagen(id, girada), await prepararArte(bm, w, h, girada))
    } finally { bm.close() }
    onAvance(++hechos / (porArte.size + 1))
  }
  const etiquetas = new Map([...new Set(colocadas.map((c) => c.etiqueta))].map((t) => [t, etiquetaEspejo(t)]))
  return new Blob(armarPdfMesa({ largo: mesa.largo, colocadas, imagenes, etiquetas }), { type: 'application/pdf' })
}

// ── CARPETA ─────────────────────────────────────────────────────────────────

export const puedeElegirCarpeta = () => typeof window !== 'undefined' && !!window.showDirectoryPicker

/** Pide la carpeta (tiene que llamarse directo desde el clic). null = la persona canceló. */
export async function elegirCarpeta() {
  try {
    return await window.showDirectoryPicker({ id: 'orquestador', mode: 'readwrite' })
  } catch (e) {
    if (e?.name === 'AbortError') return null
    throw e
  }
}

const existe = (carpeta, nombre) => carpeta.getFileHandle(nombre).then(() => true, (e) => {
  if (e?.name === 'NotFoundError') return false
  throw e
})

/**
 * Guarda sin pisar nada: si el nombre ya existe, agrega (2), (3)… Comprueba que quedó entero.
 * Devuelve { nombre, archivo } (`archivo` = permiso para volver a abrirlo; null si fue a Descargas).
 */
export async function guardarPdf(carpeta, nombre, blob) {
  if (!carpeta) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = nombre
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
    return { nombre, archivo: null }
  }
  let final = nombre
  for (let n = 2; await existe(carpeta, final); n++) final = nombre.replace(/\.pdf$/, ` (${n}).pdf`)
  const archivo = await carpeta.getFileHandle(final, { create: true })
  const w = await archivo.createWritable()
  await w.write(blob)
  await w.close()
  if ((await archivo.getFile()).size !== blob.size) throw new Error(`«${final}» no se guardó completo`)
  return { nombre: final, archivo }
}

// ── VOLVER A ABRIR ──────────────────────────────────────────────────────────
// Una página no puede abrir el Explorador de Windows. Sí puede guardar el permiso del archivo y de la
// carpeta (en este navegador, por proyecto) y con eso mostrar el PDF o la ventana de archivos ahí.

function enAlmacen(modo, hacer) {
  return new Promise((ok, mal) => {
    const abrir = indexedDB.open('orquestador', 1)
    abrir.onupgradeneeded = () => abrir.result.createObjectStore('guardados')
    abrir.onerror = () => mal(abrir.error)
    abrir.onsuccess = () => {
      const bd = abrir.result
      const t = bd.transaction('guardados', modo)
      const pedido = hacer(t.objectStore('guardados'))
      t.oncomplete = () => { bd.close(); ok(pedido.result) }
      t.onerror = t.onabort = () => { bd.close(); mal(t.error) }
    }
  })
}

/** datos = { carpeta, archivos: [{ nombre, archivo }] }. Si falla no importa: solo se pierde el enlace. */
export const recordarGuardados = (proyectoId, datos) => enAlmacen('readwrite', (s) => s.put(datos, proyectoId)).catch(() => {})
export const guardadosDe = (proyectoId) => enAlmacen('readonly', (s) => s.get(proyectoId)).catch(() => null)

/** Abre en otra pestaña un PDF ya guardado. */
export async function abrirPdf(archivo) {
  if (await archivo.queryPermission({ mode: 'read' }) !== 'granted' && await archivo.requestPermission({ mode: 'read' }) !== 'granted') {
    throw new Error('El navegador no dio permiso para abrir el archivo')
  }
  let f
  try { f = await archivo.getFile() } catch (e) {
    throw new Error(e?.name === 'NotFoundError' ? 'Ese PDF ya no está en la carpeta: lo movieron, lo borraron o le cambiaron el nombre' : 'No se pudo abrir el PDF')
  }
  const url = URL.createObjectURL(f)
  setTimeout(() => URL.revokeObjectURL(url), 10 * 60000)
  if (!window.open(url, '_blank')) throw new Error('El navegador bloqueó la pestaña nueva: permite las ventanas emergentes del CRM')
}

/** La ventana de archivos de Windows, ubicada en la carpeta. Lo que se elija ahí, se abre. */
export async function abrirCarpeta(carpeta) {
  let elegidos
  try {
    elegidos = await window.showOpenFilePicker({ startIn: carpeta, types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }] })
  } catch (e) {
    if (e?.name === 'AbortError') return
    throw new Error('No se pudo abrir la carpeta')
  }
  await abrirPdf(elegidos[0])
}
