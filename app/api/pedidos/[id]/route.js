export const dynamic = 'force-dynamic'
import { limpiarInstrucciones } from '@/lib/hojasPedido'
import { requireAdmin, sesionActual } from '@/lib/auth'
import { getUsuarioById } from '@/lib/db/usuarios'
import { fechaAhora } from '@/lib/sheets'
import { logCambio, subestadoInicial } from '@/lib/pedidos'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { updatePedido, markImpreso, getPedidoById } from '@/lib/db/pedidos'
import { createGuia } from '@/lib/db/guias'
import { createItem } from '@/lib/db/detalle'
import { createPago } from '@/lib/db/pagos'
import { recalcTotalesSeguro } from '@/lib/db/totales'
import { notificarGuiaDespachada } from '@/lib/telegram'
import { ESTADOS_QUE_EXIGEN_PAGO, transferenciaSinConfirmar } from '@/lib/transferenciaTienda'
import { sinPagarEnTienda } from '@/lib/ventaTienda/estados'
import { puedeAbrirPedido } from '@/lib/tiendasUsuario'
import { rechazoSiPedidoAjeno } from '@/lib/pedidoAjeno'
import { stickersDePedido } from '@/lib/db/unidades'
import { fijarArchivoDelVendedor } from '@/lib/disenosRuta'
import { puntoValido, linkGoogleMaps } from '@/lib/ubicacionMapa'

