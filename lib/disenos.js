// lib/disenos.js
//
// Reglas PURAS de la biblioteca de diseños: nombres de archivo, bloques de un
// pedido y permisos. Sin React, sin Supabase, sin red: lo usan las rutas API
// (servidor) y los componentes (navegador), y se prueba con `node --test`.
//
// ⚠️ Importa con ruta relativa y extensión .js (node --test no entiende `@/`).

import { AREAS_BASE } from './areas-usuario.js'
import { ORDEN as ORDEN_SUBESTADOS } from './subestados.js'

/** Extensiones que nunca se aceptan en la biblioteca. */
export const EXT_PROHIBIDAS = ['exe', 'msi', 'bat', 'cmd', 'dll']

const mayus = (v) => String(v ?? '').trim().toUpperCase()

/** Mayúsculas, sin tildes y con los espacios colapsados: para comparar productos. */
const normProducto = (v) =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()

/** Extensión en minúsculas y sin punto; '' si no tiene. */
export function extDe(nombre) {
  const s = String(nombre ?? '')
  const i = s.lastIndexOf('.')
  if (i < 0 || i === s.length - 1) return ''
  return s.slice(i + 1).toLowerCase()
}

/** 'ESTAMPADO + BORDADO' → ['ESTAMPADO','BORDADO'] (solo las áreas base). */
export function areasDe(areaPrenda) {
  const vistas = []
  for (const parte of String(areaPrenda ?? '').split(/[+,]/)) {
    const a = normProducto(parte)
    if (AREAS_BASE.includes(a) && !vistas.includes(a)) vistas.push(a)
  }
  return vistas
}

/** Llave del archivo en el bucket de R2. */
export function claveR2(md5, ext) {
  return `disenos/${md5}.${ext}`
}

/** Nombre con el que se baja el archivo: "<itemId> <PRODUCTO> v<n>.<ext>", máx. 120. */
export function nombreDescarga({ itemId, producto, version, ext }) {
  const limpio = (v) =>
    String(v ?? '').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim()
  const cola = ` v${version}.${ext}`
  const cabeza = limpio(itemId)
  const prod = limpio(producto).toUpperCase()
  const maxProd = 120 - cabeza.length - 1 - cola.length
  const prodCorto = maxProd > 0 ? prod.slice(0, maxProd).trim() : ''
  const medio = prodCorto ? ` ${prodCorto}` : ''
  return `${cabeza}${medio}${cola}`.slice(0, 120)
}

/**
 * Nombre 8.3 para la USB de la bordadora: 'P' + últimos 7 dígitos de
 * (número del pedido + sufijo del ítem) + '.' + EXT.
 * ('MAN-AND-7028','MAN-AND-7028-02','dst') → 'P702802.DST'
 */
export function nombreUsb({ pedidoId, itemId, ext }) {
  const pedido = String(pedidoId ?? '')
  const item = String(itemId ?? '')
  const numero = pedido.split('-').pop().replace(/\D/g, '')
  // El sufijo es lo que le sobra al ítem después del pedido ('-02').
  const resto = item.startsWith(pedido) ? item.slice(pedido.length) : item.split('-').pop()
  const sufijo = resto.replace(/\D/g, '')
  const digitos = (numero + sufijo).slice(-7)
  return `P${digitos}.${String(ext ?? '').toUpperCase()}`
}

/** 'sin' (no hay archivo) · 'cambios' (hay que retocarlo) · 'listo'. */
export function estadoBloque({ archivoId, llevaCambios, origenEleccion } = {}) {
  if (archivoId === null || archivoId === undefined) return 'sin'
  if (llevaCambios || origenEleccion === 'sugerencia') return 'cambios'
  return 'listo'
}

/**
 * Agrupa las prendas de un pedido en bloques por (pedido, área, archivo).
 * Las que no tienen vínculo se agrupan por (pedido, área, producto normalizado).
 */
