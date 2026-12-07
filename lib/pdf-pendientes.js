// lib/pdf-pendientes.js
//
// El PDF de la bandeja de Producción: todos los pedidos que pasan los filtros,
// agrupados por pedido, con una miniatura por prenda.
//
// Se DIBUJA con texto de jsPDF, no con html2canvas como la hoja de confección:
// en fábrica hay ~400 pedidos y ~1.300 prendas. Capturar eso como imágenes
// cuelga el celular del taller; con texto pesa poco y además se puede buscar.
//
// Imports RELATIVOS: `node --test` no entiende `@/`.

import { fotoPrincipal, imagenAncho } from './imagenes.js'
import { diasHastaEntrega, formatFechaDia, parseFechaCalendario } from './parseFecha.js'
import { plural, textoEntrega } from './orden-produccion.js'

const ESTADOS = {
  SOLICITADO: 'Solicitado', ESPERANDO_PRENDA: 'Esperando prenda', EN_PROCESO: 'En proceso',
  ENVIADO_APROBACION: 'Enviado a aprobación', LISTO: 'Listo', ENTREGADO_TIENDA: 'Entregado en tienda',
}
const nombreArea = (a) => { const t = String(a || '').trim(); return t.charAt(0) + t.slice(1).toLowerCase() }
const nombreEstado = (e) => ESTADOS[e] || e || 'Solicitado'

/**
 * La letra del PDF (Helvetica) solo tiene caracteres latinos: un emoji en una
 * nota saldría como basura y descuadraría el renglón entero. Tildes y ñ se quedan.
 */
export function textoPdf(v) {
  return String(v ?? '').normalize('NFC')
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-').replace(/…/g, '...').replace(/•/g, '·')
    .replace(/≤/g, '<=').replace(/\r\n?/g, '\n').replace(/\t/g, ' ')
    .replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/ {2,}/g, ' ').trim()
}

/** "Estampado: Listo · Bordado: Solicitado", o "Bordado: En proceso". */
export function textoAreaEstado(item) {
  const sub = String(item?.SUBESTADO || '')
  if (sub.includes(':')) {
    return sub.split('|').map((x) => x.split(':')).filter(([a, e]) => a && e)
      .map(([a, e]) => `${nombreArea(a)}: ${nombreEstado(e.trim())}`).join(' · ')
  }
  return `${String(item?.AREA || 'Sin área').split('+').map(nombreArea).join(' + ')}: ${nombreEstado(sub)}`
}

/** URL liviana de la foto: los originales pesan hasta 4 MB y aquí van cientos. */
export function urlMiniatura(url, px = 240) {
  if (!url || typeof url !== 'string') return ''
  if (url.includes('cdn.shopify.com')) {
    return /[?&]width=/.test(url) ? url.replace(/([?&]width=)\d+/, `$1${px}`) : imagenAncho(url, px)
  }
  // Solo si después de /upload/ viene la versión: si ya trae una transformación, se deja.
  if (url.includes('res.cloudinary.com')) {
    return url.replace(/\/image\/upload\/(?=v\d+\/)/, `/image/upload/w_${px},h_${px},c_limit,q_auto,f_jpg/`)
  }
  return url
}

/** Las fotos distintas que necesita el PDF (la misma se repite en muchas prendas). */
export function fotosDe(pedidos) {
  return [...new Set((pedidos || []).flatMap((p) => p.itemsFiltrados.map(fotoPrincipal)).filter(Boolean))]
}

// La entrega es un DÍA, no un instante: al mediodía, formatFechaDia (que pasa a
// hora de Ecuador) no puede correrlo al día anterior.
function aMediodia(v) {
  const d = parseFechaCalendario(v)
  if (!d) return null
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 17))
}

/**
 * Dibuja el documento. `fotos` es un Map url → { data, w, h } (JPEG en data URL);
 * una prenda cuya foto no está en el Map sale con el recuadro «foto no cargó».
 */
