// lib/ventaTienda/retomar.js — guardar, avisar y retomar la compra que quedó a medias.
import { randomInt } from 'node:crypto'
import {
  leerVenta, leerAjustes, guardarCarritoEnBase, marcarRetomada, reservarAvisoCarrito, carritosPorAvisar, hechosCarrito,
  ventasSinPagar, cerradasHacePoco, reclamarAviso, cerrarAviso, carritoPorCodigo,
} from '../db/ventasTienda'
import { stickersDeVentas } from '../db/unidades'
import { ultimoEntrante, ultimaFoto, avisarPedidoEnInbox, pidioNoEscribir } from '../inbox-supabase'
import { DIRECCION_INTERNO, TIPO_PEDIDO_WEB, canalDeTienda, telefonoInbox } from '../pedidoWebPendiente'
import { ORIGEN_CRM } from '../origenes'
import { registrarEvento } from '../eventos'
import { TIENDA_VENTA } from './estados'
import { leerCompra } from './entrada'
import { cotizar } from './cotizar'
import { crearVenta } from './crear'
import { enviarVenta } from './enviar'
import { HACER } from './mostrador'
import { DIAS_CARRITO, yaEsHora, tocaAvisar, tocaCerrar, idRetomada, huellaDe, recortar, cambiosDe, notaCarrito, vencido } from './carrito'

const MINUTOS_CODIGO = 10
export const linkDe = (id) => `${ORIGEN_CRM}/compra/${id}`
export const venceEn = (desde = Date.now()) => new Date(desde + DIAS_CARRITO * 86400e3).toISOString()

/** La compra con precios y existencias de AHORA. → { compra|null, cambios, huella } */
export async function abrir(lineas, entrega) {
  // Sin los números de sticker: aquella prenda quedó libre y sirve otra igual.
  const pedido = leerCompra({ lineas: lineas.map(({ origen, clave, cantidad }) => ({ origen, clave, cantidad })), entrega })
  if (pedido.error) throw new Error(pedido.error)
  let quedan = pedido.lineas
  for (let i = 0; i < 3 && quedan.length; i++) {
    const r = await cotizar({ ...pedido, lineas: quedan })
    if (r.compra) return { compra: r.compra, cambios: cambiosDe(lineas, r.compra), huella: huellaDe(r.compra) }
    quedan = recortar(quedan, r.faltan)
  }
  return { compra: null, cambios: cambiosDe(lineas, null), huella: null }
}
export const abrirCarrito = (v) => abrir(v.compra.lineas, v.entrega)

/** El link viejo sigue sirviendo: lleva a la compra en que se convirtió. */
export async function ventaActual(id) {
  let v = await leerVenta(id)
  for (let i = 0; i < 6 && v?.estado === 'RETOMADA'; i++) v = await leerVenta(idRetomada(v.id)) || { ...v, estado: 'CERRADA' }
  return v
}

/**
 * Nace una compra NUEVA (y su pedido); el cancelado no revive.
 * → { venta } | { vista } (algo cambió: que lo vea antes) | { motivo }
 */
export async function confirmarRetomada({ carrito, forma, modo, huella }) {
  const id = idRetomada(carrito.id)
  let ya = await leerVenta(id)
  if (!ya) {
    if (carrito.estado !== 'CARRITO' || vencido(carrito)) return { motivo: 'Esta compra ya no está disponible.' }
    const vista = await abrirCarrito(carrito)
    if (!vista.compra || vista.huella !== huella) return { vista }
    const { fichaCreada, ...cliente } = carrito.cliente
    const r = await crearVenta({ id, compra: vista.compra, cliente, entrega: carrito.entrega, forma, modo, factura: carrito.factura, retomadaDe: carrito.id })
    if (r.faltan) return { vista: await abrirCarrito(carrito) }
    ya = r.venta
  } else if (ya.estado === 'ESPERA_PAGO') {
    // La misma compra confirmada otra vez: se termina la que ya estaba.
    ya = (await crearVenta({ id, compra: ya.compra, cliente: ya.cliente, entrega: ya.entrega, forma: ya.forma, modo: ya.modo_pago, factura: ya.factura, retomadaDe: carrito.id })).venta
  }
  await marcarRetomada(carrito.id)
  return { venta: ya }
}

/** La tablet se reinició con los datos ya escritos. Nada apartado, ningún pedido. */
export async function guardarAbandonada({ id, pedido, cliente, entrega, factura }) {
  const { compra } = await abrir(pedido.lineas, entrega)
  if (!compra) return false
  const ahora = Date.now()
  await guardarCarritoEnBase({
    id, estado: 'CARRITO', compra, cliente, entrega, factura, total_c: compra.totalC, esperado_c: compra.totalC,
    // Todavía no eligió cómo pagar y la tabla pide una forma; al retomar la escoge.
    forma: 'TRANSFERENCIA', modo_pago: 'TOTAL', carrito_desde: new Date(ahora).toISOString(), carrito_vence_en: venceEn(ahora),
  })
  return true
}

