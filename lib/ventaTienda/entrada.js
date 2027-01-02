// lib/ventaTienda/entrada.js — lo que llega de la tablet, limpio. Puro.
// Solo sale lo que se nombra aquí: un precio o un nombre que venga en el cuerpo se pierde.
import { MAX_LINEAS, celularEC, cedulaEC } from '../checkoutTienda.js'
import { leerNumeros, verNumero } from '../sticker.js'
import { validarCantidad, ENTREGAS } from './precios.js'
import { MAX_APARTADAS } from './topes.js'
import { PRENDAS, precioPersonalizado } from './personalizado.js'
import { urlDeTienda } from '../personalizadoWeb.js'
import { estadoHoja } from './lista.js'
import { tipoDeForma, claveMensaje } from './mensajes.js'

const CLAVE = {
  SUCURSAL: /^[\w-]{1,64}$/,
  CATALOGO: /^(MANDARINA|INDSTORE):\d{5,20}$/,
  PERSONALIZADO: /^[a-z0-9]{10}-[A-Z0-9]{1,3}$/,   // diseño y talla
}
const limpio = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

const FOTOS = ['fotoPecho', 'fotoEspalda', 'fotoMangaD', 'fotoMangaI']
/** Solo una imagen que subió la tablet (app/api/mandi/venta/diseno). */
const DE_TABLET = /^https:\/\/res\.cloudinary\.com\/drhr3chde\/image\/upload\/(?:v\d+\/)?mandarina-pro\/tienda\/[\w-]+\.(?:jpe?g|png|webp|svg)$/i
const suya = (url) => { const u = urlDeTienda(url); return DE_TABLET.test(u) ? u : '' }   // la dirección ya resuelta, no el texto

/** El diseño de una prenda personalizada, limpio. null = no cuadra. El nombre, el área y el precio NO salen de aquí. */
function leerDiseno(l) {
  if (!String(l.clave).endsWith(`-${l.talla}`) || !Object.hasOwn(PRENDAS, l.prenda) || !/^\w{1,64}$/.test(String(l.huella ?? '')) || !Array.isArray(l.diseno)) return null
  const diseno = l.diseno.map((d) => ({ vista: d?.vista, tecnica: d?.tecnica, tipo: d?.tipo, cm: d?.cm, ...(d?.mascota === true && { mascota: true }) }))
  if (precioPersonalizado({ ...l, diseno, iguales: 1 }).error) return null
  const fotos = FOTOS.filter((k) => l.fotos?.[k]).map((k) => [k, suya(l.fotos[k])])
  const originales = (Array.isArray(l.originales) ? l.originales : []).slice(0, 20).map((o) => ({ lados: limpio(o?.lados, 80).replace(/[()]/g, ''), url: suya(o?.url) }))
  if (fotos.some(([, u]) => !u) || originales.some((o) => !o.url)) return null
  return {
    prenda: l.prenda, talla: l.talla, color: limpio(l.color, 200), huella: l.huella, diseno,
    // Los enlaces los pone el servidor: uno escrito a mano no llega al taller.
    detalle: String(l.detalle ?? '').split('\n').filter((x) => !/📎|https?:/i.test(x)).join('\n').trim().slice(0, 3000),
    notas: (Array.isArray(l.notas) ? l.notas : []).slice(0, 20).map((n) => limpio(n, 200)).filter(Boolean),
    ...(fotos.length && { fotos: Object.fromEntries(fotos) }), originales,
  }
}

/** Una línea ya guardada, como para pedirla otra vez. Sin números de sticker: aquella prenda quedó libre. */
export const paraRepetir = (l) => ({
  origen: l.origen, clave: l.clave, cantidad: l.cantidad,
  ...(l.origen === 'PERSONALIZADO' && { ...leerDiseno(l) }),
})

