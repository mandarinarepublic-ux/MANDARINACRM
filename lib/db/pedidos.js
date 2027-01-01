// lib/db/pedidos.js
// Repositorio de PEDIDOS. Expone las operaciones que hoy hacen las rutas
// (app/api/pedidos/*) detrás del switch DATA_BACKEND, con dual-write.
//
// LECTURAS  → read({ sheets, supabase })   (fuente de verdad segun BACKEND)
// ESCRITURAS→ write({ sheets, supabase })  (primaria await + espejo best-effort)
//
// El GET original hace joins EN MEMORIA sobre PEDIDOS + DETALLE_PEDIDO + PAGOS +
// CLIENTES + GUIAS_DESPACHO y devuelve filas con claves MAYÚSCULAS (shape Sheets).
// Para paridad, el camino Supabase mapea sus filas (snake_case) al MISMO shape.

import { readSheet, appendRow, updateRow, getSheets, fechaAhora } from '../sheets';
import { generateItemId } from '../pedidos';
import { getSupabase } from '../supabase';
import { read, write, toBool, boolStr, toNum, toTimestamp, BACKEND } from './_backend';
import { todosListos } from '../todosListos.js'

const SHEET_ID = process.env.SHEET_ID;

// generateItemId se re-exporta tal cual (fórmula `${parts[1]}-${pedidoId}-${NN}`).
export { generateItemId };

// ─── Mapeo de campos editables (updatePedido): camel ↔ Sheets ↔ Postgres ─────
// [ claveCamel, [headersSheet...], columnaSupabase, tipo ]
const CAMPOS = [
  ['estadoPedido',             ['ESTADO_PEDIDO'],                        'estado_pedido',              'text'],
  ['estadoPago',               ['ESTADO_PAGO'],                          'estado_pago',                'text'],
  // Sheets mantiene DOS columnas históricas; se escriben ambas para no dejar
  // DIRECCION_TEXTO obsoleta (Postgres unifica en una sola: direccion_pedido).
  ['direccionPedido',          ['DIRECCION_PEDIDO', 'DIRECCION_TEXTO'],  'direccion_pedido',           'text'],
  // La hoja PEDIDOS no tiene columna de ciudad: writePedidoSheets arma la fila con
  // los headers reales, así que este header se ignora sin romper (vive en Supabase).
  ['ciudadPedido',             ['CIUDAD_PEDIDO'],                        'ciudad_pedido',              'text'],
  ['latitud',                  ['LATITUD'],                              'latitud',                    'num'],
  ['longitud',                 ['LONGITUD'],                             'longitud',                   'num'],
  ['fechaEntregaPrometida',    ['FECHA_ENTREGA_PROMETIDA'],              'fecha_entrega_prometida',    'ts'],
  ['notasVendedor',            ['NOTAS_VENDEDOR'],                       'notas_vendedor',             'text'],
  // Se IMPRIME (despacho y confección). La hoja de Sheets no tiene esta columna.
  ['instrucciones',            ['INSTRUCCIONES'],                        'instrucciones',              'text'],
  ['montoTotal',               ['MONTO_TOTAL'],                          'monto_total',                'num'],
  ['montoAbonado',             ['MONTO_ABONADO'],                        'monto_abonado',              'num'],
  ['montoPendiente',           ['MONTO_PENDIENTE'],                      'monto_pendiente',            'num'],
  ['diasCalculado',            ['DIAS_ENTREGA_CALCULADO'],               'dias_calculado',             'num'],
  ['diasPrometido',            ['DIAS_ENTREGA_PROMETIDO'],               'dias_prometido',             'num'],
  ['alertaEntrega',            ['ALERTA_ENTREGA'],                       'alerta_entrega',             'bool'],
  ['facturaSolicitada',        ['FACTURA_SOLICITADA'],                   'factura_solicitada',         'bool'],
  ['facturaDescartada',        ['FACTURA_DESCARTADA'],                   'factura_descartada',         'bool'],
  ['facturaDatilId',           ['FACTURA_DATIL_ID'],                     'factura_datil_id',           'text'],
  ['facturaId',                ['FACTURA_ID'],                           'factura_id',                 'text'],
  ['facturaPdfUrl',            ['FACTURA_PDF_URL'],                      'factura_pdf_url',            'text'],
  ['guiaNumero',               ['GUIA_NUMERO'],                          'guia_numero',                'text'],
  ['guiaTransportista',        ['GUIA_TRANSPORTISTA'],                   'guia_transportista',         'text'],
  ['fechaImpresionProduccion', ['FECHA_IMPRESION_PRODUCCION'],           'fecha_impresion_produccion', 'text'],
  ['impresoPor',               ['IMPRESO_POR'],                          'impreso_por',                'text'],
];

// ─── Mappers Supabase(snake) → shape Sheets(MAYÚSCULAS) para el join ──────────

