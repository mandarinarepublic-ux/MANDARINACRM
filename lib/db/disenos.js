// lib/db/disenos.js — Repositorio de la biblioteca de diseños (SOLO Supabase, sin Sheets).
// Tablas: crm.disenos, crm.diseno_archivos, crm.prenda_diseno, crm.descargas_diseno
// (docs/sql/2026-12-02-biblioteca-disenos.sql). Los archivos viven en R2; acá solo
// están los datos. Las reglas puras (nombres, bloques, permisos) están en lib/disenos.js.
//
// ☠️ disenos y diseno_archivos se apuntan en las DOS direcciones (diseno_id y
// archivo_aprobado_id): todo embed lleva la pista de la columna (`!diseno_id`),
// si no PostgREST responde PGRST201 (relación ambigua).

import { getSupabase } from '../supabase.js'
import { claveR2 } from '../disenos.js'
import { extsDeTipo, tipoArchivo } from '../biblioteca.js'
import { parseSubestados } from '../subestados.js'

// PostgREST corta en 1000 filas sin avisar y una URL con muchos ids revienta:
// toda lista de ids va en lotes de 200.
const LOTE = 200
const PAGINA = 1000

const DISENO_COLS = [
  'id', 'diseno_base_id', 'nombre', 'area', 'origen', 'origen_confirmado_por',
  'origen_confirmado_en', 'archivo_aprobado_id', 'muestra_url', 'creado_por', 'creado_en', 'eliminado',
  'coleccion', 'franquicia', 'personaje', 'categoria', 'carpeta_origen', 'etiquetas',
].join(',')

const ARCHIVO_COLS = [
  'id', 'diseno_id', 'r2_key', 'nombre_original', 'ext', 'bytes', 'md5', 'version',
  'estado', 'subido_por', 'subido_en', 'item_id_origen', 'eliminado', 'talla', 'piezas',
].join(',')

const PRENDA_COLS = [
  'item_id', 'area', 'pedido_id', 'archivo_id', 'lleva_cambios', 'origen_eleccion', 'fijado_por', 'fijado_en',
].join(',')

const DESCARGA_COLS = ['id', 'archivo_id', 'usuario_id', 'item_id', 'usb', 'en'].join(',')

/** Arma un embed de PostgREST: alias:relación(columnas). */
const embed = (alias, relacion, cols) => `${alias}:${relacion}(${cols})`

// Lo mínimo del archivo y del diseño que necesita `bloquesDePedido`.
const VINCULO_COLS = [
  PRENDA_COLS,
  embed('archivo', 'diseno_archivos', [
    'id', 'nombre_original', 'bytes', 'ext', 'version', 'estado',
    embed('diseno', 'disenos!diseno_id', ['id', 'nombre', 'archivo_aprobado_id'].join(',')),
  ].join(',')),
].join(',')

const ARCHIVO_CON_DISENO_COLS = [ARCHIVO_COLS, embed('diseno', 'disenos!diseno_id', DISENO_COLS)].join(',')

const mayus = (v) => String(v ?? '').trim().toUpperCase()
const sinExt = (nombre) => String(nombre ?? '').replace(/\.[^./\\]+$/, '')
const unicos = (arr) => [...new Set(arr)]

/** Parte una lista en tandas de LOTE. */
function lotes(lista) {
  const out = []
  for (let i = 0; i < lista.length; i += LOTE) out.push(lista.slice(i, i + LOTE))
  return out
}

/** Escapa % y _ para usarlo dentro de un ilike. */
const paraIlike = (q) => String(q).replace(/[\\%_]/g, (c) => `\\${c}`)

// ── ARCHIVOS ────────────────────────────────────────────────────────────────

/** El archivo con ese md5 (la biblioteca no repite archivos), o null. */
export async function archivoPorMd5(md5) {
  const { data, error } = await getSupabase()
    .from('diseno_archivos')
    .select(ARCHIVO_COLS)
    .eq('md5', md5)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data || null
}

/** El archivo por id, con su diseño dentro (`diseno`), o null. */
export async function archivoPorId(id) {
  const { data, error } = await getSupabase()
    .from('diseno_archivos')
    .select(ARCHIVO_CON_DISENO_COLS)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data || null
}

