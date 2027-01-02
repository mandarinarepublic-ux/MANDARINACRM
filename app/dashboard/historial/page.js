'use client'
import { useState, useEffect, useMemo, useRef } from 'react'
import { ESTADO_COT_LABEL, ESTADO_COT_CLASES, rangoTotales, fmtUSD } from '@/lib/cotizacion'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ESTADO_LABELS, ESTADO_COLORS, SUBESTADO_LABELS } from '@/lib/labels'
import { parseFecha, formatFechaCorta, inicioDiaEcuador, finDiaEcuador } from '@/lib/parseFecha'
import { SkeletonList } from '@/components/Skeleton'
import { imagenAncho } from '@/lib/imagenes'
import { useEstadoPantalla, useScrollGuardado } from '@/lib/useEstadoPantalla'
import AvisoFiltros from '@/components/AvisoFiltros'
import BarraFiltros from '@/components/BarraFiltros'
import { AREAS_FILTRABLES } from '@/lib/areas-filtrables'
import { veTodasLasVentas } from '@/lib/tiendasUsuario'

const ESTADOS = ['TODOS','PENDIENTE_FABRICA','EN_FABRICA','DESPACHO','COMPLETADO','ENTREGADO']
// El guardado a mano de los filtros se fue a lib/estado-pantalla.js, compartido
// con las demas bandejas. Lo de aqui no caducaba NUNCA y no avisaba de nada: al
// abrir Historial podias estar viendo una rebanada de agosto creyendo que era
// todo, sin una sola pista en pantalla.

// Cómo se lee cada área en el desplegable. Los valores son los de la base
// (lib/areas-filtrables.js); esto es solo la etiqueta.
const ETIQUETA_AREA = {
  ESTAMPADO: '🖨️ Estampado',
  BORDADO: '🧵 Bordado',
  SUBLIMACION: '🌡️ Sublimación',
  'PRODUCTO SIN DISEÑO': '📦 Producto sin diseño',
  'PREMIUM - SIN DISEÑO': '⭐ Premium sin diseño',
  'ENTREGA EN TIENDA': '🏪 Entrega en tienda',
}

// Cómo se lee cada filtro en su chip. Un filtro sin entrada aquí se pinta con su
// valor crudo: feo, pero nunca invisible (lib/estado-pantalla.js `filtrosActivos`).
const CHIP_H = {
  busqueda:     (v) => `🔍 ${v}`,
  filtroEstado: (v) => `📋 ${v.charAt(0) + v.slice(1).toLowerCase()}`,
  filtroTienda: (v) => ({ MANDARINA: '🍊 Mandarina', INDSTORE: '🏬 Indstore' }[v] || v),
  filtroPago:   (v) => ({ PENDIENTE: '⚠ Pendiente', ABONO: '🔶 Abono', PAGADO: '✅ Pagado' }[v] || v),
  filtroArea:   (v) => ETIQUETA_AREA[v] || v,
  fechaDesde:   (v) => `Desde ${v}`,
  fechaHasta:   (v) => `Hasta ${v}`,
}

// Estado inicial Y referencia del aviso (lib/estado-pantalla.js `hayFiltro`).
const POR_DEFECTO_H = {
  filtroEstado: 'TODOS', filtroTienda: 'TODAS', filtroArea: 'TODAS', busqueda: '',
  panelAbierto: false,
  fechaDesde: '', fechaHasta: '', filtroPago: 'TODOS',
  expandidos: [], scroll: 0,
}

