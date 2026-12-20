'use client'
// Vitrina web: los diseños (bordado y DTF) que salen en el personalizador de la tienda. ADMIN aprueba o quita.
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { codigoWeb, MAX_POR_TANDA } from '@/lib/vitrina'
import { imagenAncho } from '@/lib/imagenes'

const PESTANAS = [['CANDIDATO', 'Por aprobar'], ['APROBADO', 'En la web'], ['RETIRADO', 'Quitados']]
const foto = (f) => (f.imagen_url ? imagenAncho(f.imagen_url, 400) : `/api/disenos/${f.diseno_id}/vitrina/imagen?v=${encodeURIComponent(f.propuesto_en)}`)

export default function VitrinaPage() {
  const [estado, setEstado] = useState('cargando') // cargando | ok | error
  const [mensajeError, setMensajeError] = useState('')
  const [filas, setFilas] = useState([])
  const [esAdmin, setEsAdmin] = useState(false)
  const [pestana, setPestana] = useState('CANDIDATO')
  const [elegidos, setElegidos] = useState(new Set())
  const [trabajo, setTrabajo] = useState(null) // { hechos, total }
  const [aviso, setAviso] = useState(null) // { mal, texto }
  const [deClientes, setDeClientes] = useState(false) // confirmó que quiere mostrar los hechos para clientes
  const [oscuro, setOscuro] = useState(false)

  const cargar = useCallback(async () => {
    try {
      const r = await fetch('/api/disenos/vitrina', { cache: 'no-store' })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'No se pudo cargar la vitrina.')
      setFilas(j.filas); setEsAdmin(j.esAdmin); setEstado('ok')
    } catch (e) { setMensajeError(e.message); setEstado('error') }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const visibles = useMemo(() => filas.filter((f) => f.estado === pestana)
    .sort((a, b) => a.categoria.localeCompare(b.categoria, 'es') || a.nombre.localeCompare(b.nombre, 'es')), [filas, pestana])
  const cuantos = (e) => filas.filter((f) => f.estado === e).length
  const marcar = (id) => setElegidos((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n })

  async function hacer(accion, ids) {
    setAviso(null); setTrabajo({ hechos: 0, total: ids.length })
    let listos = 0, problema = ''
    try {
      for (let i = 0; i < Math.max(1, ids.length); i += MAX_POR_TANDA) {
        const r = await fetch('/api/disenos/vitrina', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion, deClientes, ids: ids.slice(i, i + MAX_POR_TANDA), versiones: Object.fromEntries(filas.map((f) => [f.diseno_id, f.propuesto_en])) }),
        })
        const j = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(j.error || 'Se cortó la conexión. Vuelve a intentar con los que faltan.')
        listos += j.listos.length
        if (j.fallos.length) problema = `${j.fallos.length} no se pudo: ${j.fallos[0].error}`
        problema = j.avisoIndice || problema
        setTrabajo({ hechos: listos, total: ids.length })
      }
    } catch (e) { problema = e.message }
    const hecho = accion === 'publicar' ? 'La web está al día.' : `${listos} ${accion === 'aprobar' ? (listos === 1 ? 'aprobado: ya está' : 'aprobados: ya están') + ' en la web' : (listos === 1 ? 'quitado' : 'quitados') + ' de la web'}.`
    setAviso({ mal: !!problema, texto: problema ? `${listos ? hecho + ' ' : ''}${problema}` : hecho })
    setTrabajo(null); setElegidos(new Set()); setDeClientes(false); await cargar()
  }

  const ids = [...elegidos]
  const nClientes = pestana === 'APROBADO' ? 0 : filas.filter((f) => f.cliente && elegidos.has(f.diseno_id)).length
  const accion = pestana === 'APROBADO' ? ['retirar', 'Quitar de la web'] : ['aprobar', 'Aprobar']
  return (
    <div className="max-w-5xl mx-auto p-3 sm:p-4 space-y-4">
      <Link href="/dashboard/biblioteca" className="text-mandarina-400 text-sm hover:underline inline-block min-h-[40px] leading-[40px]">← Volver a la biblioteca</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-display font-bold text-white">🌐 Vitrina web</h1>
          <p className="text-sm text-gray-400">Los bordados y los DTF que tus clientes pueden usar en el personalizador. Solo sale lo que un administrador aprueba.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm" aria-pressed={oscuro} onClick={() => setOscuro((v) => !v)}>{oscuro ? 'Ver en prenda clara' : 'Ver en prenda oscura'}</button>
          <Link href="/dashboard/biblioteca/vitrina/elegir" className="btn-primary min-h-[44px] px-4 text-sm inline-flex items-center">＋ Publicar en la web</Link>
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Estado">
        {PESTANAS.map(([id, t]) => (
          <button key={id} type="button" aria-pressed={pestana === id} disabled={!!trabajo} onClick={() => { setPestana(id); setElegidos(new Set()) }}
            className={`whitespace-nowrap rounded-full px-3 min-h-[40px] text-sm font-semibold border transition-colors ${pestana === id ? 'bg-mandarina-500 border-mandarina-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-200 hover:border-gray-500'}`}>
            {t} <span className="ml-1 opacity-75">{cuantos(id)}</span>
          </button>
        ))}
      </div>
      {aviso && <div role={aviso.mal ? 'alert' : 'status'} className={`rounded-lg border p-3 text-sm ${aviso.mal ? 'border-red-600/50 bg-red-500/10 text-red-200' : 'border-emerald-600/50 bg-emerald-500/10 text-emerald-200'}`}>{aviso.texto}</div>}
      {estado === 'cargando' && <div className="card p-6 text-center text-sm text-gray-400">Cargando…</div>}
      {estado === 'error' && <div className="card p-6 text-center text-sm text-red-300" role="alert">{mensajeError}</div>}

      {estado === 'ok' && esAdmin && (
        <div className="card p-3 flex flex-wrap items-center gap-2 sticky top-0 z-10">
          {visibles.length > 0 && <>
            <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm" disabled={!!trabajo}
              onClick={() => setElegidos(elegidos.size === visibles.length ? new Set() : new Set(visibles.map((f) => f.diseno_id)))}>
              {elegidos.size === visibles.length ? 'Desmarcar todos' : 'Marcar todos'}
            </button>
            <button type="button" className="btn-primary min-h-[44px] px-4 text-sm" disabled={!ids.length || !!trabajo || (nClientes > 0 && !deClientes)} onClick={() => hacer(accion[0], ids)}>
              {trabajo ? `Trabajando… ${trabajo.hechos} de ${trabajo.total}` : `${accion[1]}${ids.length ? ` (${ids.length})` : ''}`}
            </button>
          </>}
          <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm sm:ml-auto" disabled={!!trabajo} onClick={() => hacer('publicar', [])}>Actualizar la web</button>
          {nClientes > 0 && (
            <label className="flex items-center gap-2 text-sm text-amber-200 min-h-[44px] w-full">
              <input type="checkbox" className="w-5 h-5" checked={deClientes} onChange={(e) => setDeClientes(e.target.checked)} />
              {nClientes === 1 ? '1 se hizo para un cliente' : `${nClientes} se hicieron para clientes`}: quiero mostrarlo igual en la web
            </label>
          )}
        </div>
      )}
      {estado === 'ok' && !esAdmin && <p className="text-sm text-gray-400">Un administrador decide qué sale en la web.</p>}
      {estado === 'ok' && visibles.length === 0 && (
        <div className="card p-6 text-center text-sm text-gray-400">
          {pestana === 'CANDIDATO' ? 'No hay nada por aprobar. Toca «Publicar en la web» y marca los que te gusten.' : pestana === 'APROBADO' ? 'Todavía no hay diseños en la web.' : 'No has quitado ninguno.'}
        </div>
      )}
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {estado === 'ok' && visibles.map((f) => {
          const si = elegidos.has(f.diseno_id)
          return (
            <li key={f.diseno_id} className={`card p-0 overflow-hidden flex flex-col ${si ? 'ring-2 ring-mandarina-400' : ''}`}>
              <button type="button" disabled={!esAdmin || !!trabajo || !!f.bloqueo} aria-pressed={si} aria-label={`Marcar ${f.nombre}`} onClick={() => marcar(f.diseno_id)}
                className="relative aspect-square flex items-center justify-center p-3" style={{ background: oscuro ? '#20242c' : '#f4f4f2' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={foto(f)} alt={f.nombre} loading="lazy" className="absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] object-contain" />
                {esAdmin && <span aria-hidden="true" className={`absolute top-2 left-2 w-6 h-6 rounded border-2 flex items-center justify-center text-sm font-bold ${si ? 'bg-mandarina-500 border-mandarina-500 text-white' : 'bg-white/90 border-gray-500 text-transparent'}`}>✓</span>}
              </button>
              <div className="p-2.5 min-w-0">
                <div className="text-white font-semibold text-sm truncate" title={f.nombre}>{f.nombre}</div>
                <div className="text-xs text-gray-400">{f.tecnica === 'DTF' ? '🎨 DTF' : '🧵 Bordado'} · {f.categoria} · {Number(f.ancho_cm)} × {Number(f.alto_cm)} cm</div>
                {f.prenda_clara && <div className="text-xs text-gray-400">Mejor en prenda clara</div>}
                {(f.bloqueo || f.aviso) && <div className="text-xs text-amber-300 mt-1">⚠️ {f.bloqueo || f.aviso}</div>}
                <Link href={`/dashboard/biblioteca/${f.diseno_id}`} className="text-xs text-mandarina-400 hover:underline inline-block min-h-[40px] leading-[40px]">{codigoWeb(f.diseno_id, f.tecnica)} · ver archivo</Link>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
