// lib/sticker.js — el número del sticker de cada prenda de la tienda. Puro.
export const MAX_IGUALES = 100   // el mismo tope que crm.registrar_prenda

/** El número como lo escriba una persona («T-0147», «T147», «0147», «#147», «N.º 147»), o null. */
export function leerNumero(texto) {
  const m = /^(?:t\s*[-–—]?|#|n\.?\s*[º°o]?\.?)?\s*0*([1-9]\d{0,5})$/i.exec(String(texto ?? '').trim())
  return m ? Number(m[1]) : null
}

// T de Tienda: MAN- ya lo usan los pedidos. En la base el número es un entero; la T solo se muestra.
export const verNumero = (n) => `T-${String(n).padStart(4, '0')}`

/** «El sticker 147 ya está usado», que dice la base → «El sticker T-0147 ya está usado» */
export const conLetra = (texto) => String(texto ?? '').replace(/(sticker )(\d+)/gi, (_, s, n) => s + verNumero(n))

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

/** «Sticker T-0147», o '' si la prenda no salió por número. */
export function textoStickers(numeros) {
  const l = [...(numeros || [])].sort((a, b) => a - b).map(verNumero)
  return l.length ? `Sticker${l.length > 1 ? 's' : ''} ${l.join(', ')}` : ''
}

/** Los campos de número que sí tienen algo escrito. */
export const escritos = (textos) => (textos || []).filter((t) => String(t ?? '').trim())

/** Qué pasa con el stock al ponerle stickers a una prenda que iba por cantidad. */
export const resumenStickers = (habia, quedan) => ({
  texto: `Tenías ${habia}, vas a dejar ${quedan} con sticker.`,
  faltan: Math.max(0, habia - quedan),
})

/**
 * ¿Se le pueden poner estos stickers a una prenda que ya existe? → null, o por qué no.
 * `confirma` = el stock que la persona vio al aceptar quedarse con menos.
 */
export function rechazoAlPoner(fila, cuantos, confirma) {
  if (!fila) return 'Esa prenda ya no existe.'
  if (fila.con_sticker) return null   // solo suma
  if (!(Number(fila.precio) > 0)) return 'Ponle precio a la prenda antes de darle sticker.'
  const r = resumenStickers(Number(fila.stock) || 0, cuantos)
  return r.faltan && confirma !== Number(fila.stock) ? `${r.texto} Confirma si está bien.` : null
}
