'use client'
import { useState } from 'react'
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
export const ETIQUETAS_PAGO = { PAGADO: 'Pagado', ABONO: 'Abono', PENDIENTE: 'Pendiente' }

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

// Al escribir el año con el teclado, Chrome dispara onChange con «0002-11-05»,
// «0020-11-05»… Solo se manda una fecha con año de 4 cifras desde 2000. Los
// campos NO son controlados (defaultValue + key): así React no pisa lo que se
// está escribiendo con el período viejo, y se renuevan cuando la base confirma.
const fechaCompleta = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '') && Number(v.slice(0, 4)) >= 2000

const pastilla = 'text-xs bg-gray-800 hover:bg-gray-700 text-white rounded-full px-3 py-1.5 min-h-[32px] flex items-center gap-1.5 transition-colors'

/**
 * @param {{ filtro: object, periodo: {desde:string,hasta:string}, opciones: object,
 *           hoy: string, onCambiar: (f: object) => void }} props
 *   `filtro` = lo que pidió la pantalla; `periodo` = lo que la BASE confirma que
 *   aplicó (es lo que se pinta: si se pidió basura, cae al mes en curso).
 */
export default function BarraFiltrosInicio({ filtro, periodo, opciones, hoy, onCambiar, sinVendedor = false }) {
  const a = atajos(hoy)
  // Solo en el celular: ahí la barra fija tapaba un tercio de la pantalla.
  const [abierto, setAbierto] = useState(false)
  // Con MI_TABLERO el vendedor lo fija el servidor: un selector que no hace
  // nada (o que ofrece nombres ajenos) sobra.
  const listas = sinVendedor ? LISTAS.filter((l) => l.clave !== 'vendedor') : LISTAS
  // Las fechas viajan SIEMPRE en pareja: mandar solo `desde` con el `hasta`
  // viejo puede dejar un rango al revés, y la base lo tiraría al mes en curso
  // sin que se entienda por qué. Si quedan cruzadas, se igualan.
  const cambiar = (parcial) => {
    // Si hay un período pedido que la base aún no confirma, se parte de ESE:
    // si no, un segundo toque rápido deshace el primero.
    const f = { ...filtro, desde: filtro.desde ?? periodo.desde, hasta: filtro.hasta ?? periodo.hasta, ...parcial }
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

  const activos = listas.filter((l) => filtro[l.clave])
  const periodoDeEntrada = esAtajo('mes')

  return (
    // En el celular se pega DEBAJO de la cabecera fija; con top-0 quedaba tapada por ella.
    <div className="sticky top-[var(--alto-cabecera-movil)] md:top-0 z-20 bg-gray-950/95 backdrop-blur border-b border-gray-800 -mx-4 px-4 py-2 md:py-3 mb-4">
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-controls="filtros-inicio"
        className="md:hidden w-full min-h-[44px] flex items-center justify-between gap-3 px-4 rounded-xl border border-gray-700 bg-gray-900 text-sm font-semibold text-white">
        <span><span aria-hidden="true">⚙ </span>{abierto ? 'Cerrar filtros' : `Filtros${activos.length ? ` (${activos.length})` : ''}`}</span>
        <span className="text-xs font-normal text-gray-400 truncate">{etiquetaPeriodo(periodo.desde, periodo.hasta)} <span aria-hidden="true">{abierto ? '▲' : '▼'}</span></span>
      </button>

      <div id="filtros-inicio" className={`${abierto ? 'mt-3' : 'hidden'} md:block md:mt-0`}>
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
            key={`d-${periodo.desde}`} defaultValue={periodo.desde}
            onChange={(e) => fechaCompleta(e.target.value) && cambiar({ desde: e.target.value })} />
        </label>
        <span aria-hidden="true" className="text-gray-600 text-xs">a</span>
        <label className="flex items-center gap-1 text-xs text-gray-400">
          <span className="sr-only">Hasta</span>
          <input id="tablero-hasta" type="date" className="input text-sm py-1 w-[9.5rem]" max={hoy}
            key={`h-${periodo.hasta}`} defaultValue={periodo.hasta}
            onChange={(e) => fechaCompleta(e.target.value) && cambiar({ hasta: e.target.value })} />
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
        {listas.map((l) => (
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
      </div>

      {/* Fuera del panel a propósito: plegado, son la única señal de qué se está escondiendo. */}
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
