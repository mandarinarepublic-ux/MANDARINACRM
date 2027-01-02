// lib/hojasPedido.js — Las tres hojas del pedido (26-dic-2026). Regla pura, sin
// navegador ni base, para poder probarla sola.
//
//   · CLIENTE     virtual, fotos 9:16 para el celular (components/pedido/HojaCliente.js)
//   · DESPACHO    impresa: arriba la etiqueta del paquete, abajo la lista para armar
//                 la funda (components/pedido/HojaDespacho.js)
//   · CONFECCIÓN  impresa: corte y costura (components/pedido/PdfPedido.js)
//
// Antes la hoja de agradecimiento hacía de foto para el cliente Y de guía del
// paquete Y de lista de despacho, y no servía bien para ninguna de las tres.
import { direccionSinCiudad, lineasDeTexto } from './direccionPedido.js'
import { direccionSinUrl, linkGoogleMaps } from './ubicacionMapa.js'
import { textoStickers } from './sticker.js'
import { fotoPrincipal } from './imagenes.js'
import { entregadaEnTienda } from './prenda-se-fabrica.js'

const txt = (v) => String(v ?? '').replace(/\s+/g, ' ').trim()
const clave = (v) => txt(v).toLowerCase()
export const cantidadDe = (item) => Math.max(1, parseInt(item?.CANTIDAD, 10) || 1)

/**
 * Las prendas de verdad: IND cobra el envío como una línea más («ENVIO», $3,50) y
 * eso no es una prenda que el cliente revise ni que vaya en la funda.
 */
export function prendasDe(items) {
  const lista = items || []
  const sin = lista.filter((i) => !/^\s*(costo\s+de\s+)?env[ií]o\b/i.test(String(i?.PRODUCTO_NOMBRE ?? '')))
  return sin.length ? sin : lista
}

export const unidadesDe = (items) => (items || []).reduce((s, i) => s + cantidadDe(i), 0)

/** Corta en el último espacio antes del tope y pone «…». Nunca a media palabra. */
export function recorte(texto, max) {
  const t = txt(texto)
  if (t.length <= max) return t
  const corte = t.slice(0, max - 1)
  const e = corte.lastIndexOf(' ')
  // Un paréntesis que quedaría abierto se va entero: «Clásico (Xmas…» → «Clásico…».
  const base = (e > max * 0.6 ? corte.slice(0, e) : corte).replace(/(.{8,}?)\s*\([^)]*$/, '$1')
  return `${base.replace(/[\s,;:·(-]+$/, '')}…`
}

/** «NEGRO CON ROJO» → «Negro con rojo». */
export const frase = (v) => {
  const t = txt(v)
  // Solo lo que vino en mayúsculas («PREMiUM» también): «Ugly Deadpool Xmas» se queda como está.
  const mayus = (t.match(/[A-ZÁÉÍÓÚÑ]/g) || []).length, minus = (t.match(/[a-záéíóúñ]/g) || []).length
  const b = mayus > minus ? t.toLowerCase() : t
  return b ? b[0].toUpperCase() + b.slice(1) : ''
}

/** «1. ANA PÉREZ» → «1. Ana Pérez»: suele ser el nombre de una persona. */
const propio = (t) => (t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s(.])([a-záéíóúñ])/g, (_, a, b) => a + b.toUpperCase()) : t)

// ─── Instrucciones para fábrica y despacho ──────────────────────────────────

/** Tope de la casilla. Va en letra grande en el papel: más largo no se lee. */
export const MAX_INSTRUCCIONES = 200

