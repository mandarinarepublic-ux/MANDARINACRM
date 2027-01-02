// lib/ventaTienda/reductor.js — todo lo que recuerda la tablet mientras alguien compra. Puro.
// Vive solo en memoria: REINICIAR lo borra entero para el siguiente cliente.
import { MAX_CANTIDAD } from '../checkoutTienda.js'
import { repreciar } from './precios.js'

export const estadoInicial = () => ({
  paso: 'inicio',       // inicio · seguimiento · elegir · personalizado · producto · carrito · datos · pago · espera
  pestana: 'HOY', q: '', sel: null,
  compra: [],           // { origen, clave, nombre, talla, color, foto, precioC, hay?, cantidad, numeros, falta? }
  cot: null,            // lo que calculó el servidor; se borra si cambia la compra o la entrega
  cliente: { nombre: '', cedula: '', celular: '', email: '' },
  factura: true,
  entrega: { tipo: 'RETIRO', ciudad: '', direccion: '' },
  forma: null, modo: 'ABONO',
  error: '', errores: {},
  venta: null, nombre: '',
  retoma: null,         // la compra a medias que se abrió con un código: { id, nuevaId, huella, cambios }
})

export const unidades = (e) => e.compra.reduce((s, l) => s + l.cantidad, 0)
export const totalC = (e) => e.compra.reduce((s, l) => s + l.cantidad * l.precioC, 0)
const topeDe = (l) => Math.min(MAX_CANTIDAD, l.origen === 'SUCURSAL' ? l.hay : MAX_CANTIDAD)
const enCompra = (e, l) => e.compra.find((x) => x.origen === l.origen && x.clave === l.clave)

/** Cuántas más se pueden agregar, contando las que ya están en la compra. */
export const quedan = (e, l) => Math.max(0, topeDe(l) - (enCompra(e, l)?.cantidad || 0))

function agregar(e, { linea, cantidad = 1, numero }) {
  const ya = enCompra(e, linea)
  const numeros = ya?.numeros || []
  const repetido = numeros.includes(numero)
  const total = Math.min(topeDe(linea), (ya?.cantidad || 0) + cantidad - (repetido ? 1 : 0))
  if (total < 1) return e
  const nueva = { ...linea, cantidad: total, numeros: (numero && !repetido ? [...numeros, numero] : numeros).slice(0, total) }
  return { ...e, compra: ya ? e.compra.map((l) => (l === ya ? nueva : l)) : [...e.compra, nueva], cot: null, error: '', paso: 'carrito' }
}

function faltan(e, a) {
  const por = new Map(a.faltan.map((f) => [f.clave, f]))
  const compra = e.compra.map((l) => {
    const f = por.get(l.clave)
    if (!f) return l
    // Un número que ya se llevaron sale de la línea; si hay otra igual, sirve esa.
    const n = { ...l, numeros: l.numeros.filter((x) => !f.numeros?.includes(x)).slice(0, f.hay), ...(l.origen === 'SUCURSAL' && { hay: f.hay }) }
    return f.hay < l.cantidad ? { ...n, falta: f.hay } : n
  })
  return { ...e, compra, cot: null, error: a.error || '', paso: 'carrito' }
}