function pedidoSupToSheet(p) {
  return {
    PEDIDO_ID: p.pedido_id,
    TIENDA_ID: p.tienda_id ?? '',
    VENDEDOR_ID: p.vendedor_id ?? '',
    CLIENTE_ID: p.cliente_id ?? '',
    FECHA_PEDIDO: p.fecha_pedido ?? '',
    FECHA_MODIFICACION: p.fecha_actualizacion ?? '',           // header real de la hoja
    FECHA_ENTREGA_PROMETIDA: p.fecha_entrega_prometida ?? '',
    DIAS_ENTREGA_CALCULADO: p.dias_calculado != null ? String(p.dias_calculado) : '',
    DIAS_ENTREGA_PROMETIDO: p.dias_prometido != null ? String(p.dias_prometido) : '',
    ALERTA_ENTREGA: boolStr(p.alerta_entrega),
    ESTADO_PEDIDO: p.estado_pedido ?? '',
    ESTADO_PAGO: p.estado_pago ?? '',
    MONTO_TOTAL: p.monto_total != null ? String(p.monto_total) : '',
    VALOR_ENVIO: p.valor_envio != null ? String(p.valor_envio) : '0',
    TIENDA_SIN_PAGAR: boolStr(p.tienda_sin_pagar),
    MONTO_ABONADO: p.monto_abonado != null ? String(p.monto_abonado) : '',
    MONTO_PENDIENTE: p.monto_pendiente != null ? String(p.monto_pendiente) : '',
    FACTURA_SOLICITADA: boolStr(p.factura_solicitada),
    FACTURA_DESCARTADA: boolStr(p.factura_descartada),
    FACTURA_DESCARTADA_MOTIVO: p.factura_descartada_motivo ?? '',
    FACTURA_DESCARTADA_NOTA: p.factura_descartada_nota ?? '',
    FACTURA_DESCARTADA_POR: p.factura_descartada_por ?? '',
    FACTURA_DATIL_ID: p.factura_datil_id ?? '',
    FACTURA_ID: p.factura_id ?? '',
    FACTURA_PDF_URL: p.factura_pdf_url ?? '',
    FECHA_IMPRESION_PRODUCCION: p.fecha_impresion_produccion ?? '',
    IMPRESO_POR: p.impreso_por ?? '',
    NOTAS_VENDEDOR: p.notas_vendedor ?? '',
    INSTRUCCIONES: p.instrucciones ?? '',
    GUIA_NUMERO: p.guia_numero ?? '',
    GUIA_TRANSPORTISTA: p.guia_transportista ?? '',
    // Ambas claves apuntan al único campo real (para consumidores que usen cualquiera).
    DIRECCION_TEXTO: p.direccion_pedido ?? '',
    DIRECCION_PEDIDO: p.direccion_pedido ?? '',
    CIUDAD_PEDIDO: p.ciudad_pedido ?? '',
    LATITUD: p.latitud != null ? String(p.latitud) : '',
    LONGITUD: p.longitud != null ? String(p.longitud) : '',
  };
}

function detalleSupToSheet(d) {
  return {
    ITEM_ID: d.item_id,
    PEDIDO_ID: d.pedido_id,
    TIENDA_ID: d.tienda_id ?? '',
    PRODUCTO_NOMBRE: d.producto_nombre ?? '',
    DETALLE_PERSONALIZADO: d.detalle_personalizado ?? '',
    ES_PERSONALIZADO: boolStr(d.es_personalizado),
    COLOR: d.color ?? '',
    TALLA: d.talla ?? '',
    CANTIDAD: d.cantidad != null ? String(d.cantidad) : '',
    PRECIO_UNIT: d.precio_unit != null ? String(d.precio_unit) : '',
    SUBTOTAL: d.subtotal != null ? String(d.subtotal) : '',
    AREA: d.area ?? '',
    SUBESTADO: d.subestado ?? '',
    SUBESTADO_CORTE: d.subestado_corte ?? '',
    FOTO_PECHO_URL: d.foto_pecho_url ?? '',
    FOTO_ESPALDA_URL: d.foto_espalda_url ?? '',
    FOTO_MANGA_D_URL: d.foto_manga_d_url ?? '',
    FOTO_MANGA_I_URL: d.foto_manga_i_url ?? '',
    ARCHIVO_DISENO: d.archivo_diseno ?? '',
    'ARCHIVO_DISEÑO_URL': d.archivo_diseno ?? '',   // clave real de la hoja (paridad)
    SHOPIFY_VARIANT_ID: d.shopify_variant_id ?? '',
    FECHA_MODIFICACION: d.fecha_modificacion ?? '',
    NOTAS_AREA: d.notas_area ?? '',
    'NOTAS_AREA ': d.notas_area ?? '',              // clave real (con espacio, paridad)
  };
}