export function bloquesDePedido(items, vinculos) {
  const porClave = new Map()
  for (const v of vinculos || []) porClave.set(`${v.item_id}|${mayus(v.area)}`, v)

  const bloques = new Map()
  for (const it of items || []) {
    const pedidoId = it.PEDIDO_ID
    for (const area of areasDe(it.AREA)) {
      const v = porClave.get(`${it.ITEM_ID}|${area}`)
      const tieneArchivo = v && v.archivo_id !== null && v.archivo_id !== undefined
      const clave = tieneArchivo
        ? `${pedidoId}|${area}|a${v.archivo_id}`
        : `${pedidoId}|${area}|s${normProducto(it.PRODUCTO_NOMBRE)}`
      let b = bloques.get(clave)
      if (!b) {
        b = {
          clave, pedidoId, area, estado: 'sin',
          archivoId: tieneArchivo ? v.archivo_id : null,
          itemIds: [], archivo: tieneArchivo ? v.archivo || null : null,
          diseno: tieneArchivo ? v.diseno || null : null,
          _cambios: false,
        }
        bloques.set(clave, b)
      }
      b.itemIds.push(it.ITEM_ID)
      if (tieneArchivo && estadoBloque({
        archivoId: v.archivo_id, llevaCambios: v.lleva_cambios, origenEleccion: v.origen_eleccion,
      }) === 'cambios') b._cambios = true
    }
  }

  return [...bloques.values()].map(({ _cambios, ...b }) => ({
    ...b,
    estado: b.archivoId === null ? 'sin' : _cambios ? 'cambios' : 'listo',
  }))
}

/**
 * Prendas que cubre un diseño soltado sobre `itemId` en `area`. `vinculos`
 * (opcional) son los ya existentes del pedido.
 *  - `soloEsta`: solo la prenda soltada.
 *  - Si la prenda YA tiene archivo en esa área (bloque 🟡/🟢): las prendas del mismo
 *    pedido con ese mismo archivo en esa área (el bloque), para que subir los cambios
 *    los cubra a todos.
 *  - Si no tiene vínculo (R5): las del mismo pedido con el mismo producto normalizado,
 *    que tengan esa área y todavía no tengan vínculo en ella.
 * La usan IGUAL el servidor (confirmar) y el cliente (`aplicaA` de BloqueDiseno).
 */
export function prendasQueCubre(itemsDelPedido, itemId, area, vinculos = [], { soloEsta = false } = {}) {
  const items = itemsDelPedido || []
  const base = items.find((it) => it.ITEM_ID === itemId)
  if (!base) return []
  if (soloEsta) return [itemId]
  const areaN = mayus(area)
  const delArea = (vinculos || []).filter((v) => mayus(v.area) === areaN)
  const propio = delArea.find((v) => v.item_id === itemId && v.archivo_id !== null && v.archivo_id !== undefined)
  const llevaArea = (it) => it.PEDIDO_ID === base.PEDIDO_ID && areasDe(it.AREA).includes(areaN)

  if (propio) {
    const delBloque = new Set(
      delArea.filter((v) => v.archivo_id === propio.archivo_id).map((v) => v.item_id),
    )
    return items.filter((it) => llevaArea(it) && (it.ITEM_ID === itemId || delBloque.has(it.ITEM_ID)))
      .map((it) => it.ITEM_ID)
  }

  const producto = normProducto(base.PRODUCTO_NOMBRE)
  const conVinculo = new Set(delArea.map((v) => v.item_id))
  return items
    .filter((it) =>
      llevaArea(it) &&
      normProducto(it.PRODUCTO_NOMBRE) === producto &&
      !conVinculo.has(it.ITEM_ID))
    .map((it) => it.ITEM_ID)
}

/**
 * Acepta el usuario del servidor ({ ID, ROL, AREAS: 'A,B', ACCESOS: [] }) o el
 * del cliente ({ id, rol, areas: [], accesos: [] }) y devuelve siempre la
 * forma del cliente.
 */