export function reducir(e, a) {
  switch (a.tipo) {
    case 'REINICIAR': return estadoInicial()
    case 'IR': return { ...e, paso: a.paso, error: '', errores: {} }
    case 'PESTANA': return { ...e, pestana: a.valor }
    case 'BUSCAR': return { ...e, q: a.q }
    case 'ABRIR': return { ...e, sel: a.sel, paso: 'producto', error: '' }
    case 'AGREGAR': return agregar(e, a)
    // El mismo diseño en una o varias tallas: todo su precio depende de cuántas son.
    case 'AGREGAR_DISENO':
      return { ...e, compra: repreciar([...e.compra, ...a.lineas.map((l) => ({ ...l, numeros: [] }))]), cot: null, error: '', paso: 'carrito' }
    case 'CANTIDAD': {
      const compra = e.compra.map((l, i) => {
        if (i !== a.i) return l
        const { falta, ...r } = l
        const cantidad = Math.max(1, Math.min(topeDe(l), a.cantidad))
        return { ...r, cantidad, numeros: l.numeros.slice(0, cantidad), ...(falta < cantidad && { falta }) }
      })
      return { ...e, compra: repreciar(compra), cot: null, error: '' }
    }
    case 'QUITAR': return { ...e, compra: repreciar(e.compra.filter((_, i) => i !== a.i)), cot: null, error: '' }
    case 'CLIENTE': return { ...e, cliente: { ...e.cliente, [a.campo]: a.valor }, errores: { ...e.errores, [a.campo]: undefined } }
    case 'FACTURA': return { ...e, factura: a.valor, errores: { ...e.errores, email: undefined } }
    case 'ENTREGA': return {
      ...e, entrega: { ...e.entrega, [a.campo]: a.valor }, errores: { ...e.errores, [a.campo]: undefined }, ...(a.campo === 'tipo' && { cot: null }),
    }
    case 'FORMA': return { ...e, forma: a.valor, error: '' }
    case 'MODO': return { ...e, modo: a.valor }
    case 'COTIZADA': {
      const precio = new Map(a.compra.lineas.map((l) => [l.clave, l.unitarioC]))
      return { ...e, cot: a.compra, compra: e.compra.map((l) => ({ ...l, precioC: precio.get(l.clave) ?? l.precioC })), paso: 'pago', error: a.aviso || '', errores: {} }
    }
    // Directo al pago: sus datos ya están en el servidor y aquí no se ven.
    case 'RETOMAR': {
      const { compra, nombre, celular, ...retoma } = a.r
      return { ...estadoInicial(), paso: 'pago', cot: compra, retoma, cliente: { ...estadoInicial().cliente, nombre, celular }, forma: e.forma, error: a.aviso || '' }
    }
    case 'FALTAN': return faltan(e, a)
    case 'ERROR': return { ...e, error: a.error, errores: a.errores || {}, ...(a.paso && { paso: a.paso }) }
    // Ya está en el servidor: los datos del cliente no hacen falta aquí.
    case 'VENTA': return { ...estadoInicial(), paso: 'espera', venta: a.venta, nombre: e.nombre || e.cliente.nombre.trim().split(/\s+/)[0] }
    default: throw new Error(`Acción desconocida: ${a.tipo}`)
  }
}

/**
 * La compra como la espera el servidor: qué y cuánto, nunca precios.
 * `subidas` = { idDiseno: { fotos, originales } }, cuando las imágenes ya están arriba.
 */
export function paraServidor(e, subidas = {}) {
  const lineas = e.compra.flatMap(({ origen, clave, cantidad, numeros, ...l }) => (origen === 'PERSONALIZADO' ? [{
    origen, clave, cantidad, prenda: l.prenda, talla: l.talla, color: l.color, huella: l.huella, diseno: l.diseno,
    detalle: l.detalle, notas: l.notas, ...subidas[clave.split('-')[0]],
  }] : [
    ...(numeros.length ? [{ origen, clave, cantidad: numeros.length, numeros }] : []),
    ...(cantidad > numeros.length ? [{ origen, clave, cantidad: cantidad - numeros.length }] : []),
  ]))
  return { lineas, entrega: e.entrega, cliente: e.cliente, factura: e.factura }
}

const LETRAS = ['XXS', '2XS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', 'XXXL', '4XL', '5XL']
function ordenTalla(t) {
  const i = LETRAS.indexOf(String(t).split('/')[0].trim().toUpperCase())
  if (i >= 0) return 100 + i
  const n = parseInt(String(t).match(/\d+/)?.[0], 10)
  return n < 100 ? n : 200
}
export const ordenarTallas = (tallas) => [...tallas].sort((a, b) => ordenTalla(a) - ordenTalla(b))

/** [{talla, color, clave}] → una entrada por talla, con sus colores dentro. */
export function tallasDe(opciones) {
  const m = new Map()
  for (const o of opciones) m.set(o.talla, [...(m.get(o.talla) || []), o])
  return ordenarTallas(m.keys()).map((talla) => ({ talla, opciones: m.get(talla) }))
}
