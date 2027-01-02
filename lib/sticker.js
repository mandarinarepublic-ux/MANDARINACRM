// lib/sticker.js — el número del sticker de cada prenda de la tienda. Puro.
export const MAX_IGUALES = 100   // el mismo tope que crm.registrar_prenda

/** El número como lo escriba una persona («0147», «#147», «N.º 147»), o null. */
export function leerNumero(texto) {
  const m = /^(?:#|n\.?\s*[º°o]?\.?)?\s*0*([1-9]\d{0,5})$/i.exec(String(texto ?? '').trim())
  return m ? Number(m[1]) : null
}

export const verNumero = (n) => String(n).padStart(4, '0')

/** Los números de varias prendas iguales: { numeros } o { error }. */
export function leerNumeros(textos) {
  if (!Array.isArray(textos) || !textos.length) return { error: 'Falta el número del sticker.' }
  if (textos.length > MAX_IGUALES) return { error: `Registra máximo ${MAX_IGUALES} prendas a la vez.` }
  const numeros = textos.map(leerNumero)
  const malo = numeros.indexOf(null)
  if (malo >= 0) return { error: textos.length > 1 ? `Falta el número del sticker de la prenda ${malo + 1}.` : 'Falta el número del sticker.' }
  const repetido = numeros.find((n, i) => numeros.indexOf(n) !== i)
  if (repetido) return { error: `Escribiste dos veces el ${verNumero(repetido)}. Cada prenda lleva su propio número.` }
  return { numeros }
}

/** «Sticker 0147», o '' si la prenda no salió por número. */
export function textoStickers(numeros) {
  const l = [...(numeros || [])].sort((a, b) => a - b).map(verNumero)
  return l.length ? `Sticker${l.length > 1 ? 's' : ''} ${l.join(', ')}` : ''
}
