// lib/tiraStickers.js — La tira de stickers numerados de la tienda (Zebra ZD230, 203 dpi).
// Puro: el mismo html sirve para la vista previa y para imprimir, como lib/etiqueta.js.
import { leerNumero, verNumero } from './sticker.js'

export const MAX_TIRA = 500       // el mismo tope que crm.reservar_stickers
const CABEZAL = 104               // mm que alcanza a imprimir la ZD230

// En milímetros. Columnas = cuántas etiquetas trae el rollo a lo ancho.
export const MEDIDA_BASE = { ancho: 50, alto: 20, columnas: 1, separacion: 2 }
export const LIMITES_TIRA = { ancho: [20, CABEZAL], alto: [10, 100], columnas: [1, 4], separacion: [0, 10] }

const entre = (v, [min, max], base) => {
  if (v === '' || v == null) return base
  const n = Number(String(v).replace(',', '.'))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 10) / 10)) : base
}

export const anchoHoja = (m) => Math.round((m.columnas * m.ancho + (m.columnas - 1) * m.separacion) * 10) / 10

/** Medidas siempre imprimibles, venga lo que venga. */
export function medidaSegura(m) {
  const r = Object.fromEntries(Object.entries(MEDIDA_BASE).map(([k, base]) => [k, entre(m?.[k], LIMITES_TIRA[k], base)]))
  r.columnas = Math.trunc(r.columnas)
  while (r.columnas > 1 && anchoHoja(r) > CABEZAL) r.columnas--
  return r
}

export function leerCuantos(v) {
  const t = String(v ?? '').trim()
  const n = /^\d{1,3}$/.test(t) ? Number(t) : 0
  return n >= 1 && n <= MAX_TIRA ? n : null
}

/** Qué rango reimprimir: { desde, hasta } o { error }. Sin «hasta» es uno solo. */
export function leerRango(a, b) {
  const desde = leerNumero(a)
  if (!desde) return { error: 'Escribe desde qué número.' }
  const hasta = String(b ?? '').trim() ? leerNumero(b) : desde
  if (!hasta) return { error: 'Revisa hasta qué número.' }
  if (hasta < desde) return { error: 'El último número no puede ser menor que el primero.' }
  if (hasta - desde >= MAX_TIRA) return { error: `Máximo ${MAX_TIRA} stickers a la vez.` }
  return { desde, hasta }
}

/** Documento completo: una página por fila del rollo, solo en negro puro. */
export function htmlStickers(desde, hasta, medida) {
  const m = medidaSegura(medida)
  const uno = (n) => {
    const t = verNumero(n)
    // El número tan grande como entre: por el ancho según sus letras, o por el alto.
    const letra = Math.min((m.ancho - 4) / (t.length * 0.52), m.alto * 0.68)
    return `<div class="stk"><span>MANDARINA</span><b style="font-size:${letra.toFixed(2)}mm">${t}</b></div>`
  }
  const filas = []
  for (let n = desde; n <= hasta; n += m.columnas) {
    filas.push(`<section>${Array.from({ length: Math.min(m.columnas, hasta - n + 1) }, (_, i) => uno(n + i)).join('')}</section>`)
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Stickers</title><style>
@font-face{font-family:Archivo;src:url(/fonts/archivo-etiqueta.woff2) format('woff2');font-weight:500 900;font-stretch:75% 100%}
@page{size:${anchoHoja(m)}mm ${m.alto}mm;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff}
@media screen{html{overflow:hidden}}
section{display:flex;gap:${m.separacion}mm;width:${anchoHoja(m)}mm;height:${m.alto - 0.3}mm;overflow:hidden;break-after:page;break-inside:avoid}
section:last-child{break-after:auto}
.stk{width:${m.ancho}mm;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${(m.alto * 0.05).toFixed(2)}mm;
background:#fff;color:#000;font-family:Archivo,Arial,sans-serif;line-height:1;white-space:nowrap}
.stk span{font-size:${Math.min(m.alto * 0.15, m.ancho * 0.08).toFixed(2)}mm;font-weight:800;letter-spacing:.12em;margin-right:-.12em}
.stk b{font-weight:900;font-stretch:80%;line-height:.78}
</style></head><body>${filas.join('')}</body></html>`
}