// Detalle de UN pedido (join acotado a ese id vía getPedidoById). Las pantallas
// de detalle y edición antes bajaban la lista COMPLETA con join de 5 tablas solo
// para mostrar uno; esto trae únicamente ese pedido → mucho más rápido.
export async function GET(req, { params }) {
  try {
    const pedido = await getPedidoById(params.id)
    if (!pedido) return Response.json({ error: 'Pedido no encontrado' }, { status: 404 })

    // Un VENDEDOR solo abre sus propios pedidos. El id sale de la COOKIE FIRMADA,
    // no de una cabecera: antes bastaba con NO mandarla para saltarse el control.
    // Sin sesión solo se llega hasta aquí con el token de máquina (los agentes de
    // WhatsApp), que no es un vendedor y no se restringe.
    const sesion = await sesionActual()
    const sesionId = sesion?.id
    if (sesionId) {
      const usuario = await getUsuarioById(sesionId).catch(() => null)
      // Con VER_TODAS_LAS_VENTAS abre los de todos, de sus tiendas (como el Historial).
      if (!puedeAbrirPedido(usuario, { vendedorId: pedido.VENDEDOR_ID, tiendaId: pedido.TIENDA_ID })) {
        return Response.json({ error: 'Este pedido es de otro vendedor' }, { status: 403 })
      }
    }

    // Qué números de sticker salieron. Si falla, el pedido se ve igual.
    const stickers = await stickersDePedido(params.id).catch((e) => { console.error('stickers del pedido:', e.message); return {} })
    for (const i of pedido.items || []) if (stickers[i.ITEM_ID]) i.STICKERS = stickers[i.ITEM_ID]

    return Response.json({ pedido })
  } catch (e) {
    console.error('GET pedido/[id] error:', e)
    return Response.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req, { params }) {
  try {
    const { id } = params
    const body = await req.json()
    const usuarioId = body._usuarioId || 'SISTEMA'

    // Lectura vía repo (respeta DATA_BACKEND) para diffear contra el valor actual.
    const pedido = await getPedidoById(id)
    if (!pedido) return Response.json({ error: 'Pedido no encontrado' }, { status: 404 })
    // Un vendedor modifica solo los suyos (VER_TODAS_LAS_VENTAS es para mirar).
    const ajeno = await rechazoSiPedidoAjeno(pedido)
    if (ajeno) return ajeno

    // Ni pago ni producción por aquí mientras la compra de la tablet no esté confirmada.
    if (body.nuevoPago || ESTADOS_QUE_EXIGEN_PAGO.has(body.ESTADO_PEDIDO)) {
      const sinPagar = sinPagarEnTienda(pedido)
      if (sinPagar) return Response.json({ error: sinPagar }, { status: 409 })
    }

    const now = fechaAhora()
    const changes = []

    // ── Campos editables del pedido (dual-write, escritura parcial por celda) ──
    const campos = {}

    if (body.ESTADO_PEDIDO && body.ESTADO_PEDIDO !== pedido.ESTADO_PEDIDO) {
      // 🏦 Transferencia de la tienda sin confirmar: no sale a producción (ni
      // se cierra) hasta que un ADMIN confirme la plata en la sección Pagos.
      if (ESTADOS_QUE_EXIGEN_PAGO.has(body.ESTADO_PEDIDO) && transferenciaSinConfirmar(pedido.pagos)) {
        return Response.json(
          { error: 'Falta confirmar la transferencia: un ADMIN la confirma en la sección Pagos del pedido.' },
          { status: 409 },
        )
      }
      changes.push({ campo: 'ESTADO_PEDIDO', antes: pedido.ESTADO_PEDIDO, despues: body.ESTADO_PEDIDO })
      campos.estadoPedido = body.ESTADO_PEDIDO
    }

    if (body.DIRECCION_TEXTO !== undefined) {
      if (body.DIRECCION_TEXTO !== pedido.DIRECCION_TEXTO && body.DIRECCION_TEXTO !== pedido.DIRECCION_PEDIDO) {
        changes.push({ campo: 'DIRECCION', antes: pedido.DIRECCION_TEXTO || pedido.DIRECCION_PEDIDO, despues: body.DIRECCION_TEXTO })
      }
      campos.direccionPedido = body.DIRECCION_TEXTO
    }

    if (body.CIUDAD_PEDIDO !== undefined) {
      if (body.CIUDAD_PEDIDO !== pedido.CIUDAD_PEDIDO) {
        changes.push({ campo: 'CIUDAD', antes: pedido.CIUDAD_PEDIDO, despues: body.CIUDAD_PEDIDO })
      }
      campos.ciudadPedido = body.CIUDAD_PEDIDO
    }

    // El punto del mapa. Si cambian la dirección SIN decir nada del punto, se
    // borra: un QR que manda al motorizado a la casa vieja es peor que ninguno.
    const cambioDireccion = changes.some(c => c.campo === 'DIRECCION' || c.campo === 'CIUDAD')
    if (body.LATITUD !== undefined || body.LONGITUD !== undefined || (cambioDireccion && pedido.LATITUD)) {
      const punto = puntoValido(body.LATITUD, body.LONGITUD)
      const antes = linkGoogleMaps(pedido.LATITUD, pedido.LONGITUD)
      const despues = punto ? linkGoogleMaps(punto.lat, punto.lng) : ''
      if (antes !== despues) {
        changes.push({ campo: 'UBICACION', antes, despues })
        campos.latitud = punto?.lat ?? null
        campos.longitud = punto?.lng ?? null
      }
    }

    if (body.FECHA_ENTREGA_PROMETIDA) {
      changes.push({ campo: 'FECHA_ENTREGA', antes: pedido.FECHA_ENTREGA_PROMETIDA, despues: body.FECHA_ENTREGA_PROMETIDA })
      campos.fechaEntregaPrometida = body.FECHA_ENTREGA_PROMETIDA
    }

    if (body.NOTAS_VENDEDOR !== undefined) campos.notasVendedor = body.NOTAS_VENDEDOR

    // Las instrucciones SE IMPRIMEN: si cambian después de la hoja, la bitácora lo dice.
    if (body.INSTRUCCIONES !== undefined) {
      const despues = limpiarInstrucciones(body.INSTRUCCIONES)
      const antes = pedido.INSTRUCCIONES || ''
      if (despues !== antes) {
        changes.push({ campo: 'INSTRUCCIONES', antes, despues })
        campos.instrucciones = despues || null
      }
    }

    if (body.MONTO_TOTAL !== undefined) {
      campos.montoTotal     = body.MONTO_TOTAL
      campos.montoAbonado   = body.MONTO_ABONADO || pedido.MONTO_ABONADO
      campos.montoPendiente = Math.max(0, Number(body.MONTO_PENDIENTE) || 0)
      campos.estadoPago     = body.ESTADO_PAGO || pedido.ESTADO_PAGO
    }

    if (Object.keys(campos).length > 0) {
      await updatePedido(id, campos)
    }

    // Marcar impreso para producción (fecha + usuario). Va por su propio dual-write
    // (usa timestamp ISO para Supabase, no el string de la hoja).
    let impresion = null
    if (body.marcarImpreso) {
      // markImpreso devuelve el valor REALMENTE persistido (difiere por backend),
      // para que la bitácora no registre un valor distinto del que quedó guardado.
      impresion = await markImpreso(id, usuarioId)
      changes.push({
        campo: 'IMPRESION_PRODUCCION',
        antes: pedido.FECHA_IMPRESION_PRODUCCION || '(nunca impreso)',
        despues: impresion?.fecha || now,
      })
    }

    // Nota libre para la bitácora, sin tocar ningún campo del pedido. La usa
    // Despacho al cerrar un pedido SIN guía (taxi, retiro en tienda), para que
    // quede constancia de por qué se cerró y quién lo hizo.
    if (body.NOTA) {
      changes.push({ campo: 'NOTA', antes: '', despues: String(body.NOTA).slice(0, 500) })
    }

    for (const c of changes) {
      await logCambio(id, c.campo, c.antes, c.despues, usuarioId)
    }

    // ── GUÍA DE DESPACHO → hoja GUIAS_DESPACHO (dual-write) ────────────────────
    if (body.GUIA_NUMERO) {
      let fotoGuiaUrl = ''
      if (body.GUIA_FOTO_BASE64) {
        try {
          const r = await uploadToCloudinary(
            body.GUIA_FOTO_BASE64,
            `guia_${id}_${Date.now()}.jpg`,
            `mandarina-pro/guias`
          )
          fotoGuiaUrl = r.url
        } catch (uploadErr) {
          console.error('Error subiendo foto de guía:', uploadErr.message)
          // No bloquear el despacho si falla la foto
        }
      }

      await createGuia({
        pedidoId: id,
        numero: body.GUIA_NUMERO.trim(),
        transportista: body.GUIA_TRANSPORTISTA || 'SERVIENTREGA',
        fotoUrl: fotoGuiaUrl,
        registradoPor: usuarioId,
        notas: body.GUIA_NOTAS || '',
      })

      await logCambio(
        id, 'GUIA_DESPACHO', '',
        `${body.GUIA_TRANSPORTISTA || 'SERVIENTREGA'} #${body.GUIA_NUMERO}${fotoGuiaUrl ? ' 📷' : ''}`,
        usuarioId
      )

      // ── Aviso al grupo de alarmas: foto de la guía + detalle del pedido ──
      // CON await: en serverless la instancia se congela al responder y un
      // envío suelto se pierde. Nunca bloquea el despacho (no lanza).
      try {
        let registradoPor = usuarioId
        try {
          const u = usuarioId && usuarioId !== 'SISTEMA' ? await getUsuarioById(usuarioId) : null
          if (u?.NOMBRE) registradoPor = u.NOMBRE
        } catch { /* el nombre es cosmético */ }
        const enviado = await notificarGuiaDespachada({
          pedido,
          fotoUrl: fotoGuiaUrl,
          guia: {
            numero: body.GUIA_NUMERO.trim(),
            transportista: body.GUIA_TRANSPORTISTA || 'SERVIENTREGA',
            registradoPor,
          },
        })
        if (!enviado) console.error(`Aviso de guía NO enviado por Telegram (${id})`)
      } catch (avisoErr) {
        console.error('notificarGuiaDespachada falló:', avisoErr?.message || avisoErr)
      }
    }

    // ── Nuevo ítem (dual-write; createItem incluye ARCHIVO_DISENO, deuda #2) ───
    // SOLO ADMIN: sumar prendas a un pedido ya confirmado cambia el total y la
    // carga de fábrica. El vendedor arma el pedido completo antes de aprobarlo.
    let itemAgregado
    if (body.nuevoItem) {
      const auth = await requireAdmin(req)
      if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status })

      const item = body.nuevoItem
      const cloudFolder = `mandarina-pro/pedidos/${id}`

      async function processPhoto(data, name) {
        if (!data) return ''
        if (data.startsWith('http')) return data
        if (data.startsWith('data:')) {
          try {
            const r = await uploadToCloudinary(data, name, cloudFolder)
            return r.url
          } catch (e) { console.error('Photo upload error:', e.message); return '' }
        }
        return ''
      }

      // itemId se resuelve dentro de createItem (cuenta ítems del pedido, +1).
      const itemIdPreview = `${id}` // solo para nombrar fotos de forma estable
      const fotoPecho   = await processPhoto(item.fotoPecho || item.imagenShopify || '', `${itemIdPreview}_pecho.jpg`)
      const fotoEspalda = await processPhoto(item.fotoEspalda || '', `${itemIdPreview}_espalda.jpg`)
      const fotoMangaD  = await processPhoto(item.fotoMangaD  || '', `${itemIdPreview}_manga_d.jpg`)
      const fotoMangaI  = await processPhoto(item.fotoMangaI  || '', `${itemIdPreview}_manga_i.jpg`)

      const nuevoItemId = itemAgregado = await createItem(id, {
        tiendaId: pedido.TIENDA_ID,
        productoNombre: item.productoNombre,
        detalle: item.detalle || '',
        esPersonalizado: item.esPersonalizado,
        color: item.color || '',
        talla: item.talla || '',
        cantidad: item.cantidad || 1,
        precioUnit: item.precioUnit || 0,
        area: item.area || '',
        subestado: subestadoInicial(item.area),
        fotoPecho, fotoEspalda, fotoMangaD, fotoMangaI,
        shopifyVariantId: item.shopifyVariantId || '',
      })

      // 📎 Archivo de la biblioteca que adjuntó quien edita: se fija igual que en
      // Nuevo pedido (id de la SESIÓN, nunca del cuerpo). Nunca impide guardar.
      await fijarArchivoDelVendedor({
        pedidoId: id, itemId: nuevoItemId, area: item.area, archivoId: item.archivoDisenoId,
        usuarioId: auth.usuario.USUARIO_ID, ruta: 'PATCH /api/pedidos/[id]',
      })

      await logCambio(id, 'ITEM_AGREGADO', '', item.productoNombre, usuarioId)

      // Sumar una prenda sube el total del pedido: cuadrar la fila de PEDIDOS.
      await recalcTotalesSeguro(id, { logCambio, usuarioId })
    }

    // ── Nuevo pago (dual-write) ───────────────────────────────────────────────
    if (body.nuevoPago) {
      const pago = body.nuevoPago
      const montoNuevo = parseFloat(pago.monto || 0)
      if (montoNuevo > 0) {
        await createPago(id, {
          tipo: pago.tipo || 'EFECTIVO',
          monto: montoNuevo,
          comprobanteUrl: pago.fotoComprobante || '',
          vendedorId: usuarioId,
          notas: pago.notas || '',
          estado: 'PAGADO', // este flujo siempre marca PAGADO, igual que antes
        })
        await logCambio(id, 'PAGO_AGREGADO', '', `$${montoNuevo.toFixed(2)} ${pago.tipo}`, usuarioId)

        // Los montos llegaron en el body calculados por la pantalla (arriba). Se
        // recalculan contra la base para que el abono no quede cuadrado sobre un
        // total desactualizado ni dependa de lo que mande el navegador.
        await recalcTotalesSeguro(id, { logCambio, usuarioId })
      }
    }

    return Response.json(
      impresion
        ? { ok: true, fechaImpresion: impresion.fecha, impresoPor: impresion.usuario }
        : { ok: true, ...(itemAgregado && { itemId: itemAgregado }) }
    )
  } catch (e) {
    console.error('PATCH pedido error:', e)
    return Response.json({ error: e.message }, { status: 500 })
  }
}
