'use client'
import { useState, useEffect, useMemo, useRef, Fragment } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ConsultarGuia from '@/components/ConsultarGuia'
import { coincideBusqueda } from '@/lib/buscarPedido'
import { parseFecha, formatFechaDia, formatFechaCorta, inicioDiaEcuador, finDiaEcuador } from '@/lib/parseFecha'
import { imagenAncho } from '@/lib/imagenes'
import { useEstadoPantalla, useScrollGuardado } from '@/lib/useEstadoPantalla'
import AvisoFiltros from '@/components/AvisoFiltros'
import { AvisoInstrucciones } from '@/components/pedido/Instrucciones'
import BarraFiltros from '@/components/BarraFiltros'
import { estadoBandeja } from '@/lib/bandeja-estado'
import { showToast } from '@/components/ToastHost'

// Un pedido está CERRADO para despacho cuando alguien lo dio por salido:
// COMPLETADO (guía registrada o cerrado a mano), ENTREGADO o CANCELADO.
//
// DESPACHO NO cierra: ese estado lo pone solo el sistema cuando producción marca
// el último ítem como LISTO, y significa "la fábrica terminó", no "ya salió".
// Contarlo como cerrado hacía que el pedido desapareciera de la lista sin que
// nadie lo despachara: había 225 pedidos así, ninguno con guía.
const ESTADOS_CERRADOS = ['COMPLETADO', 'ENTREGADO', 'CANCELADO']
const esCerrado = (p) => ESTADOS_CERRADOS.includes(p?.ESTADO_PEDIDO)

// Orden dentro de "Por despachar": primero lo que la fábrica terminó.
//
// La pestaña trae TODO lo vivo (ver la nota de arriba: si solo mostrara lo
// terminado, un pedido que producción no marcó LISTO nunca llegaría acá). Pero
// mezclados, los 5 que de verdad están listos se pierden entre los 66 que siguen
// en producción. Se ordenan, no se esconden.
const LISTO_PARA_SALIR = 0
const SIGUE_EN_FABRICA = 1
function prioridadDespacho(p) {
  return p?.ESTADO_PEDIDO === 'DESPACHO' ? LISTO_PARA_SALIR : SIGUE_EN_FABRICA
}

const ESTADO_ETIQUETA = {
  PENDIENTE_FABRICA: { txt: '⏳ Pend. fábrica', cls: 'bg-gray-500/20 text-gray-400' },
  EN_FABRICA:        { txt: '🏭 En producción', cls: 'bg-blue-500/20 text-blue-400' },
  DESPACHO:          { txt: '📦 Listo para despachar', cls: 'bg-yellow-500/20 text-yellow-400' },
  COMPLETADO:        { txt: '✅ Despachado', cls: 'bg-green-500/20 text-green-400' },
  ENTREGADO:         { txt: '🏠 Entregado', cls: 'bg-green-500/20 text-green-400' },
  CANCELADO:         { txt: '✕ Cancelado', cls: 'bg-red-500/20 text-red-400' },
}

function resizeImageBase64(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const MAX = 1200
      let w = img.width, h = img.height
      if (w > MAX || h > MAX) {
        if (w > h) { h = Math.round(h * MAX / w); w = MAX }
        else { w = Math.round(w * MAX / h); h = MAX }
      }
      const canvas = document.createElement('canvas')
      canvas.width = w; canvas.height = h
      canvas.getContext('2d').drawImage(img, 0, 0, w, h)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.80))
    }
    img.onerror = reject
    img.src = url
  })
}

// Con lo que arranca la bandeja. Sirve de dos cosas: el estado inicial, y la
// referencia contra la que se decide si lo restaurado ESCONDE algo (ver
// lib/estado-pantalla.js `hayFiltro`). Un filtro nuevo agregado aqui entra solo.
const CHIP_D = {
  busqueda:   (v) => `🔍 ${v}`,
  fechaDesde: (v) => `Desde ${v}`,
  fechaHasta: (v) => `Hasta ${v}`,
  tienda:     (v) => `${ICONO_TIENDA[v] || ''} ${v}`,
}

