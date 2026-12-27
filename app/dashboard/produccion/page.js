'use client'
import TextoConEnlaces from '@/components/TextoConEnlaces'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { coincideBusqueda } from '@/lib/buscarPedido'
import { parseFecha, diasHastaEntrega, formatFechaDia, formatFechaCorta, hoyEcuador, inicioDiaEcuador, finDiaEcuador } from '@/lib/parseFecha'
import { PdfConfeccion, PdfConfeccionPagina, paginarItems } from '@/components/pedido/PdfPedido'
import PdfScaler from '@/components/pedido/PdfScaler'
import { imagenAncho } from '@/lib/imagenes'
import { estadoBandeja } from '@/lib/bandeja-estado'
import { useEstadoPantalla, useScrollGuardado } from '@/lib/useEstadoPantalla'
import BloqueDiseno from '@/components/diseno/BloqueDiseno'
import AvisoFiltros from '@/components/AvisoFiltros'
import { AvisoInstrucciones } from '@/components/pedido/Instrucciones'
import BarraFiltros from '@/components/BarraFiltros'
import { ESTADO_LABELS } from '@/lib/labels'
import { showToast } from '@/components/ToastHost'
import { pideConfirmacion, visibleEnTodos, MS_DESHACER_LISTO } from '@/lib/estados-finales'
import { descargarPdfPendientes } from '@/lib/pdf-pendientes'
import { comparadorOrden, siguienteOrden, contarEntregas, pasaFiltroEntrega, plural, textoEntrega,
         textoConteo, haceCuanto } from '@/lib/orden-produccion'

const AVISO_NO_GUARDO = '⚠️ No se guardó. Revisa la conexión e intenta otra vez.'

// La bandeja vive abierta toda la mañana en el taller: sin esto, lo que entra o
// cambia otra persona no se ve hasta que alguien recarga a mano.
const MS_REFRESCO = 90_000
// Cada cuánto se repinta "Actualizado hace X min" (no pide nada al servidor).
const MS_RELOJ = 30_000

// Foto ampliada y vista del PDF: con teclado o lector de pantalla no hay "fondo"
// que tocar, así que Escape es la salida que se espera de un diálogo. Al cerrar,
// el foco vuelve a donde estaba (el botón de la foto o el del PDF) para no
// dejar a nadie al principio de la página.
function useCerrarConEscape(abierto, cerrar) {
  const cerrarRef = useRef(cerrar)
  cerrarRef.current = cerrar
  useEffect(() => {
    if (!abierto) return
    const previo = typeof document !== 'undefined' ? document.activeElement : null
    const alTeclear = (e) => { if (e.key === 'Escape') cerrarRef.current?.() }
    window.addEventListener('keydown', alTeclear)
    return () => {
      window.removeEventListener('keydown', alTeclear)
      previo?.focus?.()
    }
  }, [abierto])
}

const SUBESTADO_CONFIG = {
  SOLICITADO:         { label: '⏳ Solicitado',          color: 'bg-yellow-500' },
  ESPERANDO_PRENDA:   { label: '⏸️ Esperando prenda',    color: 'bg-orange-500' },
  EN_PROCESO:         { label: '🔧 En proceso',          color: 'bg-blue-500' },
  ENVIADO_APROBACION: { label: '📤 Enviado aprobación',  color: 'bg-purple-500' },
  LISTO:              { label: '✅ Listo',               color: 'bg-green-500' },
  ENTREGADO_TIENDA:   { label: '🏪 Entregado en tienda', color: 'bg-gray-500' },
}
const SUBESTADOS_ORDEN = ['SOLICITADO', 'ESPERANDO_PRENDA', 'EN_PROCESO', 'ENVIADO_APROBACION', 'LISTO']

// itemEsDeUsuario vivía aquí. Ahora está en lib/areas-usuario.js y lo aplica el
// SERVIDOR, contra la cookie firmada: mientras vivió en el navegador había que
// mandar las 3.541 filas de la base entera para que el celular descartara el 95 %,
// y `?rol=ADMIN` viajaba en la URL donde cualquiera podía cambiarlo.
// Ver docs/superpowers/specs/2026-08-19-bandeja-produccion-design.md

const AREAS_BASE_P = ['ESTAMPADO', 'SUBLIMACION', 'BORDADO']
const ORDEN_P = ['SOLICITADO','ESPERANDO_PRENDA','EN_PROCESO','ENVIADO_APROBACION','LISTO','ENTREGADO_TIENDA','ELIMINADO']
const PAGE_SIZE_P = 20

function parseSubestadoP(str, areaStr) {
  if (!str) return null
  const areas = (areaStr||'').split(/\s*\+\s*|\s*,\s*/).map(a=>a.trim().toUpperCase()).filter(a=>AREAS_BASE_P.includes(a))
  if (str.includes(':')) {
    const r={}; str.split('|').forEach(p=>{const[a,e]=p.split(':');if(a&&e)r[a.trim()]=e.trim()})
    return {tipo:'multi', estados:r, areas}
  }
  if (areas.length>1) { const r={}; areas.forEach(a=>r[a]=str); return {tipo:'multi',estados:r,areas} }
  return {tipo:'simple', estado:str, areas}
}
function globalP(estados) {
  const vals=Object.values(estados); let mi=ORDEN_P.length
  vals.forEach(v=>{const i=ORDEN_P.indexOf(v);if(i>=0&&i<mi)mi=i})
  return ORDEN_P[mi]||'SOLICITADO'
}
function areaUsuarioP(u, item) {
  if (u?.rol==='ADMIN') return null
  const areas=(u?.areas||[]).filter(a=>AREAS_BASE_P.includes(a))
  if (areas.length>0&&areas[0]!=='TODAS') return areas.find(a=>(item.AREA||'').toUpperCase().includes(a))||null
  if (u?.rol==='ESTAMPADO')   return (item.AREA||'').includes('ESTAMPADO')   ? 'ESTAMPADO'   : null
  if (u?.rol==='SUBLIMACION') return (item.AREA||'').includes('SUBLIMACION') ? 'SUBLIMACION' : null
  if (u?.rol==='BORDADO')     return (item.AREA||'').includes('BORDADO')     ? 'BORDADO'     : null
  return null
}
const AREA_COLORS = { ESTAMPADO: 'text-orange-400', SUBLIMACION: 'text-blue-400', BORDADO: 'text-purple-400' }
const TIENDA_COLORS = { MANDARINA: '#FF6B00', INDSTORE: '#E91E8C', YAW: '#6C3FC5' }

