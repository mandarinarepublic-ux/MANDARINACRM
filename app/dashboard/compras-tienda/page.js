'use client'
// COMPRAS DE LA TIENDA: lo que los clientes compran solos en la tablet del mostrador.
// Jackeline cobra el efectivo, ve cuándo entregar y qué número de sticker sale.
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { llamar, money, Alerta } from '@/components/caja/comunes'
import HojaAutomatica from '@/components/ventaTienda/HojaAutomatica'
import { imagenAncho } from '@/lib/imagenes'
import { textoStickers, verNumero, leerNumero } from '@/lib/sticker'

const FORMA = { EFECTIVO: 'Efectivo', TRANSFERENCIA: 'Transferencia', DEUNA: 'De Una', TARJETA: 'Tarjeta' }
const GRUPOS = [['entregar', 'Para entregar'], ['esperan', 'Esperando el pago'], ['listas', 'Terminadas hoy']]
const BIEN = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
const ESPERA = 'bg-amber-500/10 text-amber-300 border-amber-500/30'
const APAGADO = 'bg-gray-700/40 text-gray-300 border-gray-600'
const dinero = (c) => money(c / 100)
const boton = 'w-full min-h-[48px]'

function hace(iso) {
  const min = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60e3))
  return min < 1 ? 'hace un momento' : min < 60 ? `hace ${min} min` : min < 1440 ? `hace ${Math.floor(min / 60)} h` : `hace ${Math.floor(min / 1440)} d`
}

function pastilla(f) {
  if (f.estado === 'ESPERA_PAGO') return [f.forma === 'EFECTIVO' ? 'Por cobrar' : 'Esperando el pago', ESPERA]
  if (f.estado !== 'PAGADA') return ['No compró', APAGADO]
  return [f.entregadaEn ? 'Entregado' : 'Pagado', BIEN]
}

function Sticker({ numero, hacer, ocupado }) {
  const [abierto, setAbierto] = useState(false)
  const [a, setA] = useState('')
  if (!abierto) return <button type="button" className={`btn-secondary ${boton}`} onClick={() => setAbierto(true)}>Entregué otra igual al {verNumero(numero)}: cambiar el sticker</button>
  return (
    <form className="space-y-2 rounded-xl border border-gray-700 p-3" onSubmit={async (e) => { e.preventDefault(); if (await hacer('numero', { de: numero, a })) setAbierto(false) }}>
      <label className="label" htmlFor={`st-${numero}`}>Número del sticker que entregaste en lugar del {verNumero(numero)}</label>
      <input id={`st-${numero}`} className="input" inputMode="numeric" autoComplete="off" autoFocus maxLength={8} value={a} onChange={(e) => setA(e.target.value)} />
      <button type="submit" className={`btn-primary ${boton}`} disabled={ocupado || !leerNumero(a)}>Cambiar el sticker</button>
      <button type="button" className={`btn-secondary ${boton}`} onClick={() => setAbierto(false)}>Cancelar</button>
    </form>
  )
}

function Celular({ f, hacer, ocupado }) {
  const [abierto, setAbierto] = useState(false)
  const [celular, setCelular] = useState('')
  if (!abierto) return <button type="button" className={`btn-secondary ${boton}`} onClick={() => setAbierto(true)}>Corregir el celular</button>
  return (
    <form className="space-y-2 rounded-xl border border-gray-700 p-3" onSubmit={async (e) => { e.preventDefault(); if (await hacer('celular', { celular })) { setAbierto(false); setCelular('') } }}>
      <label className="label" htmlFor={`cel-${f.id}`}>Celular correcto de {f.nombre}</label>
      <input id={`cel-${f.id}`} className="input" inputMode="tel" autoComplete="off" autoFocus maxLength={20} value={celular} onChange={(e) => setCelular(e.target.value)} />
      <button type="submit" className={`btn-primary ${boton}`} disabled={ocupado || !celular.trim()}>{f.estado === 'PAGADA' ? 'Cambiar y mandarle la hoja' : 'Cambiar y escribirle ahí'}</button>
      <button type="button" className={`btn-secondary ${boton}`} onClick={() => setAbierto(false)}>Cancelar</button>
    </form>
  )
}

