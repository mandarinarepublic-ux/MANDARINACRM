'use client'
import { useState } from 'react'
import Link from 'next/link'
import ConsultarGuia from '@/components/ConsultarGuia'
import { formatFechaCorta } from '@/lib/parseFecha'

async function pedir(url, body) {
  const r = await fetch(url, body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { cache: 'no-store' })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
  return j
}

/**
 * La guía abierta: foto, datos y qué hacer con ella. Se monta SOLO al tocar la
 * fila, así la foto no se baja antes.
 *   con pedido → botón WhatsApp (primero muestra el mensaje; recién ahí se envía)
 *   sin pedido → por qué quedó suelta y con qué pedido empatarla
 */
export default function DetalleGuia({ g, puedeAsignar, onAsignada, onAvisada }) {
  return (
    <div className="px-4 pb-4 pt-1 bg-gray-950/60 flex flex-col gap-3">
      {g.foto ? (
        <a href={g.foto} target="_blank" rel="noopener noreferrer" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={g.foto} alt={`Foto de la guía ${g.numero}`} className="w-full max-h-[420px] object-contain rounded-lg bg-gray-900" />
        </a>
      ) : <p className="text-sm text-gray-500">Esta guía no tiene foto.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono font-bold text-white">{g.numero || '(sin número)'}</span>
        <ConsultarGuia numero={g.numero} transportista={g.transportista} />
      </div>
      {g.celular && <p className="text-sm text-gray-300">Celular: {g.celular}</p>}
      {g.pedido_id
        ? <ConPedido g={g} onAvisada={onAvisada} />
        : <SinPedido g={g} puedeAsignar={puedeAsignar} onAsignada={onAsignada} />}
    </div>
  )
}

function ConPedido({ g, onAvisada }) {
  const [aviso, setAviso] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [listo, setListo] = useState(false)

  async function hacer(fn) {
    setOcupado(true); setError('')
    try { await fn() } catch (e) { setError(e.message) } finally { setOcupado(false) }
  }
  const ver = () => hacer(async () => { setListo(false); setAviso(await pedir(`/api/guias?aviso=${encodeURIComponent(g.id)}`)) })
  const enviar = () => hacer(async () => {
    const r = await pedir('/api/guias', { accion: 'whatsapp', guiaId: g.id, repetir: !!aviso.yaEnviada })
    setAviso(null); setListo(true); onAvisada(g.id, r.enviada)
  })

  return (
    <>
      <p className="text-sm text-gray-300">
        Empatada con{' '}
        <Link href={`/dashboard/pedido/${encodeURIComponent(g.pedido_id)}`} className="font-bold text-white underline hover:text-mandarina-400">{g.pedido_id}</Link>
        {g.otros?.length > 0 && ` y también ${g.otros.join(', ')}`}
      </p>
      {listo && <p role="status" className="text-sm text-emerald-300">WhatsApp enviado a {g.cliente}.</p>}
      {!aviso && (
        <button onClick={ver} disabled={ocupado}
          className="min-h-[44px] px-4 rounded-xl bg-green-700 hover:bg-green-600 text-white font-semibold disabled:opacity-60">
          {ocupado ? 'Preparando…' : 'WhatsApp'}
        </button>
      )}
      {aviso && (
        <div className="rounded-xl border border-gray-700 p-3 flex flex-col gap-3">
          <p className="text-sm text-gray-400">
            Para {g.cliente || 'el cliente'}{aviso.tel && ` · +${aviso.tel}`}{aviso.conFoto && ' · con la foto de la guía'}
          </p>
          <p className="text-sm text-gray-100 whitespace-pre-wrap break-words bg-gray-900 rounded-lg p-3">{aviso.texto}</p>
          {aviso.yaEnviada && <p className="text-sm text-amber-300">Ya se le mandó esta guía el {formatFechaCorta(aviso.yaEnviada)}.</p>}
          {!aviso.via && <p className="text-sm text-amber-300">{aviso.motivo}</p>}
          <div className="flex flex-wrap gap-2">
            {aviso.via && (
              <button onClick={enviar} disabled={ocupado}
                className="min-h-[44px] px-4 rounded-xl bg-green-700 hover:bg-green-600 text-white font-semibold disabled:opacity-60">
                {ocupado ? 'Enviando…' : aviso.yaEnviada ? 'Enviar otra vez' : 'Enviar'}
              </button>
            )}
            {!aviso.via && aviso.tel && (
              <a href={`https://wa.me/${aviso.tel}?text=${encodeURIComponent(aviso.texto)}`} target="_blank" rel="noopener noreferrer"
                className="min-h-[44px] px-4 rounded-xl border border-green-600 text-green-300 font-semibold inline-flex items-center">
                Abrir en mi WhatsApp
              </a>
            )}
            <button onClick={() => setAviso(null)} disabled={ocupado} className="btn-ghost min-h-[44px]">Cancelar</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </>
  )
}

// El check dato por dato contra el cliente del CRM. Lo arma el inbox
// (wa-inbox-next/lib/guias-pruebas.js); acá solo se pinta.
const MARCA = {
  si: { icono: '✅', dice: 'cuadra', color: 'text-emerald-300' },
  medio: { icono: '⚠️', dice: 'cuadra a medias', color: 'text-amber-300' },
  no: { icono: '❌', dice: 'no cuadra', color: 'text-red-400' },
  nd: { icono: '➖', dice: 'sin dato', color: 'text-gray-400' },
}

function Pruebas({ p }) {
  return (
    <div className="rounded-xl border border-gray-700 p-3">
      <p className="text-xs text-gray-400">{p.encontrado ? 'Cliente del CRM' : 'El más parecido del CRM'}</p>
      <p className="text-sm text-gray-300 break-words">
        <strong className="text-white">{p.cliente}</strong>{p.celular && ` · ${p.celular}`}{p.pedido && ` · ${p.pedido}`}
      </p>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {(p.checks || []).map((c) => {
          const m = MARCA[c.estado] || MARCA.nd
          return (
            <li key={c.dato} className="flex gap-2">
              <span role="img" aria-label={m.dice}>{m.icono}</span>
              <span className="w-20 shrink-0 text-gray-400">{c.dato}</span>
              <span className={`min-w-0 break-words ${m.color}`}>{c.texto}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function SinPedido({ g, puedeAsignar, onAsignada }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  async function hacer(fn) {
    setOcupado(true); setError('')
    try { await fn() } catch (e) { setError(e.message) } finally { setOcupado(false) }
  }
  const asignar = (pedidoId) => hacer(async () => {
    const r = await pedir('/api/guias', { accion: 'asignar', numero: g.numero, pedidoId })
    onAsignada(`Guía ${g.numero} asignada a ${pedidoId}.${r.faltan
      ? ` El pedido sigue abierto: ${r.faltan === 1 ? 'falta 1 prenda' : `faltan ${r.faltan} prendas`} por terminar.` : ''}`)
  })
  const buscar = () => hacer(async () => {
    if (q.trim().length < 3) throw new Error('Escribe al menos 3 letras o números.')
    setRes((await pedir(`/api/guias?q=${encodeURIComponent(q.trim())}`)).resultados || [])
  })

  return (
    <>
      <p className="text-sm text-gray-300"><strong className="text-white">Por qué quedó sin asignar:</strong> {g.motivo}.</p>
      {g.pruebas?.map((p, i) => <Pruebas key={i} p={p} />)}
      {puedeAsignar && (
        <>
          {g.sugerido && (
            <button onClick={() => asignar(g.sugerido)} disabled={ocupado} className="btn-primary min-h-[44px]">
              {ocupado ? 'Un momento…' : `Asignar a ${g.sugerido}`}
            </button>
          )}
          <p className="text-xs text-gray-500">Al asignarla, el pedido pasa a COMPLETADO. Si le falta alguna prenda por terminar, se queda abierto.</p>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); buscar() }}>
            <input className="input flex-1 min-w-0" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off"
              aria-label="Buscar el pedido de esta guía" placeholder="Cliente, celular o pedido" />
            <button type="submit" disabled={ocupado} className="btn-secondary">Buscar</button>
          </form>
          {res && !res.length && <p className="text-sm text-gray-500">No encontré pedidos con ese dato.</p>}
          {res?.map((p) => (
            <div key={p.pedido_id} className="flex items-center gap-3 rounded-lg bg-gray-900 px-3 py-2">
              <div className="flex-1 min-w-0 text-sm">
                <div className="font-semibold text-white">{p.pedido_id} <span className="text-xs text-gray-400">{p.estado}</span></div>
                <div className="text-gray-400">{p.cliente} · {p.celular} · {p.ciudad}</div>
                {p.guias.length > 0 && <div className="text-amber-300 text-xs">Ya tiene la guía {p.guias.map((x) => x.numero).join(', ')}</div>}
              </div>
              <button onClick={() => asignar(p.pedido_id)} disabled={ocupado} className="btn-secondary shrink-0">Asignar</button>
            </div>
          ))}
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </>
  )
}
