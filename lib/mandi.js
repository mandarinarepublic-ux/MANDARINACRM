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

// El dictado escribe los números como quiere: «siete mil ciento treinta y tres»,
// «setenta y uno treinta y tres», «7 mil 133»…
const PALABRAS = new Map(Object.entries({
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26,
  veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600,
  setecientos: 700, ochocientos: 800, novecientos: 900, mil: 1000,
}))

/** Cambia las palabras-número por cifras; lo que se dice por partes se pega: «setenta y uno treinta y tres» → 7133. */
function numerosEnCifras(t) {
  const tokens = t.split(/\s+/)
  const clave = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
  const salida = []
  let i = 0
  while (i < tokens.length) {
    const inicio = i
    const partes = []   // trozos ya cerrados, se pegan como texto
    let valor = null    // número que se está armando
    let cabe = 0        // lo siguiente se suma solo si es menor que esto
    let palabras = 0
    for (; i < tokens.length; i++) {
      let k = clave(tokens[i])
      if (k === 'y' && cabe === 10 && PALABRAS.get(clave(tokens[i + 1])) < 10) k = clave(tokens[++i])
      const cifras = /^\d+$/.test(k)
      if (!cifras && !PALABRAS.has(k)) break
      const n = cifras ? Number(k) : PALABRAS.get(k)
      if (!cifras) palabras++
      if (n === 1000 && !cifras) {
        valor = (valor || 1) * 1000; cabe = 1000
        continue
      }
      if (valor !== null && n > 0 && n < cabe) valor += n
      else {
        if (valor !== null) partes.push(String(valor))
        // Las cifras con cero delante («099») no pueden pasar por Number.
        if (cifras && k[0] === '0') { partes.push(k); valor = null; cabe = 0; continue }
        valor = n
      }
      cabe = cifras ? 0 : n >= 100 ? 100 : n >= 20 && n % 10 === 0 ? 10 : 0
    }
    if (valor !== null) partes.push(String(valor))
    const numero = partes.join('')
    if (palabras && i - inicio > 1 && numero.length >= 3) salida.push(numero)
    else if (i > inicio) salida.push(...tokens.slice(inicio, i))
    else salida.push(tokens[i++])
  }
  return salida.join(' ')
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
  // «71:33» y «7,133»: el dictado toma el número por una hora o por un monto.
  const num = numerosEnCifras(t).match(/\+?\(?\d(?:[\d\s+#().-]|[,:](?=\d))*/)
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
  // ☠️ NUNCA decir que está atrasado ni la fecha vencida: el cliente está delante
  // y lo oye (Rodrigo, 16-dic-2026). Esta frase le avisa a quien atiende.
  if (dias < 0) return 'Confirma la fecha de entrega con el taller.'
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

const LUGARES = [['foto_pecho_url', 'Pecho'], ['foto_espalda_url', 'Espalda'], ['foto_manga_d_url', 'Manga derecha'], ['foto_manga_i_url', 'Manga izquierda']]

/** Todas las fotos de la prenda, sin repetir la que se subió en dos lugares. */
function fotosDe(i) {
  const fotos = LUGARES.map(([campo, lugar]) => ({ url: txt(i[campo]), lugar })).filter((f) => /^https:\/\//i.test(f.url))
  return fotos.filter((f, k) => fotos.findIndex((g) => g.url === f.url) === k)
}

/** El archivo de una foto, sin carpeta ni «?v=»: sirve para saber si dos direcciones son la misma. */
export const archivoDe = (url) => txt(url).split('?')[0].split('/').pop()

// «Hoodie Personalizado» coincide con un producto genérico: sus fotos le enseñarían
// al taller un diseño que NO es el del cliente. Ni por nombre ni por variante.
export const esGenerico = (nombre) => /personaliz/i.test(txt(nombre))

/** `shopify_variant_id` trae dos cosas: la variante (pedido web) o «producto_talla» (buscador del CRM). */
export function gidDeVariante(v) {
  const m = txt(v).match(/^(?:gid:.*\/)?(\d{6,})(_.*)?$/)
  return m ? `gid://shopify/${m[2] ? 'Product' : 'ProductVariant'}/${m[1]}` : ''
}

/** El producto de la tienda que corresponde a la prenda; si hay duda, ninguno. Primero el nombre, luego la foto. */
export function productoDe(item, catalogo) {
  const uno = (l) => (l.length === 1 ? l[0] : null)
  const nombre = txt(item.producto_nombre)
  const foto = /cdn\.shopify\.com/.test(txt(item.foto_pecho_url)) ? archivoDe(item.foto_pecho_url) : ''
  const p = uno(catalogo.filter((c) => nombre && txt(c.title) === nombre)) || uno(catalogo.filter((c) => foto && archivoDe(c.image) === foto))
  return p && !esGenerico(p.title) && !esGenerico(nombre) ? p : null
}

/** Frente o espalda, solo si la descripción o el archivo lo dicen sin dudas. */
export function lugarDeFoto(alt, url) {
  const t = `${txt(alt)} ${archivoDe(url)}`.toLowerCase().replace(/[^a-záéíóúñ0-9]+/g, ' ')
  const espalda = /\b(espaldas?|trasera|posterior|back)\b/.test(t)
  const frente = /\b(frente(?! al? )|frontal|delantera|front)\b/.test(t)
  return espalda === frente ? '' : espalda ? 'Espalda' : 'Frente'
}

const MAX_FOTOS_TIENDA = 8
function fotosTienda(i, propias) {
  const ya = new Set(propias.map((f) => archivoDe(f.url)))
  return (i.galeria || [])
    .filter((f) => /^https:\/\//i.test(txt(f.url)) && !ya.has(archivoDe(f.url)))
    .slice(0, MAX_FOTOS_TIENDA)
    .map((f, n) => ({ url: txt(f.url), lugar: lugarDeFoto(f.alt, f.url) || `Foto ${n + 1}`, tienda: true }))
}

/** Lista blanca de lo que sale a la pantalla: sin cédula, dirección ni celular completo. */
export function tarjetaMandi({ pedido, items = [], cliente, guia, etapa, ahora }) {
  const e = estadoMandi({ pedido, etapa, guia, ahora })
  const cel = soloDigitos(cliente?.celular)
  const saldo = Math.max(0, (Number(pedido.monto_total) || 0) + (Number(pedido.valor_envio) || 0) - (Number(pedido.monto_abonado) || 0))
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
    prendas: items.filter((i) => !i.eliminado).map((i) => [i, fotosDe(i)]).map(([i, propias]) => [i, [...propias, ...fotosTienda(i, propias)]]).map(([i, fotos]) => ({
      nombre: txt(i.producto_nombre), talla: txt(i.talla), color: txt(i.color),
      cantidad: parseInt(i.cantidad, 10) || 1,
      fotos,
      // ☠️ No quitar: Mandi queda abierta días en el celular y la pantalla de antes del 20-dic lee `foto`.
      foto: fotos[0]?.url || '',
    })),
  }
}

/** Lo que Mandi dice en voz alta. Sin montos ni apellidos: hay gente delante. */
export function dichoMandi(pedidos, buscado = '') {
  // Se dice QUÉ se buscó: si el micrófono oyó otra cosa, se nota aquí.
  if (!pedidos?.length) return `No encontré ningún pedido ${buscado ? `de «${buscado}»` : 'con ese dato'}. Revisa que esté bien o prueba con otro dato.`
  const clientes = new Set(pedidos.map((p) => p.cliente.toLowerCase()))
  if (clientes.size > 1) return `Encontré ${pedidos.length} pedidos de distintos clientes. Elige el correcto.`
  const p = pedidos[0]
  const nombre = p.cliente.split(/\s+/)[0]?.toLowerCase() || ''
  const quien = nombre ? `Pedido de ${nombre[0].toUpperCase()}${nombre.slice(1)}. ` : ''
  return `${quien}${p.frase}${pedidos.length > 1 ? ` Tiene ${pedidos.length} pedidos: los ves abajo.` : ''}`
}