function Compra({ f, recargar }) {
  const [ocupado, setOcupado] = useState(false)
  const enCurso = useRef(false)
  const [error, setError] = useState('')
  const [pregunta, setPregunta] = useState(null)   // 'cobrar' | 'no-compro' | 'a-efectivo'
  const puede = (a) => f.acciones.includes(a)
  const valor = dinero(f.esperadoC)
  const hoy = f.lineas.filter((l) => l.hoy)
  const nHoy = hoy.reduce((s, l) => s + l.cantidad, 0)
  const [texto, color] = pastilla(f)

  async function hacer(accion, mas) {
    if (enCurso.current) return false   // dos toques seguidos son uno
    enCurso.current = true
    setOcupado(true); setError('')
    let bien = true
    try { await llamar(`/api/ventas-tienda/${f.id}`, 'POST', { accion, ...mas }) } catch (e) {
      bien = false
      setError(e.status ? e.message : 'No hay conexión a internet. Mira la lista antes de intentar otra vez.')
    }
    setPregunta(null)
    await recargar()
    enCurso.current = false
    setOcupado(false)
    return bien
  }
  const PREGUNTAS = {
    cobrar: [f.forma === 'EFECTIVO' ? `¿${f.nombre} ya te dio ${valor} en efectivo?` : `¿Ya viste en el banco los ${valor} de ${f.nombre}?`, 'Sí, registrar el pago', { forma: f.forma, montoC: f.esperadoC }],
    'no-compro': [`¿${f.nombre} no compró? La prenda queda libre para otro cliente.`, 'Sí, no compró'],
    'a-efectivo': [`¿${f.nombre} va a pagar ${valor} en efectivo?`, 'Sí, en efectivo'],
  }

  return (
    <article className="card p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <b className="text-lg text-white">{f.estado === 'ESPERA_PAGO' && f.turno ? `Turno ${f.turno}` : f.pedidoId || `Turno ${f.turno ?? '—'}`}</b>
        <span className={`shrink-0 rounded-full border px-3 py-1 text-sm font-semibold ${color}`}>{texto}</span>
      </div>
      <div>
        <h3 className="text-base font-semibold text-white">{f.nombre}</h3>
        <p className="text-sm text-gray-400"><a className="inline-block py-2 underline" href={`tel:${f.celular}`}>{f.celular}</a> · {hace(f.creadaEn)}</p>
      </div>
      <ul className="space-y-2">
        {f.lineas.map((l, k) => (
          <li key={k} className="flex gap-3">
            {l.foto ? <img src={imagenAncho(l.foto, 160)} alt="" className="h-16 w-16 shrink-0 rounded-xl bg-white object-contain" /> : <div aria-hidden="true" className="h-16 w-16 shrink-0 rounded-xl bg-gray-700" />}
            <div className="min-w-0 text-sm text-gray-300">
              <div className="break-words font-medium text-white">{l.cantidad > 1 ? `${l.cantidad} × ` : ''}{l.nombre}</div>
              <div>{[l.talla && `Talla ${l.talla}`, l.color].filter(Boolean).join(' · ')}</div>
              {l.stickers.length > 0 && <div className="font-semibold text-amber-300">🏷️ {textoStickers(l.stickers)}</div>}
              {!l.hoy && <div>Se manda a hacer</div>}
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between gap-3 border-t border-gray-700 pt-3 text-sm text-gray-300">
        <span>Total {dinero(f.totalC)}</span>
        <b className="text-right text-base text-white">{FORMA[f.forma]} {valor}{f.esperadoC < f.totalC ? ' (abono)' : ''}</b>
      </div>

      {f.estado === 'ESPERA_PAGO' && f.forma !== 'EFECTIVO' && (
        <p className="text-sm text-gray-300">{nHoy ? `Todavía no entregues ${nHoy > 1 ? `las ${nHoy} prendas` : 'la prenda'}. ` : ''}Te avisamos aquí cuando el pago esté confirmado.</p>
      )}
      {f.grupo === 'entregar' && (
        <p className="text-sm text-gray-300">{f.retira ? `Ya puedes entregar ${nHoy > 1 ? `las ${nHoy} prendas que se lleva` : 'la prenda que se lleva'} hoy.` : 'Va por envío: sepárala para despacho.'}</p>
      )}
      {f.estado === 'PAGADA' && !nHoy && <p className="text-sm text-gray-300">No hay nada que entregar hoy.</p>}
      {f.entregadaEn && <p className="text-sm text-gray-400">Entregó {f.entregadaPor}</p>}
      {f.hoja === 'enviada' && <p className="text-sm text-gray-400">✓ Hoja enviada por WhatsApp</p>}
      {f.hoja === 'fallo' && <p className="text-sm text-amber-300">La hoja no salió por WhatsApp. <Link className="underline" href={`/dashboard/pedido/${f.pedidoId}`}>Mándala desde el pedido</Link>.</p>}
      <Alerta texto={error} />

      {pregunta ? (
        <div className="space-y-2 rounded-xl border border-gray-600 p-3" role="group" aria-label="Confirmar">
          <p className="font-medium text-white">{PREGUNTAS[pregunta][0]}</p>
          <button type="button" className={`btn-primary ${boton}`} disabled={ocupado} onClick={() => hacer(pregunta, PREGUNTAS[pregunta][2])}>{ocupado ? 'Guardando…' : PREGUNTAS[pregunta][1]}</button>
          <button type="button" className={`btn-secondary ${boton}`} disabled={ocupado} onClick={() => setPregunta(null)}>Todavía no</button>
        </div>
      ) : (
        <div className="space-y-2">
          {puede('cobrar') && <button type="button" className={`btn-primary ${boton}`} onClick={() => setPregunta('cobrar')}>{f.forma === 'EFECTIVO' ? `Ya me pagó ${valor}` : `Confirmar ${valor} por ${FORMA[f.forma]}`}</button>}
          {f.grupo === 'entregar' && puede('entregado') && <button type="button" className={`btn-primary ${boton}`} disabled={ocupado} onClick={() => hacer('entregado')}>{f.retira ? 'Entregado' : 'Ya está en despacho'}</button>}
          {f.grupo === 'entregar' && puede('numero') && hoy.flatMap((l) => l.stickers).map((n) => <Sticker key={n} numero={n} hacer={hacer} ocupado={ocupado} />)}
          {puede('celular') && <Celular f={f} hacer={hacer} ocupado={ocupado} />}
          {puede('avisar') && <button type="button" className={`btn-secondary ${boton}`} disabled={ocupado || Boolean(f.aviso)} onClick={() => hacer('avisar')}>{f.aviso || 'Avisar a Rodrigo'}</button>}
          {puede('a-efectivo') && <button type="button" className={`btn-secondary ${boton}`} onClick={() => setPregunta('a-efectivo')}>Prefiere pagar en efectivo</button>}
          {puede('no-compro') && <button type="button" className={`btn-secondary ${boton}`} onClick={() => setPregunta('no-compro')}>{f.estado === 'ESPERA_PAGO' ? 'No compró: liberar la prenda' : 'La prenda sigue apartada: liberarla'}</button>}
        </div>
      )}
    </article>
  )
}

/** Un cliente vuelve por la compra que dejó a medias: se abre en la tablet con un código. */
function Guardadas() {
  const [celular, setCelular] = useState('')
  const [r, setR] = useState(null)            // { carritos }
  const [codigo, setCodigo] = useState(null)  // { id, codigo }
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  async function pedir(body, listo) {
    setOcupado(true); setError('')
    try { listo(await llamar('/api/ventas-tienda/carrito', 'POST', body)) } catch (e) { setError(e.status ? e.message : 'No hay conexión a internet.') }
    setOcupado(false)
  }
  return (
    <details className="card p-4">
      <summary className="min-h-[48px] cursor-pointer py-3 font-semibold text-white">Retomar una compra guardada</summary>
      <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); setCodigo(null); setR(null); pedir({ celular }, setR) }}>
        <label className="label" htmlFor="cel-guardada">Celular del cliente</label>
        <input id="cel-guardada" className="input" inputMode="tel" autoComplete="off" maxLength={20} value={celular} onChange={(e) => setCelular(e.target.value)} />
        <button type="submit" className={`btn-primary ${boton}`} disabled={ocupado || !celular.trim()}>Buscar</button>
      </form>
      <Alerta texto={error} />
      {r && !r.carritos.length && <p className="mt-3 text-sm text-gray-300">No hay compras guardadas con ese celular. Se guardan 7 días.</p>}
      {r?.carritos.map((c) => (
        <div key={c.id} className="mt-3 space-y-2 rounded-xl border border-gray-700 p-3 text-sm text-gray-300">
          <b className="text-base text-white">{c.nombre} · {dinero(c.totalC)}</b>
          <p className="break-words">{c.prendas}</p>
          <p>{hace(c.desde)}</p>
          {codigo?.id === c.id
            ? <p role="status">En la tablet, toca «Seguir una compra guardada» y escribe <b className="block text-3xl tracking-widest text-amber-300">{codigo.codigo}</b> Sirve una vez, por 10 minutos.</p>
            : <button type="button" className={`btn-secondary ${boton}`} disabled={ocupado} onClick={() => pedir({ abrir: c.id }, (x) => setCodigo({ id: c.id, ...x }))}>Abrir en la tablet</button>}
        </div>
      ))}
    </details>
  )
}

