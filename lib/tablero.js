// Las fechas y los filtros del tablero de ADMIN del INICIO.
//
// Es PURO a propósito: la ruta /api/inicio/tablero resuelve aquí qué período se
// mira, contra cuál se compara y qué tramo pinta el gráfico diario, y a la base
// le llegan fechas ya resueltas. Así la parte que más se equivoca (los bordes
// de mes, los años bisiestos, el «mismo tramo») tiene pruebas, y la SQL solo
// suma (tests/tablero-periodos.test.js).
//
// ☠️ Las fechas se manejan como cadenas YYYY-MM-DD y `Date.UTC`. Nunca
// `new Date('2026-11-01')` en hora local: en Ecuador retrocede al 31 de octubre.
import { isoMasDias } from './parseFecha.js'
import { serieDias } from './grafico.js'

const dos = (n) => String(n).padStart(2, '0')
const iso = (y, m, d) => `${y}-${dos(m)}-${dos(d)}`
const partes = (s) => String(s).split('-').map(Number)
/** Último día del mes (m de 1 a 12). */
const ultimoDia = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate()
/** Días entre dos fechas, contando las dos puntas. */
const largo = (desde, hasta) => {
  const [a, b, c] = partes(desde), [x, y, z] = partes(hasta)
  return Math.round((Date.UTC(x, y - 1, z) - Date.UTC(a, b - 1, c)) / 86400000) + 1
}

/** ¿Es un YYYY-MM-DD que existe en el calendario? (2026-02-30 no.) */
function esFecha(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false
  const [y, m, d] = partes(s)
  return m >= 1 && m <= 12 && d >= 1 && d <= ultimoDia(y, m)
}

/** El mismo día un mes antes, recortado al último día de ese mes. */
function mesAntes(s) {
  const [y, m, d] = partes(s)
  const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1
  return iso(py, pm, Math.min(d, ultimoDia(py, pm)))
}

/** El mismo día un año antes (29-feb → 28-feb). */
function anioAntes(s) {
  const [y, m, d] = partes(s)
  return iso(y - 1, m, Math.min(d, ultimoDia(y - 1, m)))
}

export function atajos(hoyISO) {
  const [y, m] = partes(hoyISO)
  const inicioMesAnterior = mesAntes(iso(y, m, 1))
  const [py, pm] = partes(inicioMesAnterior)
  return {
    hoy: { desde: hoyISO, hasta: hoyISO },
    dias7: { desde: isoMasDias(hoyISO, -6), hasta: hoyISO },
    mes: { desde: iso(y, m, 1), hasta: hoyISO },
    mesAnterior: { desde: inicioMesAnterior, hasta: iso(py, pm, ultimoDia(py, pm)) },
    anio: { desde: iso(y, 1, 1), hasta: hoyISO },
  }
}

const COMPARAR = ['anterior', 'anio', 'ninguno']
const TEXTOS = ['tienda', 'vendedor', 'origen', 'pago', 'ciudad']
// Un año y un poco: «Este año» entra entero, un rango de cinco años no.
const MAX_DIAS = 400

export function parsearFiltros(params, hoyISO) {
  const entrada = atajos(hoyISO).mes
  const leer = (k) => String(params.get(k) || '').trim()

  let desde = leer('desde'), hasta = leer('hasta')
  // `ajuste` dice POR QUÉ se cayó al mes en curso, para que la pantalla lo
  // explique: si no, pedir dos años y ver «diciembre» parece un error.
  let ajuste = null
  if (desde || hasta) {
    const fechasBien = esFecha(desde) && esFecha(hasta) && desde <= hasta && hasta <= hoyISO
    if (!fechasBien) ajuste = 'fecha_invalida'
    else if (largo(desde, hasta) > MAX_DIAS) ajuste = 'rango_largo'
  } else ajuste = 'sin_fechas'
  if (ajuste) { desde = entrada.desde; hasta = entrada.hasta }
  if (ajuste === 'sin_fechas') ajuste = null

  const comparar = COMPARAR.includes(leer('comparar')) ? leer('comparar') : 'anterior'
  const textos = {}
  for (const k of TEXTOS) {
    const v = leer(k)
    // Un tope de largo para que un query gigante no viaje hasta Postgres.
    textos[k] = v ? v.slice(0, 120) : null
  }

  const esDeEntrada = desde === entrada.desde && hasta === entrada.hasta
    && TEXTOS.every((k) => textos[k] === null)
  return { desde, hasta, comparar, ...textos, esDeEntrada, ajuste }
}

