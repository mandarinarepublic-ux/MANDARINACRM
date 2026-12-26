// lib/etiqueta.js — La etiqueta adhesiva de despacho (Zebra ZD230, 203 dpi).
//
// Puro (sin React ni base) para poder probarlo con node --test. Lo usa
// app/dashboard/etiquetas/page.js: el MISMO html sirve para la vista previa y
// para imprimir, así lo que se ve es lo que sale.
//
// Diseño aprobado por Rodrigo el 25-dic-2026: la etiqueta GRANDE, igual en las
// dos tiendas; solo cambian el logo y el remitente. Solo negro puro: la térmica
// no imprime grises.

import qrcode from 'qrcode-generator'

/** Primer día (de Ecuador) cuyos pedidos salen en la pantalla. */
export const ETIQUETAS_DESDE = '2026-12-25'

export const TIENDAS_ETIQUETA = {
  MANDARINA: { nombre: 'Mandarina Republic', web: 'mandarinaec.com', logo: '/logos/etiqueta_mandarina.png' },
  INDSTORE:  { nombre: 'Ind Store',          web: 'indlovers.com',   logo: '/logos/etiqueta_ind.png' },
}

// En milímetros. El ancho máximo es el del cabezal de la ZD230 (104 mm).
export const MEDIDAS_BASE = { ancho: 100, alto: 150 }
export const LIMITES = { ancho: [50, 104], alto: [50, 300] }
export const MAX_FUNDAS = 20

const entre = (v, [min, max], base) => {
  if (v === '' || v == null) return base
  const n = Number(String(v).replace(',', '.'))
  if (!Number.isFinite(n)) return base
  return Math.min(max, Math.max(min, Math.round(n * 10) / 10))
}

/** Medidas siempre imprimibles, venga lo que venga (localStorage, campo vacío…). */
export function medidasSeguras(m) {
  return {
    ancho: entre(m?.ancho, LIMITES.ancho, MEDIDAS_BASE.ancho),
    alto: entre(m?.alto, LIMITES.alto, MEDIDAS_BASE.alto),
  }
}

export const fundasSeguras = (n) => Math.min(MAX_FUNDAS, Math.max(1, Math.trunc(Number(n)) || 1))

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

/** Varias líneas → una sola, sin perder la separación entre ellas. */
export function direccionEnUnaLinea(t) {
  return String(t ?? '').split(/\r\n?|\n/).map((l) => l.trim().replace(/\s+/g, ' ')).filter(Boolean)
    .reduce((a, l) => (a ? a + (/[.,;:]$/.test(a) ? ' ' : ', ') + l : l), '')
}

/** Qué le falta al pedido para que la etiqueta sirva. */
export function faltantes(p) {
  return [['CLIENTE', 'nombre'], ['CEDULA', 'cédula'], ['CELULAR', 'celular'], ['DIRECCION', 'dirección'], ['CIUDAD', 'ciudad']]
    .filter(([k]) => !String(p?.[k] ?? '').trim()).map(([, n]) => n)
}

// ── Bitácora ─────────────────────────────────────────────────────────────────
// PENDIENTE o YA IMPRESO sale de `logs_pedidos`, campo ETIQUETA: así lo ven igual
// todas las computadoras y queda quién y cuándo. La bitácora no se borra: si no
// salió, se anota NO_SALIO, que anula la impresión anterior.
export const CAMPO_ETIQUETA = 'ETIQUETA'
export const NO_SALIO = 'NO_SALIO'

export function textoImpresion(fundas, medidas) {
  const n = fundasSeguras(fundas)
  const { ancho, alto } = medidasSeguras(medidas)
  return `${n} ${n === 1 ? 'etiqueta' : 'etiquetas'} de ${ancho} x ${alto} mm`
}

/** @returns {{IMPRESA_EL:string, IMPRESA_POR:string, VECES:number}} */
export function estadoImpresion(logs) {
  const validas = []
  for (const l of [...(logs || [])].sort((a, b) => a.log_id - b.log_id)) {
    if (l.valor_despues === NO_SALIO) validas.pop()
    else validas.push(l)
  }
  const u = validas[validas.length - 1]
  return { IMPRESA_EL: u?.fecha ?? '', IMPRESA_POR: u?.usuario ?? '', VECES: validas.length }
}

function qrSvg(pedidoId) {
  const q = qrcode(0, 'M')
  q.addData(`https://crm.apps.mandarinaec.com/dashboard/pedido/${encodeURIComponent(pedidoId)}`)
  q.make()
  const n = q.getModuleCount()
  let d = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${d}"/></svg>`
}

// Un RUC o un +593 no entran a tamaño normal en media etiqueta: van más chicos, nunca partidos.
const dato = (v) => `<b${String(v ?? '').trim().length > 11 ? ' class="largo"' : ''}>${esc(v)}</b>`