export function dibujarPdfPendientes(jsPDF, { pedidos, fotos = new Map(), titulo, filtros = [], orden = '', fechaDatos = '', ahora }) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true })
  const M = 10, ANCHO = 190, FIN = 284, FOTO = 20, LINEA = 3.9, CABECERA = 12.5
  let y = M

  const letra = (tam, estilo = 'normal', color = [30, 30, 30]) => {
    pdf.setFont('helvetica', estilo); pdf.setFontSize(tam); pdf.setTextColor(...color)
  }
  const partir = (texto, ancho) => (texto ? pdf.splitTextToSize(texto, ancho) : [])
  const unidades = (items) => items.reduce((s, i) => s + (Number(i.CANTIDAD) || 1), 0)

  const todas = pedidos.flatMap((p) => p.itemsFiltrados)
  letra(15, 'bold'); pdf.text(textoPdf(titulo), M, y + 5); y += 10
  letra(9, 'normal', [80, 80, 80])
  const resumen = [
    `${plural(pedidos.length, 'pedido')} · ${plural(todas.length, 'ítem')} · ${plural(unidades(todas), 'unidad', 'unidades')}`,
    `Filtros: ${filtros.length ? filtros.map(textoPdf).join(' · ') : 'ninguno'}`,
    `Orden: ${orden} | Datos de: ${fechaDatos}`,
  ]
  for (const l of resumen.flatMap((r) => partir(textoPdf(r), ANCHO))) { pdf.text(l, M, y); y += 4.2 }
  y += 2

  const cabecera = (p, continua) => {
    const entrega = textoEntrega(diasHastaEntrega(p.FECHA_ENTREGA_PROMETIDA, ahora))
    const atrasado = entrega?.tono === 'atrasado'
    pdf.setFillColor(...(atrasado ? [253, 226, 226] : [236, 236, 236]))
    pdf.rect(M, y, ANCHO, 11, 'F')
    letra(10.5, 'bold')
    const id = textoPdf(p.PEDIDO_ID) + (continua ? ' (continúa)' : '')
    pdf.text(id, M + 2, y + 4.6)
    const anchoId = pdf.getTextWidth(id)
    letra(9)
    pdf.text(partir(textoPdf(p.CLIENTE_NOMBRE), ANCHO - anchoId - 34)[0] || '', M + 5 + anchoId, y + 4.6)
    pdf.text(textoPdf(p.TIENDA_ID), M + ANCHO - 2, y + 4.6, { align: 'right' })
    letra(8.5, atrasado ? 'bold' : 'normal', atrasado ? [185, 28, 28] : [60, 60, 60])
    const dia = formatFechaDia(aMediodia(p.FECHA_ENTREGA_PROMETIDA))
    pdf.text(`Pedido: ${formatFechaDia(p.FECHA_PEDIDO) || 'sin fecha'}   ·   Entrega: ${dia || 'sin fecha'}${entrega ? ` (${entrega.txt})` : ''}`, M + 2, y + 9)
    pdf.text(plural(p.itemsFiltrados.length, 'ítem'), M + ANCHO - 2, y + 9, { align: 'right' })
    y += CABECERA
  }
  const hojaNueva = (p) => { pdf.addPage(); y = M; cabecera(p, true) }

  for (const p of pedidos) {
    const filas = p.itemsFiltrados.map((item) => {
      const url = fotoPrincipal(item)
      const x = url ? M + FOTO + 4 : M + 2
      const ancho = M + ANCHO - x - 2
      const lineas = []
      // Se mide con la MISMA letra con la que luego se escribe.
      const agregar = (texto, ...f) => { letra(...f); lineas.push(...partir(texto, ancho).map((t) => ({ t, f }))) }
      agregar([`${Number(item.CANTIDAD) || 1} x ${textoPdf(item.PRODUCTO_NOMBRE) || 'Sin nombre'}`,
        item.TALLA && `Talla ${textoPdf(item.TALLA)}`, textoPdf(item.COLOR)].filter(Boolean).join('  ·  '), 9.5, 'bold')
      agregar(textoPdf(textoAreaEstado(item)), 8.5, 'bold', [194, 65, 12])
      agregar(textoPdf(item.DETALLE_PERSONALIZADO), 8.5)
      const notas = textoPdf(item.NOTAS_AREA)
      agregar(notas && `Notas: ${notas}`, 8.5, 'normal', [80, 80, 80])
      return { url, x, lineas, alto: Math.max(url ? FOTO : 0, lineas.length * LINEA) + 3 }
    })

    // La cabecera nunca se queda sola al pie: baja con su primera prenda.
    if (y + CABECERA + Math.min(filas[0]?.alto || 0, 60) > FIN) { pdf.addPage(); y = M }
    cabecera(p, false)
    if (p.COMPLETO === false) {
      letra(9, 'bold', [185, 28, 28])
      pdf.text('OJO: a este pedido le faltan prendas por cargar. Revísalo en el CRM.', M + 2, y + 2); y += 5
    }

    for (const f of filas) {
      // Lo que no cabe en lo que queda va a la hoja siguiente; una nota más larga
      // que una hoja entera se parte por renglones, no se corta.
      if (y > M + CABECERA && y + f.alto > FIN) hojaNueva(p)
      const arriba = y
      const hoja = pdf.getNumberOfPages()
      if (f.url) {
        const foto = fotos.get(f.url)
        if (foto) {
          const k = Math.min(FOTO / foto.w, FOTO / foto.h)
          const w = foto.w * k, h = foto.h * k
          // El alias (la url) hace que una foto repetida se guarde UNA vez.
          pdf.addImage(foto.data, 'JPEG', M + 1 + (FOTO - w) / 2, y + (FOTO - h) / 2, w, h, f.url)
        } else {
          pdf.setDrawColor(200, 200, 200); pdf.rect(M + 1, y, FOTO, FOTO)
          letra(6.5, 'normal', [130, 130, 130]); pdf.text('foto no cargó', M + 1 + FOTO / 2, y + FOTO / 2, { align: 'center' })
        }
      }
      let yt = y + 3
      for (const l of f.lineas) {
        if (yt > FIN) { hojaNueva(p); yt = y + 3 }
        letra(...l.f); pdf.text(l.t, f.x, yt); yt += LINEA
      }
      y = pdf.getNumberOfPages() === hoja ? arriba + f.alto : yt
      pdf.setDrawColor(225, 225, 225); pdf.line(M, y - 1.2, M + ANCHO, y - 1.2)
    }
    y += 3
  }

  const total = pdf.getNumberOfPages()
  for (let i = 1; i <= total; i++) {
    pdf.setPage(i); letra(8, 'normal', [130, 130, 130])
    pdf.text(`${textoPdf(titulo)} · ${textoPdf(fechaDatos)}`, M, 292)
    pdf.text(`${i} / ${total}`, M + ANCHO, 292, { align: 'right' })
  }
  return pdf
}

