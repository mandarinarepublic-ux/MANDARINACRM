'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { formatoUSD } from '@/lib/dinero'
import { filasSeleccionables, totalFilas, etiquetaDiaLarga } from '@/lib/grafico'
import { etiquetaPeriodo, promedioDiario, diasDeAtraso, comparacionParcial, serieDiasDelPeriodo } from '@/lib/tablero'
import BarraFiltrosInicio, { ETIQUETAS_ORIGEN, ETIQUETAS_PAGO } from '@/components/inicio/BarraFiltrosInicio'
import RepartoBarra from '@/components/inicio/RepartoBarra'
import TarjetasKpi from '@/components/inicio/TarjetasKpi'
import GraficoEvolutivo from '@/components/inicio/GraficoEvolutivo'
import GraficoBarras from '@/components/GraficoBarras'

// El panel de ADMIN del INICIO (dic-2026).
//
// Lee de /api/inicio/tablero (→ crm.tablero_admin). Lo ven ADMIN (todo) y
// quien tiene el permiso MI_TABLERO (`propio`: solo SUS ventas; el recorte lo
// hace el SERVIDOR, esta pantalla solo esconde lo que ahí no aplica). Los demás
// roles siguen con /api/inicio y crm.resumen_inicio, sin cambios.
//
// ☠️ Los filtros NO se guardan entre visitas, igual que antes: Inicio es la
// pantalla que todos miran de reojo, y devolverle a alguien un filtro que no
// acaba de poner es fabricar el engaño de que lo filtrado es el total.

// Nombre y color de cada tienda. NO es la lista de tiendas que se pintan —esa
// sale de los datos—, solo el vestuario de las que conocemos.
export const TIENDAS = {
  MANDARINA: { label: '🍊 Mandarina Republic', color: '#FF6B00' },
  INDSTORE:  { label: 'Indstore',              color: '#E91E8C' },
  YAW:       { label: 'YAW',                   color: '#6C3FC5' },
}

const FILTRO_DE_ENTRADA = { desde: null, hasta: null, comparar: 'anterior', tienda: null, vendedor: null, origen: null, pago: null, ciudad: null }

