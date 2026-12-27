// Las instrucciones del pedido para fábrica y despacho: SE IMPRIMEN en la hoja de
// despacho y en la de confección, y salen en Corte, Producción y Despacho. No van
// en la foto del cliente. Las notas internas son otra cosa: nunca se imprimen.
import { MAX_INSTRUCCIONES } from '@/lib/hojasPedido'

/** La casilla, igual en Nueva Venta y en Editar pedido. */
export function CampoInstrucciones({ id, value, onChange }) {
  return (
    <div>
      <label className="label" htmlFor={id}>Instrucciones para fábrica y despacho (opcional)</label>
      <textarea id={id} className="input resize-none" rows={2} maxLength={MAX_INSTRUCCIONES} aria-describedby={`${id}-ayuda`}
        placeholder="Ej.: empacar para regalo, van juntas en una sola funda…"
        value={value} onChange={e => onChange(e.target.value)} />
      <p id={`${id}-ayuda`} className="mt-1 text-xs text-gray-400">
        🖨️ Salen impresas para el taller y despacho. El cliente no las ve. {value.length}/{MAX_INSTRUCCIONES}
      </p>
    </div>
  )
}

/** El aviso en las bandejas del taller. No se pinta si no hay instrucciones. */
export function AvisoInstrucciones({ texto, className = '' }) {
  if (!texto) return null
  return (
    <div className={`rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200 whitespace-pre-line break-words ${className}`}>
      <span className="font-semibold">⚠️ Instrucciones: </span>{texto}
    </div>
  )
}