export function normalizarUsuario(u) {
  const o = u || {}
  const lista = (v) => {
    const arr = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,+]/) : []
    return arr.map(mayus).filter(Boolean)
  }
  return {
    id: o.id ?? o.ID ?? null,
    rol: mayus(o.rol ?? o.ROL),
    areas: lista(o.areas ?? o.AREAS),
    accesos: lista(o.accesos ?? o.ACCESOS),
  }
}

// DISENO sin tilde también cuenta: así se escribe a veces en la base.
const esDiseno = (rol) => rol === 'DISEÑO' || rol === 'DISENO'

/** ADMIN y CORTE ven todo; DISEÑO solo sus áreas (o todas con 'TODAS'); el resto nada. */
export function bloquesVisibles(bloques, usuario) {
  const { rol, areas } = normalizarUsuario(usuario)
  if (rol === 'ADMIN' || rol === 'CORTE') return bloques || []
  if (esDiseno(rol)) {
    if (areas.includes('TODAS')) return bloques || []
    return (bloques || []).filter((b) => areas.includes(mayus(b.area)))
  }
  return []
}

/** ¿Puede esta persona fijar el diseño de una prenda en esa área? */
export function puedeFijarDiseno(usuario, area, { esDuenoPedido = false } = {}) {
  const { rol, areas, accesos } = normalizarUsuario(usuario)
  if (rol === 'ADMIN') return true
  if (esDiseno(rol)) return areas.includes('TODAS') || areas.includes(mayus(area))
  if (rol === 'CORTE' || rol === 'DESPACHO') return false
  if (rol === 'VENDEDOR' || rol === 'VENDEDOR_YAW' || accesos.includes('VENTAS')) return !!esDuenoPedido
  return false
}

/**
 * ¿Puede esta persona subir un archivo a la biblioteca? CORTE y DESPACHO nunca
 * pueden fijarlo en ninguna área: se les rechaza ANTES de darles la URL firmada.
 * ADMIN, DISEÑO y los vendedores (adjuntan en Nuevo pedido) sí.
 */
export function puedeSubirAlgo(usuario) {
  const { rol, accesos } = normalizarUsuario(usuario)
  if (rol === 'ADMIN' || esDiseno(rol)) return true
  if (rol === 'VENDEDOR' || rol === 'VENDEDOR_YAW' || accesos.includes('VENTAS')) return true
  return false
}

/**
 * ¿Puede subir diseños SUELTOS a la biblioteca (sin pedido)? Solo ADMIN y DISEÑO:
 * el vendedor adjunta en su pedido, no llena la biblioteca.
 */
export function puedeSubirBiblioteca(usuario) {
  const { rol } = normalizarUsuario(usuario)
  return rol === 'ADMIN' || esDiseno(rol)
}

// Colecciones a las que se puede subir desde la pantalla ('pedidos' = coleccion null, sale sola).
export const COLECCIONES_SUBIDA = ['mandarina', 'dtf', 'anime', 'bordados_propios', 'otras']
export const ORIGENES = ['propio', 'personaje', 'cliente', 'marca', 'tercero']

/** El origen que se propone según la colección (se puede cambiar en la pantalla). */
export function origenPorColeccion(coleccion) {
  if (coleccion === 'anime') return 'personaje'
  if (coleccion === 'otras') return 'cliente'
  if (coleccion === 'dtf') return 'tercero' // packs comprados: uso en prendas, no se revende el archivo
  return 'propio'
}

const textoCorto = (v, max = 80) => {
  const t = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
  return t || null
}

/**
 * Valida el cuerpo de POST /api/disenos/biblioteca. Devuelve { error } o { datos }.
 * Un diseño nuevo pide nombre y colección; agregar a uno existente pide `disenoId`.
 */
