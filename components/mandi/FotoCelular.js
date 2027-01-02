'use client'
// Pasar fotos del celular a la tablet de la tienda (/foto/[clave]).
import { useEffect, useRef, useState } from 'react'
import s from './tienda.module.css'

const LADO = 4000   // alcanza para estampar en la espalda
const OTRA = 'No pudimos abrir esa foto. Prueba con una captura de esa foto.'

/** La foto lista para subir: más liviana y en un formato que abre la tablet (HEIC pasa a JPG). */
async function preparar(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise((ok, mal) => { img.onload = ok; img.onerror = () => mal(new Error(OTRA)); img.src = url })
    const k = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight))
    // Un logo sin fondo se queda PNG: en JPG el fondo saldría negro.
    const tipo = ['image/png', 'image/webp'].includes(file.type) ? 'image/png' : 'image/jpeg'
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise((ok) => c.toBlob(ok, tipo, 0.92))
    if (!blob || blob.type !== tipo) throw new Error(OTRA)
    return blob
  } finally { URL.revokeObjectURL(url) }
}

export default function FotoCelular({ clave }) {
  const [quedan, setQuedan] = useState(null)
  const [cerrada, setCerrada] = useState('')   // venció o no existe: ya no hay nada que hacer aquí
  const [error, setError] = useState('')
  const [lleva, setLleva] = useState('')       // «Pasando foto 2 de 3…»
  const [pasadas, setPasadas] = useState(0)
  const campo = useRef(null)

  async function pedir(body) {
    let r
    try {
      r = await fetch(`/api/publico/foto/${encodeURIComponent(clave)}`, {
        cache: 'no-store', ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      })
    } catch { throw new Error('No hay conexión a internet. Intenta de nuevo.') }
    const d = await r.json().catch(() => ({ error: 'No pudimos pasar tu foto. Intenta de nuevo.' }))
    if (r.status === 404 || r.status === 410) setCerrada(d.error)
    if (!r.ok) throw new Error(d.error)
    if (d.quedan !== undefined) setQuedan(d.quedan)
    return d
  }
  useEffect(() => { pedir().catch((e) => setError(e.message)) }, [clave])   // eslint-disable-line react-hooks/exhaustive-deps

  async function pasar(ev) {
    const todas = [...ev.target.files]
    ev.target.value = ''
    const fotos = todas.slice(0, quedan)
    setError('')
    const fallas = []
    for (let i = 0; i < fotos.length; i++) {
      setLleva(fotos.length > 1 ? `Pasando foto ${i + 1} de ${fotos.length}…` : 'Pasando tu foto…')
      try {
        const blob = await preparar(fotos[i])
        const { n, url } = await pedir({ tipo: blob.type, bytes: blob.size })
        const r = await fetch(url, { method: 'PUT', body: blob }).catch(() => null)
        if (!r?.ok) throw new Error('Se cortó al pasar la foto. Intenta de nuevo.')
        await pedir({ lista: n })
        setPasadas((x) => x + 1)
      } catch (e) { fallas.push(e.message) }
    }
    // Una que falló también ocupa su lugar: se pregunta cuántas caben todavía.
    if (fallas.length) await pedir().catch(() => { /* queda el número de antes */ })
    setLleva('')
    if (todas.length > fotos.length) fallas.push(`Solo caben ${fotos.length} más.`)
    setError([...new Set(fallas)].join(' '))
  }

  return (
    <main className={s.raiz}>
      <div className={`${s.p} ${s.centro}`}>
        <img className={s.mandi} src="/icons/mandi-cuerpo.webp" alt="" width="480" height="493" />
        <h2>{cerrada ? 'Este código ya no sirve' : pasadas ? '¡Listo! Mira la tablet' : 'Pasa tu foto a la tablet'}</h2>
        {cerrada ? <p role="alert">{cerrada}</p> : (
          <>
            {pasadas > 0 && <p role="status">{pasadas === 1 ? 'Tu foto ya está en la tablet.' : `Tus ${pasadas} fotos ya están en la tablet.`}</p>}
            {error && <p className={s.error} role="alert">{error}</p>}
            <input ref={campo} type="file" autoComplete="off" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple hidden onChange={pasar} aria-label="Tus fotos" />
            {quedan === null && !error && <p role="status">Un momento…</p>}
            {quedan === null && error && <button type="button" className={s.big} onClick={() => { setError(''); pedir().catch((e) => setError(e.message)) }}>Intentar de nuevo</button>}
            {quedan > 0 && <button type="button" className={s.big} disabled={Boolean(lleva)} onClick={() => campo.current.click()}>{lleva || (pasadas ? 'Pasar otra foto' : 'Escoger mi foto')}</button>}
            {quedan === 0 && <p>Ya pasaste todas las fotos que caben.</p>}
            <p>Solo las usamos para tu prenda. Esta copia se borra en un día.</p>
          </>
        )}
      </div>
    </main>
  )
}
