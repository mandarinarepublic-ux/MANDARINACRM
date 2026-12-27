import { limpiarInstrucciones } from '@/lib/hojasPedido'
import { esRetiroEnTienda } from '@/lib/direccionPedido'
import { fechaAhora } from '@/lib/sheets'
import { generateItemId, subestadoInicial, logCambio } from '@/lib/pedidos'
import { estadoInicialPedido } from '@/lib/estadoInicialPedido'
import { DIAS_ENTREGA, resolverFechaEntrega } from '@/lib/plazoEntrega'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { listPedidos, createPedido, generatePedidoId, siguienteNumeroPedido, pedidoPorClaveEnvio } from '@/lib/db/pedidos'
import { crearPedidoConReintento, esClaveRepetida, claveEnvioValida } from '@/lib/reintento-pedido'
import { upsertClienteByCedula, findClienteByCedula, updateCliente } from '@/lib/db/clientes'
import { decidirClienteWeb } from '@/lib/clienteTiendaWeb'
import { createItem } from '@/lib/db/detalle'
import { createPago } from '@/lib/db/pagos'
import { enviarPurchase, capiConfigurado } from '@/lib/metaCapi'
import { esCompraParaMeta } from '@/lib/compraParaMeta'
import { registrarEvento } from '@/lib/eventos'
import { sesionActual } from '@/lib/auth'
import { getUsuarioById } from '@/lib/db/usuarios'
import { puedeVerTienda } from '@/lib/tiendasUsuario'
import { waitUntil } from '@vercel/functions'
import { notificarVenta } from '@/lib/telegram'
import { fijarArchivoDelVendedor } from '@/lib/disenosRuta'

export const dynamic = 'force-dynamic'

/**
 * Lista de pedidos con el join completo.
 *
 * ☠️ YA NO ACEPTA `?rol=`, `?vendedor=` NI `?vendedorId=`.
 *
 * Durante meses cualquiera con una sesión —de cualquier rol— podía pedir
 * `?rol=ADMIN` y llevarse los 690 pedidos con nombre, cédula y celular de cada
 * cliente. El servidor obedecía al navegador: quien preguntaba decía quién era.
 *
 * Ahora la identidad sale de la cookie firmada y el alcance se aplica según el
 * rol REAL. Los parámetros que llegaran se ignoran en silencio: no hay ninguno
 * legítimo que mandar.
 *
 * ⚠️ Esta ruta trae las cinco tablas unidas y **pierde prendas**: pide
 * `detalle_pedido` con un `.in()` de todos los ids —1314 filas— y PostgREST
 * corta en 1000. Ninguna pantalla la usa ya; cada una tiene su cola acotada
 * (/api/produccion, /api/corte, /api/despacho, /api/historial, /api/tablero,
 * /api/impresion, /api/calendario, /api/inicio, /api/mis-pedidos). Si vuelves a
 * necesitar una lista, haz otra cola — no la revivas.
 */
