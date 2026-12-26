// lib/ubicacionMapa.js — La ubicación que se marca en el mapa (25-dic-2026).
//
// Regla pura, sin navegador: el link a Google Maps, y cómo se convierte lo que
// contesta Google en ciudad + calle principal + calle secundaria.
//
// El link y el QR salen de las COORDENADAS, nunca del texto: el texto lo corrige
// el vendedor a mano y Google no siempre conoce la calle.

/** Coordenada válida o null. `''` y null NO son 0. */
function num(v) {
  if (v === null || v === undefined || String(v).trim() === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** { lat, lng } si el par sirve; null si falta alguno, está fuera de rango o es 0,0. */
export function puntoValido(lat, lng) {
  const a = num(lat), b = num(lng)
  if (a === null || b === null) return null
  if (Math.abs(a) > 90 || Math.abs(b) > 180) return null
  if (a === 0 && b === 0) return null
  return { lat: a, lng: b }
}

/** El link al punto exacto, o '' si no hay punto. 6 decimales = ~10 cm. */
export function linkGoogleMaps(lat, lng) {
  const p = puntoValido(lat, lng)
  return p ? `https://maps.google.com/?q=${p.lat.toFixed(6)},${p.lng.toFixed(6)}` : ''
}

const SIN_NOMBRE = /^(unnamed road|(\S+ )?sin nombre)$/i
const limpio = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
// Hay fichas de lugares mal escritas en Google: «El Comercio &», «6 de Diciembre y y».
const sinCabos = (s) => limpio(limpio(s).replace(/^(?:(?:y|&)(?:\s+|$))+/i, '').replace(/(?:\s+(?:y|&))+$/i, ''))
const clave = (s) => limpio(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Google usa dos formas según la API: Geocoder (long_name) y Places nueva (longText).
const nombreDe = (c) => sinCabos(c?.long_name ?? c?.longText)

function componente(resultados, tipo) {
  for (const r of resultados) {
    const c = (r?.address_components || r?.addressComponents || []).find(x => (x?.types || []).includes(tipo))
    const n = nombreDe(c)
    if (n && !SIN_NOMBRE.test(n)) return n
  }
  return ''
}

const partirCruce = (t) => sinCabos(t).split(/\s+(?:y|&)\s+/i).map(sinCabos).filter(Boolean)

/** La otra calle del cruce, solo si una de las dos ES la principal. */
function otraCalle(cruce, principal) {
  const partes = partirCruce(cruce)
  if (partes.length !== 2) return ''
  const [a, b] = partes.map(clave)
  const p = clave(principal)
  if (a === p) return partes[1]
  if (b === p) return partes[0]
  return ''
}

/**
 * De lo que contesta Google a los campos del formulario. Acepta la lista del
 * Geocoder o [place] de Places. Lo que Google no sabe queda '' — nunca se inventa.
 */
export function partesDeGoogle(resultados) {
  const lista = (Array.isArray(resultados) ? resultados : [resultados]).filter(Boolean)
  const ciudad = componente(lista, 'locality')
    || componente(lista, 'administrative_area_level_2')
    || componente(lista, 'administrative_area_level_3')
  const calle = componente(lista, 'route')
  if (!calle) {
    // Una esquina elegida en el buscador llega sin calle, solo con el cruce entero.
    const cruce = partirCruce(componente(lista, 'intersection')).filter(c => !SIN_NOMBRE.test(c))
    return { ciudad, principal: cruce[0] || '', secundaria: cruce[1] || '' }
  }

  // El número solo vale si viene en el MISMO resultado que la calle.
  const conCalle = lista.find(r => componente([r], 'route') === calle)
  const numero = componente([conCalle], 'street_number')
  const principal = numero && !/^s\/?n$/i.test(numero) ? `${calle} ${numero}` : calle

  let secundaria = ''
  for (const r of lista) {
    secundaria = otraCalle(componente([r], 'intersection'), calle)
    if (secundaria) break
  }
  if (!secundaria && partirCruce(calle).length === 1) {
    // «Av. Amazonas N34-451 y Av. Atahualpa, Quito…»: el cruce va en el texto.
    const texto = limpio(conCalle?.formatted_address ?? conCalle?.formattedAddress).split(',')[0]
    const partes = partirCruce(texto)
    if (partes.length === 2) secundaria = partes[1]
    // «Policentro y Av del Periodista 97»: el número ya va en la principal.
    if (numero && secundaria.endsWith(` ${numero}`)) secundaria = secundaria.slice(0, -numero.length - 1)
  }
  return { ciudad, principal, secundaria }
}

const ETIQUETAS = { principal: 'Calle principal', secundaria: 'Calle secundaria', referencia: 'Lugar de referencia' }
const esLinea = (l, et) => l.trim().toLowerCase().startsWith(`${et.toLowerCase()}:`)
const valorDe = (lineas, et) => limpio((lineas.find(l => esLinea(l, et)) || '').split(':').slice(1).join(':'))

/**
 * Pone las calles en el cuadro de dirección sin borrar lo que escribió el
 * vendedor: la referencia se conserva siempre, y un texto libre (sin etiquetas)
 * pasa a la referencia en vez de perderse.
 *
 * Sin calle principal no se toca nada. Si la principal cambió y Google no dio la
 * secundaria, la secundaria se vacía: la que había era de la otra ubicación.
 */
export function ponerCallesEnDireccion(texto, { principal = '', secundaria = '' } = {}) {
  if (!principal) return String(texto ?? '')
  const lineas = String(texto ?? '').replace(/\r\n?/g, '\n').split('\n')
  const conEtiquetas = lineas.some(l => Object.values(ETIQUETAS).some(e => esLinea(l, e)))
  const mismaCalle = clave(valorDe(lineas, ETIQUETAS.principal)) === clave(principal)
  const segunda = secundaria || (mismaCalle ? valorDe(lineas, ETIQUETAS.secundaria) : '')
  const resto = lineas.filter(l => l.trim() && !Object.values(ETIQUETAS).some(e => esLinea(l, e)))
  const referencia = conEtiquetas
    ? valorDe(lineas, ETIQUETAS.referencia)
    : resto.map(limpio).join(', ')
  return [
    `${ETIQUETAS.principal}: ${principal}`,
    `${ETIQUETAS.secundaria}: ${segunda}`,
    `${ETIQUETAS.referencia}: ${referencia}`,
    ...(conEtiquetas ? resto : []),
  ].join('\n')
}

const ETIQUETA_URL = 'URL de dirección'

/** La dirección sin la línea del link: para la etiqueta y para saber si hay algo escrito. */
export function direccionSinUrl(texto) {
  return String(texto ?? '').replace(/\r\n?/g, '\n').split('\n').filter(l => !esLinea(l, ETIQUETA_URL)).join('\n')
}

/** Deja UNA línea «URL de dirección: …» al final, o ninguna si no hay punto. */
export function ponerUrlEnDireccion(texto, lat, lng) {
  const sin = direccionSinUrl(texto)
  const link = linkGoogleMaps(lat, lng)
  return link ? `${sin.trimEnd()}\n${ETIQUETA_URL}: ${link}`.trimStart() : sin
}

/** Lo elegido en el mapa, puesto en el cuadro: calles y, al último, el link. */
export function direccionDelMapa(texto, u) {
  return ponerUrlEnDireccion(ponerCallesEnDireccion(direccionSinUrl(texto), u), u?.lat, u?.lng)
}

/** El punto que ya traía una dirección guardada (cliente que vuelve a comprar), o null. */
export function puntoDeDireccion(texto) {
  const l = String(texto ?? '').split(/\r\n?|\n/).find(x => esLinea(x, ETIQUETA_URL))
  const m = l && l.match(/[?&]q=(-?[\d.]+),(-?[\d.]+)/)
  return m ? puntoValido(m[1], m[2]) : null
}

/** ¿Al escribir a mano cambiaron el punto del link (o lo borraron)? */
export function urlCambio(antes, despues) {
  return JSON.stringify(puntoDeDireccion(antes)) !== JSON.stringify(puntoDeDireccion(despues))
}