export function rangoComparado(desde, hasta, modo) {
  if (modo === 'ninguno') return null
  if (modo === 'anio') return { desde: anioAntes(desde), hasta: anioAntes(hasta) }

  const [y, m, d] = partes(desde)
  const [hy, hm, hd] = partes(hasta)
  const mismoMes = y === hy && m === hm
  // 1. Un mes completo se compara con el mes anterior COMPLETO (feb 28 vs ene 31).
  if (d === 1 && mismoMes && hd === ultimoDia(y, m)) {
    const ini = mesAntes(desde)
    const [py, pm] = partes(ini)
    return { desde: ini, hasta: iso(py, pm, ultimoDia(py, pm)) }
  }
  // 2. Del 1 a un día del mismo mes: el mismo tramo del mes anterior.
  if (d === 1 && mismoMes) return { desde: mesAntes(desde), hasta: mesAntes(hasta) }
  // 3. Cualquier otro rango: una ventana de igual largo justo antes.
  const n = largo(desde, hasta)
  return { desde: isoMasDias(desde, -n), hasta: isoMasDias(desde, -1) }
}

export function tramoSerieDiaria(desde, hasta, hoyISO) {
  const [y, m] = partes(desde)
  const [hy, hm] = partes(hasta)
  const ini = iso(y, m, 1)
  const finMes = iso(hy, hm, ultimoDia(hy, hm))
  const fin = finMes < hoyISO ? finMes : hoyISO
  if (largo(ini, fin) > 62) return null
  return { desde: ini, hasta: fin }
}

export function variacion(actual, anterior) {
  const a = Number(actual) || 0
  const b = Number(anterior)
  if (anterior === null || anterior === undefined || !b) return null
  const pct = Math.round((a / b - 1) * 100)
  return { pct, sube: pct >= 0 }
}

const MESES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const MESES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre']

/**
 * Cómo se nombra un período en el título y en el aviso:
 * «29 nov 2026», «noviembre 2026», «1–15 dic 2026», «25 nov – 1 dic 2026».
 * Sale de partir la cadena: nada de `new Date(iso)`, que corre el día.
 */
export function etiquetaPeriodo(desde, hasta) {
  const [y, m, d] = partes(desde)
  const [hy, hm, hd] = partes(hasta)
  if (desde === hasta) return `${d} ${MESES_CORTO[m - 1]} ${y}`
  if (y === hy && m === hm) {
    if (d === 1 && hd === ultimoDia(y, m)) return `${MESES_LARGO[m - 1]} ${y}`
    return `${d}–${hd} ${MESES_CORTO[m - 1]} ${y}`
  }
  if (y === hy) return `${d} ${MESES_CORTO[m - 1]} – ${hd} ${MESES_CORTO[hm - 1]} ${y}`
  return `${d} ${MESES_CORTO[m - 1]} ${y} – ${hd} ${MESES_CORTO[hm - 1]} ${hy}`
}

/**
 * El día promedio de la serie diaria, contando SOLO los días que ya pasaron
 * (≤ hoy): un mes en curso trae días futuros en cero que hundirían el promedio.
 * Sirve para comparar un día elegido contra «un día normal» de ese mes.
 */
export function promedioDiario(porDia, hoyISO, excluirISO = null) {
  // `excluirISO` = el día que se compara: meterlo en su propio promedio lo
  // acerca a sí mismo (con un solo día daría siempre «= 0 %»).
  const dias = (porDia || []).filter((d) => String(d.dia) <= hoyISO && String(d.dia) !== excluirISO)
  if (!dias.length) return null
  const suma = (k) => dias.reduce((t, d) => t + (Number(d[k]) || 0), 0)
  return { monto: suma('monto') / dias.length, pedidos: suma('pedidos') / dias.length, unidades: suma('unidades') / dias.length }
}

