// lib/db/historial.js
//
// El Historial: TODO el registro de ventas, pero traído de a páginas.
//
// POR QUÉ EXISTE: la pantalla pedía `/api/pedidos?rol=ADMIN`, que trae los 680
// pedidos con sus cinco tablas unidas (~970 kB) para pintar 30, y después
// filtraba y paginaba en el navegador. Con `crm.pedidos` en 680 y creciendo 72
// por semana, en ~4 semanas PostgREST habría empezado a cortar en 1000 EN
// SILENCIO — y el Historial dejaría de encontrar pedidos viejos, que es su
// único trabajo. Encima es a donde mandamos a Despacho a buscar los cerrados.
//
// Ahora el servidor filtra, ordena y pagina; el navegador solo pinta.
//
// ☠️ EL SELECT SE ARMA CON join(','), NUNCA CONCATENANDO PLANTILLAS: el build se
// come el separador. Ver tests/select-no-se-rompe-en-el-build.test.js.

import { getSupabase } from '../supabase'
import { idsClientesQueCoinciden } from './clientes'
import { identidadesDe } from '../identidad-vendedor.js'
import { esAreaFiltrable } from '../areas-filtrables.js'
import { veTodasLasVentas } from '../tiendasUsuario.js'
import { conteoEsFiable, resumenPagina, esFueraDeRango } from '../historial-paginacion.js'
import { buscaEnClientes, filtroBusqueda, MAX_IDS_EN_URL } from '../historial-busqueda.js'

export const TAMANO_PAGINA = 30

const COLS_PEDIDO = [
  'pedido_id', 'unique_id', 'tienda_id', 'vendedor_id', 'fecha_pedido',
  'estado_pedido', 'estado_pago', 'monto_total', 'monto_pendiente', 'tienda_sin_pagar',
].join(',')

const COLS_PRENDA = [
  'item_id', 'pedido_id', 'producto_nombre', 'color', 'talla', 'subestado', 'foto_pecho_url',
].join(',')

const SELECT = [
  COLS_PEDIDO,
  `prendas:detalle_pedido(${COLS_PRENDA})`,
  'clientes(nombre,cedula,celular)',
].join(',')

// El select cuando se filtra por área.
//
// ☠️ El `!inner` va en un SEGUNDO embed de la misma tabla, con otro alias, que
// no se lee nunca. Si el filtro fuera sobre `prendas` — el embed que se PINTA —
// PostgREST recortaría también las prendas devueltas: un pedido de 3 prendas con
// una sola de bordado se vería como un pedido de UNA prenda. Esa es exactamente
// la trampa de "la lista recortada con cara de completa" que ya costó cara acá.
//
// Con dos embeds, el `!inner` decide QUÉ PEDIDOS salen y `prendas` sigue
// trayéndolas todas.
const SELECT_CON_AREA = [
  COLS_PEDIDO,
  `prendas:detalle_pedido(${COLS_PRENDA})`,   // lo que se pinta: SIN filtrar
  'filtro_area:detalle_pedido!inner(area)',   // solo para el join
  'clientes(nombre,cedula,celular)',
].join(',')

/** Roles a los que se les aplica el acceso por tienda (igual que lib/tiendasUsuario). */
const ROLES_POR_TIENDA = ['VENDEDOR', 'VENDEDOR_YAW']

function tiendasDe(usuario) {
  const t = usuario?.TIENDAS ?? usuario?.tiendas
  const lista = Array.isArray(t) ? t : String(t ?? '').split(',')
  return lista.map((x) => String(x).trim().toUpperCase()).filter(Boolean)
}

/**
 * Aplica el alcance del usuario EN EL SERVIDOR.
 *
 * Antes esto vivía en el navegador: la API mandaba todos los pedidos y la
 * pantalla escondía los que no tocaban. Esconder no es restringir.
 */
export function aplicarAlcance(consulta, usuario) {
  const rol = String(usuario?.ROL ?? usuario?.rol ?? '').toUpperCase()
  if (rol === 'ADMIN') return consulta

  // El permiso `VER_TODAS_LAS_VENTAS` levanta el filtro por vendedor — y SOLO
  // ese. El de tienda, más abajo, se sigue aplicando igual: si no, quien lo
  // tenga vería también YAW, que no le toca.
  if (rol === 'VENDEDOR' && !veTodasLasVentas(usuario)) {
    // ☠️ NADA de `.trim()` acá: `vendedor_id` guarda el nombre TAL CUAL, y
    // `Clever ` lleva un espacio al final. Recortarlo dejó a ese vendedor sin
    // ver ni uno de sus 69 pedidos. Ver lib/identidad-vendedor.js.
    const suyos = identidadesDe(usuario)
    if (suyos.length) consulta = consulta.in('vendedor_id', suyos)
  }
  if (rol === 'VENDEDOR_YAW') consulta = consulta.eq('tienda_id', 'YAW')

  // Acceso por tienda: solo roles de venta y solo si tiene tiendas asignadas.
  // Sin tiendas NO se restringe: un dato faltante no puede dejar a nadie sin ver
  // su trabajo (mismo criterio que lib/tiendasUsuario.js).
  if (ROLES_POR_TIENDA.includes(rol)) {
    const suyas = tiendasDe(usuario)
    if (suyas.length) consulta = consulta.in('tienda_id', suyas)
  }
  return consulta
}

