// lib/guiasMes.js — 🚚 Calendario de guías (19-dic-2026). Regla PURA: sin red,
// sin base y sin '@/' para poder probarla. La consulta vive en lib/db/guias-mes.js.
//
// Pedido de Rodrigo: un calendario con cuántas guías salieron cada día, un
// resumen en texto, 3 colores (Mandarina, IND, sin asignar) y la guía solo
// cuando se toca. Siempre abre en el mes en curso.

const OFFSET_EC_MS = 5 * 60 * 60 * 1000   // Ecuador: UTC-5 todo el año
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const dos = (n) => String(n).padStart(2, '0')

/** Instante → { dia: 'AAAA-MM-DD', hora: 'HH:MM' } en Ecuador. */
export function diaYHoraEc(iso) {
  const d = new Date(iso)
  if (!iso || isNaN(d)) return { dia: '', hora: '' }
  const t = new Date(d.getTime() - OFFSET_EC_MS).toISOString()
  return { dia: t.slice(0, 10), hora: t.slice(11, 16) }
}

/** El mes en curso en Ecuador, 'AAAA-MM'. */
export const mesActual = (ahora = Date.now()) => diaYHoraEc(new Date(ahora).toISOString()).dia.slice(0, 7)

export const mesValido = (m) => /^20\d{2}-(0[1-9]|1[0-2])$/.test(String(m ?? ''))

/** 'AAAA-MM' corrido n meses. */
export function correrMes(mes, n) {
  const [a, m] = mes.split('-').map(Number)
  const t = a * 12 + (m - 1) + n
  return `${Math.floor(t / 12)}-${dos((t % 12) + 1)}`
}

/** [desde, hasta) del mes en hora de Ecuador, como instantes UTC. */
export function rangoDelMes(mes) {
  const ini = (m) => new Date(Date.parse(`${m}-01T00:00:00.000Z`) + OFFSET_EC_MS).toISOString()
  return { desde: ini(mes), hasta: ini(correrMes(mes, 1)) }
}

export const nombreMes = (mes) => `${MESES[Number(mes.slice(5)) - 1]} ${mes.slice(0, 4)}`

/** 'AAAA-MM-DD' → "viernes 18". Es un día del calendario, no un instante. */
export const nombreDia = (dia) => `${DIAS[new Date(`${dia}T12:00:00Z`).getUTCDay()]} ${Number(dia.slice(8))}`

/** Las casillas del mes empezando en lunes: null = hueco antes del día 1. */
export function casillas(mes) {
  const [a, m] = mes.split('-').map(Number)
  const total = new Date(Date.UTC(a, m, 0)).getUTCDate()
  const huecos = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7
  return [...Array(huecos).fill(null), ...Array.from({ length: total }, (_, i) => `${mes}-${dos(i + 1)}`)]
}

/** De quién es la guía: 'MANDARINA' | 'IND' | 'YAW' | 'SIN' (sin pedido). */
export function grupoDe(tiendaId) {
  const t = String(tiendaId ?? '').toUpperCase()
  if (!t) return 'SIN'
  if (t.includes('YAW')) return 'YAW'
  return t.includes('IND') ? 'IND' : 'MANDARINA'
}

export function contar(guias) {
  const c = { total: 0, MANDARINA: 0, IND: 0, YAW: 0, SIN: 0 }
  for (const g of guias) { c.total++; c[g.grupo]++ }
  return c
}

/**
 * La misma guía puede estar anotada en varios pedidos (una caja, dos pedidos):
 * para el calendario es UNA guía. Los demás pedidos quedan en `otros`.
 */
export function juntarPorNumero(guias) {
  const por = new Map()
  for (const g of guias) {
    const ya = g.numero && por.get(g.numero)
    if (ya) ya.otros.push(g.pedido_id)
    else por.set(g.numero || g.id, { ...g, otros: [] })
  }
  return [...por.values()]
}