function pagoSupToSheet(pg) {
  // Claves = headers REALES de la hoja PAGOS (la UI lee p.TIPO_PAGO / p.FECHA_PAGO
  // en editar-pedido). Debe coincidir con toPagoPublico de lib/db/pagos.js.
  return {
    PAGO_ID: pg.pago_id,
    PEDIDO_ID: pg.pedido_id,
    TIPO_PAGO: pg.tipo ?? '',
    MONTO: pg.monto != null ? String(pg.monto) : '',
    FECHA_PAGO: pg.fecha ?? '',
    ESTADO_PAGO: pg.estado ?? '',
    FOTO_COMPROBANTE_URL: pg.foto_comprobante_url ?? '',
    VENDEDOR_ID: pg.vendedor_id ?? '',
    NOTAS: pg.notas ?? '',
  };
}

function clienteSupToSheet(c) {
  return {
    CLIENTE_ID: c.cliente_id,
    NOMBRE: c.nombre ?? '',
    CEDULA: c.cedula ?? '',
    CELULAR: c.celular ?? '',
    EMAIL: c.email ?? '',
    CIUDAD: c.ciudad ?? '',
    DIRECCION: c.direccion ?? '',
  };
}

function guiaSupToSheet(g) {
  return {
    GUIA_ID: g.guia_id,
    PEDIDO_ID: g.pedido_id,
    NUMERO_GUIA: g.numero_guia ?? '',
    TRANSPORTISTA: g.transportista ?? '',
    FOTO_GUIA_URL: g.foto_guia_url ?? '',
    FECHA_DESPACHO: g.fecha_despacho ?? '',
    REGISTRADO_POR: g.registrado_por ?? '',
    NOTAS: g.notas ?? '',
  };
}

// ─── Join en memoria (mismo shape que el GET actual) ─────────────────────────

/** Arma un pedido con items/pagos/cliente/guía a partir de arreglos shape-Sheets. */
function armarPedido(p, { detalles, pagos, clientes, guias }) {
  const guiasPedido = guias
    .filter(g => g.PEDIDO_ID === p.PEDIDO_ID)
    .sort((a, b) => (b.FECHA_DESPACHO || '').localeCompare(a.FECHA_DESPACHO || ''));
  const guia = guiasPedido[0] || null; // la más reciente por fecha_despacho
  const clienteInfo = clientes.find(c => c.CLIENTE_ID === p.CLIENTE_ID) || null;

  return {
    ...p,
    items: detalles.filter(d => d.PEDIDO_ID === p.PEDIDO_ID && d.SUBESTADO !== 'ELIMINADO'),
    pagos: pagos.filter(pg => pg.PEDIDO_ID === p.PEDIDO_ID),
    CLIENTE_NOMBRE: clienteInfo?.NOMBRE || '',
    CLIENTE_CEDULA: clienteInfo?.CEDULA || '',
    CLIENTE_CELULAR: clienteInfo?.CELULAR || '',
    GUIA_NUMERO: guia?.NUMERO_GUIA || p.GUIA_NUMERO || '',
    GUIA_TRANSPORTISTA: guia?.TRANSPORTISTA || p.GUIA_TRANSPORTISTA || '',
    GUIA_FOTO_URL: guia?.FOTO_GUIA_URL || '',
    GUIA_FECHA: guia?.FECHA_DESPACHO || '',
    GUIA_ID: guia?.GUIA_ID || '',
  };
}

/** Aplica el filtro scope='mios' para rol VENDEDOR (por nombre o por uuid). */
function filtrarScope(pedidos, { vendedor, vendedorId, rol, scope }) {
  if (rol === 'VENDEDOR' && scope === 'mios') {
    const nombreP = vendedor || '';
    const idP = vendedorId || vendedor || '';
    return pedidos.filter(p => p.VENDEDOR_ID === nombreP || p.VENDEDOR_ID === idP);
  }
  return pedidos;
}

/** Join desde Sheets (lee las 5 hojas). soloId opcional para acotar. */
async function joinSheets(opts = {}, soloId = null) {
  let pedidos = await readSheet('PEDIDOS');
  if (soloId) pedidos = pedidos.filter(p => p.PEDIDO_ID === soloId);
  pedidos = filtrarScope(pedidos, opts);
  if (pedidos.length === 0) return [];

  const [detalles, pagos, clientes, guias] = await Promise.all([
    readSheet('DETALLE_PEDIDO'),
    readSheet('PAGOS'),
    readSheet('CLIENTES'),
    readSheet('GUIAS_DESPACHO'),
  ]);
  return pedidos.map(p => armarPedido(p, { detalles, pagos, clientes, guias }));
}

/**
 * Tope de la lista sin filtrar.
 *
 * ☠️ Existe para que esta consulta deje de MENTIR. Sin él, PostgREST devolvía
 * 1000 filas y `error: null` — nadie se enteraba de que faltaban pedidos. Con un
 * `.limit()` explícito la lista sigue estando recortada, pero por una decisión
 * escrita y no por un límite invisible.
 *
 * Está por debajo de 1000 a propósito: así el recorte es SIEMPRE el nuestro.
 */
const LIMITE_LISTA = 500;

