// ORQUESTADOR IA: arma mesas de sublimación. Lógica pura (sin React ni base), con pruebas
// en tests/orquestador.test.js. Viene de illustrator-vectorizar/rollo-cercano.py (15-dic-2026).
// Todo en centímetros. Es cálculo, no IA: no gasta tokens.

export const MESA = { ancho: 158, largoMax: 500, separacion: 2, izq: 2, der: 1, arriba: 3, abajo: 3 }
const ANCHO_PIEZA_MAX = MESA.ancho - MESA.izq - MESA.der
const LARGO_PIEZA_MAX = MESA.largoMax - MESA.arriba - MESA.abajo

export const PIEZAS = ['frente', 'espalda', 'manga_izq', 'manga_der']
export const NOMBRE_PIEZA = { frente: 'FRENTE', espalda: 'ESPALDA', manga_izq: 'MANGA IZQ', manga_der: 'MANGA DER' }
// Lo que puede ser un archivo de la Biblioteca (crm.diseno_archivos.piezas). `manga` = sirve para las dos.
export const MARCAS = ['frente', 'espalda', 'manga', 'manga_izq', 'manga_der']
export const NOMBRE_MARCA = { frente: 'Frente', espalda: 'Espalda', manga: 'Mangas', manga_izq: 'Manga izquierda', manga_der: 'Manga derecha' }
// Lo que el navegador puede dibujar en el PDF.
export const EXT_ARTE = ['png', 'jpg', 'jpeg', 'webp']
export const PPP_MINIMO = 60
export const DEFORMA_MAXIMO = 0.5
export const MAX_PRENDAS = 400
// Tallas que se venden pero todavía no tienen medida de pieza: salen bloqueadas hasta que un ADMIN la ponga.
export const TALLAS_POR_CONFIRMAR = [
  { talla: '8 AÑOS', orden: 80 }, { talla: '10 AÑOS', orden: 100 }, { talla: '12 AÑOS', orden: 120 }, { talla: '3XL', orden: 260 },
]

export const esManga = (pieza) => String(pieza).startsWith('manga')
/** Solo ADMIN y DISEÑO arman mesas. */
export const puedeOrquestar = (rol) => ['ADMIN', 'DISEÑO', 'DISENO'].includes(String(rol || '').trim().toUpperCase())

/** Cantidad escrita en la caja → entero ≥ 0, o null si no es un número entero válido. */
export function cantidadValida(v) {
  const t = String(v ?? '').trim()
  if (t === '') return 0
  return /^\d{1,3}$/.test(t) ? Number(t) : null
}

/** El arte de una pieza; una manga sin arte propio usa el de «Mangas». */
export function arteDe(producto, pieza) {
  const a = producto?.artes || {}
  return a[pieza] || (esManga(pieza) ? a.manga : null) || null
}

/** Deja solo marcas conocidas y sin repetir; [] = sin marcar. */
export const limpiarMarcas = (lista) => MARCAS.filter((m) => Array.isArray(lista) && lista.includes(m))

export const sirveDeArte = (archivo) => EXT_ARTE.includes(String(archivo?.ext || '').toLowerCase())

/** Artes sugeridos para un producto según lo marcado en la Biblioteca (gana el archivo más nuevo). */
export function artesSugeridos(archivos) {
  const marcados = {}
  const porNombre = {} // sin marcar, pero el nombre lo dice: se propone, y lo marcado manda
  for (const a of [...(archivos || [])].sort((x, y) => x.id - y.id)) {
    if (!sirveDeArte(a)) continue
    const arte = { id: a.id, nombre: a.nombre_original, md5: a.md5 }
    const suyas = limpiarMarcas(a.piezas)
    for (const m of suyas) marcados[m] = arte
    if (!suyas.length) for (const m of marcasPorNombre(a.nombre_original)) porNombre[m] = arte
  }
  return { ...porNombre, ...marcados }
}

/**
 * Qué hay que guardar para que `archivo` sea `marca`: se le suma, y se le quita al que lo era en
 * ese diseño (si no, la próxima vez no se sabría cuál usar). Devuelve [{ id, piezas }].
 */
