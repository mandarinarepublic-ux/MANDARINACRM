// Escribe el PDF de UNA mesa de sublimación, en trozos (sin juntar todo en memoria: una mesa
// pesa decenas de MB). Puro: las imágenes llegan ya en JPEG y las etiquetas en 1 bit.
// Mismo formato que rollo-cercano.py: sRGB con perfil, cada arte una vez por orientación.
import { MESA } from './orquestador.js'

const C = 72 / 2.54   // puntos por cm
const ICC_SRGB = 'AAACTGxjbXMEQAAAbW50clJHQiBYWVogB+oADAAPABEAAQAhYWNzcE1TRlQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPbWAAEAAAAA0y1sY21zAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALZGVzYwAAAQgAAAA2Y3BydAAAAUAAAABMd3RwdAAAAYwAAAAUY2hhZAAAAaAAAAAsclhZWgAAAcwAAAAUYlhZWgAAAeAAAAAUZ1hZWgAAAfQAAAAUclRSQwAAAggAAAAgZ1RSQwAAAggAAAAgYlRSQwAAAggAAAAgY2hybQAAAigAAAAkbWx1YwAAAAAAAAABAAAADGVuVVMAAAAaAAAAHABzAFIARwBCACAAYgB1AGkAbAB0AC0AaQBuAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAADAAAAAcAE4AbwAgAGMAbwBwAHkAcgBpAGcAaAB0ACwAIAB1AHMAZQAgAGYAcgBlAGUAbAB5WFlaIAAAAAAAAPbWAAEAAAAA0y1zZjMyAAAAAAABDEIAAAXe///zJQAAB5MAAP2Q///7of///aIAAAPcAADAblhZWiAAAAAAAABvoAAAOPUAAAOQWFlaIAAAAAAAACSfAAAPhAAAtsNYWVogAAAAAAAAYpcAALeHAAAY2XBhcmEAAAAAAAMAAAACZmYAAPKnAAANWQAAE9AAAApbY2hybQAAAAAAAwAAAACj1wAAVHsAAEzNAACZmgAAJmYAAA9c'

const enBytes = (s) => new TextEncoder().encode(s)
const deBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const n3 = (v) => v.toFixed(3)

/** La imagen que usa una pieza: mismo arte y misma orientación = una sola en el PDF. */
export const claveImagen = (arteId, girada) => `${arteId}|${girada ? 1 : 0}`

/**
 * colocadas: [{ x, y, ancho, alto, clave, etiqueta }] en cm desde arriba a la izquierda.
 * imagenes: Map clave → { jpeg: Uint8Array, ancho, alto } (ya girada si corresponde).
 * etiquetas: Map texto → { bits: Uint8Array, ancho, alto } (1 bit, ya en espejo, 1 = blanco).
 * Devuelve Uint8Array[] listos para escribir en orden.
 */
export function armarPdfMesa({ largo, colocadas, imagenes, etiquetas }) {
  const trozos = []
  const offsets = []
  let pos = 0
  const poner = (b) => { trozos.push(b); pos += b.length }
  const objeto = (dic, stream) => {
    offsets.push(pos)
    const n = offsets.length
    if (stream) {
      poner(enBytes(`${n} 0 obj\n${dic.slice(0, -2)}/Length ${stream.length}>>\nstream\n`))
      poner(stream)
      poner(enBytes('\nendstream\nendobj\n'))
    } else poner(enBytes(`${n} 0 obj\n${dic}\nendobj\n`))
    return n
  }
  poner(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))

  const PH = largo * C
  const icc = objeto('<</N 3>>', deBase64(ICC_SRGB))
  const refs = []
  const nombreDe = new Map()
  for (const clave of new Set(colocadas.map((c) => c.clave))) {
    const im = imagenes.get(clave)
    if (!im) throw new Error('Falta la imagen de una pieza')
    nombreDe.set(clave, `a${nombreDe.size}`)
    refs.push(`/${nombreDe.get(clave)} ${objeto(`<</Type/XObject/Subtype/Image/Width ${im.ancho}/Height ${im.alto}/BitsPerComponent 8/ColorSpace[/ICCBased ${icc} 0 R]/Filter/DCTDecode>>`, im.jpeg)} 0 R`)
  }
  const nombreEt = new Map()
  for (const texto of new Set(colocadas.map((c) => c.etiqueta))) {
    const t = etiquetas.get(texto)
    if (!t) throw new Error('Falta la etiqueta de una pieza')
    nombreEt.set(texto, `e${nombreEt.size}`)
    refs.push(`/${nombreEt.get(texto)} ${objeto(`<</Type/XObject/Subtype/Image/Width ${t.ancho}/Height ${t.alto}/BitsPerComponent 1/ColorSpace/DeviceGray>>`, t.bits)} 0 R`)
  }

  const ops = []
  for (const c of colocadas) {
    const X = c.x * C
    const Y = PH - (c.y + c.alto) * C
    const W = c.ancho * C
    const H = c.alto * C
    ops.push(`q ${n3(W)} 0 0 ${n3(H)} ${n3(X)} ${n3(Y)} cm /${nombreDe.get(c.clave)} Do Q`)
    const t = etiquetas.get(c.etiqueta)
    // Cabe en la separación (2 cm) y no pasa del ancho de la pieza.
    const ez = Math.min((1.2 * C) / t.alto, (W - 1.3 * C) / t.ancho)
    const tw = t.ancho * ez
    ops.push(`q ${n3(tw)} 0 0 ${n3(t.alto * ez)} ${n3(X + W - 0.5 * C - tw)} ${n3(Y + H + 0.2 * C)} cm /${nombreEt.get(c.etiqueta)} Do Q`)
  }
  const contenido = objeto('<<>>', enBytes(ops.join('\n')))
  const pagina = offsets.length + 1
  objeto(`<</Type/Page/Parent ${pagina + 1} 0 R/MediaBox[0 0 ${n3(MESA.ancho * C)} ${n3(PH)}]/Contents ${contenido} 0 R/Resources<</XObject<<${refs.join('')}>>>>>>`)
  objeto(`<</Type/Pages/Kids[${pagina} 0 R]/Count 1>>`)
  const raiz = objeto(`<</Type/Catalog/Pages ${pagina + 1} 0 R>>`)

  const xref = pos
  poner(enBytes(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${offsets.length + 1}/Root ${raiz} 0 R>>\nstartxref\n${xref}\n%%EOF\n`))
  return trozos
}
