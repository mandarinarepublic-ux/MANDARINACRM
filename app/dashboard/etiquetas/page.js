'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatFechaCorta } from '@/lib/parseFecha'
import {
  LIMITES, MAX_FUNDAS, MEDIDAS_BASE, TIENDAS_ETIQUETA,
  ajustarEtiquetas, faltantes, fundasSeguras, htmlEtiquetas, medidasSeguras,
} from '@/lib/etiqueta'

/**
 * 🏷️ IMPRIME ETIQUETAS — pedido de Rodrigo, 25-dic-2026.
 *
 * Se marcan los pedidos y salen sus etiquetas adhesivas por la Zebra (o la
 * impresora que se elija en el cuadro del navegador). Solo pedidos desde
 * ETIQUETAS_DESDE. Las medidas y lo ya impreso se recuerdan EN ESTA COMPUTADORA:
 * la medida depende del rollo que tiene puesto su impresora.
 */

const K_MEDIDAS = 'etiquetas_medidas'
const K_IMPRESAS = 'etiquetas_impresas'
const CERRADOS = ['COMPLETADO', 'ENTREGADO']
const PX_MM = 96 / 25.4

const leer = (k, base) => { try { return JSON.parse(localStorage.getItem(k)) || base } catch { return base } }
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin espacio: solo no se recuerda */ } }

/** Espera la fuente y los logos, y achica lo que no entre. */
async function alistar(marco) {
  const doc = marco.contentDocument
  await Promise.all([
    doc.fonts.load('800 20px Archivo').catch(() => {}),
    ...Array.from(doc.images).map((i) => i.decode().catch(() => {})),
  ])
  await doc.fonts.ready
  ajustarEtiquetas(doc)
}

