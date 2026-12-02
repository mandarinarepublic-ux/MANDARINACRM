'use client'
import { atajos, etiquetaPeriodo } from '@/lib/tablero'

// La barra de filtros del tablero de ADMIN del INICIO.
//
// Un solo lugar para todo lo que acota el panel: período, contra qué se
// compara, tienda, vendedor, origen, pago y ciudad. Cada filtro activo sale
// como pastilla con × (la única señal de qué se está escondiendo), y «Limpiar»
// vuelve a la entrada: el mes en curso, sin filtros.
//
// ⚠️ Las opciones de cada lista salen de los DATOS que manda la base, y cada
// lista ignora SU PROPIO filtro (ver crm.tablero_admin). Si se filtrara a sí
// misma, al elegir YAW se quedaría con YAW sola y no habría cómo saltar a otra.

export const ETIQUETAS_ORIGEN = {
  mensaje_directo: 'Mensaje directo',
  por_chat: 'Por chat',
  cliente_de_paso: 'Cliente de paso',
  tienda_web: 'Tienda web',
  digital_a_fisico: 'Digital a físico',
  sin_rastro: 'Sin rastro (no se registró)',
}
const ETIQUETAS_PAGO = { PAGADO: 'Pagado', ABONO: 'Abono', PENDIENTE: 'Pendiente' }

const LISTAS = [
  { clave: 'tienda',   campo: 'porTienda',   nombre: 'Tienda' },
  { clave: 'vendedor', campo: 'porVendedor', nombre: 'Vendedor' },
  { clave: 'origen',   campo: 'porOrigen',   nombre: 'Origen', etiquetas: ETIQUETAS_ORIGEN },
  { clave: 'pago',     campo: 'porPago',     nombre: 'Pago',   etiquetas: ETIQUETAS_PAGO },
  { clave: 'ciudad',   campo: 'porCiudad',   nombre: 'Ciudad' },
]

const ATAJOS = [
  { clave: 'hoy', texto: 'Hoy' },
  { clave: 'dias7', texto: '7 días' },
  { clave: 'mes', texto: 'Este mes' },
  { clave: 'mesAnterior', texto: 'Mes anterior' },
  { clave: 'anio', texto: 'Este año' },
]

const COMPARAR = [
  { valor: 'anterior', texto: 'Período anterior' },
  { valor: 'anio', texto: 'Mismo período del año pasado' },
  { valor: 'ninguno', texto: 'No comparar' },
]

const pastilla = 'text-xs bg-gray-800 hover:bg-gray-700 text-white rounded-full px-3 py-1.5 min-h-[32px] flex items-center gap-1.5 transition-colors'

/**
 * @param {{ filtro: object, periodo: {desde:string,hasta:string}, opciones: object,
 *           hoy: string, onCambiar: (f: object) => void }} props
 *   `filtro` = lo que pidió la pantalla; `periodo` = lo que la BASE confirma que
 *   aplicó (es lo que se pinta: si se pidió basura, cae al mes en curso).
 */
