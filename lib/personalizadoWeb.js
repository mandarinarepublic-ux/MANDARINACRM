// lib/personalizadoWeb.js — El DISEÑO de «Personaliza» (/pages/personaliza) en su
// camino carrito → pasarela → CRM → inbox (19-dic-2026). Puro: sin red, sin base.
//
// La Estación de personalizado guarda en el carrito de Shopify, como propiedades
// de la prenda: Prenda, Color, Tela, Diseños, Mockup (URL) y Archivo 1..5 (URL).
// Cada estampado o bordado que se cobra va en una línea APARTE («Topping · …»)
// con la propiedad Para = «Hoodie Negro · Frente».
//
// ☠️ La pasarela mandaba solo variante:cantidad y el CRM no leía propiedades:
//    IND-WEB-7441 entró como «Topping» + «Camiseta», sin color ni diseño.
//
// Acá: se limpian las propiedades y se PLIEGAN los toppings dentro de su prenda
// (un topping suelto en fábrica es una prenda que no existe).

const CLAVES = ['Prenda', 'Color', 'Tela', 'Diseños', 'Mockup', 'Para',
  'Archivo 1', 'Archivo 2', 'Archivo 3', 'Archivo 4', 'Archivo 5']
const ES_URL = (k) => k === 'Mockup' || k.startsWith('Archivo')

// Solo imágenes subidas a NUESTRAS tiendas o ya copiadas a NUESTRO Cloudinary:
// estos enlaces los abre el taller y la ruta de la pasarela es pública.
// ☠️ cdn.shopify.com y res.cloudinary.com los comparte todo el mundo: con mirar
//    solo el dominio, cualquiera metía un archivo suyo. Manda la carpeta.
const CARPETAS = [
  'https://cdn.shopify.com/s/files/1/0689/5832/2781/', // MANDARINA
  'https://cdn.shopify.com/s/files/1/0583/5522/0613/', // INDSTORE
  'https://res.cloudinary.com/drhr3chde/image/upload/',
]
const ES_IMAGEN = /\.(png|jpe?g|webp|svg|gif|avif|heic)$/i

export function urlDeTienda(v) {
  try {
    const u = new URL(String(v || ''))
    if (u.username || u.password || u.port || !ES_IMAGEN.test(u.pathname)) return ''
    if (!CARPETAS.some((c) => u.href.startsWith(c))) return ''
    return /[\s|]/.test(u.href) ? '' : u.href
  } catch { return '' }
}

/** Propiedades (objeto de cart.js o [{name,value}] del webhook) → objeto limpio, o null. */
export function limpiarProps(entrada) {
  const pares = Array.isArray(entrada)
    ? entrada.map((p) => [p?.name ?? p?.key, p?.value])
    : Object.entries(entrada && typeof entrada === 'object' ? entrada : {})
  const out = {}
  for (const [k, v] of pares) {
    if (!CLAVES.includes(k) || v === null || typeof v === 'object') continue
    const s = ES_URL(k) ? urlDeTienda(v) : String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, k === 'Diseños' ? 3000 : 200)
    if (s) out[k] = s
  }
  return Object.keys(out).length ? out : null
}

export const esPrendaPersonalizada = (props) => !!(props && (props['Diseños'] || props.Mockup))
// En IND el producto se llama «Topping · …»; en MANDARINA, «Estampado o bordado».
const esTopping = (l) => /^(topping|estampado o bordado)\b/i.test(String(l?.titulo || '')) && !esPrendaPersonalizada(l?.props)

/** Centavos que cuesta un diseño según la tabla de /pages/personaliza (igual en las dos tiendas). */
function precioMinimo(tecnica, cm, esTexto) {
  if (tecnica.startsWith('estampad')) return cm <= 10 ? 200 : cm <= 20 ? 300 : cm <= 29 ? 400 : 600
  if (tecnica.startsWith('bordad')) return esTexto && cm <= 10 ? 500 : cm <= 8 ? 600 : cm <= 15 ? 1000 : cm <= 25 ? 1800 : 2800
  return 0
}

