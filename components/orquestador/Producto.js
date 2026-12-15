'use client'
// Un producto del proyecto: qué piezas van (con su arte), tallas con cantidad y nota.
import { useRef, useState } from 'react'
import { marcarArte, subirArtes } from '@/lib/artesBiblioteca'
import { arteDe, cantidadValida, NOMBRE_MARCA, sirveDeArte } from '@/lib/orquestador'
import { ACEPTA, Avance } from './ElegirDiseno'

const PIEZAS_DE = { frente: ['frente'], espalda: ['espalda'], manga: ['manga_izq', 'manga_der'], manga_izq: ['manga_izq'], manga_der: ['manga_der'] }

const BOTON = 'h-9 w-9 rounded-lg bg-gray-700 text-white text-xl font-bold leading-none hover:bg-mandarina-500 disabled:opacity-40'

/** cambiar(fn) recibe el producto actual y devuelve el nuevo. `tallas` = [{ talla, lista }]. */
export default function Producto({ n, p, archivos, tallas, cambiar, quitar, cambiarArchivos }) {
  const distintas = !!(p.artes.manga_izq || p.artes.manga_der || p.distintas)
  const marcas = ['frente', 'espalda', ...(distintas ? ['manga_izq', 'manga_der'] : ['manga'])]

  const total = Object.values(p.tallas).reduce((t, v) => t + (cantidadValida(v) || 0), 0)
  const sumar = (talla, n) => cambiar((a) => ({ ...a, tallas: { ...a.tallas, [talla]: String(Math.max(1, (cantidadValida(a.tallas[talla]) || 0) + n)) } }))

  function separar(si) {
    cambiar((a) => {
      const { manga, manga_izq, manga_der, ...artes } = a.artes
      if (si) return { ...a, distintas: true, artes: { ...artes, ...(manga ? { manga_izq: manga, manga_der: manga } : {}) } }
      const una = manga || manga_izq || manga_der
      return { ...a, distintas: false, artes: { ...artes, ...(una ? { manga: una } : {}) } }
    })
  }
  return (
    <section className="card p-4 space-y-4" aria-label={`Producto ${n}: ${p.nombre}`}>
      <div className="flex flex-wrap items-end gap-3">
        <span className="text-mandarina-400 font-display font-bold text-xl pb-2">{n}</span>
        <label className="flex-1 min-w-[12rem] text-sm text-gray-300 space-y-1"><span>Producto</span>
          <input className="input w-full min-h-[44px] font-semibold" value={p.nombre} maxLength={80} onChange={(e) => { const v = e.target.value; cambiar((a) => ({ ...a, nombre: v })) }} />
        </label>
        <label className="w-48 text-sm text-gray-300 space-y-1"><span>Pedido o nota <span className="text-gray-500">(opcional)</span></span>
          <input className="input w-full min-h-[44px]" value={p.nota || ''} maxLength={40} placeholder="Ej.: 7260" onChange={(e) => { const v = e.target.value; cambiar((a) => ({ ...a, nota: v })) }} />
        </label>
        <button type="button" className="min-h-[44px] px-3 text-sm text-gray-400 hover:text-red-300" onClick={quitar} aria-label={`Quitar ${p.nombre}`}>Quitar</button>
      </div>

      <div className={`grid gap-3 sm:grid-cols-2 ${distintas ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {marcas.map((m) => <Pieza key={m} marca={m} p={p} archivos={archivos} cambiar={cambiar} cambiarArchivos={cambiarArchivos} />)}
      </div>
      <label className="flex items-center gap-2 text-sm text-gray-300 min-h-[36px]">
        <input type="checkbox" className="h-5 w-5" checked={distintas} onChange={(e) => separar(e.target.checked)} />
        Las dos mangas son distintas
      </label>

      <fieldset>
        <legend className="text-sm text-gray-300 mb-2">Tallas y cantidad: marca la talla y pon cuántas prendas{total > 0 && <b className="text-white"> · {total} {total === 1 ? 'prenda' : 'prendas'}</b>}</legend>
        <div className="flex flex-wrap gap-2">
          {tallas.map(({ talla, lista }) => {
            const puesta = p.tallas[talla] !== undefined
            const mala = puesta && cantidadValida(p.tallas[talla]) === null
            return (
              <div key={talla} className={`flex items-center gap-2 rounded-lg border px-3 min-h-[44px] ${puesta ? 'border-mandarina-500 bg-mandarina-500/10' : 'border-gray-700'} ${lista ? '' : 'opacity-60'}`}>
                <label className="flex items-center gap-2 text-sm text-white font-semibold cursor-pointer">
                  <input type="checkbox" className="h-5 w-5" checked={puesta} disabled={!lista && !puesta}
                    onChange={(e) => {
                      const si = e.target.checked
                      cambiar((a) => {
                        const t = { ...a.tallas }
                        if (si) t[talla] = '1'
                        else delete t[talla]
                        return { ...a, tallas: t }
                      })
                    }} />
                  {talla}
                </label>
                {!lista && <span className="text-xs text-amber-300">falta medida</span>}
                {puesta && (
                  <span className="flex items-center gap-1">
                    <button type="button" className={BOTON} disabled={!(Number(p.tallas[talla]) > 1)} aria-label={`Una menos en talla ${talla}`} onClick={() => sumar(talla, -1)}>−</button>
                    <input className={`input w-14 min-h-[36px] px-1 text-center text-base font-bold ${mala ? 'border-red-500' : ''}`} inputMode="numeric" value={p.tallas[talla]}
                      aria-label={`Cantidad en talla ${talla}`} aria-invalid={mala} onFocus={(e) => e.target.select()}
                      onChange={(e) => { const v = e.target.value; cambiar((a) => ({ ...a, tallas: { ...a.tallas, [talla]: v } })) }} />
                    <button type="button" className={BOTON} aria-label={`Una más en talla ${talla}`} onClick={() => sumar(talla, 1)}>+</button>
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </fieldset>
    </section>
  )
}

function Pieza({ marca, p, archivos, cambiar, cambiarArchivos }) {
  const input = useRef(null)
  const [avance, setAvance] = useState(null)
  const [error, setError] = useState('')
  const suyas = PIEZAS_DE[marca]
  const va = suyas.every((k) => p.piezas.includes(k))
  const arte = p.artes[marca] || null
  const utiles = (archivos || []).filter(sirveDeArte)
  const md5 = arte?.md5 || utiles.find((a) => a.id === arte?.id)?.md5

  const poner = (nuevo) => cambiar((a) => {
    const artes = { ...a.artes, [marca]: nuevo }
    if (!nuevo) delete artes[marca]
    return { ...a, artes }
  })

  async function elegir(id) {
    setError('')
    const a = utiles.find((x) => x.id === id)
    poner(a ? { id: a.id, nombre: a.nombre_original, md5: a.md5 } : null)
    if (!a) return
    try { await marcarArte(archivos, a, marca); cambiarArchivos() } catch (e) { setError(`Se usa aquí, pero no quedó marcado en la Biblioteca: ${e.message}`) }
  }
  async function subir(file) {
    if (!file) return
    setError('')
    try {
      const r = await subirArtes([{ marca, file }], { disenoId: p.disenoId, onAvance: (t, v) => setAvance([t, v]) })
      poner(r.artes[marca])
      cambiarArchivos()
    } catch (e) { setError(e.message) }
    setAvance(null)
  }
  const espalda = arteDe(p, 'espalda')
  return (
    <div className={`rounded-xl border p-3 space-y-2 ${va ? (arte ? 'border-gray-600' : 'border-amber-600') : 'border-gray-800 opacity-60'}`}>
      <label className="flex items-center gap-2 text-sm font-semibold text-white min-h-[32px]">
        <input type="checkbox" className="h-5 w-5" checked={va}
          onChange={(e) => { const si = e.target.checked; cambiar((a) => ({ ...a, piezas: si ? [...new Set([...a.piezas, ...suyas])] : a.piezas.filter((k) => !suyas.includes(k)) })) }} />
        {NOMBRE_MARCA[marca]}
      </label>
      {va && <>
        <div className="h-36 rounded-lg bg-[#f8f6f2] flex items-center justify-center overflow-hidden">
          {arte ? <Foto key={md5 || arte.id} md5={md5} nombre={arte.nombre} /> : <span className="text-sm text-gray-600">Falta el arte</span>}
        </div>
        <select className="input w-full min-h-[40px] text-sm" value={arte?.id || ''} aria-label={`Arte de ${NOMBRE_MARCA[marca]}`} onChange={(e) => elegir(Number(e.target.value))}>
          <option value="">Elegir archivo…</option>
          {arte && !utiles.some((a) => a.id === arte.id) && <option value={arte.id}>{arte.nombre}</option>}
          {utiles.map((a) => <option key={a.id} value={a.id}>{a.nombre_original}</option>)}
        </select>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary min-h-[36px] px-3 text-xs" disabled={!!avance} onClick={() => input.current?.click()}>⬆️ Subir otro</button>
          {marca.startsWith('manga') && !arte && espalda && (
            <button type="button" className="btn-secondary min-h-[36px] px-3 text-xs" onClick={() => poner(espalda)}>Usar la espalda</button>
          )}
        </div>
        <input ref={input} type="file" accept={ACEPTA} className="hidden" aria-label={`Subir arte de ${NOMBRE_MARCA[marca]}`} onChange={(e) => { subir(e.target.files[0]); e.target.value = '' }} />
        {avance && <Avance texto={avance[0]} p={avance[1]} />}
        {error && <p className="text-xs text-red-300" role="alert">{error}</p>}
      </>}
    </div>
  )
}

function Foto({ md5, nombre }) {
  const [mal, setMal] = useState(!md5)
  if (mal) return <span className="text-sm text-gray-700 px-2 text-center break-all">🖼️ {nombre}</span>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/api/disenos/muestra/${md5}`} alt={nombre} className="h-full w-full object-contain p-1" onError={() => setMal(true)} />
}
