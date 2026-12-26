'use client'
import { useState, useEffect, useRef, useId } from 'react'
import { colorDeLista, coloresDeTexto, filtrarColores } from '@/lib/coloresPrenda'

/** La bolita del color; partida en franjas si son varios. */
export function BolitaColor({ colores, grande = false }) {
  const n = colores.length
  const fondo = n === 0 ? 'transparent'
    : n === 1 ? colores[0].hex
    : `linear-gradient(90deg, ${colores.map((c, i) => `${c.hex} ${(i * 100) / n}% ${((i + 1) * 100) / n}%`).join(', ')})`
  const jaspeado = n === 1 && colores[0].jaspeado
  return (
    <span aria-hidden="true"
      className={`${grande ? 'w-7 h-7' : 'w-5 h-5'} shrink-0 rounded-full border ${n ? 'border-gray-400' : 'border-dashed border-gray-500'}`}
      style={{ background: jaspeado ? `repeating-linear-gradient(115deg, rgba(0,0,0,.22) 0 1px, transparent 1px 4px), ${fondo}` : fondo }} />
  )
}

/**
 * Color de la prenda: bolita + nombre, con los colores de la página Personaliza.
 * Lo que no está en la lista ("Negro con rojo", "Según diseño") se escribe en el
 * buscador y se usa tal cual: es lo que el taller lee en la hoja.
 */
export default function SelectorColor({ id, valor, onChange }) {
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const cajaRef = useRef(null)
  const botonRef = useRef(null)
  const buscarRef = useRef(null)
  const uid = useId()

  useEffect(() => {
    if (!abierto) return
    buscarRef.current?.focus()
    const afuera = (e) => { if (!cajaRef.current?.contains(e.target)) setAbierto(false) }
    document.addEventListener('pointerdown', afuera)
    return () => document.removeEventListener('pointerdown', afuera)
  }, [abierto])

  function elegir(nombre) {
    onChange(nombre)
    cerrar()
  }
  function cerrar() {
    setAbierto(false)
    setTexto('')
    setTimeout(() => botonRef.current?.focus(), 0)
  }

  const escrito = texto.trim()
  const lista = filtrarColores(escrito)
  const elegido = colorDeLista(valor)

  return (
    <div ref={cajaRef}
      onKeyDown={e => { if (e.key === 'Escape' && abierto) { e.stopPropagation(); cerrar() } }}>
      <button ref={botonRef} type="button" id={id} aria-expanded={abierto} aria-controls={`${uid}-colores`}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
        className="input flex items-center gap-2 text-left min-h-[48px]">
        <BolitaColor colores={coloresDeTexto(valor)} />
        <span className={`flex-1 min-w-0 break-words ${valor ? '' : 'text-gray-500'}`}>{valor || 'Elige el color'}</span>
        <span className="text-gray-500 text-xs" aria-hidden="true">{abierto ? '▴' : '▾'}</span>
      </button>

      {abierto && (
        <div id={`${uid}-colores`} className="mt-2 rounded-xl border border-gray-700 bg-gray-900 p-2 space-y-2">
          <input ref={buscarRef} className="input" type="text" enterKeyHint="done" autoComplete="off" spellCheck={false}
            placeholder="Buscar o escribir otro color…" aria-label="Buscar o escribir otro color"
            value={texto} onChange={e => setTexto(e.target.value)}
            onKeyDown={e => {
              if (e.key !== 'Enter' || !escrito) return
              e.preventDefault()
              elegir(colorDeLista(escrito)?.nombre || (lista.length === 1 ? lista[0].nombre : escrito))
            }} />
          {escrito && !colorDeLista(escrito) && (
            <button type="button" onClick={() => elegir(escrito)}
              className="w-full flex items-center gap-2 px-2 min-h-[44px] rounded-lg text-sm text-left text-purple-300 border border-purple-500/50 hover:bg-purple-500/10">
              <BolitaColor colores={coloresDeTexto(escrito)} grande />
              <span className="min-w-0 break-words">Usar «{escrito}»</span>
            </button>
          )}
          <div className="grid gap-1 max-h-72 overflow-y-auto" role="group" aria-label="Colores"
            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))' }}>
            {lista.map(c => (
              <button key={c.nombre} type="button" onClick={() => elegir(c.nombre)} aria-pressed={elegido === c}
                className={`flex items-center gap-2 px-2 min-h-[44px] rounded-lg text-left text-xs transition-colors
                  ${elegido === c ? 'bg-purple-600/30 text-white ring-1 ring-purple-500' : 'text-gray-200 hover:bg-gray-800'}`}>
                <BolitaColor colores={[c]} grande />
                <span className="min-w-0 break-words">{c.nombre}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