/** Lo que se guarda: sin espacios de sobra y con el tope puesto. */
export function limpiarInstrucciones(texto) {
  return String(texto ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n').trim().slice(0, MAX_INSTRUCCIONES).trim()
}

// ─── Color sin definir ──────────────────────────────────────────────────────

const PENDIENTE = /\b(pendientes?|por (confirmar|definir))\b/i

/** Las prendas cuyo color quedó «Pendiente»: el cliente no puede revisar un color que no está. */
export const coloresPendientes = (items) => (items || []).filter((i) => PENDIENTE.test(String(i?.COLOR ?? i?.color ?? '')))

/** El aviso para el vendedor, o '' si no hay nada pendiente. */
export function avisoColorPendiente(items) {
  const p = coloresPendientes(items)
  if (!p.length) return ''
  const n = [...new Set(p.map((i) => recorte(i.PRODUCTO_NOMBRE ?? i.productoNombre ?? i.nombre ?? 'prenda', 40)))]
  const lista = n.slice(0, 3).join(', ') + (n.length > 3 ? ` y ${n.length - 3} más` : '')
  return `${p.length === 1 ? 'Hay 1 prenda' : `Hay ${p.length} prendas`} con el color «Pendiente»: ${lista}`
}

// ─── Dirección ──────────────────────────────────────────────────────────────

// La dirección la puede escribir el cliente desde la web, y este enlace termina en un
// QR impreso: el dominio se compara entero con la lista, no «que empiece parecido».
// La ruta también: google.com/url?q=… lleva a cualquier página.
const HOSTS_MAPA = new Set(['maps.google.com', 'maps.google.com.ec'])
const HOSTS_CON_RUTA = new Set(['goo.gl', 'google.com', 'www.google.com', 'google.com.ec', 'www.google.com.ec'])
const MAX_DIRECCION = 1000

function urlMapa(cruda) {
  try {
    const u = new URL(cruda.replace(/[.,;]$/, ''))
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return ''
    if (u.href.length > 500) return ''   // más largo no cabe en un QR que se pueda leer impreso
    const rutaMapa = /^\/maps(\/|$)/.test(u.pathname)
    const ok = u.hostname === 'maps.app.goo.gl' ? /^\/[\w-]+\/?$/.test(u.pathname)
      : HOSTS_MAPA.has(u.hostname) ? rutaMapa || u.pathname === '/'
      : HOSTS_CON_RUTA.has(u.hostname) && rutaMapa
    return ok ? u.href : ''
  } catch { return '' }
}

const direccionCruda = (pedido) => String(pedido?.DIRECCION_TEXTO || pedido?.DIRECCION_PEDIDO || '')
  .slice(0, MAX_DIRECCION).replace(/[ \t]+/g, ' ')
const TROZO_ENLACE = / ?(?:[(·] ?)?(?:(?:ubicaci[oó]n|google maps|maps?|mapa|link) ?)?(?:: ?)?(https?:\/\/[^\s)]+)\)?/gi
const sinEnlaceMapa = (t) => t.replace(TROZO_ENLACE, (todo, url) => (urlMapa(url) ? '' : todo))

/** El enlace del mapa: el del punto marcado o, si no hay, el que esté escrito en la dirección. */
export function enlaceMapa(pedido) {
  const punto = linkGoogleMaps(pedido?.LATITUD, pedido?.LONGITUD)
  if (punto) return punto
  for (const u of direccionCruda(pedido).match(/https?:\/\/[^\s)]+/gi) || []) {
    const ok = urlMapa(u)
    if (ok) return ok
  }
  return ''
}

const sinY = (s) => txt(s).replace(/\s+(y|&)$/i, '').replace(/^(-|\.|s\/n)$/i, '')

/**
 * La dirección en pocas líneas, sin el enlace del mapa (ese va como QR). La
 * plantilla «Calle principal / Calle secundaria / Lugar de referencia» se junta en
 * «A y B» + «Ref: C». Lo que no calza con la plantilla queda tal cual: nunca se
 * pierde texto.
 */
