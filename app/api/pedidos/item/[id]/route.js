export const dynamic = 'force-dynamic'
import { requireAdmin } from '@/lib/auth'
import { rechazoSiPedidoAjeno } from '@/lib/pedidoAjeno'
import { logCambio } from '@/lib/pedidos'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { parseSubestados, serializeSubestados } from '@/lib/subestados'
import {
  updateItem,
  updateSubestado,
  updateNotasArea,
  updateSubestadoCorte,
  softDeleteItem,
  getItemById,
} from '@/lib/db/detalle'
import { setEstado, todosItemsListos, getPedidoById, tieneTrabaDeCorte } from '@/lib/db/pedidos'
import { recalcTotalesSeguro } from '@/lib/db/totales'
import { eventosDelCambio, eventoDeCorte, debeAutoMarcarCorte } from '@/lib/prendaEventos'
import { registrarEventosPrenda } from '@/lib/db/prendaEventos'
import { aprobarPorListo, deshacerAprobacion } from '@/lib/db/disenos'
import { areasDe, debeDeshacerAprobacion } from '@/lib/disenos'
import { registrarEvento } from '@/lib/eventos'

export async function PATCH(req, { params }) {
  try {
    const { id } = params
    const body = await req.json()
    const usuarioId = body._usuarioId || 'SISTEMA'

    // Buscar el ítem (se necesita para logs y auto-avance; las escrituras van por repo).
    const item = await getItemById(id)
    if (!item) return Response.json({ error: 'Ítem no encontrado' }, { status: 404 })
    // Un vendedor modifica solo prendas de SUS pedidos.
    const ajeno = await rechazoSiPedidoAjeno(item.PEDIDO_ID)
    if (ajeno) return ajeno
    const bodyKeys = Object.keys(body).filter(k => !k.startsWith('_'))

    // ── CASO 1: solo NOTAS_AREA ──────────────────────────────────────────────
    if (bodyKeys.length === 1 && bodyKeys[0] === 'NOTAS_AREA') {
      await updateNotasArea(id, body.NOTAS_AREA ?? '')
      if (body.NOTAS_AREA) {
        await logCambio(item.PEDIDO_ID, `NOTA ${item.PRODUCTO_NOMBRE}`, '', body.NOTAS_AREA, usuarioId).catch(() => {})
      }
      return Response.json({ ok: true })
    }

    // ── CASO 1b: solo SUBESTADO_CORTE ────────────────────────────────────────
    if (bodyKeys.length === 1 && bodyKeys[0] === 'SUBESTADO_CORTE') {
      await updateSubestadoCorte(id, body.SUBESTADO_CORTE)
      await logCambio(item.PEDIDO_ID, `CORTE ${item.PRODUCTO_NOMBRE}`, item.SUBESTADO_CORTE || 'PENDIENTE', body.SUBESTADO_CORTE, usuarioId).catch(() => {})
      // Registro por prenda (con item_id). El log de arriba se queda tal cual:
      // esto es aditivo y nada de lo que ya existe cambia de comportamiento.
      await registrarEventosPrenda(eventoDeCorte({ item, estadoNuevo: body.SUBESTADO_CORTE, usuario: usuarioId }))
      return Response.json({ ok: true })
    }

    // ── CASO 2: SUBESTADO (posible multi-área con AREA_ROL) ───────────────────
    if (bodyKeys.length <= 2 && bodyKeys.includes('SUBESTADO')) {
      const areaRol = body.AREA_ROL // área específica que cambia
      const nuevoEstado = body.SUBESTADO

      // Valor resultante (para log y chequeo de auto-avance). El repo recomputa
      // internamente lo mismo para la escritura dual.
      let nuevoValor
      // Cómo estaba cada área ANTES de escribir (lo necesita el gancho de diseños).
      const antes = parseSubestados(item.SUBESTADO, item.AREA)
      if (areaRol) {
        const subestados = { ...antes }
        subestados[areaRol] = nuevoEstado
        nuevoValor = serializeSubestados(subestados)
      } else {
        nuevoValor = nuevoEstado
      }

      await updateSubestado(id, nuevoEstado, areaRol)

      // ── Biblioteca de diseños: LISTO aprueba el archivo; salir de LISTO lo deshace ──
      // Solo el área que cambió (la `areaRol`, o todas las de la prenda si el cambio
      // no trae área). Opcional y sin riesgo: si falla se anota y el subestado
      // ya guardado sigue igual.
      try {
        const areasCambiadas = areaRol ? [String(areaRol).toUpperCase()] : areasDe(item.AREA)
        for (const area of areasCambiadas) {
          const previo = antes[area] ?? antes._simple
          if (nuevoEstado === 'LISTO' && previo !== 'LISTO') {
            await aprobarPorListo({ itemId: id, area })
          } else if (debeDeshacerAprobacion(previo, nuevoEstado)) {
            await deshacerAprobacion({ itemId: id, area })
          }
        }
      } catch (disenoErr) {
        console.error('Gancho de diseños (LISTO) error:', disenoErr)
        await registrarEvento({
          fuente: 'disenos', nivel: 'error', pedidoId: item.PEDIDO_ID,
          mensaje: `PATCH item ${id}: no se pudo actualizar la aprobación del diseño: ${disenoErr?.message || disenoErr}`,
          detalle: { itemId: id, areaRol: areaRol || null, nuevoEstado },
        })
      }
      await logCambio(item.PEDIDO_ID, `SUBESTADO ${item.PRODUCTO_NOMBRE}${areaRol ? ` (${areaRol})` : ''}`, item.SUBESTADO, nuevoValor, usuarioId).catch(() => {})

      // ── Pieza 4: la marca de corte que se pone sola ──────────────────────
      // Si el área ya está trabajando la prenda (EN_PROCESO o LISTO), la tela
      // está cortada. ☠️ ENVIADO_APROBACION NO cuenta: mandar el arte al cliente
      // no exige tocar la tela, y marcarlo sacaría de la bandeja de Corte
      // prendas que sí hay que cortar (42 vivas el 4-sep-2026).
      //
      // Va DESPUÉS de guardar el subestado y antes del auto-avance: si esto
      // falla, el trabajo del área ya quedó guardado igual.
      //
      // ☠️ Y NO corre si el cortador dejó el pedido trabado («falta algo», ver
      // lib/cortePedido.js). Sin esto, el pedido que acaba de trabar se le iría
      // de la bandeja en cuanto el área tocara la prenda — que es justo el
      // defecto que la traba viene a cerrar.
      const trabado = await tieneTrabaDeCorte(item.PEDIDO_ID)
      if (debeAutoMarcarCorte(item, nuevoEstado, { trabado })) {
        try {
          await updateSubestadoCorte(id, 'CORTADO')
          await logCambio(item.PEDIDO_ID, `CORTE ${item.PRODUCTO_NOMBRE}`, item.SUBESTADO_CORTE || 'PENDIENTE', 'CORTADO', 'SISTEMA').catch(() => {})
        } catch (corteErr) {
          // No bloquea: el área ya movió su prenda y eso es lo que importa.
          console.error('Auto-marcado de corte error:', corteErr)
        }
      }

      // Registro por prenda: el evento del área y, si tocó, el del corte AUTO.
      await registrarEventosPrenda(eventosDelCambio({ item, areaRol, estadoNuevo: nuevoEstado, usuario: usuarioId, trabado }))

      // ── Auto-avance a DESPACHO si TODOS los ítems del pedido están LISTO ──
      // updateSubestado ya escribió (dual-write); todosItemsListos relee del backend
      // activo e incluye el valor recién guardado. getPedidoById respeta DATA_BACKEND.
      try {
        const todosListos = await todosItemsListos(item.PEDIDO_ID)
        if (todosListos) {
          const pedido = await getPedidoById(item.PEDIDO_ID)
          if (pedido && pedido.ESTADO_PEDIDO === 'EN_FABRICA') {
            // dual-write: solo la celda ESTADO_PEDIDO (Sheets + Supabase).
            await setEstado(item.PEDIDO_ID, 'DESPACHO')
            await logCambio(item.PEDIDO_ID, 'ESTADO_PEDIDO', 'EN_FABRICA', 'DESPACHO', 'SISTEMA').catch(() => {})
          }
        }
      } catch (autoErr) {
        console.error('Auto-avance DESPACHO error:', autoErr)
        // No bloqueamos la respuesta si falla el auto-avance
      }

      return Response.json({ ok: true, subestado: nuevoValor })
    }

    // ── CASO 3: edición general del ítem (editar-pedido) ──────────────────────
    // Solo campos de producto (nombre/color/talla/área/cantidad/precio/subtotal/fotos).
    //
    // SOLO ADMIN. El vendedor aprueba el pedido antes de crearlo (paso 4 de Nueva
    // Venta) y a partir de ahí el contenido está congelado: cambiar talla, cantidad
    // o precio con la prenda ya en producción cuesta material o descuadra la caja.
    // Los casos 1/1b/2 de arriba (subestados y notas de área) NO pasan por aquí:
    // esos los mueve producción y siguen abiertos.
    const auth = await requireAdmin(req)
    if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status })

    const campos = {}
    if (body.PRODUCTO_NOMBRE !== undefined)       campos.PRODUCTO_NOMBRE = body.PRODUCTO_NOMBRE
    if (body.COLOR !== undefined)                 campos.COLOR = body.COLOR
    if (body.TALLA !== undefined)                 campos.TALLA = body.TALLA
    if (body.AREA !== undefined)                  campos.AREA = body.AREA
    if (body.DETALLE_PERSONALIZADO !== undefined) campos.DETALLE_PERSONALIZADO = body.DETALLE_PERSONALIZADO
    if (body.CANTIDAD !== undefined) {
      campos.CANTIDAD = String(body.CANTIDAD)
      campos.SUBTOTAL = String((parseFloat(item.PRECIO_UNIT || 0) * parseInt(body.CANTIDAD || 1)).toFixed(2))
    }
    if (body.PRECIO_UNIT !== undefined) {
      campos.PRECIO_UNIT = String(body.PRECIO_UNIT)
      campos.SUBTOTAL = String((parseFloat(body.PRECIO_UNIT) * parseInt(body.CANTIDAD ?? item.CANTIDAD ?? 1)).toFixed(2))
    }
    if (body.SUBTOTAL !== undefined) campos.SUBTOTAL = String(body.SUBTOTAL)

    // Fotos: '' limpia, http se conserva, base64 se sube a Cloudinary.
    for (const field of ['FOTO_PECHO_URL', 'FOTO_ESPALDA_URL', 'FOTO_MANGA_D_URL', 'FOTO_MANGA_I_URL']) {
      if (body[field] === undefined) continue
      if (body[field] === '') { campos[field] = '' }
      else if (body[field].startsWith('http')) { campos[field] = body[field] }
      else if (body[field].startsWith('data:')) {
        try {
          const r = await uploadToCloudinary(body[field], `${id}_${field}.jpg`, 'mandarina-pro/pedidos')
          campos[field] = r.url
        } catch (e) { console.error('Photo upload error:', e.message) }
      }
    }

    // Escritura principal de campos editables (dual-write, reescribe fila en Sheets).
    await updateItem(id, campos)

    // Defensivo: SUBESTADO / NOTAS_AREA en una edición general (hoy no los manda
    // la UI, pero se preservan por compatibilidad). Cada uno es su propio dual-write.
    if (body.SUBESTADO !== undefined)  await updateSubestado(id, body.SUBESTADO)
    if (body.NOTAS_AREA !== undefined) await updateNotasArea(id, body.NOTAS_AREA)

    // Logs (idénticos a la versión previa).
    if (body.SUBESTADO) await logCambio(item.PEDIDO_ID, `SUBESTADO ${item.PRODUCTO_NOMBRE}`, item.SUBESTADO, body.SUBESTADO, usuarioId).catch(() => {})
    if (body.NOTAS_AREA && body.NOTAS_AREA !== item.NOTAS_AREA) await logCambio(item.PEDIDO_ID, `NOTA ${item.PRODUCTO_NOMBRE}`, '', body.NOTAS_AREA, usuarioId).catch(() => {})

    const cambios = []
    if (body.COLOR !== undefined && body.COLOR !== item.COLOR) cambios.push(`Color: ${item.COLOR}→${body.COLOR}`)
    if (body.TALLA !== undefined && body.TALLA !== item.TALLA) cambios.push(`Talla: ${item.TALLA}→${body.TALLA}`)
    if (body.CANTIDAD !== undefined && String(body.CANTIDAD) !== String(item.CANTIDAD)) cambios.push(`Cant: ${item.CANTIDAD}→${body.CANTIDAD}`)
    if (body.PRECIO_UNIT !== undefined && String(body.PRECIO_UNIT) !== String(item.PRECIO_UNIT)) cambios.push(`Precio: $${item.PRECIO_UNIT}→$${body.PRECIO_UNIT}`)
    if (body.AREA !== undefined && body.AREA !== item.AREA) cambios.push(`Área: ${item.AREA}→${body.AREA}`)
    if (cambios.length > 0) await logCambio(item.PEDIDO_ID, `EDICION ${item.PRODUCTO_NOMBRE}`, '', cambios.join(' | '), usuarioId).catch(() => {})

    // Cambió el dinero de una prenda ⇒ cuadrar la fila del PEDIDO. Sin esto el
    // ítem quedaba con el precio nuevo y el pedido con el total viejo (historial,
    // tablero, ventas del mes y PDF mostraban el importe anterior).
    let totales = null
    if (campos.SUBTOTAL !== undefined) {
      totales = await recalcTotalesSeguro(item.PEDIDO_ID, { logCambio, usuarioId })
    }

    return Response.json({ ok: true, totales })
  } catch (e) {
    console.error('PATCH item error:', e)
    return Response.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(req, { params }) {
  try {
    // Eliminar una prenda de un pedido en fábrica: solo ADMIN (ver CASO 3).
    const auth = await requireAdmin(req)
    if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status })

    const { id } = params
    const body = await req.json()
    const usuarioId = body._usuarioId || 'SISTEMA'

    // Se lee para el log (PRODUCTO_NOMBRE / PEDIDO_ID); la escritura va por repo.
    const item = await getItemById(id)
    if (!item) return Response.json({ error: 'Ítem no encontrado' }, { status: 404 })

    // Soft-delete dual-write: Sheets SUBESTADO='ELIMINADO', Supabase eliminado=true.
    await softDeleteItem(id, usuarioId)
    await logCambio(item.PEDIDO_ID, 'ITEM_ELIMINADO', item.PRODUCTO_NOMBRE, 'ELIMINADO', usuarioId).catch(() => {})

    // Quitar una prenda baja el total del pedido.
    const totales = await recalcTotalesSeguro(item.PEDIDO_ID, { logCambio, usuarioId })

    return Response.json({ ok: true, totales })
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 })
  }
}