/**
 * Cuántos pedidos se preguntan de una vez al traer sus tablas hijas.
 *
 * ☠️ POR QUÉ EXISTE: este lector pedía las prendas de los 500 pedidos en UNA
 * sola consulta. Medido el 21-ago-2026: 969 prendas. A 31 filas del corte de
 * 1000 de PostgREST — unos 16 pedidos, o sea día y medio al ritmo actual.
 *
 * Al cruzarlo, PostgREST habría devuelto 1000 filas con `error: null` y los
 * pedidos del final habrían salido SIN PRENDAS. Es exactamente lo que le pasó al
 * IND-XAV-5641 el 17-ago: se fabricó de menos y nadie se enteró.
 *
 * 120 pedidos por tanda ≈ 230 prendas: aunque el promedio se duplique, no se
 * acerca a 1000. Y si mañana un pedido trae 50 prendas, sigue sobrando espacio.
 */
const PEDIDOS_POR_TANDA = 120;

/**
 * Trae las filas hijas de una lista de pedidos SIN poder truncarse.
 *
 * ⚠️ El `.in()` viaja dentro de la URL, así que las tandas también la mantienen
 * corta. Nunca cambies esto por una sola consulta con todos los ids.
 */
async function porTandas(sb, tabla, ids, columna, ajustar) {
  const limpios = [...new Set((ids || []).filter(Boolean))];
  if (limpios.length === 0) return [];

  const filas = [];
  for (let i = 0; i < limpios.length; i += PEDIDOS_POR_TANDA) {
    const tanda = limpios.slice(i, i + PEDIDOS_POR_TANDA);
    let q = sb.from(tabla).select('*').in(columna, tanda);
    if (ajustar) q = ajustar(q);
    const { data, error } = await q;
    if (error) throw error;
    filas.push(...(data || []));
  }
  return filas;
}

/** Join desde Supabase (mapea al shape Sheets). soloId opcional para acotar. */
async function joinSupabase(opts = {}, soloId = null) {
  const sb = getSupabase();

  // El `.limit()` va desde el principio, en la MISMA sentencia: si se aplicara
  // después, bastaría con olvidarlo en una rama para volver a traerlo todo.
  // Con `soloId` es una fila igual, así que no estorba.
  let pq = sb.from('pedidos').select('*').limit(LIMITE_LISTA);
  if (soloId) pq = pq.eq('pedido_id', soloId);
  // Sin id concreto, los más recientes. Ninguna pantalla usa esta lista: todas
  // tienen su cola propia. Si necesitas una lista nueva, haz otra cola — no
  // subas este número.
  else pq = pq.order('unique_id', { ascending: false });
  const { data: pedRows, error: e1 } = await pq;
  if (e1) throw e1;

  let pedidos = (pedRows || []).map(pedidoSupToSheet);
  pedidos = filtrarScope(pedidos, opts);
  if (pedidos.length === 0) return [];

  const pedidoIds = pedidos.map(p => p.PEDIDO_ID);
  const clienteIds = [...new Set(pedidos.map(p => p.CLIENTE_ID).filter(Boolean))];

  const [det, pag, cli, gui] = await Promise.all([
    porTandas(sb, 'detalle_pedido', pedidoIds, 'pedido_id', (q) => q.eq('eliminado', false)),
    porTandas(sb, 'pagos', pedidoIds, 'pedido_id'),
    porTandas(sb, 'clientes', clienteIds, 'cliente_id'),
    porTandas(sb, 'guias_despacho', pedidoIds, 'pedido_id'),
  ]);

  const detalles = det.map(detalleSupToSheet);
  const pagos = pag.map(pagoSupToSheet);
  const clientes = cli.map(clienteSupToSheet);
  const guias = gui.map(guiaSupToSheet);

  return pedidos.map(p => armarPedido(p, { detalles, pagos, clientes, guias }));
}

// ─── LECTURAS ────────────────────────────────────────────────────────────────

/** Lista de pedidos con join. Filtro scope='mios' para rol VENDEDOR. */
export async function listPedidos({ vendedor, vendedorId, rol, scope } = {}) {
  const opts = { vendedor, vendedorId, rol, scope };
  return read({
    sheets: () => joinSheets(opts),
    supabase: () => joinSupabase(opts),
  });
}

// Acá vivía `listPedidoIds()`: "TODOS los PEDIDO_ID existentes", que alimentaba
// la red anti-colisión del POST. Traía la tabla entera para calcular un número,
// y a partir de 1000 filas PostgREST habría devuelto un máximo falso.
//
// Se fue con la red: ahora el número sale de `siguienteNumeroPedido()`, que lee
// UNA fila (`order(unique_id desc).limit(1)`), y la garantía contra duplicados la
// da el índice único `pedidos_unique_id_key`.
//
// Se borra en vez de dejarla: una función que trae la tabla entera es una trampa
// esperando a que alguien la llame.

