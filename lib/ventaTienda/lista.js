// lib/ventaTienda/lista.js — «Compras de la tienda», la pantalla de Jackeline. Puro.
import { fechaISOEcuador } from '../parseFecha.js'
import { ACCIONES, puedeAccion } from './permisos.js'
import { claveMensaje, avisoVip, primerNombre } from './mensajes.js'

export const DIAS_LISTA = 7
const MAX_JPG = 4.2e6   // Vercel corta la petición en 4,5 MB

const seLlevaAlgo = (v) => v.compra.lineas.some((l) => l.origen === 'SUCURSAL')

/** 'esperan' | 'entregar' | 'listas' | null (ya no se muestra) */
export function grupoDe(v, ahora = Date.now()) {
  if (v.estado === 'ESPERA_PAGO') return 'esperan'
  if (v.estado === 'PAGADA' && !v.entregada_en && seLlevaAlgo(v)) return 'entregar'
  const dia = (t) => fechaISOEcuador(new Date(t).toISOString())
  return dia(v.creada_en) === dia(ahora) ? 'listas' : null
}

/** 'enviada' | 'enviando' | 'pendiente' (sale al abrir una pantalla) | 'fallo' | null (sin pagar) */
export function estadoHoja(v, ahora = Date.now()) {
  if (v.estado !== 'PAGADA') return null
  const a = v.avisos?.[claveMensaje('HOJA', v)]
  if (a?.estado === 'ok') return 'enviada'
  if (a?.intentos >= 3 || ahora - Date.parse(v.confirmada_en) > 24 * 3600e3) return 'fallo'
  return a?.estado === 'enviando' && ahora - Date.parse(a.en) < 2 * 60e3 ? 'enviando' : 'pendiente'
}

const ORDEN = ['entregar', 'esperan', 'listas']

/** `stickers`: { [ventaId]: { [línea]: [147] } } → filas ya ordenadas. Sin cédula, correo ni dirección. */
export function armarLista(ventas, stickers, usuario, ahora = Date.now()) {
  return ventas.map((v) => {
    const suyos = stickers[v.id] || {}
    const vip = avisoVip(v, ahora)
    return {
      id: v.id, grupo: grupoDe(v, ahora), estado: v.estado, forma: v.forma, turno: v.turno, pedidoId: v.pedido_id,
      nombre: primerNombre(v.cliente.nombre), celular: v.cliente.celular, creadaEn: v.creada_en,
      totalC: v.total_c, esperadoC: v.esperado_c, retira: v.entrega.tipo === 'RETIRO',
      entregadaEn: v.entregada_en || null, entregadaPor: v.entregada_por || null, hoja: estadoHoja(v, ahora),
      aviso: vip.puede ? null : vip.motivo,
      lineas: v.compra.lineas.map((l, k) => ({
        hoy: l.origen === 'SUCURSAL', nombre: l.nombre, talla: l.talla, color: l.color, cantidad: l.cantidad, foto: l.foto, stickers: suyos[k + 1] || [],
      })),
      acciones: ACCIONES.filter((a) => puedeAccion(usuario, a, v)
        && (a !== 'no-compro' || v.estado === 'ESPERA_PAGO' || Object.keys(suyos).length > 0)),
    }
  }).filter((f) => f.grupo).sort((a, b) => ORDEN.indexOf(a.grupo) - ORDEN.indexOf(b.grupo)
    || (a.grupo === 'listas' ? -1 : 1) * (Date.parse(a.creadaEn) - Date.parse(b.creadaEn)))
}

/** La foto de la hoja que armó la pantalla, si de verdad es un JPG; si no, null. */
export function leerJpg(dato) {
  const s = typeof dato === 'string' && dato.length <= MAX_JPG ? dato : ''
  const m = /^data:image\/jpeg;base64,(\/9j\/[A-Za-z0-9+/]*={0,2})$/.exec(s)
  return m ? s : null
}
