'use client'
// Zona de subida de un archivo de diseño: un gesto (tocar o soltar), con huella,
// progreso, reintento y la opción «solo esta prenda» cuando el diseño aplica a varias.
import { useRef, useState } from 'react'
import { subirDiseno, pesoLegible, validarArchivo } from '../../lib/subirDiseno.js'

export default function ZonaSubida({ texto = 'Toca para subir el archivo final', onListo, contexto = {}, aplicaA = 1 }) {
  const inputRef = useRef(null)
  const archivoRef = useRef(null) // el archivo elegido, para Reintentar sin volver a pedirlo
  const [fase, setFase] = useState(null) // null | 'huella' | 'subiendo' | 'confirmando'
  const [progreso, setProgreso] = useState(0)
  const [error, setError] = useState('')
  const [soloEsta, setSoloEsta] = useState(false)
  const [arrastrando, setArrastrando] = useState(false)

  const ocupado = fase !== null

  async function iniciar(file) {
    if (!file) return
    archivoRef.current = file
    setError('')
    const invalido = validarArchivo(file)
    if (invalido) { setError(invalido); return }
    setFase('huella'); setProgreso(0)
    try {
      const r = await subirDiseno(file, {
        ...contexto,
        soloEsta: soloEsta || undefined,
        onFase: (f, p) => { setFase(f); setProgreso(p) },
      })
      archivoRef.current = null
      onListo?.(r)
    } catch (e) {
      setError(e.message || 'No se pudo subir el archivo')
    } finally {
      setFase(null)
    }
  }

  function elegir(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // permite elegir el mismo archivo otra vez
    iniciar(file)
  }

  function soltar(e) {
    e.preventDefault()
    setArrastrando(false)
    if (!ocupado) iniciar(e.dataTransfer?.files?.[0])
  }

  const pct = Math.round(progreso * 100)
  const peso = archivoRef.current ? pesoLegible(archivoRef.current.size) : ''
  const etiqueta =
    fase === 'huella' ? `Leyendo archivo… ${pct} %`
    : fase === 'subiendo' ? `Subiendo… ${pct} % de ${peso}`
    : fase === 'confirmando' ? 'Comprobando…'
    : texto

  return (
    <div>
      {aplicaA > 1 && !ocupado && (
        <div className="text-xs text-gray-300 mb-1">
          {soloEsta ? 'Solo esta prenda' : `Aplica a ${aplicaA} prendas`}
          {' · '}
          <button type="button" onClick={() => setSoloEsta(v => !v)}
            className="text-blue-400 hover:underline min-h-[40px]">
            {soloEsta ? `Aplicar a las ${aplicaA}` : 'solo esta'}
          </button>
        </div>
      )}
      <input ref={inputRef} type="file" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={elegir} />
      <button type="button" aria-label={texto} disabled={ocupado}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); if (!ocupado) setArrastrando(true) }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={soltar}
        // Tiene que LEERSE como botón: gris punteado sobre fondo gris no se veía (Rodrigo, 2-dic).
        className={`w-full min-h-[56px] flex flex-col items-start justify-center gap-2 border-2 border-dashed rounded-xl p-3 text-left text-sm font-semibold text-white transition-colors
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mandarina-500
          ${arrastrando ? 'border-mandarina-500 bg-mandarina-500/20' : 'border-mandarina-500/70 bg-mandarina-500/10 hover:bg-mandarina-500/20 hover:border-mandarina-500'}
          ${ocupado ? 'opacity-80 cursor-wait' : ''}`}>
        <span role="status">{ocupado ? etiqueta : `📤 ${etiqueta}`}</span>
        {ocupado && fase !== 'confirmando' && (
          <span role="progressbar" aria-label={etiqueta} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
            className="block w-full h-1.5 rounded bg-gray-700 overflow-hidden">
            <span className="block h-full bg-mandarina-500" style={{ width: `${pct}%` }} />
          </span>
        )}
      </button>
      {error && (
        <div className="text-red-400 text-xs mt-1 flex items-center gap-2 flex-wrap" role="alert">
          <span>⚠️ {error}</span>
          {archivoRef.current && !validarArchivo(archivoRef.current) && (
            <button type="button" onClick={() => iniciar(archivoRef.current)}
              className="underline min-h-[40px]">Reintentar</button>
          )}
        </div>
      )}
    </div>
  )
}
