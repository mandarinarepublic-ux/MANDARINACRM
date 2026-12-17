// lib/mandi.js — Mandi, la ayudante de la tienda (/mandi). Puro: sin base ni red.
//
// Responde «¿cómo va el pedido?» SIN IA: cada frase sale del estado guardado.
// ☠️ COMPLETADO no prueba una entrega: 491 pedidos de 90 días están cerrados sin
// guía (16-dic-2026). Nunca decir «entregado» si el pedido no lo dice.
import { parseFechaCalendario, diasHastaEntrega, hoyEcuador } from './parseFecha.js'
import { soloDigitos, tieneSaldoPendiente } from './seguimientoPublico.js'

export const MAX_PEDIDOS = 6
const CERRADOS = new Set(['COMPLETADO', 'ENTREGADO'])
const txt = (v) => String(v ?? '').trim()

// Lo que la gente dice ALREDEDOR del dato. Solo se quita de las puntas, nunca del
// medio: «María de la Torre» conserva su «de la».
const RELLENO = new Set(`hola buenos buenas dias tardes noches mandi por favor porfa porfavor gracias
  quiero quisiera queria necesito puedes podrias me nos le saber ver buscar busca buscame busco revisa revisar revisame
  consultar consulta dime decirme ayudame si hay existe existen tiene tienen tengo algun alguna algunos un una unos el la los las lo
  mi su sus de del a al para en con que cual como cuando donde va van esta estan es son sobre por y o no ya
  pedido pedidos orden ordenes compra compras nombre llama llamo se soy cliente clienta senor senora sr sra
  numero nro celular telefono cedula estado entrega listo lista`.split(/\s+/))

const esRelleno = (p) => RELLENO.has(p.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''))

