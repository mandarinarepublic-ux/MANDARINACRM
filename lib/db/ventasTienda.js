// lib/db/ventasTienda.js — la venta de la tablet (crm.ventas_tienda). Solo Supabase.
// Lo que tiene que ser todo o nada vive en la base: docs/sql/2027-01-ventas-tienda.sql
import { getSupabase } from '../supabase'
import { ROL_AUTOSERVICIO } from '../rutasAutoservicio'
import { hoyEcuador } from '../parseFecha'

const falla = (error) => { if (error) throw error }
async function rpc(nombre, args) {
  const { data, error } = await getSupabase().rpc(nombre, args)
  falla(error)
  return data
}

export async function leerVenta(id) {
  const { data, error } = await getSupabase().from('ventas_tienda').select('*').eq('id', String(id || '')).maybeSingle()
  falla(error)
  return data
}

/** Crea la venta y aparta el stock. → { ok, repetida, venta } | { ok:false, faltan } */
export const insertarVenta = (venta, quien) => rpc('crear_venta_tienda', { p_venta: venta, p_quien: quien || '' })

export const confirmarEnBase = ({ ventaId, tipo, monto, vendedorPago, quien, comprobante, notas, entrega }) =>
  rpc('confirmar_venta_tienda', {
    p_venta: ventaId, p_tipo: tipo, p_monto: monto, p_vendedor_pago: vendedorPago, p_quien: quien,
    p_comprobante: comprobante || null, p_notas: notas || null, p_entrega: entrega,
  })

/** true = te toca a ti mandarlo. false = ya salió, otro lo está mandando o se agotaron los intentos. */
export const reclamarAviso = (ventaId, clave) => rpc('reclamar_aviso_tienda', { p_venta: ventaId, p_clave: clave })
export const cerrarAviso = (ventaId, clave, ok, detalle) =>
  rpc('cerrar_aviso_tienda', { p_venta: ventaId, p_clave: clave, p_ok: ok, p_detalle: detalle || null })

export async function ponerPedido(ventaId, pedidoId) {
  const { error } = await getSupabase().from('ventas_tienda')
    .update({ pedido_id: pedidoId, actualizada_en: new Date().toISOString() }).eq('id', ventaId)
  falla(error)
}

/** El usuario de la tablet: a su nombre quedan las ventas, las cobre quien las cobre. */
export async function usuarioAutoservicio() {
  const { data, error } = await getSupabase().from('usuarios').select('usuario_id, nombre, codigo')
    .eq('rol', ROL_AUTOSERVICIO).eq('activo', true).order('fecha').limit(1)
  falla(error)
  if (!data?.[0]) throw new Error('Falta crear el usuario Autoservicio')
  return data[0]
}

/** Los interruptores de crm.tienda_ajustes: { venta: false, … }. Lo que no está, apagado. */
export async function leerAjustes() {
  const { data, error } = await getSupabase().from('tienda_ajustes').select('clave, valor')
  falla(error)
  return Object.fromEntries((data || []).map((a) => [a.clave, a.valor === true]))
}

/** Cambia datos de una venta SOLO si sigue esperando el pago. → la venta | null */
export async function actualizarEnEspera(id, cambios) {
  const { data, error } = await getSupabase().from('ventas_tienda')
    .update({ ...cambios, actualizada_en: new Date().toISOString() })
    .eq('id', id).eq('estado', 'ESPERA_PAGO').select('*').maybeSingle()
  falla(error)
  return data
}

/** Solo si nadie lo cambió mientras tanto. */
export async function ponerCelular(venta, celular, estados) {
  const { data, error } = await getSupabase().from('ventas_tienda')
    .update({ cliente: { ...venta.cliente, celular }, actualizada_en: new Date().toISOString() })
    .eq('id', venta.id).in('estado', estados).eq('cliente->>celular', venta.cliente.celular).select('*').maybeSingle()
  falla(error)
  return data
}

const inicioDeHoy = () => `${hoyEcuador()}T00:00:00-05:00`

export async function turnoSiguiente() {
  const { data, error } = await getSupabase().from('ventas_tienda').select('turno')
    .gte('creada_en', inicioDeHoy()).not('turno', 'is', null).order('turno', { ascending: false }).limit(1)
  falla(error)
  return (data?.[0]?.turno || 0) + 1
}

