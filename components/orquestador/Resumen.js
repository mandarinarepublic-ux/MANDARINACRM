'use client'
// Resumen antes de imprimir: cada mesa a escala con sus piezas, metros, corte por talla y ACEPTAR,
// que guarda un PDF por mesa en la carpeta elegida.
import { useEffect, useRef, useState } from 'react'
import { MESA, nombreMesa, NOMBRE_PIEZA, resumenCorte } from '@/lib/orquestador'
import { abrirCarpeta, abrirPdf, armarMesa, elegirCarpeta, guardadosDe, guardarPdf, puedeElegirCarpeta, recordarGuardados } from '@/lib/mesaNavegador'
import { Avance } from './ElegirDiseno'

const COLORES = ['#fbbf77', '#93c5fd', '#86efac', '#f9a8d4', '#c4b5fd', '#fde047', '#5eead4', '#fca5a5', '#d6d3d1', '#a5b4fc']

/**
 * aceptar(): guarda el acomodo en la base y devuelve las mesas ya hechas [índices].
 * anotar([índices]): guarda qué mesas ya tienen su PDF.
 */
export default function Resumen({ proyecto, productos, medidas, piezas, acomodo, avisos, hechas, aceptar, anotar, volver, alOcupar }) {
  const [corriendo, setCorriendo] = useState(false)
  const [avance, setAvance] = useState(null)
  const [carpeta, setCarpeta] = useState(null)     // permiso de la última carpeta; null = Descargas
  const [guardados, setGuardados] = useState([])   // [{ nombre, archivo }]
  const [error, setError] = useState('')
  const parar = useRef(false)
  const total = acomodo.mesas.length
  const faltan = total - hechas.length
  const corte = resumenCorte(productos, medidas)

  useEffect(() => {
    alOcupar(corriendo)
    if (!corriendo) return
    const aviso = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [corriendo, alOcupar])

  // Al volver a un proyecto ya guardado en esta computadora, sus enlaces siguen ahí.
  const yaHechas = useRef(hechas.length > 0)
  useEffect(() => {
    if (!yaHechas.current) return
    guardadosDe(proyecto.id).then((g) => { if (g) { setCarpeta(g.carpeta); setGuardados(g.archivos) } })
  }, [proyecto.id])

  const abrir = (hacer) => { setError(''); hacer().catch((e) => setError(e.message)) }

  async function empezar(deNuevo) {
    setError('')
    let destino = null
    try {
      if (puedeElegirCarpeta()) {
        destino = await elegirCarpeta()
        if (!destino) return
      }
      setCarpeta(destino)
      setCorriendo(true)
      parar.current = false
      const ya = deNuevo ? [] : await aceptar()
      const listas = [...ya]
      const archivos = ya.length ? [...guardados] : []
      setGuardados(archivos)
      const cola = acomodo.mesas.map((_, i) => i).filter((i) => !ya.includes(i))
      const arteDe = new Map(piezas.map((p) => [p.id, p.arteId]))
      const blobs = new Map()
      for (const [n, i] of cola.entries()) {
        if (parar.current) break
        const texto = `Mesa ${i + 1} de ${total}`
        setAvance([texto, n / cola.length])
        const pdf = await armarMesa(acomodo.mesas[i], piezas, blobs, (p) => setAvance([texto, (n + p * 0.95) / cola.length]))
        archivos.push(await guardarPdf(destino, nombreMesa(proyecto, i, total, acomodo.mesas[i].largo), pdf))
        setGuardados([...archivos])
        if (destino) await recordarGuardados(proyecto.id, { carpeta: destino, archivos })
        listas.push(i)
        if (!deNuevo) await anotar(listas)
        // Suelta los artes que ya no hacen falta en las mesas que siguen.
        const luego = new Set(cola.slice(n + 1).flatMap((k) => acomodo.mesas[k].piezas.map((q) => arteDe.get(q.id))))
        for (const id of blobs.keys()) if (!luego.has(id)) blobs.delete(id)
      }
      setAvance(parar.current ? null : ['Listo', 1])
    } catch (e) {
      setError(`${e.message || 'Se cortó'}. Lo ya guardado no se pierde: vuelve a dar clic y sigue con las mesas que faltan.`)
      setAvance(null)
    }
    setCorriendo(false)
  }

  return (
    <div className="space-y-4">
      <div className="card p-4 flex flex-wrap items-center gap-x-8 gap-y-3">
        {[['Mesas', total], ['Metros', (acomodo.cm / 100).toLocaleString('es-EC', { minimumFractionDigits: 1, maximumFractionDigits: 1 })], ['Prendas', corte.reduce((s, f) => s + f.prendas, 0)], ['Piezas', piezas.length]].map(([t, v]) => (
          <div key={t}><div className="text-xs text-gray-400">{t}</div><div className="text-2xl font-display font-bold text-white">{v}</div></div>
        ))}
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" className="btn-secondary min-h-[48px] px-4" disabled={corriendo} onClick={volver}>← Volver a editar</button>
          {corriendo
            ? <button type="button" className="btn-secondary min-h-[48px] px-4" onClick={() => { parar.current = true; setAvance((a) => [`${a?.[0] || ''} · se detiene al terminar esta mesa`, a?.[1]]) }}>Detener</button>
            : faltan > 0
              ? <button type="button" className="btn-primary min-h-[48px] px-6 text-base" onClick={() => empezar(false)}>{hechas.length ? `Seguir con las ${faltan} que faltan` : 'ACEPTAR y guardar PDF'}</button>
              : <button type="button" className="btn-primary min-h-[48px] px-6 text-base" onClick={() => empezar(true)}>Guardar los PDF otra vez</button>}
        </div>
      </div>

      {avisos.length > 0 && (
        <ul className="rounded-lg border border-amber-600/50 bg-amber-500/10 p-3 text-sm text-amber-200 space-y-1" role="status">{avisos.map((a) => <li key={a}>⚠️ {a}</li>)}</ul>
      )}
      {(avance || error || guardados.length > 0) && (
        <div className="card p-4 space-y-2">
          {avance && <Avance texto={avance[0]} p={avance[1]} />}
          {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
          {guardados.length > 0 && (
            <div className="text-sm text-gray-300">
              <div className="flex flex-wrap items-center gap-3 mb-1">
                <p className="font-semibold text-emerald-300">Guardados en «{carpeta?.name || 'Descargas'}»</p>
                {carpeta && <button type="button" className="btn-secondary min-h-[40px] px-4 text-sm" onClick={() => abrir(() => abrirCarpeta(carpeta))}>📂 Abrir carpeta</button>}
              </div>
              <ul>{guardados.map((g) => (
                <li key={g.nombre}>{g.archivo
                  ? <button type="button" className="min-h-[36px] text-left text-mandarina-400 underline hover:text-white" onClick={() => abrir(() => abrirPdf(g.archivo))}>📄 {g.nombre}</button>
                  : <>✓ {g.nombre}</>}</li>
              ))}</ul>
            </div>
          )}
        </div>
      )}

      <div className="card p-4 overflow-x-auto">
        <h2 className="text-sm font-semibold text-white mb-2">Corte de tela</h2>
        <table className="text-sm text-gray-200">
          <thead><tr className="text-gray-400 text-left">{['Talla', 'Prendas', 'Frentes', 'Espaldas', 'Mangas'].map((t) => <th key={t} className="pr-6 font-normal">{t}</th>)}</tr></thead>
          <tbody>{corte.map((f) => <tr key={f.talla}><td className="pr-6 font-semibold text-white">{f.talla}</td><td>{f.prendas}</td><td>{f.frente}</td><td>{f.espalda}</td><td>{f.mangas}</td></tr>)}</tbody>
        </table>
      </div>

      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 items-start">
        {acomodo.mesas.map((m, i) => <Mesa key={i} n={i + 1} mesa={m} piezas={piezas} lista={hechas.includes(i)} />)}
      </ol>
    </div>
  )
}

function Mesa({ n, mesa, piezas, lista }) {
  return (
    <li>
      <p className="text-sm text-gray-300 mb-1"><b className="text-white">Mesa {n}</b> · {MESA.ancho} × {mesa.largo} cm {lista && <span className="text-emerald-300">✓ guardada</span>}</p>
      <svg viewBox={`0 0 ${MESA.ancho} ${mesa.largo}`} className="w-full bg-white rounded" role="img" aria-label={`Mesa ${n} con ${mesa.piezas.length} piezas`}>
        {mesa.piezas.map((q) => {
          const p = piezas[q.id]
          const letras = Math.max(6, Math.floor(q.ancho / 4.1))
          const nombre = p.nombre.length > letras ? `${p.nombre.slice(0, letras - 1)}…` : p.nombre
          const cx = q.x + q.ancho / 2
          const cy = q.y + q.alto / 2
          return (
            <g key={q.id}>
              <title>{p.etiqueta}{q.girada ? ' (girada)' : ''}</title>
              <rect x={q.x} y={q.y} width={q.ancho} height={q.alto} fill={COLORES[p.producto % COLORES.length]} stroke="#374151" strokeWidth="0.6" />
              <text x={cx} textAnchor="middle" fill="#111827" fontSize="6.4">
                <tspan x={cx} y={cy - 7} fontWeight="bold">{NOMBRE_PIEZA[p.pieza]}</tspan>
                <tspan x={cx} y={cy + 2}>{nombre.toUpperCase()}</tspan>
                <tspan x={cx} y={cy + 12} fontWeight="bold" fontSize="8">{p.talla}{q.girada ? ' ↺' : ''}</tspan>
              </text>
            </g>
          )
        })}
      </svg>
    </li>
  )
}
