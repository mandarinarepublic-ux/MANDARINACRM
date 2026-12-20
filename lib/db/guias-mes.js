// lib/db/guias-mes.js — 🚚 Las guías de un mes para el calendario (19-dic-2026).
//
// Dos fuentes, dos papeles:
//   · crm.guias_despacho       → las que YA tienen pedido. Con el alcance del
//                                Historial: un vendedor ve solo las suyas.
//   · inbox.guias_servientrega → las PENDIENTES (leídas de la foto, sin pedido).
//                                No tienen dueño: solo ADMIN y DESPACHO.
// Todo va paginado (leerTodo): PostgREST corta en 1000 sin avisar.

import { getSupabase } from '../supabase.js'
import { leerTodo } from '../leerTodo.js'
import { aplicarAlcance } from './historial.js'
import { fotoSegura } from '../consulta-guias.js'
import { rangoDelMes, diaYHoraEc, grupoDe, juntarPorNumero, motivoLegible } from '../guiasMes.js'

// array.join, nunca plantillas: ver tests/select-no-se-rompe-en-el-build.test.js
const COLS = [
  'pedido_id', 'tienda_id', 'vendedor_id', 'estado_pedido', 'ciudad_pedido',
  'clientes(nombre,celular,ciudad)',
  'guias:guias_despacho!inner(guia_id,numero_guia,transportista,fecha_despacho,foto_guia_url)',
].join(',')
const COLS_PENDIENTE = [
  'numero_guia', 'fecha_guia', 'fecha_mensaje', 'media_url', 'destino', 'destinatario',
  'celular', 'estado', 'motivo', 'pedido_sugerido', 'pruebas',
].join(',')

/** Campo de la bitácora que deja el botón de WhatsApp. */
export const CAMPO_WHATSAPP = 'GUIA_WHATSAPP'

export const puedeAsignar = (usuario) => ['ADMIN', 'DESPACHO'].includes(String(usuario?.ROL ?? '').toUpperCase())

const uno = (x) => (Array.isArray(x) ? x[0] : x) || {}

function aGuia(p, g) {
  const c = uno(p.clientes)
  return {
    id: g.guia_id, numero: String(g.numero_guia ?? '').trim(), transportista: g.transportista || '',
    ...diaYHoraEc(g.fecha_despacho), foto: fotoSegura(g.foto_guia_url),
    grupo: grupoDe(p.tienda_id), pedido_id: p.pedido_id, estado: p.estado_pedido || '',
    cliente: String(c.nombre ?? '').trim(), celular: c.celular || '',
    ciudad: String(p.ciudad_pedido || c.ciudad || '').trim(), motivo: '', sugerido: '',
  }
}

/** Las leídas por el inbox que siguen sin pedido. La fecha que vale es la impresa; si no se leyó, la del mensaje. */
async function sueltasDelMes(sb, { desde, hasta }) {
  const filtro = [
    `and(fecha_guia.gte.${desde},fecha_guia.lt.${hasta})`,
    `and(fecha_guia.is.null,fecha_mensaje.gte.${desde},fecha_mensaje.lt.${hasta})`,
  ].join(',')
  const filas = await leerTodo(() => sb.schema('inbox').from('guias_servientrega').select(COLS_PENDIENTE)
    .eq('cuenta', 'MANDI').in('estado', ['PENDIENTE', 'EXCLUIDA']).or(filtro).order('numero_guia'))

  // Una pendiente cuyo número ya está en el CRM dejó de estar pendiente (se
  // registró a mano en Despacho). Se mira en TODO el CRM, no solo en este mes.
  const yaEnCrm = new Set()
  const numeros = filas.map((g) => g.numero_guia)
  for (let i = 0; i < numeros.length; i += 150) {
    const { data, error } = await sb.from('guias_despacho').select('numero_guia').in('numero_guia', numeros.slice(i, i + 150)).limit(1000)
    if (error) throw error
    for (const x of data || []) yaEnCrm.add(String(x.numero_guia).trim())
  }
  return filas.filter((g) => !yaEnCrm.has(g.numero_guia))
}

export async function guiasDelMes({ usuario, mes }) {
  const sb = getSupabase()
  const rango = rangoDelMes(mes)
  const verPendientes = puedeAsignar(usuario)

  const [pedidos, enviadas, sueltas] = await Promise.all([
    leerTodo(() => aplicarAlcance(sb.from('pedidos').select(COLS), usuario)
      .gte('guias.fecha_despacho', rango.desde).lt('guias.fecha_despacho', rango.hasta).order('pedido_id')),
    leerTodo(() => sb.from('logs_pedidos').select('pedido_id,valor_despues,fecha')
      .eq('campo', CAMPO_WHATSAPP).gte('fecha', rango.desde).order('fecha').order('pedido_id')),
    verPendientes ? sueltasDelMes(sb, rango) : [],
  ])

  // RETIRO_TIENDA se guarda en la misma tabla, pero no es una guía.
  const asignadas = pedidos.flatMap((p) => (p.guias || []).map((g) => aGuia(p, g)))
    .filter((g) => !/RETIRO/i.test(g.transportista))
  const pendientes = sueltas.filter((g) => g.estado === 'PENDIENTE').map((g) => ({
    id: `p-${g.numero_guia}`, numero: g.numero_guia, transportista: 'SERVIENTREGA',
    ...diaYHoraEc(g.fecha_guia || g.fecha_mensaje), foto: fotoSegura(g.media_url),
    grupo: 'SIN', pedido_id: '', estado: '', cliente: String(g.destinatario ?? '').trim(),
    celular: g.celular || '', ciudad: String(g.destino ?? '').trim(),
    motivo: motivoLegible(g.motivo), sugerido: g.pedido_sugerido || '', otros: [],
    pruebas: Array.isArray(g.pruebas) ? g.pruebas : [],
  }))

  const avisada = new Map(enviadas.map((l) => [`${l.pedido_id}|${l.valor_despues}`, l.fecha]))
  const guias = [...juntarPorNumero(asignadas), ...pendientes]
    .map((g) => ({ ...g, avisada: avisada.get(`${g.pedido_id}|${g.numero}`) || '' }))
    .sort((a, b) => `${b.dia}${b.hora}`.localeCompare(`${a.dia}${a.hora}`))
  return { mes, guias, excluidas: sueltas.length - pendientes.length, puedeAsignar: verPendientes }
}

/** UNA guía por su id, con el alcance del usuario: null si no existe o no le toca. */
export async function guiaPorId({ usuario, guiaId }) {
  if (!/^[0-9a-f-]{36}$/i.test(String(guiaId ?? ''))) return null
  const { data, error } = await aplicarAlcance(getSupabase().from('pedidos').select(COLS), usuario)
    .eq('guias.guia_id', guiaId).limit(1)
  if (error) throw error
  const p = data?.[0]
  return p?.guias?.[0] ? { ...aGuia(p, p.guias[0]), tienda_id: p.tienda_id } : null
}

/** Cuándo se le mandó ya esta guía con el botón (ISO), o ''. */
export async function avisoPrevio(pedidoId, numero) {
  const { data, error } = await getSupabase().from('logs_pedidos').select('fecha')
    .eq('pedido_id', pedidoId).eq('campo', CAMPO_WHATSAPP).eq('valor_despues', numero)
    .order('fecha', { ascending: false }).limit(1)
  if (error) throw error
  return data?.[0]?.fecha || ''
}
