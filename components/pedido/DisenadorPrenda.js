'use client'
import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { subirFoto, subirArchivo } from '@/lib/subirImagen'

// El personalizador de IND a pantalla completa (public/disenador). Va en marco
// propio: su CSS y su código no tocan el CRM. Al tocar «Usar este diseño» sube las
// fotos por vista y las imágenes ORIGINALES, y entrega todo con `onUsar`.
//
// Queda montado y escondido entre una abertura y otra: así se sigue editando.
// El que lo usa cambia la `key` al agregar la prenda, para empezar de cero.

const LLAVES = ['crm_disenador_v1', 'crm_disenador_v1_j']
function borrarGuardado() {
  // Lo que el diseñador guarda solo: sin esto, el diseño de un cliente aparecía en la venta siguiente.
  try { LLAVES.forEach(k => sessionStorage.removeItem(k)) } catch { /* sin almacenamiento */ }
}

export default function DisenadorPrenda({ familia, abierto, onCerrar, onUsar }) {
  const [familias, setFamilias] = useState([])
  const [listas, setListas] = useState({})
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')
  const marcos = useRef({})
  const subidas = useRef(new Map())   // la misma imagen no se sube dos veces al reeditar
  const cerrarRef = useRef(null)
  const vivo = useRef(true)
  const props = useRef({})
  props.current = { familia, abierto, onCerrar, onUsar, subiendo }

  useEffect(() => {
    vivo.current = true
    borrarGuardado()
    return () => { vivo.current = false; borrarGuardado() }
  }, [])
  useEffect(() => {
    if (abierto && familia) setFamilias(f => (f.includes(familia) ? f : [...f, familia]))
  }, [abierto, familia])

  function sinUsar() {
    try { return !!marcos.current[props.current.familia]?.contentWindow?.crmSinUsar?.() } catch { return false }
  }

  // El botón «atrás» del celular cierra el diseñador, no la venta.
  useEffect(() => {
    if (!abierto) return
    const antes = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    window.history.pushState({ ...window.history.state, disenador: true }, '')
    let porAtras = false
    const atras = () => { porAtras = true; props.current.onCerrar(sinUsar()) }
    const tecla = (e) => { if (e.key === 'Escape' && !props.current.subiendo) props.current.onCerrar(sinUsar()) }
    window.addEventListener('popstate', atras)
    window.addEventListener('keydown', tecla)
    cerrarRef.current?.focus()
    return () => {
      document.documentElement.style.overflow = antes
      window.removeEventListener('popstate', atras)
      window.removeEventListener('keydown', tecla)
      if (!porAtras && window.history.state?.disenador) window.history.back()
    }
  }, [abierto])

  useEffect(() => {
    async function subirOriginal({ archivo, nombre, lados }) {
      const clave = [nombre, archivo.size, archivo.lastModified, archivo.type].join('|')
      if (!subidas.current.has(clave)) {
        // El lado va en el nombre: así se reconoce el archivo ya bajado.
        const f = new File([archivo], `${lados.join('-')}-${nombre}`, { type: archivo.type })
        subidas.current.set(clave, await subirArchivo(f, 'diseno'))
      }
      return { lados: lados.join(' + '), url: subidas.current.get(clave) }
    }
    async function recibir(e) {
      if (e.origin !== window.location.origin || !e.data?.disenador) return
      const cual = Object.keys(marcos.current).find(k => marcos.current[k]?.contentWindow === e.source)
      if (!cual) return
      const { disenador: tipo, datos } = e.data
      if (tipo === 'listo') { setListas(l => ({ ...l, [cual]: true })); return }
      if (tipo === 'error') { setError(`No se pudo preparar el diseño: ${datos}`); return }
      if (tipo !== 'usar' || props.current.subiendo) return
      setSubiendo(true); setError('')
      try {
        const [fotos, originales] = await Promise.all([
          Promise.all(Object.entries(datos.fotos).map(async ([k, blob]) =>
            [k, await subirFoto(new File([blob], `${k}.jpg`, { type: 'image/jpeg' }), 'diseno')])),
          Promise.all(datos.archivos.map(subirOriginal)),
        ])
        if (!vivo.current) return
        props.current.onUsar({ ...datos, fotos: Object.fromEntries(fotos), originales })
      } catch (err) {
        if (vivo.current) setError(`${String(err.message || 'No se pudo subir el diseño').replace(/\.$/, '')}. Tu diseño sigue aquí: toca «Usar este diseño» otra vez.`)
      } finally {
        if (vivo.current) setSubiendo(false)
      }
    }
    window.addEventListener('message', recibir)
    return () => window.removeEventListener('message', recibir)
  }, [])

  if (!familias.length) return null
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Diseñador de prendas"
      className={`fixed inset-0 z-[200] flex-col bg-gray-950 ${abierto ? 'flex' : 'hidden'}`}>
      <div className="flex items-center justify-between gap-3 bg-gray-900 px-2 pt-[env(safe-area-inset-top,0px)]">
        <button ref={cerrarRef} type="button" disabled={subiendo} onClick={() => onCerrar(sinUsar())}
          className="min-h-[48px] px-3 text-white font-semibold disabled:opacity-50">‹ Volver al pedido</button>
        <span className="text-xs text-gray-400 pr-2">Tu diseño no se pierde</span>
      </div>
      {error && <p role="alert" className="bg-red-950 text-red-200 text-sm px-4 py-2">⚠️ {error}</p>}
      <div className="relative flex-1 min-h-0">
        {familias.map(f => (
          <iframe key={f} ref={el => { marcos.current[f] = el }} title="Diseñador de prendas"
            src={`/disenador/index.html${f === 'joggers' ? '?para=joggers' : ''}`}
            className={`absolute inset-0 w-full h-full border-0 ${f === familia ? '' : 'hidden'}`} />
        ))}
        {(subiendo || !listas[familia]) && (
          <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-950/90 text-white text-sm">
            <span className="w-7 h-7 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
            {subiendo ? 'Subiendo tu diseño y las imágenes…' : 'Abriendo el diseñador…'}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