export default function BarraFiltrosInicio({ filtro, periodo, opciones, hoy, onCambiar }) {
  const a = atajos(hoy)
  // Las fechas viajan SIEMPRE en pareja: mandar solo `desde` con el `hasta`
  // viejo puede dejar un rango al revés, y la base lo tiraría al mes en curso
  // sin que se entienda por qué. Si quedan cruzadas, se igualan.
  const cambiar = (parcial) => {
    const f = { ...filtro, desde: periodo.desde, hasta: periodo.hasta, ...parcial }
    if ('desde' in parcial && f.desde > f.hasta) f.hasta = f.desde
    if ('hasta' in parcial && f.hasta < f.desde) f.desde = f.hasta
    onCambiar(f)
  }
  const esAtajo = (k) => periodo.desde === a[k].desde && periodo.hasta === a[k].hasta

  // Las opciones de una lista, de mayor a menor monto. Si la elegida no vino en
  // los datos (cero ventas en el período), se agrega igual: si desapareciera,
  // no habría cómo verla marcada en el selector.
  const opcionesDe = ({ campo, clave }) => {
    const filas = Object.entries(opciones?.[campo] || {})
      .sort((x, y) => (Number(y[1]?.monto) || 0) - (Number(x[1]?.monto) || 0))
      .map(([k]) => k)
    if (filtro[clave] && !filas.includes(filtro[clave])) filas.unshift(filtro[clave])
    return filas
  }

  const activos = LISTAS.filter((l) => filtro[l.clave])
  const periodoDeEntrada = esAtajo('mes')

  return (
    <div className="sticky top-0 z-20 bg-gray-950/95 backdrop-blur border-b border-gray-800 -mx-4 px-4 py-3 mb-4">
      <div className="flex flex-wrap items-center gap-2">
        {ATAJOS.map((t) => (
          <button key={t.clave} type="button" aria-pressed={esAtajo(t.clave)}
            onClick={() => cambiar({ desde: a[t.clave].desde, hasta: a[t.clave].hasta })}
            className={`text-xs rounded-full px-3 py-1.5 min-h-[32px] transition-colors ${esAtajo(t.clave) ? 'bg-mandarina-500/20 text-mandarina-300 ring-1 ring-mandarina-500/50' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}>
            {t.texto}
          </button>
        ))}
        <label className="flex items-center gap-1 text-xs text-gray-400">
          <span className="sr-only">Desde</span>
          <input id="tablero-desde" type="date" className="input text-sm py-1 w-[9.5rem]" max={hoy}
            value={periodo.desde} onChange={(e) => e.target.value && cambiar({ desde: e.target.value })} />
        </label>
        <span aria-hidden="true" className="text-gray-600 text-xs">a</span>
        <label className="flex items-center gap-1 text-xs text-gray-400">
          <span className="sr-only">Hasta</span>
          <input id="tablero-hasta" type="date" className="input text-sm py-1 w-[9.5rem]" max={hoy}
            value={periodo.hasta} onChange={(e) => e.target.value && cambiar({ hasta: e.target.value })} />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-2">
        <label className="text-xs text-gray-400 flex items-center gap-1.5">
          Comparar con
          <select id="tablero-comparar" className="input text-sm py-1" value={filtro.comparar || 'anterior'}
            onChange={(e) => cambiar({ comparar: e.target.value })}>
            {COMPARAR.map((c) => <option key={c.valor} value={c.valor}>{c.texto}</option>)}
          </select>
        </label>
        {LISTAS.map((l) => (
          <label key={l.clave} className="text-xs text-gray-400 flex items-center gap-1.5">
            <span className="sr-only">{l.nombre}</span>
            <select id={`tablero-${l.clave}`} className="input text-sm py-1 max-w-[11rem]"
              value={filtro[l.clave] || ''} onChange={(e) => cambiar({ [l.clave]: e.target.value || null })}>
              <option value="">{l.nombre}: todas</option>
              {opcionesDe(l).map((k) => <option key={k} value={k}>{l.etiquetas?.[k] || k}</option>)}
            </select>
          </label>
        ))}
      </div>

      {(activos.length > 0 || !periodoDeEntrada) && (
        <div className="flex flex-wrap items-center gap-2 mt-2">
          {!periodoDeEntrada && (
            <button type="button" onClick={() => cambiar({ desde: a.mes.desde, hasta: a.mes.hasta })}
              aria-label={`Quitar filtro de período: ${etiquetaPeriodo(periodo.desde, periodo.hasta)}`} className={pastilla}>
              <span aria-hidden="true">📅</span> {etiquetaPeriodo(periodo.desde, periodo.hasta)} <span aria-hidden="true" className="text-gray-500">×</span>
            </button>
          )}
          {activos.map((l) => (
            <button key={l.clave} type="button" onClick={() => cambiar({ [l.clave]: null })}
              aria-label={`Quitar filtro de ${l.nombre.toLowerCase()}: ${filtro[l.clave]}`} className={pastilla}>
              {l.nombre}: {l.etiquetas?.[filtro[l.clave]] || filtro[l.clave]} <span aria-hidden="true" className="text-gray-500">×</span>
            </button>
          ))}
          <button type="button" className="btn-secondary text-xs px-3 py-1.5"
            onClick={() => onCambiar({ desde: null, hasta: null, comparar: filtro.comparar || 'anterior', tienda: null, vendedor: null, origen: null, pago: null, ciudad: null })}>
            Limpiar
          </button>
        </div>
      )}
    </div>
  )
}