export default function TableroAdmin({ user, propio = false }) {
  const [filtro, setFiltro] = useState(FILTRO_DE_ENTRADA)
  const [resp, setResp] = useState(null)
  const [errorTexto, setErrorTexto] = useState('')
  const [loading, setLoading] = useState(true)
  const [refrescando, setRefrescando] = useState(false)
  // Lo que se miraba antes de tocar un día: volver a tocarlo regresa ahí.
  const [periodoAntesDelDia, setPeriodoAntesDelDia] = useState(null)
  // El día que se TOCÓ en el gráfico. Solo eso es «modo día»: el 1 de cada mes
  // «Este mes» también va de un día a ese mismo día, y no es lo mismo.
  const [diaTocado, setDiaTocado] = useState(null)
  // Cada carga lleva su número; si llega una más vieja después, se descarta.
  // Sin esto los selectores dicen YAW y las tarjetas muestran otra tienda.
  const ultimoPedido = useRef(0)

  // Una sola puerta de entrada a los datos: la primera carga y cada cambio de
  // filtro pasan por aquí.
  useEffect(() => { cargar(filtro) }, [filtro])

  async function cargar(f) {
    const pedido = ++ultimoPedido.current
    setErrorTexto('')
    setRefrescando(true)
    try {
      // Solo viaja lo que acota. El rol no: lo decide la base con la cookie.
      const qs = new URLSearchParams()
      for (const [k, v] of Object.entries(f)) if (v) qs.set(k, v)
      const cola = qs.toString()
      const res = await fetch(`/api/inicio/tablero${cola ? `?${cola}` : ''}`, { cache: 'no-store' })
      const d = await res.json().catch(() => ({}))
      if (pedido !== ultimoPedido.current) return
      if (!res.ok) { setErrorTexto(d.error || `HTTP ${res.status}`); return }
      setResp(d)
    } catch (e) {
      if (pedido !== ultimoPedido.current) return
      setErrorTexto(e?.message || 'Error de conexión')
    } finally { if (pedido === ultimoPedido.current) { setLoading(false); setRefrescando(false) } }
  }

  if (loading) return (
    <div role="status" className="flex items-center justify-center h-64">
      <div aria-hidden="true" className="w-8 h-8 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" />
      <span className="sr-only">Cargando…</span>
    </div>
  )

  // Un fallo NO es un panel en cero: se leería como «no se vendió nada».
  if (errorTexto || !resp?.tablero) return (
    <div className="max-w-md mx-auto mt-10 card p-8 text-center border-red-500/40">
      <div className="text-4xl mb-3">⚠️</div>
      <div className="font-medium text-white">No se pudo cargar el panel</div>
      <div className="text-sm text-gray-500 mt-1">{errorTexto || 'Sin datos'}</div>
      <div className="text-xs text-gray-600 mt-2">No es que no haya ventas: es que no pudimos leerlas.</div>
      <button onClick={() => { setLoading(true); cargar(filtro) }} className="btn-primary text-sm px-4 py-2 mt-4">
        Reintentar
      </button>
    </div>
  )

  const data = resp.tablero
  const periodo = resp.periodo
  const hoy = data.hoyEcuador
  const nombrePeriodo = etiquetaPeriodo(periodo.desde, periodo.hasta)

  // Volver a tocar lo marcado lo quita: el mismo botón pone y saca.
  const alternar = (clave, valor) =>
    setFiltro((f) => ({ ...f, desde: f.desde ?? periodo.desde, hasta: f.hasta ?? periodo.hasta, [clave]: f[clave] === valor ? null : valor }))
  const limpiar = () => { setPeriodoAntesDelDia(null); setDiaTocado(null); setFiltro((f) => ({ ...FILTRO_DE_ENTRADA, comparar: f.comparar })) }
  // Lo que se cambia desde la barra: si cambia el PERÍODO, se olvida el día
  // tocado y adónde volvía (si no, destocar el día regresaba a un período que
  // ya no se estaba mirando).
  const cambiarDesdeBarra = (f) => {
    if (f.desde !== periodo.desde || f.hasta !== periodo.hasta) { setPeriodoAntesDelDia(null); setDiaTocado(null) }
    setFiltro(f)
  }
  // El aviso ámbar habla en nombres, no en claves de la base.
  const nombreDeFiltro = (clave, valor) =>
    clave === 'tienda' ? (TIENDAS[valor]?.label || valor)
      : clave === 'origen' ? (ETIQUETAS_ORIGEN[valor] || valor)
      : clave === 'pago' ? (ETIQUETAS_PAGO[valor] || valor)
      : valor

  // Tocar un día del gráfico diario acota TODO el panel a ese día (pedidos,
  // unidades y monto). La serie diaria NO se recorta: es el mando, y sigue
  // pintando el mes entero para poder saltar a otro día o volver.
  const modoDia = diaTocado === periodo.desde && periodo.desde === periodo.hasta
  const elegirDia = (dia) => {
    if (modoDia && periodo.desde === dia) {
      const antes = periodoAntesDelDia || { desde: null, hasta: null }
      setPeriodoAntesDelDia(null)
      setDiaTocado(null)
      setFiltro((f) => ({ ...f, desde: antes.desde, hasta: antes.hasta }))
      return
    }
    if (!modoDia) setPeriodoAntesDelDia({ desde: periodo.desde, hasta: periodo.hasta })
    setDiaTocado(dia)
    setFiltro((f) => ({ ...f, desde: dia, hasta: dia }))
  }
  // Tocar un mes del evolutivo acota el panel a ese mes (hasta hoy si es el
  // mes en curso). Volver a tocarlo regresa a la entrada.
  const rangoDeMes = (ym) => {
    const [y, m] = ym.split('-').map(Number)
    const fin = `${ym}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`
    return { desde: `${ym}-01`, hasta: fin > hoy ? hoy : fin }
  }
  const mesSeleccionado = (() => {
    const ym = periodo.desde.slice(0, 7)
    const r = rangoDeMes(ym)
    return periodo.desde === r.desde && periodo.hasta === r.hasta ? ym : null
  })()
  const elegirMes = (ym) => {
    setPeriodoAntesDelDia(null)
    setDiaTocado(null)
    if (mesSeleccionado === ym) { setFiltro((f) => ({ ...f, desde: null, hasta: null })); return }
    const r = rangoDeMes(ym)
    setFiltro((f) => ({ ...f, desde: r.desde, hasta: r.hasta }))
  }
  const k = data.kpis || {}
  const colorTiendas = Object.fromEntries(Object.entries(TIENDAS).map(([t, v]) => [t, v.color]))
  const nombreTiendas = Object.fromEntries(Object.entries(TIENDAS).map(([t, v]) => [t, v.label]))
  const atrasados = data.atrasados || []
  const noComparar = resp.comparar === 'ninguno'
  const promedioDia = modoDia && !noComparar ? promedioDiario(data.porDia, hoy, periodo.desde) : null
  const avisoParcial = comparacionParcial(resp.comparado, data.primerPedido)
    ? `La comparación arranca antes del primer pedido del CRM (${data.primerPedido.split('-').reverse().join('/')}): esa base va a medias y la flecha sale inflada.`
    : ''
  const etiquetaComparado = resp.comparado ? etiquetaPeriodo(resp.comparado.desde, resp.comparado.hasta) : ''

  // ⚠️ Las filas salen de los DATOS; TIENDAS solo aporta nombre y color.
  const tiendas = filasSeleccionables(data.porTienda, filtro.tienda)
  const totalTiendas = totalFilas(tiendas)
  const vendedores = filasSeleccionables(data.porVendedor, filtro.vendedor, 5)
  const sinVentasAun = `Sin ventas en ${nombrePeriodo}`

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <div className="mb-3 pt-2">
        <h1 className="text-2xl font-display font-bold text-white">
          {propio ? `Tus ventas, ${String(user?.nombre || '').split(' ')[0]}` : 'Panel de administración'}
        </h1>
        <p className="text-gray-500 text-sm">
          {propio && <span className="text-mandarina-400">Solo tus ventas · </span>}
          Mirando <span className="text-gray-300">{nombrePeriodo}</span>
        </p>
      </div>

      <BarraFiltrosInicio filtro={filtro} periodo={periodo} opciones={data} hoy={hoy} onCambiar={cambiarDesdeBarra} sinVendedor={propio} />

      {resp.ajuste === 'rango_largo' && (
        <p role="status" className="text-xs text-amber-300/90 mb-3">
          El rango pedido pasaba de 400 días y se volvió al mes en curso. Para ver más de un año, usa «Este año» y el evolutivo.
        </p>
      )}

      {/* ☠️ ESTE AVISO ES OBLIGATORIO, no decorativo. Un panel filtrado se ve
          EXACTAMENTE igual de sano que uno completo. Va FUERA del bloque que se
          atenúa: se leería a medias justo cuando más importa. */}
      {!resp.esDeEntrada && (
        <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-3 mb-4 flex items-center gap-3 flex-wrap">
          <span aria-hidden="true" className="text-xl flex-shrink-0">🔎</span>
          <div className="min-w-0 flex-1">
            <div className="text-amber-300 font-semibold text-sm">No estás viendo todo</div>
            <div className="text-xs text-gray-400">
              Todo el panel está acotado a {nombrePeriodo}
              {['tienda', 'vendedor', 'origen', 'pago', 'ciudad'].filter((k) => filtro[k]).map((k) => ` · ${nombreDeFiltro(k, filtro[k])}`).join('')}.
            </div>
          </div>
          <button type="button" onClick={limpiar} className="btn-secondary text-xs px-3 py-1.5 flex-shrink-0">
            Ver todo
          </button>
        </div>
      )}

      <div className={refrescando ? 'opacity-50 transition-opacity duration-150' : 'transition-opacity duration-150'}>
        <TarjetasKpi kpis={k} comparado={resp.comparado ? data.kpisComparado : null}
          modoDia={modoDia} promedioDia={promedioDia} etiquetaComparado={etiquetaComparado}
          noComparar={noComparar} avisoParcial={avisoParcial} />

        <div className="card p-4 mb-4">
          {data.porDia?.length ? (
            <GraficoBarras titulo="📅 Ventas por día"
              descripcion={modoDia ? 'Toca el día marcado para volver' : 'Toca un día para ver solo ese día'}
              serie={serieDiasDelPeriodo(data.porDia, hoy, periodo, modoDia)} onSeleccionar={elegirDia}
              seleccionada={modoDia ? periodo.desde : null} numeroEnCada />
          ) : (
            <p className="text-xs text-gray-500">El gráfico por día se pinta con rangos de hasta dos meses. Elige uno más corto para verlo.</p>
          )}
          {modoDia && (
            <p className="text-sm text-gray-300 mt-3 tabular-nums">
              <span className="text-white font-medium">{etiquetaDiaLarga(periodo.desde)}</span>
              {' · '}{k.pedidos || 0} pedidos · {k.unidades || 0} unidades · {formatoUSD(k.monto, { decimales: 0 })}
            </p>
          )}
        </div>
        <GraficoEvolutivo evolutivo={data.evolutivo} hoy={hoy} primerPedido={data.primerPedido}
          tiendas={TIENDAS} onMes={elegirMes} mesSeleccionado={mesSeleccionado} />

        {/* ☠️ grid-cols-1 en el celular: sin él la columna crece con su contenido, la
            página queda más ancha que la pantalla y el menú ☰ se va por el costado. */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="card p-4">
            <h3 className="font-semibold text-white mb-3 text-sm">📊 Estado de pedidos <span className="text-gray-500 font-normal">({nombrePeriodo})</span></h3>
            <div className="space-y-2">
              {[
                { label: 'Pend. enviar a fábrica', key: 'PENDIENTE_FABRICA', color: 'bg-yellow-500', href: '/dashboard/produccion' },
                { label: 'En producción',          key: 'EN_FABRICA',        color: 'bg-blue-500',   href: '/dashboard/produccion' },
                { label: 'Para despacho',          key: 'DESPACHO',          color: 'bg-purple-500', href: '/dashboard/despacho' },
                { label: 'Entregados',             key: 'ENTREGADO',         color: 'bg-green-500',  href: '/dashboard/historial' },
                { label: 'Completados',            key: 'COMPLETADO',        color: 'bg-gray-500',   href: '/dashboard/historial' },
              ].map((e) => (
                <Link key={e.key} href={propio ? '/dashboard/historial' : e.href} className="flex items-center gap-3 hover:bg-gray-800/50 px-2 py-1.5 rounded-lg transition-colors">
                  <div className={`w-2 h-2 rounded-full ${e.color}`} />
                  <span className="text-gray-400 text-xs flex-1">{e.label}</span>
                  <span className="text-white font-bold tabular-nums">{data.porEstado?.[e.key] || 0}</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="card p-4">
            <h3 className="font-semibold text-white mb-1 text-sm">🏪 Ventas por tienda <span className="text-gray-500 font-normal">({nombrePeriodo})</span></h3>
            {/* ⚠️ Esta lista IGNORA el filtro de tienda a propósito (así se puede
                saltar de una a otra), pero obedece a los demás. Sin decirlo se lee
                como un descuadre contra las tarjetas de arriba. */}
            <p className="text-xs text-gray-600 mb-3">
              {filtro.vendedor ? `De ${filtro.vendedor} · toca una para acotar` : 'Toca una para ver solo esa'}
            </p>
            {tiendas.map((t) => {
              const meta = TIENDAS[t.clave] || { label: t.clave, color: '#6B7280' }
              const sel = filtro.tienda === t.clave
              const pct = Math.round((t.monto / (totalTiendas || 1)) * 100)
              return (
                <button key={t.clave} type="button" aria-pressed={sel}
                  onClick={() => alternar('tienda', t.clave)}
                  className={`w-full text-left mb-2 px-2 py-1.5 -mx-2 rounded-lg transition-colors ${sel ? 'bg-mandarina-500/10 ring-1 ring-mandarina-500/40' : 'hover:bg-gray-800/50'}`}>
                  <div className="flex justify-between text-sm mb-1 gap-2">
                    <span className={`truncate ${sel ? 'text-mandarina-400 font-medium' : 'text-gray-400'}`}>{meta.label}</span>
                    <span className="text-white flex-shrink-0 tabular-nums">{formatoUSD(t.monto, { decimales: 0 })}</span>
                  </div>
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: meta.color }} />
                  </div>
                </button>
              )
            })}
            {!tiendas.length && <div className="text-gray-600 text-xs mb-2">{sinVentasAun}</div>}

            {!propio && (<>
            <h3 className="font-semibold text-white mt-4 mb-1 text-sm">👥 Top vendedores <span className="text-gray-500 font-normal">({nombrePeriodo})</span></h3>
            <p className="text-xs text-gray-600 mb-2">
              {filtro.tienda ? `En ${filtro.tienda} · toca uno para acotar` : 'Toca uno para ver solo lo suyo'}
            </p>
            <div className="space-y-1">
              {vendedores.map((v) => {
                const sel = filtro.vendedor === v.clave
                return (
                  <button key={v.clave} type="button" aria-pressed={sel}
                    onClick={() => alternar('vendedor', v.clave)}
                    className={`w-full flex justify-between items-center text-xs gap-2 px-2 py-1.5 -mx-2 rounded-lg transition-colors ${sel ? 'bg-mandarina-500/10 ring-1 ring-mandarina-500/40' : 'hover:bg-gray-800/50'}`}>
                    <span className={`font-mono truncate ${sel ? 'text-mandarina-400 font-medium' : 'text-gray-400'}`}>{v.clave}</span>
                    <span className="text-white flex-shrink-0 tabular-nums">{formatoUSD(v.monto, { decimales: 0 })} · {v.pedidos} pedidos</span>
                  </button>
                )
              })}
              {!vendedores.length && <div className="text-gray-600 text-xs">{sinVentasAun}</div>}
            </div>
            </>)}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <RepartoBarra titulo={`🏪 Reparto por tienda (${nombrePeriodo})`} mapa={data.porTienda} colores={colorTiendas}
            etiquetas={nombreTiendas} onElegir={(v) => alternar('tienda', v)} seleccionada={filtro.tienda} />
          <RepartoBarra titulo={`🧭 Reparto por origen (${nombrePeriodo})`} mapa={data.porOrigen}
            etiquetas={ETIQUETAS_ORIGEN} onElegir={(v) => alternar('origen', v)} seleccionada={filtro.origen} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="card p-4">
            <h3 className="font-semibold text-white text-sm mb-3">👕 Prendas que más se venden <span className="text-gray-500 font-normal">({nombrePeriodo})</span></h3>
            {(data.topPrendas || []).length ? (
              <table className="w-full text-xs tabular-nums">
                <thead><tr className="text-gray-500 text-left">
                  <th className="py-1 font-normal">Prenda</th>
                  <th className="py-1 font-normal text-right">Unidades</th>
                  <th className="py-1 pl-3 font-normal text-right">Monto</th>
                </tr></thead>
                <tbody>
                  {data.topPrendas.map((p) => (
                    <tr key={p.producto} className="border-t border-gray-800 text-gray-300">
                      <td className="py-1.5 pr-2 truncate w-full max-w-0">{p.producto}</td>
                      <td className="py-1.5 text-right text-white">{Number(p.unidades || 0).toLocaleString('es-EC')}</td>
                      <td className="py-1.5 pl-3 text-right">{formatoUSD(p.monto, { decimales: 0 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-xs text-gray-600">{sinVentasAun}</p>}
          </div>

          <div className="card p-4">
            {/* Los atrasados NO dependen del período: un pedido prometido hace dos
                meses sigue atrasado aunque se mire noviembre. Sí obedecen a
                tienda, vendedor, origen, pago y ciudad. */}
            <h3 className="font-semibold text-white text-sm mb-1">⏰ Atrasados <span className="text-gray-500 font-normal">({atrasados.length})</span></h3>
            <p className="text-xs text-gray-600 mb-2">Entrega prometida vencida y sin despachar · los más viejos primero</p>
            {atrasados.length ? (
              <div className="space-y-1">
                {atrasados.slice(0, 10).map((a) => (
                  <Link key={a.PEDIDO_ID} href={`/dashboard/pedido/${a.PEDIDO_ID}`}
                    className="flex items-center gap-2 text-xs px-2 py-1.5 -mx-2 rounded-lg hover:bg-gray-800/50 transition-colors">
                    <span className="min-w-0 flex-1">
                      <span className="font-mono text-gray-300">{a.PEDIDO_ID}</span>
                      <span className="block text-gray-500 truncate">{a.CLIENTE || 'Sin nombre'} · <span className="tabular-nums">{a.CELULAR || 'sin celular'}</span></span>
                    </span>
                    <span className="text-red-400 tabular-nums whitespace-nowrap">{diasDeAtraso(a.FECHA_ENTREGA_PROMETIDA, hoy)} d</span>
                    <span className="text-white tabular-nums w-16 text-right">{formatoUSD(a.MONTO_TOTAL, { decimales: 0 })}</span>
                  </Link>
                ))}
                {atrasados.length > 10 && (
                  <Link href="/dashboard/historial" className="block text-xs text-mandarina-400 hover:underline pt-1">{`y ${atrasados.length - 10} más`} →</Link>
                )}
              </div>
            ) : <p className="text-xs text-gray-600">Nada atrasado 🎉</p>}
          </div>
        </div>

        {!propio && (<>
        <Link href="/dashboard/plan-fabrica" className="card p-4 mb-3 flex items-center gap-4 border-mandarina-500/30 hover:border-mandarina-500/60 transition-colors group">
          <div className="w-11 h-11 rounded-xl bg-mandarina-500/20 flex items-center justify-center text-xl flex-shrink-0">🏭</div>
          <div className="flex-1">
            <div className="font-semibold text-white text-sm">Plan de fábrica</div>
            <div className="text-xs text-gray-500">Corte · diseño · confección, y qué se hace hoy</div>
          </div>
          <span className="text-gray-600 group-hover:text-mandarina-400 text-xl">→</span>
        </Link>
        <Link href="/dashboard/tablero" className="card p-4 mb-3 flex items-center gap-4 border-mandarina-500/30 hover:border-mandarina-500/60 transition-colors group">
          <div className="w-11 h-11 rounded-xl bg-mandarina-500/20 flex items-center justify-center text-xl flex-shrink-0">📊</div>
          <div className="flex-1">
            <div className="font-semibold text-white text-sm">Tablero de Producción</div>
            <div className="text-xs text-gray-500">Dónde está cada pedido: corte · producción · despacho</div>
          </div>
          <span className="text-gray-600 group-hover:text-mandarina-400 text-xl">→</span>
        </Link>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { href: '/dashboard/nuevo-pedido', icon: '➕', label: 'Nueva Venta' },
            { href: '/dashboard/compras-tienda', icon: '🛒', label: 'Compras de la tienda' },
            { href: '/dashboard/link-pago', icon: '💳', label: 'Link de pago' },
            { href: '/dashboard/reporte-pagos', icon: '💰', label: 'Reporte de pagos' },
            { href: '/dashboard/impresion', icon: '🖨️', label: 'Imprimir' },
            { href: '/dashboard/despacho', icon: '🚚', label: 'Despachos' },
            { href: '/dashboard/etiquetas', icon: '🏷️', label: 'IMPRIME ETIQUETAS' },
            { href: '/dashboard/biblioteca', icon: '🎨', label: 'Biblioteca' },
            { href: '/dashboard/guias', icon: '🔎', label: 'Consultar guías' },
            { href: '/dashboard/usuarios', icon: '👥', label: 'Usuarios' },
            { href: '/dashboard/producto-nuevo', icon: '🏷️', label: 'Subir producto' },
            { href: '/dashboard/promo-seguimiento', icon: '🎁', label: 'Promo seguimiento' },
            { href: '/dashboard/auto', icon: '🤖', label: 'AUTO' },
            { href: '/dashboard/tareas', icon: '⏱️', label: 'Tareas automáticas' },
          ].map((a) => (
            <Link key={a.href} href={a.href} className="card p-4 flex flex-col items-center gap-2 hover:border-gray-600 transition-colors">
              <span className="text-2xl">{a.icon}</span>
              <span className="text-xs text-gray-400 text-center">{a.label}</span>
            </Link>
          ))}
        </div>
        </>)}
        {propio && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { href: '/dashboard/nuevo-pedido', icon: '➕', label: 'Nueva Venta' },
              ...(user.accesos?.includes('CAJA') ? [{ href: '/dashboard/compras-tienda', icon: '🛒', label: 'Compras de la tienda' }] : []),
              { href: '/dashboard/link-pago', icon: '💳', label: 'Link de pago' },
              { href: '/dashboard/mis-pedidos', icon: '📋', label: 'Mis pedidos' },
              { href: '/dashboard/biblioteca', icon: '🎨', label: 'Biblioteca' },
            ].map((a) => (
              <Link key={a.href} href={a.href} className="card p-4 flex flex-col items-center gap-2 hover:border-gray-600 transition-colors">
                <span className="text-2xl">{a.icon}</span>
                <span className="text-xs text-gray-400 text-center">{a.label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