export function direccionCorta(pedido) {
  const cruda = direccionSinCiudad(direccionSinUrl(direccionCruda(pedido)))
  const lineas = lineasDeTexto(sinEnlaceMapa(cruda)).map(txt).filter(Boolean)
  let a = '', b = '', ref = ''
  const otras = []
  for (const l of lineas) {
    const m = l.match(/^(calle principal|calle secundaria|lugar de referencia)\s*:\s*(.*)$/i)
    if (!m) { otras.push(l); continue }
    const v = sinY(m[2])
    if (/principal/i.test(m[1])) a = a ? `${a}, ${v}` : v
    else if (/secundaria/i.test(m[1])) b = b ? `${b}, ${v}` : v
    else ref = ref ? `${ref}, ${v}` : v
  }
  return [[a, b].filter(Boolean).join(' y '), ...otras, ref && `Ref: ${ref}`].filter(Boolean).join('\n')
}

const LUGAR = '(?:tienda|local|sucursal|sede)'
const RETIRO = [
  new RegExp(`\\bretir(?:a|o|an|ar|ado)\\b\\s*(?:en\\s+)?(?:el\\s+|la\\s+|nuestra\\s+)?${LUGAR}\\b`, 'i'),
  /\b(?:s\wc|sucursal|local|tienda)[\s.:]*manda[rt]/i,   // «SUC.MANDARINA R.», «Syc.Mandarona»
  /\blocal\s+ind\b/i,
  /\bstock\s+retirado\b/i,
  /\bentregado\s+(?:en\s+)?sucursal\b/i,
]
const RETIRO_FABRICA = /\bretir(a|o|an|ar|ado)\b\s*(en\s+)?(la\s+)?f[aá]brica\b/i

const textoDireccion = (pedido) => String(pedido?.DIRECCION_TEXTO || pedido?.DIRECCION_PEDIDO || '')

/**
 * ¿Se retira? 'TIENDA', 'FABRICA' o ''. El botón RETIRO EN TIENDA pone siempre el
 * mismo texto, pero la mayoría lo escribe a mano («RETIRA LOCAL», «Suc.Mandarina R»).
 * «RETIRA EN SERVIENTREGA» no cuenta: ese paquete sí viaja.
 */
export function retiroDe(pedido) {
  const t = textoDireccion(pedido)
  if (RETIRO_FABRICA.test(t)) return 'FABRICA'
  return RETIRO.some((r) => r.test(t)) ? 'TIENDA' : ''
}

// Lo que no agrega nada a «RETIRA EN TIENDA».
const YA_DICHO = [
  new RegExp(`(?:\\*?\\s*para\\s+)?\\bretir(?:a|o|an|ar|ado)\\b\\s*(?:en\\s+|de\\s+)?(?:el\\s+|la\\s+)?${LUGAR}\\b(?:\\s+(?:mandarina(?:\\s+republic)?|ind(?:\\s+store)?))?(?:\\s+quito)?`, 'gi'),
  /\b(?:stock\s+retirado|entregado\s+(?:en\s+)?sucursal)\b/gi,
  /\b(?:s\wc\w{0,2}|sucursal|local|tienda)[\s.:]*manda[rt]\w*(?:[\s.]*r(?:epublic)?\b\.?)?/gi,
  /\blocal\s+ind(?:\s+store)?(?:\s+quito)?\b/gi,
  /\b(?:av(?:enida|\.)?\s*)?6\s+de\s+diciembre(?:\s*(?:y\s*)?mercurio)?\b/gi,
]

/** Lo que el vendedor anotó además de «retira en tienda» (día, hora, quién va), o ''. */
export function detalleRetiro(pedido) {
  const t = YA_DICHO.reduce((s, r) => s.replace(r, ' '), direccionCorta(pedido))
  return t.split('\n')
    .map((l) => txt(l.replace(/\(\s*\)/g, ' ')).replace(/^[\s:·,.*—-]+|[\s:·,*—-]+$/g, ''))
    .map((l) => l.replace(/^(?:quito\s*:?\s*)+/i, ''))
    .filter((l) => l && !/^(?:retir\w*|quito|mercurio|n\/a|ref:?|y)[\s.]*$/i.test(l))
    .join('\n')
}

/**
 * ¿Retira en OTRO sitio («RETIRO EN TIENDA Ibarra, Av. Bolívar»)? Ahí no se le
 * puede decir al cliente que vaya a la 6 de Diciembre: vale lo escrito.
 */
