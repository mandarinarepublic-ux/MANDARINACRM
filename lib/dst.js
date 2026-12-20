// Lee un archivo de bordado .DST (Tajima) y lo dibuja como se ve bordado, sobre fondo transparente.
// Funciona en el navegador y en las pruebas: no depende de nada.
// ☠️ El .DST NO guarda colores de hilo: solo dice «aquí cambia el hilo».

const bit = (b, n) => (b >> n) & 1

/** Bytes → { bloques: [[x1,y1,x2,y2,…]], ancho_cm, alto_cm, puntadas }. Unidad: 0,1 mm. Un bloque = un hilo. */
export function leerDST(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  if (b.length < 515) throw new Error('El archivo .DST está vacío o dañado.')
  const crudos = [[]] // por hilo: [x1,y1,x2,y2,salto]
  let x = 0, y = 0, previo = null, saltos = 0, corte = false
  for (let i = 512; i + 2 < b.length; i += 3) {
    const p = b[i], q = b[i + 1], r = b[i + 2]
    if ((r & 0xf3) === 0xf3) break
    x += 81 * (bit(r, 2) - bit(r, 3)) + 27 * (bit(q, 2) - bit(q, 3)) + 9 * (bit(p, 2) - bit(p, 3)) + 3 * (bit(q, 0) - bit(q, 1)) + bit(p, 0) - bit(p, 1)
    y -= 81 * (bit(r, 5) - bit(r, 4)) + 27 * (bit(q, 5) - bit(q, 4)) + 9 * (bit(p, 5) - bit(p, 4)) + 3 * (bit(q, 7) - bit(q, 6)) + bit(p, 7) - bit(p, 6)
    if ((r & 0xc3) === 0xc3) { if (crudos[crudos.length - 1].length) crudos.push([]); previo = null; saltos = 0; corte = false; continue }
    if ((r & 0x83) === 0x83) { if (++saltos >= 3) corte = true; continue } // tres saltos seguidos = corte de hilo
    if (previo) crudos[crudos.length - 1].push([previo[0], previo[1], x, y, corte ? 9 : saltos ? 1 : 0])
    previo = [x, y]; saltos = 0; corte = false
  }
  const bloques = crudos.map(soloHilo).filter((s) => s.length)
  if (!bloques.length) throw new Error('Este .DST no tiene puntadas.')
  const c = cajaDe(bloques)
  return { bloques, ancho_cm: redondo((c[2] - c[0]) / 100), alto_cm: redondo((c[3] - c[1]) / 100), puntadas: bloques.reduce((s, g) => s + g.length / 4, 0) }
}

const redondo = (n) => Math.round(n * 10) / 10

// Un salto solo se dibuja si es una puntada larga de satín (sus vecinas miden parecido); si no, es hilo suelto que se corta.
function soloHilo(segs) {
  const largo = segs.map((s) => Math.hypot(s[2] - s[0], s[3] - s[1])), out = []
  segs.forEach((s, i) => {
    const par = [i - 2, i - 1, i + 1, i + 2].some((j) => largo[j] > 0.55 * largo[i])
    if (!largo[i] || largo[i] > 250 || s[4] === 9 || (!par && (s[4] === 1 || largo[i] > 70))) return
    out.push(s[0], s[1], s[2], s[3])
  })
  return out
}

export function cajaDe(bloques) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity
  for (const g of bloques) for (let i = 0; i < g.length; i += 2) { a = Math.min(a, g[i]); c = Math.max(c, g[i]); b = Math.min(b, g[i + 1]); d = Math.max(d, g[i + 1]) }
  return [a, b, c, d]
}

const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const lejos = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])