/** → { lineas: [{ origen, clave, cantidad, numeros? }], entrega: 'RETIRO'|'QUITO'|'RESTO' } | { error } */
export function leerCompra(body) {
  const entrada = Array.isArray(body?.lineas) ? body.lineas : []
  if (!entrada.length) return { error: 'Tu compra está vacía.' }
  if (entrada.length > MAX_LINEAS) return { error: `Puedes llevar hasta ${MAX_LINEAS} prendas distintas en una compra.` }
  const entrega = body?.entrega?.tipo
  if (!ENTREGAS.includes(entrega)) return { error: 'Elige cómo quieres recibir tu compra.' }

  const juntas = new Map()
  const usados = new Set()
  for (const l of entrada) {
    const cantidad = validarCantidad(l?.cantidad)
    if (!cantidad || !Object.hasOwn(CLAVE, l.origen) || !CLAVE[l.origen].test(String(l.clave ?? ''))) return { error: 'Una prenda de tu compra no es válida.' }
    const diseno = l.origen === 'PERSONALIZADO' ? leerDiseno(l) : {}
    if (!diseno) return { error: 'Un diseño de tu compra no es válido. Ábrelo y revísalo.' }
    let numeros
    if (l.numeros !== undefined) {
      const r = l.origen === 'SUCURSAL' ? leerNumeros(l.numeros) : { error: 'Esa prenda no lleva número de sticker.' }
      if (r.error) return r
      if (r.numeros.length !== cantidad) return { error: 'La cantidad no coincide con los números de sticker.' }
      for (const n of r.numeros) {
        if (usados.has(n)) return { error: `La prenda con el sticker ${verNumero(n)} ya está en tu compra.` }
        usados.add(n)
      }
      numeros = r.numeros
    }
    // Las escogidas por número van aparte: la base pide tantos números como prendas.
    const k = `${l.origen}|${l.clave}|${numeros ? 'n' : ''}`
    const ya = juntas.get(k)
    if (!ya) { juntas.set(k, { origen: l.origen, clave: l.clave, cantidad, ...diseno, ...(numeros && { numeros }) }); continue }
    ya.cantidad += cantidad
    if (!validarCantidad(ya.cantidad)) return { error: 'Son demasiadas prendas iguales. Pídele ayuda a la persona de la tienda.' }
    if (numeros) ya.numeros.push(...numeros)
  }
  const lineas = [...juntas.values()]
  if (lineas.reduce((s, l) => s + (l.origen === 'SUCURSAL' ? l.cantidad : 0), 0) > MAX_APARTADAS) {
    return { error: `Para llevarte hoy más de ${MAX_APARTADAS} prendas, pídele ayuda a la persona de la tienda.` }
  }
  return { lineas, entrega }
}

/** → { cliente, entrega } | { errores: { campo: mensaje } } */
export function leerCliente(body, { factura }) {
  const c = body?.cliente || {}
  const e = body?.entrega || {}
  const errores = {}
  const nombre = limpio(c.nombre, 120)
  const cedula = cedulaEC(c.cedula)
  const celular = celularEC(c.celular)
  const email = limpio(c.email, 120).toLowerCase()
  if (cedula?.length === 13 ? !nombre : !/\S+ \S+/.test(nombre)) errores.nombre = 'Escribe tu nombre y apellido'
  if (!cedula) errores.cedula = 'Cédula (10 dígitos) o RUC (13)'
  if (!celular) errores.celular = 'Celular no válido (ej. 0987654321)'
  if (email ? !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) : factura) errores.email = email ? 'Correo no válido' : 'Escribe tu correo para la factura'

  const entrega = { tipo: e.tipo, ciudad: '', direccion: '' }
  if (!ENTREGAS.includes(e.tipo)) errores.entrega = 'Elige cómo quieres recibir tu compra'
  else if (e.tipo !== 'RETIRO') {
    entrega.ciudad = e.tipo === 'QUITO' ? 'Quito' : limpio(e.ciudad, 60)
    entrega.direccion = limpio(e.direccion, 200)
    if (!entrega.ciudad) errores.ciudad = 'Escribe tu ciudad'
    else if (e.tipo === 'RESTO' && /^quito\b/i.test(entrega.ciudad)) errores.ciudad = 'Para Quito elige «Envío en Quito»: cuesta menos'
    if (entrega.direccion.length < 5) errores.direccion = 'Escribe tu dirección'
  }
  return Object.keys(errores).length ? { errores } : { cliente: { nombre, cedula, celular, email }, entrega }
}

/** ¿Le llegó a este número lo que necesita para pagar? 'ok' | 'fallo' | 'enviando' | null */
function estadoWhatsapp(v) {
  const tipo = tipoDeForma(v.forma)
  if (tipo === 'TARJETA' && v.avisos?.link?.estado === 'fallo') return 'fallo'
  return (tipo && v.avisos?.[claveMensaje(tipo, v)]?.estado) || null
}

export const oculto = (celular) => `··· ${String(celular || '').slice(-4)}`

/** Lo que la tablet puede volver a ver de una venta. Nunca cédula, correo ni dirección. */
export function ventaPublica(v) {
  return {
    id: v.id, estado: v.estado, forma: v.forma, modo: v.modo_pago, turno: v.turno, pedidoId: v.pedido_id,
    totalC: v.total_c, esperadoC: v.esperado_c, entrega: v.entrega?.tipo,
    whatsapp: estadoWhatsapp(v), hoja: estadoHoja(v),
    celular: oculto(v.cliente?.celular),
    lineas: (v.compra?.lineas || []).map(({ origen, nombre, talla, color, cantidad, subtotalC, foto, numeros }) =>
      ({ origen, nombre, talla, color, cantidad, subtotalC, foto, numeros })),
  }
}
