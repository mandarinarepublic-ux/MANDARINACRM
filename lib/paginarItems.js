/**
 * Paginación de la orden de confección.
 *
 * Vive aparte del componente (que es 'use client' + JSX) para que sea lógica
 * pura, importable desde las tres pantallas que generan PDF y verificable sin
 * un navegador.
 */

// ─── Alto real de cada prenda, en px (26-dic-2026) ──────────────────────────
//
// Antes el peso era «1 + algo por cada 200 letras» y un pedido de 21 prendas con
// detalle normal salía en 11 hojas: contaba el texto aunque entrara de sobra al
// lado de la foto. Ahora se mide lo mismo que se pinta: manda lo más alto entre la
// columna de la foto y la de los datos.

/** Lado de la foto, de la más grande a la más chica. Se usa la más grande que quepa. */
export const LADOS_FOTO_CONF = [200, 185, 170, 155]
const LADO_MINIMO = 155

// Medido en el navegador: el pie empieza en 1084 y las prendas en 142, o en 164 si la
// franja de control ocupa dos renglones (muchas áreas).
export const ALTO_UTIL_CONF = 920

// Con 3 o 4 fotos van en dos filas, más chicas (ver FOTO_SIZES en PdfPedido).
const ladoReal = (fotos, lado) => (fotos >= 4 ? 134 : fotos === 3 ? 148 : fotos === 2 ? Math.min(lado, 175) : lado)

const nFotos = (item) => [item?.FOTO_PECHO_URL, item?.FOTO_ESPALDA_URL, item?.FOTO_MANGA_D_URL, item?.FOTO_MANGA_I_URL]
  .filter(Boolean).length

/** Alto de la caja de una prenda con la foto a ese lado, margen incluido. */
export function altoItemConf(item, lado = LADO_MINIMO) {
  const fotos = nFotos(item)
  const l = ladoReal(fotos, lado)
  const altoFotos = fotos === 0 ? 160 : fotos <= 2 ? l + 14 : (l + 14) * 2 + 5
  const anchoFotos = fotos === 0 ? 160 : fotos === 1 ? l : l * 2 + 5
  const letras = Math.floor((698 - 32 - 14 - anchoFotos - 22) / 5.9)   // 10 px en negrita
  let datos = 118                                                      // color, talla, cantidad, estado
  for (const t of [item?.DETALLE_PERSONALIZADO, item?.NOTAS_AREA]) {
    if (!t) continue
    const s = String(t).slice(0, 900)
    const filas = s.split('\n').reduce((n, x) => n + Math.max(1, Math.ceil(x.length / letras)), 0)
    datos += 36 + filas * 15 + (String(t).length > 900 ? 14 : 0)
  }
  if (item?.ARCHIVO_DISENO_URL) datos += 40
  if (String(item?.COLOR || '').length > 18) datos += 16                 // el color en dos renglones
  const titulo = String(item?.PRODUCTO_NOMBRE || '').length * 8.6 + String(item?.AREA || '').length * 9 + 120
  const cabecera = titulo > 666 ? 24 : 0                               // el área baja a otro renglón
  return 99 + cabecera + Math.max(altoFotos, datos)   // 99 = cabecera + control + bordes + margen
}

/** Alto del recuadro «Instrucciones del pedido» (solo en la primera hoja). */
export function altoInstrucciones(texto) {
  const t = String(texto || '').trim()
  if (!t) return 0
  return 56 + t.split('\n').reduce((n, x) => n + Math.max(1, Math.ceil(x.length / 66)), 0) * 22
}

/** El lado de foto más grande con el que TODAS las prendas de la hoja caben. */
export function ladoFotoConf(items, instrucciones = '') {
  const libre = ALTO_UTIL_CONF - altoInstrucciones(instrucciones)
  return LADOS_FOTO_CONF.find((l) => (items || []).reduce((s, i) => s + altoItemConf(i, l), 0) <= libre) || LADO_MINIMO
}

/** Cuánto ocupa un ítem comparado con uno normal (sin texto ni fotos) = 1. */
export function pesoItem(item) {
  return altoItemConf(item) / altoItemConf({})
}

/** Un ítem que ni solo cabe en una hoja: su texto se va a recortar. */
export function itemDesborda(item) {
  return [item?.DETALLE_PERSONALIZADO, item?.NOTAS_AREA].some((t) => String(t || '').length > 900)
    || altoItemConf(item) > ALTO_UTIL_CONF
}

/**
 * Reparte los ítems en hojas respetando el alto real de cada una. Las
 * instrucciones del pedido le quitan sitio solo a la primera.
 * Devuelve [{ items, offset }] para que la numeración (#1, #2, ...) siga corrida
 * entre hojas. Fuente ÚNICA de la paginación: antes el "3 por hoja" estaba
 * duplicado a mano en la página de impresión, la del pedido y el componente.
 *
 * Garantías (verificadas en scripts/test-impresion.mjs):
 *  - nunca pierde ni duplica un ítem
 *  - siempre devuelve al menos una página (un pedido sin ítems imprime la hoja vacía)
 *  - los offsets son consecutivos, así que la numeración no se repite entre hojas
 */
export function paginarItems(items, instrucciones = '') {
  const lista = items || []
  if (lista.length === 0) return [{ items: [], offset: 0 }]

  const paginas = []
  let actual = []
  let libre = ALTO_UTIL_CONF - altoInstrucciones(instrucciones)
  let offset = 0

  for (const item of lista) {
    const alto = altoItemConf(item)
    if (actual.length > 0 && alto > libre) {
      paginas.push({ items: actual, offset })
      offset += actual.length
      actual = []
      libre = ALTO_UTIL_CONF
    }
    actual.push(item)   // un ítem gigante ocupa su hoja
    libre -= alto
  }
  if (actual.length > 0) paginas.push({ items: actual, offset })
  return paginas
}
