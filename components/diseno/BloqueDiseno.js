'use client'
// Bloque del archivo de diseño dentro de cada prenda de Producción: uno por área
// que la persona puede ver. TODO es opcional: ningún bloque frena los subestados.
//   🟢 listo     → Descargar (+ «para USB» en BORDADO) y «¿Lleva cambios?»
//   🟡 cambios   → Descargar base + subir el archivo con los cambios
//   ⚪ sin       → subir el archivo final
import { useEffect, useMemo, useState } from 'react'
import ZonaSubida from './ZonaSubida'
import { bloquesDePedido, bloquesVisibles, prendasQueCubre } from '../../lib/disenos.js'
import { pesoLegible } from '../../lib/subirDiseno.js'

const EVENTO = 'disenos:actualizado'

const llave = (v) => `${v.item_id}|${String(v.area).toUpperCase()}`

const urlDescarga = (archivoId, itemId, usb) =>
  `/api/disenos/archivo/${archivoId}?item=${encodeURIComponent(itemId)}${usb ? '&usb=1' : ''}`

const BTN = 'inline-flex items-center justify-center px-4 min-h-[40px] rounded-lg text-sm font-semibold border border-gray-600 bg-gray-800 text-white hover:border-white transition-colors'

export default function BloqueDiseno({ item, itemsDelPedido = [], user }) {
  // Cambios hechos desde esta pantalla (subir, «lleva cambios»), por encima de lo
  // que trajo la bandeja. Se avisan entre las tarjetas del mismo pedido.
  const [locales, setLocales] = useState([])
  const [confirmando, setConfirmando] = useState(null) // clave del bloque
  const [marcando, setMarcando] = useState(false)
  const [error, setError] = useState('')

  const idsDelPedido = useMemo(() => new Set((itemsDelPedido || []).map((it) => it.ITEM_ID)), [itemsDelPedido])

  useEffect(() => {
    const alAvisar = (e) => {
      const mios = (e.detail?.vinculos || []).filter((v) => idsDelPedido.has(v.item_id))
      if (mios.length) setLocales((prev) => [...prev, ...mios])
    }
    window.addEventListener(EVENTO, alAvisar)
    return () => window.removeEventListener(EVENTO, alAvisar)
  }, [idsDelPedido])

  const vinculos = useMemo(() => {
    const mapa = new Map()
    for (const it of itemsDelPedido || []) for (const v of it.DISENOS || []) mapa.set(llave(v), v)
    for (const v of locales) mapa.set(llave(v), v)
    return [...mapa.values()]
  }, [itemsDelPedido, locales])

  const bloques = useMemo(
    () => bloquesVisibles(bloquesDePedido(itemsDelPedido, vinculos), user)
      .filter((b) => b.itemIds.includes(item.ITEM_ID)),
    [itemsDelPedido, vinculos, user, item.ITEM_ID],
  )

  if (bloques.length === 0) return null

  function avisar(nuevos) {
    // El propio evento también llega a esta tarjeta: no se agrega dos veces.
    window.dispatchEvent(new CustomEvent(EVENTO, { detail: { vinculos: nuevos } }))
  }

  function alSubir(b, r) {
    setError('')
    const archivo = r?.archivo
    if (!archivo) return
    const ids = r.itemIds?.length ? r.itemIds : [item.ITEM_ID]
    avisar(ids.map((itemId) => ({
      item_id: itemId, area: b.area, pedido_id: b.pedidoId, archivo_id: archivo.id,
      lleva_cambios: false, origen_eleccion: 'taller',
      archivo: {
        id: archivo.id, nombre_original: archivo.nombre_original, bytes: archivo.bytes,
        ext: archivo.ext, version: archivo.version, estado: archivo.estado,
      },
      diseno: archivo.diseno || null,
    })))
  }

  async function marcarCambios(b) {
    setMarcando(true); setError('')
    try {
      const res = await fetch('/api/disenos/prenda', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemIds: b.itemIds, area: b.area, llevaCambios: true }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || 'No se pudo marcar el diseño'); return }
      setConfirmando(null)
      // Cada prenda conserva su archivo: solo cambia la marca.
      avisar(b.itemIds.map((itemId) => {
        const previo = vinculos.find((v) => v.item_id === itemId && String(v.area).toUpperCase() === b.area)
        return {
          ...(previo || { item_id: itemId, area: b.area, pedido_id: b.pedidoId, archivo_id: b.archivoId, archivo: b.archivo, diseno: b.diseno }),
          lleva_cambios: true,
        }
      }))
    } catch {
      setError('Error de conexión: no se pudo marcar el diseño')
    } finally {
      setMarcando(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {bloques.map((b) => {
        const a = b.archivo
        const cubre = prendasQueCubre(itemsDelPedido, item.ITEM_ID, b.area, vinculos)
        const aplicaA = new Set([item.ITEM_ID, ...cubre]).size
        const contexto = { pedidoId: b.pedidoId, itemId: item.ITEM_ID, area: b.area }
        const meta = a ? `v${a.version ?? 1} · ${pesoLegible(a.bytes)}${a.ext ? ` · .${String(a.ext).toUpperCase()}` : ''}` : ''
        const total = b.itemIds.length

        const marco = b.estado === 'listo' ? 'border-green-500/40 bg-green-500/10'
          : b.estado === 'cambios' ? 'border-yellow-500/40 bg-yellow-500/10'
          : 'border-gray-700 bg-gray-800/50'
        const titulo = b.estado === 'listo' ? '🟢 Diseño listo'
          : b.estado === 'cambios' ? '🟡 Diseño base · lleva cambios'
          : '⚪ Sin diseño'

        return (
          <div key={b.clave} className={`rounded-xl border p-3 ${marco}`}>
            <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
              <span className="text-xs font-bold text-white">{titulo} · {b.area}</span>
              {total > 1 && b.estado !== 'sin' && (
                <span className="text-[11px] text-gray-300">Aplica a {total} prendas</span>
              )}
            </div>

            {b.estado !== 'sin' && a && (
              <div className="text-sm text-white break-all mb-2">
                {a.nombre_original}
                <span className="block text-xs text-gray-300">{meta}</span>
              </div>
            )}

            {b.estado === 'listo' && (
              <>
                <div className="flex flex-wrap gap-2">
                  <a href={urlDescarga(b.archivoId, item.ITEM_ID, false)} className={BTN}>⬇️ Descargar</a>
                  {b.area === 'BORDADO' && (
                    <a href={urlDescarga(b.archivoId, item.ITEM_ID, true)} className={BTN}>💾 Descargar para USB</a>
                  )}
                </div>
                {confirmando === b.clave ? (
                  <div role="alert" className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-200">
                    <span>¿Este diseño lleva cambios{total > 1 ? ` (${total} prendas)` : ''}?</span>
                    <button type="button" disabled={marcando} onClick={() => marcarCambios(b)}
                      className="px-3 min-h-[40px] rounded-lg text-sm font-semibold bg-yellow-500 text-black disabled:opacity-60">
                      {marcando ? 'Marcando…' : 'Sí, lleva cambios'}
                    </button>
                    <button type="button" disabled={marcando} onClick={() => setConfirmando(null)}
                      className="px-3 min-h-[40px] rounded-lg text-sm text-gray-300 underline">Cancelar</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => { setError(''); setConfirmando(b.clave) }}
                    className="mt-1 min-h-[40px] text-xs text-blue-400 hover:underline">¿Lleva cambios?</button>
                )}
              </>
            )}

            {b.estado === 'cambios' && (
              <>
                <div className="flex flex-wrap gap-2 mb-2">
                  <a href={urlDescarga(b.archivoId, item.ITEM_ID, false)} className={BTN}>⬇️ Descargar base</a>
                </div>
                <ZonaSubida
                  texto="Toca para subir el archivo con los cambios"
                  contexto={{ ...contexto, baseArchivoId: b.archivoId }}
                  aplicaA={aplicaA}
                  onListo={(r) => alSubir(b, r)}
                />
              </>
            )}

            {b.estado === 'sin' && (
              <ZonaSubida
                texto="Toca para subir el archivo final (opcional)"
                contexto={contexto}
                aplicaA={aplicaA}
                onListo={(r) => alSubir(b, r)}
              />
            )}
          </div>
        )
      })}
      {error && <div role="alert" className="text-red-400 text-xs">⚠️ {error}</div>}
    </div>
  )
}
