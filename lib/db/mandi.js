// lib/db/mandi.js — lo que Mandi (/mandi) lee de la base. Solo lectura.
// El alcance (qué tiendas y de quién) lo pone listHistorial: los ids que llegan
// aquí YA pasaron por aplicarAlcance. No llamar con ids que mande el navegador.
import { getSupabase } from '../supabase'
import { listHistorial } from './historial'
import { cargarDetallePublico } from './seguimiento'
import { calcularEtapa } from '../etapaCliente'
import { elegirPedidos, tarjetaMandi, terminoMandi, MAX_PEDIDOS } from '../mandi'

// join(','), nunca plantillas: ver tests/select-no-se-rompe-en-el-build.test.js
const COLS = [
  'pedido_id', 'tienda_id', 'cliente_id', 'fecha_pedido', 'fecha_actualizacion', 'fecha_entrega_prometida',
  'estado_pedido', 'estado_pago', 'monto_total', 'monto_abonado',
  'fecha_impresion_produccion', 'guia_numero', 'guia_transportista',
].join(',')

export async function buscarParaMandi({ usuario, q }) {
  const b = terminoMandi(q)
  if (!b) return { corto: true, pedidos: [], hayMas: false }
  const h = await listHistorial({ usuario, busqueda: b.termino })
  const elegidos = elegirPedidos(h.pedidos, b)
  const ids = elegidos.slice(0, MAX_PEDIDOS).map((p) => p.PEDIDO_ID)
  if (!ids.length) return { pedidos: [], hayMas: h.hayMas, buscado: b.termino }

  const { data, error } = await getSupabase().from('pedidos').select(COLS).in('pedido_id', ids)
  if (error) throw error
  const porId = new Map((data || []).map((p) => [p.pedido_id, p]))
  const pedidos = await Promise.all(ids.filter((id) => porId.has(id)).map(async (id) => {
    const pedido = porId.get(id)
    const d = await cargarDetallePublico(pedido)
    const { etapa } = calcularEtapa({ pedido, items: d.items, logs: d.logs, guia: d.guia })
    return tarjetaMandi({ pedido, ...d, etapa })
  }))
  return { pedidos, hayMas: h.hayMas || h.busquedaTruncada || elegidos.length > MAX_PEDIDOS }
}
