'use client'
import { useState } from 'react'
import { formatoUSD } from '@/lib/dinero'
import { montoCorto } from '@/lib/grafico'
import { serieEvolutivo, variacion } from '@/lib/tablero'

// El evolutivo del año, mes a mes, apilado por tienda.
//
// ☠️ Los meses antes del primer pedido del CRM (18-jun-2026) NO son cero: van
//    rayados y dicen «sin datos en el CRM». Una barra en cero se lee como que no
//    se vendió nada, y eso es falso: es que no se registraba aquí.
// ☠️ El mes en curso no terminó: se marca «en curso» para que su barra corta no
//    se lea como una caída.
//
// Es el MANDO del período: tocar un mes acota todo el panel a ese mes. Por eso
// ignora el período elegido (siempre pinta el año entero).

const MEDIDAS = [
  { valor: 'monto', texto: 'Monto' },
  { valor: 'pedidos', texto: 'Pedidos' },
  { valor: 'unidades', texto: 'Unidades' },
  { valor: 'ticket', texto: 'Ticket' },
]
const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const nombreMes = (ym) => MES_CORTO[Number(String(ym).slice(5, 7)) - 1] || ym
const RAYADO = 'repeating-linear-gradient(135deg, rgba(107,114,128,.25) 0 4px, transparent 4px 8px)'

// El número encima de cada barra (2-dic-2026: siempre visible). Corto, porque
// en el celular cada mes mide ~25 px.
const numeroCorto = (medida, n) => {
  if (n == null) return ''
  if (medida === 'monto' || medida === 'ticket') return montoCorto(n)
  const v = Math.round(n)
  return v >= 1000 ? `${(Math.round(v / 100) / 10).toFixed(1).replace(/\.0$/, '').replace('.', ',')}k` : String(v)
}

const formato = (medida, n) => {
  if (n == null) return '—'
  if (medida === 'monto' || medida === 'ticket') return formatoUSD(n, { decimales: 0 })
  return Math.round(n).toLocaleString('es-EC')
}

/**
 * @param {{ evolutivo: object[], hoy: string, primerPedido: string|null,
 *           tiendas: Object<string,{label:string,color:string}>,
 *           onMes: (ym: string) => void, mesSeleccionado: string|null }} props
 */
