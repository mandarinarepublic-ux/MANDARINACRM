'use client'
import { useState } from 'react'
import { limpiarMarcas, MARCAS, NOMBRE_MARCA } from '@/lib/orquestador'

/** Qué pieza es el archivo (opcional, 15-dic-2026): frente, espalda, mangas. Lo usa el ORQUESTADOR IA. */
export default function MarcasPieza({ archivo, puede }) {
  const [piezas, setPiezas] = useState(() => limpiarMarcas(archivo.piezas))
  const [error, setError] = useState('')
  if (!puede) return piezas.length ? <div className="text-xs text-mandarina-300 mt-1">{piezas.map((m) => NOMBRE_MARCA[m]).join(' · ')}</div> : null
  async function cambiar(m) {
    const antes = piezas
    const nuevas = limpiarMarcas(piezas.includes(m) ? piezas.filter((x) => x !== m) : [...piezas, m])
    setPiezas(nuevas)
    setError('')
    try {
      const r = await fetch(`/api/disenos/archivo/${archivo.id}/piezas`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ piezas: nuevas }) })
      if (!r.ok) throw new Error()
    } catch { setPiezas(antes); setError('No se guardó. Vuelve a intentar.') }
  }
  return (
    <div className="flex flex-wrap items-center gap-1 mt-1.5" role="group" aria-label={`Qué pieza es ${archivo.nombre_original}`}>
      {MARCAS.map((m) => (
        <button key={m} type="button" aria-pressed={piezas.includes(m)} onClick={() => cambiar(m)}
          className={`rounded-full px-2.5 min-h-[32px] text-xs border ${piezas.includes(m) ? 'bg-mandarina-500 border-mandarina-500 text-white font-semibold' : 'border-gray-700 text-gray-400 hover:border-gray-500'}`}>{NOMBRE_MARCA[m]}</button>
      ))}
      {error && <span className="text-xs text-red-300" role="alert">{error}</span>}
    </div>
  )
}
