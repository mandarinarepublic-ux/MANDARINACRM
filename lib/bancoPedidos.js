// lib/bancoPedidos.js — Lo puro de BANCO Y PEDIDOS (25-dic-2026).
//
// Responde una sola pregunta: «¿entró este pago?». La hacen Rodrigo (pantalla
// /dashboard/banco-pedidos) y el loop del inbox (POST /api/banco-consulta).
// ☠️ SOLO CONSULTA (Rodrigo, 25-dic): no crea pedidos, no registra pagos, no le
// escribe a nadie. Un cobro sin pedido es normal: Jackeline registra en la noche.
//
// Sin red ni Supabase: se prueba directo (tests/banco-pedidos.test.js).

// SOLO Rodrigo. Por id y no por permiso, a propósito: hay otros ADMIN y un ADMIN
// puede darse cualquier permiso desde la pantalla de Usuarios.
export const VISOR_BANCO = 'uuid-001'
export const puedeVerBanco = (u) => !!u && (u.USUARIO_ID ?? u.id) === VISOR_BANCO && (u.ROL ?? u.rol) === 'ADMIN'

export const ESTADOS = {
  si_entro:   { titulo: 'Sí entró',              tono: 'si' },
  otro_valor: { titulo: 'Entró con otro valor',  tono: 'ojo' },
  ya_usado:   { titulo: 'Ya está usado',         tono: 'ojo' },
  parecido:   { titulo: 'Hay uno parecido',      tono: 'ojo' },
  no_aparece: { titulo: 'No aparece',            tono: 'no' },
}

