'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { pesoLegible } from '@/lib/subirDiseno'
import { iconoExt, esBusqueda, esDeEstaSemana, ESPERA_BUSQUEDA_MS, MIN_BUSQUEDA } from '@/lib/biblioteca'

/** Biblioteca de diseños: buscador + lista. Todos los roles; el servidor manda en los permisos. */
export default function BibliotecaPage() {
  const router = useRouter()
  const [rol, setRol] = useState(null)
  const [texto, setTexto] = useState('')
  const [intento, setIntento] = useState(0)
  const [estado, setEstado] = useState('cargando') // cargando | ok | error
  const [datos, setDatos] = useState({ disenos: [], limite: 0 })
  const seq = useRef(0)

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem('mp_user') || 'null')
      if (!u) router.push('/')
      else setRol(u.rol || '')
    } catch { router.push('/') }
  }, [router])

  // Espera de 300 ms antes de pedir; con menos de 2 letras se piden los más recientes.
  useEffect(() => {
    if (rol === null) return
    const mia = ++seq.current
    setEstado('cargando')
    const t = setTimeout(async () => {
      try {
        const q = esBusqueda(texto) ? `?q=${encodeURIComponent(texto.trim())}` : ''
        const res = await fetch(`/api/disenos${q}`, { cache: 'no-store' })
        const j = await res.json().catch(() => ({}))
        if (mia !== seq.current) return
        if (!res.ok) throw new Error(j.error || 'No se pudo buscar')
        setDatos({ disenos: j.disenos || [], limite: j.limite || 0 })
        setEstado('ok')
      } catch {
        if (mia === seq.current) setEstado('error')
      }
    }, ESPERA_BUSQUEDA_MS)
    return () => clearTimeout(t)
  }, [texto, rol, intento])

  const buscando = esBusqueda(texto)
  const esAdmin = rol === 'ADMIN'
  const { nuevos, resto } = useMemo(() => {
    if (!esAdmin || buscando) return { nuevos: [], resto: datos.disenos }
    return {
      nuevos: datos.disenos.filter((d) => esDeEstaSemana(d.creado_en)),
      resto: datos.disenos.filter((d) => !esDeEstaSemana(d.creado_en)),
    }
  }, [datos, esAdmin, buscando])

  if (rol === null) return <div className="p-4 text-sm text-gray-400">Cargando…</div>
  const llegoAlTope = estado === 'ok' && datos.limite > 0 && datos.disenos.length >= datos.limite

  return (
    <div className="max-w-5xl mx-auto p-3 sm:p-4 space-y-4">
      <div>
        <h1 className="text-xl font-display font-bold text-white">🎨 Biblioteca de diseños</h1>
        <p className="text-sm text-gray-400">Busca por nombre, archivo o número de pedido.</p>
      </div>
      <input
        className="input w-full min-h-[44px]"
        type="search"
        inputMode="search"
        placeholder="Ej.: Goku, escudo, MAN-AND-7028"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        aria-label="Buscar diseños"
      />

      {texto.trim().length > 0 && !buscando && (
        <p className="text-xs text-gray-400">Escribe al menos {MIN_BUSQUEDA} letras para buscar.</p>
      )}
      {estado === 'cargando' && <div className="card p-6 text-center text-sm text-gray-400">Buscando…</div>}
      {estado === 'error' && (
        <div className="card p-6 text-center text-sm text-red-300" role="alert">
          No se pudo cargar la biblioteca. Revisa tu conexión y vuelve a intentar.
          <div className="mt-3"><button className="btn-secondary min-h-[44px] px-4" onClick={() => setIntento((n) => n + 1)}>Reintentar</button></div>
        </div>
      )}
      {estado === 'ok' && datos.disenos.length === 0 && (
        <div className="card p-6 text-center text-sm text-gray-400">
          {buscando ? `No hay diseños que coincidan con «${texto.trim()}».` : 'Todavía no hay diseños en la biblioteca.'}
        </div>
      )}

      {estado === 'ok' && nuevos.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-mandarina-400 mb-2">Agregado esta semana</h2>
          <Lista items={nuevos} />
        </section>
      )}
      {estado === 'ok' && resto.length > 0 && (
        <section>
          {nuevos.length > 0 && <h2 className="text-sm font-semibold text-gray-300 mb-2">Anteriores</h2>}
          <Lista items={resto} />
        </section>
      )}
      {llegoAlTope && (
        <p className="text-xs text-gray-400 text-center">Mostrando los {datos.disenos.length} más recientes; afina la búsqueda.</p>
      )}
    </div>
  )
}

function Lista({ items }) {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {items.map((d) => (
        <li key={d.id}>
          <Link href={`/dashboard/biblioteca/${d.id}`} className="card p-3 flex items-center gap-3 min-h-[64px] hover:border-gray-600 transition-colors">
            <div className="w-16 h-16 rounded-lg bg-gray-900 flex items-center justify-center overflow-hidden flex-shrink-0 text-3xl">
              {d.muestra_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={d.muestra_url} alt={d.nombre} loading="lazy" className="w-full h-full object-cover" />
                : <span aria-hidden="true">{iconoExt(d.archivo?.ext)}</span>}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-white font-semibold text-sm truncate">{d.nombre}</div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                {d.archivo?.ext && <span className="text-[11px] uppercase font-semibold bg-gray-700 text-gray-100 rounded px-1.5 py-0.5">{d.archivo.ext}</span>}
                {d.archivo?.bytes != null && <span className="text-xs text-gray-400">{pesoLegible(d.archivo.bytes)}</span>}
                {d.variantes > 0 && <span className="text-xs text-gray-400">{d.variantes} {d.variantes === 1 ? 'variante' : 'variantes'}</span>}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