/** → { porCelular: sin pagar hoy, porHora: todas las de la última hora } */
export async function contarVentas(celular) {
  const contar = () => getSupabase().from('ventas_tienda').select('id', { count: 'exact', head: true })
  const [a, b] = await Promise.all([
    contar().eq('cliente->>celular', celular).neq('estado', 'PAGADA').gte('creada_en', inicioDeHoy()),
    contar().gte('creada_en', new Date(Date.now() - 3600e3).toISOString()),
  ])
  falla(a.error); falla(b.error)
  return { porCelular: a.count || 0, porHora: b.count || 0 }
}

/** Las que pueden tener algo a medias: por pagar de la última hora y pagadas del último día. */
export async function ventasPorRepasar() {
  const hace = (h) => new Date(Date.now() - h * 3600e3).toISOString()
  const leer = (estado, campo, desde) => getSupabase().from('ventas_tienda').select('*').eq('estado', estado).gte(campo, desde).order(campo).limit(200)
  const [a, b] = await Promise.all([leer('ESPERA_PAGO', 'creada_en', hace(1)), leer('PAGADA', 'confirmada_en', hace(24))])
  falla(a.error); falla(b.error)
  return [...a.data, ...b.data]
}

/** Las de los últimos días, para la lista de la tienda. */
export async function ventasRecientes(dias) {
  const { data, error } = await getSupabase().from('ventas_tienda').select('*')
    .gte('creada_en', new Date(Date.now() - dias * 86400e3).toISOString()).order('creada_en', { ascending: false }).limit(500)
  falla(error)
  return data || []
}

/** Quién la entregó y cuándo, una sola vez. → la venta | null si no estaba pagada o ya se entregó */
export async function marcarEntregada(id, quien) {
  const ahora = new Date().toISOString()
  const { data, error } = await getSupabase().from('ventas_tienda')
    .update({ entregada_en: ahora, entregada_por: quien, actualizada_en: ahora })
    .eq('id', id).eq('estado', 'PAGADA').is('entregada_en', null).select('*').maybeSingle()
  falla(error)
  return data
}

export async function marcarHojaEnviada(id) {
  const { error } = await getSupabase().from('ventas_tienda').update({ hoja_enviada_en: new Date().toISOString() }).eq('id', id)
  falla(error)
}

export async function ponerLink(ventaId, linkId) {
  const { error } = await getSupabase().from('ventas_tienda')
    .update({ link_id: linkId, actualizada_en: new Date().toISOString() }).eq('id', ventaId)
  falla(error)
}

/** Las que tienen un link de tarjeta que todavía se puede pagar. */
export async function ventasConLink() {
  const { data, error } = await getSupabase().from('ventas_tienda').select('*').not('link_id', 'is', null)
    .gte('creada_en', new Date(Date.now() - 50 * 3600e3).toISOString()).order('creada_en', { ascending: false }).limit(200)
  falla(error)
  return data || []
}

// ── Carrito abandonado ──
const hace = (dias) => new Date(Date.now() - dias * 86400e3).toISOString()

/** Guarda la compra a medias. Si ese id ya existe (la compra sí quedó), no la toca. */
export async function guardarCarritoEnBase(fila) {
  const { error } = await getSupabase().from('ventas_tienda').insert(fila)
  if (error?.code !== '23505') falla(error)
}

export async function marcarRetomada(id) {
  const { error } = await getSupabase().from('ventas_tienda')
    .update({ estado: 'RETOMADA', actualizada_en: new Date().toISOString() }).eq('id', id).eq('estado', 'CARRITO')
  falla(error)
}

/** true = te toca a ti escribirle. Una sola vez por carrito, antes de mandar nada. */
export async function reservarAvisoCarrito(id) {
  const { data, error } = await getSupabase().from('ventas_tienda').update({ carrito_avisado_en: new Date().toISOString() })
    .eq('id', id).eq('estado', 'CARRITO').is('carrito_avisado_en', null).select('id')
  falla(error)
  return data.length === 1
}

