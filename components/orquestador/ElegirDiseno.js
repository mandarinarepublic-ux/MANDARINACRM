'use client'
// Agregar un producto al proyecto: buscarlo en la Biblioteca o subirlo ahí mismo (queda en la Biblioteca).
import { useEffect, useRef, useState } from 'react'
import { fichaDe, pedirJson, subirArtes } from '@/lib/artesBiblioteca'
import { artesSugeridos, EXT_ARTE, NOMBRE_MARCA } from '@/lib/orquestador'
import { COLECCIONES_SUBIDA, ORIGENES } from '@/lib/disenos'
import { iconoExt } from '@/lib/biblioteca'

export const ACEPTA = EXT_ARTE.map((e) => `.${e}`).join(',')
const NOMBRE_COLECCION = { mandarina: 'Mandarina', dtf: 'Diseños DTF', anime: 'Anime y personajes', bordados_propios: 'Bordados propios', otras: 'Otras carpetas' }
const NOMBRE_ORIGEN = {
  propio: 'Propio (lo hicimos nosotros)', personaje: 'Personaje (no se publica en tienda)',
  cliente: 'De un cliente', marca: 'Marca / logo de empresa', tercero: 'Comprado a terceros (no revender)',
}

/** elegir({ disenoId, nombre, artes, archivos }) */
export default function ElegirDiseno({ cerrar, elegir }) {
  const [modo, setModo] = useState('buscar')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape' && !ocupado) cerrar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [cerrar, ocupado])
  return (
    <div role="dialog" aria-modal="true" aria-label="Agregar producto" className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-700 w-full max-w-4xl max-h-[90vh] rounded-2xl flex flex-col">
        <div className="flex items-center justify-between gap-2 p-4 border-b border-gray-700">
          <div className="flex gap-2" role="group" aria-label="De dónde sale el diseño">
            {[['buscar', '🔍 Buscar en la Biblioteca'], ['subir', '⬆️ Subir nuevo']].map(([id, t]) => (
              <button key={id} type="button" aria-pressed={modo === id} disabled={ocupado} onClick={() => setModo(id)}
                className={`rounded-full px-4 min-h-[40px] text-sm font-semibold border ${modo === id ? 'bg-mandarina-500 border-mandarina-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-200 hover:border-gray-500'}`}>{t}</button>
            ))}
          </div>
          <button type="button" className="btn-secondary min-h-[44px] px-4" onClick={cerrar} disabled={ocupado}>Cerrar ✕</button>
        </div>
        <div className="p-4 overflow-y-auto">
          {modo === 'buscar' ? <Buscar elegir={elegir} /> : <Subir elegir={elegir} ocupado={ocupado} setOcupado={setOcupado} />}
        </div>
      </div>
    </div>
  )
}

