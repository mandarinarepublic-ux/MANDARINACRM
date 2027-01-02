'use client'
// Un campo de número por cada prenda física. Lo usan «Llegó una prenda» y «Editar».
import { useId, useState } from 'react'
import { leerNumero, verNumero } from '@/lib/sticker'

export default function NumerosSticker({ numeros, onCambio, obligatorio = true }) {
  const [avisos, setAvisos] = useState({})     // { 147: 'El T-0147 ya lo tiene…' }
  const uid = useId()

  // Al salir del campo avisa si ya está usado; el servidor lo vuelve a mirar al guardar.
  async function revisar(texto) {
    const n = leerNumero(texto)
    if (!n) return
    try {
      const d = await (await fetch(`/api/sucursal/unidades?numero=${n}`)).json()
      setAvisos((a) => ({ ...a, [n]: d.unidad ? `El ${verNumero(n)} ya lo tiene ${d.producto.NOMBRE} talla ${d.producto.TALLA}.` : '' }))
    } catch { /* se revisa al guardar */ }
  }

  return (
    <div className="space-y-2">
      {numeros.map((n, i) => {
        const aviso = avisos[leerNumero(n)]
        return (
          <div key={i}>
            <label className="label" htmlFor={`${uid}-n${i}`}>Número del sticker{numeros.length > 1 ? ` · prenda ${i + 1}` : ''}{obligatorio ? ' *' : ''}</label>
            <div className="flex gap-2">
              <input id={`${uid}-n${i}`} className={`input text-xl font-bold tracking-widest ${aviso ? 'border-red-500' : ''}`} inputMode="numeric" autoComplete="off" maxLength={8}
                placeholder="147" value={n} aria-invalid={!!aviso || undefined} onBlur={(e) => revisar(e.target.value)}
                onChange={(e) => onCambio(numeros.map((x, k) => (k === i ? e.target.value : x)))} />
              {numeros.length > 1 && (
                <button type="button" aria-label={`Quitar la prenda ${i + 1}`} onClick={() => onCambio(numeros.filter((_, k) => k !== i))}
                  className="min-w-[44px] min-h-[44px] text-gray-400 hover:text-red-400">✕</button>
              )}
            </div>
            {aviso && <p className="text-red-400 text-xs mt-1" role="alert">{aviso} Revisa el sticker.</p>}
          </div>
        )
      })}
      <button type="button" onClick={() => onCambio([...numeros, ''])}
        className="w-full min-h-[44px] rounded-xl border border-gray-700 text-sm font-semibold text-gray-200 hover:border-gray-500">+ Agregar otra igual</button>
    </div>
  )
}