/**
 * Las 12 barras del evolutivo del año, listas para pintar.
 *   estado 'sin_datos' → el mes termina antes del primer pedido del CRM (no es cero)
 *   estado 'en_curso'  → el mes de hoy, que todavía no termina
 * Con medida 'ticket' no hay partes: el ticket no se suma entre tiendas.
 * @returns {{mes:string,total:number|null,partes:Object<string,number>,estado:string}[]}
 */
export function serieEvolutivo(evolutivo, medida, hoyISO, primerPedidoISO) {
  const mesHoy = String(hoyISO || '').slice(0, 7)
  const mesPrimero = primerPedidoISO ? String(primerPedidoISO).slice(0, 7) : null
  const valor = (o) => {
    if (!o) return 0
    if (medida === 'ticket') return Number(o.pedidos) ? Number(o.monto) / Number(o.pedidos) : null
    return Number(o[medida]) || 0
  }
  return (evolutivo || []).map((f) => {
    // Antes del primer pedido, o un mes que todavía no llega: no hay nada que medir.
    const sinDatos = !mesPrimero || f.mes < mesPrimero || (mesHoy && f.mes > mesHoy)
    if (sinDatos) return { mes: f.mes, total: null, partes: {}, estado: 'sin_datos' }
    const partes = {}
    if (medida !== 'ticket') for (const [t, o] of Object.entries(f.porTienda || {})) partes[t] = valor(o)
    return { mes: f.mes, total: valor(f), partes, estado: f.mes === mesHoy ? 'en_curso' : 'cerrado' }
  })
}

/** Días de calendario entre la entrega prometida y hoy (Ecuador). Sin `new Date(iso)` local. */
export function diasDeAtraso(fechaISO, hoyISO) {
  if (!fechaISO) return null
  const a = partes(String(fechaISO).slice(0, 10))
  const b = partes(hoyISO)
  return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000)
}

/**
 * ¿La comparación arranca ANTES del primer pedido del CRM y termina después?
 * Entonces su base es un mes a medias (junio-2026 empezó el 18) y el ▲ sale
 * inflado. Si cae entera antes, no es parcial: es «sin datos» (base 0).
 */
export function comparacionParcial(comparado, primerPedidoISO) {
  if (!comparado || !primerPedidoISO) return false
  return comparado.desde < primerPedidoISO && comparado.hasta >= primerPedidoISO
}

/**
 * La serie del gráfico diario con los días FUERA del período marcados
 * (`fuera: true`) para pintarlos apagados: con «10–15 nov» el gráfico sigue
 * mostrando noviembre entero, y sin marca se lee como si todo contara.
 * En modo día no se apaga nada: el gráfico es el mando para saltar de día.
 */
export function serieDiasDelPeriodo(porDia, hoyISO, periodo, modoDia) {
  return serieDias(porDia, hoyISO).map((d) => {
    const fuera = !modoDia && Boolean(periodo) && (d.clave < periodo.desde || d.clave > periodo.hasta)
    return fuera ? { ...d, fuera: true } : d
  })
}

/**
 * El tablero de un vendedor con MI_TABLERO: `porVendedor` queda solo con lo
 * suyo. Esa lista ignora a propósito el filtro de vendedor (para saltar de uno
 * a otro), así que sin este recorte vería las ventas de cada compañero.
 * `extra`: las ventas de la tablet de la tienda, que se suman a las suyas.
 */
export function recortarTableroPropio(tablero, vendedor, extra = null) {
  if (!tablero) return tablero
  const suyos = [vendedor, extra].map((v) => v && tablero.porVendedor?.[v]).filter(Boolean)
  if (!suyos.length) return { ...tablero, porVendedor: {} }
  const suma = (k) => suyos.reduce((s, v) => s + (Number(v[k]) || 0), 0)
  return { ...tablero, porVendedor: { [vendedor]: suyos.length === 1 ? suyos[0] : { monto: suma('monto'), pedidos: suma('pedidos') } } }
}