/** «Frente: estampado 22 cm (regalo) | …» → [{ vista, texto, cobra }]. */
export function leerDisenos(props) {
  const t = String(props?.['Diseños'] || '')
  if (!t || /^llano$/i.test(t)) return []
  // ☠️ Lo escrito por el cliente va entre «»: puede traer « | » o «(regalo)».
  const textos = []
  const sinTexto = t.replace(/«[^»]*»/g, (m) => `\u0001${textos.push(m) - 1}\u0001`)
  const volver = (s) => s.replace(/\u0001(\d+)\u0001/g, (_, i) => textos[Number(i)])
  let yaHuboRegalo = false
  return sinTexto.split(' | ').map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = x.match(/^([^:]+):\s*(estampado|bordado)\s+(\d+(?:[.,]\d+)?)\s*cm/i)
    const tecnica = m ? m[2].toLowerCase() : ''
    const cm = m ? Math.ceil(Number(m[3].replace(',', '.'))) : 0
    // ☠️ Este texto lo manda el navegador: el regalo vale UNA vez y solo en estampado.
    const regalo = !yaHuboRegalo && tecnica.startsWith('estampad') && /\(regalo\)/.test(x)
    if (regalo) yaHuboRegalo = true
    return {
      vista: m ? m[1].trim() : '',
      tecnica,
      raro: !cm, // no se entiende: se avisa, nunca se da por bueno
      // El regalo no se cobra, salvo que pase de 29 cm (recargo de $2).
      cobra: !regalo || cm > 29,
      precio: regalo ? (cm > 29 ? 200 : 0) : precioMinimo(tecnica, cm, x.includes('\u0001')),
      texto: volver(x),
    }
  })
}

/** El área del taller que sale de las técnicas, o null si va llano. */
export function areaDeProps(props) {
  const t = leerDisenos(props).map((d) => d.tecnica)
  const areas = [t.some((x) => x.startsWith('estampad')) && 'ESTAMPADO', t.some((x) => x.startsWith('bordad')) && 'BORDADO'].filter(Boolean)
  return areas.length ? areas.join(' + ') : null
}

/**
 * Mete cada topping en su prenda. Recibe líneas { titulo, variante, cantidad,
 * centavos, original, props, … } y devuelve las mismas sin los toppings, con
 * `cobros: [{ nombre, cantidad, centavos }]` y los montos sumados.
 * Un topping sin dueño claro NO se pierde: queda como línea propia.
 */
export function plegarToppings(lineas) {
  const todas = lineas || []
  const prendas = todas.filter((l) => esPrendaPersonalizada(l.props)).map((l) => ({
    fuente: l, cobros: [],
    // Cada unidad espera SUS cobros: 2 hoodies M con un bordado esperan dos.
    falta: Array.from({ length: Math.min(50, Number(l.cantidad) || 1) },
      () => leerDisenos(l.props).filter((d) => d.cobra).map((d) => d.vista)).flat(),
  }))
  if (!prendas.length) return todas
  const sueltos = new Set()
  for (const t of todas.filter(esTopping)) {
    const para = String(t.props?.Para || '')
    const corte = para.lastIndexOf(' · ')
    const dueno = corte < 0 ? para : para.slice(0, corte)
    const vista = corte < 0 ? '' : para.slice(corte + 3)
    const suyas = prendas.filter((p) => `${p.fuente.props.Prenda} ${p.fuente.props.Color}` === dueno)
    const candidatas = suyas.length ? suyas : (prendas.length === 1 ? prendas : [])
    if (!candidatas.length) { sueltos.add(t); continue }
    // Dos hoodies negros en el carrito: cada unidad va al que todavía la espera.
    const n = Number(t.cantidad) || 1
    for (let i = 0; i < n; i++) {
      // Entre las que lo esperan, la que menos tiene de ESTE cobro por unidad: así el
      // mismo diseño en M, L y XXL no carga el bordado a unas y el estampado a otras.
      const lleva = (x) => (x.cobros.find((c) => c.nombre === (t.variante || t.titulo))?.cantidad || 0) / (Number(x.fuente.cantidad) || 1)
      const p = candidatas.filter((x) => x.falta.includes(vista)).sort((a, b) => lleva(a) - lleva(b))[0] || candidatas[0]
      const k = p.falta.indexOf(vista)
      if (k >= 0) p.falta.splice(k, 1)
      const parte = (tot) => Math.round((Number(tot || 0) * (i + 1)) / n) - Math.round((Number(tot || 0) * i) / n)
      const cent = parte(t.centavos)
      const orig = parte(t.original ?? t.centavos)
      const ya = p.cobros.find((c) => c.nombre === (t.variante || t.titulo))
      if (ya) { ya.cantidad++; ya.centavos += cent; ya.original += orig }
      else p.cobros.push({ nombre: t.variante || t.titulo, cantidad: 1, centavos: cent, original: orig })
    }
  }
  return todas.filter((l) => !esTopping(l) || sueltos.has(l)).map((l) => {
    const p = prendas.find((x) => x.fuente === l)
    if (!p) return l
    const esperados = leerDisenos(l.props).filter((d) => d.cobra).length * (Number(l.cantidad) || 1)
    const cobrados = p.cobros.reduce((s, c) => s + c.cantidad, 0)
    const debia = leerDisenos(l.props).reduce((s, d) => s + d.precio, 0) * (Number(l.cantidad) || 1)
    const pagado = p.cobros.reduce((s, c) => s + c.original, 0)
    return {
      ...l,
      centavos: Number(l.centavos || 0) + p.cobros.reduce((s, c) => s + c.centavos, 0),
      original: Number(l.original ?? l.centavos ?? 0) + p.cobros.reduce((s, c) => s + c.original, 0),
      cobros: p.cobros,
      // En el carrito se puede borrar un topping o subir la cantidad de la prenda.
      faltanCobros: Math.max(0, esperados - cobrados),
      // Pagó «hasta 10 cm» y el diseño dice 29 cm: mismo número de cobros, menos plata.
      faltaPlata: Math.max(0, debia - pagado),
    }
  })
}