/**
 * Versión LIVIANA para el hook de notificación de pedidos nuevos
 * (useNuevosPedidos): devuelve SOLO los pedidos EN_FABRICA con su PEDIDO_ID,
 * ESTADO_PEDIDO y las AREAS de sus items — sin el join pesado de pagos/cliente/
 * guía ni el resto de campos. Mismo shape que el hook ya consume, así la lógica
 * de detección no cambia; solo baja el peso por llamada (2 lecturas en vez de 5
 * y payload mínimo).
 */
export async function listPedidosRecientes() {
  return read({
    sheets: async () => {
      const pedidos = (await readSheet('PEDIDOS')).filter((p) => p.ESTADO_PEDIDO === 'EN_FABRICA');
      if (pedidos.length === 0) return [];
      const ids = new Set(pedidos.map((p) => p.PEDIDO_ID));
      const detalles = (await readSheet('DETALLE_PEDIDO')).filter(
        (d) => ids.has(d.PEDIDO_ID) && d.SUBESTADO !== 'ELIMINADO'
      );
      return pedidos.map((p) => ({
        PEDIDO_ID: p.PEDIDO_ID,
        ESTADO_PEDIDO: p.ESTADO_PEDIDO,
        items: detalles.filter((d) => d.PEDIDO_ID === p.PEDIDO_ID).map((d) => ({ AREA: d.AREA ?? '' })),
      }));
    },
    supabase: async () => {
      const sb = getSupabase();
      const { data: pedRows, error: e1 } = await sb
        .from('pedidos')
        .select('pedido_id, unique_id, estado_pedido')
        .eq('estado_pedido', 'EN_FABRICA');
      if (e1) throw e1;
      const pedidos = pedRows || [];
      if (pedidos.length === 0) return [];
      const ids = pedidos.map((p) => p.pedido_id);
      const { data: detRows, error: e2 } = await sb
        .from('detalle_pedido')
        .select('pedido_id, area')
        .eq('eliminado', false)
        .in('pedido_id', ids);
      if (e2) throw e2;
      const det = detRows || [];
      return pedidos.map((p) => ({
        PEDIDO_ID: p.pedido_id,
        // El NUMERO. Sin el, el hook ordenaba `MAN-AND-5677` como texto: primero
        // por tienda y vendedor, y solo al final por numero.
        UNIQUE_ID: p.unique_id,
        ESTADO_PEDIDO: p.estado_pedido,
        items: det.filter((d) => d.pedido_id === p.pedido_id).map((d) => ({ AREA: d.area ?? '' })),
      }));
    },
  });
}

/** Lectura SOLO desde Supabase (para lecturas-sombra en las rutas; no respeta DATA_BACKEND). */
export async function listPedidosSupabase(opts = {}) {
  return joinSupabase({
    vendedor: opts.vendedor,
    vendedorId: opts.vendedorId,
    rol: opts.rol,
    scope: opts.scope,
  });
}

/** Un pedido por ID (con join) o null. */
export async function getPedidoById(id) {
  return read({
    sheets: async () => {
      const arr = await joinSheets({}, id);
      return arr.find(p => p.PEDIDO_ID === id) || null;
    },
    supabase: async () => {
      const arr = await joinSupabase({}, id);
      return arr.find(p => p.PEDIDO_ID === id) || null;
    },
  });
}

/**
 * El pedido que ya creó esta clave de envío, o null. Solo Supabase: la hoja no
 * guarda la clave. Sirve para responder lo mismo cuando el formulario llega dos veces.
 */
