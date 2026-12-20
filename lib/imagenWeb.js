// Deja una imagen lista para la web: sin el fondo liso y sin márgenes vacíos. Lo de los píxeles es puro (con pruebas).

const LADO = 1000
const TOLERANCIA = 45 // cuánto puede variar el color del fondo (sombras del JPG)

const lejos = (d, i, c) => Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2])

/**
 * Quita el fondo que toca el borde, si es de un solo color. Cambia `data` (RGBA).
 * Devuelve 'transparente' (ya no tenía), 'quitado' o 'no' (el fondo no es liso).
 * El blanco de ADENTRO del dibujo no se toca: solo se borra lo que está conectado con el borde.
 */
export function quitarFondoPixeles(data, w, h) {
  const borde = []
  for (let x = 0; x < w; x++) borde.push(x, (h - 1) * w + x)
  for (let y = 1; y < h - 1; y++) borde.push(y * w, y * w + w - 1)
  if (borde.filter((p) => data[p * 4 + 3] < 20).length > borde.length * 0.3) return 'transparente'
  // El color del fondo = el más repetido del borde.
  const votos = new Map()
  for (const p of borde) { const k = [0, 1, 2].map((j) => data[p * 4 + j] >> 4).join(); votos.set(k, [...(votos.get(k) || []), p]) }
  const ganan = [...votos.values()].sort((a, b) => b.length - a.length)[0]
  const c = [0, 1, 2].map((j) => ganan.reduce((s, p) => s + data[p * 4 + j], 0) / ganan.length)
  const iguales = borde.filter((p) => lejos(data, p * 4, c) <= TOLERANCIA)
  if (iguales.length < borde.length * 0.6) return 'no'
  const visto = new Uint8Array(w * h), cola = []
  for (const p of iguales) if (!visto[p]) { visto[p] = 1; cola.push(p) }
  while (cola.length) {
    const p = cola.pop(), x = p % w
    data[p * 4 + 3] = 0
    for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
      if (q < 0 || q >= w * h || visto[q]) continue
      visto[q] = 1
      const d = lejos(data, q * 4, c)
      if (d <= TOLERANCIA) cola.push(q)
      else if (d < 180) data[q * 4 + 3] = Math.min(data[q * 4 + 3], Math.round(d / 180 * 255)) // filo suave, sin halo
    }
  }
  return 'quitado'
}

/** La caja de lo que se ve: [x, y, ancho, alto], o null si está todo vacío. */
export function cajaVisible(data, w, h) {
  let a = w, b = h, c = -1, d = -1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 12) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y }
  return c < 0 ? null : [a, b, c - a + 1, d - b + 1]
}

/** Archivo o respuesta → lienzo de máximo 1000 px. */
export async function lienzoDeArchivo(blob) {
  const bmp = await createImageBitmap(blob)
  const k = Math.min(1, LADO / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k))
  const x = c.getContext('2d')
  x.imageSmoothingQuality = 'high'
  x.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close?.()
  return c
}

/** Copia del lienzo sin el fondo. `conFondo` = no se pudo quitar · `papel` = lo que había detrás era blanco, negro o nada. */
export function quitarFondo(lienzo) {
  const c = document.createElement('canvas')
  c.width = lienzo.width; c.height = lienzo.height
  const x = c.getContext('2d')
  x.drawImage(lienzo, 0, 0)
  const im = x.getImageData(0, 0, c.width, c.height)
  const [a, b, d] = im.data, papel = Math.max(a, b, d) - Math.min(a, b, d) < 24 && (Math.min(a, b, d) > 215 || Math.max(a, b, d) < 30)
  const r = quitarFondoPixeles(im.data, c.width, c.height)
  if (r === 'quitado') x.putImageData(im, 0, 0)
  return { lienzo: c, conFondo: r === 'no', papel: r === 'transparente' || (r === 'quitado' && papel) }
}

/** Corta los márgenes vacíos: así los cm son del dibujo y no del papel. */
export function recortar(lienzo) {
  const v = cajaVisible(lienzo.getContext('2d').getImageData(0, 0, lienzo.width, lienzo.height).data, lienzo.width, lienzo.height)
  if (!v || (v[2] === lienzo.width && v[3] === lienzo.height)) return lienzo
  const c = document.createElement('canvas')
  c.width = v[2]; c.height = v[3]
  c.getContext('2d').drawImage(lienzo, -v[0], -v[1])
  return c
}