async function carritos(filtrar) {
  const { data, error } = await filtrar(getSupabase().from('ventas_tienda').select('*').eq('estado', 'CARRITO'))
    .order('carrito_desde', { ascending: false }).limit(200)
  falla(error)
  return data || []
}
export const carritosPorAvisar = () => carritos((q) => q.is('carrito_avisado_en', null).gte('carrito_desde', hace(2)))
export const carritosDe = (celular) => carritos((q) => q.eq('cliente->>celular', celular).gte('carrito_desde', hace(7)))
export const carritoPorCodigo = async (codigo) => (await carritos((q) => q.eq('avisos->codigo->>detalle', codigo)))[0] || null

export async function ventasSinPagar() {
  const { data, error } = await getSupabase().from('ventas_tienda').select('*').eq('estado', 'ESPERA_PAGO')
    .lte('creada_en', new Date(Date.now() - 3600e3).toISOString()).order('creada_en').limit(200)
  falla(error)
  return data || []
}

/** Cerradas hoy sin pago: si el cierre se cortó a la mitad, alguna puede seguir con su prenda apartada. */
export async function cerradasHacePoco() {
  const { data, error } = await getSupabase().from('ventas_tienda').select('*').in('estado', ['CARRITO', 'CERRADA'])
    .gte('actualizada_en', hace(1)).lte('actualizada_en', new Date(Date.now() - 2 * 60e3).toISOString()).limit(200)
  falla(error)
  return data || []
}

/** Por qué NO escribirle → { comproDespues, avisadoHace7Dias } */
export async function hechosCarrito(v) {
  const sb = getSupabase()
  const suyas = () => sb.from('ventas_tienda').select('id', { count: 'exact', head: true }).eq('cliente->>celular', v.cliente.celular).neq('id', v.id)
  const [otra, avisada, fichas] = await Promise.all([
    suyas().in('estado', ['PAGADA', 'ESPERA_PAGO']).gte('creada_en', v.creada_en),
    suyas().gte('carrito_avisado_en', hace(7)),
    sb.from('clientes').select('cliente_id').or(`celular.eq.${v.cliente.celular},cedula.eq.${v.cliente.cedula}`).limit(50),
  ])
  for (const r of [otra, avisada, fichas]) falla(r.error)
  let pedidos = 0
  if (fichas.data.length) {
    const r = await sb.from('pedidos').select('pedido_id', { count: 'exact', head: true })
      .in('cliente_id', fichas.data.map((c) => c.cliente_id)).gte('fecha_pedido', v.creada_en).neq('estado_pedido', 'CANCELADO')
    falla(r.error)
    pedidos = r.count
  }
  return { comproDespues: otra.count + pedidos > 0, avisadoHace7Dias: avisada.count > 0 }
}

/** ¿Es la clave del Loop? La base guarda solo su sha256 (docs/sql/2027-01-tienda-clave-loop.sql). */
export async function claveLoopValida(sha256) {
  const { data, error } = await getSupabase().from('tienda_claves').select('nombre').eq('sha256', sha256).eq('activa', true).maybeSingle()
  falla(error)
  return Boolean(data)
}

/** Por celular o pedido, todas las de 7 días; sin nada, solo las que esperan un comprobante. */
export async function buscarVentas({ celular, pedidoId }) {
  let q = getSupabase().from('ventas_tienda').select('*')
    .gte('creada_en', new Date(Date.now() - 7 * 86400e3).toISOString()).order('creada_en', { ascending: false }).limit(50)
  if (pedidoId) q = q.eq('pedido_id', pedidoId)
  else if (celular) q = q.eq('cliente->>celular', celular)
  else q = q.eq('estado', 'ESPERA_PAGO').in('forma', ['TRANSFERENCIA', 'DEUNA'])
  const { data, error } = await q
  falla(error)
  return data || []
}

/** Aparta el número de comprobante para esta compra. false si ya es de otra; repetirlo da true. */
export async function reservarComprobante({ comprobante, ventaId }) {
  const sb = getSupabase()
  const { error } = await sb.from('tienda_comprobantes').insert({ numero: comprobante, venta_id: ventaId })
  if (!error) return true
  if (error.code !== '23505') falla(error)
  const { data, error: e2 } = await sb.from('tienda_comprobantes').select('venta_id').eq('numero', comprobante).maybeSingle()
  falla(e2)
  return data?.venta_id === ventaId
}