function sinRelleno(t) {
  const p = t.split(/\s+/).map((x) => x.replace(/^[^\p{L}\p{N}+]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean)
  while (p.length && esRelleno(p[0])) p.shift()
  while (p.length && esRelleno(p[p.length - 1])) p.pop()
  return p.join(' ')
}

function terminoNumero(t) {
  const d = soloDigitos(t)
  if (/^(593|0)?9\d{8}$/.test(d)) return { tipo: 'celular', termino: d.slice(-9) }
  if (d.length <= 6) return d.length >= 3 ? { tipo: 'numero', termino: d.replace(/^0+/, '') } : null
  return { tipo: 'documento', termino: d }
}

/**
 * Qué se busca. Acepta el dato solo o la frase entera («quiero saber si hay algún
 * pedido de…»): se dicta, y la gente habla en frases. Un celular se reduce a 9
 * dígitos: en la base hay 09…, 9… y 593….
 */
export function terminoMandi(q) {
  const t = txt(q).slice(0, 200)
  const id = t.match(/(?<![\p{L}\p{N}])[a-z]{3}-[a-z]+-\d+/iu)
  if (id) return { tipo: 'pedido', termino: id[0].toUpperCase() }
  const num = t.match(/\+?\(?\d[\d\s+#().-]*/)
  if (num && soloDigitos(num[0]).length >= 3) return terminoNumero(num[0])
  const nombre = sinRelleno(t).slice(0, 60)
  return nombre.length >= 3 ? { tipo: 'nombre', termino: nombre } : null
}

/**
 * De lo que encontró el Historial, lo que se muestra. Un número corto es el del
 * PEDIDO: «7440» también coincide con celulares que lo contienen y esos no van.
 */
export function elegirPedidos(pedidos, b) {
  let lista = (pedidos || []).filter((p) => p.ESTADO_PEDIDO !== 'CANCELADO' || b.tipo === 'pedido' || b.tipo === 'numero')
  if (b.tipo === 'numero') lista = lista.filter((p) => p.PEDIDO_ID.split('-').pop().replace(/^0+/, '') === b.termino)
  if (b.tipo === 'pedido') lista = lista.filter((p) => p.PEDIDO_ID === b.termino)
  // Primero lo que sigue abierto; el orden por fecha que trae la base se conserva.
  const abierto = (p) => (CERRADOS.has(p.ESTADO_PEDIDO) || p.ESTADO_PEDIDO === 'CANCELADO' ? 1 : 0)
  return [...lista].sort((a, c) => abierto(a) - abierto(c))
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export function fechaHablada(v) {
  const f = v ? parseFechaCalendario(v) : null
  return f && !Number.isNaN(f.getTime()) ? `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}` : ''
}

function frasePlazo(v, ahora) {
  const cuando = fechaHablada(v)
  if (!cuando) return 'No tiene fecha de entrega anotada.'
  // El servidor corre en UTC: desde las 19:00 de Ecuador su «hoy» ya es mañana.
  const dias = diasHastaEntrega(v, ahora ?? parseFechaCalendario(hoyEcuador()))
  if (dias < 0) return `La entrega era el ${cuando}: está atrasado.`
  if (dias === 0) return 'La entrega está prevista para hoy.'
  if (dias === 1) return 'La entrega está prevista para mañana.'
  return `La entrega está prevista para el ${cuando}.`
}

/** @returns {{ tono:'bien'|'proceso'|'ojo', titulo:string, frase:string }} */
export function estadoMandi({ pedido, etapa, guia, ahora }) {
  const estado = txt(pedido?.estado_pedido).toUpperCase()
  const plazo = () => frasePlazo(pedido?.fecha_entrega_prometida, ahora)
  if (estado === 'CANCELADO') return { tono: 'ojo', titulo: 'Cancelado', frase: 'Este pedido está cancelado.' }
  if (estado === 'ENTREGADO') return { tono: 'bien', titulo: 'Entregado', frase: 'Este pedido ya consta como entregado.' }
  if (guia?.numero) {
    return { tono: 'bien', titulo: 'Enviado', frase: `Ya se envió por ${nombreCourier(guia.transportista)}.` }
  }
  if (estado === 'COMPLETADO') return { tono: 'ojo', titulo: 'Cerrado, sin guía', frase: 'Este pedido figura como cerrado y no tiene guía. Confirma si ya lo retiraron.' }
  if (estado === 'DESPACHO') return { tono: 'bien', titulo: 'Listo, en despacho', frase: 'Las prendas ya están terminadas y el pedido está en despacho. Confirma si ya llegó a la tienda.' }
  if (estado === 'EN_FABRICA') {
    const t = etapa >= 2 ? 'En producción' : etapa === 1 ? 'En diseño' : 'En la fila del taller'
    const f = etapa >= 2 ? 'Las prendas están en producción.' : etapa === 1 ? 'El diseño se está preparando.' : 'El pedido está en la fila del taller.'
    return { tono: 'proceso', titulo: t, frase: `${f} ${plazo()}` }
  }
  if (estado.startsWith('PENDIENTE')) return { tono: 'ojo', titulo: 'Por confirmar', frase: 'Este pedido todavía no entra al taller: falta confirmarlo.' }
  return { tono: 'ojo', titulo: estado || 'Sin estado', frase: 'Revisa este pedido en el CRM.' }
}

export function nombreCourier(v) {
  const t = txt(v).toLowerCase()
  return t ? t[0].toUpperCase() + t.slice(1) : 'courier'
}

/** Lista blanca de lo que sale a la pantalla: sin cédula, dirección ni celular completo. */
export function tarjetaMandi({ pedido, items = [], cliente, guia, etapa, ahora }) {
  const e = estadoMandi({ pedido, etapa, guia, ahora })
  const cel = soloDigitos(cliente?.celular)
  const saldo = Math.max(0, (Number(pedido.monto_total) || 0) - (Number(pedido.monto_abonado) || 0))
  return {
    id: pedido.pedido_id,
    numero: String(pedido.pedido_id).split('-').pop(),
    tienda: pedido.tienda_id === 'INDSTORE' ? 'IND' : pedido.tienda_id === 'MANDARINA' ? 'Mandarina' : txt(pedido.tienda_id),
    cliente: txt(cliente?.nombre),
    celular: cel ? `••• ${cel.slice(-3)}` : '',
    ...e,
    entrega: fechaHablada(pedido.fecha_entrega_prometida),
    guia: guia?.numero ? { numero: txt(guia.numero), transportista: nombreCourier(guia.transportista) } : null,
    saldo: tieneSaldoPendiente(pedido) ? Number(saldo.toFixed(2)) : 0,
    prendas: items.filter((i) => !i.eliminado).map((i) => ({
      nombre: txt(i.producto_nombre), talla: txt(i.talla), color: txt(i.color),
      cantidad: parseInt(i.cantidad, 10) || 1,
      foto: [i.foto_pecho_url, i.foto_espalda_url, i.foto_manga_d_url, i.foto_manga_i_url].find((u) => /^https:\/\//i.test(txt(u))) || '',
    })),
  }
}

/** Lo que Mandi dice en voz alta. Sin montos ni apellidos: hay gente delante. */
export function dichoMandi(pedidos) {
  if (!pedidos?.length) return 'No encontré ningún pedido con ese dato. Revisa el número o prueba con el nombre.'
  const clientes = new Set(pedidos.map((p) => p.cliente.toLowerCase()))
  if (clientes.size > 1) return `Encontré ${pedidos.length} pedidos de distintos clientes. Elige el correcto.`
  const p = pedidos[0]
  const nombre = p.cliente.split(/\s+/)[0]?.toLowerCase() || ''
  const quien = nombre ? `Pedido de ${nombre[0].toUpperCase()}${nombre.slice(1)}. ` : ''
  return `${quien}${p.frase}${pedidos.length > 1 ? ` Tiene ${pedidos.length} pedidos: los ves abajo.` : ''}`
}