// ─── Solo navegador ─────────────────────────────────────────────────────────

async function bajarMiniatura(url, px) {
  const corte = new AbortController()
  const reloj = setTimeout(() => corte.abort(), 15000)
  try {
    const r = await fetch(urlMiniatura(url, px), { signal: corte.signal })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const bmp = await createImageBitmap(await r.blob())
    // Se redibuja siempre: pasa PNG/WebP a JPEG y achica las de Supabase, que
    // llegan en tamaño original.
    const k = Math.min(1, px / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k))
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height)   // lo transparente sale negro en JPG
    ctx.drawImage(bmp, 0, 0, c.width, c.height)
    bmp.close?.()
    const foto = { data: c.toDataURL('image/jpeg', 0.72), w: c.width, h: c.height }
    c.width = 1; c.height = 1
    return foto
  } finally { clearTimeout(reloj) }
}

/**
 * Baja las fotos (8 a la vez), arma el PDF y lo descarga.
 * @returns {Promise<{hojas:number, fotosFallidas:number}>}
 */
export async function descargarPdfPendientes({ archivo, onAvance, ...datos }) {
  const { jsPDF } = await import('jspdf')
  const urls = fotosDe(datos.pedidos)
  const fotos = new Map()
  let siguiente = 0, hechas = 0
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (siguiente < urls.length) {
      const url = urls[siguiente++]
      try { fotos.set(url, await bajarMiniatura(url, 240)) } catch { /* sale con el recuadro y se avisa el total */ }
      hechas++
      onAvance?.(Math.round((hechas / urls.length) * 100))
    }
  }))
  const pdf = dibujarPdfPendientes(jsPDF, { ...datos, fotos })
  pdf.save(archivo)
  return { hojas: pdf.getNumberOfPages(), fotosFallidas: urls.length - fotos.size }
}
