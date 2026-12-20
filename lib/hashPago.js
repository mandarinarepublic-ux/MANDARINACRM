// Lo que la tienda manda a /pagar en el # de la dirección (no llega a los registros
// del servidor y aguanta más largo que el ?):
//   d = diseño de «Personaliza» por línea · r = vista del carrito, SOLO para mostrar.
// Cualquiera puede armar ese enlace: nada de `r` se cobra ni se guarda, y las fotos
// solo se aceptan del CDN de Shopify.
const FOTO_OK = /^https:\/\/(cdn\.shopify\.com|(www\.)?(mandarinaec|indlovers)\.com)\//

const entero = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.round(Number(n)) : 0)
const texto = (t, max) => String(t ?? '').slice(0, max)

function foto(u) {
  const url = texto(u, 600).replace(/^(https?:)?\/\//, 'https://')
  if (!FOTO_OK.test(url)) return null
  return url + (url.includes('?') ? '&' : '?') + 'width=160'
}

export function leerHashPago(hash) {
  const salida = { detalle: undefined, vista: null }
  for (const parte of String(hash || '').replace(/^#/, '').split('&')) {
    const m = parte.match(/^([dr])=(.+)$/)
    if (!m) continue
    let dato
    try { dato = JSON.parse(decodeURIComponent(m[2])) } catch { continue }
    if (m[1] === 'd') { salida.detalle = dato; continue }
    const lineas = (Array.isArray(dato?.l) ? dato.l : []).slice(0, 12).map((l) => ({
      titulo: texto(l?.t, 160), variante: l?.v === 'Default Title' ? '' : texto(l?.v, 80),
      cantidad: entero(l?.q) || 1, centavos: entero(l?.p), imagen: foto(l?.i),
    })).filter((l) => l.titulo)
    if (lineas.length) salida.vista = { subtotal: entero(dato.s), lineas }
  }
  return salida
}