export async function pedidoPorClaveEnvio(clave) {
  if (!clave) return null;
  const { data, error } = await getSupabase()
    .from('pedidos')
    .select('pedido_id, monto_total, fecha_entrega_prometida, estado_pedido')
    .eq('clave_envio', clave)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

// ─── ESCRITURAS (dual-write) ─────────────────────────────────────────────────

/**
 * Crea la fila del PEDIDO (una sola inserción). Recibe pedido_id ya generado y
 * todos los campos ya calculados. NO sube fotos, ni crea cliente/ítems/pagos.
 */
export async function createPedido(data) {
  const {
    pedidoId, uniqueId, tiendaId, vendedorId, clienteId,
    fechaPedido, fechaActualizacion,
    fechaEntregaPrometida = '',
    diasCalculado, diasPrometido,
    alertaEntrega = false,
    estadoPedido = 'EN_FABRICA',
    estadoPago,
    montoTotal = 0, montoAbonado = 0, montoPendiente = 0,
    facturaSolicitada = false,
    facturaDatilId = '',
    notasVendedor = '',
    instrucciones = '',
    guiaNumero = '', guiaTransportista = '',
    direccionPedido = '',
    ciudadPedido = '',
    latitud = null, longitud = null,
    // Atribución, congelada al grabar. Ver lib/origenPedido.js.
    origen = null, origenAdId = null, origenCtwaClid = null,
    origenTelefono = null, origenAt = null,
    // Idempotencia del formulario (4-dic-2026). Índice único: repetida = rechazo.
    claveEnvio = null,
    // Compras de la tablet de la tienda (ene-2027). Solo Supabase.
    valorEnvio = 0, tiendaSinPagar = false,
  } = data;

  const nowSheet = fechaAhora();               // formato hoja "12Jul2026 20:53:00"
  const nowIso = new Date().toISOString();     // timestamptz Postgres

  await write({
    // Mismo ORDEN de columnas que el appendRow actual de POST /pedidos.
    sheets: async () => {
      await appendRow('PEDIDOS', [
        pedidoId, tiendaId, vendedorId, clienteId,
        fechaPedido || nowSheet, fechaActualizacion || nowSheet,
        fechaEntregaPrometida || '',
        diasCalculado != null ? String(diasCalculado) : '',
        diasPrometido != null ? String(diasPrometido) : '',
        boolStr(alertaEntrega),
        estadoPedido,
        estadoPago || '',
        String(montoTotal), String(montoAbonado), String(montoPendiente),
        boolStr(facturaSolicitada), facturaDatilId || '',
        notasVendedor || '',
        '', '',                 // PDF_URL, CARPETA_DRIVE_URL (la app no las maneja)
        direccionPedido || '',
        latitud != null && latitud !== '' ? String(latitud) : '',   // col 22 LATITUD
        longitud != null && longitud !== '' ? String(longitud) : '', // col 23 LONGITUD
      ]);
      // NOTA: guiaNumero/guiaTransportista NO tienen columna en la hoja PEDIDOS —
      // viven solo en Supabase (abajo) y en la hoja GUIAS_DESPACHO. FACTURA_ID y
      // FACTURA_PDF_URL se crean al vuelo (getOrCreateCol) al emitir factura.
    },
    supabase: async () => {
      const { error } = await getSupabase().from('pedidos').insert({
        pedido_id: pedidoId,
        // El número como NÚMERO. Tiene índice único: si dos ventas simultáneas
        // llegan con el mismo, la base rechaza la segunda y quien llama reintenta.
        // Esa es la garantía real de que no hay duplicados.
        unique_id: uniqueId,
        tienda_id: tiendaId,
        vendedor_id: vendedorId || null,   // nombre o uuid, tal cual venga (sin forzar FK)
        cliente_id: clienteId || null,
        // toTimestamp añade el offset -05:00 al string de Ecuador ("13Jul2026 18:23:10");
        // sin él Postgres (sesión UTC) lo marcaba como +00 y guardaba la hora 5h antes.
        fecha_pedido: toTimestamp(fechaPedido) || nowIso,
        fecha_actualizacion: toTimestamp(fechaActualizacion) || nowIso,
        fecha_entrega_prometida: toTimestamp(fechaEntregaPrometida),
        dias_calculado: toNum(diasCalculado),
        dias_prometido: toNum(diasPrometido),
        alerta_entrega: toBool(alertaEntrega),
        estado_pedido: estadoPedido,
        estado_pago: estadoPago || null,
        monto_total: toNum(montoTotal) ?? 0,
        monto_abonado: toNum(montoAbonado) ?? 0,
        monto_pendiente: toNum(montoPendiente) ?? 0,
        factura_solicitada: toBool(facturaSolicitada),
        factura_datil_id: facturaDatilId || null,
        notas_vendedor: notasVendedor || null,
        instrucciones: instrucciones || null,
        guia_numero: guiaNumero || null,
        guia_transportista: guiaTransportista || null,
        direccion_pedido: direccionPedido || null,
        ciudad_pedido: ciudadPedido || null,
        latitud: toNum(latitud),
        longitud: toNum(longitud),
        // De dónde vino la venta. Se escribe UNA vez: recalcularla después haría
        // que un reporte de julio cambiara solo en octubre.
        origen,
        origen_ad_id: origenAdId,
        origen_ctwa_clid: origenCtwaClid,
        origen_telefono: origenTelefono,
        origen_at: origenAt,
        clave_envio: claveEnvio || null,
        valor_envio: toNum(valorEnvio) ?? 0,
        tienda_sin_pagar: tiendaSinPagar === true,
      });
      if (error) throw error;
    },
  });

  return { pedidoId };
}

/** Update PARCIAL de la fila PEDIDOS en Sheets (replica el PATCH de pedidos/[id]). */
async function writePedidoSheets(id, sheetUpdates) {
  const pedidos = await readSheet('PEDIDOS');
  const idx = pedidos.findIndex(p => p.PEDIDO_ID === id);
  if (idx === -1) throw new Error('Pedido no encontrado');

  // Merge sobre la fila existente + siempre toca FECHA_MODIFICACION (header real).
  const updated = { ...pedidos[idx], ...sheetUpdates, FECHA_MODIFICACION: fechaAhora() };

  // Headers reales de PEDIDOS (fila 2) para respetar el orden actual de columnas.
  const sheets = await getSheets();
  const headerRes = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: 'PEDIDOS!A2:AZ2',
  });
  const headers = headerRes.data.values?.[0] || [];
  const row = headers.map(h => String(updated[h] ?? ''));
  await updateRow('PEDIDOS', idx, row);
}

