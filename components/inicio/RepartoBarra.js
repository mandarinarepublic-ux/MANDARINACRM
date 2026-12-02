'use client'
import { formatoUSD } from '@/lib/dinero'

// Una barra apilada al 100 % con su leyenda: cómo se reparte el monto del
// período entre tiendas, orígenes, etc. Tocar un segmento (o su leyenda)
// aplica ese filtro; volver a tocarlo lo quita.
//
// ⚠️ Lo que no tiene etiqueta NO se esconde: `sin_rastro` (pedidos sin origen
// registrado, ~32 % en nov-2026) se pinta en gris con su nombre. Esconderlo
// haría que los demás orígenes parezcan sumar el 100 %.

const GRIS = '#6B7280'

/**
 * @param {{ titulo: string, mapa: Object<string,{monto:number,pedidos:number}>,
 *           colores?: Object<string,string>, etiquetas?: Object<string,string>,
 *           onElegir: (clave: string) => void, seleccionada: string|null }} props
 */
export default function RepartoBarra({ titulo, mapa, colores = {}, etiquetas = {}, onElegir, seleccionada }) {
  const filas = Object.entries(mapa || {})
    .map(([clave, v]) => ({ clave, monto: Number(v?.monto) || 0, pedidos: Number(v?.pedidos) || 0 }))
    .filter((f) => f.monto > 0 || f.clave === seleccionada)
    .sort((a, b) => b.monto - a.monto)
  const total = filas.reduce((t, f) => t + f.monto, 0)
  const nombre = (k) => (k === 'sin_rastro' ? 'Sin rastro (no se registró)' : etiquetas[k] || k)
  const color = (k, i) => (k === 'sin_rastro' || k.startsWith('(sin') ? GRIS : colores[k] || PALETA[i % PALETA.length])

  return (
    <div className="card p-4">
      <h3 className="font-semibold text-white text-sm mb-3">{titulo}</h3>
      {!filas.length ? (
        <p className="text-xs text-gray-600">Sin ventas en este período</p>
      ) : (
        <>
          <div className="flex h-4 rounded-full overflow-hidden bg-gray-800 mb-3">
            {filas.map((f, i) => (
              <div key={f.clave} title={`${nombre(f.clave)}: ${Math.round((f.monto / (total || 1)) * 100)} %`}
                className={seleccionada && seleccionada !== f.clave ? 'opacity-40' : ''}
                style={{ width: `${(f.monto / (total || 1)) * 100}%`, backgroundColor: color(f.clave, i) }} />
            ))}
          </div>
          <div className="space-y-1">
            {filas.map((f, i) => {
              const sel = seleccionada === f.clave
              return (
                <button key={f.clave} type="button" aria-pressed={sel} onClick={() => onElegir(f.clave)}
                  className={`w-full flex items-center gap-2 text-xs px-2 py-1.5 -mx-2 rounded-lg transition-colors ${sel ? 'bg-mandarina-500/10 ring-1 ring-mandarina-500/40' : 'hover:bg-gray-800/50'}`}>
                  <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: color(f.clave, i) }} />
                  <span className={`flex-1 text-left truncate ${sel ? 'text-mandarina-400 font-medium' : 'text-gray-400'}`}>{nombre(f.clave)}</span>
                  <span className="text-gray-500 tabular-nums">{Math.round((f.monto / (total || 1)) * 100)} %</span>
                  <span className="text-white tabular-nums w-20 text-right">{formatoUSD(f.monto, { decimales: 0 })}</span>
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

// Para claves sin color propio (orígenes): tonos que se distinguen entre sí y
// del gris reservado para «sin rastro».
const PALETA = ['#FF6B00', '#3B82F6', '#10B981', '#E91E8C', '#F59E0B', '#8B5CF6', '#14B8A6']
