'use client'
import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { ESTADOS, estadoAviso, probableTienda, bancoCorto, fechaEcuador, normal } from '@/lib/bancoPedidos'
import { formatoUSD } from '@/lib/dinero'

// BANCO Y PEDIDOS (25-dic-2026): ¿entró este pago? y a qué pedido pertenece.
// SOLO Rodrigo (lib/bancoPedidos.js). SOLO CONSULTA: aquí no va ningún botón que
// registre pagos o cree pedidos. El loop del inbox usa la misma consulta.

const TONO = {
  si:  'text-emerald-300 border-emerald-500/50',
  ojo: 'text-amber-300 border-amber-500/50',
  no:  'text-gray-300 border-gray-600',
}
const AVISO = {
  con:   { txt: 'Con pedido',      cls: TONO.si },
  sin:   { txt: 'Sin pedido',      cls: TONO.no },
  doble: { txt: 'Usado dos veces', cls: TONO.ojo },
}
const REGLA = { comprobante: 'Mismo comprobante', nombre_valor: 'Nombre y valor', repartido: 'Un pago repartido en varios pedidos' }
const PAGINA = 50

const Chip = ({ cls, children }) => (
  <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${cls}`}>{children}</span>
)
const Dato = ({ t, children }) => (
  <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2 py-1 text-sm">
    <dt className="text-gray-400">{t}</dt><dd className="break-words text-white">{children}</dd>
  </div>
)

function Consulta() {
  const [f, setF] = useState({ valor: '', dato: '' })
  const [r, setR] = useState(null)
  const [cargando, setCargando] = useState(false)
  async function enviar(e) {
    e.preventDefault()
    setCargando(true); setR(null)
    const esNumero = /^[\d\s.-]+$/.test(f.dato.trim())
    try {
      const res = await fetch('/api/banco-consulta', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ valor: f.valor, [esNumero ? 'comprobante' : 'nombre']: f.dato }),
      })
      const d = await res.json()
      setR(d.ok ? d : { error: d.error || 'No se pudo consultar. Intenta de nuevo.' })
    } catch { setR({ error: 'Sin conexión. Intenta de nuevo.' }) }
    setCargando(false)
  }
  return (
    <form onSubmit={enviar} className="card p-4 sm:p-5">
      <h2 className="font-display text-lg font-bold text-white">¿Entró este pago?</h2>
      <p className="text-sm text-gray-400">Es la misma consulta que hace el loop del inbox.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-end">
        <label className="text-sm text-gray-300">Valor
          <input className="input mt-1" inputMode="decimal" autoComplete="off" required value={f.valor} onChange={(e) => setF({ ...f, valor: e.target.value })} />
        </label>
        <label className="text-sm text-gray-300">Comprobante, o nombre y apellido
          <input className="input mt-1" autoComplete="off" required value={f.dato} onChange={(e) => setF({ ...f, dato: e.target.value })} />
        </label>
        <button className="btn-primary min-h-[48px]" disabled={cargando}>{cargando ? 'Consultando…' : 'Consultar'}</button>
      </div>
      <div role="status" aria-live="polite">
        {r && (
          <div className="mt-3 rounded-xl bg-gray-800 p-4">
            {r.error ? <p className="text-red-300">{r.error}</p> : <>
              <p className={`font-display text-xl font-bold ${TONO[ESTADOS[r.estado].tono].split(' ')[0]}`}>{r.titulo}</p>
              <p className="mt-1 text-sm text-gray-200">{r.detalle}</p>
            </>}
          </div>
        )}
      </div>
    </form>
  )
}

function Detalle({ a }) {
  const fotos = [...new Set((a.pagos || []).map((p) => p.foto).filter((u) => /^https:\/\//.test(u)))]
  return (
    <div className="grid gap-5 border-t border-gray-800 bg-gray-950/50 p-4 md:grid-cols-2">
      <section>
        <h3 className="mb-1 text-sm font-semibold text-gray-300">Lo que dijo el banco</h3>
        <dl>
          <Dato t="Quién pagó">{a.nombre || 'No lo dice'}</Dato>
          <Dato t="Entró">{fechaEcuador(a.fecha)}</Dato>
          <Dato t="Valor">{formatoUSD(a.valor)}</Dato>
          <Dato t="Banco">{bancoCorto(a.banco)}</Dato>
          <Dato t={a.banco === 'PayPhone' ? 'Transacción' : 'Comprobante'}>{a.comprobante || 'No lo dice'}</Dato>
          {a.link_celular && <Dato t="Link enviado a">{a.link_celular}</Dato>}
        </dl>
      </section>
      <section>
        <h3 className="mb-1 text-sm font-semibold text-gray-300">{a.pagos.length ? 'Pedido relacionado' : 'Todavía sin pedido'}</h3>
        {!a.pagos.length && (
          <p className="text-sm text-gray-400">
            {probableTienda(a) ? 'Nadie lo ha consultado desde el inbox: lo más probable es que sea de la tienda (Jackeline). ' : ''}
            Cuando se registre el pedido, se relaciona solo.
          </p>
        )}
        {a.pagos.map((p) => (
          <dl key={p.pago_id} className="mb-3">
            <Dato t="Pedido"><Link className="text-mandarina-400 underline" href={`/dashboard/pedido/${encodeURIComponent(p.pedido)}`}>{p.pedido}</Link></Dato>
            <Dato t="Cliente">{p.cliente || 'Sin nombre'}, {p.celular || 'sin celular'}</Dato>
            <Dato t="Registrado">{fechaEcuador(p.registrado)}, {formatoUSD(p.monto)}</Dato>
            <Dato t="Relacionado por">{REGLA[p.regla]}</Dato>
          </dl>
        ))}
        {a.repetidos.length > 0 && <p className="text-sm text-amber-300">El mismo cliente tiene otro pago igual en {a.repetidos.join(', ')}. Revisa si es el mismo.</p>}
        {fotos.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="mr-3 text-sm text-mandarina-400 underline">Ver foto del comprobante</a>)}
      </section>
    </div>
  )
}

const REJILLA = 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 px-4 py-3 text-left md:grid-cols-[7rem_minmax(0,1.3fr)_5.5rem_6rem_minmax(0,1.3fr)_8.5rem] md:items-center'

export default function BancoPedidos() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('todos')
  const [banco, setBanco] = useState('')
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState(null)
  const [ver, setVer] = useState(PAGINA)

  const cargar = useCallback(async () => {
    setError('')
    try {
      const r = await fetch('/api/banco-pedidos', { cache: 'no-store' })
      const d = await r.json()
      if (!d.ok) throw new Error(r.status === 403 ? 'Esta pantalla no está disponible para tu usuario.' : d.error)
      setDatos(d)
    } catch (e) { setError(e.message || 'No se pudo cargar') }
  }, [])
  useEffect(() => { cargar() }, [cargar])
  useEffect(() => { setVer(PAGINA); setAbierto(null) }, [tab, banco, q])

  const { avisos, consultas, bancos } = useMemo(() => {
    const t = normal(q).replace(',', '.')
    const coincide = (campos) => !t || campos.some((c) => normal(c).includes(t))
    const todos = datos?.avisos || []
    return {
      bancos: [...new Set(todos.map((a) => a.banco))].sort(),
      avisos: todos.filter((a) => (!banco || a.banco === banco) && coincide([a.nombre, a.comprobante, Number(a.valor).toFixed(2), a.link_celular,
        ...a.pagos.flatMap((p) => [p.pedido, p.cliente, p.celular])])),
      consultas: (datos?.consultas || []).filter((c) => coincide([c.nombre, c.comprobante, Number(c.valor).toFixed(2), c.celular, c.pedido_id, c.detalle])),
    }
  }, [datos, banco, q])

  const TABS = [
    ['todos', 'Pagos del banco', avisos],
    ['con', 'Con pedido', avisos.filter((a) => estadoAviso(a) === 'con')],
    ['sin', 'Sin pedido', avisos.filter((a) => estadoAviso(a) === 'sin')],
    ['doble', 'Usado dos veces', avisos.filter((a) => estadoAviso(a) === 'doble')],
    ['loop', 'Consultas del loop', consultas],
  ]
  const lista = TABS.find((t) => t[0] === tab)[2]

  if (error && !datos) return (
    <div className="mx-auto max-w-5xl p-4"><p role="alert" className="card p-5 text-gray-200">{error}</p></div>
  )
  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4">
      <header className="flex flex-wrap items-start justify-between gap-3 pt-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Banco y pedidos</h1>
          <p className="text-sm text-gray-400">Pagos de los últimos 60 días.{datos?.corte ? ` El último aviso del banco es del ${fechaEcuador(datos.corte)}.` : ''}</p>
        </div>
        <button onClick={cargar} className="btn-secondary text-sm">Actualizar</button>
      </header>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <Consulta />
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_13rem]">
        <input className="input" type="search" aria-label="Buscar" placeholder="Nombre, celular, valor, pedido o comprobante" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" aria-label="Banco" value={banco} disabled={tab === 'loop'} onChange={(e) => setBanco(e.target.value)}>
          <option value="">Todos los bancos</option>
          {bancos.map((b) => <option key={b} value={b}>{bancoCorto(b)}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, t, l]) => (
          <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}
            className={`min-h-[44px] rounded-xl border px-3.5 text-sm font-semibold transition-colors ${tab === k ? 'border-white bg-white text-gray-950' : 'border-gray-700 text-gray-300 hover:bg-gray-800'}`}>
            {t} ({datos ? l.length : '…'})
          </button>
        ))}
      </div>
      <div className="card divide-y divide-gray-800 overflow-hidden">
        {!datos && <p className="p-6 text-gray-400">Cargando…</p>}
        {datos && !lista.length && (
          <p className="p-6 text-gray-400">{tab === 'loop' && !q ? 'El loop todavía no ha consultado ningún pago.' : tab === 'doble' && !q && !banco ? 'Ningún pago está usado dos veces.' : 'No hay pagos con esos filtros.'}</p>
        )}
        {tab === 'loop' ? lista.slice(0, ver).map((c) => (
          <div key={c.id} className="space-y-1 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-white"><b>{formatoUSD(c.valor)}</b> {c.nombre || ''}<span className="text-sm text-gray-400"> {[c.comprobante && `comp. ${c.comprobante}`, c.celular && `0${c.celular}`, c.pedido_id].filter(Boolean).join(', ')}</span></p>
              <Chip cls={TONO[ESTADOS[c.estado]?.tono || 'no']}>{ESTADOS[c.estado]?.titulo || c.estado}</Chip>
            </div>
            <p className="text-sm text-gray-300">{c.detalle}</p>
            <p className="text-xs text-gray-400">{fechaEcuador(c.creado_en)}{c.regla_actual ? `. Con las reglas de hoy, el loop ${c.regla_actual === 'confirmar' ? 'confirmó' : 'te preguntó'}.` : ''}</p>
          </div>
        )) : lista.slice(0, ver).map((a) => {
          const e = AVISO[estadoAviso(a)], si = abierto === a.id, p = a.pagos[0]
          return (
            <div key={a.id}>
              <button aria-expanded={si} onClick={() => setAbierto(si ? null : a.id)} className={`${REJILLA} w-full hover:bg-gray-800/60`}>
                <span className="order-5 text-sm text-gray-400 md:order-none">{fechaEcuador(a.fecha)}</span>
                <span className="order-1 truncate font-semibold text-white md:order-none">{a.nombre || 'Sin nombre'}</span>
                <span className="order-2 text-right font-semibold tabular-nums text-white md:order-none">{formatoUSD(a.valor)}</span>
                <span className="order-4 text-right text-sm text-gray-300 md:order-none md:text-left">{bancoCorto(a.banco)}</span>
                <span className="order-3 min-w-0 text-sm md:order-none">
                  {p ? <><b className="block truncate text-white">{p.pedido}{a.pagos.length > 1 ? ` y ${a.pagos.length - 1} más` : ''}</b><span className="block truncate text-gray-400">{p.cliente || 'Sin nombre'}</span><span className="block text-gray-400">{p.celular || 'Sin celular'}</span></>
                    : <span className="text-gray-400">{probableTienda(a) ? 'Probable: tienda, Jackeline' : 'Todavía sin pedido'}</span>}
                </span>
                <span className="order-6 text-right md:order-none"><Chip cls={e.cls}>{e.txt}</Chip></span>
              </button>
              {si && <Detalle a={a} />}
            </div>
          )
        })}
      </div>
      {lista.length > ver && <button onClick={() => setVer(ver + PAGINA)} className="btn-secondary w-full">Ver {Math.min(PAGINA, lista.length - ver)} más</button>}
      <p className="text-sm text-gray-400">Solo consulta: no crea pedidos ni registra pagos.</p>
    </div>
  )
}