/** Update PARCIAL en Supabase (siempre toca fecha_actualizacion). */
async function writePedidoSupabase(id, patch) {
  const { error } = await getSupabase()
    .from('pedidos')
    .update({ ...patch, fecha_actualizacion: new Date().toISOString() })
    .eq('pedido_id', id);
  if (error) throw error;
}

/**
 * Actualiza campos editables (parcial): estado, dirección, fechas, notas,
 * montos, impresión, guía_*, factura_*. Solo escribe lo que venga definido.
 */
export async function updatePedido(id, campos = {}) {
  const sheetUpdates = {};
  const patch = {};

  for (const [camel, headers, supaCol, tipo] of CAMPOS) {
    if (campos[camel] === undefined) continue;
    const v = campos[camel];

    // Valor para Sheets (string).
    const sheetVal = tipo === 'bool' ? boolStr(toBool(v)) : (v == null ? '' : String(v));
    for (const h of headers) sheetUpdates[h] = sheetVal;

    // Valor para Supabase (tipo real).
    patch[supaCol] =
      tipo === 'bool' ? toBool(v) :
      tipo === 'num' ? toNum(v) :
      tipo === 'ts' ? toTimestamp(v) :
      (v === '' ? null : v);
  }

  await write({
    sheets: () => writePedidoSheets(id, sheetUpdates),
    supabase: () => writePedidoSupabase(id, patch),
  });
}

/** Fija el estado del pedido (usado por el auto-avance a DESPACHO). */
export async function setEstado(id, estado) {
  await updatePedido(id, { estadoPedido: estado });
}

/**
 * Marca el pedido como impreso para producción (fecha=ahora, impreso_por=usuario).
 *
 * Cada backend guarda su propio formato (la hoja usa "21Jul2026 14:33:00" y
 * Postgres un timestamp ISO); ambos los entiende lib/parseFecha, así que la UI
 * los muestra igual. Devuelve el valor del backend PRIMARIO para que quien llame
 * registre y muestre exactamente lo que quedó guardado, en vez de inventarlo.
 */
export async function markImpreso(id, usuarioId) {
  const fechaSheets = fechaAhora();
  const fechaIso = new Date().toISOString();

  await write({
    sheets: () => writePedidoSheets(id, {
      FECHA_IMPRESION_PRODUCCION: fechaSheets,
      IMPRESO_POR: usuarioId || '',
    }),
    supabase: () => writePedidoSupabase(id, {
      fecha_impresion_produccion: fechaIso,
      impreso_por: usuarioId || null,
    }),
  });

  // BACKEND es la MISMA constante que decide de dónde se lee, así que la fecha
  // devuelta es siempre la que la UI volverá a leer.
  return { fecha: BACKEND === 'supabase' ? fechaIso : fechaSheets, usuario: usuarioId || '' };
}

// ─── Corte por pedido ─────────────────────────────────────────────────────────

/**
 * Guarda el resultado de una acción de corte sobre el PEDIDO entero: la traba
 * («falta algo», con su texto, fecha y quién) o el cierre («cortado todo»).
 *
 * Las columnas las arma `lib/cortePedido.js`; acá solo se escriben tal cual.
 *
 * ⚠️ NO pasa por `updatePedido`: esa función filtra por la lista blanca `CAMPOS`
 * y lo que no esté ahí **se descarta en silencio** — la pantalla diría que
 * guardó y al recargar no estaría (le pasó a `opciones` en cotizaciones). Acá
 * las columnas van directas.
 *
 * ⚠️ SOLO SUPABASE, sin espejo a Sheets: estas columnas nacen el 22-sep-2026 y
 * la hoja quedó congelada el 19-ago. No existe columna que espejar; inventarle
 * un header nuevo a una hoja que nadie lee sería costo sin lector.
 *
 * ☠️ Esta escritura SÍ puede lanzar, a diferencia de la bitácora: si falla, el
 * cortador tiene que enterarse. Una traba que se cree guardada y no lo está es
 * peor que no poder trabar — el pedido se le desaparece de la bandeja igual.
 *
 * @param {string} pedidoId
 * @param {object} columnas  corte_pendiente_* / corte_terminado_*
 */
export async function updateCorteDePedido(pedidoId, columnas = {}) {
  if (!pedidoId) throw new Error('Falta el pedido')
  const { error } = await getSupabase()
    .from('pedidos')
    .update({ ...columnas, fecha_actualizacion: new Date().toISOString() })
    .eq('pedido_id', pedidoId)
  if (error) throw error
}

/**
 * ¿Este pedido tiene traba de corte puesta? Lectura de UNA columna.
 *
 * Existe aparte de `getPedidoById` porque corre en el camino caliente: cada vez
 * que el taller mueve una prenda. Traer el pedido entero con sus cinco tablas
 * para leer un texto sería pagar el precio del join en cada clic del área.
 *
 * ☠️ Falla ABIERTO (`false` si la lectura revienta): un fallo leyendo la traba no
 * puede impedir que el área registre su trabajo. El peor caso es que el
 * auto-marcado corra una vez de más, que es exactamente lo que pasaba antes.
 *
 * @returns {Promise<boolean>}
 */
