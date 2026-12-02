export const dynamic = 'force-dynamic'

import { requireAdmin } from '@/lib/auth'
import { getSupabase } from '@/lib/supabase'
import { registrarEvento } from '@/lib/eventos'
import { contextoDeError } from '@/lib/detalle-evento'
import { hoyEcuador } from '@/lib/parseFecha'
import { parsearFiltros, rangoComparado, tramoSerieDiaria } from '@/lib/tablero'

// El tablero de ADMIN del INICIO (dic-2026).
//
// ☠️ SOLO ADMIN, verificado contra la BASE (`requireAdmin`), no contra la
// cookie: aquí están los números de toda la casa. Los demás roles siguen con
// /api/inicio y `crm.resumen_inicio`, que no se tocaron.
//
// Las fechas no se arman aquí: `lib/tablero.js` decide el período, contra qué
// se compara y qué tramo pinta el gráfico diario (tiene pruebas). La base
// recibe fechas ya resueltas y solo suma (`crm.tablero_admin`).
export async function GET(request) {
  const params = Object.fromEntries(new URL(request.url).searchParams)
  let usuario = null
  try {
    const admin = await requireAdmin(request)
    if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status })
    usuario = admin.usuario

    const hoy = hoyEcuador()
    const f = parsearFiltros(new URL(request.url).searchParams, hoy)
    const comparado = rangoComparado(f.desde, f.hasta, f.comparar)
    const serie = tramoSerieDiaria(f.desde, f.hasta, hoy)

    const { data, error } = await getSupabase().rpc('tablero_admin', {
      p_desde: f.desde,
      p_hasta: f.hasta,
      p_cmp_desde: comparado?.desde ?? null,
      p_cmp_hasta: comparado?.hasta ?? null,
      p_serie_desde: serie?.desde ?? null,
      p_serie_hasta: serie?.hasta ?? null,
      p_tienda: f.tienda,
      p_vendedor: f.vendedor,
      p_origen: f.origen,
      p_pago: f.pago,
      p_ciudad: f.ciudad,
    })
    if (error) throw error

    return Response.json({
      tablero: data,
      periodo: { desde: f.desde, hasta: f.hasta },
      comparado,
      comparar: f.comparar,
      esDeEntrada: f.esDeEntrada,
    })
  } catch (e) {
    console.error('GET /api/inicio/tablero:', e)
    await registrarEvento({
      fuente: 'supabase', nivel: 'error',
      mensaje: `El tablero de ADMIN del Inicio falló al cargar: ${e.message}`,
      detalle: contextoDeError({ error: e, ruta: '/api/inicio/tablero', usuario, params }),
    })
    return Response.json({ error: e.message }, { status: 500 })
  }
}