function aPedido(p) {
  const prendas = (p.prendas || []).filter((d) => d.subestado !== 'ELIMINADO')
  return {
    PEDIDO_ID: p.pedido_id,
    UNIQUE_ID: p.unique_id,
    TIENDA_ID: p.tienda_id ?? '',
    VENDEDOR_ID: p.vendedor_id ?? '',
    FECHA_PEDIDO: p.fecha_pedido ?? '',
    ESTADO_PEDIDO: p.estado_pedido ?? '',
    ESTADO_PAGO: p.estado_pago ?? '',
    TIENDA_SIN_PAGAR: p.tienda_sin_pagar === true,
    MONTO_TOTAL: p.monto_total != null ? String(p.monto_total) : '',
    MONTO_PENDIENTE: p.monto_pendiente != null ? String(p.monto_pendiente) : '',
    CLIENTE_NOMBRE: p.clientes?.nombre ?? '',
    CLIENTE_CEDULA: p.clientes?.cedula ?? '',
    CLIENTE_CELULAR: p.clientes?.celular ?? '',
    items: prendas.map((d) => ({
      ITEM_ID: d.item_id,
      PRODUCTO_NOMBRE: d.producto_nombre ?? '',
      COLOR: d.color ?? '',
      TALLA: d.talla ?? '',
      SUBESTADO: d.subestado ?? '',
      FOTO_PECHO_URL: d.foto_pecho_url ?? '',
    })),
  }
}

/**
 * Una página del historial, ya filtrada y ordenada por la base.
 *
 * El orden es por `unique_id` descendente y NO por fecha: el número es exacto y
 * tiene índice, mientras que dos pedidos del mismo instante desempataban
 * comparando textos (`MAN-...` contra `IND-...`), que ordena por tienda.
 *
 * @returns {Promise<{pedidos:object[], total:number|null, hayMas:boolean, pagina:number}>}
 */
export async function listHistorial({
  usuario, pagina = 0, estado, tienda, pago, desde, hasta, busqueda, area,
} = {}) {
  const sb = getSupabase()
  const pag = Math.max(0, Number(pagina) || 0)

  // Solo se acepta un área de la lista: lo que llegue por la url no puede
  // convertirse en un patrón de búsqueda cualquiera contra la base.
  const areaPedida = area && area !== 'TODAS' && esAreaFiltrable(area)
    ? String(area).toUpperCase()
    : null

  // El join extra SOLO cuando hace falta: sin filtro, la consulta de siempre.
  let consulta = sb.from('pedidos')
    .select(areaPedida ? SELECT_CON_AREA : SELECT, { count: 'exact' })
  consulta = aplicarAlcance(consulta, usuario)

  // ☠️ `ilike '%AREA%'`, NUNCA `eq`. `area` guarda combinaciones en un solo
  // texto (`ESTAMPADO + BORDADO`, 82 pedidos): con `=` se perderían 77 pedidos
  // de bordado y 75 de estampado, sin que la pantalla lo note.
  if (areaPedida) consulta = consulta.ilike('filtro_area.area', `%${areaPedida}%`)

  if (estado && estado !== 'TODOS') consulta = consulta.eq('estado_pedido', estado)
  if (tienda && tienda !== 'TODAS') consulta = consulta.eq('tienda_id', tienda)
  if (pago && pago !== 'TODOS') consulta = consulta.eq('estado_pago', pago)
  if (desde) consulta = consulta.gte('fecha_pedido', desde)
  if (hasta) consulta = consulta.lte('fecha_pedido', hasta)

  // Búsqueda sobre TODO el histórico, no sobre la página.
  //
  // El número de pedido se busca en la propia tabla; el nombre, la cédula y el
  // celular viven en `clientes`, así que primero se resuelve a qué clientes
  // corresponden (consulta acotada, sin tildes) y se filtra por sus ids.
  //
  // ☠️ Los ids de clientes viajan en la URL: con 1-2 caracteres se busca solo el
  // número de pedido, y nunca van más de MAX_IDS_EN_URL. Ver lib/historial-busqueda.js.
  const termino = String(busqueda ?? '').trim()
  let busquedaTruncada = false
  if (termino) {
    let ids = []
    if (buscaEnClientes(termino)) {
      const r = await idsClientesQueCoinciden(termino, MAX_IDS_EN_URL)
      ids = r.ids
      busquedaTruncada = r.truncado
    }
    const filtro = filtroBusqueda(termino, ids)
    if (filtro) consulta = consulta.or(filtro)
  }

  const primera = pag * TAMANO_PAGINA
  const { data, error, count } = await consulta
    .order('unique_id', { ascending: false })
    .range(primera, primera + TAMANO_PAGINA - 1)

  // ☠️ Un tramo que empieza pasada la última fila NO es una avería: es una
  // página que ya no existe. PostgREST contesta 416 y eso llegaba al usuario
  // como "El Historial fallo al cargar" (4-sep-2026, 19:45). Cualquier OTRO
  // error sí se propaga: tragárselos haría que "no hay pedidos" y "no pude
  // leer" se vieran idénticos.
  if (error && esFueraDeRango(error)) {
    return { pedidos: [], total: null, hayMas: false, pagina: pag, busquedaTruncada }
  }
  if (error) throw error

  const pedidos = (data || []).map(aPedido)

  // ☠️ Con filtro de área el `count` NO es de fiar: `filtro_area:...!inner(area)`
  // es un join a una relación de muchos, así que cuenta FILAS DEL JOIN. Medido
  // el 4-sep-2026: ESTAMPADO 441 pedidos → 733 filas (1,66×). Publicarlo hacía
  // que la cabecera mintiera y que "Ver más" sobreviviera a la última página
  // hasta pedir un tramo inexistente. Ver lib/historial-paginacion.js.
  const { total, hayMas } = resumenPagina({
    conteo: count,
    recibidas: pedidos.length,
    primera,
    tamano: TAMANO_PAGINA,
    fiable: conteoEsFiable({ areaPedida }),
  })

  return { pedidos, total, hayMas, pagina: pag, busquedaTruncada }
}