export function retiraEnOtroLugar(pedido) {
  return !/6\s+de\s+diciembre/i.test(textoDireccion(pedido))
    && /\b(?:av|avenida|calle|ibarra|granados|cumbay[aá]|guayaquil|ambato|cuenca)\b/i.test(detalleRetiro(pedido))
}

// ─── El pago ────────────────────────────────────────────────────────────────

/** La misma cuenta para las tres hojas: PAGADO o saldo de centavos = pagado. */
export function pagoDe(pedido) {
  const envio = parseFloat(pedido?.VALOR_ENVIO || 0) || 0
  const total = (parseFloat(pedido?.MONTO_TOTAL || 0) || 0) + envio
  const abono = parseFloat(pedido?.MONTO_ABONADO || 0) || 0
  const saldo = Math.max(0, total - abono)
  const pagado = pedido?.ESTADO_PAGO === 'PAGADO' || saldo < 0.01
  return { total, envio, abono, saldo: pagado ? 0 : saldo, pagado }
}

export const plata = (n) => `$${(Number(n) || 0).toFixed(2).replace('.', ',')}`

// ─── Las fotos del CLIENTE ──────────────────────────────────────────────────

/** Ancho y alto de cada foto, en px. Se captura al doble: 1080×1920, una historia. */
export const FOTO_CLIENTE = { ancho: 540, alto: 960 }

const TALLAS = ['XXS', '2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', 'XXXL', '4XL']
const ordenTalla = (t) => {
  const i = TALLAS.indexOf(txt(t).toUpperCase())
  // Las de niño («8», «10 años») van después, por número.
  return i >= 0 ? i : 100 + (parseInt(txt(t).match(/\d+/)?.[0], 10) || 99)
}

/** Dos líneas idénticas son la misma prenda: se muestra una vez, con «x2». */
export function juntarIguales(items) {
  const m = new Map()
  for (const i of items || []) {
    const k = [i.PRODUCTO_NOMBRE, i.COLOR, i.TALLA, i.DETALLE_PERSONALIZADO, fotoPrincipal(i)].map(clave).join('|')
    const previo = m.get(k)
    if (previo) previo.CANTIDAD = cantidadDe(previo) + cantidadDe(i)
    else m.set(k, { ...i, CANTIDAD: cantidadDe(i) })
  }
  return [...m.values()]
}

/**
 * Cómo llamar a cada prenda. Si el nombre se repite («HOODIE» seis veces) no dice
 * cuál es cuál: ahí manda el detalle, que es lo que las distingue.
 */
export function nombresDe(items) {
  const lista = items || []
  return lista.map((i) => {
    const nombre = txt(i.PRODUCTO_NOMBRE) || 'Prenda'
    const detalle = txt(i.DETALLE_PERSONALIZADO)
    const repetido = lista.some((o) => o !== i && clave(o.PRODUCTO_NOMBRE) === clave(nombre)
      && clave(o.DETALLE_PERSONALIZADO) !== clave(detalle))
    // Solo si el detalle empieza con quién o qué es («1. JUAN PÉREZ - Hoodie rojo…»). El
    // de fábrica («CONFECCIÓN BUZO ESTAMPADO FRENTE») no es un nombre para el cliente.
    return repetido && / - /.test(detalle) ? { nombre: propio(txt(detalle.split(' - ')[0])), repetido } : { nombre, repetido }
  })
}

/** El mismo diseño en varios colores y tallas: [{ color, total, tallas:[{talla,n}] }]. */
export function porColor(items) {
  const g = new Map()
  for (const i of items || []) {
    // «Gris  jaspeado» y «GRIS JASPEADO.» son el mismo color.
    const k = clave(i.COLOR).replace(/[^a-zñáéíóúü]/g, '')
    if (!g.has(k)) g.set(k, { color: frase(i.COLOR) || 'Sin color', total: 0, t: new Map() })
    const c = g.get(k), n = cantidadDe(i), talla = txt(i.TALLA) || 'Sin talla'
    c.total += n
    c.t.set(talla, (c.t.get(talla) || 0) + n)
  }
  return [...g.values()].map(({ color, total, t }) => ({
    color, total,
    tallas: [...t].map(([talla, n]) => ({ talla, n })).sort((a, b) => ordenTalla(a.talla) - ordenTalla(b.talla)),
  }))
}