/**
 * Registra un archivo ya subido a R2. Sin `baseArchivoId` crea un diseño nuevo
 * (origen 'cliente', versión 1). Con `baseArchivoId` crea un diseño VARIANTE del
 * diseño de ese archivo (`diseno_base_id`) con versión = la del base + 1.
 */
export async function crearArchivo({
  md5, bytes, ext, nombreOriginal, usuarioId = null, itemIdOrigen = null,
  baseArchivoId = null, nombreDiseno = null, muestraUrl = null, r2Key = null,
}) {
  const sb = getSupabase()
  let version = 1
  let diseno = {
    nombre: nombreDiseno || sinExt(nombreOriginal) || String(nombreOriginal),
    origen: 'cliente',
    muestra_url: muestraUrl || null,
    creado_por: usuarioId,
  }

  if (baseArchivoId) {
    const base = await archivoPorId(baseArchivoId)
    if (!base) throw new Error(`No existe el archivo base ${baseArchivoId}`)
    version = (base.version || 1) + 1
    // Una variante de una variante cuelga de la raíz: así la biblioteca (solo
    // diseños base) cuenta todas las variantes juntas.
    diseno = {
      ...diseno,
      diseno_base_id: base.diseno?.diseno_base_id ?? base.diseno_id,
      area: base.diseno?.area ?? null,
      origen: base.diseno?.origen || 'cliente',
    }
  }

  const { data: dis, error: eDis } = await sb.from('disenos').insert(diseno).select('id').single()
  if (eDis) throw new Error(eDis.message)

  const { data, error } = await sb
    .from('diseno_archivos')
    .insert({
      diseno_id: dis.id,
      r2_key: r2Key || claveR2(md5, ext),
      nombre_original: nombreOriginal,
      ext,
      bytes,
      md5,
      version,
      subido_por: usuarioId,
      item_id_origen: itemIdOrigen,
    })
    .select(ARCHIVO_COLS)
    .single()
  if (error) {
    // No dejar un diseño huérfano (p. ej. si el md5 ya existía).
    await sb.from('disenos').delete().eq('id', dis.id)
    throw new Error(error.message)
  }
  return data
}

/**
 * Los archivos que ya están en la biblioteca, por md5 (con el diseño al que pertenecen).
 * Devuelve Map md5 → archivo. En tandas de LOTE (la URL no aguanta miles de md5).
 */
export async function archivosPorMd5s(md5s) {
  const mapa = new Map()
  for (const tanda of lotes(unicos(md5s))) {
    const { data, error } = await getSupabase()
      .from('diseno_archivos')
      .select(['id', 'diseno_id', 'md5', 'eliminado', 'nombre_original', embed('diseno', 'disenos!diseno_id', 'id,nombre,eliminado')].join(','))
      .in('md5', tanda)
      .limit(LOTE)
    if (error) throw new Error(error.message)
    for (const a of data || []) mapa.set(a.md5, a)
  }
  return mapa
}

/**
 * Sube a la biblioteca un diseño SUELTO (sin pedido) con todos sus archivos, o agrega
 * archivos a un diseño que ya existe (`disenoId`). Los archivos ya están en R2 y
 * verificados por la ruta. Si la inserción de archivos falla, no deja un diseño vacío.
 * Devuelve { diseno, archivos }.
 */
