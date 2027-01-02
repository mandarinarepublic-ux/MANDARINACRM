'use client'
// 🏷️ IMPRIMIR STICKERS — la tira numerada de la tienda, por la Zebra (Rodrigo, 1-ene-2027).
// Los números se apartan en la base ANTES de imprimir: dos personas nunca sacan los mismos.
// La medida se recuerda EN ESTA COMPUTADORA, igual que en IMPRIME ETIQUETAS.
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { verNumero } from '@/lib/sticker'
import { formatFechaCorta } from '@/lib/parseFecha'
import { LIMITES_TIRA, MAX_TIRA, MEDIDA_BASE, anchoHoja, htmlStickers, leerCuantos, leerRango, medidaSegura } from '@/lib/tiraStickers'

const K_MEDIDA = 'stickers_medida'
const PX_MM = 96 / 25.4
const CAMPOS = [['ancho', 'Ancho (mm)'], ['alto', 'Alto (mm)'], ['columnas', 'Cuántas a lo ancho'], ['separacion', 'Espacio entre ellas (mm)']]
const nuevaClave = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), (x) => (x % 36).toString(36)).join('')
const rango = (t) => (t.desde === t.hasta ? verNumero(t.desde) : `${verNumero(t.desde)} a ${verNumero(t.hasta)}`)