// ¿La foto agrupada cabe en 960 px? Si no, se va a la cuadrícula de siempre.
function altoAgrupada(grupos) {
  return grupos.reduce((s, g) => {
    let filas = 1, x = 0
    for (const { talla, n } of g.tallas) {
      const w = `${talla} x${n}`.length * 11 + 28
      if (x + w > 484) { filas++; x = 0 }
      x += w
    }
    return s + 56 + filas * 44
  }, 62 + 28 + 300)
}

/**
 * Qué fotos recibe el cliente, según cuántos DISEÑOS (no unidades) tiene:
 *   1        una foto, con el detalle
 *   2 a 3    una foto, las prendas en fila
 *   4 a 6    resumen + cuadrícula de 2 columnas
 *   7 o más  resumen + cuadrículas de 3 columnas, 12 por foto
 *   7 o más con la MISMA foto: resumen + una foto agrupada por color y talla
 */
export function fotosCliente(items) {
  const lista = juntarIguales(prendasDe(items))
  const nombres = nombresDe(lista)
  const prendas = lista.map((item, i) => ({ item, nombre: nombres[i].nombre }))
  const u = prendas.length
  const resumen = (modo) => ({ tipo: 'resumen', modo, prendas })
  if (u === 0) return [resumen('vacio')]
  if (u === 1) return [resumen('detalle')]
  if (u <= 3) return [resumen('fila')]

  const fotos = new Set(lista.map((i) => fotoPrincipal(i)))
  if (u > 6 && fotos.size === 1 && !fotos.has('')) {
    // Si el nombre o el detalle cambian (un nombre bordado por prenda), agrupar los escondería.
    const mismo = new Set(lista.map((i) => `${clave(i.PRODUCTO_NOMBRE)}|${clave(i.DETALLE_PERSONALIZADO)}`)).size === 1
    const grupos = porColor(lista)
    if (mismo && altoAgrupada(grupos) <= FOTO_CLIENTE.alto) {
      return [resumen('aparte'), { tipo: 'agrupada', item: lista[0], nombre: txt(lista[0].PRODUCTO_NOMBRE), grupos }]
    }
  }

  const columnas = u > 6 ? 3 : 2
  const porFoto = columnas === 3 ? 12 : 6
  const paginas = [resumen('aparte')]
  for (let i = 0; i < u; i += porFoto) {
    paginas.push({ tipo: 'cuadricula', columnas, prendas: prendas.slice(i, i + porFoto), k: i / porFoto + 1, n: Math.ceil(u / porFoto) })
  }
  return paginas
}

/** En qué paso va: 0 recibido, 1 en producción, 2 enviado o listo para retirar. */
export function pasoDe(pedido) {
  const e = String(pedido?.ESTADO_PEDIDO || '').toUpperCase()
  if (e === 'COMPLETADO' || e === 'ENTREGADO') return 2
  return e === 'DESPACHO' || pedido?.FECHA_IMPRESION_PRODUCCION ? 1 : 0
}

// ─── La hoja de DESPACHO ────────────────────────────────────────────────────

/** Renglones que ocupa un texto, partiendo por palabras. `em` = ancho medio de letra. */
export function renglones(texto, anchoPx, letraPx, em = 0.58) {
  const max = Math.max(1, Math.floor(anchoPx / (letraPx * em)))
  return lineasDeTexto(texto).reduce((total, linea) => {
    let filas = 1, x = 0
    for (const p of linea.split(' ')) {
      if (x && x + 1 + p.length > max) { filas++; x = 0 }
      x += (x ? 1 : 0) + p.length
      while (x > max) { filas++; x -= max }
    }
    return total + filas
  }, 0)
}