export function cambiosDeMarca(archivos, archivo, marca) {
  const cambios = (archivos || [])
    .filter((a) => a.id !== archivo.id && limpiarMarcas(a.piezas).includes(marca))
    .map((a) => ({ id: a.id, piezas: limpiarMarcas(a.piezas).filter((m) => m !== marca) }))
  const tiene = limpiarMarcas(archivo.piezas)
  if (!tiene.includes(marca)) cambios.push({ id: archivo.id, piezas: limpiarMarcas([...tiene, marca]) })
  return cambios
}

/** Adivina la pieza por el nombre del archivo ('naruto-pecho-tejido.png' → ['frente']). */
export function marcasPorNombre(nombre) {
  const t = String(nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const marcas = []
  if (/pecho|frente|front|delant/.test(t)) marcas.push('frente')
  if (/espalda|back|trasera/.test(t)) marcas.push('espalda')
  if (/manga|sleeve/.test(t)) {
    if (/izq/.test(t)) marcas.push('manga_izq')
    else if (/der(echa)?([^a-z]|$)/.test(t)) marcas.push('manga_der')
    else marcas.push('manga')
  }
  return marcas
}

/** Revisa una medida de talla. Devuelve '' si está bien o el motivo. */
export function validarMedida(m) {
  if (!String(m?.talla ?? '').trim()) return 'Falta el nombre de la talla'
  for (const [k, nombre] of [['cuerpo_ancho', 'ancho del cuerpo'], ['cuerpo_alto', 'alto del cuerpo'], ['manga_ancho', 'ancho de la manga'], ['manga_alto', 'alto de la manga']]) {
    const v = Number(m[k])
    if (!Number.isFinite(v) || v < 5) return `Revisa el ${nombre}: tiene que ser de 5 cm o más`
    if (v > ANCHO_PIEZA_MAX) return `El ${nombre} no entra en la mesa (máximo ${ANCHO_PIEZA_MAX} cm)`
  }
  return ''
}

const mapaMedidas = (medidas) => new Map((medidas || []).map((m) => [m.talla, m]))
const piezasMarcadas = (p) => PIEZAS.filter((k) => p?.piezas?.includes(k))

/** Todas las piezas del proyecto. `prenda` agrupa las que van juntas. */
export function piezasDeProyecto(productos, medidas) {
  const med = mapaMedidas(medidas)
  const out = []
  let prenda = 0
  ;(productos || []).forEach((p, producto) => {
    for (const talla of med.keys()) {
      const n = cantidadValida(p.tallas?.[talla]) || 0
      const m = med.get(talla)
      for (let i = 0; i < n; i++) {
        for (const pieza of piezasMarcadas(p)) {
          const arte = arteDe(p, pieza)
          if (!arte) continue
          out.push({
            id: out.length, prenda, producto, pieza, talla, arteId: arte.id, nombre: p.nombre,
            w: Number(esManga(pieza) ? m.manga_ancho : m.cuerpo_ancho),
            h: Number(esManga(pieza) ? m.manga_alto : m.cuerpo_alto),
            etiqueta: [String(p.nota || '').trim(), `TALLA ${talla}`, NOMBRE_PIEZA[pieza], p.nombre]
              .filter(Boolean).join('  -  ').toUpperCase(),
          })
        }
        prenda++
      }
    }
  })
  return out
}

/** Corte de tela: [{ talla, prendas, frente, espalda, mangas }] en el orden de las medidas. */
export function resumenCorte(productos, medidas) {
  const filas = []
  for (const talla of mapaMedidas(medidas).keys()) {
    const f = { talla, prendas: 0, frente: 0, espalda: 0, mangas: 0 }
    for (const p of productos || []) {
      const n = cantidadValida(p.tallas?.[talla]) || 0
      f.prendas += n
      for (const k of piezasMarcadas(p)) f[esManga(k) ? 'mangas' : k] += n
    }
    if (f.prendas) filas.push(f)
  }
  return filas
}

/**
 * Lo que impide armar (`errores`) y lo que conviene mirar (`avisos`).
 * `tamanos` = { [arteId]: { ancho, alto } } en píxeles, los que se conozcan.
 */
export function revisarProyecto({ nombre, productos }, medidas, tamanos = {}) {
  const errores = []
  const avisos = []
  const med = mapaMedidas(medidas)
  if (!String(nombre || '').trim()) errores.push('Ponle un nombre al proyecto')
  if (!productos?.length) errores.push('Agrega al menos un producto')
  let total = 0
  ;(productos || []).forEach((p, i) => {
    const quien = String(p.nombre || '').trim() || `Producto ${i + 1}`
    const marcadas = piezasMarcadas(p)
    if (!marcadas.length) errores.push(`${quien}: elige qué piezas van`)
    for (const k of marcadas) if (!arteDe(p, k)) errores.push(`${quien}: falta el arte de ${NOMBRE_PIEZA[k].toLowerCase()}`)
    const conTalla = []
    let algo = false
    for (const [talla, v] of Object.entries(p.tallas || {})) {
      const n = cantidadValida(v)
      if (n === 0) continue
      algo = true
      if (n === null) errores.push(`${quien}: la cantidad de la talla ${talla} no es válida`)
      else if (!med.has(talla)) errores.push(`${quien}: la talla ${talla} no tiene medidas todavía`)
      else {
        const mal = validarMedida(med.get(talla))
        if (mal) errores.push(`Talla ${talla}: ${mal}`)
        else { total += n; conTalla.push(med.get(talla)) }
      }
    }
    if (!algo) errores.push(`${quien}: pon la cantidad de al menos una talla`)
    for (const k of marcadas) {
      const t = tamanos[arteDe(p, k)?.id]
      if (!t || !conTalla.length) continue
      const lados = conTalla.map((m) => (esManga(k) ? [Number(m.manga_ancho), Number(m.manga_alto)] : [Number(m.cuerpo_ancho), Number(m.cuerpo_alto)]))
      const ppp = Math.min(...lados.map(([w, h]) => Math.min(t.ancho / w, t.alto / h) * 2.54))
      if (ppp < PPP_MINIMO) avisos.push(`${quien}: el arte de ${NOMBRE_PIEZA[k].toLowerCase()} es muy chico, se va a ver borroso (${Math.round(ppp)} puntos por pulgada)`)
      const deforma = Math.max(...lados.map(([w, h]) => {
        const r = (t.alto / t.ancho) / (h / w)
        return Math.max(r, 1 / r) - 1
      }))
      if (deforma > DEFORMA_MAXIMO) avisos.push(`${quien}: el arte de ${NOMBRE_PIEZA[k].toLowerCase()} no tiene la forma de la pieza, se va a deformar`)
    }
  })
  if (total > MAX_PRENDAS) errores.push(`Son ${total} prendas: máximo ${MAX_PRENDAS} por proyecto`)
  return { errores: [...new Set(errores)], avisos: [...new Set(avisos)] }
}

// ── ACOMODO ─────────────────────────────────────────────────────────────────

/** Azar con semilla: el mismo proyecto da siempre el mismo acomodo. */
function azar(semilla) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const EPS = 1e-9
const G = MESA.separacion
const UTIL = ANCHO_PIEZA_MAX + G   // ancho útil inflado por la separación
const CAP = LARGO_PIEZA_MAX + G

// Llena UNA mesa. `grupos` = [{ prenda, piezas:[…], empezada }] en orden. Perfil de alturas
// (skyline): siempre se llena el hueco más alto con la pieza, derecha o girada 90°, que mejor
// ajusta, y solo entre las primeras `ventana` prendas. Las empezadas en la mesa anterior van primero.
function llenarMesa(grupos, ventana, rnd) {
  let perfil = [{ x: 0, w: UTIL, y: 0 }]
  const puestas = []
  let vivos = grupos.map((g) => ({ ...g, piezas: g.piezas.slice() }))
  while (vivos.length) {
    let i = -1
    for (let k = 0; k < perfil.length; k++) {
      if (perfil[k].y < CAP - EPS && (i < 0 || perfil[k].y < perfil[i].y)) i = k
    }
    if (i < 0) break
    const { x, w, y } = perfil[i]
    const izq = i > 0 ? perfil[i - 1].y : 1e9
    const der = i + 1 < perfil.length ? perfil[i + 1].y : 1e9
    const empezadas = vivos.filter((g) => g.empezada)
    const candidatos = empezadas.length ? empezadas : vivos.slice(0, ventana)
    let mejor = null
    for (const g of candidatos) {
      for (const p of g.piezas) {
        for (const girada of [false, true]) {
          const a = (girada ? p.h : p.w) + G
          const b = (girada ? p.w : p.h) + G
          if (a > w + EPS || y + b > CAP + EPS) continue
          const n1 = -a * (1 + rnd() * 0.1)
          if (!mejor || n1 < mejor.n1) mejor = { n1, g, p, girada, a, b }
        }
      }
    }
    if (!mejor) perfil[i].y = Math.min(izq, der, CAP)
    else {
      const { g, p, girada, a, b } = mejor
      const aLaIzq = izq >= der
      const px = aLaIzq ? x : x + w - a
      puestas.push({ id: p.id, x: px, y, girada })
      const nueva = { x: px, w: a, y: y + b }
      const resto = { x: aLaIzq ? x + a : x, w: w - a, y }
      perfil.splice(i, 1, ...(aLaIzq ? [nueva, resto] : [resto, nueva]).filter((s) => s.w > EPS))
      g.piezas.splice(g.piezas.indexOf(p), 1)
      if (!g.piezas.length) vivos = vivos.filter((v) => v !== g)
    }
    const junto = []
    for (const s of perfil) {
      const u = junto[junto.length - 1]
      if (u && Math.abs(u.y - s.y) < EPS) u.w += s.w
      else junto.push({ ...s })
    }
    perfil = junto
  }
  return { puestas, quedan: vivos }
}

/**
 * Acomoda las piezas en mesas. Prueba `intentos` veces y se queda con la de menos mesas y,
 * a igualdad, menos largo. Cada prenda queda en una mesa o en la siguiente.
 * Devuelve { mesas: [{ largo, piezas: [{ id, x, y, ancho, alto, girada }] }], cm }.
 */
export function acomodar(piezas, { intentos = 400, ventana = 3, semilla = 7 } = {}) {
  if (!piezas.length) return { mesas: [], cm: 0 }
  for (const p of piezas) {
    if (!(p.w > 0 && p.h > 0) || Math.max(p.w, p.h) > ANCHO_PIEZA_MAX) throw new Error(`«${p.etiqueta}» no entra en la mesa`)
  }
  const porId = new Map(piezas.map((p) => [p.id, p]))
  const prendas = new Map()
  for (const p of piezas) {
    if (!prendas.has(p.prenda)) prendas.set(p.prenda, [])
    prendas.get(p.prenda).push(p)
  }
  const inicio = [...prendas].sort((a, b) => a[0] - b[0]).map(([prenda, ps]) => ({ prenda, piezas: ps, empezada: false }))
  const rnd = azar(semilla)
  let mejor = null
  for (let n = 0; n < intentos; n++) {
    let quedan = inicio
    const mesas = []
    let valido = true
    while (quedan.length) {
      const viejas = new Set(quedan.filter((g) => g.empezada).map((g) => g.prenda))
      const r = llenarMesa(quedan, ventana, rnd)
      // Una prenda que ya venía de la mesa anterior y todavía no termina ocuparía tres mesas.
      if (!r.puestas.length || r.quedan.some((g) => viejas.has(g.prenda))) { valido = false; break }
      mesas.push(r.puestas)
      quedan = r.quedan.map((g) => ({ ...g, empezada: g.piezas.length < prendas.get(g.prenda).length }))
      if (mejor && mesas.length > mejor.mesas.length) { valido = false; break }
    }
    if (!valido) continue
    const largos = mesas.map((m) => Math.max(...m.map((q) => q.y + (q.girada ? porId.get(q.id).w : porId.get(q.id).h))))
    const cm = largos.reduce((s, v) => s + v, 0)
    if (!mejor || mesas.length < mejor.mesas.length || cm < mejor.cm - EPS) mejor = { mesas, largos, cm }
  }
  if (!mejor) throw new Error('No se pudo acomodar sin separar una prenda en más de dos mesas')
  const red = (v) => Math.round(v * 1000) / 1000
  const mesas = mejor.mesas.map((m, i) => ({
    // Se redondea hacia arriba: nunca se corta una pieza por el redondeo.
    largo: Math.ceil(mejor.largos[i] + MESA.arriba + MESA.abajo - 1e-6),
    piezas: m.map((q) => {
      const p = porId.get(q.id)
      return { id: q.id, x: red(q.x + MESA.izq), y: red(q.y + MESA.arriba), ancho: q.girada ? p.h : p.w, alto: q.girada ? p.w : p.h, girada: q.girada }
    }),
  }))
  return { mesas, cm: mesas.reduce((s, m) => s + m.largo, 0) }
}

/** Comprueba el acomodo desde cero, sin confiar en quien lo armó. [] = todo bien. */
export function verificarAcomodo(piezas, acomodo) {
  const mal = []
  const porId = new Map(piezas.map((p) => [p.id, p]))
  const veces = new Map()
  const mesasDe = new Map()
  ;(acomodo?.mesas || []).forEach((mesa, i) => {
    const n = i + 1
    if (mesa.largo > MESA.largoMax) mal.push(`La mesa ${n} pasa de ${MESA.largoMax} cm`)
    mesa.piezas.forEach((q, j) => {
      const p = porId.get(q.id)
      if (!p) { mal.push(`La mesa ${n} tiene una pieza que no se pidió`); return }
      veces.set(q.id, (veces.get(q.id) || 0) + 1)
      if (!mesasDe.has(p.prenda)) mesasDe.set(p.prenda, new Set())
      mesasDe.get(p.prenda).add(i)
      const [w, h] = q.girada ? [p.h, p.w] : [p.w, p.h]
      if (Math.abs(w - q.ancho) > 0.01 || Math.abs(h - q.alto) > 0.01) mal.push(`«${p.etiqueta}» no tiene la medida pedida`)
      if (q.x < MESA.izq - 0.01 || q.y < MESA.arriba - 0.01 || q.x + q.ancho > MESA.ancho - MESA.der + 0.01 || q.y + q.alto > mesa.largo - MESA.abajo + 0.01) {
        mal.push(`«${p.etiqueta}» se sale de la mesa ${n}`)
      }
      for (const o of mesa.piezas.slice(j + 1)) {
        const libre = q.x + q.ancho + G <= o.x + 0.01 || o.x + o.ancho + G <= q.x + 0.01
          || q.y + q.alto + G <= o.y + 0.01 || o.y + o.alto + G <= q.y + 0.01
        if (!libre) mal.push(`«${p.etiqueta}» está muy pegada a otra pieza en la mesa ${n}`)
      }
    })
  })
  for (const p of piezas) {
    const v = veces.get(p.id) || 0
    if (v === 0) mal.push(`Falta «${p.etiqueta}»`)
    if (v > 1) mal.push(`«${p.etiqueta}» está repetida`)
  }
  for (const s of mesasDe.values()) if (Math.max(...s) - Math.min(...s) > 1) mal.push('Una prenda quedó en mesas separadas')
  return mal
}

/** 'Ugly lunes 2026-12-15 - Mesa 1 de 4 - 158x486.pdf', sin caracteres que Windows rechaza. */
export function nombreMesa({ nombre, fecha }, i, total, largo) {
  const limpio = String(nombre || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Proyecto'
  return `${limpio} ${fecha} - Mesa ${i + 1} de ${total} - ${MESA.ancho}x${largo}.pdf`
}

// ── TAMAÑO DE LA IMAGEN (primeros bytes) ────────────────────────────────────

/** { ancho, alto } de un PNG, JPG o WebP a partir de sus primeros bytes, o null. */
export function medidaImagen(b) {
  if (!b || b.length < 30) return null
  const u16 = (i) => (b[i] << 8) | b[i + 1]
  const txt = (i, n) => String.fromCharCode(...b.slice(i, i + n))
  if (b[0] === 0x89 && txt(1, 3) === 'PNG') return { ancho: u16(16) * 65536 + u16(18), alto: u16(20) * 65536 + u16(22) }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2
    while (i + 9 < b.length && b[i] === 0xff) {
      const m = b[i + 1]
      if (m === 0xff) { i++; continue }
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { ancho: u16(i + 7), alto: u16(i + 5) }
      i += 2 + u16(i + 2)
    }
    return null
  }
  if (txt(0, 4) === 'RIFF' && txt(8, 4) === 'WEBP') {
    const f = txt(12, 4)
    if (f === 'VP8X') return { ancho: 1 + b[24] + b[25] * 256 + b[26] * 65536, alto: 1 + b[27] + b[28] * 256 + b[29] * 65536 }
    if (f === 'VP8 ') return { ancho: (b[26] | (b[27] << 8)) & 0x3fff, alto: (b[28] | (b[29] << 8)) & 0x3fff }
    if (f === 'VP8L') return { ancho: 1 + (b[21] | ((b[22] & 0x3f) << 8)), alto: 1 + ((b[22] >> 6) | (b[23] << 2) | ((b[24] & 0x0f) << 10)) }
  }
  return null
}
