// lib/resumenCorte.js — La hoja que recibe el señor de corte con cada lote de Impresión
// (26-dic-2026): cuántas prendas de cada color, modelo y talla. Regla pura, sin navegador.
//
// El pedido guarda color y talla como TEXTO LIBRE. Lo que no se entiende con certeza NO se
// adivina: sale en «No cortar todavía» con lo que dice el pedido. Cortar un color equivocado
// cuesta tela; preguntar no cuesta nada. Ninguna prenda desaparece: todo cuadra con `total`.
import { COLORES_PRENDA } from './coloresPrenda.js'
import { cantidadDe, frase, recorte } from './hojasPedido.js'
import { entregadaEnTienda, seImprime } from './prenda-se-fabrica.js'

const txt = (v) => String(v ?? '').replace(/\s+/g, ' ').trim()
/** Sin tildes y en minúsculas, SIN cambiar el largo: los índices sirven para el original. */
const llano = (v) => Array.from(String(v ?? ''), (c) => (c.normalize('NFD')[0] || c).toLowerCase().slice(0, 1) || c).join('')

// ─── Colores ────────────────────────────────────────────────────────────────

export const SUBLIMACION = 'Sublimación'

// Los que se usan en los pedidos y no están en la carta de la tienda (medido el 26-dic-2026).
const OTROS = {
  Azul: '#2A62C9', Verde: '#2E8B3D', Gris: '#9A9A9A', Beige: '#DCC6A0', Crema: '#F4EAD0', Morado: '#6B2D8B', Amarillo: '#F7D417',
  Rosa: '#F3A6BD', Lila: '#B79AD6', 'Lila claro': '#CDB8E6', 'Vino claro': '#8E2436', 'Azul petróleo': '#17505E', 'Verde petróleo': '#0E4F4B',
  'Verde oscuro': '#12402A', 'Azul acero': '#4A6F8F', Avellana: '#B08A62', Plomo: '#85878A', Manteca: '#F6EBC1', 'Amarillo selección': '#FFD100',
  Lavanda: '#C3B1E1', Burdeos: '#5E1224', 'Verde salvia': '#9CAF88', 'Gris oscuro': '#4A4A4A', 'Gris claro': '#CFCFCF', Camel: '#C19A6B',
  Moca: '#7B5B45', Canela: '#A9683B', Champaña: '#F1E0C0', Marfil: '#FFFDEB', 'Mostaza miel': '#C9921E', 'Negro jaspeado': '#3A3A3A', 'Verde lima': '#A4D233',
}
const ALIAS = {
  negra: 'Negro', negras: 'Negro', negros: 'Negro', blanca: 'Blanco', blancas: 'Blanco', blancos: 'Blanco', roja: 'Rojo', rojas: 'Rojo', rojos: 'Rojo',
  amarilla: 'Amarillo', morada: 'Morado', rosada: 'Rosado', 'amarilla seleccion': 'Amarillo selección', fuxia: 'Fucsia', turqueza: 'Turquesa',
  capuccino: 'Capuchino', cappuccino: 'Capuchino', 'verde olivo': 'Verde oliva', 'palo rosa': 'Palo de rosa', 'azul indigo': 'Índigo', 'rojo vino': 'Vino',
  'g. jaspeado': 'Gris jaspeado', 'gris jaspe': 'Gris jaspeado', 'gris plomo': 'Plomo', 'rosado pastel': 'Rosa pastel', 'biege claro': 'Beige claro',
}
const HEX = { ...OTROS, ...Object.fromEntries(COLORES_PRENDA.map((c) => [c.nombre, c.hex])) }
const CONOCIDOS = [...Object.keys(HEX).map((n) => [llano(n), n]), ...Object.entries(ALIAS)].sort((a, b) => b[0].length - a[0].length)
export const hexDe = (color) => HEX[color] || ''

/** ¿Son iguales salvo UNA letra? «beige ckaro» = «beige claro». */
function casiIgual(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const [x, y] = [a.slice(i), b.slice(i)]
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y
}

