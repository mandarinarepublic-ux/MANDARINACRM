'use client'
import { formatoUSD } from '@/lib/dinero'
import { variacion } from '@/lib/tablero'

// Las seis tarjetas del tablero de ADMIN, cada una con su ▲▼.
//
// ☠️ Sin base no hay porcentaje: si el período anterior vale 0 (antes de junio
// de 2026 no hay pedidos en el CRM) la tarjeta dice «sin datos para comparar»,
// nunca «▲ ∞ %» ni «▲ 100 %», que se leerían como un salto real.
//
// En MODO DÍA (se tocó una barra del gráfico diario) la comparación es contra
// el día promedio del mes: «el 29 vendió un 70 % más que un día normal» dice
// más que «el 29 contra el 28».
//
// ⚠️ «Por cobrar» NO lleva flecha: el período anterior ya tuvo semanas para
// cobrarse y el actual no, así que salía «▲ en rojo» casi siempre sin que
// nadie cobrara peor. Se muestra el saldo y punto.
// ⚠️ Con «No comparar» no se compara NADA (tampoco en modo día) y no se dice
// «sin datos»: no faltan datos, es que no se pidió.

const ticket = (k) => (k && k.pedidos ? k.monto / k.pedidos : null)
const entero = (n) => Math.round(Number(n) || 0).toLocaleString('es-EC')

/**
 * @param {{ kpis: object, comparado: object|null, modoDia: boolean,
 *           promedioDia: {monto,pedidos,unidades}|null, etiquetaComparado: string }} props
 */
export default function TarjetasKpi({ kpis, comparado, modoDia, promedioDia, etiquetaComparado, noComparar = false, avisoParcial = '' }) {
  const base = noComparar ? null : modoDia
    ? (promedioDia ? { ...promedioDia, cobrado: null, porCobrar: null } : null)
    : comparado
  const contra = modoDia ? 'vs. día promedio del mes' : `vs. ${etiquetaComparado}`

  const filas = [
    { titulo: 'Monto', valor: formatoUSD(kpis.monto, { decimales: 0 }), actual: kpis.monto, antes: base?.monto, color: 'text-white' },
    { titulo: 'Pedidos', valor: entero(kpis.pedidos), actual: kpis.pedidos, antes: base?.pedidos, color: 'text-white' },
    { titulo: 'Unidades', valor: entero(kpis.unidades), actual: kpis.unidades, antes: base?.unidades, color: 'text-white' },
    { titulo: 'Ticket promedio', valor: ticket(kpis) == null ? '—' : formatoUSD(ticket(kpis), { decimales: 0 }),
      actual: ticket(kpis), antes: noComparar ? null : modoDia ? ticket(promedioDia) : ticket(comparado), color: 'text-mandarina-400' },
    { titulo: 'Cobrado', valor: formatoUSD(kpis.cobrado, { decimales: 0 }), actual: kpis.cobrado, antes: base?.cobrado, color: 'text-green-400' },
    { titulo: 'Por cobrar', valor: formatoUSD(kpis.porCobrar, { decimales: 0 }), sinFlecha: true,
      color: kpis.porCobrar > 0 ? 'text-yellow-400' : 'text-green-400' },
  ]

  return (
    <>
    {avisoParcial && !noComparar && !modoDia && (
      <p className="text-xs text-amber-300/90 mb-2">⚠️ {avisoParcial}</p>
    )}
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
      {filas.map((f) => {
        const v = f.sinFlecha || f.actual == null ? null : variacion(f.actual, f.antes ?? null)
        const bueno = v && v.sube
        return (
          <div key={f.titulo} className="card p-4">
            <div className={`text-2xl font-bold font-display tabular-nums whitespace-nowrap ${f.color}`}>{f.valor}</div>
            <div className="text-xs text-gray-500 mt-1">{f.titulo}</div>
            {v ? (
              <div className={`text-xs font-medium whitespace-nowrap ${v.pct === 0 ? 'text-gray-400' : bueno ? 'text-green-400' : 'text-red-400'}`}>
                {v.pct === 0 ? '= ' : v.sube ? '▲ ' : '▼ '}{Math.abs(v.pct)} % <span className="text-gray-600 font-normal">{contra}</span>
              </div>
            ) : (
              <div className="text-xs text-gray-600">
                {f.sinFlecha ? 'saldo de lo vendido'
                  : noComparar ? ' '
                  : modoDia && f.titulo === 'Cobrado' ? 'del día' : 'sin datos para comparar'}
              </div>
            )}
          </div>
        )
      })}
    </div>
    </>
  )
}