function Buscar({ elegir }) {
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [abriendo, setAbriendo] = useState(0)
  const seq = useRef(0)
  useEffect(() => {
    const mia = ++seq.current
    const t = setTimeout(async () => {
      try {
        const q = texto.trim()
        const j = await pedirJson(`/api/disenos?${new URLSearchParams(q.length >= 3 ? { q } : { coleccion: 'mandarina' })}`)
        if (mia === seq.current) { setLista(j.disenos || []); setError('') }
      } catch (e) { if (mia === seq.current) setError(e.message) }
    }, 300)
    return () => clearTimeout(t)
  }, [texto])

  async function abrir(d) {
    setAbriendo(d.id)
    setError('')
    try {
      const f = await fichaDe(d.id)
      elegir({ disenoId: f.id, nombre: f.nombre, artes: artesSugeridos(f.archivos), archivos: f.archivos })
    } catch (e) { setError(e.message); setAbriendo(0) }
  }
  return (
    <div className="space-y-3">
      <input className="input w-full min-h-[44px]" type="search" autoFocus value={texto} onChange={(e) => setTexto(e.target.value)}
        placeholder="Ej.: Dr. Doom, Bruja Escarlata, Deadpool" aria-label="Buscar en la Biblioteca" />
      {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
      {!lista && !error && <p className="text-sm text-gray-400">Buscando…</p>}
      {lista?.length === 0 && <p className="text-sm text-gray-400">No hay diseños con ese nombre. Puedes subirlo con «Subir nuevo».</p>}
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {(lista || []).map((d) => (
          <li key={d.id}>
            <button type="button" disabled={!!abriendo} onClick={() => abrir(d)} className="card p-0 overflow-hidden w-full text-left hover:border-mandarina-500 disabled:opacity-60">
              <span className="aspect-square bg-[#f8f6f2] flex items-center justify-center overflow-hidden text-4xl">
                {d.muestra_url
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={d.muestra_url} alt="" loading="lazy" className="w-full h-full object-contain p-1" />
                  : <span aria-hidden="true">{iconoExt(d.archivo?.ext)}</span>}
              </span>
              <span className="block p-2 text-sm text-white font-semibold truncate" title={d.nombre}>{abriendo === d.id ? 'Abriendo…' : d.nombre}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Subir({ elegir, ocupado, setOcupado }) {
  const [nombre, setNombre] = useState('')
  const [coleccion, setColeccion] = useState('mandarina')
  const [origen, setOrigen] = useState('personaje')
  const [files, setFiles] = useState({})
  const [distintas, setDistintas] = useState(false)
  const [avance, setAvance] = useState(null)
  const [error, setError] = useState('')
  const marcas = ['frente', 'espalda', ...(distintas ? ['manga_izq', 'manga_der'] : ['manga'])]
  const lista = marcas.filter((m) => files[m]).map((marca) => ({ marca, file: files[marca] }))

  async function subir() {
    setOcupado(true)
    setError('')
    try {
      const r = await subirArtes(lista, { datos: { nombre: nombre.trim(), coleccion, origen }, onAvance: (t, p) => setAvance([t, p]) })
      const f = await fichaDe(r.disenoId)
      setOcupado(false)
      elegir({ disenoId: r.disenoId, nombre: nombre.trim(), artes: r.artes, archivos: f.archivos })
    } catch (e) { setError(e.message); setAvance(null); setOcupado(false) }
  }
  return (
    <div className="space-y-4">
      <label className="block text-sm text-gray-300 space-y-1">
        <span>Nombre del diseño</span>
        <input className="input w-full min-h-[44px]" value={nombre} disabled={ocupado} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Dr. Doom" />
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        {marcas.map((m) => (
          <label key={m} className="block text-sm text-gray-300 space-y-1">
            <span>{NOMBRE_MARCA[m]} <span className="text-gray-500">(opcional)</span></span>
            <input type="file" accept={ACEPTA} disabled={ocupado} aria-label={`Arte de ${NOMBRE_MARCA[m]}`}
              className="block w-full text-sm text-gray-300 file:mr-3 file:min-h-[40px] file:px-4 file:rounded-lg file:border-0 file:bg-gray-700 file:text-white"
              onChange={(e) => setFiles((f) => ({ ...f, [m]: e.target.files[0] }))} />
          </label>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm text-gray-300 min-h-[40px]">
        <input type="checkbox" className="h-5 w-5" checked={distintas} disabled={ocupado} onChange={(e) => setDistintas(e.target.checked)} />
        Las dos mangas son distintas
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm text-gray-300 space-y-1"><span>Colección</span>
          <select className="input w-full min-h-[44px]" value={coleccion} disabled={ocupado} onChange={(e) => setColeccion(e.target.value)}>
            {COLECCIONES_SUBIDA.map((c) => <option key={c} value={c}>{NOMBRE_COLECCION[c]}</option>)}
          </select>
        </label>
        <label className="text-sm text-gray-300 space-y-1"><span>Origen</span>
          <select className="input w-full min-h-[44px]" value={origen} disabled={ocupado} onChange={(e) => setOrigen(e.target.value)}>
            {ORIGENES.map((o) => <option key={o} value={o}>{NOMBRE_ORIGEN[o]}</option>)}
          </select>
        </label>
      </div>
      {avance && <Avance texto={avance[0]} p={avance[1]} />}
      {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
      <button type="button" className="btn-primary min-h-[44px] px-5" disabled={ocupado || !nombre.trim() || !lista.length} onClick={subir}>
        {ocupado ? 'Subiendo…' : 'Guardar en la Biblioteca y agregar'}
      </button>
    </div>
  )
}

export function Avance({ texto, p }) {
  const v = Math.round(Math.min(1, p || 0) * 100)
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm text-gray-300"><span aria-live="polite">{texto}</span><span>{v}%</span></div>
      <div className="h-3 bg-gray-700 rounded overflow-hidden" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={texto}>
        <div className="h-full bg-mandarina-500 transition-[width]" style={{ width: `${v}%` }} />
      </div>
    </div>
  )
}