export async function guardarDisenoBiblioteca({
  disenoId = null, nombre, coleccion = null, franquicia = null, personaje = null,
  origen = 'propio', carpeta = null, muestraUrl = null, usuarioId = null, archivos,
}) {
  const sb = getSupabase()
  let diseno
  let creado = false
  if (disenoId) {
    const { data, error } = await sb.from('disenos').select(DISENO_COLS).eq('id', disenoId).maybeSingle()
    if (error) throw new Error(error.message)
    if (!data || data.eliminado) throw Object.assign(new Error('Ese diseño no existe'), { status: 404 })
    diseno = data
  } else {
    const { data, error } = await sb.from('disenos').insert({
      nombre, coleccion, franquicia, personaje, origen,
      carpeta_origen: carpeta || null,
      muestra_url: muestraUrl || null,
      creado_por: usuarioId,
    }).select(DISENO_COLS).single()
    if (error) throw new Error(error.message)
    diseno = data
    creado = true
  }

  let filas = []
  if (archivos.length) {
    const { data, error } = await sb.from('diseno_archivos').insert(archivos.map((a) => ({
      diseno_id: diseno.id,
      r2_key: a.key,
      nombre_original: a.nombre,
      ext: a.ext,
      bytes: a.bytes,
      md5: a.md5,
      version: 1,
      subido_por: usuarioId,
    }))).select(ARCHIVO_COLS)
    if (error) {
      if (creado) await sb.from('disenos').delete().eq('id', diseno.id)
      throw new Error(error.message)
    }
    filas = data || []
  }

  // Al agregar a uno que no tenía foto, la foto nueva se queda.
  if (!creado && muestraUrl && !diseno.muestra_url) {
    const { error } = await sb.from('disenos').update({ muestra_url: muestraUrl }).eq('id', diseno.id)
    if (error) throw new Error(error.message)
    diseno = { ...diseno, muestra_url: muestraUrl }
  }
  return { diseno, archivos: filas }
}

// ── VÍNCULOS PRENDA ↔ ARCHIVO ───────────────────────────────────────────────

/**
 * Fija un archivo en las prendas `itemIds` (la lista final ya la decidió la ruta
 * con `prendasQueCubre`) para esa área, y deja la ruta de descarga en
 * `detalle_pedido.archivo_diseno`.
 */
export async function fijarEnPrendas({
  itemIds, area, pedidoId, archivoId, origenEleccion, llevaCambios = false, usuarioId = null,
}) {
  const ids = unicos(itemIds || [])
  if (!ids.length) return
  const sb = getSupabase()
  const areaN = mayus(area)
  const ahora = new Date().toISOString()
  for (const tanda of lotes(ids)) {
    const filas = tanda.map((itemId) => ({
      item_id: itemId,
      area: areaN,
      pedido_id: pedidoId,
      archivo_id: archivoId,
      lleva_cambios: !!llevaCambios,
      origen_eleccion: origenEleccion,
      fijado_por: usuarioId,
      fijado_en: ahora,
    }))
    const { error } = await sb.from('prenda_diseno').upsert(filas, { onConflict: 'item_id,area' })
    if (error) throw new Error(error.message)
    const { error: e2 } = await sb
      .from('detalle_pedido')
      .update({ archivo_diseno: `/api/disenos/archivo/${archivoId}` })
      .in('item_id', tanda)
    if (e2) throw new Error(e2.message)
  }
}

/**
 * Los vínculos de los pedidos, con la forma que consume `bloquesDePedido`:
 * { item_id, area, pedido_id, archivo_id, lleva_cambios, origen_eleccion,
 *   archivo: {id, nombre_original, bytes, ext, version, estado},
 *   diseno: {id, nombre, archivo_aprobado_id} }
 */
export async function vinculosDePedidos(pedidoIds) {
  const ids = unicos((pedidoIds || []).filter(Boolean))
  const out = []
  for (let i = 0; i < ids.length; i += LOTE) {
    const tanda = ids.slice(i, i + LOTE)
    for (let ini = 0; ini < 50000; ini += PAGINA) {
      const { data, error } = await getSupabase()
        .from('prenda_diseno')
        .select(VINCULO_COLS)
        .in('pedido_id', tanda)
        .order('item_id', { ascending: true })
        .order('area', { ascending: true })
        .range(ini, ini + PAGINA - 1)
      if (error) throw new Error(error.message)
      for (const f of data || []) {
        const { diseno, ...archivo } = f.archivo || {}
        out.push({ ...f, archivo: f.archivo ? archivo : null, diseno: diseno || null })
      }
      if (!data || data.length < PAGINA) break
    }
  }
  return out
}

/**
 * A qué pedido pertenece cada prenda, leído de detalle_pedido (NUNCA se deduce del
 * texto del item_id: lleva prefijo del vendedor, 'JAC-MAN-JAC-6523-01' es del pedido
 * 'MAN-JAC-6523'). Las prendas que no existen no salen en el mapa.
 */
