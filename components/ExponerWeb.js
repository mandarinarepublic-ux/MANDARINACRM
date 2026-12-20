'use client'
// «Exponer a web»: propone un diseño para el personalizador de la tienda. Proponer no publica:
// lo aprueba un administrador en /dashboard/biblioteca/vitrina.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CATEGORIAS_WEB } from '@/lib/vitrina'

const LADO = 1000
const NUEVO = { nombre: '', categoria: '', tecnica: '', ancho_cm: '', alto_cm: '', prenda_clara: false }

/** Achica la imagen y mira si de verdad no tiene fondo (las cuatro esquinas transparentes). */
async function prepararImagen(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url })
    const k = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k))
    const x = c.getContext('2d')
    x.drawImage(img, 0, 0, c.width, c.height)
    const px = x.getImageData(0, 0, c.width, c.height).data
    let vacios = 0
    for (let i = 3; i < px.length; i += 4) if (px[i] < 20) vacios++
    const webp = c.toDataURL('image/webp', 0.9)
    return { datos: webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png'), conFondo: vacios < px.length / 4 * 0.02, chica: Math.max(img.naturalWidth, img.naturalHeight) < 500 }
  } finally { URL.revokeObjectURL(url) }
}

const ESTADO = {
  CANDIDATO: ['Candidato: falta que un administrador lo apruebe', 'text-amber-300'],
  APROBADO: ['Está en la web', 'text-emerald-300'],
  RETIRADO: ['Se quitó de la web', 'text-gray-300'],
}

export default function ExponerWeb({ diseno }) {
  const [d, setD] = useState(null) // { fila, bloqueo, aviso }
  const [abierto, setAbierto] = useState(false)
  const [f, setF] = useState(NUEVO)
  const [img, setImg] = useState(null)
  const [estado, setEstado] = useState('') // '' | enviando | listo
  const [error, setError] = useState('')
  const [vez, setVez] = useState(0)

  useEffect(() => {
    let vivo = true
    fetch(`/api/disenos/${diseno.id}/vitrina`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!vivo || !j) return
      setD(j)
      const x = j.fila
      setF(x ? { nombre: x.nombre, categoria: x.categoria, tecnica: x.tecnica, ancho_cm: String(x.ancho_cm), alto_cm: String(x.alto_cm), prenda_clara: x.prenda_clara }
        : NUEVO)
    }).catch(() => {})
    return () => { vivo = false }
  }, [diseno.id, vez])

  if (!d) return null
  const pon = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function elegir(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    try { setImg(await prepararImagen(file)) } catch { setError('No se pudo leer esa imagen. Usa un PNG sin fondo.') }
  }

  async function enviar(e) {
    e.preventDefault()
    setEstado('enviando'); setError('')
    try {
      const r = await fetch(`/api/disenos/${diseno.id}/vitrina`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, imagen: img?.datos }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'No se pudo guardar. Vuelve a intentar.')
      setEstado('listo'); setAbierto(false); setImg(null); setVez((n) => n + 1)
    } catch (x) { setError(x.message); setEstado('') }
  }

  const [txt, color] = ESTADO[d.fila?.estado] || ['', '']
  return (
    <section className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-white">🌐 Exponer a web</h2>
          <p className={`text-sm mt-1 ${color || 'text-gray-400'}`}>
            {d.bloqueo || txt || 'Propón este diseño para que los clientes lo usen en el personalizador de la tienda.'}
          </p>
          {d.fila && <Link href="/dashboard/biblioteca/vitrina" className="text-sm text-mandarina-400 hover:underline inline-block min-h-[40px] leading-[40px]">Ver la vitrina web</Link>}
        </div>
        {!d.bloqueo && !abierto && (
          <button type="button" className="btn-primary min-h-[44px] px-4 text-sm" onClick={() => { setAbierto(true); setEstado('') }}>
            {d.fila ? 'Cambiar datos' : 'Exponer a web'}
          </button>
        )}
      </div>
      {estado === 'listo' && <p className="text-sm text-emerald-300 mt-2" role="status">Listo: quedó como candidato.</p>}
      {abierto && (
        <form onSubmit={enviar} className="mt-4 space-y-3">
          {d.aviso && <p className="rounded-lg border border-amber-600/50 bg-amber-500/10 p-3 text-sm text-amber-200">⚠️ {d.aviso}</p>}
          {d.fila?.estado === 'APROBADO' && <p className="text-sm text-amber-200">Al guardar, sale de la web hasta que lo aprueben de nuevo.</p>}
          <label className="block text-sm text-gray-300">Nombre que verá el cliente
            <input className="input w-full min-h-[44px] mt-1" value={f.nombre} onChange={pon('nombre')} maxLength={40} required placeholder="Ej.: Rosas en rama" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <label className="block text-sm text-gray-300">Es para
              <select className="input w-full min-h-[44px] mt-1" value={f.tecnica} onChange={pon('tecnica')} required>
                <option value="">Elige…</option><option value="BORDADO">🧵 Bordado</option><option value="DTF">🎨 DTF</option>
              </select>
            </label>
            <label className="block text-sm text-gray-300">Categoría
              <select className="input w-full min-h-[44px] mt-1" value={f.categoria} onChange={pon('categoria')} required>
                <option value="">Elige…</option>
                {CATEGORIAS_WEB.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block text-sm text-gray-300">Ancho real (cm)
              <input className="input w-full min-h-[44px] mt-1" inputMode="decimal" value={f.ancho_cm} onChange={pon('ancho_cm')} required />
            </label>
            <label className="block text-sm text-gray-300">Alto real (cm)
              <input className="input w-full min-h-[44px] mt-1" inputMode="decimal" value={f.alto_cm} onChange={pon('alto_cm')} required />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-300 min-h-[44px]">
            <input type="checkbox" className="w-5 h-5" checked={f.prenda_clara} onChange={pon('prenda_clara')} /> Se ve mejor en prenda clara
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-secondary min-h-[44px] px-4 inline-flex items-center text-sm cursor-pointer focus-within:ring-2 focus-within:ring-mandarina-400">
              {img || d.fila ? 'Cambiar imagen' : 'Subir imagen (PNG sin fondo)'}
              <input type="file" accept="image/png,image/webp" className="sr-only" onChange={elegir} />
            </label>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {img && <img src={img.datos} alt="Así se verá" className="w-24 h-24 object-contain rounded-lg bg-[#b9bec6] p-1" />}
          </div>
          {img?.conFondo && <p className="text-sm text-amber-200">⚠️ Esta imagen tiene fondo: en la prenda se verá un cuadro. Expórtala de Wilcom como PNG transparente.</p>}
          {img?.chica && <p className="text-sm text-amber-200">⚠️ La imagen es pequeña y puede verse borrosa. Lo ideal son 1000 px.</p>}
          {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary min-h-[44px] px-4 text-sm" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Guardando…' : 'Proponer para la web'}</button>
            <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm" onClick={() => { setAbierto(false); setImg(null); setError('') }}>Cancelar</button>
          </div>
        </form>
      )}
    </section>
  )
}
