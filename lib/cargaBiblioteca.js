// lib/cargaBiblioteca.js — Reglas PURAS de la carga masiva de la biblioteca (discos → R2 → base).
// El script local sube los archivos a R2 y deja un registro JSONL (un diseño por línea) en
// `cargas/*.jsonl` del mismo bucket; la ruta /api/admin/biblioteca-carga lo lee y lo guarda
// con la conexión del CRM. Acá solo está cómo se lee y se transforma ese registro.

export const COLECCIONES_CARGA = ['anime', 'mandarina', 'dtf', 'bordados_propios', 'otras']
const ORIGENES = ['propio', 'personaje', 'cliente', 'marca', 'tercero']

/** Solo registros de la carpeta `cargas/` del bucket, con nombre simple. */
export const esManifiestoValido = (key) => /^cargas\/[A-Za-z0-9._-]+\.jsonl$/.test(String(key || ''))

const texto = (v, max) => (v == null || v === '' ? null : String(v).slice(0, max))
const md5Valido = (m) => /^[0-9a-f]{32}$/.test(String(m || ''))

/**
 * Lee el JSONL. Un diseño repetido (relanzado a la mitad) queda UNA vez: gana la última línea.
 * Las líneas rotas (corte a mitad de escritura) se cuentan y se saltan.
 */
export function leerManifiesto(contenido) {
  const porClave = new Map()
  let rotas = 0
  for (const linea of String(contenido || '').split('\n')) {
    if (!linea.trim()) continue
    try {
      const r = JSON.parse(linea)
      if (r && r.clave && Array.isArray(r.archivos)) porClave.set(r.clave, r)
      else rotas++
    } catch { rotas++ }
  }
  return { registros: [...porClave.values()], rotas }
}

/** La fila de crm.disenos de un registro. */
export function filaDiseno(r) {
  return {
    nombre: texto(r.nombre, 200) || 'Sin nombre',
    area: r.area === 'BORDADO' ? 'BORDADO' : null,
    origen: ORIGENES.includes(r.origen) ? r.origen : 'propio',
    coleccion: COLECCIONES_CARGA.includes(r.coleccion) ? r.coleccion : 'otras',
    franquicia: texto(r.franquicia, 80),
    personaje: texto(r.personaje, 120),
    categoria: texto(r.categoria, 120),
    carpeta_origen: texto(r.carpeta_origen, 500),
    clave_carga: String(r.clave).slice(0, 1000),
    creado_por: 'carga-inicial',
  }
}

/**
 * Las filas de crm.diseno_archivos de un registro ya creado (con su id).
 * La clave R2 tiene que ser la del md5 (disenos/<md5>.<ext>): si no, el archivo no se usa.
 */
export function filasArchivos(r, disenoId) {
  return (r.archivos || [])
    .filter((a) => md5Valido(a.md5) && a.r2_key === `disenos/${a.md5}.${a.ext}` && Number(a.bytes) > 0)
    .map((a) => ({
      diseno_id: disenoId,
      r2_key: a.r2_key,
      nombre_original: texto(a.nombre_original, 300) || `${a.md5}.${a.ext}`,
      ext: String(a.ext).toLowerCase().slice(0, 10),
      bytes: Number(a.bytes),
      md5: a.md5,
      version: 1,
      estado: 'sin_aprobar',
      subido_por: 'carga-inicial',
      talla: texto(a.talla, 20),
      ruta_origen: texto(a.ruta_origen, 500),
    }))
}

/** Sin repetir md5 (la base no repite archivos): se queda el primero. */
export function sinMd5Repetidos(filas) {
  const vistos = new Set()
  return filas.filter((f) => !vistos.has(f.md5) && vistos.add(f.md5))
}

/** Dirección (dentro del CRM) de la vista previa generada desde el archivo con ese md5. */
export const urlMuestra = (md5) => `/api/disenos/muestra/${md5}`

/**
 * Lee `muestras.jsonl` (lo deja el generador de vistas previas: una línea por diseño,
 * `{clave, md5, fuente…}` o `{clave, error}`) → `[{ clave, url }]` para los que tienen imagen.
 * Gana la última línea de cada clave; las rotas y las de error se saltan.
 */
export function leerMuestras(contenido) {
  const porClave = new Map()
  for (const linea of String(contenido || '').split('\n')) {
    if (!linea.trim()) continue
    try {
      const r = JSON.parse(linea)
      if (!r?.clave) continue
      if (md5Valido(r.md5) && !r.error) porClave.set(r.clave, { clave: String(r.clave).slice(0, 1000), url: urlMuestra(r.md5) })
      else porClave.delete(r.clave)
    } catch { /* línea cortada */ }
  }
  return [...porClave.values()]
}
