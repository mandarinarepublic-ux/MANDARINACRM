// lib/ventaTienda/entrada.js — lo que llega de la tablet, limpio. Puro.
// Solo sale lo que se nombra aquí: un precio o un nombre que venga en el cuerpo se pierde.
import { MAX_LINEAS, celularEC, cedulaEC } from '../checkoutTienda.js'
import { leerNumeros, verNumero } from '../sticker.js'
import { validarCantidad, ENTREGAS } from './precios.js'
import { MAX_APARTADAS } from './topes.js'
import { estadoHoja } from './lista.js'
import { tipoDeForma, claveMensaje } from './mensajes.js'

const CLAVE = {
  SUCURSAL: /^[\w-]{1,64}$/,
  CATALOGO: /^(MANDARINA|INDSTORE):\d{5,20}$/,
}
const limpio = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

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
    if (!ya) { juntas.set(k, { origen: l.origen, clave: l.clave, cantidad, ...(numeros && { numeros }) }); continue }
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
