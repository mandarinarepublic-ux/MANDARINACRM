export const dynamic = 'force-dynamic'

import { usuarioDeSesion } from '@/lib/auth'
import { tieneTableroPropio } from '@/lib/tiendasUsuario'
import { getSupabase } from '@/lib/supabase'
import { cajaDeResponsable } from '@/lib/db/caja'
import { NOMBRE_AUTOSERVICIO } from '@/lib/rutasAutoservicio'
import { registrarEvento } from '@/lib/eventos'
import { contextoDeError } from '@/lib/detalle-evento'
import { hoyEcuador } from '@/lib/parseFecha'
import { parsearFiltros, rangoComparado, tramoSerieDiaria, recortarTableroPropio } from '@/lib/tablero'

// El tablero de ADMIN del INICIO (dic-2026).
//
// ☠️ Quién entra se verifica contra la BASE (`usuarioDeSesion`), no contra la
// cookie: aquí están los números de toda la casa.
//   · ADMIN ve todo.
//   · Quien tiene el permiso MI_TABLERO (2-dic-2026, Jackeline) ve SOLO sus
//     ventas: el vendedor lo pone esta ruta con el NOMBRE de la base (es lo que
//     guarda `pedidos.vendedor_id`) y el `?vendedor=` del navegador se borra.
//     Además `porVendedor`, que ignora el filtro de vendedor a propósito, se
//     recorta a lo suyo (`recortarTableroPropio`).
//   · Los demás: 403. Siguen con /api/inicio y `crm.resumen_inicio`.
//
// Las fechas no se arman aquí: `lib/tablero.js` decide el período, contra qué
// se compara y qué tramo pinta el gráfico diario (tiene pruebas). La base
// recibe fechas ya resueltas y solo suma (`crm.tablero_admin`).
export async function GET(request) {
  const params = Object.fromEntries(new URL(request.url).searchParams)
  let usuario = null
  try {
    const sesion = await usuarioDeSesion()
    if (!sesion.ok) return Response.json({ error: sesion.error }, { status: sesion.status })
    usuario = sesion.usuario
    const esAdmin = usuario.ROL === 'ADMIN'
    if (!esAdmin && !tieneTableroPropio(usuario)) {
      return Response.json({ error: 'Este panel no está habilitado para tu usuario' }, { status: 403 })
    }
    const propio = !esAdmin
    // ☠️ Sin nombre, `p_vendedor` viajaría null = SIN filtro = la casa entera.
    if (propio && !String(usuario.NOMBRE || '').trim()) {
      return Response.json({ error: 'Tu usuario no tiene nombre de vendedor' }, { status: 403 })
    }

    const hoy = hoyEcuador()
    const searchParams = new URL(request.url).searchParams
    if (propio) searchParams.delete('vendedor')
    const f = parsearFiltros(searchParams, hoy)
    const comparado = rangoComparado(f.desde, f.hasta, f.comparar)
    const serie = tramoSerieDiaria(f.desde, f.hasta, hoy)

    // Quien lleva la caja de la tienda ve también lo que se vendió en la tablet.
    const extra = propio && (await cajaDeResponsable(usuario.USUARIO_ID)) ? NOMBRE_AUTOSERVICIO : null

    const { data, error } = await getSupabase().rpc('tablero_admin', {
      p_desde: f.desde,
      p_hasta: f.hasta,
      p_cmp_desde: comparado?.desde ?? null,
      p_cmp_hasta: comparado?.hasta ?? null,
      p_serie_desde: serie?.desde ?? null,
      p_serie_hasta: serie?.hasta ?? null,
      p_tienda: f.tienda,
      p_vendedor: propio ? usuario.NOMBRE : f.vendedor,
      p_origen: f.origen,
      p_pago: f.pago,
      p_ciudad: f.ciudad,
      p_vendedor_extra: extra,
    })
    if (error) throw error

    return Response.json({
      tablero: propio ? recortarTableroPropio(data, usuario.NOMBRE, extra) : data,
      propio,
      ajuste: f.ajuste,
      periodo: { desde: f.desde, hasta: f.hasta },
      comparado,
      comparar: f.comparar,
      esDeEntrada: f.esDeEntrada,
    })
  } catch (e) {
    console.error('GET /api/inicio/tablero:', e)
    await registrarEvento({
      fuente: 'supabase', nivel: 'error',
      mensaje: `El tablero del Inicio falló al cargar: ${e.message}`,
      detalle: contextoDeError({ error: e, ruta: '/api/inicio/tablero', usuario, params }),
    })
    return Response.json({ error: e.message }, { status: 500 })
  }
}
