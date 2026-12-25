'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { pesoLegible } from '@/lib/subirDiseno'
import { iconoExt, opcionesTipo, esBusqueda, esDeEstaSemana, ESPERA_BUSQUEDA_MS, MIN_BUSQUEDA } from '@/lib/biblioteca'
import { puedeSubirBiblioteca } from '@/lib/disenos'
import { idDeCodigo } from '@/lib/vitrina'
import SubirBiblioteca from '@/components/SubirBiblioteca'

// Las colecciones de la biblioteca (crm.disenos.coleccion). 'pedidos' = subido desde un pedido.
const COLECCIONES = [
  { id: '', nombre: 'Todo' },
  { id: 'mandarina', nombre: 'Mandarina' },
  { id: 'dtf', nombre: 'Diseños DTF' },
  { id: 'anime', nombre: 'Anime y personajes' },
  { id: 'bordados_propios', nombre: 'Bordados propios' },
  { id: 'otras', nombre: 'Otras carpetas' },
  { id: 'pedidos', nombre: 'De pedidos' },
]

/** Biblioteca de diseños: buscador + colección + tipo de archivo + franquicia + lista. Todos los roles; el servidor manda en los permisos. */
export default function BibliotecaPage() {
  const router = useRouter()
  const [rol, setRol] = useState(null)
  const [texto, setTexto] = useState('')
  const [coleccion, setColeccion] = useState('')
  const [franquicia, setFranquicia] = useState('')
  const [tipo, setTipo] = useState('') // extensión: pdf, jpg, emb…
  const [orden, setOrden] = useState('reciente') // reciente | antiguo (por fecha de carga)
  const [intento, setIntento] = useState(0)
  const [estado, setEstado] = useState('cargando') // cargando | ok | error
  const [datos, setDatos] = useState({ disenos: [], limite: 0, hayMas: false })
  const [resumen, setResumen] = useState([])
  const [tipos, setTipos] = useState([]) // [{ coleccion, ext, n }]: sale de lo cargado
  const [cargandoMas, setCargandoMas] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [aviso, setAviso] = useState('')
  const seq = useRef(0)

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem('mp_user') || 'null')
      if (!u) router.push('/')
      else setRol(u.rol || '')
    } catch { router.push('/') }
  }, [router])

  const url = (desde, conResumen) => {
    const p = new URLSearchParams()
    if (esBusqueda(texto)) p.set('q', texto.trim())
    if (coleccion) p.set('coleccion', coleccion)
    if (franquicia) p.set('franquicia', franquicia)
    if (tipo) p.set('tipo', tipo)
    if (orden === 'antiguo') p.set('orden', 'antiguo')
    if (desde) p.set('desde', String(desde))
    if (conResumen) p.set('resumen', '1')
    return `/api/disenos?${p}`
  }

  // Espera de 300 ms antes de pedir; con menos de 3 letras se piden los más recientes.
  useEffect(() => {
    if (rol === null) return
    const mia = ++seq.current
    setEstado('cargando')
    const t = setTimeout(async () => {
      try {
        const res = await fetch(url(0, resumen.length === 0), { cache: 'no-store' })
        const j = await res.json().catch(() => ({}))
        if (mia !== seq.current) return
        if (!res.ok) throw new Error(j.error || 'No se pudo buscar')
        const lista = j.disenos || []
        setDatos({ disenos: lista, limite: j.limite || 0, hayMas: lista.length >= (j.limite || Infinity) })
        if (j.resumen) setResumen(j.resumen)
        if (j.tipos) setTipos(j.tipos)
        setEstado('ok')
      } catch {
        if (mia === seq.current) setEstado('error')
      }
    }, ESPERA_BUSQUEDA_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto, coleccion, franquicia, tipo, orden, rol, intento])

  async function verMas() {
    const mia = seq.current
    setCargandoMas(true)
    try {
      const res = await fetch(url(datos.disenos.length, false), { cache: 'no-store' })
      const j = await res.json().catch(() => ({}))
      if (mia !== seq.current || !res.ok) return
      const mas = j.disenos || []
      setDatos((d) => ({ ...d, disenos: [...d.disenos, ...mas], hayMas: mas.length >= (j.limite || Infinity) }))
    } finally {
      setCargandoMas(false)
    }
  }

  // Cuántos hay por colección, y las franquicias de la colección elegida (de más a menos).
  const { porColeccion, franquicias } = useMemo(() => {
    const porColeccion = {}
    const fr = {}
    for (const r of resumen) {
      porColeccion[r.coleccion] = (porColeccion[r.coleccion] || 0) + r.n
      if (!coleccion || r.coleccion === coleccion) fr[r.franquicia] = (fr[r.franquicia] || 0) + r.n
    }
    const franquicias = Object.entries(fr).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    return { porColeccion, franquicias }
  }, [resumen, coleccion])
  const opcionesDeTipo = useMemo(() => opcionesTipo(tipos, coleccion), [tipos, coleccion])
  const total = Object.values(porColeccion).reduce((s, n) => s + n, 0)

  const buscando = esBusqueda(texto)
  const filtrando = !!(coleccion || franquicia || tipo)
  const esAdmin = rol === 'ADMIN'
  const puedeSubir = puedeSubirBiblioteca({ rol })
  const nombresFranquicias = useMemo(
    () => [...new Set(resumen.map((r) => r.franquicia).filter((f) => f && f !== 'Sin identificar'))].sort((a, b) => a.localeCompare(b)),
    [resumen])
  const { nuevos, resto } = useMemo(() => {
    if (!esAdmin || buscando || filtrando || orden === 'antiguo') return { nuevos: [], resto: datos.disenos }
    return {
      nuevos: datos.disenos.filter((d) => esDeEstaSemana(d.creado_en)),
      resto: datos.disenos.filter((d) => !esDeEstaSemana(d.creado_en)),
    }
  }, [datos, esAdmin, buscando, filtrando, orden])

  // Al cambiar de colección se conserva el tipo solo si ahí también hay archivos de ese tipo.
  function elegirColeccion(id) {
    setColeccion(id)
    setFranquicia('')
    if (tipo && !opcionesTipo(tipos, id).some(([e]) => e === tipo)) setTipo('')
  }

  if (rol === null) return <div className="p-4 text-sm text-gray-400">Cargando…</div>

  return (
    <div className="max-w-5xl mx-auto p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-display font-bold text-white">🎨 Biblioteca de diseños</h1>
          <p className="text-sm text-gray-400">
            Busca por nombre, personaje, franquicia, archivo o número de pedido{total > 0 ? ` · ${total.toLocaleString('es-EC')} diseños` : ''}.
          </p>
        </div>
        {puedeSubir && (
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/biblioteca/vitrina" className="btn-secondary min-h-[44px] px-4 inline-flex items-center whitespace-nowrap">🌐 Vitrina web</Link>
            <button type="button" className="btn-primary min-h-[44px] px-4 whitespace-nowrap" onClick={() => { setAviso(''); setSubiendo(true) }}>
              ⬆️ Subir diseños
            </button>
          </div>
        )}
      </div>
      {aviso && <div className="rounded-lg border border-emerald-600/50 bg-emerald-500/10 p-3 text-sm text-emerald-200" role="status">{aviso}</div>}
      {subiendo && (
        <SubirBiblioteca
          franquicias={nombresFranquicias}
          cerrar={() => setSubiendo(false)}
          alTerminar={({ creados, errores, yaEstaban = 0 }) => {
            const repetidos = yaEstaban
              ? ` · ${yaEstaban === 1 ? '1 archivo ya estaba' : `${yaEstaban} archivos ya estaban`} en la biblioteca (no se duplican; búscalo por su nombre)`
              : ''
            setAviso(`Se agregaron ${creados} ${creados === 1 ? 'diseño' : 'diseños'} a la biblioteca${repetidos}${errores ? ` · ${errores} con error (puedes reintentarlos)` : ''}.`)
            setResumen([])
            setIntento((n) => n + 1)
          }}
        />
      )}
      <input
        className="input w-full min-h-[44px]"
        type="search"
        inputMode="search"
        placeholder="Ej.: Goku, Itachi, escudo, MAN-AND-7028"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        aria-label="Buscar diseños"
      />
      {/* BOR-123 o DTF-123 = el código que trae un pedido hecho en el personalizador: lleva directo al archivo. */}
      {idDeCodigo(texto) && (
        <Link href={`/dashboard/biblioteca/${idDeCodigo(texto)}`} className="btn-primary min-h-[44px] px-4 inline-flex items-center">Abrir el diseño {texto.trim().toUpperCase()}</Link>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Colección">
        {COLECCIONES.filter((c) => !c.id || porColeccion[c.id]).map((c) => (
          <button key={c.id || 'todo'} type="button"
            onClick={() => elegirColeccion(c.id)}
            aria-pressed={coleccion === c.id}
            className={`whitespace-nowrap rounded-full px-3 min-h-[40px] text-sm font-semibold border transition-colors ${coleccion === c.id
              ? 'bg-mandarina-500 border-mandarina-500 text-white'
              : 'bg-gray-800 border-gray-700 text-gray-200 hover:border-gray-500'}`}>
            {c.nombre}
            {c.id && porColeccion[c.id] ? <span className="ml-1 opacity-75">{porColeccion[c.id].toLocaleString('es-EC')}</span> : null}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-end">
        <button type="button"
          onClick={() => setOrden((o) => (o === 'reciente' ? 'antiguo' : 'reciente'))}
          className="btn-secondary min-h-[40px] px-3 text-sm whitespace-nowrap"
          aria-label={`Orden: ${orden === 'reciente' ? 'más recientes primero' : 'más antiguos primero'}. Toca para invertir`}
          title="Cambiar el orden por fecha de carga">
          {orden === 'reciente' ? '⬇️ Más recientes primero' : '⬆️ Más antiguos primero'}
        </button>
      </div>

      {/* Los conteos son por colección: con el otro filtro puesto ya no cuadrarían, así que se ocultan. */}
      <div className="flex flex-col sm:flex-row gap-3">
        {(opcionesDeTipo.length > 1 || tipo) && (
          <label className="flex flex-1 min-w-0 items-center gap-2 text-sm text-gray-300">
            <span className="whitespace-nowrap">Tipo de archivo</span>
            <select className="input flex-1 min-w-0 min-h-[44px]" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option value="">Todos</option>
              {opcionesDeTipo.map(([e, n]) => <option key={e} value={e}>{e.toUpperCase()}{franquicia ? '' : ` (${n.toLocaleString('es-EC')})`}</option>)}
            </select>
          </label>
        )}
        {franquicias.length > 1 && (
          <label className="flex flex-1 min-w-0 items-center gap-2 text-sm text-gray-300">
            <span className="whitespace-nowrap">Franquicia</span>
            <select className="input flex-1 min-w-0 min-h-[44px]" value={franquicia} onChange={(e) => setFranquicia(e.target.value)}>
              <option value="">Todas</option>
              {franquicias.map(([f, n]) => <option key={f} value={f}>{f}{tipo ? '' : ` (${n})`}</option>)}
            </select>
          </label>
        )}
      </div>

      {texto.trim().length > 0 && !buscando && (
        <p className="text-xs text-gray-400">Escribe al menos {MIN_BUSQUEDA} letras para buscar.</p>
      )}
      {estado === 'cargando' && <div className="card p-6 text-center text-sm text-gray-400">Buscando…</div>}
      {estado === 'error' && (
        <div className="card p-6 text-center text-sm text-red-300" role="alert">
          No se pudo cargar la biblioteca. Revisa tu conexión y vuelve a intentar.
          <div className="mt-3"><button className="btn-secondary min-h-[44px] px-4" onClick={() => setIntento((n) => n + 1)}>Reintentar</button></div>
        </div>
      )}
      {estado === 'ok' && datos.disenos.length === 0 && (
        <div className="card p-6 text-center text-sm text-gray-400">
          {buscando ? `No hay diseños que coincidan con «${texto.trim()}»${filtrando ? ' con ese filtro' : ''}.` : filtrando ? 'No hay diseños con ese filtro.' : 'Todavía no hay diseños en la biblioteca.'}
        </div>
      )}

      {estado === 'ok' && nuevos.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-mandarina-400 mb-2">Agregado esta semana</h2>
          <Lista items={nuevos} />
        </section>
      )}
      {estado === 'ok' && resto.length > 0 && (
        <section>
          {nuevos.length > 0 && <h2 className="text-sm font-semibold text-gray-300 mb-2">Anteriores</h2>}
          <Lista items={resto} />
        </section>
      )}
      {estado === 'ok' && datos.hayMas && (
        <div className="text-center">
          <button type="button" className="btn-secondary min-h-[44px] px-6" onClick={verMas} disabled={cargandoMas}>
            {cargandoMas ? 'Cargando…' : `Ver más (van ${datos.disenos.length})`}
          </button>
        </div>
      )}
    </div>
  )
}

function Lista({ items }) {
  // Foto arriba y grande: en la biblioteca se busca A OJO, el nombre del archivo rara vez dice qué es.
  return (
    <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
      {items.map((d) => (
        <li key={d.id}>
          <Link href={`/dashboard/biblioteca/${d.id}`} className="card p-0 overflow-hidden flex flex-col h-full hover:border-gray-600 transition-colors">
            <div className="aspect-square bg-[#f8f6f2] flex items-center justify-center overflow-hidden text-5xl">
              {d.muestra_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={d.muestra_url} alt={d.nombre} loading="lazy" className="w-full h-full object-contain p-2" />
                : <span aria-hidden="true">{iconoExt(d.archivo?.ext)}</span>}
            </div>
            <div className="p-2.5 min-w-0">
              <div className="text-white font-semibold text-sm truncate" title={d.nombre}>{d.nombre}</div>
              {(d.franquicia || d.personaje) && (
                <div className="text-xs text-mandarina-300 truncate">{[d.franquicia, d.personaje].filter(Boolean).join(' · ')}</div>
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                {d.archivo?.ext && <span className="text-[11px] uppercase font-semibold bg-gray-700 text-gray-100 rounded px-1.5 py-0.5">{d.archivo.ext}</span>}
                {d.archivos > 1 && <span className="text-xs text-gray-400">{d.archivos} archivos</span>}
                {d.archivos <= 1 && d.archivo?.bytes != null && <span className="text-xs text-gray-400">{pesoLegible(d.archivo.bytes)}</span>}
                {d.variantes > 0 && <span className="text-xs text-gray-400">{d.variantes} {d.variantes === 1 ? 'variante' : 'variantes'}</span>}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
