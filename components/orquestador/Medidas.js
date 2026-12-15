'use client'
// Medidas de las piezas por talla. Todos las ven; solo ADMIN las cambia (cambian lo que se imprime).
import { useState } from 'react'
import { mandarJson } from '@/lib/artesBiblioteca'
import { validarMedida } from '@/lib/orquestador'

const CAMPOS = [['cuerpo_ancho', 'Cuerpo ancho'], ['cuerpo_alto', 'Cuerpo alto'], ['manga_ancho', 'Manga ancho'], ['manga_alto', 'Manga alto']]

/** `filas` = las guardadas más las que faltan (sin medidas). guardada(medida) avisa el cambio. */
export default function Medidas({ filas, admin, guardada }) {
  const [nueva, setNueva] = useState('')
  const [extra, setExtra] = useState([])
  const todas = [...filas, ...extra.filter((e) => !filas.some((f) => f.talla === e.talla))]
  return (
    <div className="card p-4 space-y-3">
      <div>
        <h2 className="text-sm font-semibold text-white">Medidas por talla (cm)</h2>
        <p className="text-xs text-gray-400">Es el tamaño de la pieza que se imprime, no el de la prenda terminada. {admin ? 'Los proyectos ya aceptados conservan sus medidas.' : 'Solo ADMIN las cambia.'}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="text-sm text-gray-200">
          <thead><tr className="text-left text-gray-400"><th className="pr-4 font-normal">Talla</th>{CAMPOS.map(([k, t]) => <th key={k} className="pr-2 font-normal">{t}</th>)}<th /></tr></thead>
          <tbody>{todas.map((f) => <Fila key={`${f.talla}${f.cuerpo_ancho ?? ''}`} f={f} admin={admin} guardada={guardada} />)}</tbody>
        </table>
      </div>
      {admin && (
        <form className="flex gap-2" onSubmit={(e) => {
          e.preventDefault()
          const talla = nueva.replace(/\s+/g, ' ').trim().toUpperCase()
          if (talla && !todas.some((f) => f.talla === talla)) setExtra((x) => [...x, { talla, orden: 500 + x.length }])
          setNueva('')
        }}>
          <input className="input min-h-[40px] w-40" value={nueva} maxLength={30} placeholder="Otra talla" aria-label="Nombre de otra talla" onChange={(e) => setNueva(e.target.value)} />
          <button type="submit" className="btn-secondary min-h-[40px] px-4 text-sm">Agregar talla</button>
        </form>
      )}
    </div>
  )
}

function Fila({ f, admin, guardada }) {
  const [v, setV] = useState(() => Object.fromEntries(CAMPOS.map(([k]) => [k, f[k] ?? ''])))
  const [estado, setEstado] = useState('')
  const cambio = CAMPOS.some(([k]) => String(v[k]) !== String(f[k] ?? ''))
  async function guardar() {
    const m = { talla: f.talla, orden: f.orden, ...Object.fromEntries(CAMPOS.map(([k]) => [k, Number(String(v[k]).replace(',', '.'))])) }
    const mal = validarMedida(m)
    if (mal) return setEstado(mal)
    setEstado('Guardando…')
    try { guardada((await mandarJson('/api/orquestador/medidas', 'PUT', m)).medida); setEstado('') } catch (e) { setEstado(e.message) }
  }
  return (
    <tr>
      <td className="pr-4 font-semibold text-white whitespace-nowrap">{f.talla}</td>
      {CAMPOS.map(([k, t]) => (
        <td key={k} className="pr-2 py-1">
          {admin
            ? <input className="input w-20 min-h-[36px] text-center" inputMode="decimal" value={v[k]} aria-label={`${t} ${f.talla}`} onChange={(e) => { const x = e.target.value; setV((a) => ({ ...a, [k]: x })) }} />
            : (f[k] ?? '—')}
        </td>
      ))}
      <td className="text-xs text-amber-300">
        {admin && cambio && <button type="button" className="btn-primary min-h-[36px] px-3 text-xs mr-2" onClick={guardar}>Guardar</button>}
        {estado || (f.cuerpo_ancho == null && !cambio ? 'falta medida' : '')}
      </td>
    </tr>
  )
}