function una(p, i, de) {
  const t = TIENDAS_ETIQUETA[p.TIENDA_ID] || TIENDAS_ETIQUETA.MANDARINA
  const ind = p.TIENDA_ID === 'INDSTORE'
  const n = Number(p.PRENDAS) || 0
  const prendas = `${n} ${n === 1 ? 'prenda' : 'prendas'}`
  const funda = `unda ${i} de ${de}`
  const courier = String(p.TRANSPORTISTA || '').replace(/_/g, ' ').replace('RETIRO TIENDA', 'RETIRO EN TIENDA')
  const caja = courier ? `<div class="courier">${esc(courier)}</div>` : ''
  const cabecera = ind
    ? `<div class="cab ind"><img src="${t.logo}" alt=""><div class="fila"><div><div class="num">${esc(p.PEDIDO_ID)}</div><div class="cant">${prendas}, f${funda}</div></div>${caja}</div></div>`
    : `<div class="cab"><img src="${t.logo}" alt=""><div class="lado"><div class="t">Pedido</div><div class="num">${esc(p.PEDIDO_ID)}</div><div class="cant">${prendas}<br>F${funda}</div>${caja}</div></div>`
  return `<section class="etq">${cabecera}<div class="raya"></div>
<div class="datos"><div class="t">Cliente:</div><h1>${esc(p.CLIENTE)}</h1>
<div class="dos"><div><div class="t">Cédula:</div>${dato(p.CEDULA)}</div><div><div class="t">Celular:</div>${dato(p.CELULAR)}</div></div>
<div class="t">Dirección:</div><div class="dir">${esc(direccionEnUnaLinea(p.DIRECCION))}</div></div>
<div class="ciudad"><span>Ciudad:</span><strong>${esc(String(p.CIUDAD || '').toUpperCase())}</strong></div>
<div class="pie">${qrSvg(p.PEDIDO_ID)}<div><div class="t">Remite</div><div class="rem">${t.nombre}</div><div class="web">${t.web}</div></div></div></section>`
}

/**
 * Documento completo, una etiqueta por página.
 * @param {object[]} pedidos  con FUNDAS (cuántas etiquetas de ese pedido)
 * @param {{ancho:number, alto:number}} medidas  en mm
 */
export function htmlEtiquetas(pedidos, medidas) {
  const { ancho, alto } = medidasSeguras(medidas)
  const paginas = pedidos.flatMap((p) => {
    const de = fundasSeguras(p.FUNDAS)
    return Array.from({ length: de }, (_, i) => una(p, i + 1, de))
  })
  const px = (n) => `calc(${n}px*var(--k))`
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Etiquetas</title><style>
@font-face{font-family:Archivo;src:url(/fonts/archivo-etiqueta.woff2) format('woff2');font-weight:500 900;font-stretch:75% 100%}
@page{size:${ancho}mm ${alto}mm;margin:0}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;padding:0;background:#fff}
@media screen{html{overflow:hidden}}
.etq{--k:${ancho / 100};--d:1;width:${ancho}mm;height:${alto - 0.3}mm;overflow:hidden;padding:4mm;display:flex;flex-direction:column;gap:${px(9)};
background:#fff;color:#000;font:600 16px/1.2 Archivo,Arial,sans-serif;overflow-wrap:anywhere;-webkit-print-color-adjust:exact;print-color-adjust:exact;break-after:page;break-inside:avoid}
.etq:last-child{break-after:auto}
.etq>*{flex:none}
.t{font-size:${px(13)};line-height:1.1}
.cab{display:flex;gap:${px(14)};align-items:center}
.cab img{width:${px(122)};height:${px(124)};flex:none}
.lado{flex:1;display:flex;flex-direction:column;gap:${px(5)}}
.num{font-size:${px(27)};line-height:1;font-weight:800;font-stretch:80%}
.cant{font-size:${px(16)};line-height:1.25}
.courier{align-self:flex-start;border:2px solid #000;padding:${px(5)} ${px(8)};font-size:${px(16)};line-height:1;font-weight:800}
.ind{flex-direction:column;align-items:stretch;gap:${px(10)}}
.ind img{width:${px(270)};height:${px(75)};align-self:center}
.fila{display:flex;justify-content:space-between;align-items:center;gap:${px(8)}}
.ind .num{font-size:${px(23)}}.ind .cant{font-size:${px(14)}}.ind .courier{align-self:center}
.raya{height:3px;background:#000}
.etq>.datos{flex:1 0 auto;display:flex;flex-direction:column;gap:${px(6)}}
h1{margin:0;font-size:calc(33px*var(--k)*var(--d));line-height:1.02;font-weight:800;font-stretch:88%}
.dos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${px(12)}}
.dos b{display:block;font-size:${px(23)};line-height:1.1;font-weight:800}.dos .largo{font-size:${px(18)}}
.dir{font-size:calc(18px*var(--k)*var(--d));line-height:1.22}
.ciudad{background:#000;color:#fff;padding:${px(8)} ${px(12)};display:flex;align-items:center;gap:${px(14)}}
.ciudad span{flex:none;font-size:${px(16)};line-height:1}
.ciudad strong{font-size:calc(40px*var(--k)*var(--d));line-height:1;font-weight:900;font-stretch:88%}
.pie{display:flex;gap:${px(12)};align-items:center}
.qr{width:${px(82)};height:${px(82)};flex:none}
.rem{font-size:${px(19)};line-height:1.3;font-weight:800}.web{font-size:${px(14)};line-height:1.3}
</style></head><body>${paginas.join('')}</body></html>`
}

/**
 * Achica SOLO la etiqueta que no entra: primero nombre, dirección y ciudad (--d);
 * si no alcanza, todo (--k). Una dirección larga o una medida baja nunca se corta.
 * Se corre en el documento ya pintado, con la fuente cargada.
 */
export function ajustarEtiquetas(doc) {
  for (const e of doc.querySelectorAll('.etq')) {
    const noEntra = () => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1
    let d = 1
    while (noEntra() && d > 0.72) { d -= 0.04; e.style.setProperty('--d', d.toFixed(2)) }
    let k = parseFloat(e.style.getPropertyValue('--k')) || parseFloat(doc.defaultView.getComputedStyle(e).getPropertyValue('--k')) || 1
    while (noEntra() && k > 0.2) { k *= 0.96; e.style.setProperty('--k', k.toFixed(3)) }
  }
}
