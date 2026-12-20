'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import DetalleGuia from '@/components/guias/DetalleGuia'
import {
  mesActual, correrMes, nombreMes, nombreDia, casillas, contar, reparto, resumenMes, guiasTxt,
} from '@/lib/guiasMes'

// Los 3 colores que pidió Rodrigo. YAW solo aparece si ese mes tiene guías.
const GRUPOS = {
  MANDARINA: { nombre: 'Mandarina', fondo: 'bg-mandarina-500', texto: 'text-mandarina-400' },
  IND: { nombre: 'IND', fondo: 'bg-[#E91E8C]', texto: 'text-[#F77CBD]' },
  YAW: { nombre: 'YAW', fondo: 'bg-sky-500', texto: 'text-sky-300' },
  SIN: { nombre: 'Sin asignar', fondo: 'bg-gray-100', texto: 'text-gray-100' },
}
const PRIMER_MES = '2026-06'   // las primeras guías registradas en el CRM

const mesesHasta = (fin) => {
  const out = []
  for (let m = fin; m >= PRIMER_MES; m = correrMes(m, -1)) out.push(m)
  return out
}

export default function CalendarioGuias() {
  // Vacío hasta montar: el mes en curso se calcula en el navegador, no en el build.
  const [hoyMes, setHoyMes] = useState('')
  const [mes, setMes] = useState('')
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [grupo, setGrupo] = useState('TODAS')
  const [dia, setDia] = useState(null)        // null = todo el mes
  const [abierta, setAbierta] = useState(null)
  const [aviso, setAviso] = useState('')      // qué pasó con la última guía asignada
  const ultima = useRef(0)

  useEffect(() => { const m = mesActual(); setHoyMes(m); setMes(m) }, [])

  // Solo la ÚLTIMA carga pinta: un mes lento no pisa al que se eligió después.
  const cargar = useCallback(async (m, { conservar = false } = {}) => {
    const id = ++ultima.current
    setError('')
    if (!conservar) { setDatos(null); setAbierta(null); setAviso('') }
    try {
      const r = await fetch(`/api/guias?mes=${m}`, { cache: 'no-store' })
      const j = await r.json().catch(() => ({}))
      if (id !== ultima.current) return
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
      setDatos(j)
      if (!conservar) setDia(j.guias[0]?.dia || null)   // el último día con guías
    } catch (e) {
      if (id === ultima.current) setError(e.message)
    }
  }, [])

  useEffect(() => { if (mes) cargar(mes) }, [mes, cargar])

  if (!mes) return null

  const guias = datos?.guias || []
  const c = contar(guias)
  const porDia = new Map()
  for (const g of guias) { if (!porDia.has(g.dia)) porDia.set(g.dia, []); porDia.get(g.dia).push(g) }
  const visibles = guias.filter((g) => (grupo === 'TODAS' || g.grupo === grupo) && (dia === null || g.dia === dia))
  const filtros = [['TODAS', 'Todas', c.total], ...Object.entries(GRUPOS)
    .filter(([k]) => (k === 'YAW' ? c.YAW > 0 : k !== 'SIN' || datos?.puedeAsignar))
    .map(([k, v]) => [k, v.nombre, c[k]])]

  function elegirGrupo(k) {
    setGrupo(k); setAbierta(null)
    if (k === 'SIN') setDia(null)   // las pendientes se trabajan todas juntas
  }

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setMes(correrMes(mes, -1))} disabled={mes <= PRIMER_MES} aria-label="Mes anterior"
          className="btn-secondary min-h-[44px] px-4 disabled:opacity-40">‹</button>
        <select value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mes"
          className="min-h-[44px] rounded-xl bg-gray-800 border border-gray-700 text-white px-3 font-semibold">
          {mesesHasta(hoyMes).map((m) => <option key={m} value={m}>{nombreMes(m)}</option>)}
        </select>
        <button onClick={() => setMes(correrMes(mes, 1))} disabled={mes >= hoyMes} aria-label="Mes siguiente"
          className="btn-secondary min-h-[44px] px-4 disabled:opacity-40">›</button>
        {mes !== hoyMes && <button onClick={() => setMes(hoyMes)} className="btn-ghost min-h-[44px]">Mes en curso</button>}
      </div>

      {error && (
        <div role="alert" className="mt-4 text-sm text-red-400">
          No se pudieron cargar las guías: {error}{' '}
          <button onClick={() => cargar(mes)} className="underline min-h-[44px]">Reintentar</button>
        </div>
      )}
      {!datos && !error && <p role="status" className="mt-6 text-gray-400">Cargando guías…</p>}

      {datos && (
        <>
          <p className="mt-4 text-gray-300 text-[17px] leading-relaxed max-w-[75ch]">
            {resumenMes({ mes, guias, excluidas: datos.excluidas, enCurso: mes === hoyMes })}
          </p>

          <div className="flex flex-wrap gap-2 mt-4">
            {filtros.map(([k, nombre, n]) => (
              <button key={k} onClick={() => elegirGrupo(k)} aria-pressed={grupo === k}
                className={`min-h-[44px] px-3 rounded-xl border inline-flex items-center gap-2 text-sm ${grupo === k ? 'border-gray-100 bg-gray-800 text-white' : 'border-gray-700 text-gray-300 hover:bg-gray-800'}`}>
                {GRUPOS[k] && <span aria-hidden="true" className={`w-3 h-3 rounded-sm ${GRUPOS[k].fondo}`} />}
                {nombre} <strong className="tabular-nums">{n}</strong>
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] items-start">
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map((d) => <div key={d} className="text-xs text-gray-400 px-1">{d}</div>)}
              {casillas(mes).map((d, i) => {
                if (!d) return <div key={`h${i}`} />
                const k = contar(porDia.get(d) || [])
                if (!k.total) return <div key={d} className="min-h-[72px] sm:min-h-[100px] p-1.5 sm:p-2.5 text-xs text-gray-500">{Number(d.slice(8))}</div>
                return (
                  <button key={d} onClick={() => { setDia(dia === d ? null : d); setAbierta(null) }} aria-pressed={dia === d}
                    aria-label={`${nombreDia(d)}: ${guiasTxt(k.total)}, ${reparto(k)}`}
                    className={`min-w-0 min-h-[72px] sm:min-h-[100px] p-1.5 sm:p-2.5 rounded-xl border-2 text-left flex flex-col justify-between ${dia === d ? 'border-gray-100 bg-gray-800' : 'border-transparent bg-gray-900 hover:bg-gray-800'}`}>
                    <span className="text-xs text-gray-300">{Number(d.slice(8))}</span>
                    <span className="block w-full">
                      <span className="block text-xl sm:text-2xl font-bold text-white leading-none tabular-nums">{k.total}</span>
                      <span aria-hidden="true" className="flex gap-0.5 h-2 mt-1.5">
                        {Object.keys(GRUPOS).filter((x) => k[x]).map((x) => <span key={x} className={`rounded-sm ${GRUPOS[x].fondo}`} style={{ flex: `${k[x]} 0 0` }} />)}
                      </span>
                      <span aria-hidden="true" className="hidden sm:flex gap-2 mt-1 text-xs font-semibold tabular-nums">
                        {Object.keys(GRUPOS).filter((x) => k[x]).map((x) => <span key={x} className={GRUPOS[x].texto}>{k[x]}</span>)}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            <section aria-label="Guías elegidas" className="card overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-800">
                <h2 className="text-lg font-semibold text-white first-letter:uppercase">{dia ? nombreDia(dia) : nombreMes(mes)}</h2>
                <p className="text-sm text-gray-400">
                  {visibles.length ? `${guiasTxt(visibles.length)}: ${reparto(contar(visibles))}. Toca una para abrirla.` : 'No hay guías con ese filtro.'}
                </p>
              </div>
              {aviso && <p role="status" className="px-4 py-3 text-sm text-emerald-300 border-b border-gray-800">{aviso}</p>}
              <ul className="lg:max-h-[640px] lg:overflow-y-auto divide-y divide-gray-800">
                {visibles.map((g) => {
                  const ab = abierta === g.id
                  return (
                    <li key={g.id}>
                      <button onClick={() => setAbierta(ab ? null : g.id)} aria-expanded={ab}
                        className={`w-full min-h-[60px] px-4 py-2.5 flex items-center gap-3 text-left ${ab ? 'bg-gray-950/60' : 'hover:bg-gray-800/60'}`}>
                        <span aria-hidden="true" className={`shrink-0 w-3 h-3 rounded-sm ${GRUPOS[g.grupo].fondo}`} />
                        <span className="flex-1 min-w-0">
                          <span className="block font-semibold text-white">{g.cliente || 'Sin nombre legible'}</span>
                          <span className="block text-xs text-gray-400">
                            {dia === null && `${Number(g.dia.slice(8))} · `}{g.hora}{g.ciudad && ` · ${g.ciudad}`}{g.celular && ` · ${g.celular}`}
                          </span>
                        </span>
                        <span className="shrink-0 text-right text-xs">
                          <span className={`block font-semibold ${GRUPOS[g.grupo].texto}`}>{g.pedido_id || 'Sin asignar'}</span>
                          <span className="block text-gray-400">{g.avisada ? 'WhatsApp enviado' : `…${g.numero.slice(-4)}`}</span>
                        </span>
                      </button>
                      {ab && (
                        <DetalleGuia g={g} puedeAsignar={datos.puedeAsignar}
                          onAsignada={(texto) => { setAviso(texto); setAbierta(null); cargar(mes, { conservar: true }) }}
                          onAvisada={(id, fecha) => setDatos((x) => ({ ...x, guias: x.guias.map((y) => (y.id === id ? { ...y, avisada: fecha } : y)) }))} />
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