/** El color con el que EMPIEZA el texto y lo que sobra. null si no empieza por uno conocido. */
function empiezaPorColor(texto) {
  const t = llano(texto)
  for (const [k, nombre] of CONOCIDOS) {
    // «VINOFORRO CAPUCHA…» también se escribe así, pegado.
    if (t.startsWith(k) && /^($|[^a-z0-9]|forro)/.test(t.slice(k.length))) {
      const dos = t.match(/^[a-z.]+ [a-z]+/)?.[0]
      const mejor = dos && dos.length > k.length && dos.length >= 9 && CONOCIDOS.find(([c]) => c.includes(' ') && c.length > k.length && casiIgual(dos, c))
      return mejor ? { color: mejor[1], resto: texto.slice(dos.length) } : { color: nombre, resto: texto.slice(k.length) }
    }
  }
  const dos = t.match(/^[a-z.]+ [a-z]+/)?.[0]
  const c = dos?.length >= 9 && CONOCIDOS.find(([k]) => k.includes(' ') && casiIgual(dos, k))
  return c ? { color: c[1], resto: texto.slice(dos.length) } : null
}

const tieneColor = (texto) => { const t = ` ${llano(texto).replace(/[^a-z.]+/g, ' ')} `; return CONOCIDOS.some(([k]) => t.includes(` ${k} `)) }
const PIEZA = /\b(mangas?|capucha|forro|franjas?)\b/
const limpiaResto = (r) => txt(r.replace(/\((segun|como|modelo|concho)[^)]*\)?/gi, '').replace(/\((según)[^)]*\)?/gi, '')
  .replace(/\btela\s+pique\b/i, '').replace(/^[\s/,+;:.-]+|[\s/,+;:-]+$/g, ''))

/** «CUERPO CAFE MANGAS BEIGE OSCURO» → { color:'Café', resto:'mangas beige oscuro' } */
export function leerColor(texto) {
  const t = txt(texto).replace(/^(hoodie|buzo|camiseta|chaqueta|chompa)\s+/i, '').replace(/^(cuerpo|torso)\s+/i, '')
  const r = t && empiezaPorColor(t)
  return r ? { color: r.color, resto: limpiaResto(r.resto) } : null
}

/** El color al FINAL del nombre: «Hoodie Snoopy "Alpine Racing" Rosa», «… Cíclope Azul y Amarillo». */
function colorDelNombre(nombre) {
  const base = txt(nombre).split(' · ')[0].replace(/\s*\([^)]*\)\s*$/, '')
  const palabras = base.split(' ')
  for (let i = Math.max(1, palabras.length - 5); i < palabras.length; i++) {
    const r = empiezaPorColor(palabras.slice(i).join(' '))
    if (!r) continue
    const sobra = r.resto.replace(/^\s*(y|con|\/|,)\s+/i, '')
    if (!r.resto || (sobra !== r.resto && empiezaPorColor(sobra)?.resto === '')) {
      return { color: r.color, resto: limpiaResto(r.resto), sinColor: palabras.slice(0, i).join(' ') }
    }
  }
  return null
}

const segmentos = (detalle) => String(detalle ?? '').split(/[\n.,;·()]+/).map(txt).filter(Boolean)
const ES_ARTE = /\b(estampad|stampad|bordad|bordar|logo|diseno|dtf|texto|letras|aplique)/

/** Las mangas, la capucha o las franjas de otro color que solo están escritas en el detalle. */
function piezasDelDetalle(detalle, color) {
  const p = segmentos(detalle).map((s) => {
    const l = llano(s)
    if (ES_ARTE.test(l) || !tieneColor(l) || /\bsin (capucha|mangas?)\b/.test(l)) return ''
    // «HOODIE GRIS CON NEGRO», «NEGRA con detalles en ROSADO»: el segundo color, sin decir la pieza.
    const c = leerColor(s)
    if (c?.color === color && tieneColor(c.resto) && /^\s*(con|y)\b/i.test(c.resto)) return c.resto
    if (!PIEZA.test(l.replace(/\bmangas? larga\b/, ''))) return ''
    const desde = s.slice(l.search(PIEZA))
    return tieneColor(desde) ? desde : s
  }).filter(Boolean)
  return [...new Set(p.map(llano))].map((k) => p.find((s) => llano(s) === k)).slice(0, 3).map((s) => recorte(s, 100)).join(', ')
}
/** ¿Las piezas ya nombran todo lo que sobraba del color? («con rojo» y «capucha roja») */
const yaDicho = (resto, piezas) => llano(resto).split(/[^a-z]+/).filter((w) => w.length > 3).every((w) => llano(piezas).includes(w.slice(0, -1)))