/** Dibuja las puntadas en un canvas 2D del tamaño justo. `colores` = uno por bloque. */
export function dibujarDST(canvas, bloques, colores, lado = 900) {
  const [x0, y0, x1, y1] = cajaDe(bloques), m = 6
  const e = (lado - 2 * m) / Math.max(x1 - x0, y1 - y0, 1)
  canvas.width = Math.max(1, Math.round((x1 - x0) * e + 2 * m)); canvas.height = Math.max(1, Math.round((y1 - y0) * e + 2 * m))
  const g = canvas.getContext('2d')
  g.lineCap = 'round'; g.lineWidth = Math.max(1, 4.2 * e)
  bloques.forEach((b, n) => {
    const c = rgb(colores[n] || '#333333')
    // Brillo del hilo: cambia con la dirección de la puntada. En 12 tonos para no pintar de una en una.
    const tonos = Array.from({ length: 12 }, () => null)
    const pintar = () => tonos.forEach((t, k) => { if (!t) return; const f = 0.86 + 0.2 * (k / 11); g.strokeStyle = hex(c.map((v) => v * f + (f > 1 ? 14 : 0))); g.stroke(t); tonos[k] = null })
    for (let i = 0, van = 0; i < b.length; i += 4) {
      const k = Math.round(Math.abs(Math.cos(Math.atan2(b[i + 3] - b[i + 1], b[i + 2] - b[i]) - 0.9)) * 11)
      const t = tonos[k] || (tonos[k] = new Path2D())
      t.moveTo((b[i] - x0) * e + m, (b[i + 1] - y0) * e + m); t.lineTo((b[i + 2] - x0) * e + m, (b[i + 3] - y0) * e + m)
      if (++van % 60 === 0) pintar() // por tramos: respeta qué puntada va encima
    }
    pintar()
  })
  return canvas
}

/**
 * Saca el color de cada hilo mirando la foto de muestra. `foto` = { data, width, height } (RGBA).
 * Devuelve un color por bloque, o null donde la foto no lo deja ver.
 */
export function coloresDeFoto(bloques, foto) {
  const { data, width: W, height: H } = foto, pix = (x, y) => { const i = (y * W + x) * 4; return [data[i], data[i + 1], data[i + 2]] }
  const fondo = pix(0, 0)
  let X0 = W, Y0 = H, X1 = -1, Y1 = -1
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lejos(pix(x, y), fondo) > 30) { if (x < X0) X0 = x; if (x > X1) X1 = x; if (y < Y0) Y0 = y; if (y > Y1) Y1 = y }
  if (X1 < 0) return bloques.map(() => null)
  const [x0, y0, x1, y1] = cajaDe(bloques), dueno = new Map()
  // Quién quedó encima en cada punto: el último hilo que pasó por ahí.
  bloques.forEach((b, n) => { for (let i = 0; i < b.length; i += 4) dueno.set(Math.round(Y0 + (((b[i + 1] + b[i + 3]) / 2 - y0) / (y1 - y0 || 1)) * (Y1 - Y0)) * W + Math.round(X0 + (((b[i] + b[i + 2]) / 2 - x0) / (x1 - x0 || 1)) * (X1 - X0)), n) })
  const votos = bloques.map(() => new Map())
  for (const [p, n] of dueno) {
    const c = pix(p % W, Math.floor(p / W)); if (lejos(c, fondo) <= 30) continue
    const k = c.map((v) => v >> 4).join(), v = votos[n].get(k) || [0, 0, 0, 0]
    v[0]++; v[1] += c[0]; v[2] += c[1]; v[3] += c[2]; votos[n].set(k, v)
  }
  return votos.map((v) => { const t = [...v.values()].sort((a, b) => b[0] - a[0])[0]; return t ? hex([t[1] / t[0], t[2] / t[0], t[3] / t[0]]) : null })
}

const DE_RESERVA = ['#1d1d1d', '#d92d20', '#f2b705', '#2f6fc1', '#2e9e5b', '#f2f2f2', '#e8689a', '#8a5a2b', '#7a4fc9', '#f07f22']

/** Junta los hilos del mismo color para poder cambiarlos de un toque: { colores:[hex…], grupo:[índice por bloque] } */
export function agruparColores(porBloque) {
  const colores = [], grupo = []
  porBloque.forEach((c, n) => {
    const h = c || DE_RESERVA[n % DE_RESERVA.length]
    let i = colores.findIndex((o) => lejos(rgb(o), rgb(h)) < 48)
    if (i < 0) i = colores.push(h) - 1
    grupo.push(i)
  })
  return { colores, grupo }
}

/** 'FLOR_rosa 02.dst' → 'Flor rosa 02' */
export function nombreBonito(n) {
  const s = String(n ?? '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_\-.<>]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 40).trim()
  return s ? s[0].toUpperCase() + s.slice(1) : ''
}