export async function pedidosDeItems(itemIds) {
  const mapa = new Map()
  for (const tanda of lotes(unicos((itemIds || []).filter(Boolean)))) {
    const { data, error } = await getSupabase()
      .from('detalle_pedido')
      .select(['item_id', 'pedido_id'].join(','))
      .in('item_id', tanda)
      .eq('eliminado', false)
      .limit(LOTE)
    if (error) throw new Error(error.message)
    for (const f of data || []) mapa.set(f.item_id, f.pedido_id)
  }
  return mapa
}

/**
 * Quita un diseño de la biblioteca (solo ADMIN, lo decide la ruta). NO borra nada:
 * marca `eliminado` en el diseño y sus variantes, y así deja de salir en la lista, la
 * búsqueda y la ficha. Los archivos quedan en R2 y en `diseno_archivos` (una prenda que
 * ya lo tenía fijado lo sigue viendo en Producción). Devuelve los ids marcados.
 */
export async function eliminarDiseno(id) {
  const { data, error } = await getSupabase()
    .from('disenos')
    .update({ eliminado: true })
    .or(`id.eq.${Number(id)},diseno_base_id.eq.${Number(id)}`)
    .eq('eliminado', false)
    .select('id')
  if (error) throw new Error(error.message)
  return (data || []).map((d) => d.id)
}

/** Vuelve a dejar vigente un diseño eliminado (alguien subió de nuevo uno de sus archivos). */
export async function restaurarDiseno(id) {
  const { error } = await getSupabase().from('disenos').update({ eliminado: false }).eq('id', Number(id))
  if (error) throw new Error(error.message)
}

/** Vuelve a dejar vigente un archivo que estaba eliminado (lo están subiendo de nuevo). */
export async function restaurarArchivo(id) {
  const { data, error } = await getSupabase()
    .from('diseno_archivos')
    .update({ eliminado: false })
    .eq('id', id)
    .select(ARCHIVO_COLS)
    .single()
  if (error) throw new Error(error.message)
  return data
}

/** Marca o desmarca «lleva cambios» en esas prendas y área. */
export async function marcarLlevaCambios({ itemIds, area, valor }) {
  const areaN = mayus(area)
  for (const tanda of lotes(unicos(itemIds || []))) {
    const { error } = await getSupabase()
      .from('prenda_diseno')
      .update({ lleva_cambios: !!valor })
      .in('item_id', tanda)
      .eq('area', areaN)
    if (error) throw new Error(error.message)
  }
}

async function vinculoDe(itemId, area) {
  const { data, error } = await getSupabase()
    .from('prenda_diseno')
    .select(PRENDA_COLS)
    .eq('item_id', itemId)
    .eq('area', mayus(area))
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data || null
}

/** La prenda quedó LISTO en esa área: su archivo pasa a aprobado y es el del diseño. */
export async function aprobarPorListo({ itemId, area }) {
  const v = await vinculoDe(itemId, area)
  if (!v) return
  const sb = getSupabase()
  const { data: arch, error } = await sb
    .from('diseno_archivos')
    .update({ estado: 'aprobada' })
    .eq('id', v.archivo_id)
    .select('id,diseno_id')
    .single()
  if (error) throw new Error(error.message)
  const { error: e2 } = await sb.from('disenos').update({ archivo_aprobado_id: arch.id }).eq('id', arch.diseno_id)
  if (e2) throw new Error(e2.message)
}

/**
 * La prenda dejó de estar LISTO: el archivo vuelve a «sin aprobar» solo si
 * ninguna OTRA prenda con ese archivo sigue en LISTO en esa área.
 */
