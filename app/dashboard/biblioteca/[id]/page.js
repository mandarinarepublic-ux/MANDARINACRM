'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { pesoLegible } from '@/lib/subirDiseno'
import { formatFechaCorta, parseFecha } from '@/lib/parseFecha'
import { iconoExt, esBordado } from '@/lib/biblioteca'
import { puedeSubirBiblioteca } from '@/lib/disenos'
import SubirBiblioteca from '@/components/SubirBiblioteca'
import ExponerWeb from '@/components/ExponerWeb'
import MarcasPieza from '@/components/orquestador/MarcasPieza'
import { useEsCelular } from '@/lib/useEsCelular'
import { MENSAJE_SOLO_COMPUTADORA } from '@/lib/dispositivo'

const fecha = (v) => formatFechaCorta(parseFecha(v))

/** Ficha de un diseño: muestra, archivos con Descargar, dónde se usó y (ADMIN) últimas descargas. */
export default function FichaDisenoPage() {
  const router = useRouter()
  const { id } = useParams()
  const [estado, setEstado] = useState('cargando') // cargando | ok | noExiste | error
  const [ficha, setFicha] = useState(null)
  const [verFoto, setVerFoto] = useState(false) // visor a pantalla completa
  const [rol, setRol] = useState('')
  const [agregando, setAgregando] = useState(false)
  const [recargar, setRecargar] = useState(0)
  const [quitar, setQuitar] = useState('') // '' | confirmar | quitando | error
  const celular = useEsCelular()

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem('mp_user') || 'null')
      if (!u) router.push('/')
      else setRol(u.rol || '')
    } catch { router.push('/') }
  }, [router])

  useEffect(() => {
    if (recargar === 0) setFicha(null)
    if (!/^\d+$/.test(String(id))) { setEstado('noExiste'); return }
    if (recargar === 0) setEstado('cargando')
    let vivo = true
    fetch(`/api/disenos/${id}`, { cache: 'no-store' })
      .then(async (r) => {
        if (!vivo) return
        if (r.status === 404 || r.status === 400) return setEstado('noExiste')
        const j = await r.json().catch(() => ({}))
        if (!r.ok) return setEstado('error')
        setFicha(j.ficha)
        setEstado('ok')
      })
      .catch(() => vivo && setEstado('error'))
    return () => { vivo = false }
  }, [id, recargar])

  const volver = <Link href="/dashboard/biblioteca" className="text-mandarina-400 text-sm hover:underline inline-block min-h-[40px] leading-[40px]">← Volver a la biblioteca</Link>

  if (estado === 'cargando') return <div className="p-4 text-sm text-gray-400">Cargando…</div>
  if (estado === 'noExiste') {
    return (
      <div className="max-w-xl mx-auto p-4 space-y-3">
        {volver}
        <div className="card p-6 text-center">
          <div className="text-4xl mb-2">🔍</div>
          <div className="text-white font-semibold">404 · No encontramos ese diseño</div>
          <div className="text-sm text-gray-400 mt-1">No existe o ya lo quitaron de la biblioteca.</div>
        </div>
      </div>
    )
  }
  if (estado === 'error') {
    return (
      <div className="max-w-xl mx-auto p-4 space-y-3">
        {volver}
        <div className="card p-6 text-center text-sm text-red-300" role="alert">No se pudo cargar el diseño. Vuelve a intentar en un momento.</div>
      </div>
    )
  }

  const principal = ficha.archivos.find((a) => a.id === ficha.archivo_aprobado_id) || ficha.archivos[ficha.archivos.length - 1]
  const archivoDe = new Map(ficha.archivos.map((a) => [a.id, a]))

  return (
    <div className="max-w-3xl mx-auto p-3 sm:p-4 space-y-4">
      {volver}
      <div className="card p-4 flex flex-col sm:flex-row gap-4">
        {ficha.muestra_url ? (
          <button type="button" onClick={() => setVerFoto(true)} aria-label="Ver la foto en grande"
            className="w-full sm:w-72 aspect-square rounded-lg bg-[#f8f6f2] flex items-center justify-center overflow-hidden flex-shrink-0 cursor-zoom-in">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ficha.muestra_url} alt={ficha.nombre} className="w-full h-full object-contain p-2" />
          </button>
        ) : (
          <div className="w-full sm:w-56 h-56 rounded-lg bg-gray-900 flex items-center justify-center overflow-hidden flex-shrink-0 text-7xl">
            <span aria-hidden="true">{iconoExt(principal?.ext)}</span>
          </div>
        )}
        {verFoto && ficha.muestra_url && <VisorFoto src={ficha.muestra_url} alt={ficha.nombre} cerrar={() => setVerFoto(false)} />}
        <div className="min-w-0">
          <h1 className="text-xl font-display font-bold text-white break-words">{ficha.nombre}</h1>
          {(ficha.franquicia || ficha.personaje) && (
            <div className="text-sm text-mandarina-300 mt-1">{[ficha.franquicia, ficha.personaje].filter(Boolean).join(' · ')}</div>
          )}
          <div className="text-sm text-gray-400 mt-1">
            {[ficha.area, ficha.origen, ficha.creado_en && `Agregado ${fecha(ficha.creado_en)}`].filter(Boolean).join(' · ')}
          </div>
          {ficha.variantes.length > 0 && (
            <div className="text-sm text-gray-300 mt-2">
              {ficha.variantes.length} {ficha.variantes.length === 1 ? 'variante' : 'variantes'}:{' '}
              {ficha.variantes.map((v) => (
                <Link key={v.id} href={`/dashboard/biblioteca/${v.id}`} className="text-mandarina-400 hover:underline mr-2">{v.nombre}</Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <section className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-sm font-semibold text-white">Archivos</h2>
          {puedeSubirBiblioteca({ rol }) && (
            <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm" onClick={() => setAgregando(true)}>➕ Agregar archivos</button>
          )}
        </div>
        {agregando && (
          <SubirBiblioteca disenoId={ficha.id} cerrar={() => setAgregando(false)} alTerminar={() => setRecargar((n) => n + 1)} />
        )}
        {ficha.archivos.length === 0 && <p className="text-sm text-gray-400">Este diseño no tiene archivos disponibles.</p>}
        {celular && ficha.archivos.length > 0 && <p className="text-sm text-amber-300 mb-1">📵 {MENSAJE_SOLO_COMPUTADORA}</p>}
        <ul className="divide-y divide-gray-700">
          {[...ficha.archivos].sort(porTalla).map((a) => (
            <li key={a.id} className="py-3 flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase font-semibold bg-gray-700 text-gray-100 rounded px-1.5 py-0.5">{a.ext}</span>
              <div className="min-w-0 flex-1 basis-40">
                <div className="text-sm text-white truncate">{a.nombre_original}</div>
                <div className="text-xs text-gray-400">{a.talla ? `${a.talla} · ` : ''}v{a.version} · {pesoLegible(a.bytes)}{a.estado === 'aprobada' ? ' · aprobada' : ''}</div>
                {!esBordado(a.ext) && <MarcasPieza archivo={a} puede={puedeSubirBiblioteca({ rol })} />}
              </div>
              {celular ? (
                <span className="text-xs text-gray-400">📵 Solo desde la computadora</span>
              ) : <>
              <a href={`/api/disenos/archivo/${a.id}`} className="btn-primary min-h-[44px] px-4 inline-flex items-center text-sm">Descargar</a>
              {esBordado(a.ext) && (
                <a href={`/api/disenos/archivo/${a.id}?usb=1`} className="btn-secondary min-h-[44px] px-4 inline-flex items-center text-sm">Descargar para USB</a>
              )}
              </>}
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-4">
        <h2 className="text-sm font-semibold text-white mb-2">Dónde se usó</h2>
        {ficha.prendas.length === 0 && <p className="text-sm text-gray-400">Todavía no se ha usado en ninguna prenda.</p>}
        <ul className="divide-y divide-gray-700">
          {usosPorPedido(ficha.prendas).map((p) => (
            <li key={`${p.pedido_id || p.item_id}-${p.area}-${p.archivo_id}`} className="py-2 flex flex-wrap items-center gap-2 text-sm">
              <Link href={`/dashboard/historial?q=${encodeURIComponent(p.pedido_id || '')}`} className="text-mandarina-400 hover:underline min-h-[40px] inline-flex items-center">{p.pedido_id || p.item_id}</Link>
              <span className="text-gray-300">{p.area}</span>
              {p.n > 1 && <span className="text-xs text-gray-200 bg-gray-700 rounded px-1.5 py-0.5">{p.n} prendas</span>}
              <span className="text-xs text-gray-400">v{archivoDe.get(p.archivo_id)?.version ?? '?'}{p.lleva_cambios ? ' · lleva cambios' : ''} · {fecha(p.fijado_en)}</span>
            </li>
          ))}
        </ul>
      </section>

      {puedeSubirBiblioteca({ rol }) && <ExponerWeb diseno={ficha} />}

      {rol === 'ADMIN' && (
        <section className="card p-4 border-red-900/60">
          <h2 className="text-sm font-semibold text-white mb-1">Quitar de la biblioteca</h2>
          <p className="text-xs text-gray-400 mb-3">
            Para basura o archivos subidos por error. Deja de salir en la biblioteca y en las búsquedas
            {ficha.variantes.length > 0 ? ` (junto con sus ${ficha.variantes.length} variantes)` : ''}.
            No se borra el archivo: si alguien lo vuelve a subir, regresa.
            {ficha.prendas.length > 0 ? ` Ojo: se usó en ${ficha.prendas.length} ${ficha.prendas.length === 1 ? 'prenda' : 'prendas'}; Producción lo sigue viendo ahí.` : ''}
          </p>
          {quitar === 'confirmar' || quitar === 'quitando' ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={quitar === 'quitando'}
                className="min-h-[44px] px-4 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold disabled:opacity-60"
                onClick={async () => {
                  setQuitar('quitando')
                  try {
                    const r = await fetch(`/api/disenos/${ficha.id}`, { method: 'DELETE' })
                    if (!r.ok) throw new Error()
                    router.push('/dashboard/biblioteca')
                  } catch { setQuitar('error') }
                }}>
                {quitar === 'quitando' ? 'Quitando…' : 'Sí, quitar este diseño'}
              </button>
              <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm" disabled={quitar === 'quitando'} onClick={() => setQuitar('')}>Cancelar</button>
            </div>
          ) : (
            <button type="button" className="min-h-[44px] px-4 rounded-lg border border-red-700 text-red-300 hover:bg-red-900/30 text-sm font-semibold"
              onClick={() => setQuitar('confirmar')}>🗑️ Quitar de la biblioteca</button>
          )}
          {quitar === 'error' && <p className="text-xs text-red-300 mt-2" role="alert">No se pudo quitar. Vuelve a intentar.</p>}
        </section>
      )}

      {Array.isArray(ficha.descargas) && (
        <section className="card p-4">
          <h2 className="text-sm font-semibold text-white mb-2">Últimas descargas</h2>
          {ficha.descargas.length === 0 && <p className="text-sm text-gray-400">Nadie lo ha descargado todavía.</p>}
          <ul className="divide-y divide-gray-700">
            {ficha.descargas.map((d) => (
              <li key={d.id} className="py-2 text-sm text-gray-300">
                {fecha(d.en)} · usuario {d.usuario_id}{d.usb ? ' · USB' : ''}{d.item_id ? ` · ${d.item_id}` : ''}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

// «Dónde se usó»: una fila por pedido + área + versión, no una por prenda (un pedido de
// 6 buzos con el mismo diseño se veía 6 veces igual y parecía repetido).
function usosPorPedido(prendas) {
  const grupos = new Map()
  for (const p of prendas) {
    const k = `${p.pedido_id || p.item_id}|${p.area}|${p.archivo_id}`
    const g = grupos.get(k)
    if (!g) grupos.set(k, { ...p, n: 1 })
    else {
      g.n += 1
      g.lleva_cambios = g.lleva_cambios || p.lleva_cambios
      if (String(p.fijado_en) > String(g.fijado_en)) g.fijado_en = p.fijado_en
    }
  }
  return [...grupos.values()]
}

// Archivos de la carga masiva: ordenados por talla (3.8in, 4.8in…) y luego por formato.
function porTalla(a, b) {
  const n = (t) => (t ? parseFloat(t) : Infinity)
  return n(a.talla) - n(b.talla) || String(a.ext).localeCompare(String(b.ext)) || a.version - b.version
}

/** La foto a pantalla completa. Se cierra tocando en cualquier lado o con Escape. */
function VisorFoto({ src, alt, cerrar }) {
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') cerrar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [cerrar])
  return (
    <div role="dialog" aria-modal="true" aria-label={alt} onClick={cerrar}
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="max-w-full max-h-full object-contain bg-[#f8f6f2] rounded-lg p-3" />
      <button type="button" onClick={cerrar} className="absolute top-3 right-3 btn-secondary min-h-[44px] px-4">Cerrar ✕</button>
    </div>
  )
}
