// Subir artes a la Biblioteca marcando qué pieza es cada uno, desde el ORQUESTADOR IA.
// Usa el mismo camino que «Subir diseños»: R2 directo + POST /api/disenos/biblioteca.
import { postJson, subirAR2, subirBlob } from './subirDiseno.js'
import { fotoDeImagen } from './fotoDeImagen.js'
import { cambiosDeMarca } from './orquestador.js'

export async function pedirJson(url, opciones) {
  const r = await fetch(url, { cache: 'no-store', ...opciones })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'No se pudo completar. Revisa tu conexión y vuelve a intentar.')
  return j
}

export const mandarJson = (url, method, body) => pedirJson(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export const fichaDe = (id) => pedirJson(`/api/disenos/${id}`).then((j) => j.ficha)

/** Guarda en la Biblioteca que `archivoId` es `marca` (y deja de serlo el que lo era en ese diseño). */
export async function marcarArte(archivos, archivo, marca) {
  for (const c of cambiosDeMarca(archivos, archivo, marca)) await mandarJson(`/api/disenos/archivo/${c.id}/piezas`, 'PATCH', { piezas: c.piezas })
}

/**
 * Sube artes: `lista` = [{ marca, file }]. Con `disenoId` los agrega a ese diseño; si no, crea uno
 * con `datos` { nombre, coleccion, origen }. onAvance(texto, 0..1).
 * Devuelve { disenoId, artes: { [marca]: { id, nombre, md5 } } }.
 */
export async function subirArtes(lista, { disenoId = null, datos = null, onAvance = () => {} } = {}) {
  const subidos = []
  let muestraMd5 = null
  for (const [i, { marca, file }] of lista.entries()) {
    const avance = (p) => onAvance(`Subiendo ${file.name}`, (i + p) / lista.length)
    avance(0)
    const r = await subirAR2(file, { onFase: (fase, p) => avance(fase === 'huella' ? (p || 0) * 0.2 : 0.2 + (p || 0) * 0.7) })
    // Cada arte con su foto chica: en el Orquestador se elige a ojo.
    const foto = await fotoDeImagen(file)
    if (foto) {
      try {
        const m = await postJson('/api/disenos/biblioteca/muestra', { md5: r.md5 })
        if (!m.existe) await subirBlob(m.url, foto)
        if (!muestraMd5) muestraMd5 = r.md5
      } catch { /* sin foto no se cae la subida */ }
    }
    subidos.push({ ...r, marca })
  }
  onAvance('Guardando en la Biblioteca', 1)
  // El mismo archivo puede ir en dos piezas (espalda y mangas): se registra una sola vez.
  const unicos = [...new Map(subidos.map((s) => [s.md5, { md5: s.md5, bytes: s.bytes, nombre: s.nombre, key: s.key }])).values()]
  // Si parte de los artes ya estaba en UNA ficha, lo nuevo va a esa misma: dos fichas del mismo
  // diseño, cada una con la mitad de las piezas, no le sirven a nadie.
  const fichas = new Set(subidos.filter((s) => s.archivo).map((s) => s.archivo.diseno_id))
  const enFicha = disenoId || (fichas.size === 1 ? [...fichas][0] : null)
  const r = await postJson('/api/disenos/biblioteca', { ...(enFicha ? { disenoId: enFicha } : datos), archivos: unicos, muestraMd5 })
  const destino = enFicha || r.diseno?.id || r.yaEstaban?.[0]?.disenoId
  const porMd5 = new Map([...subidos.filter((s) => s.archivo).map((s) => [s.md5, s.archivo]), ...(r.archivos || []).map((a) => [a.md5, a])])
  let archivos = (await fichaDe(destino)).archivos
  const artes = {}
  for (const s of subidos) {
    const a = archivos.find((x) => x.md5 === s.md5) || porMd5.get(s.md5)
    if (!a) throw new Error(`«${s.nombre}» se subió pero no quedó en la Biblioteca. Vuelve a intentar.`)
    const cambios = cambiosDeMarca(archivos, a, s.marca)
    for (const c of cambios) await mandarJson(`/api/disenos/archivo/${c.id}/piezas`, 'PATCH', { piezas: c.piezas })
    archivos = archivos.map((x) => ({ ...x, piezas: cambios.find((c) => c.id === x.id)?.piezas ?? x.piezas }))
    artes[s.marca] = { id: a.id, nombre: a.nombre_original || s.nombre, md5: s.md5 }
  }
  return { disenoId: destino, artes }
}