export async function deshacerAprobacion({ itemId, area }) {
  const v = await vinculoDe(itemId, area)
  if (!v) return
  const sb = getSupabase()
  const areaN = mayus(area)

  // Las otras prendas que usan ese archivo en esa área (paginado: pueden ser muchas).
  const otras = []
  for (let ini = 0; ini < 50000; ini += PAGINA) {
    const { data, error } = await sb
      .from('prenda_diseno')
      .select('item_id')
      .eq('archivo_id', v.archivo_id)
      .eq('area', areaN)
      .neq('item_id', itemId)
      .order('item_id', { ascending: true })
      .range(ini, ini + PAGINA - 1)
    if (error) throw new Error(error.message)
    otras.push(...(data || []).map((r) => r.item_id))
    if (!data || data.length < PAGINA) break
  }

  for (const tanda of lotes(otras)) {
    const { data, error } = await sb
      .from('detalle_pedido')
      .select('item_id,area,subestado')
      .in('item_id', tanda)
      .limit(LOTE)
    if (error) throw new Error(error.message)
    for (const d of data || []) {
      if (parseSubestados(d.subestado || '', d.area || '')[areaN] === 'LISTO') return
    }
  }

  const { data: arch, error } = await sb
    .from('diseno_archivos')
    .update({ estado: 'sin_aprobar' })
    .eq('id', v.archivo_id)
    .select('id,diseno_id')
    .single()
  if (error) throw new Error(error.message)
  const { error: e2 } = await sb
    .from('disenos')
    .update({ archivo_aprobado_id: null })
    .eq('id', arch.diseno_id)
    .eq('archivo_aprobado_id', arch.id)
  if (e2) throw new Error(e2.message)
}

/** Anota quién bajó qué archivo (y si fue para la USB de la bordadora). */
export async function registrarDescarga({ archivoId, usuarioId, itemId = null, usb = false }) {
  const { error } = await getSupabase()
    .from('descargas_diseno')
    .insert({ archivo_id: archivoId, usuario_id: String(usuarioId), item_id: itemId, usb: !!usb })
  if (error) throw new Error(error.message)
}

// ── BIBLIOTECA ──────────────────────────────────────────────────────────────

// ¿Parece un código de pedido? ('MAN-AND-7028', 'IND-WEB-12')
const pareceCodigoPedido = (q) => /^[A-Za-z]{2,}-[A-Za-z0-9-]*\d/.test(q.trim())

const BIBLIO_COLS = [
  'id', 'nombre', 'area', 'origen', 'muestra_url', 'archivo_aprobado_id', 'creado_en',
  'coleccion', 'franquicia', 'personaje',
  embed('archivos', 'diseno_archivos!diseno_id', ['id', 'ext', 'bytes', 'version', 'estado', 'eliminado'].join(',')),
].join(',')

// Segundo embed, solo para FILTRAR por tipo de archivo: si el filtro fuera sobre
// `archivos`, la tarjeta contaría solo los archivos de ese tipo.
const FILTRO_TIPO = embed('filtro', 'diseno_archivos!diseno_id!inner', 'id')

/**
 * Busca en la biblioteca. Solo diseños BASE (las variantes cuelgan de ellos y se
 * cuentan en `variantes`). `q` de menos de 3 letras = los más recientes.
 */