export const MITAD_DESPACHO = 561   // la A4 mide 1123: aquí se corta o se dobla

/**
 * Los tamaños de letra de la etiqueta. El recuadro es fijo (media hoja): si la
 * dirección es larga primero se achica la franja de la promoción y después la letra
 * de la dirección. La dirección nunca se corta.
 */
export function medidaEtiqueta({ nombre, direccion, hayMapa, promo = true }) {
  const n = txt(nombre).toUpperCase()
  const nombrePx = [40, 34, 28, 24].find((p) => renglones(n, 698, p, 0.7) <= (p >= 34 ? 1 : 2)) || 22
  const altoNombre = renglones(n, 698, nombrePx, 0.7) * nombrePx * 1.1
  const ancho = hayMapa ? 540 : 698
  const libre = (franja) => MITAD_DESPACHO - 60 - 46 - 26 - altoNombre - 14 - 62 - 66 - 24 - franja
  const cabe = (px, franja) => renglones(direccion, ancho, px) * px * 1.32 <= libre(franja)
  const letras = hayMapa ? [22, 20] : [26, 22, 20]
  if (!promo) return { nombrePx, dirPx: [...letras, 18, 16, 14].find((p) => cabe(p, 0)) || 12, franja: '' }
  const normal = letras.find((p) => cabe(p, 96))
  if (normal) return { nombrePx, dirPx: normal, franja: 'normal' }
  return { nombrePx, dirPx: [20, 18, 16, 14].find((p) => cabe(p, 64)) || 12, franja: 'chica' }
}

/** Una línea de la lista de la funda, ya recortada, con el alto que ocupa. */
export function lineaFunda(item, repetido) {
  const nombre = recorte(item.PRODUCTO_NOMBRE || 'Prenda', 62)
  const color = recorte([txt(item.COLOR), txt(item.AREA)].filter(Boolean).join(' · '), 58)
  const detalle = repetido ? recorte(item.DETALLE_PERSONALIZADO, 88) : ''
  const alto = renglones(nombre, 168, 12, 0.68) * 14.4 + (color ? renglones(color, 168, 10, 0.62) * 13 : 0)
    + (detalle ? renglones(detalle, 168, 10, 0.54) * 12.5 + 3 : 0)
  const yaSalio = entregadaEnTienda({ subestado: item.SUBESTADO })
  const sticker = textoStickers(item.STICKERS)
  const altoSticker = sticker ? renglones(sticker, 168, 10, 0.68) * 13 : 0
  return { item, nombre, color, detalle, sticker, yaSalio, alto: Math.max(66, Math.ceil(alto + altoSticker) + (yaSalio ? 13 : 0)) + 19 }
}

/**
 * Reparte la lista de la funda en hojas de 2 columnas: la primera comparte papel
 * con la etiqueta, las demás usan la hoja entera.
 */
export function paginarDespacho(items, instrucciones = '') {
  const lista = prendasDe(items)
  const rep = nombresDe(lista)
  const lineas = lista.map((i, k) => lineaFunda(i, rep[k].repetido))
  const ins = limpiarInstrucciones(instrucciones)
  const altoIns = ins ? 50 + renglones(ins, 664, 16, 0.6) * 22 : 0
  let queda = 1123 - MITAD_DESPACHO - 14 - 32 - 52 - 30 - 20 - altoIns
  const hojas = []
  let hoja = [], offset = 0
  for (let i = 0; i < lineas.length; i += 2) {
    const fila = lineas.slice(i, i + 2)
    const alto = Math.max(...fila.map((l) => l.alto)) + 8
    if (hoja.length && alto > queda) {
      hojas.push({ lineas: hoja, offset })
      offset += hoja.length
      hoja = []
      queda = 1123 - 28 - 34 - 30 - 40
    }
    hoja.push(...fila)
    queda -= alto
  }
  if (hoja.length || !hojas.length) hojas.push({ lineas: hoja, offset })
  return hojas
}