export async function tieneTrabaDeCorte(pedidoId) {
  if (!pedidoId) return false
  try {
    const { data, error } = await getSupabase()
      .from('pedidos')
      .select('corte_pendiente_nota')
      .eq('pedido_id', pedidoId)
      .maybeSingle()
    if (error) throw error
    return String(data?.corte_pendiente_nota ?? '').trim().length > 0
  } catch (e) {
    console.error('tieneTrabaDeCorte:', e?.message || e)
    return false
  }
}

// ─── Auto-avance ──────────────────────────────────────────────────────────────

/**
 * True si todos los ítems vivos del pedido están LISTO (excluye ELIMINADO y
 * ENTREGADO_TIENDA; la línea ENVIO no cuenta, ver lib/todosListos.js). Base para el auto-avance EN_FABRICA→DESPACHO.
 */
export async function todosItemsListos(pedidoId) {
  return read({
    sheets: async () => {
      const detalles = await readSheet('DETALLE_PEDIDO');
      const items = detalles.filter(
        d => d.PEDIDO_ID === pedidoId && d.SUBESTADO !== 'ELIMINADO' && d.SUBESTADO !== 'ENTREGADO_TIENDA'
      );
      return todosListos(items.map(d => ({ producto: d.PRODUCTO_NOMBRE, subestado: d.SUBESTADO })));
    },
    supabase: async () => {
      const { data, error } = await getSupabase()
        .from('detalle_pedido')
        .select('producto_nombre, subestado')
        .eq('pedido_id', pedidoId)
        .eq('eliminado', false)
        .neq('subestado', 'ENTREGADO_TIENDA');
      if (error) throw error;
      return todosListos((data || []).map(d => ({ producto: d.producto_nombre, subestado: d.subestado })));
    },
  });
}

// ─── Generación de PEDIDO_ID ─────────────────────────────────────────────────

/** El número base si la tabla estuviera vacía. Histórico del CRM. */
const NUMERO_BASE = 2400;

/**
 * El siguiente número de pedido.
 *
 * ☠️ ANTES traía TODOS los `pedido_id` y sacaba el máximo en JavaScript. Dos
 * problemas, los dos medidos el 19-ago-2026:
 *
 *   · PostgREST devuelve 1000 filas como mucho, y en orden FÍSICO. El pedido de
 *     número más alto vive al final de la tabla (posición 670 de 676), que es
 *     justo lo que el corte deja fuera: pasadas las 1000 filas el código habría
 *     visto un máximo falso y generado un número ya usado.
 *   · La otra copia de esta función (`lib/pedidos.js`) leía la hoja de Google
 *     Sheets, así que **crear una venta dependía de Sheets** aunque la fuente de
 *     verdad sea Supabase: si la hoja fallaba, no se podía vender.
 *
 * Ahora se pide UNA fila: `order(unique_id desc).limit(1)` entra por el final
 * del índice. Medido: 0,147 ms con `Heap Fetches: 0`, contra 5,5 ms leyendo las
 * 676 filas. Y es CONSTANTE — a 10 mil pedidos sigue leyendo una sola fila.
 *
 * NO reserva nada: el número se pide al grabar. Si la venta no se completa,
 * ninguna fila se escribió y el número sigue libre para el siguiente. Por eso
 * no se usa una secuencia: `nextval()` no devuelve el número en un rollback y
 * dejaría huecos.
 */
export async function siguienteNumeroPedido() {
  const { data, error } = await getSupabase()
    .from('pedidos')
    .select('unique_id')
    .order('unique_id', { ascending: false })
    .limit(1);
  if (error) throw error;
  const maximo = data?.[0]?.unique_id;
  return Number.isFinite(Number(maximo)) ? Number(maximo) + 1 : NUMERO_BASE;
}

/**
 * Genera el PEDIDO_ID `PREFIJO-COD-NUM` y el número suelto.
 *
 * El `pedido_id` se sigue armando acá y no en la base: `pedidos.vendedor_id`
 * guarda a veces el nombre y a veces un uuid, y el código del vendedor vive en
 * otra tabla (con casos como JACKELINE → `JACK`, que se recorta a `JAC`). Un
 * trigger que tenga que resolver eso por nombre es frágil justo en el camino
 * crítico de una venta.
 *
 * @returns {Promise<{pedidoId: string, uniqueId: number}>}
 */
export async function generatePedidoId(tiendaId, vendedorCodigo) {
  const prefix = tiendaId === 'MANDARINA' ? 'MAN' : 'IND';
  const code = (vendedorCodigo || 'GEN').slice(0, 3).toUpperCase();
  const uniqueId = await siguienteNumeroPedido();
  return { pedidoId: `${prefix}-${code}-${uniqueId}`, uniqueId };
}