export async function buscarDisenos({ q = '', limite = 50, desde = 0, coleccion = '', franquicia = '', tipo = '', orden = 'reciente', origen = '' } = {}) {
  // Siempre por fecha de carga: 'reciente' = lo último cargado primero; 'antiguo' = al revés.
  const asc = orden === 'antiguo'
  const sb = getSupabase()
  const texto = String(q || '').trim()
  let baseIds = null // null = sin texto (los más recientes, o todo lo del filtro)
  // Filtros de colección / franquicia ('Sin identificar' = sin franquicia; 'pedidos' = subido desde un pedido)
  const conFiltros = (consulta) => {
    let c = consulta
    if (coleccion === 'pedidos') c = c.is('coleccion', null)
    else if (coleccion) c = c.eq('coleccion', coleccion)
    if (franquicia === 'Sin identificar') c = c.is('franquicia', null)
    else if (franquicia) c = c.eq('franquicia', franquicia)
    // 'nuestros' = todo menos lo hecho para clientes; 'clientes' = solo eso.
    if (origen === 'nuestros') c = c.neq('origen', 'cliente')
    else if (origen === 'clientes') c = c.eq('origen', 'cliente')
    return conTipo(c)
  }
  // Tipo de archivo: el diseño tiene al menos un archivo vivo con esa extensión.
  const listaExt = tipo ? `(${extsDeTipo(tipo).join(',')})` : ''
  const conTipo = (c) => (tipo ? c.filter('filtro.ext', 'in', listaExt).eq('filtro.eliminado', false) : c)
  const cols = tipo ? [BIBLIO_COLS, FILTRO_TIPO].join(',') : BIBLIO_COLS

  if (texto.length >= 3) {
    const patron = `%${paraIlike(texto)}%`
    const ids = new Set()
    const porCampo = (campo) => sb.from('disenos').select('id,diseno_base_id').ilike(campo, patron).eq('eliminado', false).limit(500)
    const [porNombre, porFranquicia, porPersonaje, porArchivo] = await Promise.all([
      porCampo('nombre'), porCampo('franquicia'), porCampo('personaje'),
      sb.from('diseno_archivos').select('diseno_id').ilike('nombre_original', patron).eq('eliminado', false).limit(500),
    ])
    for (const r of [porNombre, porFranquicia, porPersonaje, porArchivo]) if (r.error) throw new Error(r.error.message)
    for (const d of [...(porNombre.data || []), ...(porFranquicia.data || []), ...(porPersonaje.data || [])]) ids.add(d.diseno_base_id ?? d.id)

    // ☠️ Las de arriba cortan en 500 ANTES de filtrar: con «logo» + PDF los 500 podrían ser todos EMB.
    // Con tipo elegido se busca además directo entre los de ese tipo.
    const delTipo = !tipo ? [] : await Promise.all([
      ...['nombre', 'franquicia', 'personaje'].map((campo) => conTipo(sb.from('disenos')
        .select(['id', 'diseno_base_id', FILTRO_TIPO].join(',')).ilike(campo, patron).eq('eliminado', false)).limit(500)),
      sb.from('diseno_archivos').select('diseno_id').ilike('nombre_original', patron)
        .filter('ext', 'in', listaExt).eq('eliminado', false).limit(500),
    ])
    for (const r of delTipo) if (r.error) throw new Error(r.error.message)
    for (const r of delTipo.slice(0, 3)) for (const d of r.data || []) ids.add(d.diseno_base_id ?? d.id)

    // El archivo y la prenda pueden ser de una variante: se sube al diseño base.
    const disenoIds = [...(porArchivo.data || []), ...(delTipo[3]?.data || [])].map((a) => a.diseno_id)
    if (pareceCodigoPedido(texto)) {
      const { data, error } = await sb
        .from('prenda_diseno').select('archivo_id').ilike('pedido_id', patron).limit(500)
      if (error) throw new Error(error.message)
      const archivoIds = unicos((data || []).map((p) => p.archivo_id))
      for (const tanda of lotes(archivoIds)) {
        const { data: arch, error: e2 } = await sb
          .from('diseno_archivos').select('diseno_id').in('id', tanda).limit(LOTE)
        if (e2) throw new Error(e2.message)
        disenoIds.push(...(arch || []).map((a) => a.diseno_id))
      }
    }
    for (const tanda of lotes(unicos(disenoIds))) {
      const { data, error } = await sb
        .from('disenos').select('id,diseno_base_id').in('id', tanda).eq('eliminado', false).limit(LOTE)
      if (error) throw new Error(error.message)
      for (const d of data || []) ids.add(d.diseno_base_id ?? d.id)
    }
    baseIds = [...ids]
    if (!baseIds.length) return []
  }

  let bases = []
  if (baseIds === null) {
    const consulta = conFiltros(sb.from('disenos').select(cols).is('diseno_base_id', null).eq('eliminado', false))
      .order('creado_en', { ascending: asc }).order('id', { ascending: asc })
    const { data, error } = await consulta.range(desde, desde + limite - 1)
    if (error) throw new Error(error.message)
    bases = data || []
  } else {
    for (const tanda of lotes(baseIds)) {
      const { data, error } = await conFiltros(sb
        .from('disenos')
        .select(cols)
        .in('id', tanda)
        .is('diseno_base_id', null)
        .eq('eliminado', false))
        .limit(LOTE)
      if (error) throw new Error(error.message)
      bases.push(...(data || []))
    }
    bases.sort((a, b) => (String(b.creado_en).localeCompare(String(a.creado_en)) || b.id - a.id) * (asc ? -1 : 1))
    bases = bases.slice(desde, desde + limite)
  }

  // Cuántas variantes tiene cada uno (≤ `limite` ids: una o pocas peticiones).
  const variantes = new Map()
  for (const tanda of lotes(bases.map((b) => b.id))) {
    const { data, error } = await sb
      .from('disenos')
      .select('diseno_base_id')
      .in('diseno_base_id', tanda)
      .eq('eliminado', false)
      .limit(PAGINA)
    if (error) throw new Error(error.message)
    for (const r of data || []) variantes.set(r.diseno_base_id, (variantes.get(r.diseno_base_id) || 0) + 1)
  }

  return bases.map(({ archivos, filtro, ...d }) => {
    const vivos = (archivos || []).filter((a) => !a.eliminado)
    // Con tipo elegido la tarjeta muestra el archivo de ESE tipo, no el principal.
    const candidatos = tipo ? vivos.filter((a) => extsDeTipo(tipo).includes(a.ext)) : vivos
    const principal = candidatos.find((a) => a.id === d.archivo_aprobado_id)
      || [...candidatos].sort((a, b) => b.version - a.version)[0] || null
    return { ...d, archivo: principal, archivos: vivos.length, variantes: variantes.get(d.id) || 0 }
  })
}