export default function StickersPage() {
  const [medida, setMedida] = useState(MEDIDA_BASE)   // lo escrito, puede estar a medias
  const [cuantos, setCuantos] = useState('100')
  const [tiras, setTiras] = useState(null)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [trabajo, setTrabajo] = useState(null)        // { html, desde, hasta } mientras se imprime
  const [ultima, setUltima] = useState(null)
  const [re, setRe] = useState({ desde: '', hasta: '' })
  const [aviso, setAviso] = useState(null)            // { desde, hasta, puestos } lo que se va a repetir
  const clave = useRef(null)
  const ocupadoRef = useRef(false)
  const marco = useRef(null)
  const m = medidaSegura(medida)

  const pedir = useCallback(async (url, body) => {
    let r
    try {
      r = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' })
    } catch { throw new Error('No hay internet. No se imprimió nada: vuelve a intentar.') }
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d.error || 'No se pudo. Vuelve a intentar.')
    return d
  }, [])
  const cargar = useCallback(() => pedir('/api/sucursal/stickers').then((d) => setTiras(d.tiras), (e) => setError(e.message)), [pedir])

  useEffect(() => {
    try { setMedida(medidaSegura(JSON.parse(localStorage.getItem(K_MEDIDA)))) } catch { /* queda la de siempre */ }
    cargar()
  }, [cargar])

  function cambiarMedida(campo, valor) {
    const x = { ...medida, [campo]: valor }
    setMedida(x)
    try { localStorage.setItem(K_MEDIDA, JSON.stringify(medidaSegura(x))) } catch { /* solo no se recuerda */ }
  }

  async function hacer(f) {
    if (ocupadoRef.current || trabajo) return
    ocupadoRef.current = true
    setOcupado(true); setError('')
    try { await f() } catch (e) { setError(e.message) } finally { ocupadoRef.current = false; setOcupado(false) }
  }
  const mandar = (r) => { setUltima(null); setTrabajo({ ...r, html: htmlStickers(r.desde, r.hasta, m) }) }

  const imprimir = () => hacer(async () => {
    const n = leerCuantos(cuantos)
    if (!n) throw new Error(`Escribe cuántos stickers, de 1 a ${MAX_TIRA}.`)
    clave.current ||= nuevaClave()   // si se corta el internet, reintentar trae los mismos números
    const r = await pedir('/api/sucursal/stickers', { accion: 'nuevos', clave: clave.current, cuantos: n })
    clave.current = null
    mandar(r)
  })
  const revisar = (a, b) => hacer(async () => {
    const r = leerRango(a, b)
    if (r.error) throw new Error(r.error)
    const { puestos } = await pedir(`/api/sucursal/stickers?desde=${r.desde}&hasta=${r.hasta}`)
    setAviso({ ...r, puestos })
  })
  const reimprimir = () => hacer(async () => {
    const r = await pedir('/api/sucursal/stickers', { accion: 'reimprimir', desde: aviso.desde, hasta: aviso.hasta })
    setAviso(null); setRe({ desde: '', hasta: '' })
    mandar(r)
  })

  async function alCargar() {
    if (!marco.current || !trabajo) return
    const { desde, hasta } = trabajo
    try {
      const doc = marco.current.contentDocument
      await doc.fonts.load('900 20px Archivo').catch(() => {})
      await doc.fonts.ready
      marco.current.contentWindow.focus()
      marco.current.contentWindow.print()   // espera hasta que cierran el cuadro de impresión
    } catch (e) { setError(`No se pudo abrir la impresión: ${e.message}`) }
    setTrabajo(null); setUltima({ desde, hasta }); cargar()
  }

  const ejemplo = (tiras?.find((t) => !t.reimpresa)?.hasta || 0) + 1
  const escala = Math.min(1.5, 300 / (anchoHoja(m) * PX_MM))
  const nada = ocupado || !!trabajo

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6">
      <Link href="/dashboard/catalogo" className="text-sm text-gray-400 inline-flex items-center min-h-[44px]">← Catálogo</Link>
      <h1 className="text-2xl font-bold text-white">🏷️ Imprimir stickers</h1>
      <p className="text-sm text-gray-400 mt-1">Cada prenda de la tienda lleva un número distinto. Salen desde el siguiente que nunca se ha impreso.</p>

      {error && <p role="alert" className="mt-3 text-sm text-red-400">⚠️ {error}</p>}
      {ultima && (
        <div role="status" className="card p-3 mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-200">
          <span className="flex-1 min-w-[200px]">Se mandaron a imprimir: <b className="whitespace-nowrap">{rango(ultima)}</b>. Esos números ya no vuelven a salir solos.</span>
          <button onClick={() => revisar(ultima.desde, ultima.hasta)} disabled={nada} className="btn-secondary min-h-[44px]">No salieron</button>
          <button onClick={() => setUltima(null)} className="btn-secondary min-h-[44px]">Listo</button>
        </div>
      )}
      {aviso && (
        <div role="alert" className="card p-4 mt-3 border-amber-500 text-sm text-amber-100 space-y-3">
          <p><b>Vas a repetir <span className="whitespace-nowrap">{rango(aviso)}</span>.</b> Hazlo solo si no salieron o se dañaron, y bota los anteriores: dos prendas no pueden llevar el mismo número.</p>
          {aviso.puestos.length > 0 && <p>Ya están en una prenda: {aviso.puestos.slice(0, 12).map(verNumero).join(', ')}{aviso.puestos.length > 12 ? ` y ${aviso.puestos.length - 12} más` : ''}.</p>}
          <div className="flex flex-wrap gap-2">
            <button onClick={reimprimir} disabled={nada} className="btn-primary min-h-[44px] px-4 disabled:opacity-50">Sí, reimprimir</button>
            <button onClick={() => setAviso(null)} className="btn-secondary min-h-[44px]">Cancelar</button>
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2 items-start">
        <section className="card p-4 space-y-3">
          <label className="text-sm text-gray-300 block">Cuántos stickers nuevos
            <input id="stk-cuantos" className="input mt-1 text-xl font-bold" inputMode="numeric" maxLength={3} value={cuantos} autoComplete="off"
              onChange={(e) => { clave.current = null; setCuantos(e.target.value) }} />
          </label>
          <button onClick={imprimir} disabled={nada} className="btn-primary w-full min-h-[48px] disabled:opacity-50">{nada ? 'Un momento…' : '🖨️ Imprimir stickers'}</button>
          <p className="text-xs text-gray-400">En el cuadro de impresión elige la ZDesigner ZD230, márgenes «Ninguno» y escala 100. La primera vez prueba con 3.</p>
        </section>

        <section className="card p-4">
          <h2 className="font-bold text-white">Así sale</h2>
          <div className="mt-2" style={{ width: anchoHoja(m) * PX_MM * escala, height: m.alto * PX_MM * escala, overflow: 'hidden', background: '#fff', maxWidth: '100%' }}>
            <iframe title="Vista previa del sticker" srcDoc={htmlStickers(ejemplo, ejemplo + m.columnas - 1, m)} tabIndex={-1}
              style={{ width: anchoHoja(m) * PX_MM, height: m.alto * PX_MM, border: 0, transform: `scale(${escala})`, transformOrigin: '0 0', maxWidth: 'none' }} />
          </div>
          <details className="mt-3">
            <summary className="text-sm text-gray-300 cursor-pointer min-h-[44px] flex items-center">Medida del rollo: {m.ancho} x {m.alto} mm, {m.columnas} a lo ancho</summary>
            <div className="grid grid-cols-2 gap-3 mt-2">
              {CAMPOS.map(([c, txt]) => (
                <label key={c} className="text-sm text-gray-300">{txt}
                  <input id={`stk-${c}`} type="number" inputMode="decimal" step={c === 'columnas' ? 1 : 0.5} min={LIMITES_TIRA[c][0]} max={LIMITES_TIRA[c][1]} className="input mt-1"
                    value={medida[c]} onChange={(e) => cambiarMedida(c, e.target.value)} onBlur={() => setMedida(medidaSegura(medida))} />
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">Se recuerda en esta computadora.</p>
          </details>
        </section>
      </div>

      <section className="card p-4 mt-4">
        <h2 className="font-bold text-white">Reimprimir</h2>
        <form className="mt-2 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); revisar(re.desde, re.hasta) }}>
          {[['desde', 'Desde'], ['hasta', 'Hasta']].map(([c, txt]) => (
            <label key={c} className="text-sm text-gray-300 flex flex-col">{txt}
              <input id={`stk-${c}`} className="input mt-1 w-32" maxLength={8} autoComplete="off" value={re[c]} placeholder="T-0001"
                onChange={(e) => { setAviso(null); setRe({ ...re, [c]: e.target.value }) }} />
            </label>
          ))}
          <button disabled={nada} className="btn-secondary min-h-[44px] disabled:opacity-50">Reimprimir estos</button>
        </form>
        {tiras?.length > 0 && (
          <ul className="mt-4 text-sm text-gray-300 divide-y divide-gray-800">
            {tiras.map((t) => <li key={t.id} className="py-2"><b className="text-white">{rango(t)}</b>{t.reimpresa ? ' · repetidos' : ''} · {formatFechaCorta(t.en)}{t.quien ? ` · ${t.quien}` : ''}</li>)}
          </ul>
        )}
      </section>

      {trabajo && (
        <iframe ref={marco} title="Stickers para imprimir" srcDoc={trabajo.html} onLoad={alCargar} aria-hidden="true" tabIndex={-1}
          style={{ position: 'fixed', left: -10000, top: 0, width: `${anchoHoja(m)}mm`, height: `${m.alto}mm`, border: 0 }} />
      )}
    </div>
  )
}