// ─── Combo de ESTADO DEL PEDIDO (al lado del PDF) ─────────────────────────────
// Cierra o mueve el pedido entero (En producción, En despacho, Completado,
// Entregado, Cancelado) sin abrirlo. Mismo PATCH y misma regla que el combo del
// detalle del pedido: solo ADMIN. Queda en la bitácora con quién lo cambió.
function ComboEstadoPedido({ pedido, user, onCambio }) {
  const [estado, setEstado] = useState(pedido.ESTADO_PEDIDO || 'EN_FABRICA')
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState('')
  // Completado / Entregado / Cancelado sacan el pedido de la lista: se piden con
  // un "¿Seguro?" en línea, nunca de un solo toque.
  const [porConfirmar, setPorConfirmar] = useState(null)
  if (user?.rol !== 'ADMIN') return null

  function elegir(nuevo) {
    if (pideConfirmacion(estado, nuevo)) { setPorConfirmar(nuevo); return }
    cambiar(nuevo)
  }

  async function cambiar(nuevo) {
    setPorConfirmar(null)
    if (!nuevo || nuevo === estado) return
    const antes = estado
    setEstado(nuevo); setGuardando(true); setAviso('')
    try {
      const res = await fetch(`/api/pedidos/${pedido.PEDIDO_ID}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ESTADO_PEDIDO: nuevo, _usuarioId: user?.id }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.error || `Error ${res.status}`)
      }
      setAviso('✓')
      onCambio(nuevo)
    } catch (e) {
      setEstado(antes)
      setAviso('⚠️ No se guardó')
      showToast(`⚠️ ${pedido.PEDIDO_ID}: no se cambió el estado. ${e.message || ''}`.trim(), 'error')
    } finally {
      setGuardando(false)
      setTimeout(() => setAviso(''), 3000)
    }
  }

  if (porConfirmar) return (
    <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap justify-end" role="group"
      aria-label={`Confirmar cambio de estado de ${pedido.PEDIDO_ID}`}
      onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
      <span className="text-xs text-amber-300">¿Pasar a {ESTADO_LABELS[porConfirmar] || porConfirmar}? Sale de la lista.</span>
      <button onClick={() => cambiar(porConfirmar)}
        className="px-3 min-h-[36px] rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-500">Sí, cambiar</button>
      <button onClick={() => setPorConfirmar(null)} autoFocus
        className="px-3 min-h-[36px] rounded-lg text-xs font-semibold bg-gray-700 text-white hover:bg-gray-600">No</button>
    </div>
  )

  return (
    <div className="flex items-center gap-1 flex-shrink-0" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
      {aviso && <span className={`text-[11px] ${aviso.startsWith('⚠️') ? 'text-red-400' : 'text-green-400'}`}>{aviso}</span>}
      <select value={estado} disabled={guardando} onChange={e => elegir(e.target.value)}
        title="Estado del pedido" aria-label={`Estado del pedido ${pedido.PEDIDO_ID}`}
        className={`bg-gray-800 border rounded-xl px-2 py-1.5 text-xs outline-none cursor-pointer max-w-[150px]
          ${guardando ? 'opacity-50 border-gray-700 text-gray-500' : 'border-gray-600 text-gray-200 hover:border-white'}`}>
        {Object.entries(ESTADO_LABELS).filter(([k]) => k !== 'PENDIENTE_FABRICA' || k === estado)
          .map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </div>
  )
}

// ─── ItemCard ─────────────────────────────────────────────────────────────────
function ItemCard({ item, itemsDelPedido, userId, user, onSubestadoChange }) {
  const parsed = parseSubestadoP(item.SUBESTADO, item.AREA)
  const esMulti = parsed?.tipo === 'multi'
  const miArea = areaUsuarioP(user, item)

  const [estadosLocales, setEstadosLocales] = useState(
    esMulti ? {...parsed.estados} : {_s: parsed?.estado||'SOLICITADO'}
  )
  const subestadoActual = esMulti ? globalP(estadosLocales) : (estadosLocales._s||'SOLICITADO')

  const [subestadoCorte, setSubestadoCorte] = useState(item.SUBESTADO_CORTE || 'PENDIENTE')
  const CORTE_CONFIG = [
    { key: 'PENDIENTE',  label: '✂️ Pendiente',  cls: 'bg-gray-600' },
    { key: 'SOLICITADO', label: '🛒 Solicitado', cls: 'bg-yellow-500' },
    { key: 'CORTADO',    label: '✅ Cortado',    cls: 'bg-green-500' },
  ]

  // Re-sincronizar con lo que trae el servidor.
  //
  // Los estados se copian de las props UNA vez, al montar. Con el refresco
  // silencioso (cada 90 s y al volver a la pestaña) la lista trae lo nuevo, pero
  // una tarjeta abierta seguía pintando lo que había al abrirla: alguien de otra
  // área marcaba En proceso y aquí seguía Solicitado.
  //
  // Se recuerda el ÚLTIMO valor que ya se tuvo en cuenta (el que llegó o el que
  // esta tarjeta le avisó al padre): así el eco de nuestro propio guardado no
  // pisa los estados por área de una prenda multi-área — el padre solo guarda el
  // estado GLOBAL — y solo un cambio de verdad re-sincroniza.
  // Nunca mientras hay un guardado en vuelo ni durante el «Deshacer»: ahí manda
  // lo que la persona acaba de tocar.
  const ultimoSubestado = useRef(item.SUBESTADO)
  const ultimoCorte = useRef(item.SUBESTADO_CORTE)
  const [guardandoSub, setGuardandoSub] = useState(false)
  const [guardandoCorte, setGuardandoCorte] = useState(false)

  async function handleCorte(s) {
    const prev = subestadoCorte; setSubestadoCorte(s)
    setGuardandoCorte(true)
    try {
      const res = await fetch(`/api/pedidos/item/${item.ITEM_ID}`, {
        method:'PATCH', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ SUBESTADO_CORTE: s, _usuarioId: userId }),
      })
      if (!res.ok) { setSubestadoCorte(prev); showToast(AVISO_NO_GUARDO, 'error') }
      else ultimoCorte.current = s
    } catch { setSubestadoCorte(prev); showToast(AVISO_NO_GUARDO, 'error') }
    finally { setGuardandoCorte(false) }
  }

  // ✅ Listo hace que la prenda salga de «Todos». Durante unos segundos se queda
  // a la vista con «Deshacer», por si el toque fue sin querer.
  const [deshacer, setDeshacer] = useState(null)   // { s, areaRol } a restaurar
  const timerDeshacer = useRef(null)
  useEffect(() => () => clearTimeout(timerDeshacer.current), [])

  useEffect(() => {
    if (guardandoSub || deshacer) return
    if (item.SUBESTADO === ultimoSubestado.current) return
    ultimoSubestado.current = item.SUBESTADO
    const p = parseSubestadoP(item.SUBESTADO, item.AREA)
    setEstadosLocales(p?.tipo === 'multi' ? { ...p.estados } : { _s: p?.estado || 'SOLICITADO' })
  }, [item.SUBESTADO, item.AREA, guardandoSub, deshacer])

  useEffect(() => {
    if (guardandoCorte) return
    if (item.SUBESTADO_CORTE === ultimoCorte.current) return
    ultimoCorte.current = item.SUBESTADO_CORTE
    setSubestadoCorte(item.SUBESTADO_CORTE || 'PENDIENTE')
  }, [item.SUBESTADO_CORTE, guardandoCorte])

  const fotos = [
    { key: 'FOTO_PECHO_URL', label: 'Pecho' },
    { key: 'FOTO_ESPALDA_URL', label: 'Espalda' },
    { key: 'FOTO_MANGA_D_URL', label: 'M.Der' },
    { key: 'FOTO_MANGA_I_URL', label: 'M.Izq' },
  ].filter(f => item[f.key])

  const [fotoActiva, setFotoActiva] = useState(fotos[0]?.key || null)
  const [fotoFullscreen, setFotoFullscreen] = useState(null)
  useCerrarConEscape(!!fotoFullscreen, () => setFotoFullscreen(null))
  const fotoActual = fotos.find(f => f.key === (fotoActiva || fotos[0]?.key)) || fotos[0]
  const [editingNota, setEditingNota] = useState(false)
  const [notaText, setNotaText] = useState(item.NOTAS_AREA || '')
  const [notaGuardada, setNotaGuardada] = useState(item.NOTAS_AREA || '')
  const [savingNota, setSavingNota] = useState(false)
  const [notaError, setNotaError] = useState('')

  async function handleSubestado(s, areaRol) {
    const anterior = areaRol ? (estadosLocales[areaRol] || 'SOLICITADO') : (estadosLocales._s || 'SOLICITADO')
    if (s === anterior) return
    const body = { SUBESTADO: s, _usuarioId: userId }
    if (areaRol) body.AREA_ROL = areaRol
    clearTimeout(timerDeshacer.current); setDeshacer(null)
    if (areaRol) {
      setEstadosLocales(prev => ({...prev, [areaRol]: s}))
    } else {
      setEstadosLocales({_s: s})
    }
    setGuardandoSub(true)
    try {
      const res = await fetch(`/api/pedidos/item/${item.ITEM_ID}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        setEstadosLocales(esMulti ? {...parsed.estados} : {_s: parsed?.estado||'SOLICITADO'})
        showToast(AVISO_NO_GUARDO, 'error')
      } else {
        const nuevoGlobal = areaRol ? globalP({...estadosLocales, [areaRol]: s}) : s
        // Lo que el padre va a guardar en item.SUBESTADO: es nuestro propio eco,
        // no un cambio que haya que re-sincronizar.
        ultimoSubestado.current = nuevoGlobal
        onSubestadoChange?.(item.ITEM_ID, nuevoGlobal)
        if (s === 'LISTO') {
          setDeshacer({ s: anterior, areaRol })
          timerDeshacer.current = setTimeout(() => setDeshacer(null), MS_DESHACER_LISTO)
        }
      }
    } catch {
      setEstadosLocales(esMulti ? {...parsed.estados} : {_s: parsed?.estado||'SOLICITADO'})
      showToast(AVISO_NO_GUARDO, 'error')
    } finally {
      setGuardandoSub(false)
    }
  }

  async function handleGuardarNota() {
    setSavingNota(true); setNotaError('')
    try {
      const res = await fetch(`/api/pedidos/item/${item.ITEM_ID}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ NOTAS_AREA: notaText, _usuarioId: userId }),
      })
      const data = await res.json()
      if (res.ok && data.ok) { setNotaGuardada(notaText); setEditingNota(false) }
      else setNotaError(data.error || 'Error al guardar')
    } catch { setNotaError('Error de conexión') }
    finally { setSavingNota(false) }
  }

  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="font-semibold text-white">{item.PRODUCTO_NOMBRE}</div>
          {/* Lo que la persona del taller busca de un vistazo: QUÉ talla y
              CUÁNTAS. Antes iba en una línea gris de 12 px, igual que la fecha. */}
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {item.COLOR && (
              <span className="px-2 py-0.5 rounded-md bg-gray-800 border border-gray-700 text-sm font-semibold text-white">
                {item.COLOR}
              </span>
            )}
            {item.TALLA && (
              <span className="px-2 py-0.5 rounded-md bg-gray-700 border border-gray-600 text-base font-bold text-white">
                <span className="text-xs font-medium text-gray-300 mr-1">Talla</span>{item.TALLA}
              </span>
            )}
            <span className="px-2 py-0.5 rounded-md bg-gray-700 border border-gray-600 text-base font-bold text-white">
              {item.CANTIDAD}<span className="text-xs font-medium text-gray-300 ml-1">uni</span>
            </span>
          </div>
        </div>
        <span className={`badge text-xs text-white flex-shrink-0 ${SUBESTADO_CONFIG[subestadoActual]?.color || 'bg-gray-700'}`}>
          {SUBESTADO_CONFIG[subestadoActual]?.label || subestadoActual}
        </span>
      </div>

      {deshacer && (
        <div role="status" className="flex items-center justify-between gap-3 mb-4 rounded-xl border border-green-500/40 bg-green-500/10 px-3 py-2">
          <span className="text-sm text-green-300 font-medium">
            ✅ Marcado Listo{deshacer.areaRol ? ` en ${deshacer.areaRol}` : ''}
          </span>
          <button onClick={() => handleSubestado(deshacer.s, deshacer.areaRol)}
            className="px-4 min-h-[40px] rounded-lg text-sm font-semibold bg-gray-800 text-white border border-gray-600 hover:border-white">
            Deshacer
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="w-full sm:w-40 flex-shrink-0">
          {fotos.length > 0 ? (
            <>
              {/* Un <button> y no un <div> con onClick: con teclado o lector de
                  pantalla el div no existía. */}
              <button type="button"
                onClick={() => setFotoFullscreen({ url: item[fotoActual.key], label: fotoActual.label })}
                aria-label={`Ampliar foto ${fotoActual.label} de ${item.PRODUCTO_NOMBRE || 'la prenda'}`}
                className="block w-full h-56 sm:w-40 sm:h-40 rounded-xl overflow-hidden border border-gray-700 bg-gray-800 mb-2 cursor-pointer hover:border-gray-500 transition-colors">
                <img src={imagenAncho(item[fotoActual.key], 600)} className="w-full h-full object-contain"
                  alt={`Diseño ${fotoActual.label} — ${item.PRODUCTO_NOMBRE || 'prenda'}`} />
              </button>
              {fotos.length > 1 && (
                <div className="flex gap-2 flex-wrap">
                  {fotos.map(f => (
                    <button key={f.key} type="button" onClick={() => setFotoActiva(f.key)}
                      aria-pressed={fotoActual.key === f.key}
                      className={`flex flex-col items-center gap-0.5 p-1 rounded-lg border transition-colors
                        ${fotoActual.key === f.key ? 'border-mandarina-500' : 'border-gray-700'}`}>
                      {/* La miniatura mide 44 px: bajar la foto de 600 px por cada
                          pestaña era gastar datos del celular del taller. */}
                      <img src={imagenAncho(item[f.key], 120)} className="w-11 h-11 sm:w-10 sm:h-10 rounded object-cover" alt="" />
                      <span className="text-[10px] text-gray-400">{f.label}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="text-xs text-gray-400 mt-1 text-center">👆 Toca para ampliar</div>
            </>
          ) : (
            <div className="w-full h-40 sm:w-40 sm:h-40 rounded-xl border border-gray-800 bg-gray-800/50 flex items-center justify-center">
              <span className="text-gray-400 text-xs text-center px-2">Sin fotos de diseño</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <div className="bg-gray-800/50 rounded-xl px-3 py-2 space-y-1.5">
            <div className="text-xs"><span className="text-gray-400">Área:</span>{' '}<span className="text-mandarina-400 font-medium">{item.AREA}</span></div>
            {item.DETALLE_PERSONALIZADO && (
              <div className="text-xs"><span className="text-gray-400">Detalle:</span>{' '}<span className="text-gray-300 whitespace-pre-line"><TextoConEnlaces texto={item.DETALLE_PERSONALIZADO} /></span></div>
            )}
          </div>

          {/* Archivo de diseño de la biblioteca (opcional: no frena ningún estado). */}
          <BloqueDiseno item={item} itemsDelPedido={itemsDelPedido} user={user} />

          {editingNota ? (
            <div>
              <textarea className="input resize-none text-sm mb-2 w-full" rows={2} placeholder="Nota para este producto…"
                aria-label={`Nota para ${item.PRODUCTO_NOMBRE || 'este producto'}`}
                value={notaText} onChange={e => setNotaText(e.target.value)} autoFocus />
              {notaError && <div className="text-xs text-red-400 mb-2">⚠️ {notaError}</div>}
              <div className="flex gap-2">
                <button onClick={handleGuardarNota} disabled={savingNota} className="btn-primary text-xs px-3 py-1.5">
                  {savingNota ? '⏳ Guardando…' : 'Guardar'}
                </button>
                <button onClick={() => {setNotaText(notaGuardada);setEditingNota(false);setNotaError('')}} className="btn-secondary text-xs px-3 py-1.5">Cancelar</button>
              </div>
            </div>
          ) : (
            <div>
              {notaGuardada && <div className="text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-lg px-3 py-2 mb-1">📝 {notaGuardada}</div>}
              <button onClick={() => {setNotaText(notaGuardada);setEditingNota(true)}} className="text-xs text-gray-400 hover:text-white transition-colors">
                {notaGuardada ? '✏️ Editar nota' : '+ Agregar nota'}
              </button>
            </div>
          )}

          {(user?.rol === 'CORTE' || user?.rol === 'ADMIN') ? (
            <div className="rounded-xl border border-gray-700 p-2">
              <div className="text-xs font-bold text-gray-400 mb-1.5">✂️ CORTE DE TELA</div>
              <div className="flex gap-1">
                {CORTE_CONFIG.map(s => (
                  <button key={s.key} onClick={() => handleCorte(s.key)} aria-pressed={subestadoCorte===s.key}
                    className={`flex-1 py-2.5 min-h-[44px] rounded-lg text-xs font-semibold transition-colors
                      ${subestadoCorte===s.key ? `${s.cls} text-white` : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-gray-800 px-3 py-2">
              <span className="text-xs text-gray-400">✂️ Corte:</span>
              <span className={`text-xs font-bold text-white px-2 py-0.5 rounded-full ${
                subestadoCorte==='CORTADO' ? 'bg-green-600' : subestadoCorte==='SOLICITADO' ? 'bg-yellow-600' : 'bg-gray-600'
              }`}>
                {CORTE_CONFIG.find(s=>s.key===subestadoCorte)?.label || subestadoCorte}
              </span>
            </div>
          )}

          {user?.rol !== 'CORTE' && (esMulti ? (
            <div className="space-y-2">
              {parsed.areas.map(area => {
                const estadoArea = estadosLocales[area] || 'SOLICITADO'
                const esMiArea = user?.rol === 'ADMIN' || miArea === area
                return (
                  <div key={area} className={`rounded-xl border p-2 ${esMiArea ? 'border-gray-700' : 'border-gray-800 opacity-50'}`}>
                    <div className={`text-xs font-bold mb-1.5 ${AREA_COLORS[area]||'text-gray-400'}`}>{area}</div>
                    {esMiArea ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        {SUBESTADOS_ORDEN.map(s => (
                          <button key={s} onClick={() => handleSubestado(s, area)} aria-pressed={estadoArea===s}
                            className={`py-2.5 min-h-[44px] rounded-lg text-xs font-semibold transition-colors
                              ${estadoArea===s ? `${SUBESTADO_CONFIG[s]?.color} text-white` : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
                            {SUBESTADO_CONFIG[s]?.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className={`badge text-xs text-white ${SUBESTADO_CONFIG[estadoArea]?.color||'bg-gray-700'}`}>
                        {SUBESTADO_CONFIG[estadoArea]?.label||estadoArea}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 mt-auto">
              {SUBESTADOS_ORDEN.map(s => (
                <button key={s} onClick={() => handleSubestado(s, null)} aria-pressed={subestadoActual===s}
                  className={`py-2.5 min-h-[44px] rounded-xl text-xs font-semibold transition-colors
                    ${subestadoActual===s ? `${SUBESTADO_CONFIG[s]?.color} text-white` : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
                  {SUBESTADO_CONFIG[s]?.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {fotoFullscreen && (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4"
          role="dialog" aria-modal="true"
          aria-label={`Foto ${fotoFullscreen.label} de ${item.PRODUCTO_NOMBRE || 'la prenda'}`}
          onClick={() => setFotoFullscreen(null)}>
          <img src={fotoFullscreen.url} className="max-w-full max-h-full object-contain rounded-xl"
            alt={`Diseño ${fotoFullscreen.label} — ${item.PRODUCTO_NOMBRE || 'prenda'}, ampliado`} />
          {/* El ✕ cerraba solo porque el clic "atravesaba" hasta el fondo. Con
              teclado no hacía nada: ahora tiene su propio onClick. */}
          <button type="button" autoFocus aria-label="Cerrar"
            onClick={(e) => { e.stopPropagation(); setFotoFullscreen(null) }}
            className="absolute top-4 right-4 text-white text-2xl bg-black/50 rounded-full w-11 h-11 flex items-center justify-center hover:bg-black/70 transition-colors">
            <span aria-hidden="true">✕</span>
          </button>
        </div>
      )}
    </div>
  )
}

// Con lo que arranca la bandeja: estado inicial Y referencia para decidir si lo
// restaurado ESCONDE algo (lib/estado-pantalla.js `hayFiltro`). Un filtro nuevo
// agregado aqui entra solo en el aviso, sin tocar nada mas.
const CHIP_P = {
  busqueda:        (v) => `🔍 ${v}`,
  filtroSubestado: (v) => ({ SOLICITADO: '⏳ Solicitado', ESPERANDO_PRENDA: '⏸️ Esperando prenda', EN_PROCESO: '🔧 En proceso',
                             ENVIADO_APROBACION: '📤 Aprobación', LISTO: '✅ Listo' }[v] || v),
  filtroArea:      (v) => `🧩 ${v.charAt(0) + v.slice(1).toLowerCase()}`,
  filtroTienda:    (v) => ({ MANDARINA: '🍊 Mandarina', INDSTORE: '🏬 Indstore' }[v] || v),
  fechaDesde:      (v) => `Desde ${v}`,
  fechaHasta:      (v) => `Hasta ${v}`,
  filtroEntrega:   (v) => ({ ATRASADOS: '🚨 Atrasados', PRONTO: '⏰ Vencen en ≤2 días' }[v] || v),
}

const POR_DEFECTO_P = {
  busqueda: '', filtroSubestado: 'TODOS', filtroArea: 'TODAS', filtroTienda: 'TODAS',
  fechaDesde: '', fechaHasta: '',
  // 'TODOS' | 'ATRASADOS' | 'PRONTO'. Lo ponen los botones del aviso de entregas;
  // como cualquier otro filtro, se restaura, enciende AvisoFiltros y sale de chip.
  filtroEntrega: 'TODOS',
  // No esconde nada, así que no es filtro: ni chip, ni aviso, ni lo borra «Limpiar».
  orden: 'URGENCIA',
  visibles: PAGE_SIZE_P, scroll: 0, expandidos: [],
}

const ORDEN_BOTON = {
  URGENCIA: { icono: '↕', corto: 'Urgencia', largo: 'por urgencia de entrega' },
  ANTIGUOS: { icono: '↑', corto: 'Antiguos', largo: 'del más antiguo al más nuevo' },
  NUEVOS:   { icono: '↓', corto: 'Nuevos',   largo: 'del más nuevo al más antiguo' },
}

// Un filtro como pastilla bajita, siempre a la vista (7-dic-2026). El control de
// verdad va encima, transparente: así la pastilla dice «Estado» o el valor puesto
// en 80px, y al tocarla se abre el selector nativo con los nombres completos.
const CONTROL_PASTILLA = 'absolute inset-0 w-full h-full opacity-0 cursor-pointer bg-gray-800 text-gray-200 text-base'
function PastillaFiltro({ nombre, valor, children }) {
  return (
    <div className={`relative flex-1 min-w-0 h-10 flex items-center justify-center gap-1 px-1.5 rounded-lg border transition-colors focus-within:ring-2 focus-within:ring-mandarina-500
      ${valor ? 'border-mandarina-500 text-mandarina-400 bg-mandarina-500/10 font-semibold text-[11px] sm:text-xs' : 'border-gray-700 text-gray-300 bg-gray-800 text-xs'}`}>
      <span aria-hidden="true" className="truncate">{valor || nombre}</span>
      {/* Con un valor puesto, la flecha cede su sitio: lo que importa es leerlo entero. */}
      <span aria-hidden="true" className={`opacity-60 flex-shrink-0 ${valor ? 'hidden sm:inline' : ''}`}>▾</span>
      {children}
    </div>
  )
}

export default function ProduccionPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [generandoPdf, setGenerandoPdf] = useState(null)
  const [avancePdf, setAvancePdf] = useState(null)   // null = quieto · 0..100 = armando el PDF de la lista
  const [pdfPreviewPedido, setPdfPreviewPedido] = useState(null)
  useCerrarConEscape(!!pdfPreviewPedido, () => setPdfPreviewPedido(null))

  // Filtros, paginacion, tarjetas abiertas y scroll sobreviven a que la pantalla
  // se remonte (salir y volver, descarte de pestana, arranque en frio de la PWA).
  const { valores, set, setFiltro, restaurado, avisoFiltro, ocultarAviso, limpiarFiltros: limpiarTodo,
          quitarFiltro, chipsDe } =
    useEstadoPantalla('produccion', POR_DEFECTO_P,
      { alFiltrar: { visibles: PAGE_SIZE_P, scroll: 0 }, noSonFiltro: ['visibles', 'scroll', 'expandidos', 'orden'] })
  const { busqueda, filtroSubestado, filtroArea, filtroTienda, fechaDesde, fechaHasta, visibles } = valores
  // Un estado guardado antes de que existiera este filtro no lo trae: vale 'TODOS'.
  const filtroEntrega = valores.filtroEntrega || 'TODOS'
  const orden = ORDEN_BOTON[valores.orden] ? valores.orden : 'URGENCIA'
  // Quitar los filtros no cambia el orden elegido: son cosas distintas.
  const limpiarFiltros = () => { limpiarTodo(); set('orden', orden) }
  const setFiltroEntrega  = (v) => setFiltro('filtroEntrega', v)
  const setBusqueda       = (v) => setFiltro('busqueda', v)
  const setFiltroSubestado = (v) => setFiltro('filtroSubestado', v)
  const setFiltroArea     = (v) => setFiltro('filtroArea', v)
  const setFiltroTienda   = (v) => setFiltro('filtroTienda', v)
  const setFechaDesde     = (v) => setFiltro('fechaDesde', v)
  const setFechaHasta     = (v) => setFiltro('fechaHasta', v)
  const setVisibles       = (v) => set('visibles', v)
  // Set adentro, lista afuera: un Set no sobrevive a JSON.stringify.
  const expandedPedidos = useMemo(() => new Set(valores.expandidos), [valores.expandidos])
  const setExpandedPedidos = (x) =>
    set('expandidos', (prev) => [...(typeof x === 'function' ? x(new Set(prev)) : x)])
  // CARGANDO | ERROR | INCOMPLETO | VACIO | LISTA. Antes solo había `loading` y
  // "vacío", y "vacío" significaba cinco cosas distintas.
  const [estado, setEstado] = useState('CARGANDO')
  const [errorTexto, setErrorTexto] = useState('')
  // Para no apilar cargas: el refresco periódico se salta si ya hay una en vuelo.
  const cargaEnCurso = useRef(false)
  // Cuándo llegó la última lista BUENA. Un error no cuenta como "actualizado".
  const [ultimaCarga, setUltimaCarga] = useState(null)
  // Un refresco AUTOMÁTICO que falla (wifi del taller que parpadea) no borra la
  // lista buena: la deja y avisa en rojo que lo que se ve es de antes. La carga
  // normal (abrir la pantalla, Reintentar) sigue mostrando la tarjeta de ERROR.
  const [fallaRefresco, setFallaRefresco] = useState(false)
  // ¿Hay una lista buena en pantalla? (no CARGANDO ni ERROR). Ref para que
  // loadItems, que es useCallback sin dependencias, la lea al día.
  const hayListaRef = useRef(false)
  useEffect(() => { hayListaRef.current = estado !== 'CARGANDO' && estado !== 'ERROR' }, [estado])
  const [ahora, setAhora] = useState(() => Date.now())

  const contenedorRef = useRef(null)
  useScrollGuardado(contenedorRef, valores.scroll, (y) => set('scroll', y),
    restaurado && !loading)

  useEffect(() => {
    const stored = localStorage.getItem('mp_user')
    if (!stored) { router.push('/'); return }
    setUser(JSON.parse(stored))
    loadItems()
  }, [])

  // `silencioso`: refrescar SIN desmontar la lista.
  //
  // ☠️ El refresco al volver a la pestana (19-ago-2026) llamaba a esto tal cual,
  // y `setLoading(true)` cambia el render a `loading ? <spinner> : <lista>`. La
  // lista desaparecia, el contenedor con scroll se colapsaba y la posicion se
  // perdia cada vez que alguien miraba otra pestana. Con `silencioso` los datos
  // se cambian por debajo y nadie pierde donde estaba.
  const loadItems = useCallback(async (silencioso = false) => {
    if (!silencioso) { setLoading(true); setEstado('CARGANDO') }
    setErrorTexto('')
    cargaEnCurso.current = true
    try {
      // El servidor ya filtra por estado y por las áreas de quien pregunta (contra
      // la cookie firmada), así que acá NO se vuelve a filtrar por EN_FABRICA, ni
      // por área, ni por prendas. Y NO se manda `?rol=`: eso lo decidía el
      // navegador.
      const res = await fetch('/api/produccion', { cache: 'no-store' })
      if (!res.ok) {
        const detalle = await res.json().catch(() => ({}))
        if (silencioso && hayListaRef.current) { setFallaRefresco(true); return }
        setErrorTexto(detalle.error || `HTTP ${res.status}`)
        setPedidos([]); setEstado('ERROR')
        return
      }
      const data = await res.json()
      // El orden se aplica al pintar (pedidosOrdenados), no aquí.
      const lista = (data.pedidos || [])
        .map(p => ({ ...p, itemsFiltrados: p.items || [] }))
      setPedidos(lista)
      setEstado(estadoBandeja({ ok: true, completo: data.meta?.completo, pedidos: lista }))
      setUltimaCarga(Date.now())
      setFallaRefresco(false)
    } catch (e) {
      if (silencioso && hayListaRef.current) { setFallaRefresco(true); return }
      // Una respuesta que no es JSON también es un fallo, no una lista vacía.
      setErrorTexto(e?.message || 'Error de conexión')
      setPedidos([]); setEstado('ERROR')
    } finally { setLoading(false); cargaEnCurso.current = false }
  }, [])

  // Refresco al volver a la pestaña (decisión de Rodrigo, 19-ago-2026).
  //
  // La bandeja cargaba UNA sola vez al abrirse: quien la dejaba abierta toda la
  // mañana no veía nada de lo que iba entrando. El taller mira el móvil a ratos,
  // así que el momento en que importa refrescar es justo cuando vuelve.
  useEffect(() => {
    function alVolver() {
      if (document.visibilityState === 'visible' && !cargaEnCurso.current) loadItems(true)   // sin spinner
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [loadItems])

  // Refresco periódico mientras la pantalla está A LA VISTA (decisión 21-nov-2026).
  //
  // El taller deja la bandeja abierta en un celular o una tablet toda la mañana:
  // volver a la pestaña no ocurre nunca, así que lo que entraba no aparecía.
  // Con la pestaña oculta no se pide nada (ahorra datos y base); al volver ya
  // refresca el efecto de arriba. Silencioso: no desmonta la lista ni el scroll.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      if (cargaEnCurso.current) return
      loadItems(true)
    }, MS_REFRESCO)
    return () => clearInterval(id)
  }, [loadItems])

  // Solo repinta el "hace X min"; no pide nada.
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), MS_RELOJ)
    return () => clearInterval(id)
  }, [])

  // Prendas recién marcadas ✅ Listo: siguen a la vista unos segundos (con su
  // «Deshacer» en la tarjeta) aunque el filtro «Todos» esconda lo LISTO.
  const [recienListos, setRecienListos] = useState(() => new Set())
  function handleSubestadoChange(itemId, nuevoSubestado) {
    setRecienListos(prev => {
      const n = new Set(prev)
      if (nuevoSubestado === 'LISTO') n.add(itemId); else n.delete(itemId)
      return n
    })
    if (nuevoSubestado === 'LISTO') {
      setTimeout(() => setRecienListos(prev => {
        if (!prev.has(itemId)) return prev
        const n = new Set(prev); n.delete(itemId); return n
      }), MS_DESHACER_LISTO)
    }
    setPedidos(prev => prev.map(p => ({
      ...p,
      itemsFiltrados: p.itemsFiltrados.map(item =>
        item.ITEM_ID === itemId ? { ...item, SUBESTADO: nuevoSubestado } : item
      )
    })))
  }

  // Biblioteca de diseños: UN solo oyente para toda la bandeja. Cuando un bloque
  // sube un archivo o marca «lleva cambios» avisa con `disenos:actualizado` y acá
  // se mezclan los vínculos en `items` e `itemsFiltrados` (la misma fuente de todo),
  // así el resultado sobrevive a plegar el pedido o a que un filtro remonte las tarjetas.
  useEffect(() => {
    const mezclar = (items, vinculos) => (items || []).map(it => {
      const nuevos = vinculos.filter(v => v.item_id === it.ITEM_ID)
      if (nuevos.length === 0) return it
      const area = (v) => String(v.area).toUpperCase()
      const resto = (it.DISENOS || []).filter(d => !nuevos.some(n => area(n) === area(d)))
      return { ...it, DISENOS: [...resto, ...nuevos] }
    })
    const alAvisar = (e) => {
      const vinculos = e.detail?.vinculos || []
      if (vinculos.length === 0) return
      setPedidos(prev => prev.map(p => ({
        ...p,
        items: mezclar(p.items, vinculos),
        itemsFiltrados: mezclar(p.itemsFiltrados, vinculos),
      })))
    }
    window.addEventListener('disenos:actualizado', alAvisar)
    return () => window.removeEventListener('disenos:actualizado', alAvisar)
  }, [])

  const hayFecha = fechaDesde || fechaHasta

  // Qué áreas puede filtrar este usuario. ADMIN y CORTE ven todo; el resto, solo
  // las áreas que tiene en usuarios.areas (David: SUBLIMACION + ESTAMPADO).
  const opcionesArea = (() => {
    const areasU = (user?.areas || []).map(a => String(a).toUpperCase())
    if (user?.rol === 'ADMIN' || user?.rol === 'CORTE' || areasU.includes('TODAS')) return AREAS_BASE_P
    return AREAS_BASE_P.filter(a => areasU.includes(a))
  })()

  // Arranca por URGENCIA (lo atrasado arriba); el botón lo cambia a más antiguo o
  // más nuevo. Los comparadores viven en lib/orden-produccion.js, probados aparte.
  const pedidosOrdenados = useMemo(() => [...pedidos].sort(comparadorOrden(orden)), [pedidos, orden])

  const filtradoBase = pedidosOrdenados
    .map(p => ({
      ...p,
      itemsFiltrados: p.itemsFiltrados.filter(item => {
        // Filtro por área (solo visible para ADMIN)
        if (filtroArea !== 'TODAS') {
          const area = (item.AREA || '').toUpperCase()
          if (!area.includes(filtroArea)) return false
        }
        const estadoGlobal = (() => {
          if (!item.SUBESTADO) return 'SOLICITADO'
          if (item.SUBESTADO.includes(':')) {
            const estados = {}
            item.SUBESTADO.split('|').forEach(part => {
              const [a,e] = part.split(':'); if(a&&e) estados[a.trim()]=e.trim()
            })
            const vals = Object.values(estados)
            const idx = Math.min(...vals.map(v => ORDEN_P.indexOf(v)).filter(i => i>=0))
            return ORDEN_P[idx] || 'SOLICITADO'
          }
          return item.SUBESTADO
        })()
        if (filtroSubestado === 'TODOS') return visibleEnTodos(estadoGlobal, { busqueda, recienListo: recienListos.has(item.ITEM_ID) })
        return estadoGlobal === filtroSubestado
      })
    }))
    .filter(p => {
      if (p.itemsFiltrados.length === 0) return false
      if (filtroTienda !== 'TODAS' && p.TIENDA_ID !== filtroTienda) return false
      if (busqueda) {
        const q = busqueda.toLowerCase()
        const matchPedidoOCliente = coincideBusqueda(p, busqueda)
        const matchProducto = p.itemsFiltrados.some(i => i.PRODUCTO_NOMBRE?.toLowerCase().includes(q))
        if (!matchPedidoOCliente && !matchProducto) return false
      }
      if (fechaDesde) {
        const f = parseFecha(p.FECHA_PEDIDO)
        const d = inicioDiaEcuador(fechaDesde)
        if (!f || (d && f < d)) return false
      }
      if (fechaHasta) {
        const f = parseFecha(p.FECHA_PEDIDO)
        const h = finDiaEcuador(fechaHasta)
        if (!f || (h && f > h)) return false
      }
      return true
    })

  // Los contadores del aviso salen de la lista ANTES del filtro de entrega: si
  // no, al pulsar «Atrasados» el otro botón se quedaba en 0 y desaparecía, y no
  // había forma de pasar de uno a otro sin quitar el chip primero.
  const conteoEntrega = contarEntregas(filtradoBase)
  const filtered = filtroEntrega === 'TODOS'
    ? filtradoBase
    : filtradoBase.filter(p => pasaFiltroEntrega(p, filtroEntrega))

  const totalPendientes = filtered.reduce((s, p) => s + p.itemsFiltrados.length, 0)
  const textoTotal = textoConteo(totalPendientes, filtroSubestado, { busqueda })
  // Un botón con 0 no se pinta… salvo que sea el filtro puesto: ahí tiene que
  // seguir a la vista (pulsado) para poder quitarlo desde el mismo sitio.
  const verAtrasados = conteoEntrega.atrasados > 0 || filtroEntrega === 'ATRASADOS'
  const verPronto = conteoEntrega.pronto > 0 || filtroEntrega === 'PRONTO'
  const chipsActivos = chipsDe(CHIP_P)
  // Los filtros están siempre a la vista con su valor, así que no repiten chip.
  // ☠️ Pero el que NO tenga control en pantalla sí lo conserva (uno nuevo, o el de
  // área guardado para quien no puede cambiarla): si no, filtraría a escondidas.
  const conControl = ['busqueda', 'filtroSubestado', 'filtroTienda', 'fechaDesde', 'filtroEntrega',
    ...(opcionesArea.length > 1 ? ['filtroArea'] : [])]
  const chips = chipsActivos.filter(c => !conControl.includes(c.clave))
  // Sin el emoji y sin «prenda»: en el celular cada pastilla mide ~77px.
  const valorDe = (clave) => chipsActivos.find(c => c.clave === clave)?.etiqueta
    .replace(/^[^\p{L}]+/u, '').replace('Esperando prenda', 'Esperando')

  const areaLabel = user?.rol === 'ADMIN' ? '' :
    (user?.areas?.length > 0 && user.areas[0] !== 'TODAS') ? ` · ${user.areas.join(', ')}` : ` · ${user?.rol}`

  const paginados = filtered.slice(0, visibles)
  const hayMas = filtered.length > visibles

  function expandirTodos() { setExpandedPedidos(new Set(paginados.map(p => p.PEDIDO_ID))) }
  function contraerTodos()  { setExpandedPedidos(new Set()) }

  function handleVerPdf(e, pedido) {
    e.stopPropagation()
    setPdfPreviewPedido(pedido)
  }

  // PDF de TODO lo que pasa los filtros, no solo los 20 que están pintados.
  async function handlePdfPendientes() {
    if (avancePdf !== null) return
    if (estado === 'INCOMPLETO') {
      showToast('⚠️ La lista está incompleta. Recárgala antes de bajar el PDF.', 'error')
      return
    }
    // Lo recién marcado ✅ Listo sigue unos segundos en pantalla para deshacer,
    // pero ya no está pendiente.
    const soloPendientes = filtroSubestado === 'TODOS' && !busqueda
    const lista = filtered
      .map(p => soloPendientes ? { ...p, itemsFiltrados: p.itemsFiltrados.filter(i => !recienListos.has(i.ITEM_ID)) } : p)
      .filter(p => p.itemsFiltrados.length !== 0)
    if (lista.length === 0) { showToast('No hay pedidos con estos filtros.'); return }
    setAvancePdf(0)
    try {
      const { fotosFallidas } = await descargarPdfPendientes({
        pedidos: lista,
        titulo: soloPendientes ? 'Producción · Pendientes' : 'Producción',
        filtros: [areaLabel.replace(' · ', ''), ...chipsActivos.map(c => c.etiqueta)].filter(Boolean),
        orden: ORDEN_BOTON[orden].largo,
        fechaDatos: formatFechaCorta(new Date(ultimaCarga)),
        archivo: `produccion-${hoyEcuador()}.pdf`,
        onAvance: setAvancePdf,
      })
      showToast(fotosFallidas > 0
        ? `PDF listo, pero ${plural(fotosFallidas, 'foto')} no ${fotosFallidas === 1 ? 'cargó' : 'cargaron'}.`
        : `✅ PDF listo: ${plural(lista.length, 'pedido')}.`, fotosFallidas > 0 ? 'error' : 'success')
    } catch (err) {
      showToast('⚠️ No se pudo crear el PDF: ' + (err?.message || err), 'error')
    } finally { setAvancePdf(null) }
  }

  async function handleDescargarPdf(pedido) {
    setGenerandoPdf(pedido.PEDIDO_ID)
    try {
      const { jsPDF } = await import('jspdf')
      const html2canvas = (await import('html2canvas')).default
      // Una hoja por página, con addPage entre ellas. Antes se capturaba el
      // contenedor ENTERO (N hojas de 1123px apiladas) y se metía en UNA sola A4
      // con addImage(...,210,297): un pedido de 4 prendas salía aplastado al 50%
      // e ilegible. Solo se veía bien con 1 sola hoja, por eso pasó desapercibido.
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
      const paginas = paginarItems(pedido.items || [], pedido.INSTRUCCIONES)
      let capturadas = 0

      for (let i = 0; i < paginas.length; i++) {
        const el = document.getElementById(`pdf-prod-${pedido.PEDIDO_ID}-${i}`)
        if (!el) continue
        const canvas = await html2canvas(el, {
          scale: 2, useCORS: true, allowTaint: true, backgroundColor: '#ffffff',
          width: 794, windowWidth: 794, scrollX: 0, scrollY: 0, logging: false,
        })
        if (capturadas > 0) pdf.addPage()
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297)
        canvas.width = 1; canvas.height = 1
        capturadas++
      }

      if (capturadas === 0) { alert('Error: no se pudo renderizar la orden de confección'); return }
      if (capturadas < paginas.length) {
        alert(`Atención: solo se generaron ${capturadas} de ${paginas.length} hojas.`)
      }
      pdf.save(`${pedido.PEDIDO_ID}-confeccion.pdf`)
    } catch(err) {
      alert('Error generando PDF: ' + err.message)
    } finally {
      setGenerandoPdf(null)
    }
  }

  return (
    <div className="flex flex-col h-screen md:h-auto">
      <BarraFiltros
        titulo="Producción"
        insignia={(
          <>
            <span className="text-xs text-gray-400 truncate">{textoTotal}{areaLabel}</span>
            {/* En una pantalla que pasa el día abierta, saber de cuándo es lo que
                se ve importa tanto como lo que se ve. ⟳ recarga sin spinner. */}
            {ultimaCarga && (
              <button type="button" onClick={() => { if (!cargaEnCurso.current) loadItems(true) }}
                title="Recargar ahora"
                aria-label={fallaRefresco
                  ? `No se pudo actualizar. Lo que ves es de ${haceCuanto(ultimaCarga, ahora)}. Reintentar`
                  : `Actualizado ${haceCuanto(ultimaCarga, ahora)}. Recargar ahora`}
                className={`text-xs whitespace-nowrap flex-shrink-0 min-h-[32px] px-1 transition-colors ${fallaRefresco ? 'text-red-400 hover:text-red-300 font-semibold' : 'text-gray-400 hover:text-white'}`}>
                {fallaRefresco
                  ? <>⚠️ <span className="hidden sm:inline">Sin actualizar · </span>{haceCuanto(ultimaCarga, ahora)} · <span aria-hidden="true">⟳</span></>
                  : <><span className="hidden sm:inline">Actualizado {haceCuanto(ultimaCarga, ahora)} · </span><span className="sm:hidden">{haceCuanto(ultimaCarga, ahora).replace('hace un momento', '').replace('hace ', '')} </span><span aria-hidden="true">⟳</span></>}
              </button>
            )}
          </>
        )}
        accion={(
          <Link href="/dashboard/impresion" aria-label="Imprimir" title="Imprimir"
            className="btn-secondary text-xs px-3 py-2 flex-shrink-0">🖨️<span className="hidden sm:inline"> Imprimir</span></Link>
        )}
        busqueda={busqueda}
        onBusqueda={setBusqueda}
        placeholder="Buscar por pedido, producto, nombre, cédula o celular…"
        chips={chips}
        onQuitarChip={quitarFiltro}
        onLimpiar={limpiarFiltros}
        onExpandir={expandirTodos}
        onContraer={contraerTodos}
        debajo={(
          <div className="space-y-1.5">
            <div className="flex gap-1.5" role="group" aria-label="Filtros">
              <PastillaFiltro nombre="Estado" valor={valorDe('filtroSubestado')}>
                <select aria-label="Estado" value={filtroSubestado} onChange={e => setFiltroSubestado(e.target.value)} className={CONTROL_PASTILLA}>
                  <option value="TODOS">Todos los pendientes</option>
                  <option value="SOLICITADO">⏳ Solicitado</option>
                  <option value="ESPERANDO_PRENDA">⏸️ Esperando prenda</option>
                  <option value="EN_PROCESO">🔧 En proceso</option>
                  <option value="ENVIADO_APROBACION">📤 Aprobación</option>
                  <option value="LISTO">✅ Listo</option>
                </select>
              </PastillaFiltro>
              {/* Área: para quien ve más de una (ADMIN, CORTE, o DISEÑO con varias, como David) */}
              {opcionesArea.length > 1 && (
                <PastillaFiltro nombre="Área" valor={valorDe('filtroArea')}>
                  <select aria-label="Área" value={filtroArea} onChange={e => setFiltroArea(e.target.value)} className={CONTROL_PASTILLA}>
                    <option value="TODAS">Todas las áreas</option>
                    {opcionesArea.includes('ESTAMPADO') && <option value="ESTAMPADO">🎨 Estampado</option>}
                    {opcionesArea.includes('BORDADO') && <option value="BORDADO">🧵 Bordado</option>}
                    {opcionesArea.includes('SUBLIMACION') && <option value="SUBLIMACION">💙 Sublimación</option>}
                  </select>
                </PastillaFiltro>
              )}
              <PastillaFiltro nombre="Tienda" valor={valorDe('filtroTienda')}>
                <select aria-label="Tienda" value={filtroTienda} onChange={e => setFiltroTienda(e.target.value)} className={CONTROL_PASTILLA}>
                  <option value="TODAS">Todas las tiendas</option>
                  <option value="MANDARINA">🍊 Mandarina</option>
                  <option value="INDSTORE">🏪 Indstore</option>
                  <option value="YAW">🟣 YAW</option>
                </select>
              </PastillaFiltro>
              <PastillaFiltro nombre="Desde" valor={fechaDesde && `${fechaDesde.slice(8)}/${fechaDesde.slice(5, 7)}`}>
                {/* showPicker: en la computadora un date solo se abre desde su icono, que aquí no se ve. */}
                <input type="date" aria-label="Pedidos desde la fecha" value={fechaDesde}
                  onChange={e => setFechaDesde(e.target.value)}
                  onClick={e => { try { e.currentTarget.showPicker?.() } catch {} }}
                  className={CONTROL_PASTILLA} />
              </PastillaFiltro>
            </div>
            <div className="flex items-center gap-1.5">
              {/* Lo que YA se pasó y lo que vence pronto son trabajos distintos:
                  cada cuenta es un botón que filtra. */}
              {verAtrasados && (
                <button type="button" aria-pressed={filtroEntrega === 'ATRASADOS'} title="Atrasados"
                  aria-label={plural(conteoEntrega.atrasados, 'pedido atrasado', 'pedidos atrasados')}
                  onClick={() => setFiltroEntrega(filtroEntrega === 'ATRASADOS' ? 'TODOS' : 'ATRASADOS')}
                  className={`h-10 px-2 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors
                    ${filtroEntrega === 'ATRASADOS' ? 'bg-red-600 border-red-500 text-white' : 'border-red-500/40 text-red-400 hover:bg-red-500/10'}`}>
                  🚨 {conteoEntrega.atrasados}<span className="hidden sm:inline"> {conteoEntrega.atrasados === 1 ? 'atrasado' : 'atrasados'}</span>
                </button>
              )}
              {verPronto && (
                <button type="button" aria-pressed={filtroEntrega === 'PRONTO'} title="Vencen en ≤2 días"
                  aria-label={`${plural(conteoEntrega.pronto, 'pedido')} por vencer en 2 días o menos`}
                  onClick={() => setFiltroEntrega(filtroEntrega === 'PRONTO' ? 'TODOS' : 'PRONTO')}
                  className={`h-10 px-2 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors
                    ${filtroEntrega === 'PRONTO' ? 'bg-amber-500 border-amber-400 text-gray-950' : 'border-amber-500/40 text-amber-300 hover:bg-amber-500/10'}`}>
                  ⏰ {conteoEntrega.pronto}<span className="hidden sm:inline"> en ≤2 días</span>
                </button>
              )}
              {chipsActivos.length > 0 && (
                <button type="button" onClick={limpiarFiltros} title="Limpiar filtros" aria-label="Limpiar filtros"
                  className="h-10 min-w-[36px] px-2 rounded-lg text-xs text-gray-400 hover:text-white transition-colors">
                  <span aria-hidden="true">✕</span><span className="hidden sm:inline"> Limpiar</span>
                </button>
              )}
              <button type="button" onClick={() => setFiltro('orden', siguienteOrden(orden))}
                title={`Ordenado ${ORDEN_BOTON[orden].largo}. Toca para cambiar.`}
                aria-label={`Ordenado ${ORDEN_BOTON[orden].largo}. Cambiar orden`}
                className="ml-auto h-10 px-2.5 rounded-lg text-xs border border-gray-700 bg-gray-800 text-gray-300 hover:text-white whitespace-nowrap transition-colors">
                <span aria-hidden="true">{ORDEN_BOTON[orden].icono}</span> {ORDEN_BOTON[orden].corto}
              </button>
              <button type="button" onClick={handlePdfPendientes}
                disabled={avancePdf !== null || loading || estado === 'ERROR' || !ultimaCarga}
                title="Descargar en PDF todo lo que muestran los filtros"
                aria-label="Descargar PDF con todo lo que muestran los filtros"
                className="h-10 min-w-[62px] px-2.5 rounded-lg text-xs font-semibold border border-gray-700 bg-gray-800 text-gray-200 hover:text-white whitespace-nowrap transition-colors disabled:opacity-60">
                {avancePdf === null ? '📄 PDF' : `⏳ ${avancePdf}%`}
              </button>
            </div>
          </div>
        )}
      />

      <div ref={contenedorRef} className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <AvisoFiltros visible={avisoFiltro} onLimpiar={limpiarFiltros} onOcultar={ocultarAviso} />
          {loading ? (
            <div role="status" className="flex flex-col items-center gap-3 py-12">
              <div aria-hidden="true" className="w-8 h-8 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-gray-400">Cargando…</span>
            </div>
          ) : estado === 'ERROR' ? (
            /* Un fallo NO es "no hay trabajo". Antes los dos se veían igual y por
               eso 21 pedidos invisibles pasaron 14 días sin que nadie avisara. */
            <div className="card p-8 text-center border-red-500/40">
              <div className="text-4xl mb-3">⚠️</div>
              <div className="font-medium text-white">No se pudo cargar la bandeja</div>
              <div className="text-sm text-gray-400 mt-1">{errorTexto}</div>
              <div className="text-xs text-gray-400 mt-2 max-w-sm mx-auto">
                No es que no haya trabajo: es que no pudimos leerlo. Si sigue pasando, avisa.
              </div>
              <button onClick={() => loadItems()} className="btn-primary text-sm px-4 py-2 mt-4">
                Reintentar
              </button>
            </div>
          ) : filtered.length === 0 && estado === 'VACIO' ? (
            <div className="card p-8 text-center">
              <div className="text-4xl mb-3">✅</div>
              <div className="font-medium text-white">¡Todo al día!</div>
              <div className="text-sm text-gray-400 mt-1">No hay ítems pendientes en tu área</div>
            </div>
          ) : (
            <>
            {estado === 'INCOMPLETO' && (
              <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-3 mb-4 flex items-center gap-3">
                <span className="text-xl">🚨</span>
                <div className="flex-1">
                  <div className="text-red-400 font-semibold text-sm">Esta lista está incompleta</div>
                  <div className="text-xs text-gray-400">Faltan pedidos por cargar. No te fíes de lo que ves.</div>
                </div>
                <button onClick={() => loadItems()} className="btn-secondary text-xs px-3 py-2 flex-shrink-0">
                  ⟳ Recargar
                </button>
              </div>
            )}
            {/* Expandir/Contraer se subieron a la cabecera fija, junto a los
                filtros: acá abajo se iban con el scroll. */}
            <div className="text-xs text-gray-400 mb-3">
              {hayMas ? `Mostrando ${paginados.length} de ${plural(filtered.length, 'pedido')}` : plural(filtered.length, 'pedido')}
            </div>
            {/* La carga salió bien pero los filtros no dejan nada: decirlo, con la
                salida al lado. Sin esto la pantalla quedaba en blanco, que se lee
                igual que "no hay trabajo". */}
            {filtered.length === 0 && (
              <div className="card p-6 text-center text-sm text-gray-400">
                {chipsActivos.length > 0 ? (
                  <>
                    Ningún pedido con estos filtros ·{' '}
                    <button type="button" onClick={limpiarFiltros}
                      className="text-mandarina-400 font-semibold hover:underline min-h-[32px]">
                      Limpiar filtros
                    </button>
                  </>
                ) : 'Ningún pedido pendiente en esta vista'}
              </div>
            )}
            <div className="space-y-3">
              {paginados.map(pedido => {
                const diasR = diasHastaEntrega(pedido.FECHA_ENTREGA_PROMETIDA)
                const urgente = diasR !== null && diasR <= 2
                const entrega = textoEntrega(diasR)
                const isExpanded = expandedPedidos.has(pedido.PEDIDO_ID)
                const generando = generandoPdf === pedido.PEDIDO_ID
                const tiendaColor = TIENDA_COLORS[pedido.TIENDA_ID] || '#FF6B00'
                const alternar = () => setExpandedPedidos(prev => { const n = new Set(prev); n.has(pedido.PEDIDO_ID) ? n.delete(pedido.PEDIDO_ID) : n.add(pedido.PEDIDO_ID); return n })
                const nItems = pedido.itemsFiltrados.length
                const faltan = Math.max(0, (pedido.PRENDAS_TOTAL ?? 0) - (pedido.PRENDAS_LLEGARON ?? 0))
                const idPrendas = `prendas-${pedido.PEDIDO_ID}`

                return (
                  <div key={pedido.PEDIDO_ID} className={`card overflow-hidden ${urgente ? 'border-red-500/40' : ''}`}>
                    {/* La fila era un div role="button" con un Link, un select y
                        botones DENTRO: controles anidados que el lector de
                        pantalla no sabe anunciar y que el teclado activaba dos
                        veces. Ahora el ▼ es el botón de verdad (aria-expanded) y
                        el resto son hermanos. El clic en cualquier zona libre
                        de la fila sigue abriendo, por comodidad con el dedo. */}
                    <div onClick={alternar}
                      className="w-full flex items-center gap-3 p-4 hover:bg-gray-800/30 transition-colors text-left cursor-pointer">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <Link href={`/dashboard/pedido/${pedido.PEDIDO_ID}`}
                            onClick={e => e.stopPropagation()}
                            className="font-mono text-sm font-medium text-mandarina-400 hover:underline">
                            {pedido.PEDIDO_ID}
                          </Link>
                          {urgente && <span className="badge bg-red-500/20 text-red-400 text-xs">🚨 Urgente</span>}
                          {/* A este pedido le faltan prendas. Antes se escondía el
                              pedido entero con `.filter(items.length > 0)`; ahora se
                              enseña con la salida al lado.
                              ⚠️ La condición es COMPLETO === false, NUNCA
                              itemsFiltrados.length === 0: de los 63 pedidos en
                              fábrica, 22 no tienen ninguna prenda de David y están
                              perfectamente completos. */}
                          {pedido.COMPLETO === false && (
                            <button
                              onClick={async (e) => {
                                e.stopPropagation()
                                // /api/pedidos/{id} trae UN pedido: sus prendas no
                                // pueden truncarse.
                                const r = await fetch(`/api/pedidos/${pedido.PEDIDO_ID}`).catch(() => null)
                                if (!r?.ok) { showToast(`⚠️ No se pudieron cargar las prendas de ${pedido.PEDIDO_ID}. Intenta otra vez.`, 'error'); return }
                                const d = await r.json()
                                const todas = d.pedido?.items || []
                                setPedidos(prev => prev.map(x => x.PEDIDO_ID === pedido.PEDIDO_ID
                                  ? { ...x, itemsFiltrados: todas, PRENDAS_LLEGARON: todas.length, COMPLETO: true }
                                  : x))
                              }}
                              className="badge bg-red-500/20 text-red-400 text-xs hover:bg-red-500/30">
                              ⟳ {faltan === 1 ? 'Cargar la prenda que falta' : `Cargar las ${faltan} prendas que faltan`}
                            </button>
                          )}
                          <span className="text-xs" role="img" aria-label={pedido.TIENDA_ID === 'MANDARINA' ? 'Mandarina' : 'Indstore'}>
                            {pedido.TIENDA_ID === 'MANDARINA' ? '🍊' : '🏪'}
                          </span>
                        </div>
                        {/* Con la fila plegada todas se veían iguales ("2 ítems ·
                            5d restantes"): el nombre de la primera prenda dice de
                            qué pedido se trata sin abrirlo. */}
                        {nItems > 0 && (
                          <div className="text-sm text-gray-300 truncate">
                            {pedido.itemsFiltrados[0]?.PRODUCTO_NOMBRE || 'Prenda'}
                            {nItems > 1 && <span className="text-gray-400"> y {nItems - 1} más</span>}
                          </div>
                        )}
                        <div className="text-xs text-gray-400">
                          {plural(nItems, 'ítem')}
                          {entrega && (
                            <>
                              {' · '}
                              <span className={
                                entrega.tono === 'atrasado' ? 'text-red-400 font-semibold'
                                : entrega.tono === 'hoy' ? 'text-amber-300 font-semibold'
                                : ''}>
                                {entrega.txt}
                              </span>
                            </>
                          )}
                          {' · '}{formatFechaDia(pedido.FECHA_PEDIDO)}
                        </div>
                      </div>

                      {/* Combo de estado DEL PEDIDO (solo ADMIN). Si se cierra, sale de la lista. */}
                      <ComboEstadoPedido pedido={pedido} user={user}
                        onCambio={nuevo => setPedidos(prev => ['COMPLETADO', 'ENTREGADO', 'CANCELADO'].includes(nuevo)
                          ? prev.filter(x => x.PEDIDO_ID !== pedido.PEDIDO_ID)
                          : prev.map(x => x.PEDIDO_ID === pedido.PEDIDO_ID ? { ...x, ESTADO_PEDIDO: nuevo } : x))} />

                      {/* Botón PDF — no propaga el clic al expand */}
                      <button
                        onClick={e => handleVerPdf(e, pedido)}
                        disabled={generando}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors flex-shrink-0
                          ${generando
                            ? 'border-gray-700 text-gray-600 cursor-not-allowed'
                            : 'border-gray-600 text-gray-300 hover:border-white hover:text-white hover:bg-gray-800'}`}
                        title="Ver hoja de confección PDF" aria-label={`Ver hoja de confección PDF de ${pedido.PEDIDO_ID}`}>
                        {generando
                          ? <span aria-hidden="true" className="w-3 h-3 border border-gray-500 border-t-transparent rounded-full animate-spin" />
                          : <span aria-hidden="true">👁️</span>}
                        <span className="hidden sm:inline">{generando ? 'PDF…' : 'PDF'}</span>
                      </button>

                      <button type="button"
                        onClick={e => { e.stopPropagation(); alternar() }}
                        aria-expanded={isExpanded} aria-controls={idPrendas}
                        aria-label={`${isExpanded ? 'Ocultar' : 'Ver'} prendas de ${pedido.PEDIDO_ID}`}
                        className="text-gray-400 hover:text-white text-sm flex-shrink-0 w-9 h-11 -mr-2 flex items-center justify-center rounded-lg transition-colors">
                        <span aria-hidden="true">{isExpanded ? '▲' : '▼'}</span>
                      </button>
                    </div>

                    {pedido.INSTRUCCIONES && <div className="px-4 pb-3"><AvisoInstrucciones texto={pedido.INSTRUCCIONES} /></div>}

                    {isExpanded && (
                      <div id={idPrendas} className="border-t border-gray-800 divide-y divide-gray-800">
                        {pedido.itemsFiltrados.map(item => (
                          <ItemCard
                            key={item.ITEM_ID}
                            item={item}
                            itemsDelPedido={pedido.items}
                            userId={user?.id}
                            user={user}
                            onSubestadoChange={handleSubestadoChange}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            {hayMas && (
              <button
                onClick={() => setVisibles(v => v + PAGE_SIZE_P)}
                className="w-full mt-3 py-3 rounded-xl border border-gray-700 text-gray-400 text-sm font-medium hover:bg-gray-800 hover:text-white transition-colors">
                Cargar más ({filtered.length - visibles} restantes)
              </button>
            )}
            </>
          )}
        </div>
      </div>

      {/* Modal preview PDF */}
      {pdfPreviewPedido && (
        <div className="fixed inset-0 bg-black/90 z-50 overflow-auto p-4"
          role="dialog" aria-modal="true" aria-labelledby="pdf-prod-titulo"
          onClick={e => e.target === e.currentTarget && setPdfPreviewPedido(null)}>
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 id="pdf-prod-titulo" className="text-white font-semibold">
                <span className="sr-only">Hoja de confección </span>{pdfPreviewPedido.PEDIDO_ID}
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() => handleDescargarPdf(pdfPreviewPedido)}
                  disabled={generandoPdf === pdfPreviewPedido.PEDIDO_ID}
                  className="btn-primary text-sm px-4 py-2">
                  {generandoPdf === pdfPreviewPedido.PEDIDO_ID ? '⏳…' : '⬇️ Descargar'}
                </button>
                <button type="button" autoFocus onClick={() => setPdfPreviewPedido(null)} aria-label="Cerrar"
                  className="btn-secondary text-sm px-4 py-2"><span aria-hidden="true">✕</span></button>
              </div>
            </div>
            <div className="bg-white rounded-xl overflow-hidden">
              <PdfScaler>
                <PdfConfeccion
                  pedido={pdfPreviewPedido}
                  items={pdfPreviewPedido.items || []}
                  tiendaColor={TIENDA_COLORS[pdfPreviewPedido.TIENDA_ID] || '#FF6B00'}
                />
              </PdfScaler>
            </div>
          </div>
        </div>
      )}

      {/* PDF off-screen — solo el pedido activo */}
      <div style={{ position: 'fixed', top: '-9999px', left: '-9999px', width: '794px', backgroundColor: 'white', zIndex: -1 }}>
        {(pdfPreviewPedido || (generandoPdf && pedidos.find(p => p.PEDIDO_ID === generandoPdf))) && (() => {
          const pedido = pdfPreviewPedido || pedidos.find(p => p.PEDIDO_ID === generandoPdf)
          if (!pedido) return null
          // Un div atómico por hoja para que html2canvas capture cada A4 por
          // separado (mismo patrón que /dashboard/impresion).
          const paginas = paginarItems(pedido.items || [], pedido.INSTRUCCIONES)
          const tiendaColor = TIENDA_COLORS[pedido.TIENDA_ID] || '#FF6B00'
          return (
            <div key={pedido.PEDIDO_ID}>
              {paginas.map((pag, i) => (
                <div key={i} id={`pdf-prod-${pedido.PEDIDO_ID}-${i}`} style={{ width: '794px' }}>
                  <PdfConfeccionPagina
                    pedido={pedido}
                    items={pag.items}
                    tiendaColor={tiendaColor}
                    paginaActual={i + 1}
                    totalPaginas={paginas.length}
                    offsetIdx={pag.offset}
                  />
                </div>
              ))}
            </div>
          )
        })()}
      </div>
    </div>
  )
}