export default function HistorialPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [pedidos, setPedidos] = useState([])
  const [cotizaciones, setCotizaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const { valores, set, setFiltro, restaurado, avisoFiltro, ocultarAviso, limpiarFiltros,
          quitarFiltro, chipsDe } =
    useEstadoPantalla('historial', POR_DEFECTO_H,
      { alFiltrar: { scroll: 0 }, noSonFiltro: ['scroll', 'expandidos', 'panelAbierto'] })
  const { filtroEstado, filtroTienda, filtroArea, busqueda, fechaDesde, fechaHasta, filtroPago } = valores
  const setFiltroEstado = (v) => setFiltro('filtroEstado', v)
  const setFiltroTienda = (v) => setFiltro('filtroTienda', v)
  const setBusqueda     = (v) => setFiltro('busqueda', v)
  const setFechaDesde   = (v) => setFiltro('fechaDesde', v)
  const setFechaHasta   = (v) => setFiltro('fechaHasta', v)
  const setFiltroPago   = (v) => setFiltro('filtroPago', v)
  const setFiltroArea   = (v) => setFiltro('filtroArea', v)
  const expandedPedidos = useMemo(() => new Set(valores.expandidos), [valores.expandidos])
  const setExpandedPedidos = (x) =>
    set('expandidos', (prev) => [...(typeof x === 'function' ? x(new Set(prev)) : x)])
  const [busquedaDebounced, setBusquedaDebounced] = useState('')
  const [paginaActual, setPaginaActual] = useState(0)
  const [hayMasPaginas, setHayMasPaginas] = useState(false)
  const [totalServidor, setTotalServidor] = useState(null)
  const [cargandoMas, setCargandoMas] = useState(false)
  // Si la busqueda toco su tope, se dice: callarlo seria mostrar una lista
  // incompleta con cara de completa.
  const [busquedaTruncada, setBusquedaTruncada] = useState(false)
  // CARGANDO | ERROR | VACIO | LISTA. Antes solo había `loading`, y "vacío"
  // significaba tanto "no hay nada" como "no se pudo leer".
  const [estado, setEstado] = useState('CARGANDO')
  const [errorTexto, setErrorTexto] = useState('')

  const chips = chipsDe(CHIP_H)

  const contenedorRef = useRef(null)
  useScrollGuardado(contenedorRef, valores.scroll, (y) => set('scroll', y), restaurado && !loading)

  useEffect(() => {
    const stored = localStorage.getItem('mp_user')
    if (!stored) { router.push('/'); return }
    const u = JSON.parse(stored)
    setUser(u)
    // YAW nunca arrastra filtros de una visita a otra: entra siempre a la lista
    // limpia. `useEstadoPantalla` ya restauró en su propio efecto, que corre
    // antes que este, así que acá se deshace.
    if (u.rol === 'VENDEDOR_YAW') { limpiarFiltros(); return }

    // Un `?estado=` en la URL manda sobre lo que quedó guardado. Lo usa el
    // enlace "Ver despachados" de la bandeja de Despacho: quien viene de ahí
    // espera ver los despachados, no los filtros de su última visita.
    //
    // Se lee de window y no con useSearchParams a propósito: ese hook obliga a
    // envolver la pantalla en <Suspense> o el build falla (ver la nota en
    // app/dashboard/layout.js). Acá estamos dentro de un useEffect, que solo
    // corre en el navegador, así que window siempre existe.
    try {
      const pedido = new URLSearchParams(window.location.search).get('estado')
      if (pedido && ESTADOS.includes(pedido)) {
        setFiltroEstado(pedido)
        // El filtro lo pidió el enlace, no la visita anterior: decir "se
        // guardaron tus filtros" acá sería mentira.
        ocultarAviso()
      }
    } catch (_) {}
    // Los pedidos NO se piden acá: los dispara el efecto de los filtros en
    // cuanto `user` deja de ser null. Llamarlos también aquí traería la primera
    // página dos veces, y con los filtros todavía sin restaurar del localStorage.
    loadCotizaciones(u)
  }, [])

  // Cotizaciones (tabla aparte, NO son pedidos ni entran a producción).
  // VENDEDOR/VENDEDOR_YAW → solo las suyas; ADMIN → todas.
  async function loadCotizaciones(u) {
    try {
      // Sin `createdBy` ni `rol` en la url: quién es y qué puede ver lo decide el
      // servidor con la cookie firmada. Mandarlos era el agujero (ver el ⚠️ de
      // app/api/cotizaciones/route.js); hoy los ignora, y pedirlos igual haría
      // creer que todavía sirven de algo.
      const res = await fetch(`/api/cotizaciones?_t=${Date.now()}`, { cache: 'no-store' })
      const data = await res.json()
      setCotizaciones(data.cotizaciones || [])
    } catch (_) { /* best-effort: si falla, el historial de pedidos sigue igual */ }
  }

  // `?q=` (lo manda la Biblioteca de diseños): abre el Historial ya buscando ese pedido.
  useEffect(() => {
    if (!restaurado) return
    const q = new URLSearchParams(window.location.search).get('q')
    // Los filtros guardados (estado, tienda, fechas…) podrían esconder el pedido buscado.
    if (q) { limpiarFiltros(); setBusqueda(q) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurado])

  useEffect(() => {
    const t = setTimeout(() => setBusquedaDebounced(busqueda), 250)
    return () => clearTimeout(t)
  }, [busqueda])

  // Cada filtro dispara una consulta nueva y vuelve a la primera página. Antes
  // se traían los 680 pedidos y se filtraba en el navegador.
  useEffect(() => {
    if (!user || !restaurado) return
    cargarPagina(0, true)
  }, [user, restaurado, busquedaDebounced, filtroEstado, filtroTienda, filtroPago, filtroArea, fechaDesde, fechaHasta])

  /**
   * Trae UNA página del historial ya filtrada por el servidor.
   *
   * `reemplazar` distingue "cambiaste un filtro" (se pinta de cero) de "diste a
   * cargar más" (se agrega abajo).
   */
  async function cargarPagina(pag, reemplazar) {
    if (reemplazar) { setLoading(true); setEstado('CARGANDO') } else { setCargandoMas(true) }
    setErrorTexto('')
    try {
      // NO se manda `rol`: el alcance de cada quien (un VENDEDOR solo lo suyo,
      // YAW solo su tienda, las tiendas asignadas) lo aplica el servidor contra
      // la cookie firmada. Acá solo viajan los filtros de la pantalla.
      const q = new URLSearchParams({ pagina: String(pag) })
      if (filtroEstado !== 'TODOS')  q.set('estado', filtroEstado)
      if (filtroTienda !== 'TODAS')  q.set('tienda', filtroTienda)
      if (filtroPago !== 'TODOS')    q.set('pago', filtroPago)
      if (filtroArea !== 'TODAS')    q.set('area', filtroArea)
      if (busquedaDebounced.trim())  q.set('q', busquedaDebounced.trim())
      if (fechaDesde) { const d = inicioDiaEcuador(fechaDesde); if (d) q.set('desde', d.toISOString()) }
      if (fechaHasta) { const h = finDiaEcuador(fechaHasta);    if (h) q.set('hasta', h.toISOString()) }

      const res = await fetch(`/api/historial?${q}`, { cache: 'no-store' })
      if (!res.ok) {
        const detalle = await res.json().catch(() => ({}))
        setErrorTexto(detalle.error || `HTTP ${res.status}`)
        if (reemplazar) setPedidos([])
        setEstado('ERROR')
        return
      }
      const data = await res.json()
      const lista = data.pedidos || []
      setPedidos(prev => (reemplazar ? lista : [...prev, ...lista]))
      setPaginaActual(data.pagina ?? pag)
      setHayMasPaginas(!!data.hayMas)
      setTotalServidor(typeof data.total === 'number' ? data.total : null)
      setBusquedaTruncada(!!data.busquedaTruncada)
      setEstado(lista.length === 0 && reemplazar ? 'VACIO' : 'LISTA')
    } catch (e) {
      // Una respuesta que no es JSON también es un fallo, no una lista vacía.
      setErrorTexto(e?.message || 'Error de conexión')
      if (reemplazar) setPedidos([])
      setEstado('ERROR')
    } finally { setLoading(false); setCargandoMas(false) }
  }

  const isYAW = user?.rol === 'VENDEDOR_YAW'
  // Quien ve las ventas de TODOS necesita saber de quién es cada una (27-nov-2026).
  const muestraVendedor = (user?.rol !== 'VENDEDOR' && !isYAW) || veTodasLasVentas(user)
  const hayFecha = fechaDesde || fechaHasta

  // Ya viene filtrado por el servidor: estado, tienda, pago, fechas, búsqueda y
  // el alcance del rol. Volver a filtrar acá solo podría ESCONDER de más — y
  // sobre una página de 30, escondería justo lo que el servidor decidió mostrar.
  const filtered = pedidos

  // Cotizaciones (aparte de producción): se muestran solo cuando el filtro es
  // TODOS o COTIZACIÓN, y sin filtro de pago (no aplican estados/pago de pedido).
  // No aplican a la vista YAW.
  const mostrarCot = !isYAW && (filtroEstado === 'TODOS' || filtroEstado === 'COTIZACIÓN') && filtroPago === 'TODOS'
  const filteredCot = !mostrarCot ? [] : cotizaciones.filter(c => {
    if (filtroTienda !== 'TODAS') {
      const tMap = c.tienda === 'indstore' ? 'INDSTORE' : 'MANDARINA'
      if (tMap !== filtroTienda) return false
    }
    if (busquedaDebounced) {
      const hay = `${c.numero||''} ${c.cliente_nombre||''} ${c.cliente_cedula||''} ${c.cliente_tel||''}`.toLowerCase()
      if (!hay.includes(busquedaDebounced.toLowerCase())) return false
    }
    if (fechaDesde) { const f = parseFecha(c.fecha), d = inicioDiaEcuador(fechaDesde); if (!f || (d && f < d)) return false }
    if (fechaHasta) { const f = parseFecha(c.fecha), h = finDiaEcuador(fechaHasta); if (!f || (h && f > h)) return false }
    return true
  })

  // Lista combinada (pedido | cotizacion) ordenada por fecha desc.
  //
  // Las cotizaciones siguen viniendo enteras y se mezclan acá: hay UNA en toda
  // la base. Si algún día fueran cientos habría que paginarlas también, pero
  // montar eso hoy sería resolver un problema que no existe.
  const paginados = [
    ...filtered.map(p => ({ _tipo: 'pedido', _fecha: parseFecha(p.FECHA_PEDIDO) || new Date(0), p })),
    ...filteredCot.map(c => ({ _tipo: 'cotizacion', _fecha: new Date(c.created_at || c.fecha) || new Date(0), c })),
  ].sort((a, b) => b._fecha - a._fecha)

  const hayMas = hayMasPaginas

  function expandirTodos() { setExpandedPedidos(new Set(paginados.filter(x => x._tipo === 'pedido').map(x => x.p.PEDIDO_ID))) }
  function contraerTodos()  { setExpandedPedidos(new Set()) }

  const estadoColor = {
    PENDIENTE_FABRICA: 'text-yellow-400 bg-yellow-500/10',
    EN_FABRICA:        'text-blue-400 bg-blue-500/10',
    DESPACHO:          'text-purple-400 bg-purple-500/10',
    COMPLETADO:        'text-green-400 bg-green-500/10',
    ENTREGADO:         'text-green-400 bg-green-500/10',
    CANCELADO:         'text-gray-400 bg-gray-800',
  }

  return (
    <div className="flex flex-col h-dvh md:h-auto">
      <BarraFiltros
        titulo={isYAW ? 'Historial YAW' : 'Historial de Ventas'}
        accion={(user?.rol === 'ADMIN' || user?.rol === 'VENDEDOR' || isYAW) && (
          <Link href="/dashboard/nuevo-pedido" className="btn-primary text-sm px-4 py-2 flex-shrink-0">+ Nueva</Link>
        )}
        busqueda={busqueda}
        onBusqueda={setBusqueda}
        chips={chips}
        onQuitarChip={quitarFiltro}
        onLimpiar={limpiarFiltros}
        abierto={valores.panelAbierto}
        onAlternarPanel={() => set('panelAbierto', (v) => !v)}
        /* Sin nada que expandir los iconos no salen. Va INLINE a proposito:
           sacarlo a una const arriba lo ponia antes de `filtered` y tumbaba la
           pantalla entera con un ReferenceError. */
        onExpandir={!loading && filtered.length > 0 ? expandirTodos : undefined}
        onContraer={!loading && filtered.length > 0 ? contraerTodos : undefined}
      >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {/* Los títulos son <label htmlFor>: el lector nombra cada select y tocar el
                texto lo abre. El borde naranja marca "filtro activo", no el foco:
                por eso el anillo propio en focus. */}
            {/* Estado */}
            <div className="flex flex-col gap-1">
              <label htmlFor="hist-filtro-estado" className="text-[11px] text-gray-400 uppercase tracking-wider px-1">Estado</label>
              <select id="hist-filtro-estado"
                value={filtroEstado}
                onChange={e => setFiltroEstado(e.target.value)}
                className={`w-full bg-gray-800 border rounded-xl px-3 py-2.5 min-h-[44px] text-sm outline-none focus:ring-2 focus:ring-mandarina-500/60 cursor-pointer transition-colors
                  ${filtroEstado !== 'TODOS' ? 'border-mandarina-500 text-mandarina-400' : 'border-gray-700 text-gray-300'}`}>
                <option value="TODOS">Todos</option>
                <option value="PENDIENTE_FABRICA">Pend. Fábrica</option>
                <option value="EN_FABRICA">En Producción</option>
                <option value="DESPACHO">En Despacho</option>
                <option value="COMPLETADO">Completado</option>
                <option value="ENTREGADO">Entregado</option>
                <option value="COTIZACIÓN">📄 Cotizaciones</option>
              </select>
            </div>
            {/* Tienda */}
            {!isYAW && (
              <div className="flex flex-col gap-1">
                <label htmlFor="hist-filtro-tienda" className="text-[11px] text-gray-400 uppercase tracking-wider px-1">Tienda</label>
                <select id="hist-filtro-tienda"
                  value={filtroTienda}
                  onChange={e => setFiltroTienda(e.target.value)}
                  className={`w-full bg-gray-800 border rounded-xl px-3 py-2.5 min-h-[44px] text-sm outline-none focus:ring-2 focus:ring-mandarina-500/60 cursor-pointer transition-colors
                    ${filtroTienda !== 'TODAS' ? 'border-mandarina-500 text-mandarina-400' : 'border-gray-700 text-gray-300'}`}>
                  <option value="TODAS">Todas</option>
                  <option value="MANDARINA">🍊 Mandarina</option>
                  <option value="INDSTORE">Indstore</option>
                </select>
              </div>
            )}
            {/* Pago */}
            <div className="flex flex-col gap-1">
              <label htmlFor="hist-filtro-pago" className="text-[11px] text-gray-400 uppercase tracking-wider px-1">Pago</label>
              <select id="hist-filtro-pago"
                value={filtroPago}
                onChange={e => setFiltroPago(e.target.value)}
                className={`w-full bg-gray-800 border rounded-xl px-3 py-2.5 min-h-[44px] text-sm outline-none focus:ring-2 focus:ring-mandarina-500/60 cursor-pointer transition-colors
                  ${filtroPago !== 'TODOS' ? 'border-mandarina-500 text-mandarina-400' : 'border-gray-700 text-gray-300'}`}>
                <option value="TODOS">Todos</option>
                <option value="PENDIENTE">⚠ Pendiente</option>
                <option value="ABONO">🔶 Abono</option>
                <option value="PAGADO">✅ Pagado</option>
              </select>
            </div>
            {/* Área. La lista sale de lib/areas-filtrables.js — una sola, para que
                la pantalla y el servidor no puedan desincronizarse. */}
            <div className="flex flex-col gap-1">
              <label htmlFor="hist-filtro-area" className="text-[11px] text-gray-400 uppercase tracking-wider px-1">Área</label>
              <select id="hist-filtro-area"
                value={filtroArea}
                onChange={e => setFiltroArea(e.target.value)}
                className={`w-full bg-gray-800 border rounded-xl px-3 py-2.5 min-h-[44px] text-sm outline-none focus:ring-2 focus:ring-mandarina-500/60 cursor-pointer transition-colors
                  ${filtroArea !== 'TODAS' ? 'border-mandarina-500 text-mandarina-400' : 'border-gray-700 text-gray-300'}`}>
                <option value="TODAS">Todas</option>
                {AREAS_FILTRABLES.map(a => <option key={a} value={a}>{ETIQUETA_AREA[a] || a}</option>)}
              </select>
            </div>
          </div>
      </BarraFiltros>

      <div ref={contenedorRef} className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <AvisoFiltros visible={avisoFiltro} onLimpiar={limpiarFiltros} onOcultar={ocultarAviso} />
          {/* El total lo cuenta la BASE, no la página: antes decía "30 de 30"
              porque solo había traído 30. Expandir/Contraer se subieron a la
              cabecera fija (26-ago-2026): acá se iban con el scroll justo cuando
              hacen falta, que es con la lista larga. El contador se queda porque
              describe lo que hay debajo — no es una acción. */}
          <div className="text-xs text-gray-600 mb-3">
            {loading
              ? 'Cargando…'
              : totalServidor !== null
                ? `Mostrando ${filtered.length} de ${totalServidor} pedido(s)`
                : `${paginados.length} registro(s)`}
          </div>
          {/* Una búsqueda recortada se ve igual que una completa. Se avisa. */}
          {busquedaTruncada && !loading && (
            <div className="bg-yellow-500/10 border border-yellow-500/40 rounded-xl p-3 mb-3 text-xs text-yellow-300">
              ⚠️ La búsqueda coincide con demasiados clientes y se recortó. Afina el término
              (cédula o celular completos) para no perderte pedidos.
            </div>
          )}
          {loading ? (
            <SkeletonList count={6} />
          ) : estado === 'ERROR' ? (
            /* Un fallo NO es "no hay registros". Antes los dos se veían igual, y
               encima había 3 reintentos silenciosos que convertían el error en
               una espera larga y después en una lista vacía. */
            <div className="card p-8 text-center border-red-500/40">
              <div className="text-4xl mb-3">⚠️</div>
              <div className="font-medium text-white">No se pudo cargar el historial</div>
              <div className="text-sm text-gray-500 mt-1">{errorTexto}</div>
              <div className="text-xs text-gray-600 mt-2">No es que no haya nada: es que no pudimos leerlo.</div>
              <button onClick={() => cargarPagina(0, true)} className="btn-primary text-sm px-4 py-2 mt-4">
                Reintentar
              </button>
            </div>
          ) : paginados.length === 0 ? (
            <div className="card p-8 text-center text-gray-600"><div className="text-3xl mb-3">📭</div>No hay registros con estos filtros</div>
          ) : (
            <>
              <div className="space-y-2">
                {paginados.map(row => {
                  // ── COTIZACIÓN (tarjeta aparte, abre el módulo de cotización) ──
                  if (row._tipo === 'cotizacion') {
                    const c = row.c
                    return (
                      <Link key={`cot-${c.id}`} href={`/dashboard/cotizacion/${c.id}`}
                        className="card overflow-hidden block p-4 hover:bg-gray-800/20 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-mandarina-500/15 text-mandarina-400">📄 COTIZACIÓN</span>
                              <span className="font-mono text-sm font-medium text-white truncate">{c.numero}</span>
                              <span className="text-gray-600 text-xs">{c.tienda === 'indstore' ? '🏪' : '🍊'}</span>
                              {/* El estado se ve desde la lista: sin esto había que abrir
                                  cada una para saber cuál se mandó y cuál se aprobó. */}
                              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${ESTADO_COT_CLASES[c.estado] || ESTADO_COT_CLASES.borrador}`}>
                                {ESTADO_COT_LABEL[c.estado] || ESTADO_COT_LABEL.borrador}
                              </span>
                            </div>
                            <div className="text-xs text-gray-500 truncate">
                              {c.cliente_nombre || 'Sin cliente'} · {formatFechaCorta(c.fecha)}
                            </div>
                          </div>
                          <div className="flex flex-col items-end flex-shrink-0">
                            {(() => {
                              // El rango se calcula AQUI, no se guarda: tenerlo en dos sitios es como esos
                              // dos numeros terminan diciendo cosas distintas. El JSON ya viene en la fila.
                              const r = rangoTotales(c)
                              return (
                                <span className="text-xs px-2 py-0.5 rounded-full text-gray-300 bg-gray-800">
                                  {r.varias
                                    ? `${fmtUSD(r.min.total)} – ${fmtUSD(r.max.total)}`
                                    : fmtUSD(parseFloat(c.total || 0))}
                                </span>
                              )
                            })()}
                            <span className="text-[10px] text-gray-600 mt-1">solo consulta</span>
                          </div>
                          <span className="text-gray-600 text-xs flex-shrink-0">→</span>
                        </div>
                      </Link>
                    )
                  }
                  // ── PEDIDO (comportamiento original) ──
                  const p = row.p
                  const isExpanded = expandedPedidos.has(p.PEDIDO_ID)
                  const itemsActivos = (p.items || []).filter(i => i.SUBESTADO !== 'ELIMINADO')
                  return (
                    <div key={p.PEDIDO_ID} className="card overflow-hidden">
                      {/* Fila principal — clic expande inline */}
                      <button
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedPedidos(prev => {
                          const n = new Set(prev)
                          n.has(p.PEDIDO_ID) ? n.delete(p.PEDIDO_ID) : n.add(p.PEDIDO_ID)
                          return n
                        })}
                        className="w-full p-4 flex items-center gap-4 text-left hover:bg-gray-800/20 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="font-mono text-sm font-medium text-white">{p.PEDIDO_ID}</span>
                            {!isYAW && <span className="text-gray-600 text-xs">{p.TIENDA_ID === 'MANDARINA' ? '🍊' : '🏪'}</span>}
                            {muestraVendedor && p.VENDEDOR_ID && (
                              <span className="text-xs text-gray-600 font-mono">{p.VENDEDOR_ID}</span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500">
                            {itemsActivos.length} prenda(s) · {formatFechaCorta(p.FECHA_PEDIDO)}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${estadoColor[p.ESTADO_PEDIDO] || 'text-gray-400 bg-gray-800'}`}>
                            {ESTADO_LABELS[p.ESTADO_PEDIDO] || p.ESTADO_PEDIDO}
                          </span>
                          {p.TIENDA_SIN_PAGAR && p.ESTADO_PEDIDO !== 'CANCELADO' && (
                            <span className="text-xs font-medium px-2 py-0.5 rounded-full text-yellow-300 bg-yellow-500/10">Compra en tienda sin pagar</span>
                          )}
                          <div className="flex flex-col items-end gap-0.5">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              p.ESTADO_PAGO === 'PAGADO' ? 'text-green-400 bg-green-500/10' :
                              p.ESTADO_PAGO === 'ABONO'  ? 'text-yellow-400 bg-yellow-500/10' :
                                                            'text-red-400 bg-red-500/10'}`}>
                              ${parseFloat(p.MONTO_TOTAL||0).toFixed(2)}
                            </span>
                            {parseFloat(p.MONTO_PENDIENTE||0) > 0.009 && (
                              <span className="text-xs text-red-400 font-medium">Debe ${parseFloat(p.MONTO_PENDIENTE).toFixed(2)}</span>
                            )}
                          </div>
                        </div>
                        <span className="text-gray-600 text-xs flex-shrink-0" aria-hidden="true">{isExpanded ? '▲' : '▼'}</span>
                      </button>

                      {/* Items expandidos inline */}
                      {isExpanded && (
                        <div className="border-t border-gray-800 p-3 space-y-2">
                          <Link href={`/dashboard/pedido/${p.PEDIDO_ID}?from=historial`}
                            className="text-xs text-mandarina-400 hover:underline block mb-2">
                            Ver pedido completo →
                          </Link>
                          {itemsActivos.length === 0 ? (
                            <div className="text-xs text-gray-600 py-2">Sin prendas registradas</div>
                          ) : itemsActivos.map(item => (
                            <div key={item.ITEM_ID} className="flex items-center gap-3 bg-gray-800/40 rounded-xl px-3 py-2">
                              {item.FOTO_PECHO_URL
                                ? <img src={imagenAncho(item.FOTO_PECHO_URL, 120)} loading="lazy" alt={`Foto de ${item.PRODUCTO_NOMBRE || 'la prenda'}`} className="w-10 h-10 rounded-lg object-cover flex-shrink-0 border border-gray-700" />
                                : <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center flex-shrink-0"><span className="text-gray-600 text-sm">👕</span></div>}
                              <div className="flex-1 min-w-0">
                                <div className="text-xs text-white font-medium truncate">{item.PRODUCTO_NOMBRE}</div>
                                <div className="text-xs text-gray-500">{item.TALLA} · {item.COLOR}</div>
                              </div>
                              <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
                                item.SUBESTADO === 'LISTO'       ? 'bg-green-500/20 text-green-400' :
                                item.SUBESTADO === 'EN_PROCESO'  ? 'bg-blue-500/20 text-blue-400' :
                                                                    'bg-yellow-500/20 text-yellow-400'
                              }`}>
                                {/* Se mostraba el código crudo (EN_PROCESO). Las mismas etiquetas que
                                    el resto del CRM; si llega un código nuevo, se ve tal cual. */}
                                {SUBESTADO_LABELS[item.SUBESTADO || 'SOLICITADO'] || item.SUBESTADO}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
              {/* Trae la SIGUIENTE página de la base, no recorta una lista que
                  ya estaba entera en el navegador. */}
              {hayMas && (
                <button
                  onClick={() => cargarPagina(paginaActual + 1, false)}
                  disabled={cargandoMas}
                  className="w-full mt-3 py-3 rounded-xl border border-gray-700 text-gray-400 text-sm font-medium hover:bg-gray-800 hover:text-white transition-colors disabled:opacity-50">
                  {cargandoMas
                    ? 'Cargando…'
                    : `Cargar más${totalServidor !== null ? ` (${Math.max(0, totalServidor - filtered.length)} restantes)` : ''}`}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