export default function ComprasTienda() {
  const [d, setD] = useState(null)            // lo que responde GET /api/ventas-tienda
  const [error, setError] = useState('')
  const [intentadas, setIntentadas] = useState([])   // hojas que esta pantalla ya trató de mandar
  const pedido = useRef(0)

  const cargar = useCallback(async () => {
    const mio = ++pedido.current   // si una lectura vieja llega tarde, no pisa a la nueva
    try {
      const r = await llamar('/api/ventas-tienda', 'GET')
      if (mio === pedido.current) { setD(r); setError('') }
    } catch (e) {
      if (mio === pedido.current) setError(e.status ? e.message : 'Sin internet: esta lista puede estar vieja.')
    }
  }, [])
  useEffect(() => {
    const siSeVe = () => { if (document.visibilityState === 'visible') cargar() }
    cargar()
    const t = setInterval(siSeVe, 10e3)
    document.addEventListener('visibilitychange', siSeVe)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', siSeVe); pedido.current++ }
  }, [cargar])

  const filas = d?.filas || []
  const intento = (f) => f.id + f.celular   // con el celular corregido se manda otra vez
  const hoja = filas.find((f) => f.hoja === 'pendiente' && !intentadas.includes(intento(f)))
  return (
    <div className="mx-auto max-w-xl space-y-5 p-3 sm:p-4">
      <h1 className="text-xl font-bold text-white">Compras de la tienda</h1>
      <Alerta texto={error} />
      {d?.guardadas && <Guardadas />}
      {!d && !error && <p role="status" className="text-sm text-gray-400">Cargando…</p>}
      {d && !filas.length && <p className="text-gray-300">{d.abierta ? 'Todavía no hay compras hoy. Aparecen aquí solas.' : 'La compra en la tablet todavía está apagada. Cuando se encienda, las compras aparecen aquí solas.'}</p>}
      {GRUPOS.map(([g, titulo]) => {
        const suyas = filas.filter((f) => f.grupo === g)
        return suyas.length > 0 && (
          <section key={g} className="space-y-3">
            <h2 className="font-semibold text-gray-300">{titulo} ({suyas.length})</h2>
            {suyas.map((f) => <Compra key={f.id} f={f} recargar={cargar} />)}
          </section>
        )
      })}
      {hoja && <HojaAutomatica key={intento(hoja)} url={`/api/ventas-tienda/${hoja.id}`} onFin={() => { setIntentadas((l) => [...l, intento(hoja)]); cargar() }} />}
    </div>
  )
}
