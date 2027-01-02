'use client'
// Los números de una prenda, dentro de su ficha en CATÁLOGO › Sucursal.
import { useCallback, useEffect, useRef, useState } from 'react'
import { verNumero } from '@/lib/sticker'
import { ESTADO_UNIDAD } from './ResultadoSticker'

const PREGUNTA = {
  corregir: { texto: 'El número correcto', boton: 'Corregir', numero: true },
  baja: { texto: '¿Por qué sale del inventario?', boton: 'Dar de baja' },
  cambiar: { texto: 'El número que sí se entregó', boton: 'Cambiar', numero: true },
}

export default function FichaStickers({ prendaId, puede, onCambio }) {
  const [unidades, setUnidades] = useState(null)
  const [abierta, setAbierta] = useState(null)   // { numero, accion }
  const [valor, setValor] = useState('')
  const [otra, setOtra] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const ocupado = useRef(false)

  const cargar = useCallback(async () => {
    try {
      const r = await fetch(`/api/sucursal/unidades?prenda=${encodeURIComponent(prendaId)}`)
      if (!r.ok) throw new Error()
      setUnidades((await r.json()).unidades)
    } catch { setError('No se pudieron cargar los números.'); setUnidades((u) => u || []) }
  }, [prendaId])
  useEffect(() => { cargar() }, [cargar])

  async function enviar(method, body) {
    if (ocupado.current) return
    ocupado.current = true
    setGuardando(true); setError('')
    try {
      const r = await fetch('/api/sucursal/unidades', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'No se pudo guardar.')
      setAbierta(null); setValor(''); setOtra('')
      await cargar(); onCambio?.()
    } catch (e) { setError(e.message === 'Failed to fetch' ? 'No hay internet. Vuelve a intentar.' : e.message) }
    finally { ocupado.current = false; setGuardando(false) }
  }
  const abrir = (numero, accion) => { setAbierta({ numero, accion }); setValor(''); setError('') }
  const boton = 'text-xs text-gray-300 underline px-2 min-h-[40px]'

  return (
    <div className="space-y-2">
      <div className="text-xs text-gray-400">Números de sticker</div>
      {!unidades ? <div className="text-sm text-gray-500" role="status">Cargando…</div> : (
        <ul className="divide-y divide-gray-800 max-h-64 overflow-y-auto">
          {unidades.map((u) => (
            <li key={u.numero} className="py-2">
              <div className="flex flex-wrap items-center gap-x-3">
                <span className="font-mono font-bold text-white">{verNumero(u.numero)}</span>
                <span className={`text-xs font-semibold ${ESTADO_UNIDAD[u.estado]?.color}`}>{ESTADO_UNIDAD[u.estado]?.texto}{u.estado === 'BAJA' && u.motivo ? `: ${u.motivo}` : ''}</span>
                {u.pedido_id && <a className="text-xs text-mandarina-400 underline" href={`/dashboard/pedido/${u.pedido_id}`}>{u.pedido_id}</a>}
                {puede && <span className="ml-auto">
                  {u.estado === 'DISPONIBLE' && <>
                    <button type="button" className={boton} onClick={() => abrir(u.numero, 'corregir')}>Corregir</button>
                    <button type="button" className={boton} onClick={() => abrir(u.numero, 'baja')}>Dar de baja</button>
                  </>}
                  {u.estado === 'VENDIDA' && <button type="button" className={boton} onClick={() => abrir(u.numero, 'cambiar')}>Se entregó otra igual</button>}
                </span>}
              </div>
              {abierta?.numero === u.numero && (
                <div className="flex gap-2 mt-2">
                  <input className="input text-sm" autoFocus aria-label={PREGUNTA[abierta.accion].texto} placeholder={PREGUNTA[abierta.accion].texto}
                    inputMode={PREGUNTA[abierta.accion].numero ? 'numeric' : undefined} value={valor} onChange={(e) => setValor(e.target.value)} />
                  <button type="button" disabled={guardando || !valor.trim()} className="px-3 min-h-[44px] rounded-xl bg-green-700 text-white text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
                    onClick={() => enviar('PATCH', { accion: abierta.accion, numero: u.numero, [abierta.accion === 'baja' ? 'motivo' : 'nuevo']: valor })}>{PREGUNTA[abierta.accion].boton}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {puede && (
        <div className="flex gap-2">
          <input className="input text-sm" inputMode="numeric" maxLength={8} aria-label="Número de otra prenda igual" placeholder="Llegó otra igual: su número" value={otra} onChange={(e) => setOtra(e.target.value)} />
          <button type="button" disabled={guardando || !otra.trim()} onClick={() => enviar('POST', { id: prendaId, numeros: [otra] })}
            className="px-3 min-h-[44px] rounded-xl bg-green-700 text-white text-sm font-semibold disabled:opacity-50">Sumar</button>
        </div>
      )}
      {error && <p className="text-red-400 text-sm" role="alert">{error}</p>}
    </div>
  )
}