const enLista = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`)
export const guiasTxt = (n) => `${n} ${n === 1 ? 'guía' : 'guías'}`

/** "3 de Mandarina, 2 de IND y 1 sin asignar" */
export const reparto = (c) => enLista([
  c.MANDARINA && `${c.MANDARINA} de Mandarina`, c.IND && `${c.IND} de IND`,
  c.YAW && `${c.YAW} de YAW`, c.SIN && `${c.SIN} sin asignar`,
].filter(Boolean))

/** El resumen en texto del mes. */
export function resumenMes({ mes, guias, excluidas = 0, enCurso = false }) {
  const c = contar(guias)
  const nombre = MESES[Number(mes.slice(5)) - 1]
  if (!c.total) return `No hay guías ${enCurso ? 'todavía ' : ''}en ${nombre}.`
  const porDia = new Map()
  for (const g of guias) porDia.set(g.dia, (porDia.get(g.dia) || 0) + 1)
  const [dia, max] = [...porDia].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]
  const frases = [
    `En ${nombre} ${enCurso ? 'van' : 'salieron'} ${guiasTxt(c.total)} en ${porDia.size} ${porDia.size === 1 ? 'día' : 'días'}: ${reparto(c)}.`,
  ]
  if (porDia.size > 1) frases.push(`El día más fuerte fue el ${nombreDia(dia)}, con ${max}.`)
  const prop = guias.filter((g) => g.grupo === 'SIN' && g.sugerido).length
  if (prop) frases.push(`De las sin asignar, ${prop} ya ${prop === 1 ? 'tiene' : 'tienen'} un pedido propuesto.`)
  if (excluidas) frases.push(`No cuento ${guiasTxt(excluidas)} de clientes excluidos (Klever Cevallos).`)
  return frases.join(' ')
}

/**
 * El motivo que anotó el inbox, en palabras para la pantalla. Desde el 19-dic-2026
 * el inbox (lib/guias-registro.js) ya lo escribe en claro; lo de abajo traduce los
 * que quedaron anotados con el texto viejo.
 */
export function motivoLegible(m) {
  const t = String(m ?? '').trim()
  const varios = t.match(/tiene (\d+) pedidos que podrían ser/)
  if (t.includes('encontrado solo por nombre')) {
    return `el nombre cuadra, pero el celular no es el mismo del CRM${varios ? `, y el cliente tiene ${varios[1]} pedidos posibles` : ''}`
  }
  if (varios) return `el cliente tiene ${varios[1]} pedidos que podrían ser`
  if (t.includes('el celular cuadra pero el nombre')) return 'el celular cuadra, pero el nombre de la guía es otro'
  return t || 'todavía no se ha revisado'
}

const primerNombre = (n) => String(n ?? '').trim().split(/\s+/)[0] || ''

/** Lo que le llega al cliente cuando el chat está abierto. */
export function textoGuiaCliente({ nombre, pedidoId, numero, link, tienda }) {
  const n = primerNombre(nombre)
  return [
    `Hola${n ? ` ${n}` : ''} 👋 ¡Tu pedido *${pedidoId}* ya va en camino! 🚚`,
    '',
    `📦 Guía de Servientrega: *${numero}*`,
    ...(link ? [`🔎 Síguela aquí: ${link}`] : []),
    '',
    `¡Gracias por comprar en ${tienda}! 🧡`,
  ].join('\n')
}

// Chat cerrado (más de 24 h sin escribir): Meta solo deja salir una plantilla
// aprobada. Se busca por este nombre en la cuenta del número; mientras no esté
// aprobada, la pantalla lo dice y ofrece abrir WhatsApp con el texto listo.
export const PLANTILLA_GUIA = 'guia_enviada'
export const parametrosGuia = ({ nombre, pedidoId, numero, link }) =>
  [primerNombre(nombre) || 'cliente', String(pedidoId), String(numero), String(link)]

/** La plantilla, solo si existe con las 4 variables que le mandamos. */
export const plantillaGuia = (plantillas) =>
  (plantillas || []).find((t) => t.name === PLANTILLA_GUIA && Number(t.bodyVars) === 4) || null