/** Cuántos estampados/bordados de las prendas personalizadas NO están en el carrito (0 = cuadra).
 *  Recibe las líneas YA plegadas (`plegarToppings` / `lineasConDiseno`): plegarlas dos veces las deja sin cobros. */
export function faltanEstampados(plegadas) {
  return (plegadas || []).reduce((s, l) => s + (Number(l?.faltanCobros) || 0), 0)
}

export const AVISO_BOCETO = '🎨 PERSONALIZADO: mándale el boceto al cliente y espera su aprobación ANTES de producir.'
const avisoCobros = (l) => (leerDisenos(l?.props).some((d) => d.raro)
  ? '⚠️ Hay un diseño que no se reconoce: revisar qué pidió y cuánto pagó antes de producir.'
  : l?.faltanCobros
  ? `⚠️ Faltan ${l.faltanCobros} cobro(s) de estampado/bordado: el cliente los quitó del carrito o subió la cantidad. Revisar antes de producir.`
  : l?.faltaPlata
    ? `⚠️ El estampado/bordado pagado es menor al diseño (faltan $${(l.faltaPlata / 100).toFixed(2)}). Revisar antes de producir.`
    : '')

const archivosDe = (props) => [1, 2, 3, 4, 5].map((n) => props?.[`Archivo ${n}`]).filter(Boolean)

/** Las instrucciones que lee el taller (detalle_personalizado). */
export function detalleTaller(l) {
  const p = l?.props
  if (!esPrendaPersonalizada(p)) return ''
  const d = leerDisenos(p)
  return [
    p.Tela ? `Tela: ${p.Tela}` : '',
    ...(d.length ? d.map((x) => `• ${x.texto}`) : ['• Llano, sin diseño']),
    l.cobros?.length ? `Cobrado: ${l.cobros.map((c) => `${c.nombre}${c.cantidad > 1 ? ` x${c.cantidad}` : ''}`).join(', ')}` : '',
    avisoCobros(l),
    ...archivosDe(p).map((u, i) => `📎 Imagen ${i + 1}: ${u}`),
  ].filter(Boolean).join('\n')
}

/** Lo que cambia en la prenda del pedido del CRM cuando viene personalizada. */
export function camposPersonalizados(l) {
  const p = l?.props
  if (!esPrendaPersonalizada(p)) return {}
  const area = areaDeProps(p)
  return {
    color: p.Color || '',
    detalle: detalleTaller(l),
    esPersonalizado: true,
    ...(area ? { area } : {}),
    ...(p.Mockup ? { fotoPecho: p.Mockup } : {}),
  }
}

/** Las líneas que se agregan a esa prenda en el aviso del inbox. */
export function detalleInbox(l) {
  const p = l?.props
  if (!esPrendaPersonalizada(p)) return []
  const d = leerDisenos(p)
  return [
    p.Tela ? `Tela: ${p.Tela}` : '',
    ...(d.length ? d.map((x, i) => `Diseño ${i + 1}: ${x.texto}`) : ['Diseño: llano']),
    ...archivosDe(p).map((u, i) => `Imagen ${i + 1}: ${u}`),
    avisoCobros(l),
  ].filter(Boolean)
}

export const hayPersonalizado = (lineas) => (lineas || []).some((l) => esPrendaPersonalizada(l?.props))

/** Propiedades → customAttributes de Shopify (topes de Shopify incluidos). */
export const atributosShopify = (props) => Object.entries(props || {})
  .map(([key, value]) => ({ key, value: String(value).slice(0, 3000) }))