/**
 * La ficha de un diseño: sus archivos (sin eliminados), sus variantes, hasta 50
 * prendas donde se usó y, si `conDescargas`, las últimas 20 descargas.
 */
export async function fichaDiseno(id, { conDescargas = false } = {}) {
  const sb = getSupabase()
  const { data: diseno, error } = await sb
    .from('disenos').select(DISENO_COLS).eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  if (!diseno) return null

  const [arch, vars] = await Promise.all([
    sb.from('diseno_archivos').select(ARCHIVO_COLS)
      .eq('diseno_id', id).eq('eliminado', false)
      .order('version', { ascending: true }).limit(PAGINA),
    sb.from('disenos').select(DISENO_COLS)
      .eq('diseno_base_id', id).eq('eliminado', false)
      .order('creado_en', { ascending: false }).limit(LOTE),
  ])
  if (arch.error) throw new Error(arch.error.message)
  if (vars.error) throw new Error(vars.error.message)
  const archivos = arch.data || []
  const archivoIds = archivos.map((a) => a.id)

  const prendas = []
  const descargas = []
  for (const tanda of lotes(archivoIds)) {
    const { data, error: e1 } = await sb
      .from('prenda_diseno').select(PRENDA_COLS)
      .in('archivo_id', tanda).order('fijado_en', { ascending: false }).limit(50)
    if (e1) throw new Error(e1.message)
    prendas.push(...(data || []))
    if (conDescargas) {
      const { data: ds, error: e2 } = await sb
        .from('descargas_diseno').select(DESCARGA_COLS)
        .in('archivo_id', tanda).order('en', { ascending: false }).limit(20)
      if (e2) throw new Error(e2.message)
      descargas.push(...(ds || []))
    }
  }
  const masNuevo = (campo) => (a, b) => String(b[campo]).localeCompare(String(a[campo]))

  const ficha = {
    ...diseno,
    archivos,
    variantes: vars.data || [],
    prendas: prendas.sort(masNuevo('fijado_en')).slice(0, 50),
  }
  if (conDescargas) ficha.descargas = descargas.sort(masNuevo('en')).slice(0, 20)
  return ficha
}

/**
 * Cuántos diseños hay por colección y franquicia (vista crm.biblioteca_franquicias).
 * Son pocas filas (una por colección×franquicia), muy por debajo del tope de 1000.
 */
export async function resumenBiblioteca() {
  const { data, error } = await getSupabase()
    .from('biblioteca_franquicias').select('coleccion,franquicia,n').limit(PAGINA)
  if (error) throw new Error(error.message)
  return data || []
}

/** Cuántos diseños tienen cada tipo de archivo, por colección (vista crm.biblioteca_tipos, ~50 filas). */
export async function tiposBiblioteca() {
  const { data, error } = await getSupabase()
    .from('biblioteca_tipos').select('coleccion,ext,n').limit(PAGINA)
  if (error) throw new Error(error.message)
  return data || []
}
