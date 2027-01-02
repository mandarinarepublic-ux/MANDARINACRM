// lib/db/etiquetas.js — Los pedidos que se ofrecen en IMPRIME ETIQUETAS.
//
// ☠️ El select se arma con join(','), nunca concatenando plantillas (el build se
// come el separador), y se lee con leerTodo: PostgREST corta en 1000 sin avisar.

import { getSupabase } from '../supabase'
import { leerTodo } from '../leerTodo.js'
import { inicioDiaEcuador } from '../parseFecha.js'
import { direccionSinCiudad } from '../direccionPedido.js'
import { direccionSinUrl } from '../ubicacionMapa.js'
import { seImprime } from '../prenda-se-fabrica.js'
import { esLineaDeEnvio } from '../todosListos.js'
import { CAMPO_ETIQUETA, ETIQUETAS_DESDE, TIENDAS_ETIQUETA, estadoImpresion } from '../etiqueta.js'

const SELECT = [
  'pedido_id', 'unique_id', 'tienda_id', 'fecha_pedido', 'estado_pedido',
  'direccion_pedido', 'ciudad_pedido', 'guia_transportista',
  'prendas:detalle_pedido(producto_nombre,cantidad,subestado,eliminado)',
  'clientes(nombre,cedula,celular,ciudad,direccion)',
  'bitacora:logs_pedidos(log_id,fecha,usuario,valor_despues)',
].join(',')

function aEtiqueta(p) {
  const prendas = (p.prendas || []).filter((d) => seImprime(d) && !esLineaDeEnvio(d.producto_nombre))
  return {
    PEDIDO_ID: p.pedido_id,
    TIENDA_ID: p.tienda_id,
    FECHA_PEDIDO: p.fecha_pedido ?? '',
    ESTADO_PEDIDO: p.estado_pedido ?? '',
    TRANSPORTISTA: p.guia_transportista ?? '',
    PRENDAS: prendas.reduce((s, d) => s + (Number(d.cantidad) || 1), 0),
    ...estadoImpresion(p.bitacora),
    CLIENTE: p.clientes?.nombre ?? '',
    CEDULA: p.clientes?.cedula ?? '',
    CELULAR: p.clientes?.celular ?? '',
    // La del PEDIDO manda; la ficha del cliente solo si el pedido no trae.
    // Sin el link del mapa: en la etiqueta no se puede tocar y le quita espacio a la calle.
    DIRECCION: direccionSinUrl(direccionSinCiudad(p.direccion_pedido)).trim() || direccionSinUrl(direccionSinCiudad(p.clientes?.direccion)).trim(),
    CIUDAD: String(p.ciudad_pedido || p.clientes?.ciudad || '').trim(),
  }
}

// Qué pedidos entran en la pantalla. La misma regla para leer y para registrar.
const alcance = (consulta) => consulta
  .in('tienda_id', Object.keys(TIENDAS_ETIQUETA))
  .gte('fecha_pedido', inicioDiaEcuador(ETIQUETAS_DESDE).toISOString())
  .neq('estado_pedido', 'CANCELADO')
  .eq('tienda_sin_pagar', false)   // compra de la tablet que aún no se paga

export async function listEtiquetas() {
  const filas = await leerTodo(() => alcance(getSupabase().from('pedidos').select(SELECT))
    .eq('bitacora.campo', CAMPO_ETIQUETA)
    .order('fecha_pedido', { ascending: false })
    .order('pedido_id', { ascending: false }))
  return filas.map(aEtiqueta)
}

/**
 * Anota en la bitácora de cada pedido. Una sola inserción: o quedan todos o
 * ninguno. A diferencia de logCambio, aquí un fallo SÍ se avisa: de este registro
 * depende que no se repitan etiquetas.
 * @param {{id:string, valor:string}[]} lineas
 * @returns {Promise<number>} cuántos pedidos se anotaron
 */
export async function anotarEtiquetas(lineas, usuario) {
  const sb = getSupabase()
  const { data, error } = await alcance(sb.from('pedidos').select('pedido_id')).in('pedido_id', lineas.map((l) => l.id))
  if (error) throw error
  const validos = new Set((data || []).map((p) => p.pedido_id))
  const filas = lineas.filter((l) => validos.has(l.id))
    .map((l) => ({ pedido_id: l.id, usuario, campo: CAMPO_ETIQUETA, valor_antes: '', valor_despues: l.valor }))
  if (!filas.length) return 0
  const { error: e2 } = await sb.from('logs_pedidos').insert(filas)
  if (e2) throw e2
  return filas.length
}