export const normal = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
/** Solo dígitos y sin ceros delante; '' si no parece un comprobante (menos de 6). */
export function comprobanteLimpio(s) {
  const d = String(s ?? '').replace(/\D/g, '').replace(/^0+/, '')
  return d.length >= 6 ? d : ''
}
export const cola9 = (s) => { const d = String(s ?? '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : '' }
const cent = (n) => Math.round(Number(n) * 100)
const plata = (n) => `$${(Number(n) || 0).toFixed(2)}`
export const bancoCorto = (b) => String(b || '').replace(/^Banco /, '')

export function fechaEcuador(iso) {
  const d = new Date(iso)
  return isNaN(d) ? '' : d.toLocaleString('es-EC', {
    timeZone: 'America/Guayaquil', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
  })
}

/** «25», «17,50», «$1.234,50», «1234.5» → número. null si no es un valor. */
export function leerValor(v) {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : null
  let s = String(v ?? '').replace(/[$\s]/g, '')
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  else s = s.replace(/,(?=\d{3}(\D|$))/g, '')
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  const n = Math.round(Number(s) * 100) / 100
  return n > 0 && n < 100000 ? n : null
}

const usado = (a) => (a.pagos || []).reduce((s, p) => s + cent(p.monto), 0)
const TOLERANCIA = 5 // centavos

/** Cómo está un aviso del banco frente a los pedidos. */
export function estadoAviso(a) {
  if (!(a.pagos || []).length) return 'sin'
  if (usado(a) > cent(a.valor) + TOLERANCIA || (a.repetidos || []).length) return 'doble'
  return 'con'
}

/** Mandarina: su pedido lo es; sin pedido, lo que diga el link; sin pista, se muestra. */
export function esMandarina(a) {
  if ((a.pagos || []).length) return a.pagos.some((p) => p.tienda === 'MANDARINA')
  return !a.link_tienda || a.link_tienda === 'MANDARINA'
}

/** Los únicos pedidos de la tienda son los de Jackeline. Es una pista, no un hecho. */
export function probableTienda(a) {
  return !(a.pagos || []).length && a.banco !== 'PayPhone' && !a.consultado
}

const deMandarina = (l) => (l || []).filter((p) => p.tienda === 'MANDARINA')
const pedidosDe = (a) => [...new Set(deMandarina(a.pagos).map((p) => p.pedido))]
function describir(a) {
  const partes = [`${a.nombre || 'Sin nombre'}, ${plata(a.valor)}, ${bancoCorto(a.banco)}, ${fechaEcuador(a.fecha)}.`]
  const p = deMandarina(a.pagos), otros = (a.pagos || []).length - p.length
  partes.push(p.length
    ? `Relacionado con ${p.map((x) => `${x.pedido} (${x.cliente || 'sin nombre'}, ${x.celular || 'sin celular'})`).join(' y ')}${otros ? ' y con la otra tienda' : ''}.`
    : 'Todavía no tiene pedido.')
  return partes.join(' ')
}
const respuesta = (estado, detalle, a = null, accion = null) => ({
  estado, titulo: ESTADOS[estado].titulo, detalle,
  // Qué diría hacer con las reglas que aprobó Rodrigo. En la prueba solo se anota.
  accion: accion || (estado === 'si_entro' ? 'confirmar' : estado === 'no_aparece' ? 'esperar' : 'preguntar'),
  movimiento_id: a?.id ?? null, banco: a ? bancoCorto(a.banco) : null, pedidos: a ? pedidosDe(a) : [],
})

const palabras = (s) => [...new Set(normal(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 4))]
function mismoNombre(a, nombre) {
  const buscadas = palabras(nombre), tiene = palabras(a.nombre)
  const n = buscadas.filter((w) => tiene.includes(w)).length
  return n >= 2
}

// De la otra tienda se dice que está usado, sin nombre, celular ni pedido.
const deOtraTienda = (a = null) => ({
  ...respuesta('ya_usado', 'Ese pago es de la otra tienda. No sirve para un pedido de Mandarina.', a), pedidos: [],
})

/** El aviso encontrado por su comprobante. */
function porComprobante(a, valor) {
  if (!esMandarina(a)) return deOtraTienda(a)
  if (Math.abs(cent(a.valor) - cent(valor)) > TOLERANCIA) {
    return respuesta('otro_valor', `Entró por ${plata(a.valor)}, no por ${plata(valor)}. ${describir(a)}`, a)
  }
  const ya = usado(a)
  if (ya > 0) {
    const libre = cent(a.valor) - ya
    return respuesta('ya_usado', `${describir(a)} ${libre > TOLERANCIA
      ? `Quedan ${plata(libre / 100)} sin usar.` : 'No sirve para otro pedido.'}`, a)
  }
  // Guayaquil siempre lo decide Rodrigo.
  return respuesta('si_entro', `${describir(a)} Nadie lo ha usado.`, a, /guayaquil/i.test(a.banco) ? 'preguntar' : null)
}

/**
 * ¿Entró este pago?
 * @param q { valor, comprobante, nombre }
 * @param avisos lo que devuelve mm_banco_pedidos
 * @param extra { link, registrados } — link de pago ya consultado (elegirLink) y
 *        pagos del CRM que llevan ese comprobante (para DeUna, que no avisa).
 */
export function consultar(q, avisos, { link = null, registrados = [], ahora = Date.now() } = {}) {
  const valor = leerValor(q.valor), comp = comprobanteLimpio(q.comprobante)
  if (comp) {
    const lista = avisos.filter((a) => comprobanteLimpio(a.comprobante) === comp)
      .sort((x, y) => Math.abs(cent(x.valor) - cent(valor)) - Math.abs(cent(y.valor) - cent(valor)) || new Date(y.fecha) - new Date(x.fecha))
    if (lista.length) return porComprobante(lista[0], valor)
    if (registrados.length) {
      if (registrados.some((r) => r.tienda !== 'MANDARINA')) return deOtraTienda()
      const peds = [...new Set(registrados.map((r) => r.pedido))]
      return { ...respuesta('ya_usado', `El banco no mandó aviso, pero ese comprobante ya está registrado en ${registrados
        .map((r) => `${r.pedido} (${r.cliente || 'sin nombre'}, ${r.celular || 'sin celular'}, ${plata(r.monto)})`).join(' y ')}.`), pedidos: peds }
    }
  }
  if (link?.estado === 'PAGADO') {
    const a = link.transaction_id && avisos.find((x) => x.banco === 'PayPhone' && comprobanteLimpio(x.comprobante) === comprobanteLimpio(link.transaction_id))
    if (a) return porComprobante(a, valor)
    if (link.registrados?.length) {
      if (link.registrados.some((r) => r.tienda !== 'MANDARINA')) return deOtraTienda()
      return { ...respuesta('ya_usado', `El link de ${plata(link.valor)} está pagado, pero ya está registrado en ${link.registrados.map((r) => r.pedido).join(' y ')}.`), pedidos: link.registrados.map((r) => r.pedido) }
    }
    // Sin n.º de transacción, o si es de dLocal, no hay cómo asegurar que nadie lo usó: decide Rodrigo.
    const seguro = link.proveedor === 'PAYPHONE' && !!comprobanteLimpio(link.transaction_id)
    return { ...respuesta('si_entro', `${link.proveedor === 'DLOCAL' ? 'dLocal' : 'PayPhone'} tiene pagado el link de ${plata(link.valor)} enviado al ${link.celular}${link.transaction_id ? `, transacción ${link.transaction_id}` : ''}. No encontré un pedido con ese pago.`, null, seguro ? null : 'preguntar'), banco: link.proveedor === 'DLOCAL' ? 'dLocal' : 'PayPhone' }
  }
  if (q.nombre) {
    const desde = ahora - 30 * 86400000
    const lista = avisos.filter((a) => esMandarina(a) && cent(a.valor) === cent(valor) && new Date(a.fecha) >= desde && mismoNombre(a, q.nombre))
      .sort((x, y) => (usado(x) > 0) - (usado(y) > 0) || new Date(y.fecha) - new Date(x.fecha))
    if (lista.length) return respuesta('parecido', `${describir(lista[0])} Coinciden nombre y valor, no el comprobante.`, lista[0])
  }
  if (link) return respuesta('no_aparece', `Hay un link de ${plata(link.valor)} enviado al ${link.celular}, pero todavía no está pagado.`)
  return respuesta('no_aparece', 'El banco no ha avisado de ese pago. No significa que sea falso.')
}

/** De los links de ese celular y valor, el que manda: pagado y libre > pagado > el más nuevo. */
export function elegirLink(links) {
  const peso = (l) => (l.estado === 'PAGADO' ? (l.registrados?.length ? 1 : 2) : 0)
  return [...(links || [])].sort((a, b) => peso(b) - peso(a) || new Date(b.creado_en) - new Date(a.creado_en))[0] || null
}

/** Valida lo que llega por la API. */
export function validarConsulta(b) {
  const t = (v, n) => String(v ?? '').trim().slice(0, n)
  const q = {
    valor: leerValor(b?.valor), comprobante: t(b?.comprobante, 40), nombre: t(b?.nombre, 120),
    celular: cola9(b?.celular), pedido: t(b?.pedido, 40),
    regla_actual: ['confirmar', 'preguntar'].includes(b?.regla_actual) ? b.regla_actual : null,
  }
  if (!q.valor) return { error: 'Escribe un valor mayor a cero.' }
  if (!comprobanteLimpio(q.comprobante) && palabras(q.nombre).length < 2 && !q.celular) {
    return { error: 'Escribe el comprobante (6 números o más) o el nombre y apellido de quien pagó.' }
  }
  return { q }
}
