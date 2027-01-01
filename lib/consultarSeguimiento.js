// lib/consultarSeguimiento.js
// Un pedido por número + celular. Lo usan la página pública (/api/publico/pedido)
// y la tablet de la tienda (/api/mandi/seguimiento): misma regla, mismo mensaje.
//
// ☠️ Un solo mensaje para todo fallo (no existe, otro celular, otra tienda): si
// dijera «ese pedido existe pero el celular no», regalaría la mitad del secreto.

import {
  normalizarNumero, pedidoCoincideNumero, celularCoincide, armarRespuesta,
  decidirLimite, LIMITE, MENSAJE_NO_ENCONTRADO, MENSAJE_DEMASIADOS,
} from './seguimientoPublico'
import { tiendaSeguimiento } from './tiendasSeguimiento'
import { calcularEtapa } from './etapaCliente'
import {
  buscarPedidosPorNumero, cargarDetallePublico, celularDelCliente,
  abrirConsulta, contarIntentos, cerrarConsulta,
} from './db/seguimiento'
import { registrarEvento } from './eventos'

const SIN_CACHE = { 'Cache-Control': 'no-store' }

/** @param {{body:object, ip:string, ruta:string, topeIp?:number}} p  @returns {Promise<Response>} */
export async function responderSeguimiento({ body, ip, ruta, topeIp = LIMITE.porIp }) {
  // Qué página pregunta: 'mandarina' (por defecto) o 'ind'. Solo busca pedidos de ESA tienda.
  const tienda = tiendaSeguimiento(body?.tienda)
  const n = normalizarNumero(body?.numero)
  // Siempre el número pelado: «6308» y «MAN-JAC-6308» comparten el mismo contador.
  // IND lleva prefijo para que sus fallos no bloqueen el mismo número en Mandarina.
  const pelado = n ? n.numero : String(body?.numero ?? '').slice(0, 40)
  const numero = tienda.clave === 'mandarina' ? pelado : `${tienda.clave}:${pelado}`

  try {
    const consultaId = await abrirConsulta({ ip, numero })
    const intentos = await contarIntentos({ ip, numero, antesDe: consultaId })
    if (decidirLimite(intentos, topeIp) === 'bloqueado') {
      await cerrarConsulta(consultaId, 'bloqueado')
      return Response.json({ error: MENSAJE_DEMASIADOS }, { status: 429, headers: SIN_CACHE })
    }

    // Un número suelto puede calzar con más de un pedido de MANDARINA (p. ej.
    // MAN-JAC-6308 y MAN-AND-6308). No te quedes con el primero: revisa el celular
    // de cada candidato (solo esa columna) y carga el detalle únicamente del que calce.
    const candidatos = n ? await buscarPedidosPorNumero(n, tienda.tiendaId) : []
    let pedido = null
    for (const p of candidatos) {
      if (p.tienda_id !== tienda.tiendaId || !pedidoCoincideNumero(p.pedido_id, n)) continue
      if (celularCoincide(body?.celular, await celularDelCliente(p.cliente_id))) { pedido = p; break }
    }

    if (!pedido) {
      await cerrarConsulta(consultaId, 'fallo')
      return Response.json({ error: MENSAJE_NO_ENCONTRADO }, { status: 404, headers: SIN_CACHE })
    }

    const detalle = await cargarDetallePublico(pedido)
    const etapaInfo = calcularEtapa({ pedido, items: detalle.items, logs: detalle.logs, guia: detalle.guia })
    await cerrarConsulta(consultaId, 'ok', pedido.pedido_id)
    return Response.json(armarRespuesta({ pedido, ...detalle, etapaInfo }), { headers: SIN_CACHE })
  } catch (e) {
    await registrarEvento({
      fuente: 'supabase',
      nivel: 'error',
      mensaje: `El seguimiento público falló: ${e?.message || e}`,
      detalle: { ruta, numero },
    })
    return Response.json(
      { error: 'No pudimos cargar tu pedido. Intenta de nuevo en un momento.' },
      { status: 500, headers: SIN_CACHE },
    )
  }
}
