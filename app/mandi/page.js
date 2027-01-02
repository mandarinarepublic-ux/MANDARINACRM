'use client'
// 🔮 Mandi, la ayudante de la tienda (16-dic-2026). Primera parte: «Vengo por mi
// pedido». El cliente dice su celular, quien atiende lo escribe (o lo dicta) y
// Mandi responde en pantalla y en voz alta. Solo lectura. El saldo va tapado:
// la pantalla se le enseña al cliente.
import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { imagenAncho } from '@/lib/imagenes'
import { ROL_AUTOSERVICIO } from '@/lib/rutasAutoservicio'

const ModoTienda = dynamic(() => import('@/components/mandi/ModoTienda'), { ssr: false })

const TONOS = {
  bien:    'bg-emerald-400 text-emerald-950',
  proceso: 'bg-amber-300 text-amber-950',
  ojo:     'bg-rose-300 text-rose-950',
}
const CLAVE_VOZ = 'mandi_voz'

function hablar(texto) {
  try {
    const s = window.speechSynthesis
    if (!s || !texto) return
    s.cancel()
    const u = new SpeechSynthesisUtterance(texto)
    const voces = s.getVoices().filter((v) => /^es/i.test(v.lang))
    u.voice = voces.find((v) => /es[-_](US|MX|419|EC|CO)/i.test(v.lang)) || voces[0] || null
    u.lang = u.voice?.lang || 'es-MX'
    u.pitch = 1.15
    s.speak(u)
  } catch { /* sin voz: queda el texto */ }
}

function Instalar() {
  const [aviso, setAviso] = useState(null)
  const [instalada, setInstalada] = useState(true)
  const [ayuda, setAyuda] = useState(false)
  useEffect(() => {
    setInstalada(window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true)
    const listo = (e) => { e.preventDefault(); setAviso(e) }
    const puesta = () => setInstalada(true)
    window.addEventListener('beforeinstallprompt', listo)
    window.addEventListener('appinstalled', puesta)
    return () => { window.removeEventListener('beforeinstallprompt', listo); window.removeEventListener('appinstalled', puesta) }
  }, [])
  if (instalada) return null
  const iphone = /iphone|ipad/i.test(navigator.userAgent)
  return (
    <div className="mt-6">
      <button type="button" className="w-full min-h-[52px] rounded-2xl border border-white/30 text-white font-semibold"
        onClick={async () => {
          if (!aviso) { setAyuda((v) => !v); return }
          aviso.prompt()
          await aviso.userChoice
          setAviso(null)
        }}>
        📲 Instalar Mandi en este celular
      </button>
      {ayuda && (
        <p className="mt-3 text-white/90 leading-relaxed">
          {iphone
            ? 'En Safari, toca el botón Compartir y luego «Agregar a inicio».'
            : 'En Chrome, toca los tres puntos de arriba y luego «Agregar a la pantalla principal».'}
        </p>
      )}
    </div>
  )
}