export default function GraficoEvolutivo({ evolutivo, hoy, primerPedido, tiendas, onMes, mesSeleccionado }) {
  const [medida, setMedida] = useState('monto')
  const serie = serieEvolutivo(evolutivo, medida, hoy, primerPedido)
  const max = Math.max(1, ...serie.map((f) => f.total || 0))
  const nombresTiendas = [...new Set(serie.flatMap((f) => Object.keys(f.partes)))]
  const colorDe = (t) => tiendas?.[t]?.color || '#6B7280'
  const anio = String(serie[0]?.mes || hoy).slice(0, 4)

  if (!serie.length) return null

  return (
    <div className="card p-4 mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <h3 className="font-semibold text-white text-sm">📈 Evolutivo {anio}</h3>
        <div className="flex gap-1" role="group" aria-label="Qué medir">
          {MEDIDAS.map((m) => (
            <button key={m.valor} type="button" aria-pressed={medida === m.valor} onClick={() => setMedida(m.valor)}
              className={`text-xs rounded-full px-2.5 py-1 min-h-[28px] transition-colors ${medida === m.valor ? 'bg-mandarina-500/20 text-mandarina-300 ring-1 ring-mandarina-500/50' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
              {m.texto}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-gray-600 mb-3">Toca un mes para ver solo ese mes</p>

      <div className="flex items-end gap-1 h-40">
        {serie.map((f) => {
          const sel = mesSeleccionado === f.mes
          const futuro = f.mes > String(hoy).slice(0, 7)
          const sinDatos = f.estado === 'sin_datos'
          // Tope 84 %: arriba queda lugar para el número de la barra.
          const alto = sinDatos ? 100 : Math.max(2, ((f.total || 0) / max) * 84)
          const numeroBarra = (x) => (x.estado === 'sin_datos' || !x.total ? '' : numeroCorto(medida, x.total))
          const resumen = sinDatos
            ? `${nombreMes(f.mes)}: ${futuro ? 'todavía no llega' : 'sin datos en el CRM'}`
            : `${nombreMes(f.mes)}: ${formato(medida, f.total)}${f.estado === 'en_curso' ? ' (en curso)' : ''}`
          return (
            <button key={f.mes} type="button" disabled={sinDatos} aria-pressed={sel} aria-label={resumen} title={resumen}
              onClick={() => onMes(f.mes)}
              className={`flex-1 h-full flex flex-col justify-end rounded-t-md transition-colors ${sinDatos ? 'cursor-default' : 'hover:bg-gray-800/40'} ${sel ? 'ring-1 ring-mandarina-500/60 bg-mandarina-500/10' : ''}`}>
              {numeroBarra(f) && (
                <span aria-hidden="true" className="block text-center text-[10px] leading-tight text-gray-300 tabular-nums whitespace-nowrap mb-0.5">
                  {numeroBarra(f)}
                </span>
              )}
              {sinDatos ? (
                <div className="w-full rounded-t-md" style={{ height: `${alto}%`, backgroundImage: futuro ? 'none' : RAYADO }} />
              ) : medida === 'ticket' || !nombresTiendas.length ? (
                <div className={`w-full rounded-t-md bg-mandarina-500 ${f.estado === 'en_curso' ? 'opacity-60' : ''}`} style={{ height: `${alto}%` }} />
              ) : (
                <div className={`w-full flex flex-col-reverse rounded-t-md overflow-hidden ${f.estado === 'en_curso' ? 'opacity-60' : ''}`} style={{ height: `${alto}%` }}>
                  {nombresTiendas.map((t) => (
                    <div key={t} style={{ height: `${f.total ? ((f.partes[t] || 0) / f.total) * 100 : 0}%`, backgroundColor: colorDe(t) }} />
                  ))}
                </div>
              )}
            </button>
          )
        })}
      </div>
      <div className="flex gap-1 mt-1">
        {serie.map((f) => (
          <div key={f.mes} className={`flex-1 text-center text-[10px] ${mesSeleccionado === f.mes ? 'text-mandarina-400 font-bold' : 'text-gray-500'}`}>
            {nombreMes(f.mes)}
            {f.estado === 'en_curso' && <div className="text-[9px] text-gray-600">en curso</div>}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 mt-3 text-xs text-gray-400">
        {medida !== 'ticket' && nombresTiendas.map((t) => (
          <span key={t} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: colorDe(t) }} />
            {tiendas?.[t]?.label || t}
          </span>
        ))}
        {serie.some((f) => f.estado === 'sin_datos' && f.mes <= String(hoy).slice(0, 7)) && (
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm" style={{ backgroundImage: RAYADO }} />
            sin datos en el CRM (empezó el {primerPedido ? primerPedido.split('-').reverse().join('/') : '—'})
          </span>
        )}
      </div>

      <details className="mt-3">
        <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-200">Ver la tabla mes a mes</summary>
        <div className="overflow-x-auto mt-2">
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-gray-500 text-left">
                <th className="py-1 pr-2 font-normal">Mes</th>
                <th className="py-1 pr-2 font-normal text-right">Monto</th>
                <th className="py-1 pr-2 font-normal text-right">Pedidos</th>
                <th className="py-1 pr-2 font-normal text-right">Unidades</th>
                <th className="py-1 pr-2 font-normal text-right">Ticket</th>
                <th className="py-1 font-normal text-right">vs. mes anterior</th>
              </tr>
            </thead>
            <tbody>
              {(evolutivo || []).map((f, i) => {
                const estado = serie[i]?.estado
                if (estado === 'sin_datos') return null
                const antes = i > 0 && serie[i - 1]?.estado !== 'sin_datos' ? evolutivo[i - 1] : null
                const v = antes ? variacion(Number(f.monto) || 0, Number(antes.monto) || 0) : null
                return (
                  <tr key={f.mes} className="border-t border-gray-800 text-gray-300">
                    <td className="py-1 pr-2">{nombreMes(f.mes)}{estado === 'en_curso' ? ' (en curso)' : ''}</td>
                    <td className="py-1 pr-2 text-right">{formato('monto', f.monto)}</td>
                    <td className="py-1 pr-2 text-right">{formato('pedidos', f.pedidos)}</td>
                    <td className="py-1 pr-2 text-right">{formato('unidades', f.unidades)}</td>
                    <td className="py-1 pr-2 text-right">{formato('ticket', Number(f.pedidos) ? f.monto / f.pedidos : null)}</td>
                    <td className={`py-1 text-right ${!v ? 'text-gray-600' : v.sube ? 'text-green-400' : 'text-red-400'}`}>
                      {v ? `${v.sube && v.pct > 0 ? '▲' : v.pct < 0 ? '▼' : '='} ${Math.abs(v.pct)} %` : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
