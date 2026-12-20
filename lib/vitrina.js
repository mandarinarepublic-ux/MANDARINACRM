// «Exponer a web»: reglas puras de la vitrina de bordados del personalizador.
// La web nunca consulta el CRM: lee un índice público con SOLO los campos de `indicePublico`.

export const CATEGORIAS_WEB = ['Flores y adornos', 'Bebés y niños', 'Deportes', 'Urbano', 'Frases y letras', 'Animales']
export const MAX_IMAGEN = 2_000_000 // bytes de la imagen (Vercel corta el cuerpo en 4,5 MB)
export const MAX_POR_TANDA = 10

const CARPETAS_DE_TERCEROS = new Set(['clientes', 'empresas', 'colegios'])
const CARPETA_DUDOSA = /MARCA|LOGO|DISNEY|EQUIPO|CLUBES|SELLO|INSIGNIA|MILITAR|UNIFORME/i

/** Código que ve el cliente y viaja en el pedido: lleva el id del diseño del CRM. */
export const codigoWeb = (id) => `BOR-${id}`

/** 'BOR-123' (o 'bor 123') → 123; si no es un código, null. */
export function idDeCodigo(texto) {
  const m = /^\s*BOR[-\s]?(\d{1,9})\s*$/i.exec(String(texto ?? ''))
  return m ? Number(m[1]) : null
}

/** Motivo por el que este diseño NO puede salir a la web, o ''. */
export function motivoBloqueo(d) {
  if (!d || d.eliminado) return 'Ese diseño ya no está en la biblioteca.'
  if (d.origen === 'cliente' || CARPETAS_DE_TERCEROS.has(String(d.categoria ?? '').toLowerCase())) {
    return 'Es de un cliente, empresa o colegio: no se puede mostrar en la web.'
  }
  return ''
}

/** Advertencia (no bloquea): personajes, marcas o archivos comprados. */
export function avisoDerechos(d) {
  if (!d) return ''
  if (d.franquicia || d.personaje || d.origen === 'personaje') return 'Es un personaje con dueño: venderlo en la web puede traer reclamos.'
  if (d.origen === 'marca') return 'Es una marca: venderla en la web puede traer reclamos.'
  if (d.origen === 'tercero' || d.coleccion === 'anime') return 'Es un archivo comprado a terceros: no está permitido revenderlo.'
  if (CARPETA_DUDOSA.test(String(d.carpeta_origen ?? ''))) return 'Viene de una carpeta de marcas, logos o equipos: revisa que no sea de nadie.'
  return ''
}

const malo = (error) => ({ ok: false, error })

/** Valida lo que manda el formulario. `conImagen`: la fila ya tiene imagen guardada. */
export function leerPropuesta(body, { conImagen = false } = {}) {
  const nombre = String(body?.nombre ?? '').replace(/\s+/g, ' ').trim()
  if (nombre.length < 2 || nombre.length > 40) return malo('Escribe un nombre de 2 a 40 letras.')
  if (/[<>]/.test(nombre)) return malo('El nombre no puede llevar < ni >.')
  const categoria = String(body?.categoria ?? '')
  if (!CATEGORIAS_WEB.includes(categoria)) return malo('Elige una categoría.')
  const medida = (v) => Math.round(Number(String(v ?? '').replace(',', '.')) * 10) / 10
  const ancho = medida(body?.ancho_cm), alto = medida(body?.alto_cm)
  if (!(ancho >= 1 && ancho <= 40 && alto >= 1 && alto <= 40)) return malo('Escribe el ancho y el alto en cm (de 1 a 40).')
  const datos = { nombre, categoria, ancho_cm: ancho, alto_cm: alto, prenda_clara: body?.prenda_clara === true }
  if (body?.imagen) {
    const tipo = tipoImagen(body.imagen)
    if (!tipo) return malo('La imagen debe ser PNG o WebP sin fondo.')
    if (bytesDe(body.imagen) > MAX_IMAGEN) return malo('La imagen pesa mucho: usa una de menos de 2 MB.')
    datos.imagen_datos = body.imagen
    datos.imagen_url = null
  } else if (!conImagen) return malo('Sube la imagen del bordado (PNG sin fondo).')
  return { ok: true, datos }
}

/** Mira los primeros bytes, no lo que dice el navegador. 'png' | 'webp' | null */
export function tipoImagen(dataUrl) {
  const m = /^data:image\/(png|webp);base64,([A-Za-z0-9+/]+=*)$/.exec(String(dataUrl ?? ''))
  if (!m) return null
  const b = Buffer.from(m[2].slice(0, 24), 'base64')
  const png = b.length >= 8 && b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
  const webp = b.length >= 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'
  return m[1] === 'png' && png ? 'png' : m[1] === 'webp' && webp ? 'webp' : null
}

const bytesDe = (dataUrl) => Math.floor((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75)

/** Versión de Cloudinary a un ancho dado (sin recortar ni agrandar). */
export function anchoCloudinary(url, ancho) {
  return String(url).replace('/image/upload/', `/image/upload/c_limit,w_${ancho},h_${ancho},f_auto,q_auto/`)
}

/**
 * Lo ÚNICO que se hace público. Lista blanca de campos: nada de archivos, carpetas,
 * clientes ni quién lo aprobó. Solo entran filas APROBADAS, vivas y sin bloqueo.
 */
export function indicePublico(filas) {
  const grupos = new Map()
  for (const f of filas || []) {
    if (f.estado !== 'APROBADO' || !f.publica_url || motivoBloqueo(f.diseno)) continue
    if (!grupos.has(f.categoria)) grupos.set(f.categoria, [])
    grupos.get(f.categoria).push({
      id: codigoWeb(f.diseno_id), n: f.nombre,
      u: anchoCloudinary(f.publica_url, 900), m: anchoCloudinary(f.publica_url, 220),
      w: Number(f.ancho_cm), h: Number(f.alto_cm), ...(f.prenda_clara ? { c: 1 } : {}),
    })
  }
  const orden = (c) => { const i = CATEGORIAS_WEB.indexOf(c); return i < 0 ? 99 : i }
  return {
    v: 1,
    cat: [...grupos].sort((a, b) => orden(a[0]) - orden(b[0]))
      .map(([t, d]) => ({ t, d: d.sort((a, b) => a.n.localeCompare(b.n, 'es')) })),
  }
}