// Las fotos de una prenda a pantalla completa: se pasan con el dedo o con los botones.
// Es un <dialog> a propósito: el botón «atrás» de Android y Escape lo cierran solos,
// sin sacar a nadie de Mandi.
function Visor({ fotos, inicial, nombre, onCerrar }) {
  const dialogo = useRef(null)
  const tira = useRef(null)
  const elegido = useRef(null)
  const [actual, setActual] = useState(inicial)
  const ir = (k, behavior = 'smooth') => tira.current?.scrollTo({ left: k * tira.current.clientWidth, behavior })
  useEffect(() => {
    const d = dialogo.current
    if (!d.open) d.showModal()
    ir(inicial, 'instant')
  }, [inicial])
  useEffect(() => {
    const b = elegido.current, fila = b?.parentElement.parentElement
    fila?.scrollTo({ left: b.offsetLeft - fila.offsetLeft - (fila.clientWidth - b.clientWidth) / 2 })
  }, [actual])
  return (
    <dialog ref={dialogo} onClose={onCerrar} aria-label={`Fotos de ${nombre}`}
      className="fixed inset-0 m-0 p-0 w-screen h-[100dvh] max-w-none max-h-none bg-black text-white">
      {/* Tocar la foto otra vez la cierra (Rodrigo, 20-dic). Deslizar no cuenta como toque. */}
      <div className="h-full flex flex-col" onClick={() => dialogo.current.close()}
        style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
        <p className="p-3 truncate text-center text-lg font-bold">{nombre}</p>
        <button type="button" autoFocus className="sr-only">Cerrar</button>
        <div ref={tira} onScroll={(e) => setActual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="flex-1 min-h-0 flex overflow-x-auto overscroll-contain snap-x snap-mandatory">
          {fotos.map((f) => (
            <div key={f.url} className="w-full h-full shrink-0 snap-center p-2">
              <img src={imagenAncho(f.url, 1400)} alt={`${nombre}, ${f.lugar.toLowerCase()}`} className="w-full h-full object-contain" />
            </div>
          ))}
        </div>
        {fotos.length > 1 && (
          <div className="px-3 pt-3 overflow-x-auto shrink-0" onClick={(e) => e.stopPropagation()}><div className="flex gap-2 w-max mx-auto">
            {fotos.map((f, k) => (
              <button key={f.url} ref={k === actual ? elegido : null} type="button" onClick={() => ir(k)} aria-pressed={k === actual}
                className={`min-h-[48px] px-4 rounded-xl font-semibold ${k === actual ? 'bg-[#ff8a1f] text-gray-950' : 'bg-white/15'}`}>{f.tienda ? `🛍️ ${f.lugar}` : f.lugar}</button>
            ))}
          </div></div>
        )}
      </div>
    </dialog>
  )
}

function Pedido({ p }) {
  const [verSaldo, setVerSaldo] = useState(false)
  const [visor, setVisor] = useState(null) // { prenda, inicial }
  return (
    <article className="rounded-3xl bg-white text-gray-900 p-4 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold break-words">{p.cliente || 'Sin nombre'}</h2>
          <p className="text-gray-600">Pedido {p.numero} · {p.tienda}{p.celular ? ` · cel. ${p.celular}` : ''}</p>
        </div>
        <span className={`shrink-0 max-w-[45%] text-center rounded-full px-3 py-1 text-sm font-bold ${TONOS[p.tono]}`}>{p.titulo}</span>
      </div>
      <p className="mt-3 text-lg leading-snug">{p.frase}</p>
      {p.guia && <p className="mt-2 text-lg">Guía {p.guia.transportista}: <b className="select-all">{p.guia.numero}</b></p>}
      <ul className="mt-3 space-y-4">
        {p.prendas.map((i, k) => (
          <li key={k} className={i.fotos.length > 1 ? 'space-y-2' : 'flex items-center gap-3'}>
            {i.fotos.length > 0
              ? (
                <div className={i.fotos.length > 1 ? 'space-y-2' : 'w-[72px] shrink-0'}>
                  {[false, true].map((tienda) => {
                    const grupo = i.fotos.filter((f) => Boolean(f.tienda) === tienda)
                    return grupo.length > 0 && (
                      <div key={String(tienda)}>
                        {tienda && i.fotos.length > 1 && <p className="mb-1 text-sm font-semibold text-gray-600">Fotos de la tienda</p>}
                        <div className={i.fotos.length > 1 ? 'grid grid-cols-4 gap-2 max-w-[312px]' : ''}>
                          {grupo.map((f) => (
                            <button key={f.url} type="button" onClick={() => setVisor({ prenda: i, inicial: i.fotos.indexOf(f) })}
                              aria-label={`Ampliar foto: ${i.nombre || 'prenda'}, ${f.lugar.toLowerCase()}`} className="block w-full min-w-0 aspect-square rounded-xl overflow-hidden bg-gray-100">
                              <img src={imagenAncho(f.url, 200)} alt="" loading="lazy" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
              : <span className="w-[72px] h-[72px] rounded-xl bg-gray-100 shrink-0 flex items-center justify-center text-2xl" aria-hidden="true">👕</span>}
            <span className="block min-w-0 break-words">
              <b>{i.cantidad} × {i.nombre || 'Prenda'}</b>
              <span className="block text-gray-600">{[i.talla && `Talla ${i.talla}`, i.color].filter(Boolean).join(' · ')}</span>
            </span>
          </li>
        ))}
      </ul>
      {visor && <Visor fotos={visor.prenda.fotos} inicial={visor.inicial} nombre={visor.prenda.nombre || 'Prenda'} onCerrar={() => setVisor(null)} />}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setVerSaldo((v) => !v)} aria-expanded={verSaldo}
          className={`min-h-[48px] rounded-xl font-bold px-2 ${!verSaldo ? 'bg-gray-100' : p.saldo ? TONOS.proceso : TONOS.bien}`}>
          {verSaldo ? (p.saldo ? `💵 Debe $${p.saldo.toFixed(2)}` : '✅ No debe nada') : '👁 Ver saldo'}
        </button>
        <a href={`/dashboard/pedido/${encodeURIComponent(p.id)}`} className="min-h-[48px] rounded-xl bg-gray-900 text-white font-semibold px-2 flex items-center justify-center text-center">
          Abrir en el CRM
        </a>
      </div>
    </article>
  )
}

// Las ondas son una animación, NO miden el volumen: en Android, abrir el micrófono
// por segunda vez para medirlo deja sordo al dictado. Lo que sí es real es el texto.
const ALTURAS = [35, 60, 85, 50, 100, 70, 45, 90, 60, 100, 55, 80, 40, 65, 35]
function Escuchando({ oido, onParar }) {
  return (
    <div className="mt-3 rounded-2xl border-2 border-rose-400 bg-rose-500/20 p-4 text-center">
      <p className="flex items-center justify-center gap-2 text-xl font-extrabold">
        <span className="w-3 h-3 rounded-full bg-rose-400 animate-pulse" aria-hidden="true" /> Escuchando… habla ahora
      </p>
      <div className="my-3 h-16 flex items-center justify-center gap-1.5" aria-hidden="true">
        {ALTURAS.map((h, i) => (
          <span key={i} className="onda-voz w-2 rounded-full bg-rose-300" style={{ height: `${h}%`, animationDelay: `${(i * 137) % 900}ms` }} />
        ))}
      </div>
      <p className="min-h-[1.75rem] text-lg font-semibold break-words">{oido ? `«${oido}»` : ''}</p>
      <button type="button" onClick={onParar} className="mt-2 w-full min-h-[52px] rounded-xl bg-white text-gray-900 font-bold">Ya terminé de hablar</button>
    </div>
  )
}

function MandiPersonal() {
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState('inicio') // inicio | buscando | listo | error
  const [res, setRes] = useState(null)
  const [error, setError] = useState('')
  const [voz, setVoz] = useState(true)
  const [hayDictado, setHayDictado] = useState(false)
  const [oyendo, setOyendo] = useState(false)
  const [oido, setOido] = useState('')
  const turno = useRef(0)
  const dictado = useRef(null)
  const yaBuscado = useRef(false) // lo que está en la caja ya se buscó: al tocarla se vacía

  useEffect(() => {
    try { setVoz(localStorage.getItem(CLAVE_VOZ) !== 'no') } catch { /* sin almacenamiento */ }
    setHayDictado(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition))
    window.speechSynthesis?.getVoices() // en Android la lista llega tarde: se pide desde ya
    return () => { dictado.current?.abort(); window.speechSynthesis?.cancel() }
  }, [])

  async function buscar(texto) {
    const t = String(texto).trim()
    if (!t) return
    const mio = ++turno.current
    yaBuscado.current = true
    setEstado('buscando'); setError(''); setRes(null)
    try {
      const r = await fetch('/api/mandi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: t }) })
      if (r.status === 401) { window.location.href = '/?volver=/mandi'; return }
      const d = await r.json()
      if (mio !== turno.current) return
      if (!r.ok) throw new Error(d.error)
      setRes(d); setEstado('listo')
      if (voz) hablar(d.dicho)
    } catch (e) {
      if (mio !== turno.current) return
      setError(e instanceof TypeError ? 'No hay conexión a internet. Revisa el Wi-Fi e intenta de nuevo.' : (e.message || 'No pude buscar. Intenta de nuevo.'))
      setEstado('error')
    }
  }

  function dictar() {
    if (oyendo) { dictado.current?.stop(); return }
    window.speechSynthesis?.cancel()
    const R = window.SpeechRecognition || window.webkitSpeechRecognition
    const r = new R()
    dictado.current = r
    let pendiente = ''
    r.lang = 'es-EC'; r.interimResults = true; r.maxAlternatives = 1
    r.onresult = (e) => {
      const trozos = Array.from(e.results) // puede llegar en pedazos
      pendiente = trozos.map((x) => x[0].transcript).join('')
      setOido(pendiente)
      if (trozos.every((x) => x.isFinal)) usar(pendiente) // si no, todavía está hablando: solo se muestra
    }
    const usar = (texto) => {
      pendiente = ''
      let t = texto.trim().replace(/[.]$/, '')
      // «098 697 9499» dictado llega con espacios o guiones
      if (/^[\d\s.-]+$/.test(t)) t = t.replace(/\D/g, '')
      setQ(t); buscar(t)
    }
    r.onerror = (e) => {
      pendiente = ''
      if (e.error === 'aborted') return
      setError(e.error === 'not-allowed' ? 'El celular no me dio permiso para usar el micrófono.' : 'No te escuché bien. Intenta otra vez o escríbelo.')
      setEstado('error')
    }
    r.onend = () => {
      setOyendo(false)
      if (pendiente) usar(pendiente) // se cortó sin confirmar: vale lo último que oyó
    }
    setOido(''); setQ(''); setRes(null); setError(''); setEstado('inicio'); turno.current++
    setOyendo(true)
    try { r.start() } catch { setOyendo(false) }
  }

  function otro() {
    turno.current++
    window.speechSynthesis?.cancel()
    setQ(''); setRes(null); setError(''); setEstado('inicio')
  }

  function cambiarVoz() {
    const n = !voz
    setVoz(n)
    if (!n) window.speechSynthesis?.cancel()
    try { localStorage.setItem(CLAVE_VOZ, n ? 'si' : 'no') } catch { /* sin almacenamiento */ }
  }

  const burbuja = oyendo ? 'Te escucho. Dime el nombre, el celular o el número de pedido.'
    : estado === 'buscando' ? 'Déjame ver en mi esfera…'
    : estado === 'error' ? error
    : estado === 'listo' ? res.dicho
    : '¡Hola! Soy Mandi. Dame el celular del cliente y te digo cómo va su pedido.'

  return (
    <main className="min-h-screen bg-[#1b1030] text-white px-4"
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 12px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold">Mandi</h1>
          <button type="button" onClick={cambiarVoz} aria-pressed={voz} className="min-h-[44px] px-3 rounded-xl bg-white/10 font-semibold">
            {voz ? '🔊 Con voz' : '🔇 Sin voz'}
          </button>
        </div>

        <div className="mt-2 flex items-center gap-3">
          <img src="/icons/mandi-cuerpo.webp" alt="" width="480" height="493"
            className={`${estado === 'inicio' ? 'w-36' : 'w-24'} h-auto shrink-0 ${estado === 'buscando' ? 'motion-safe:animate-pulse' : ''}`} />
          <p role="status" aria-live="polite" className="rounded-2xl bg-white text-gray-900 px-4 py-3 text-lg leading-snug">{burbuja}</p>
        </div>

        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur?.(); buscar(q) }}>
          <label htmlFor="q" className="block font-semibold mb-2">Celular, número de pedido o nombre</label>
          <div className="flex gap-2">
            <input id="q" value={q} onChange={(e) => { yaBuscado.current = false; setQ(e.target.value) }}
              onFocus={() => { if (yaBuscado.current) { yaBuscado.current = false; setQ('') } }} autoComplete="off" enterKeyHint="search" maxLength={200}
              placeholder="0991234567"
              className="flex-1 min-w-0 min-h-[60px] rounded-2xl bg-white text-gray-900 placeholder-gray-500 px-4 text-2xl font-semibold" />
            {hayDictado && (
              <button type="button" onClick={dictar} aria-label={oyendo ? 'Dejar de escuchar' : 'Dictar'}
                className={`w-[60px] min-h-[60px] rounded-2xl text-2xl ${oyendo ? 'bg-rose-500' : 'bg-white/15'}`}>{oyendo ? '⏹' : '🎤'}</button>
            )}
          </div>
          {oyendo && <Escuchando oido={oido} onParar={dictar} />}
          <button type="submit" hidden={oyendo} disabled={estado === 'buscando' || !q.trim()}
            className="mt-3 w-full min-h-[60px] rounded-2xl bg-[#ff8a1f] text-gray-950 text-xl font-extrabold disabled:opacity-50">
            {estado === 'buscando' ? 'Buscando…' : 'Buscar pedido'}
          </button>
        </form>

        {estado === 'listo' && (
          <section className="mt-5 space-y-4">
            {res.pedidos.map((p) => <Pedido key={p.id} p={p} />)}
            {res.hayMas && res.pedidos.length > 0 && <p className="text-white/90">Hay más pedidos con ese dato. Para afinar, usa el celular completo o el número de pedido.</p>}
          </section>
        )}
        {(estado === 'listo' || estado === 'error') && (
          <button type="button" onClick={otro} className="mt-4 w-full min-h-[52px] rounded-2xl bg-white/15 font-semibold">Atender a otro cliente</button>
        )}
        {estado === 'inicio' && <Instalar />}
      </div>
    </main>
  )
}

// La tablet del mostrador entra con su propio usuario y ve la compra; el personal, lo de siempre.
// Hasta saber quién es no se pinta ninguna: la del personal no se le enseña a un cliente.
export default function Mandi() {
  const [yo, setYo] = useState(null) // { rol, build }
  const [sinRed, setSinRed] = useState(false)
  useEffect(() => {
    let vivo = true, t
    const preguntar = async () => {
      try {
        // También renueva la sesión (una vez al día lo decide el servidor): sin esto
        // vencía a los 30 días de entrar aunque Mandi se usara a diario.
        const r = await fetch('/api/auth/yo', { cache: 'no-store' })
        if (r.status === 401) { window.location.href = '/?volver=/mandi'; return }
        const d = await r.json()
        if (!r.ok) throw new Error(d.error)
        if (vivo) setYo({ rol: d.user.rol, build: d.build })
      } catch {
        if (!vivo) return
        setSinRed(true)
        t = setTimeout(preguntar, 3000)
      }
    }
    preguntar()
    return () => { vivo = false; clearTimeout(t) }
  }, [])
  if (yo) return yo.rol === ROL_AUTOSERVICIO ? <ModoTienda build={yo.build} /> : <MandiPersonal />
  return (
    <main className="min-h-screen bg-[#1b1030] text-white grid place-content-center justify-items-center gap-4 p-6 text-center">
      <img src="/icons/mandi-cuerpo.webp" alt="Mandi" width="480" height="493" className="w-36 h-auto" />
      <p role="status" className="text-lg">{sinRed ? 'No hay conexión a internet. Sigo intentando…' : ''}</p>
    </main>
  )
}