function cuerpoDelDetalle(detalle) {
  for (const s of segmentos(detalle)) {
    const i = llano(s).search(/\bcuerpo\b/)
    const r = i >= 0 && empiezaPorColor(txt(s.slice(i + 6)).replace(/^(en |de |color )+/i, ''))
    if (r) return r.color
  }
  return ''
}

// ─── Talla, tela y modelo ───────────────────────────────────────────────────

export const TALLAS_NINO = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '12', '14']
export const TALLAS_CORTE = [...TALLAS_NINO, '2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']

/** «8 (niño)», «NIÑO 10 AÑOS», «XXL» → la columna de la tabla. '' si no es UNA talla clara. */
export function leerTalla(talla) {
  const t = llano(txt(talla)).replace(/[()]/g, ' ').replace(/\b(nin[oa]s?|anos?|adulto|hombre|mujer|talla)\b/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase()
  const v = { XXS: '2XS', XXL: '2XL', XXXL: '3XL', XXXXL: '4XL' }[t] || t
  return TALLAS_CORTE.includes(v) ? v : ''
}

// Las telas de la casa (Rodrigo, 27-dic-2026). Nadie las escribe porque son las de siempre:
// fleece para hoodies y buzos, jersey para camisetas, drifit para todo lo sublimado (Ugly incluidos).
// Chaquetas, joggers y polos se hacen de varias: ahí queda la raya para llenarla a mano.
const FLEECE = 'Fleece perchado'
const telaDeLaCasa = (nombre, sublimada) => {
  if (sublimada) return 'Drifit'
  if (/\bpolo\b/.test(nombre)) return ''
  if (/^(zip )?(hoodie|buzo|buso|crewneck)s?\b/.test(nombre)) return FLEECE
  return /^(camisetas?|camseta|franela|crop ?top)\b/.test(nombre) ? 'Jersey' : ''
}
// La que esté ESCRITA en el pedido manda sobre la de la casa.
const TELAS = [[/\blicra algodon\b/, 'Licra algodón'], [/\blicra\b(?! algodon)/, 'Licra'], [/\bjersey\b/, 'Jersey'], [/\b(fleece|flece|fless|perchado)\b/, FLEECE],
  [/\bdr[iy][ -]?f[iy]y?t\b/, 'Drifit'], [/\bpique\b/, 'Piqué'], [/\bdurazno\b/, 'Durazno'], [/\b100 ?% algodon\b/, '100% algodón'], [/(?<!no en )\bpeluche\b/, 'Peluche'],
  [/\balaska\b/, 'Alaska'], [/\banti ?fluidos?\b/, 'Antifluido'], [/\bgabardina\b/, 'Gabardina'], [/\btela (de )?bandera\b/, 'Tela bandera']]
/** `nota` = lo que se sale de lo normal; es lo único que se repite en las viñetas. */
function telaDe(item, sublimada) {
  // La tela del forro, las mangas o los apliques no es la tela de la prenda.
  const t = [item.PRODUCTO_NOMBRE, item.COLOR, ...segmentos(item.DETALLE_PERSONALIZADO).filter((s) => !/\b(forro|foro|fooro|capucha|mangas?|franjas?|apliques?|rebs?)\b/.test(llano(s)))].map(llano).join(' | ')
  const escrita = TELAS.filter(([re]) => re.test(t)).map(([, n]) => n).join(' / ')
  const casa = telaDeLaCasa(llano(txt(item.PRODUCTO_NOMBRE)), sublimada)
  const tipo = /\bpremium\b/.test(t) ? 'premium' : /\bheavyweight\b/.test(t) ? 'heavyweight' : ''
  const tela = [escrita || casa, tipo].filter(Boolean).join(' ')
  return { tela: tela && tela[0].toUpperCase() + tela.slice(1), nota: [escrita !== casa && escrita.toLowerCase(), tipo].filter(Boolean).join(' ') }
}

const CORTES = [[/\bcuello en v\b/, 'cuello en V'], [/\bcuello redondo\b/, 'cuello redondo'], [/\bcuello tortuga\b/, 'cuello tortuga'],
  [/(?<!bolsillos )\bcon cierre\b/, 'con cierre'], [/\bsin cierre\b/, 'sin cierre'], [/\boversize\b/, 'oversize'], [/\bsin bolsillo\b/, 'sin bolsillo'], [/\bsin capucha\b/, 'sin capucha'],
  [/\bmangas? larga\b/, 'manga larga'], [/\blargo menos \d+ ?cm|\b\d+ ?cm menos de largo|\bmenos \d+ ?cm de largo/, null], [/\bmangas? talla \w+/, null]]
function corteDe(item, modelo) {
  const m0 = llano(modelo), d = llano(`${item.PRODUCTO_NOMBRE} | ${item.DETALLE_PERSONALIZADO || ''}`).replace(/\s+/g, ' ')
  // El buzo ya es de cuello redondo y sin capucha: decirlo partiría en dos filas la misma prenda.
  const deSiempre = /^(buzo|crewneck)\b/.test(m0) ? ['cuello redondo', 'sin capucha'] : []
  const n = CORTES.map(([re, dice]) => { const m = d.match(re); return m && !re.test(m0) && !deSiempre.includes(dice) ? dice || m[0].replace(/(\d) ?cm/, '$1 cm').replace(/talla \w+/, (x) => `talla ${x.slice(6).toUpperCase()}`) : '' })
  const quien = llano(item.TALLA).match(/\b(mujer|hombre)\b/)?.[0]
  return [...n, quien].filter(Boolean).join(', ')
}

const quitaTela = (s) => s.replace(/\b(premium|jersey|100 ?% algod[oó]n|licra algod[oó]n|licra|heavyweight)(?![a-záéíóúñ])/gi, ' ')
/** El nombre corto y, aparte, el diseño: «Ugly Sweater» + «Deadpool», «Hoodie Snoopy» + «Travel Club». */
export function leerModelo(nombre) {
  const n = txt(nombre).split(' · ')[0].replace(/\s*\([^)]*\)/g, '')
  if (/^ugly/i.test(n)) return { modelo: 'Ugly Sweater', diseno: recorte(txt(n.replace(/\b(ugly|sweaters?|navide[nñ]o|xmas)\b/gi, ' ')), 40) }
  const cita = n.match(/["“«]([^"”»]+)["”»]/)
  let base = cita ? n.slice(0, cita.index) : colorDelNombre(n)?.sinColor || n
  base = quitaTela(base.replace(/(\S)['’]s\b/g, '$1')).replace(/\b(navidad|navide[nñ][oa]|personalizad[oa]s?( bordad[oa]s?)?|varios colores)\b/gi, ' ').replace(/[\s–—-]+$/, '')
  return { modelo: recorte(frase(base), 48) || recorte(frase(n), 48) || 'Prenda sin nombre', diseno: cita ? recorte(cita[1], 40) : '' }
}

// ─── El resumen ─────────────────────────────────────────────────────────────

const ES_ENVIO = /^(costo de )?envio\b/
const APARTE = /^(gorr[ao]s?|bolsos?|tote|(media )?plancha|nombres?|estampados?|bordados?|parches?|stickers?|tazas?|llaveros?)\b/
const terminada = (item) => { const s = txt(item.SUBESTADO).toUpperCase(); return !!s && s.split('|').every((x) => x.split(':').pop() === 'LISTO') }

/** Una prenda del pedido, leída. `motivo` = por qué NO se corta todavía. */
export function leerPrenda(item, pedidoId) {
  const { modelo, diseno } = leerModelo(item.PRODUCTO_NOMBRE)
  const nombre = llano(item.PRODUCTO_NOMBRE), detalle = llano(item.DETALLE_PERSONALIZADO), escrito = txt(item.COLOR)
  const p = { pedido: pedidoId, modelo, diseno, tela: '', nota: '', corte: corteDe(item, modelo), n: cantidadDe(item), talla: leerTalla(item.TALLA), color: '', extra: '', motivo: '' }

  const leido = leerColor(escrito), cuerpo = cuerpoDelDetalle(item.DETALLE_PERSONALIZADO)
  if (/^ugly/.test(nombre)) p.color = SUBLIMACION
  // Solo sublimación: la tela se imprime, así que «rojo y azul» es el dibujo, no la tela.
  else if (/^\s*SUBLIMACION\s*$/i.test(item.AREA || '')) { p.color = SUBLIMACION; if (tieneColor(escrito)) p.extra = `colores: ${recorte(escrito, 60)}` }
  else {
    const c = leido || (cuerpo && { color: cuerpo, resto: '' }) || (/\b(pendiente|por (confirmar|definir))\b/.test(llano(escrito)) ? null : colorDelNombre(item.PRODUCTO_NOMBRE))
    if (c) {
      // «Blanco con azul» y en el detalle «CUERPO AZUL ELECTRICO»: manda el cuerpo, y se dice.
      const otro = cuerpo && !llano(cuerpo).startsWith(llano(c.color)) && !llano(c.color).startsWith(llano(cuerpo))
      p.color = otro ? cuerpo : c.color
      const piezas = PIEZA.test(llano(c.resto)) ? '' : piezasDelDetalle(item.DETALLE_PERSONALIZADO, p.color)
      p.extra = [c.resto && !(piezas && yaDicho(c.resto, piezas)) ? recorte(c.resto, 100) : '', piezas].filter(Boolean).join(', ')
      if (otro) p.extra = [p.extra, `el pedido dice «${recorte(escrito, 40)}»`].filter(Boolean).join(', ')
    } else if (/SUBLIMACION/i.test(item.AREA || '') || /^sublimad/.test(llano(escrito))) p.color = SUBLIMACION
  }

  Object.assign(p, telaDe(item, p.color === SUBLIMACION))

  const motivos = []
  if (!p.color) motivos.push(escrito && !/^(n\/?a|s\/na|-|\d+)$/i.test(escrito) ? `el color dice «${recorte(escrito, 60)}»` : 'falta el color')
  if (!p.talla) motivos.push(txt(item.TALLA) ? `la talla dice «${recorte(item.TALLA, 30)}»` : 'falta la talla')
  else if (/\btallas? (por|pendientes?)\b|confirmar (la |las )?tallas?/.test(detalle)) motivos.push('la talla está por confirmar')
  else {
    // «Talla 14 niña» en el detalle y 12 en la casilla: no se puede saber cuál vale.
    const otras = [...detalle.matchAll(/(?<!mangas? )\btalla:? (?:nin[oa] )?(\d{1,2}|[2-4]?x{0,3}[sml])\b/g)].map((m) => leerTalla(m[1])).filter(Boolean)
    if (new Set(otras).size === 1 && otras[0] !== p.talla) motivos.push(`la casilla dice talla ${p.talla} y el detalle talla ${otras[0]}`)
  }
  if (/\bstock\b|ya entregad|no producir/.test(`${detalle} ${llano(escrito)}`)) motivos.push('el pedido habla de stock o entrega')
  p.motivo = motivos.join(' y ')
  return p
}

const suma = (l) => l.reduce((s, x) => s + x.n, 0)
const agrupa = (l, k) => { const m = new Map(); l.forEach((x) => { const c = k(x); m.set(c, [...(m.get(c) || []), x]) }); return [...m.values()] }
const porTalla = (l) => Object.fromEntries(TALLAS_CORTE.map((t) => [t, suma(l.filter((x) => x.talla === t))]).filter(([, n]) => n))

const PLURAL = { hoodie: 'Hoodies', buzo: 'Buzos', chaqueta: 'Chaquetas', camiseta: 'Camisetas', chompa: 'Chompas', jogger: 'Joggers', conjunto: 'Conjuntos', franela: 'Franelas', jacket: 'Jackets', chaleco: 'Chalecos' }
export const plural = (modelo, n) => (n === 1 ? modelo : modelo.replace(/^\S+/, (w) => PLURAL[w.toLowerCase()] || w).replace(/^Ugly Sweater$/, 'Ugly Sweaters'))

/** Todo lo que lleva la hoja. `total` = para cortar + por revisar; lo demás va en renglones aparte. */
export function resumenCorte(pedidos) {
  const prendas = [], aparte = [], hechas = [], incluidos = []
  for (const p of pedidos || []) {
    let n = 0
    for (const item of p.items || []) {
      const nombre = llano(txt(item.PRODUCTO_NOMBRE))
      // ☠️ Aquí llegan en MAYÚSCULAS; esas dos funciones leen `subestado`.
      const estado = { subestado: item.SUBESTADO }
      if (!seImprime(estado) || ES_ENVIO.test(nombre)) continue
      const dice = `${cantidadDe(item)} ${recorte(frase(item.PRODUCTO_NOMBRE), 45)} (${p.PEDIDO_ID})`
      if (entregadaEnTienda(estado) || terminada(item)) { hechas.push(dice); continue }
      if (APARTE.test(nombre)) { aparte.push(dice); continue }
      const x = leerPrenda(item, p.PEDIDO_ID)
      prendas.push(x); n += x.n
    }
    incluidos.push(`${String(p.PEDIDO_ID).split('-').pop()} (${n})`)
  }
  const cortar = prendas.filter((x) => !x.motivo), revisar = prendas.filter((x) => x.motivo)
  const colores = agrupa(cortar, (x) => x.color).map((l) => ({
    color: l[0].color, total: suma(l), tallas: porTalla(l),
    filas: agrupa(l, (x) => llano([x.modelo, x.tela, x.corte, x.extra].join('|'))).map((f) => ({
      modelo: f[0].modelo, tela: f[0].tela, corte: f[0].corte, extra: f[0].extra, total: suma(f), tallas: porTalla(f),
      pedidos: [...new Set(f.map((x) => String(x.pedido).split('-').pop()))],
    })).sort((a, b) => b.total - a.total),
  })).sort((a, b) => (a.color === SUBLIMACION) - (b.color === SUBLIMACION) || b.total - a.total || a.color.localeCompare(b.color))
  const modelos = agrupa(prendas, (x) => llano(`${x.modelo}|${x.nota}`)).map((l) => ({
    n: suma(l), nombre: plural(l[0].modelo, suma(l)) + (l[0].nota ? ` ${l[0].nota}` : ''),
    disenos: agrupa(l.filter((x) => x.diseno), (x) => llano(x.diseno)).map((d) => `${suma(d) > 1 ? `${suma(d)} ` : ''}${d[0].diseno}`),
  })).sort((a, b) => b.n - a.n)
  return {
    total: suma(prendas), porCortar: suma(cortar), porRevisar: suma(revisar), tallas: porTalla(cortar), colores, modelos, revisar, aparte, hechas, incluidos,
    reimpresos: (pedidos || []).filter((p) => p.FECHA_IMPRESION_PRODUCCION).map((p) => p.PEDIDO_ID),
  }
}

// ─── Hojas ──────────────────────────────────────────────────────────────────

/**
 * Reparte los colores en hojas con las alturas YA medidas. Un color va entero en una hoja;
 * solo se parte si él solo no entra en una hoja vacía. `cola` son los renglones del final.
 * @returns {{colores:{i:number,desde:number,hasta:number}[], cola:number[]}[]}
 */
export function paginarCorte({ alto, cabecera, resumen, tabla, totales, colores, cola }) {
  const hojas = [{ colores: [], cola: [] }]
  let y = cabecera + resumen
  const hoja = () => hojas[hojas.length - 1]
  const nueva = () => { hojas.push({ colores: [], cola: [] }); y = cabecera }
  const cabe = (h) => y + (hoja().colores.length ? 0 : tabla) + h + totales <= alto
  const pon = (i, desde, hasta, h) => { if (!hoja().colores.length) y += tabla; hoja().colores.push({ i, desde, hasta }); y += h }
  const enVacia = alto - cabecera - tabla - totales
  colores.forEach((filas, i) => {
    const h = filas.reduce((a, b) => a + b, 0)
    if (cabe(h)) return pon(i, 0, filas.length, h)
    if (h <= enVacia) { nueva(); return pon(i, 0, filas.length, h) }
    let desde = 0
    while (desde < filas.length) {
      if (!cabe(filas[desde]) && (hoja().colores.length || hojas.length === 1)) nueva()
      let hasta = desde + 1, suyo = filas[desde]
      while (hasta < filas.length && cabe(suyo + filas[hasta])) suyo += filas[hasta++]
      pon(i, desde, hasta, suyo)
      desde = hasta
    }
  })
  if (hoja().colores.length) y += totales
  cola.forEach((h, i) => { if (y + h > alto && (hoja().colores.length || hoja().cola.length)) nueva(); hoja().cola.push(i); y += h })
  return hojas
}
