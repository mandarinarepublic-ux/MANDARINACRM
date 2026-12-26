// lib/db/etiquetas.js — Los pedidos que se ofrecen en IMPRIME ETIQUETAS.
//
// ☠️ El select se arma con join(','), nunca concatenando plantillas (el build se
// come el separador), y se lee con leerTodo: PostgREST corta en 1000 sin avisar.

import { getSupabase } from '../supabase'
import { leerTodo } from '../leerTodo.js'
import { inicioDiaEcuador } from '../parseFecha.js'
import { direccionSinCiudad } from '../direccionPedido.js'
import { seImprime } from '../prenda-se-fabrica.js'
import { esLineaDeEnvio } from '../todosListos.js'
import { ETIQUETAS_DESDE, TIENDAS_ETIQUETA } from '../etiqueta.js'

const SELECT = [
  'pedido_id', 'unique_id', 'tienda_id', 'fecha_pedido', 'estado_pedido',
  'direccion_pedido', 'ciudad_pedido', 'guia_transportista',
  'prendas:detalle_pedido(producto_nombre,cantidad,subestado,eliminado)',
  'clientes(nombre,cedula,celular,ciudad,direccion)',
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
    CLIENTE: p.clientes?.nombre ?? '',
    CEDULA: p.clientes?.cedula ?? '',
    CELULAR: p.clientes?.celular ?? '',
    // La del PEDIDO manda; la ficha del cliente solo si el pedido no trae.
    DIRECCION: direccionSinCiudad(p.direccion_pedido) || direccionSinCiudad(p.clientes?.direccion),
    CIUDAD: String(p.ciudad_pedido || p.clientes?.ciudad || '').trim(),
  }
}

export async function listEtiquetas() {
  const filas = await leerTodo(() => getSupabase()
    .from('pedidos')
    .select(SELECT)
    .in('tienda_id', Object.keys(TIENDAS_ETIQUETA))
    .gte('fecha_pedido', inicioDiaEcuador(ETIQUETAS_DESDE).toISOString())
    .neq('estado_pedido', 'CANCELADO')
    .order('fecha_pedido', { ascending: false })
    .order('pedido_id', { ascending: false }))
  return filas.map(aEtiqueta)
}