export function validarSubidaBiblioteca(body, { maxArchivos = 50, md5Re = /^[0-9a-f]{32}$/, maxBytes = 5 * 1024 ** 3 } = {}) {
  const b = body || {}
  const disenoId = b.disenoId != null && b.disenoId !== '' ? Number(b.disenoId) : null
  if (disenoId !== null && (!Number.isInteger(disenoId) || disenoId <= 0)) return { error: 'El diseño no es válido' }

  const lista = Array.isArray(b.archivos) ? b.archivos : []
  if (!lista.length) return { error: 'No llegó ningún archivo' }
  if (lista.length > maxArchivos) return { error: `Máximo ${maxArchivos} archivos por diseño` }
  const archivos = []
  for (const a of lista) {
    const md5 = String(a?.md5 ?? '').toLowerCase()
    const bytes = Number(a?.bytes)
    const nombre = String(a?.nombre ?? '').slice(0, 255)
    const ext = extDe(nombre)
    if (!md5Re.test(md5)) return { error: 'Un archivo llegó sin huella válida' }
    if (!Number.isInteger(bytes) || bytes <= 0 || bytes > maxBytes) return { error: `«${nombre}» está vacío o pesa más de 5 GB` }
    if (!ext || EXT_PROHIBIDAS.includes(ext)) return { error: `«${nombre}» no es un tipo de archivo aceptado` }
    archivos.push({ md5, bytes, nombre, ext, key: a?.key ? String(a.key) : null })
  }

  const muestraMd5 = b.muestraMd5 ? String(b.muestraMd5).toLowerCase() : null
  if (muestraMd5 && !md5Re.test(muestraMd5)) return { error: 'La foto de muestra no es válida' }

  if (disenoId) return { datos: { disenoId, archivos, muestraMd5 } }

  const nombre = textoCorto(b.nombre, 120)
  if (!nombre) return { error: 'Falta el nombre del diseño' }
  const coleccion = String(b.coleccion ?? '')
  if (!COLECCIONES_SUBIDA.includes(coleccion)) return { error: 'Elige la colección' }
  const origen = ORIGENES.includes(b.origen) ? b.origen : origenPorColeccion(coleccion)
  return {
    datos: {
      disenoId: null, archivos, muestraMd5, nombre, coleccion, origen,
      franquicia: textoCorto(b.franquicia),
      personaje: textoCorto(b.personaje),
      carpeta: textoCorto(b.carpeta, 300),
    },
  }
}

/** El archivo que se descarga es siempre el FIJADO en la prenda, no el aprobado del diseño. */
export function archivoDeDescarga(vinculo) {
  return vinculo.archivo_id
}

/** 'ok' solo si lo que hay en R2 coincide en tamaño y md5 con lo que se subió. */
export function veredictoSubida({ md5, bytes, cabecera }) {
  const c = cabecera || {}
  return c.existe && c.bytes === bytes && c.etag === md5 ? 'ok' : 'no_llego'
}

/**
 * Dado el mapa item→pedido (de la base), ¿todas las prendas existen y son de UN
 * solo pedido? → { ok:true, pedidoId } o { ok:false, motivo:'inexistente'|'varios' }.
 */
export function pedidoUnicoDeItems(itemIds, mapa) {
  const pedidos = new Set()
  for (const id of itemIds || []) {
    const ped = mapa?.get(id)
    if (!ped) return { ok: false, motivo: 'inexistente' }
    pedidos.add(ped)
  }
  if (pedidos.size !== 1) return { ok: false, motivo: pedidos.size ? 'varios' : 'inexistente' }
  return { ok: true, pedidoId: [...pedidos][0] }
}

/**
 * ¿Hay que deshacer la aprobación del archivo? Solo si el área estaba en LISTO y el
 * NUEVO subestado es anterior a LISTO (retrocede). Pasar a un estado posterior
 * (ENTREGADO_TIENDA, ELIMINADO) o desconocido no la deshace.
 */
export function debeDeshacerAprobacion(previo, nuevo) {
  if (previo !== 'LISTO') return false
  const iNuevo = ORDEN_SUBESTADOS.indexOf(nuevo)
  return iNuevo >= 0 && iNuevo < ORDEN_SUBESTADOS.indexOf('LISTO')
}