export async function GET() {
  try {
    const sesion = await sesionActual()
    if (!sesion?.id) return Response.json({ error: 'No autenticado' }, { status: 401 })

    const usuario = await getUsuarioById(sesion.id)
    if (!usuario) return Response.json({ error: 'Sesion invalida, vuelve a entrar' }, { status: 401 })
    if (usuario.ACTIVO !== 'TRUE') return Response.json({ error: 'Usuario desactivado' }, { status: 403 })

    const rol = String(usuario.ROL || '').toUpperCase()
    // Un VENDEDOR solo ve lo suyo. `vendedor_id` guarda el NOMBRE en unos
    // pedidos y el uuid en otros, así que se pasan los dos.
    const result = await listPedidos({
      vendedor:   usuario.NOMBRE,
      vendedorId: usuario.USUARIO_ID,
      rol,
      scope: rol === 'VENDEDOR' ? 'mios' : null,
    })

    return Response.json({ pedidos: result })
  } catch (e) {
    console.error('GET pedidos error:', e)
    return Response.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req) {
  try {
    const body = await req.json()
    const {
      tiendaId,
      cliente, items, pagos: pagosInput,
      emitirFactura, fechaEntregaPrometida: fechaPedida,
      notasVendedor, instrucciones, direccionTexto, ciudadPedido, latitud, longitud,
      retenerTransferencia,
    } = body

    // 🔁 El mismo formulario enviado dos veces NO crea dos pedidos (4-dic-2026).
    // Pasó: el botón volvía a quedar activo mientras se abría la ficha y el
    // vendedor apretaba otra vez (MAN-JAC-6838…6841: 4 pedidos en 54 s, con 4
    // Purchase a Meta). Si la clave ya creó un pedido, se devuelve ESE, sin
    // volver a crear ítems, pagos, avisos ni Purchase.
    const claveEnvio = claveEnvioValida(body.claveEnvio)
    const yaCreado = (p) => Response.json({
      pedidoId: p.pedido_id,
      montoTotal: Number(p.monto_total),
      fechaEntregaPrometida: p.fecha_entrega_prometida,
      repetido: true,
    })

    // ☠️ QUIÉN VENDE Y EN QUÉ TIENDA NO LO DECIDE EL NAVEGADOR.
    //
    // Antes `vendedorId`, `vendedorNombre` y `vendedorCodigo` venían del cuerpo
    // y se guardaban tal cual. Con eso, cualquiera con una sesión podía crear un
    // pedido **a nombre de otro vendedor** — y eso decide comisiones, el ranking
    // del panel y a quién le reclaman si algo sale mal.
    //
    // La pantalla ya mandaba siempre el usuario logueado, así que tomarlo de la
    // cookie no cambia nada legítimo: solo cierra la puerta.
    const sesion = await sesionActual()
    if (!sesion?.id) return Response.json({ error: 'No autenticado' }, { status: 401 })
    const usuario = await getUsuarioById(sesion.id)
    if (!usuario) return Response.json({ error: 'Sesion invalida, vuelve a entrar' }, { status: 401 })
    if (usuario.ACTIVO !== 'TRUE') return Response.json({ error: 'Usuario desactivado' }, { status: 403 })

    if (claveEnvio) {
      const previo = await pedidoPorClaveEnvio(claveEnvio)
      if (previo) return yaCreado(previo)
    }

    const vendedorId     = usuario.USUARIO_ID
    const vendedorNombre = usuario.NOMBRE
    const vendedorCodigo = usuario.CODIGO

    // 🏦 Transferencia subida en la tienda web (12-nov-2026): el pedido nace
    // RETENIDO hasta que un ADMIN confirme la plata. SOLO la acepta del usuario
    // TIENDA WEB (el que usan el webhook y el recuadro de pago): nadie más puede
    // crear un pedido que se salte producción o el aviso a Meta.
    const idTiendaWeb = String(process.env.SHOPIFY_VENDEDOR_USUARIO_ID || '').replace(/[^!-~]/g, '')
    const retener = retenerTransferencia === true && !!idTiendaWeb && String(vendedorId) === idTiendaWeb

    // ☠️ Y la TIENDA se comprueba contra las que tiene asignadas.
    //
    // La pantalla de Nueva Venta ya solo ofrece las suyas, pero eso es esconder,
    // no restringir: un POST a mano podía crear un pedido de cualquier tienda.
    // Klever, por ejemplo, no debe registrar ventas de YAW (21-ago-2026).
    //
    // ⚠️ Solo se aplica a los roles de venta y solo si tienen tiendas asignadas
    // — mismo criterio que `lib/tiendasUsuario.js`: un dato faltante no puede
    // dejar a nadie sin poder vender.
    // Se pasan también los `accesos`: quien tiene el permiso VENTAS cuenta como
    // rol de venta a efectos de tienda, aunque sea de DISEÑO.
    if (!puedeVerTienda(
      {
        rol: String(usuario.ROL || '').toUpperCase(),
        tiendas: usuario.TIENDAS,
        accesos: usuario.ACCESOS,
      },
      tiendaId,
    )) {
      return Response.json(
        { error: `No tienes acceso a la tienda ${tiendaId}` },
        { status: 403 },
      )
    }

    // Cliente: upsert por cédula (dual-write). Si existe, actualiza conservando
    // lo previo cuando el nuevo venga vacío; si no, lo crea. Devuelve su CLIENTE_ID.
    const esTiendaWeb = !!idTiendaWeb && String(vendedorId) === idTiendaWeb
    // Solo desde el CRM: en la tienda web el texto lo escribe cualquiera, y con esto
    // se saltaría el aviso de datos que no coinciden (decidirClienteWeb).
    const retiro = !esTiendaWeb && esRetiroEnTienda(direccionTexto)
    const datosCliente = {
      nombre:    cliente.nombre,
      celular:   cliente.celular,
      email:     cliente.email,
      // Retiro en tienda: la dirección del local es del PEDIDO, no del cliente.
      // Vacías, el upsert conserva la de su casa.
      ciudad:    retiro ? '' : cliente.ciudad,
      direccion: retiro ? '' : (direccionTexto || cliente.direccion),
    }
    // ☠️ 12-nov: la TIENDA WEB es pública y cualquiera puede escribir la cédula de
    // otro. Desde ahí una ficha existente solo se LLENA (nunca se pisa ni se
    // escribe el celular); si algo no coincide, el pedido avisa (lib/clienteTiendaWeb.js).
    let notaCliente = ''
    let clienteId
    if (esTiendaWeb) {
      const existente = await findClienteByCedula(String(cliente.cedula))
      const decision = decidirClienteWeb(existente, datosCliente)
      if (decision.accion === 'conservar' || decision.accion === 'completar') {
        clienteId = existente.CLIENTE_ID
        notaCliente = decision.nota
        // completar: solo lo que en la ficha estaba VACÍO (updateCliente es parcial)
        if (decision.accion === 'completar' && Object.keys(decision.campos).length) {
          await updateCliente(clienteId, decision.campos)
        }
      } else {
        clienteId = await upsertClienteByCedula(String(cliente.cedula), datosCliente)
      }
    } else {
      clienteId = await upsertClienteByCedula(String(cliente.cedula), datosCliente)
    }

    const montoTotal    = items.reduce((sum, i) => sum + (parseFloat(i.precioUnit || 0) * parseInt(i.cantidad || 1)), 0)
    const pagosArray    = Array.isArray(pagosInput) ? pagosInput : []
    // Retenido: la transferencia sin confirmar NO es plata recibida.
    const montoAbonado  = retener ? 0 : pagosArray.reduce((sum, p) => sum + parseFloat(p.monto || 0), 0)
    // Clamp a 0: si el abono inicial incluye envío/flete puede superar el total
    // del producto; el excedente NO es saldo negativo, es dinero extra ya cobrado.
    const montoPendiente = Math.max(0, montoTotal - montoAbonado)

    // La entrega sale de la única regla (lib/plazoEntrega.js): sin tocar, 3 días
    // laborables desde hoy; si el vendedor la cambió, mínimo 4. Se valida aquí y
    // no solo en la pantalla: el navegador no decide.
    const entrega = resolverFechaEntrega(fechaPedida)
    if (entrega.error) return Response.json({ error: entrega.error }, { status: 400 })
    const fechaEntregaPrometida = entrega.fecha
    const diasPrometido = entrega.dias

    const now = fechaAhora()

    // El ID se genera en el ÚLTIMO momento, justo antes de guardar la fila, y no
    // al empezar: antes se calculaba al inicio y, mientras se guardaba el cliente
    // y se subían las fotos (1-2 s), un segundo pedido leía el mismo "máximo" y
    // se llevaba el MISMO número.
    //
    // El número se pide ACÁ, al grabar, y NUNCA antes: nada queda reservado, así
    // que una venta que no se completa no deja hueco en la numeración.
    //
    // Se fue la red anti-colisión que leía los 676 IDs y subía el número a mano.
    // La garantía ahora la da la base: `crm.pedidos.unique_id` tiene índice
    // único. Si dos vendedores coinciden en el mismo instante, la segunda
    // inserción es rechazada y se reintenta con el número siguiente — y como esa
    // fila no llegó a escribirse, tampoco deja hueco.
    let { pedidoId, uniqueId } = await generatePedidoId(tiendaId, vendedorCodigo)

    const estadoPago = montoAbonado >= montoTotal ? 'PAGADO' : montoAbonado > 0 ? 'ABONO' : 'PENDIENTE'

    // Venta de mostrador (todo ENTREGA EN TIENDA) nace COMPLETADO: no hay nada
    // que imprimir ni fabricar. Ver lib/estadoInicialPedido.js.
    const estadoPedido = retener ? 'PENDIENTE_FABRICA' : estadoInicialPedido(items)

    // La ATRIBUCIÓN no se resuelve acá.
    //
    // Antes esto llamaba a resolverOrigen() con `await` justo antes de grabar:
    // un viaje de red a Supabase en el camino crítico de la venta. Grabar un
    // pedido no puede hacerse ni un poco más lento por un dato de reporte.
    //
    // Ahora lo hace un trigger de Postgres (crm.pedidos_set_origen) DENTRO del
    // insert: una consulta local con índice, en la misma transacción. No agrega
    // latencia, la quita — y de paso cubre los pedidos que crean los agentes de
    // WhatsApp, que insertan por otro camino.
    //
    // Ver la migración crm_2026_08_02_origen_trigger.

    // Fila del pedido (dual-write). Mismo orden de columnas que el append previo.
    let creado
    try {
    creado = await crearPedidoConReintento(pedidoId, uniqueId, (pid, uid) => createPedido({
      pedidoId: pid,
      uniqueId: uid,
      tiendaId,
      vendedorId: vendedorNombre || vendedorId,   // se guarda en VENDEDOR_ID tal cual
      clienteId,
      fechaPedido: now,
      fechaActualizacion: now,
      fechaEntregaPrometida,
      diasCalculado: DIAS_ENTREGA,
      diasPrometido,
      alertaEntrega: false,
      estadoPedido,
      estadoPago,
      montoTotal: montoTotal.toFixed(2),
      montoAbonado: montoAbonado.toFixed(2),
      montoPendiente: montoPendiente.toFixed(2),
      facturaSolicitada: !!emitirFactura,
      facturaDatilId: '',
      notasVendedor: [notasVendedor, notaCliente].filter(Boolean).join('\n'),
      instrucciones: limpiarInstrucciones(instrucciones),
      direccionPedido: direccionTexto || cliente.direccion || '',
      ciudadPedido: String(ciudadPedido || cliente.ciudad || '').trim(),
      latitud: latitud || null,
      longitud: longitud || null,
      claveEnvio,
    }), siguienteNumeroPedido)
    } catch (e) {
      // Dos envíos en el mismo instante: el otro ganó. Se responde el suyo.
      if (claveEnvio && esClaveRepetida(e)) {
        const previo = await pedidoPorClaveEnvio(claveEnvio)
        if (previo) return yaCreado(previo)
      }
      throw e
    }
    // Si hubo choque, el pedido quedó con OTRO número: todo lo que viene después
    // (items, pagos, bitácora, factura, CAPI) tiene que usar el bueno.
    pedidoId = creado.pedidoId
    uniqueId = creado.uniqueId

    await logCambio(pedidoId, 'CREACION', '', estadoPedido, vendedorId)

    // Items (dual-write). Las fotos/archivo se suben aquí; createItem recibe URLs.
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const itemId = await generateItemId(pedidoId, i + 1)
      const cloudFolder = `mandarina-pro/pedidos/${pedidoId}`

      let fotoPecho = '', fotoEspalda = '', fotoMangaD = '', fotoMangaI = ''

      try {
        async function processPhoto(data, name) {
          if (!data) return ''
          if (data.startsWith('http')) return data
          if (data.startsWith('data:')) {
            const r = await uploadToCloudinary(data, name, cloudFolder)
            return r.url
          }
          return ''
        }
        fotoPecho   = await processPhoto(item.fotoPecho || item.imagenShopify || '', `${itemId}_pecho.jpg`)
        fotoEspalda = await processPhoto(item.fotoEspalda, `${itemId}_espalda.jpg`)
        fotoMangaD  = await processPhoto(item.fotoMangaD,  `${itemId}_manga_d.jpg`)
        fotoMangaI  = await processPhoto(item.fotoMangaI,  `${itemId}_manga_i.jpg`)
      } catch (uploadErr) {
        console.error('Photo upload error:', uploadErr.message)
        if (item.fotoPecho?.startsWith('http')) fotoPecho = item.fotoPecho
      }

      await createItem(pedidoId, {
        itemId,
        tiendaId,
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

      // 📎 Archivo del diseño que adjuntó el vendedor: ya está en la biblioteca
      // (R2) y llega solo como id. Se fija en cada área de diseño de la prenda.
      // ☠️ Antes se subía a Cloudinary pasando una URL donde se esperaba base64:
      // fallaba, el catch lo tragaba y el archivo se perdía (0 de 4.323 prendas
      // lo tenían). Un fallo AQUÍ nunca debe impedir que el pedido se cree.
      await fijarArchivoDelVendedor({
        pedidoId, itemId, area: item.area, archivoId: item.archivoDisenoId,
        usuarioId: vendedorId, ruta: 'POST /api/pedidos',
      })
    }

    // Pagos (dual-write). El comprobante se sube a Cloudinary (solo URL).
    for (const pago of pagosArray) {
      if (!pago || parseFloat(pago.monto || 0) <= 0) continue

      let comprobanteUrl = pago.fotoComprobante || ''
      if (comprobanteUrl.startsWith('data:')) {
        try {
          const r = await uploadToCloudinary(
            comprobanteUrl,
            `comprobante_${pedidoId}_${Date.now()}.jpg`,
            `mandarina-pro/comprobantes`
          )
          comprobanteUrl = r.url
        } catch (err) {
          console.error('Error subiendo comprobante:', err.message)
          comprobanteUrl = ''
        }
      }

      // estado por defecto de createPago: LINK_PAGO→PENDIENTE, resto→PAGADO (igual que antes).
      await createPago(pedidoId, {
        tipo: pago.tipo || 'EFECTIVO',
        monto: parseFloat(pago.monto || 0),
        comprobanteUrl,
        vendedorId,
        notas: pago.notas || '',
        // 💳 Tarjeta cobrada en la tienda web (30-nov-2026): LINK_PAGO nace
        // PENDIENTE por defecto, pero este ya lo confirmó Payphone. Solo la
        // TIENDA WEB puede pedirlo: un vendedor no puede dar un link por cobrado.
        ...(retener
          ? { estado: 'PENDIENTE' }
          : (esTiendaWeb && pago.estado === 'PAGADO' ? { estado: 'PAGADO' } : {})),
      })
    }

    // Retenido: ni Telegram de venta ni Purchase a Meta hasta que se confirme la
    // plata (lo manda lib/procesarTransferencia.js al confirmar).
    if (retener) {
      return Response.json({ pedidoId, montoTotal, diasCalculado: DIAS_ENTREGA, fechaEntregaPrometida, retenido: true })
    }

    // ── Aviso de venta por Telegram ── fire & forget (lo que hacía Make).
    // Le avisa al chat de ventas que un vendedor cerró una venta.
    // ☠️ Suelto se perdía: Vercel congela la función al responder y el aviso a Mandi
    // venció por tiempo en 4 ventas del 15-dic-2026. waitUntil la mantiene viva
    // hasta que salga, SIN demorar la respuesta (por eso no es un await).
    waitUntil(notificarVenta({
      pedidoId,
      tiendaId,
      vendedor: vendedorNombre || vendedorId,
      cliente: cliente?.nombre,
      monto: montoTotal,
      prendas: items.reduce((s, i) => s + parseInt(i.cantidad || 1), 0),
    }).catch(() => {}))

    // ── META CAPI ── fire & forget, no bloquea la respuesta.
    // Con META_CAPI_TOKEN configurado se envía DIRECTO a Meta (lib/metaCapi.js);
    // si no, se mantiene el webhook de Make como antes. Así la migración se
    // activa poniendo las variables en Vercel, sin desplegar de nuevo, y se
    // revierte quitándolas.
    try {
      // YAW no pauta en Meta: sus ventas no se envían por ninguno de los dos
      // caminos. Antes sí se enviaban, rotuladas como MANDARINA.
      if (!esCompraParaMeta(tiendaId, montoTotal)) {
        // nada que hacer: YAW no pauta, y un pedido de $0 (canje del club de
        // premios) no es una compra — reportarlo ensuciaría la pauta.
      } else if (capiConfigurado()) {
        // vendedorId decide el action_source cuando el cliente NO vino de un
        // anuncio: si vende en el mostrador va como physical_store para que Meta
        // cruce al cliente de paso. Ver lib/canalVenta.js.
        // Se manda EXACTAMENTE lo mismo que se guardó en VENDEDOR_ID unas líneas
        // arriba (`vendedorNombre || vendedorId`). Si acá fuera el id crudo y en
        // la base el nombre, el reenvío desde /dashboard/errores —que lee la
        // columna— clasificaría el origen distinto que el envío original.
        enviarPurchase({
          pedidoId, tiendaId, cliente, montoTotal,
          vendedorId: vendedorNombre || vendedorId,
        }).catch(err => console.error('META CAPI error:', err.message))
      } else {
        // Acá vivía el respaldo a Make: si el CAPI directo no estaba configurado,
        // el Purchase se mandaba a un webhook de Make. **Se eliminó el 11-ago-2026.**
        //
        // Make está apagado por completo desde el 28-jul (los 33 escenarios en
        // `isActive: false`), así que ese respaldo ya no llevaba a ningún lado.
        // Y era una mina armada del mismo tipo que la que dejó 13 días sin
        // facturar: iba suelto, sin mirar la respuesta, así que el día que
        // `capiConfigurado()` cayera —un token que se vence, una variable que se
        // borra— las ventas dejarían de llegar a Meta EN SILENCIO, y con ellas la
        // optimización de la pauta.
        //
        // Ahora no hay respaldo: hay aviso. Si falta configuración, se grita.
        await registrarEvento({
          fuente: 'meta', nivel: 'error', pedidoId,
          mensaje: 'La venta NO se envió a Meta: falta META_CAPI_TOKEN o los pixel id en el servidor',
        })
      }
    } catch (capiErr) {
      console.error('META CAPI build error:', capiErr.message)
    }

    return Response.json({ pedidoId, montoTotal, diasCalculado: DIAS_ENTREGA, fechaEntregaPrometida })
  } catch (e) {
    console.error('POST pedido error:', e)
    // Un fallo al crear el pedido casi siempre es de la escritura a Supabase/Sheets.
    await registrarEvento({ fuente: 'supabase', nivel: 'error', mensaje: `Crear pedido: ${e.message}` })
    return Response.json({ error: 'Error al crear pedido: ' + e.message }, { status: 500 })
  }
}