export default function EtiquetasPage() {
  const router = useRouter()
  const [pedidos, setPedidos] = useState(null)
  const [error, setError] = useState('')
  const [medidas, setMedidas] = useState(MEDIDAS_BASE) // lo escrito, puede estar a medias
  const [impresas, setImpresas] = useState({})
  const [sel, setSel] = useState(() => new Set())
  const [fundas, setFundas] = useState({})
  const [verId, setVerId] = useState(null)
  const [q, setQ] = useState('')
  const [tienda, setTienda] = useState('')
  const [soloNuevas, setSoloNuevas] = useState(true)
  const [cerrados, setCerrados] = useState(false)
  const [trabajo, setTrabajo] = useState(null)   // { html, ids } mientras se imprime
  const [ultimas, setUltimas] = useState([])     // para «No salieron»
  const trabajoRef = useRef(null)
  const vistaRef = useRef(null)

  const cargar = useCallback(async () => {
    setError('')
    try {
      const r = await fetch('/api/etiquetas', { cache: 'no-store' })
      const j = await r.json().catch(() => ({}))
      if (r.status === 401) { router.push('/?volver=/dashboard/etiquetas'); return }
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
      setPedidos(j.pedidos)
    } catch (e) { setError(e.message) }
  }, [router])

  useEffect(() => {
    setMedidas(medidasSeguras(leer(K_MEDIDAS, MEDIDAS_BASE)))
    setImpresas(leer(K_IMPRESAS, {}))
    cargar()
  }, [cargar])

  const { ancho, alto } = medidasSeguras(medidas)

  function cambiarMedida(campo, valor) {
    const m = { ...medidas, [campo]: valor }
    setMedidas(m); guardar(K_MEDIDAS, medidasSeguras(m))
  }

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (pedidos || []).filter((p) =>
      (!tienda || p.TIENDA_ID === tienda)
      && (!soloNuevas || !impresas[p.PEDIDO_ID])
      && (cerrados || !CERRADOS.includes(p.ESTADO_PEDIDO))
      && (!t || [p.PEDIDO_ID, p.CLIENTE, p.CELULAR, p.CEDULA, p.CIUDAD].join(' ').toLowerCase().includes(t)))
  }, [pedidos, q, tienda, soloNuevas, cerrados, impresas])

  // Lo marcado se imprime SOLO si está a la vista: un filtro no puede esconder
  // una etiqueta que igual va a salir.
  const marcados = lista.filter((p) => sel.has(p.PEDIDO_ID))
  const conFundas = (p) => ({ ...p, FUNDAS: fundasSeguras(fundas[p.PEDIDO_ID]) })
  const total = marcados.reduce((s, p) => s + fundasSeguras(fundas[p.PEDIDO_ID]), 0)
  const todos = lista.length > 0 && marcados.length === lista.length

  const muestra = lista.find((p) => p.PEDIDO_ID === verId) || marcados[0] || lista[0]
  const htmlVista = useMemo(
    () => (muestra ? htmlEtiquetas([{ ...muestra, FUNDAS: 1 }], { ancho, alto }) : ''),
    [muestra, ancho, alto])
  const escala = Math.min(1, 290 / (ancho * PX_MM), 560 / (alto * PX_MM))

  function alternar(id) {
    setVerId(id)
    setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  function imprimir() {
    if (!marcados.length || trabajo) return
    setError('')
    setTrabajo({ html: htmlEtiquetas(marcados.map(conFundas), { ancho, alto }), ids: marcados.map((p) => p.PEDIDO_ID) })
  }

  async function alCargarTrabajo() {
    const marco = trabajoRef.current
    if (!marco || !trabajo) return
    const { ids } = trabajo
    try {
      await alistar(marco)
      // print() se queda esperando hasta que cierran el cuadro de impresión.
      marco.contentWindow.focus()
      marco.contentWindow.print()
      const ahora = new Date().toISOString()
      const n = { ...leer(K_IMPRESAS, {}) }
      ids.forEach((id) => { n[id] = ahora })
      setImpresas(n); guardar(K_IMPRESAS, n)
      setUltimas(ids); setSel(new Set())
    } catch (e) {
      setError(`No se pudo abrir la impresión: ${e.message}`)
    } finally { setTrabajo(null) }
  }

  // El navegador no avisa si cancelaron o si la impresora falló: lo dice la persona.
  function noSalieron() {
    const n = { ...impresas }
    ultimas.forEach((id) => { delete n[id] })
    setImpresas(n); guardar(K_IMPRESAS, n)
    setSel(new Set(ultimas)); setUltimas([])
  }

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6">
      <h1 className="text-2xl font-bold text-white">🏷️ IMPRIME ETIQUETAS</h1>
      <p className="text-sm text-gray-400 mt-1">Pedidos creados desde el 25 de diciembre de 2026. Marca los que quieras y manda a imprimir.</p>

      {error && <div role="alert" className="mt-3 text-sm text-red-400">⚠️ {error} <button onClick={cargar} className="underline min-h-[44px] px-2">Reintentar</button></div>}
      {ultimas.length > 0 && (
        <div role="status" className="card p-3 mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-200">
          <span className="flex-1 min-w-[200px]">Etiquetas de {ultimas.length} {ultimas.length === 1 ? 'pedido enviadas' : 'pedidos enviadas'} a imprimir.</span>
          <button onClick={noSalieron} className="btn-secondary min-h-[44px]">No salieron</button>
          <button onClick={() => setUltimas([])} className="btn-secondary min-h-[44px]">Listo</button>
        </div>
      )}

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <input id="etq-buscar" className="input flex-1 min-w-[200px]" value={q} onChange={(e) => setQ(e.target.value)}
              aria-label="Buscar pedido" placeholder="Pedido, cliente, celular o ciudad" autoComplete="off" />
            <select id="etq-tienda" className="input w-auto" value={tienda} onChange={(e) => setTienda(e.target.value)} aria-label="Tienda">
              <option value="">Las dos tiendas</option>
              {Object.entries(TIENDAS_ETIQUETA).map(([id, t]) => <option key={id} value={id}>{t.nombre}</option>)}
            </select>
            <button onClick={cargar} className="btn-secondary min-h-[44px]">Actualizar</button>
          </div>
          <div className="flex flex-wrap gap-x-5 text-sm text-gray-300 mt-2">
            <label className="flex items-center gap-2 min-h-[44px]"><input type="checkbox" className="w-5 h-5" checked={soloNuevas} onChange={(e) => setSoloNuevas(e.target.checked)} /> Solo sin imprimir</label>
            <label className="flex items-center gap-2 min-h-[44px]"><input type="checkbox" className="w-5 h-5" checked={cerrados} onChange={(e) => setCerrados(e.target.checked)} /> Ver también los entregados</label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 py-2">
            <label className="flex items-center gap-2 min-h-[44px] text-sm text-gray-200">
              <input type="checkbox" className="w-5 h-5" checked={todos} disabled={!lista.length}
                onChange={() => setSel(todos ? new Set() : new Set(lista.map((p) => p.PEDIDO_ID)))} />
              Marcar todos ({lista.length})
            </label>
            <button onClick={imprimir} disabled={!marcados.length || !!trabajo} className="btn-primary min-h-[44px] px-5 disabled:opacity-50">
              {trabajo ? 'Preparando…' : total ? `🖨️ Imprimir ${total} ${total === 1 ? 'etiqueta' : 'etiquetas'}` : '🖨️ Imprimir'}
            </button>
          </div>

          {!pedidos && !error && <p className="text-sm text-gray-400 py-6">Cargando pedidos…</p>}
          {pedidos && !lista.length && (
            <p className="card p-5 text-sm text-gray-300">
              {pedidos.length ? 'Ningún pedido con estos filtros. Prueba quitando «Solo sin imprimir».' : 'Todavía no hay pedidos desde el 25 de diciembre.'}
            </p>
          )}
          <ul className="flex flex-col gap-2">
            {lista.map((p) => {
              const id = p.PEDIDO_ID
              const falta = faltantes(p)
              return (
                <li key={id} className={`card p-3 flex items-start gap-3 ${sel.has(id) ? 'border-mandarina-500' : ''}`}>
                  <label className="flex-1 min-w-0 flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" className="w-5 h-5 mt-0.5 flex-none" checked={sel.has(id)} onChange={() => alternar(id)} />
                    <span className="min-w-0">
                      <span className="block font-bold text-white">{id} <span className="font-normal text-xs text-gray-400">{formatFechaCorta(p.FECHA_PEDIDO)}</span></span>
                      <span className="block text-sm text-gray-200">{p.CLIENTE || 'Sin nombre'} · {p.CELULAR || 'sin celular'}</span>
                      <span className="block text-sm text-gray-400 break-words">{p.CIUDAD || 'Sin ciudad'} · {p.PRENDAS} {p.PRENDAS === 1 ? 'prenda' : 'prendas'}</span>
                      {falta.length > 0 && <span className="block text-sm text-amber-300">⚠️ Falta: {falta.join(', ')}</span>}
                      {impresas[id] && <span className="block text-sm text-emerald-300">✓ Impresa el {formatFechaCorta(impresas[id])}</span>}
                    </span>
                  </label>
                  <div className="flex flex-col items-end gap-1 flex-none">
                    <label className="text-xs text-gray-400 flex items-center gap-2">Fundas
                      <input type="number" min="1" max={MAX_FUNDAS} className="input w-16 text-center" value={fundas[id] ?? 1}
                        onChange={(e) => setFundas((f) => ({ ...f, [id]: e.target.value }))}
                        onBlur={() => setFundas((f) => ({ ...f, [id]: fundasSeguras(f[id]) }))} />
                    </label>
                    <span className="flex">
                      <button onClick={() => setVerId(id)} className="text-xs text-mandarina-400 min-h-[44px] px-2">Ver etiqueta</button>
                      <Link href={`/dashboard/pedido/${encodeURIComponent(id)}`} className="text-xs text-gray-300 min-h-[44px] px-2 inline-flex items-center">Abrir</Link>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <aside className="card p-4 lg:sticky lg:top-4">
          <h2 className="font-bold text-white">Medida de la etiqueta</h2>
          <div className="grid grid-cols-2 gap-3 mt-2">
            {[['ancho', 'Ancho (mm)'], ['alto', 'Alto (mm)']].map(([c, txt]) => (
              <label key={c} className="text-sm text-gray-300">{txt}
                <input id={`etq-${c}`} type="number" inputMode="decimal" step="0.5" min={LIMITES[c][0]} max={LIMITES[c][1]} className="input mt-1"
                  value={medidas[c]} onChange={(e) => cambiarMedida(c, e.target.value)} onBlur={() => setMedidas(medidasSeguras(medidas))} />
              </label>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Ancho de {LIMITES.ancho[0]} a {LIMITES.ancho[1]} mm, alto de {LIMITES.alto[0]} a {LIMITES.alto[1]} mm. Se recuerda en esta computadora.
            {(ancho !== MEDIDAS_BASE.ancho || alto !== MEDIDAS_BASE.alto) && (
              <button onClick={() => { setMedidas(MEDIDAS_BASE); guardar(K_MEDIDAS, MEDIDAS_BASE) }} className="block underline text-mandarina-400 min-h-[44px]">Volver a 100 x 150</button>
            )}
          </p>
          {muestra && (
            <div className="mt-3">
              <div className="text-sm text-gray-300 mb-2">Así sale: {muestra.PEDIDO_ID}</div>
              <div style={{ width: ancho * PX_MM * escala, height: alto * PX_MM * escala, overflow: 'hidden', background: '#fff', maxWidth: '100%' }}>
                <iframe ref={vistaRef} title={`Vista previa de la etiqueta ${muestra.PEDIDO_ID}`} srcDoc={htmlVista} tabIndex={-1}
                  onLoad={() => vistaRef.current && alistar(vistaRef.current).catch(() => {})}
                  style={{ width: ancho * PX_MM, height: alto * PX_MM, border: 0, transform: `scale(${escala})`, transformOrigin: '0 0', maxWidth: 'none' }} />
              </div>
            </div>
          )}
          <p className="text-xs text-gray-400 mt-3">En el cuadro de impresión elige la ZDesigner ZD230, márgenes «Ninguno» y escala 100.</p>
        </aside>
      </div>

      {trabajo && (
        <iframe ref={trabajoRef} title="Etiquetas para imprimir" srcDoc={trabajo.html} onLoad={alCargarTrabajo} aria-hidden="true" tabIndex={-1}
          style={{ position: 'fixed', left: -10000, top: 0, width: `${ancho}mm`, height: `${alto}mm`, border: 0 }} />
      )}
    </div>
  )
}