/** Jackeline lo abre en la tablet con un código de un solo uso. */
export async function codigoPara(carrito) {
  const codigo = String(randomInt(100000, 1000000))
  await cerrarAviso(carrito.id, 'codigo', true, codigo)
  return codigo
}
export async function usarCodigo(codigo) {
  if (!/^\d{6}$/.test(codigo)) return null
  const v = await carritoPorCodigo(codigo)
  if (!v || vencido(v) || Date.now() - Date.parse(v.avisos.codigo.en) > MINUTOS_CODIGO * 60e3) return null
  await cerrarAviso(v.id, 'codigo', false, 'usado')
  return v
}

async function avisarUno(v) {
  // Se reclama: dos pasadas del cron a la vez no escriben doble.
  if (!await reclamarAviso(v.id, 'carrito')) return null
  try {
    const { celular, nombre } = v.cliente
    const [h, ultimo, noEscribir] = await Promise.all([hechosCarrito(v), ultimoEntrante(TIENDA_VENTA, celular), pidioNoEscribir(TIENDA_VENTA, celular)])
    const conversando = Boolean(ultimo) && Date.parse(ultimo.fecha) >= Date.parse(v.creada_en)
    const link = linkDe(v.id)
    let escrito = false
    if (tocaAvisar(v, { ahora: Date.now(), ...h, conversando, noEscribir }) && await reservarAvisoCarrito(v.id)) {
      escrito = (await enviarVenta('RETOMAR', v, { link })).ok
    }
    // Si ya compró, si pidió silencio o si ya se le escribió esta semana, el equipo tampoco insiste.
    if (!h.comproDespues && !noEscribir && !h.avisadoHace7Dias) {
      const n = await avisarPedidoEnInbox({
        tiendaId: TIENDA_VENTA, telefono: telefonoInbox(celular), nombre, waMessageId: `carrito-tienda-${v.id}`,
        texto: notaCarrito(v, link, escrito), direccion: DIRECCION_INTERNO, tipo: TIPO_PEDIDO_WEB, canalPorDefecto: canalDeTienda(TIENDA_VENTA),
      })
      if (!n.ok) throw new Error(`nota en el chat: ${n.motivo}`)
    }
    await cerrarAviso(v.id, 'carrito', true, escrito ? 'escrito' : 'sin escribir')
    return escrito ? 'escrito' : 'sin escribir'
  } catch (e) {
    await cerrarAviso(v.id, 'carrito', false, e.message)
    await registrarEvento({ fuente: 'otro', nivel: 'aviso', mensaje: `Carrito de la tienda ${v.id}: ${e.message}` })
    return 'falló'
  }
}

/** Del cron: el mensaje de la hora. */
export async function avisarCarritos() {
  if (!(await leerAjustes()).carrito) return []
  const r = []
  for (const v of (await carritosPorAvisar()).filter((x) => yaEsHora(x)).slice(0, 10)) r.push(`carrito ${v.id.slice(0, 4)}: ${await avisarUno(v)}`)
  return r
}

/** Del cron: al cierre del día se suelta la prenda de lo que nadie pagó. Con un comprobante en revisión, se espera. */
export async function cerrarElDia() {
  const r = []
  const cerradas = await cerradasHacePoco()
  const apartadas = cerradas.length ? await stickersDeVentas(cerradas.map((v) => v.id)) : {}
  const aMedias = cerradas.filter((v) => Object.keys(apartadas[v.id] || {}).length)
  for (const v of [...aMedias, ...(await ventasSinPagar()).filter((x) => tocaCerrar(x))].slice(0, 10)) {
    try {
      if (v.estado === 'ESPERA_PAGO' && v.forma !== 'EFECTIVO' && await ultimaFoto(TIENDA_VENTA, v.cliente.celular, v.creada_en, ['imagen', 'documento'])) continue
      const c = await HACER['no-compro'](v, { quien: 'Cierre del día' })
      r.push(`${v.pedido_id || v.id.slice(0, 4)}: ${c.ok ? 'cerrada' : c.motivo}`)
    } catch (e) {
      await registrarEvento({ fuente: 'otro', nivel: 'error', pedidoId: v.pedido_id, mensaje: `Cierre del día de la compra en tienda ${v.pedido_id || v.id}: ${e.message}` })
    }
  }
  return r
}
