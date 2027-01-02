'use client'
// «Llegó una prenda»: foto, número de sticker y datos. Hecha para el celular de la tienda.
import { useId, useRef, useState } from 'react'
import InputDinero from '@/components/InputDinero'
import { subirFoto } from '@/lib/subirImagen'
import { useTeclaEscape } from '@/lib/useTeclaEscape'
import { leerNumeros, textoStickers } from '@/lib/sticker'
import NumerosSticker from './NumerosSticker'

const TALLAS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'U']
const nuevoId = () => `SUC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const vacia = () => ({ id: nuevoId(), foto: '', nombre: '', talla: '', precio: '', color: '', tienda: 'Mandarina', numeros: [''] })

export default function LlegoPrenda({ onCerrar, onGuardada }) {
  const [f, setF] = useState(vacia)
  const [subiendo, setSubiendo] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [lista, setLista] = useState('')
  const [salir, setSalir] = useState(false)
  const guardandoRef = useRef(false)
  const uid = useId()
  const poner = (c) => { setLista(''); setF((x) => ({ ...x, ...c })) }

  const escrito = !!(f.foto || f.nombre || f.numeros.some(Boolean))
  const cerrar = () => { if (guardando || subiendo) return; if (escrito) setSalir(true); else onCerrar() }
  useTeclaEscape(true, cerrar)

  async function ponerFoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setSubiendo(true); setError('')
    try { poner({ foto: await subirFoto(file, 'sucursal') }) }
    catch (err) { setError(err.message) }
    finally { setSubiendo(false) }
  }

  async function guardar() {
    if (guardandoRef.current) return
    const { error: malo } = leerNumeros(f.numeros)
    const falta = !f.foto ? 'Falta la foto de la prenda.' : malo || (!f.nombre.trim() ? 'Falta el nombre de la prenda.'
      : !f.talla ? 'Falta la talla.' : !(Number(f.precio) > 0) ? 'Falta el precio.' : '')
    if (falta) { setError(falta); return }
    guardandoRef.current = true
    setGuardando(true); setError('')
    try {
      const { foto, ...datos } = f
      const res = await fetch('/api/sucursal/unidades', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nueva: true, ...datos, foto_url: foto }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(d.error || 'No se pudo guardar. Vuelve a intentar.')
      setLista(`${textoStickers(d.numeros)} · ${f.nombre.trim()} ya está en la tienda.`)
      setF({ ...vacia(), tienda: f.tienda })
      onGuardada?.()
    } catch (e) {
      setError(e.message === 'Failed to fetch' ? 'No hay internet. Lo escrito sigue aquí: vuelve a tocar Guardar.' : e.message)
    } finally { guardandoRef.current = false; setGuardando(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-end md:items-center justify-center md:p-4">
      <div className="bg-gray-900 rounded-t-2xl md:rounded-2xl w-full max-w-md max-h-[95dvh] overflow-y-auto overscroll-contain"
        role="dialog" aria-modal="true" aria-labelledby={`${uid}-t`}>
        <div className="sticky top-0 z-10 bg-gray-900 flex items-center justify-between p-4 border-b border-gray-800">
          <h3 id={`${uid}-t`} className="font-semibold text-white">Llegó una prenda</h3>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="text-gray-400 hover:text-white min-w-[44px] min-h-[44px] -mr-2">✕</button>
        </div>
        {salir && (
          <div className="m-4 card p-3 border-yellow-500/50 space-y-2" role="alert">
            <div className="text-sm text-white">Esta prenda no se ha guardado. ¿Salir igual?</div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setSalir(false)} className="btn-secondary flex-1 text-sm min-h-[44px]">Seguir aquí</button>
              <button type="button" onClick={onCerrar} className="flex-1 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-red-600">Salir</button>
            </div>
          </div>
        )}
        <div className="p-4 space-y-4">
          {lista && <div className="rounded-xl bg-green-500/10 border border-green-500/40 p-3 text-sm text-green-300 font-semibold" role="status">✓ {lista}</div>}

          <label className="block w-full h-44 rounded-xl border-2 border-dashed border-gray-700 overflow-hidden cursor-pointer focus-within:ring-2 focus-within:ring-mandarina-500/60">
            {f.foto
              ? <img src={f.foto} alt="Foto de la prenda. Toca para cambiarla" className="w-full h-full object-contain" />
              : <span className="w-full h-full flex flex-col items-center justify-center text-gray-300 text-sm">
                  <span className="text-3xl mb-1" aria-hidden="true">📷</span>{subiendo ? 'Subiendo la foto…' : 'Tomar la foto'}
                </span>}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={ponerFoto} disabled={subiendo || guardando} aria-label="Tomar la foto de la prenda" />
          </label>

          <NumerosSticker key={f.id} numeros={f.numeros} onCambio={(numeros) => poner({ numeros })} />

          <div>
            <label className="label" htmlFor={`${uid}-nom`}>Nombre *</label>
            <input id={`${uid}-nom`} className="input" placeholder="Hoodie Naruto" value={f.nombre} onChange={(e) => poner({ nombre: e.target.value })} />
          </div>
          <div>
            <div className="label" id={`${uid}-tal`}>Talla *</div>
            <div className="flex gap-2 flex-wrap" role="group" aria-labelledby={`${uid}-tal`}>
              {TALLAS.map((t) => (
                <button key={t} type="button" aria-pressed={f.talla === t} onClick={() => poner({ talla: t })}
                  className={`min-w-[44px] min-h-[44px] px-3 rounded-xl text-sm font-semibold border ${f.talla === t ? 'bg-green-700 border-green-500 text-white' : 'border-gray-700 text-gray-300'}`}>{t}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor={`${uid}-pre`}>Precio $ *</label>
              <InputDinero id={`${uid}-pre`} className="input" placeholder="0.00" value={f.precio} onChange={(e) => poner({ precio: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor={`${uid}-col`}>Color</label>
              <input id={`${uid}-col`} className="input" placeholder="Negro" value={f.color} onChange={(e) => poner({ color: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2" role="group" aria-label="Tienda">
            {['Mandarina', 'Indstore'].map((t) => (
              <button key={t} type="button" aria-pressed={f.tienda === t} onClick={() => poner({ tienda: t })}
                className={`flex-1 min-h-[44px] rounded-xl text-sm font-semibold border ${f.tienda === t ? 'text-white border-transparent' : 'border-gray-700 text-gray-400'}`}
                style={f.tienda === t ? { backgroundColor: t === 'Mandarina' ? '#FF6B00' : '#E91E8C' } : {}}>{t}</button>
            ))}
          </div>
        </div>
        <div className="sticky bottom-0 bg-gray-900 border-t border-gray-800 p-4 space-y-2" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          {error && <p className="text-red-400 text-sm" role="alert">{error}</p>}
          <button type="button" onClick={guardar} disabled={guardando || subiendo}
            className="w-full min-h-[52px] rounded-xl bg-green-600 text-white font-bold hover:bg-green-700 disabled:opacity-50">
            {guardando ? 'Guardando…' : subiendo ? 'Subiendo la foto…' : f.numeros.length > 1 ? `Guardar ${f.numeros.length} prendas` : 'Guardar la prenda'}
          </button>
        </div>
      </div>
    </div>
  )
}