// Las tres tiendas que despachan (crm.pedidos.tienda_id). 4-dic-2026.
const TIENDAS_D = ['MANDARINA', 'INDSTORE', 'YAW']
const ICONO_TIENDA = { MANDARINA: '🍊', INDSTORE: '🏪', YAW: '🟣' }

const POR_DEFECTO_D = {
  busqueda: '', fechaDesde: '', fechaHasta: '', tienda: '',
  visibles: 20, scroll: 0, expandidos: [], panelAbierto: false,
}

export default function DespachosPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedPedido, setSelectedPedido] = useState(null)
  const [guia, setGuia] = useState({ numero: '', transportista: 'SERVIENTREGA', fotoBase64: null, fotoPreview: null })
  const [saving, setSaving] = useState(false)
  const [savingMsg, setSavingMsg] = useState('')
  const PAGE_SIZE_D = 20
  const [estado, setEstado] = useState('CARGANDO')
  const [errorTexto, setErrorTexto] = useState('')
  const [cerradosCount, setCerradosCount] = useState(null)

  // Filtros, paginacion, tarjetas abiertas y scroll sobreviven a que la pantalla
  // se remonte (salir y volver, descarte de pestana, arranque en frio de la PWA).
  const { valores, set, setFiltro, restaurado, avisoFiltro, ocultarAviso, limpiarFiltros,
          quitarFiltro, chipsDe } =
    useEstadoPantalla('despacho', POR_DEFECTO_D,
      { alFiltrar: { visibles: PAGE_SIZE_D, scroll: 0 }, noSonFiltro: ['visibles', 'scroll', 'expandidos', 'panelAbierto'] })
  const { busqueda, fechaDesde, fechaHasta, tienda, visibles } = valores
  const setBusqueda   = (v) => setFiltro('busqueda', v)
  const setFechaDesde = (v) => setFiltro('fechaDesde', v)
  const setFechaHasta = (v) => setFiltro('fechaHasta', v)
  const setTienda     = (v) => setFiltro('tienda', v)
  const setVisibles   = (v) => set('visibles', v)
  // Set adentro, lista afuera: un Set no sobrevive a JSON.stringify.
  const expandedPedidos = useMemo(() => new Set(valores.expandidos), [valores.expandidos])
  const setExpandedPedidos = (x) =>
    set('expandidos', (prev) => [...(typeof x === 'function' ? x(new Set(prev)) : x)])

  const contenedorRef = useRef(null)
  useScrollGuardado(contenedorRef, valores.scroll, (y) => set('scroll', y),
    restaurado && estado !== 'CARGANDO')

  useEffect(() => {
    const stored = localStorage.getItem('mp_user')
    if (!stored) { router.push('/'); return }
    setUser(JSON.parse(stored))
    loadPedidos()
  }, [])

  async function loadPedidos() {
    setLoading(true); setEstado('CARGANDO'); setErrorTexto('')
    try {
      // Solo lo que NO ha salido. Los cerrados se consultan en Historial: traerlos
      // aca costaba 590 pedidos por carga y exponia la bandeja al tope de 1000.
      const res = await fetch('/api/despacho', { cache: 'no-store' })
      if (!res.ok) {
        const detalle = await res.json().catch(() => ({}))
        setErrorTexto(detalle.error || `HTTP ${res.status}`)
        setPedidos([]); setEstado('ERROR')
        return
      }
      const data = await res.json()
      // Primero lo que la fabrica ya termino, despues lo que sigue dentro. Dentro
      // de cada grupo, FIFO: primero lo que lleva mas esperando.
      const lista = (data.pedidos || [])
        .sort((a, b) => {
          const pa = prioridadDespacho(a), pb = prioridadDespacho(b)
          if (pa !== pb) return pa - pb
          const diff = (parseFecha(a.FECHA_PEDIDO)||new Date(0)) - (parseFecha(b.FECHA_PEDIDO)||new Date(0))
          if (diff !== 0) return diff
          return (a.PEDIDO_ID || '').localeCompare(b.PEDIDO_ID || '')
        })
      setPedidos(lista)
      setCerradosCount(data.meta?.cerrados ?? null)
      setEstado(estadoBandeja({ ok: true, completo: data.meta?.completo, pedidos: lista }))
    } catch (e) {
      setErrorTexto(e?.message || 'Error de conexion')
      setPedidos([]); setEstado('ERROR')
    } finally { setLoading(false) }
  }

  const hayFecha = fechaDesde || fechaHasta

  const filtered = pedidos.filter(p => {
    if (tienda && p.TIENDA_ID !== tienda) return false
    if (busqueda && !coincideBusqueda(p, busqueda)) return false
    if (fechaDesde) { const f = parseFecha(p.FECHA_PEDIDO), d = inicioDiaEcuador(fechaDesde); if (!f || (d && f < d)) return false }
    if (fechaHasta) { const f = parseFecha(p.FECHA_PEDIDO), h = finDiaEcuador(fechaHasta); if (!f || (h && f > h)) return false }
    return true
  })

  // Cuántos pedidos tiene cada tienda en la bandeja (sin el filtro de tienda).
  const porTienda = {}
  for (const p of pedidos) porTienda[p.TIENDA_ID] = (porTienda[p.TIENDA_ID] || 0) + 1

  const paginados = filtered.slice(0, visibles)
  const hayMas = filtered.length > visibles

  // Cuántos hay en cada grupo ("listos" / "en producción"), contados UNA vez.
  // Antes cada encabezado de grupo recorría `filtered` entero dentro del .map de
  // la lista: con cientos de pedidos eso es n² en cada tecla del buscador.
  // Mismo número que antes (sale del mismo `filtered`), solo que en una pasada.
  const conteoGrupo = { [LISTO_PARA_SALIR]: 0, [SIGUE_EN_FABRICA]: 0 }
  for (const x of filtered) conteoGrupo[prioridadDespacho(x)]++

  function expandirTodos() { setExpandedPedidos(new Set(paginados.map(p => p.PEDIDO_ID))) }
  function contraerTodos()  { setExpandedPedidos(new Set()) }

  // El contador cuenta SOLO lo que despacho puede despachar hoy.
  //
  // Antes contaba todo lo no cerrado: 71, de los cuales 66 seguian en fabrica.
  // Erika podia despachar absolutamente todo lo suyo y el numero no bajaba, asi
  // que la bandeja nunca llegaba a cero y no le decia nada. Una bandeja que no
  // puede vaciarse no informa: solo pesa.
  //
  // Los de fabrica siguen abajo, visibles, en su grupo — pero no son pendiente
  // suyo, porque no dependen de ella.
  const listosCount = pedidos.filter(p => prioridadDespacho(p) === LISTO_PARA_SALIR).length
  const enFabricaCount = pedidos.filter(p => prioridadDespacho(p) !== LISTO_PARA_SALIR).length
  const pendienteCount = listosCount

  async function handleFotoGuia(file) {
    if (!file) return
    try {
      const base64 = await resizeImageBase64(file)
      setGuia(g => ({ ...g, fotoBase64: base64, fotoPreview: base64 }))
    } catch(e) { console.error('Error foto:', e) }
  }

  /**
   * Cierra el pedido sin número de guía (taxi, retiro en tienda, entrega en mano).
   * Deja constancia en la bitácora de que se cerró sin guía y de quién lo hizo,
   * para que después se pueda distinguir de un despacho con transportista.
   */
  async function completarSinGuia(p) {
    const pendiente = parseFloat(p.MONTO_PENDIENTE || 0)
    const aviso = pendiente > 0.01
      ? `\n\n⚠️ OJO: este pedido debe $${pendiente.toFixed(2)}. Cobra antes de entregarlo.`
      : ''
    if (!window.confirm(
      `¿Marcar ${p.PEDIDO_ID} como entregado SIN guía?\n\n` +
      `Úsalo para envíos en taxi, entregas en mano o retiros en tienda.${aviso}`
    )) return

    setSaving(true)
    setSavingMsg('Cerrando pedido…')
    try {
      const res = await fetch(`/api/pedidos/${p.PEDIDO_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ESTADO_PEDIDO: 'COMPLETADO',
          NOTA: `Entregado sin guía (taxi / retiro en tienda) por ${user?.nombre || 'despacho'}`,
          _usuarioId: user?.id,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { alert('Error: ' + (data.error || 'No se pudo cerrar el pedido')); return }
      showToast(`✅ ${p.PEDIDO_ID} entregado`)
      await loadPedidos()
    } catch (e) {
      alert('Error de conexión: ' + (e?.message || e))
    } finally { setSaving(false); setSavingMsg('') }
  }

  async function registrarDespacho(pedidoId) {
    if (!guia.numero.trim()) { alert('El número de guía es obligatorio'); return }
    setSaving(true)
    setSavingMsg(guia.fotoBase64 ? 'Subiendo foto…' : 'Guardando…')
    try {
      const res = await fetch(`/api/pedidos/${pedidoId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ESTADO_PEDIDO:     'COMPLETADO',
          GUIA_NUMERO:       guia.numero.trim(),
          GUIA_TRANSPORTISTA:guia.transportista,
          GUIA_FOTO_BASE64:  guia.fotoBase64 || null,
          _usuarioId:        user?.id,
        }),
      })
      const data = await res.json()
      if (!res.ok) { alert('Error: ' + (data.error || 'No se pudo guardar')); return }
      showToast(`✅ ${pedidoId} despachado con guía`)
      setSelectedPedido(null)
      setGuia({ numero: '', transportista: 'SERVIENTREGA', fotoBase64: null, fotoPreview: null })
      loadPedidos()
    } finally { setSaving(false); setSavingMsg('') }
  }

  return (
    <div className="flex flex-col h-dvh md:h-auto">
      <BarraFiltros
        titulo="Despachos"
        insignia={pendienteCount > 0 && (
          <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-yellow-500 text-black flex-shrink-0">
            {pendienteCount}
          </span>
        )}
        accion={(
          <Link href="/dashboard/historial?estado=COMPLETADO"
            className="text-xs text-gray-400 hover:text-white border border-gray-700 rounded-xl px-3 py-2 transition-colors flex-shrink-0">
            ✅ Ver despachados{cerradosCount != null ? ` (${cerradosCount})` : ''} →
          </Link>
        )}
        busqueda={busqueda}
        onBusqueda={setBusqueda}
        chips={chipsDe(CHIP_D)}
        onQuitarChip={quitarFiltro}
        onLimpiar={limpiarFiltros}
        abierto={valores.panelAbierto}
        onAlternarPanel={() => set('panelAbierto', (v) => !v)}
        onExpandir={expandirTodos}
        onContraer={contraerTodos}
      >
          <div className="grid grid-cols-2 gap-2">
            {/* <label htmlFor> y no <span>: tocar el texto enfoca el campo y el lector
                lo nombra. El borde naranja ya marca "con filtro", no el foco: por eso
                el anillo propio en focus. */}
            <div className="flex flex-col gap-1">
              <label htmlFor="despacho-fecha-desde" className="text-[11px] text-gray-400 uppercase tracking-wider px-1">Fecha desde</label>
              <input id="despacho-fecha-desde" type="date" className={`w-full bg-gray-800 border rounded-xl px-3 py-2.5 min-h-[44px] text-sm outline-none focus:ring-2 focus:ring-mandarina-500/60 cursor-pointer transition-colors
                ${fechaDesde ? 'border-mandarina-500 text-mandarina-400' : 'border-gray-700 text-gray-300'}`}
                value={fechaDesde} onChange={e => setFechaDesde(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="despacho-fecha-hasta" className="text-[11px] text-gray-400 uppercase tracking-wider px-1">Fecha hasta</label>
              <input id="despacho-fecha-hasta" type="date" className={`w-full bg-gray-800 border rounded-xl px-3 py-2.5 min-h-[44px] text-sm outline-none focus:ring-2 focus:ring-mandarina-500/60 cursor-pointer transition-colors
                ${fechaHasta ? 'border-mandarina-500 text-mandarina-400' : 'border-gray-700 text-gray-300'}`}
                value={fechaHasta} onChange={e => setFechaHasta(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-col gap-1 mt-2">
            <span id="despacho-tienda" className="text-[11px] text-gray-400 uppercase tracking-wider px-1">Tienda</span>
            <div role="group" aria-labelledby="despacho-tienda" className="grid grid-cols-4 gap-2">
              {['', ...TIENDAS_D].map(t => {
                const activo = tienda === t
                return (
                  <button key={t || 'todas'} type="button" aria-pressed={activo} onClick={() => setTienda(t)}
                    className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold transition-colors outline-none focus:ring-2 focus:ring-mandarina-500/60
                      ${activo ? 'border-mandarina-500 bg-mandarina-500/15 text-mandarina-400' : 'border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-500'}`}>
                    {t ? `${ICONO_TIENDA[t]} ${t}` : 'Todas'}
                    <span className="block text-[11px] font-normal text-gray-400">{t ? (porTienda[t] || 0) : pedidos.length}</span>
                  </button>
                )
              })}
            </div>
          </div>
      </BarraFiltros>

      <div ref={contenedorRef} className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <AvisoFiltros visible={avisoFiltro} onLimpiar={limpiarFiltros} onOcultar={ocultarAviso} />
          {estado === 'CARGANDO' ? (
            <div className="flex justify-center py-12" role="status">
              <div className="w-8 h-8 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
              <span className="sr-only">Cargando…</span>
            </div>
          ) : estado === 'ERROR' ? (
            /* Un fallo NO es "todo despachado". Antes los dos se veían igual. */
            <div className="card p-8 text-center border-red-500/40">
              <div className="text-4xl mb-3">⚠️</div>
              <div className="font-medium text-white">No se pudo cargar la bandeja</div>
              <div className="text-sm text-gray-500 mt-1">{errorTexto}</div>
              <div className="text-xs text-gray-600 mt-2">
                No es que no haya nada que despachar: es que no pudimos leerlo.
              </div>
              <button onClick={() => loadPedidos()} className="btn-primary text-sm px-4 py-2 mt-4">
                Reintentar
              </button>
            </div>
          ) : filtered.length === 0 && estado === 'VACIO' ? (
            <div className="card p-8 text-center">
              <div className="text-4xl mb-3">✅</div>
              <div className="text-gray-400 font-medium">¡Todo despachado!</div>
            </div>
          ) : (
            <>
            {/* Expandir/Contraer se subieron a la cabecera fija (26-ago-2026):
                acá abajo se iban con el scroll justo cuando hacían falta, que es
                con la lista larga. El contador sí se queda: describe lo que hay
                debajo, no es una acción. Mismo sitio que en Producción. */}
            <div className="text-xs text-gray-600 mb-3">
              {hayMas ? `Mostrando ${paginados.length} de ${filtered.length} pedido(s)` : `${filtered.length} pedido(s)`}
            </div>
            {/* La bandeja en blanco. Si no queda nada listo para salir, se dice
                con todas las letras aunque abajo haya pedidos en producción: eso
                es contexto, no trabajo suyo. Es el momento en que despacho sabe
                que terminó. */}
            {listosCount === 0 && (
              <div className="card p-6 text-center mb-3 border-green-500/30">
                <div className="text-3xl mb-2">✅</div>
                <div className="font-medium text-white">No hay nada por despachar</div>
                <div className="text-sm text-gray-500 mt-1">
                  {enFabricaCount > 0
                    ? `${enFabricaCount} pedido(s) siguen en producción — los ves abajo por si quieres adelantarte`
                    : 'Todo al día'}
                </div>
              </div>
            )}
            <div className="space-y-2">
              {paginados.map((p, i) => {
                const esCompletado = esCerrado(p)
                // Encabezado al empezar cada grupo. Solo en "Por despachar":
                // en Completados están todos cerrados y no hay dos grupos.
                const abreGrupo =
                  (i === 0 || prioridadDespacho(paginados[i - 1]) !== prioridadDespacho(p))
                const listo = prioridadDespacho(p) === LISTO_PARA_SALIR
                const etiqueta = ESTADO_ETIQUETA[p.ESTADO_PEDIDO] ||
                  { txt: p.ESTADO_PEDIDO, cls: 'bg-gray-500/20 text-gray-400' }
                const montoTotal = parseFloat(p.MONTO_TOTAL || 0)
                const montoPendiente = parseFloat(p.MONTO_PENDIENTE || 0)
                const itemsActivos = (p.items || []).filter(i => i.SUBESTADO !== 'ELIMINADO' && i.SUBESTADO !== 'ENTREGADO_TIENDA')
                const isExpanded = expandedPedidos.has(p.PEDIDO_ID)

                return (
                  <Fragment key={p.PEDIDO_ID}>
                  {abreGrupo && (
                    <div className={`flex items-center gap-2 pt-3 pb-1 ${i === 0 ? '' : 'mt-3 border-t border-gray-800'}`}>
                      <span className="text-sm" aria-hidden="true">{listo ? '📦' : '🏭'}</span>
                      <span className={`text-xs font-semibold uppercase tracking-wider ${listo ? 'text-yellow-400' : 'text-blue-400'}`}>
                        {listo ? 'Listos para salir' : 'Todavía en producción'}
                      </span>
                      <span className="text-xs text-gray-600">
                        · {conteoGrupo[prioridadDespacho(p)]}
                      </span>
                    </div>
                  )}
                  <div
                    className={`card overflow-hidden border-l-4 ${esCompletado ? 'border-l-green-500' : 'border-l-yellow-500'}`}>

                    {/* Cabecera — siempre visible, clic para expandir */}
                    {/* aria-expanded: el lector anuncia si el detalle está abierto o cerrado */}
                    <button
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedPedidos(prev => {
                        const n = new Set(prev)
                        n.has(p.PEDIDO_ID) ? n.delete(p.PEDIDO_ID) : n.add(p.PEDIDO_ID)
                        return n
                      })}
                      className="w-full p-4 flex items-center gap-3 hover:bg-gray-800/30 transition-colors text-left">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-mono font-bold text-white">{p.PEDIDO_ID}</span>
                          <span className="text-sm">{ICONO_TIENDA[p.TIENDA_ID] || '🏪'}</span>
                          {/* El estado REAL, no "listo/completado": el chico de
                              despacho necesita distinguir lo que sigue en la
                              fábrica de lo que ya está para salir. */}
                          <span className={`badge text-xs ${etiqueta.cls}`}>{etiqueta.txt}</span>
                          {montoPendiente > 0.01
                            ? <span className="text-xs text-yellow-400 bg-yellow-500/10 px-2 py-0.5 rounded-full">Debe ${montoPendiente.toFixed(2)}</span>
                            : <span className="text-xs text-green-400 bg-green-500/10 px-2 py-0.5 rounded-full">✓ Pagado</span>}
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatFechaDia(p.FECHA_PEDIDO)} · {itemsActivos.length} prenda(s) · ${montoTotal.toFixed(2)}
                          {p.GUIA_NUMERO && <span className="text-green-400 ml-2">· Guía #{p.GUIA_NUMERO}</span>}
                        </div>
                      </div>
                      <span className="text-gray-600 text-sm flex-shrink-0" aria-hidden="true">{isExpanded ? '▲' : '▼'}</span>
                    </button>

                    {p.INSTRUCCIONES && <div className="px-4 pb-4 -mt-1"><AvisoInstrucciones texto={p.INSTRUCCIONES} /></div>}

                    {/* Acciones SIEMPRE visibles: con ~150 pedidos pendientes,
                        obligar a expandir cada uno para cerrarlo es inviable.
                        Van fuera del <button> de arriba porque no se pueden anidar
                        botones dentro de un botón. */}
                    {!esCompletado && (
                      <div className="px-4 pb-3 -mt-1 flex gap-2">
                        <button
                          onClick={() => completarSinGuia(p)}
                          disabled={saving}
                          className="flex-1 bg-green-600 hover:bg-green-500 text-white text-xs font-bold px-3 py-2.5 rounded-xl transition-colors disabled:opacity-50">
                          ✅ Entregado sin guía
                        </button>
                        <button
                          onClick={() => {
                            setSelectedPedido(p.PEDIDO_ID === selectedPedido ? null : p.PEDIDO_ID)
                            setExpandedPedidos(prev => new Set(prev).add(p.PEDIDO_ID))
                          }}
                          className="flex-1 bg-mandarina-500 hover:bg-mandarina-600 text-white text-xs font-bold px-3 py-2.5 rounded-xl transition-colors">
                          🚚 Registrar guía
                        </button>
                      </div>
                    )}

                    {/* Contenido expandido */}
                    {isExpanded && (
                      <div className="border-t border-gray-800 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <Link href={`/dashboard/pedido/${p.PEDIDO_ID}`}
                            onClick={e => e.stopPropagation()}
                            className="text-xs text-mandarina-400 hover:underline">
                            Ver pedido completo →
                          </Link>
                          {/* Las acciones viven arriba, siempre visibles. */}
                        </div>

                        <div className="space-y-2">
                          {itemsActivos.map(item => (
                            <div key={item.ITEM_ID} className="flex items-center gap-3 bg-gray-800/40 rounded-xl px-3 py-2">
                              {item.FOTO_PECHO_URL
                                ? <img src={imagenAncho(item.FOTO_PECHO_URL, 150)} loading="lazy" alt={`Foto de ${item.PRODUCTO_NOMBRE || 'la prenda'}`} className="w-12 h-12 rounded-lg object-cover flex-shrink-0 border border-gray-700" />
                                : <div className="w-12 h-12 rounded-lg bg-gray-800 flex items-center justify-center flex-shrink-0"><span className="text-gray-600 text-lg">👕</span></div>}
                              <div className="flex-1 min-w-0">
                                <div className="text-sm text-white font-medium truncate">{item.PRODUCTO_NOMBRE}</div>
                                <div className="text-xs text-gray-500">{item.TALLA} · {item.COLOR} · {item.AREA}</div>
                              </div>
                              <span className={"text-xs px-2 py-0.5 rounded-full flex-shrink-0 " + (item.SUBESTADO === 'LISTO' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400')}>
                                {item.SUBESTADO === 'LISTO' ? '✅' : '⏳'}
                              </span>
                            </div>
                          ))}
                        </div>

                        {p.GUIA_NUMERO && (
                          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 flex items-center gap-3">
                            <div className="text-xl">📦</div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs text-green-400 font-semibold mb-0.5">Guía de despacho</div>
                              <div className="text-white font-mono font-bold"># {p.GUIA_NUMERO}</div>
                              <div className="text-xs text-gray-400">{p.GUIA_TRANSPORTISTA}{p.GUIA_FECHA ? ` · ${formatFechaCorta(p.GUIA_FECHA) || p.GUIA_FECHA}` : ''}</div>
                            </div>
                            <ConsultarGuia numero={p.GUIA_NUMERO} transportista={p.GUIA_TRANSPORTISTA} className="flex-shrink-0" />
                            {p.GUIA_FOTO_URL && (
                              // Enlace en vez de img con onClick: se alcanza con teclado
                              // y se puede abrir en otra pestaña como cualquier link.
                              <a href={p.GUIA_FOTO_URL} target="_blank" rel="noopener noreferrer"
                                className="flex-shrink-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-mandarina-500/60">
                                <img src={p.GUIA_FOTO_URL} alt={`Foto de la guía ${p.GUIA_NUMERO || ''}`} loading="lazy"
                                  className="w-14 h-14 rounded-xl object-cover border border-green-500/30 cursor-pointer hover:opacity-80 transition-opacity" />
                              </a>
                            )}
                          </div>
                        )}

                        {selectedPedido === p.PEDIDO_ID && (
                          <div className="border border-gray-700 rounded-xl bg-gray-900/50 p-4 space-y-3">
                            <div className="text-sm font-semibold text-white">📝 Registrar guía de envío</div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                {/* Teclado numérico en el celular, sin autocorrector ni
                                    sugerencias (un número de guía no es una palabra).
                                    Sin autoFocus: en el celular abría el teclado de golpe
                                    y tapaba media pantalla al tocar "Registrar guía". */}
                                <label className="label" htmlFor={`guia-numero-${p.PEDIDO_ID}`}>Número de guía *</label>
                                <input id={`guia-numero-${p.PEDIDO_ID}`} className="input" placeholder="ej: 7890123456"
                                  inputMode="numeric" autoComplete="off" spellCheck={false}
                                  value={guia.numero}
                                  onChange={e => setGuia(g => ({ ...g, numero: e.target.value }))} />
                              </div>
                              <div>
                                <label className="label" htmlFor={`guia-transp-${p.PEDIDO_ID}`}>Transportista</label>
                                <select id={`guia-transp-${p.PEDIDO_ID}`} className="input" value={guia.transportista}
                                  onChange={e => setGuia(g => ({ ...g, transportista: e.target.value }))}>
                                  {['SERVIENTREGA','TRAMACO','LAAR','RETIRO_TIENDA'].map(t => <option key={t}>{t}</option>)}
                                </select>
                              </div>
                            </div>

                            {/* sr-only y no hidden: con `hidden` el input no recibe foco y
                                la foto no se podía elegir con teclado. focus-within pinta el
                                anillo en la zona. Sin `capture`: así se puede elegir de la galería (21-nov). */}
                            <label className={`flex items-center gap-3 border-2 border-dashed rounded-xl p-3 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-mandarina-500/60
                              ${guia.fotoPreview ? 'border-green-500 bg-green-500/5' : 'border-gray-700 hover:border-gray-500'}`}>
                              <input type="file" accept="image/*" className="sr-only"
                                onChange={e => handleFotoGuia(e.target.files[0])} />
                              {guia.fotoPreview ? (
                                <div className="flex items-center gap-3 w-full">
                                  <img src={guia.fotoPreview} alt="Foto de la guía elegida" className="w-14 h-14 rounded-xl object-cover" />
                                  <div className="flex-1">
                                    <div className="text-green-400 text-sm font-medium">✓ Foto cargada</div>
                                    <div className="text-gray-500 text-xs">Toca para cambiar</div>
                                  </div>
                                  <button type="button" aria-label="Quitar foto de la guía"
                                    onClick={e => { e.preventDefault(); setGuia(g => ({...g, fotoBase64: null, fotoPreview: null})) }}
                                    className="text-red-400 text-xs min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg">
                                    <span aria-hidden="true">✕</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-3">
                                  <span className="text-2xl" aria-hidden="true">📷</span>
                                  <div>
                                    <div className="text-gray-300 text-sm">Foto de la guía Servientrega</div>
                                    <div className="text-gray-600 text-xs">Opcional · sube a Cloudinary</div>
                                  </div>
                                </div>
                              )}
                            </label>

                            <button
                              onClick={() => registrarDespacho(p.PEDIDO_ID)}
                              disabled={saving || !guia.numero.trim()}
                              className="w-full py-3 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 transition-colors
                                bg-green-500 hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed">
                              {saving
                                ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />{savingMsg}</>
                                : '✅ Confirmar despacho → Completado'}
                            </button>
                            {/* El texto de avance ("Subiendo foto…") cambia DENTRO de un botón
                                deshabilitado: el lector no lo anuncia. Esta copia invisible sí. */}
                            <span className="sr-only" aria-live="polite">{saving ? savingMsg : ''}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  </Fragment>
                )
              })}
            </div>
            {hayMas && (
              <button
                onClick={() => setVisibles(v => v + PAGE_SIZE_D)}
                className="w-full mt-3 py-3 rounded-xl border border-gray-700 text-gray-400 text-sm font-medium hover:bg-gray-800 hover:text-white transition-colors">
                Cargar más ({filtered.length - visibles} restantes)
              </button>
            )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
