'use client'
// Publicar en la web: primero se dice si es para BORDADO o para DTF y luego se tocan los que gustan.
// Bordado = lo que tiene .DST, dibujado sin fondo desde sus puntadas (lib/dst.js). DTF = lo imprimible,
// con el fondo liso quitado (lib/imagenWeb.js). Nada sale en la web sin un ADMIN.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { esBusqueda, ESPERA_BUSQUEDA_MS } from '@/lib/biblioteca'
import { CATEGORIAS_WEB, MAX_POR_TANDA } from '@/lib/vitrina'
import { lienzoDeArchivo, quitarFondo, recortar } from '@/lib/imagenWeb'
import SubirBiblioteca from '@/components/SubirBiblioteca'
import { agruparColores, coloresDeFoto, dibujarDST, leerDST, nombreBonito } from '@/lib/dst'

const COMUNES = [
  ['mandarina', 'Web Mandarina', { coleccion: 'mandarina' }],
  ['anime', 'Anime y personajes', { coleccion: 'anime' }],
  ['clientes', 'Hechos para clientes', { origen: 'clientes' }],
  ['todos', 'Todos', {}],
]
const GRUPOS = {
  BORDADO: [['propios', 'Nuestros', { coleccion: 'bordados_propios', origen: 'nuestros' }], ...COMUNES],
  DTF: [['dtf', 'Diseños DTF', { coleccion: 'dtf' }], ...COMUNES.slice(0, 1), ['otras', 'Otras carpetas', { coleccion: 'otras' }], ...COMUNES.slice(1)],
}
const TEC = {
  BORDADO: ['🧵 Para bordado', 'Todo lo que tiene archivo .DST', 'dst'],
  DTF: ['🎨 Para DTF', 'Imágenes y artes para imprimir: PNG, JPG, PDF, AI, PSD…', 'dtf'],
}
const MAX_ELEGIDOS = 50
const YA = { CANDIDATO: 'Por aprobar', APROBADO: 'En la web' }

async function pedir(url, opciones) {
  const r = await fetch(url, opciones)
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Se cortó la conexión. Vuelve a intentar.')
  return r
}

async function leerFoto(id) {
  const bmp = await createImageBitmap(await (await pedir(`/api/disenos/${id}/vitrina/fuente?que=foto`)).blob())
  const c = document.createElement('canvas')
  const k = Math.min(1, 500 / Math.max(bmp.width, bmp.height))
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  const x = c.getContext('2d')
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height)
  return x.getImageData(0, 0, c.width, c.height)
}

const aWebp = (c) => {
  const webp = c.toDataURL('image/webp', 0.9)
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png')
}

const pintar = (p, colores) => aWebp(dibujarDST(document.createElement('canvas'), p.bloques, p.grupo.map((g) => colores[g])))

/** DTF: la imagen con o sin fondo, recortada a lo dibujado; el alto sale del ancho. */
function armarDTF(lienzo, sinFondo, ancho_cm) {
  const q = sinFondo ? quitarFondo(lienzo) : { lienzo, conFondo: null }
  const c = recortar(q.lienzo)
  const k = Math.min(1, 40 / (Number(ancho_cm) * c.height / c.width || 1)) // ni el alto pasa de 40 cm
  const w = Math.max(1, Math.round(Number(ancho_cm) * k * 10) / 10)
  return { imagen: aWebp(c), px: Math.max(c.width, c.height), razon: c.height / c.width, ancho_cm: String(w), alto_cm: String(Math.max(1, Math.round(w * c.height / c.width * 10) / 10)), conFondo: q.conFondo }
}

async function prepararDTF(d) {
  const lienzo = await lienzoDeArchivo(await (await pedir(`/api/disenos/${d.id}/vitrina/fuente?que=arte`)).blob())
  const sinFondo = quitarFondo(lienzo).papel // de entrada solo se quita el papel blanco o negro: un fondo de color suele ser parte del arte
  return { id: d.id, d, lienzo, sinFondo, nombre: nombreBonito(d.nombre), categoria: d.coleccion === 'anime' || d.franquicia ? 'Personajes' : '', ...armarDTF(lienzo, sinFondo, 20) }
}

async function preparar(d) {
  if (d.tec === 'DTF') return prepararDTF(d)
  const dst = leerDST(await (await pedir(`/api/disenos/${d.id}/vitrina/fuente?que=dst`)).arrayBuffer())
  const foto = await leerFoto(d.id).catch(() => null) // sin foto se dibuja con colores de reserva
  const p = { id: d.id, d, bloques: dst.bloques, ...agruparColores(foto ? coloresDeFoto(dst.bloques, foto) : dst.bloques.map(() => null)) }
  const medida = (n) => String(Math.min(40, Math.max(1, n)))
  return {
    ...p, imagen: pintar(p, p.colores), nombre: nombreBonito(d.nombre), categoria: d.coleccion === 'anime' || d.franquicia ? 'Personajes' : '',
    ancho_cm: medida(dst.ancho_cm), alto_cm: medida(dst.alto_cm), grande: dst.ancho_cm > 40 || dst.alto_cm > 40,
  }
}

const aviso = (d) => (d.origen === 'cliente' ? 'Hecho para un cliente' : d.franquicia || d.origen === 'personaje' ? 'Personaje con dueño' : d.origen === 'marca' ? 'Es una marca' : d.origen === 'tercero' || d.coleccion === 'anime' ? 'Archivo comprado' : '')

export default function ElegirBordadosPage() {
  const [tec, setTec] = useState('') // '' = todavía no dice si es bordado o DTF
  const [grupo, setGrupo] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState({ estado: 'cargando', items: [], hayMas: false, error: '' })
  const [vez, setVez] = useState(0)
  const [enVitrina, setEnVitrina] = useState({}) // id → estado
  const [esAdmin, setEsAdmin] = useState(false)
  const [elegidos, setElegidos] = useState(new Map()) // id → diseño
  const [piezas, setPiezas] = useState(null) // null = eligiendo; arreglo = revisando
  const [trabajo, setTrabajo] = useState('')
  const [msj, setMsj] = useState(null) // { mal, texto }
  const [deClientes, setDeClientes] = useState(false)
  const [oscuro, setOscuro] = useState(false)
  const seq = useRef(0)

  const cargarVitrina = () => pedir('/api/disenos/vitrina', { cache: 'no-store' }).then((r) => r.json())
    .then((j) => { setEnVitrina(Object.fromEntries(j.filas.map((f) => [f.diseno_id, f.estado]))); setEsAdmin(j.esAdmin) })
    .catch((e) => setMsj({ mal: true, texto: e.message }))
  useEffect(() => { cargarVitrina() }, [])

  const url = (desde) => {
    const p = new URLSearchParams({ tipo: TEC[tec][2], ...GRUPOS[tec].find((g) => g[0] === grupo)[2] })
    if (esBusqueda(texto)) p.set('q', texto.trim())
    if (desde) p.set('desde', String(desde))
    return `/api/disenos?${p}`
  }
  const traer = async (desde) => {
    const mia = desde ? seq.current : ++seq.current
    setLista((l) => (desde ? { ...l, estado: 'mas' } : { estado: 'cargando', items: [], hayMas: false, error: '' }))
    try {
      const j = await (await pedir(url(desde), { cache: 'no-store' })).json()
      if (mia !== seq.current) return
      setLista((l) => ({ estado: 'ok', items: desde ? [...l.items, ...j.disenos] : j.disenos, hayMas: j.disenos.length >= j.limite, error: '' }))
    } catch (e) { if (mia === seq.current) setLista((l) => ({ ...l, estado: 'error', error: e.message })) }
  }
  useEffect(() => {
    if (!tec) return
    const t = setTimeout(() => traer(0), ESPERA_BUSQUEDA_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tec, grupo, texto, vez])

  const elegirTec = (t) => { if (t !== tec) { seq.current++; setLista({ estado: 'cargando', items: [], hayMas: false, error: '' }); setTec(t); setGrupo(GRUPOS[t][0][0]) } setMsj(null) }

  const marcar = (d) => {
    setMsj(null)
    if (!elegidos.has(d.id) && elegidos.size >= MAX_ELEGIDOS) return setMsj({ mal: true, texto: `Van ${MAX_ELEGIDOS}. Termina con estos y después eliges más.` })
    setElegidos((m) => { const n = new Map(m); if (!n.delete(d.id)) n.set(d.id, { ...d, tec }); return n })
  }

  async function revisar() {
    setMsj(null)
    const todos = [...elegidos.values()], listas = new Array(todos.length), mal = []
    let sig = 0, van = 0
    setTrabajo(`Dibujando 0 de ${todos.length}…`)
    const obrero = async () => {
      while (sig < todos.length) {
        const i = sig++
        try { listas[i] = await preparar(todos[i]) } catch (e) { mal.push(`«${todos[i].nombre}»: ${e.message}`) }
        setTrabajo(`Dibujando ${++van} de ${todos.length}…`)
      }
    }
    await Promise.all(Array.from({ length: 5 }, obrero)) // casi todo es esperar la descarga
    const salen = listas.filter(Boolean)
    setTrabajo('')
    if (mal.length) setMsj({ mal: true, texto: `No se pudo con ${mal.length}. ${mal.slice(0, 3).join(' ')}` })
    if (salen.length) { setPiezas(salen); window.scrollTo(0, 0) }
  }

  const cambiar = (id, x) => setPiezas((l) => l.map((p) => (p.id === id ? { ...p, ...x } : p)))
  const cambiarColor = (p, i, c) => { const colores = p.colores.map((o, k) => (k === i ? c : o)); cambiar(p.id, { colores, imagen: pintar(p, colores) }) }
  async function cambiarImagen(p, e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try { const lienzo = await lienzoDeArchivo(f); cambiar(p.id, { lienzo, ...armarDTF(lienzo, p.sinFondo, p.ancho_cm) }) } catch { setMsj({ mal: true, texto: 'No se pudo leer esa imagen. Usa un PNG o un JPG.' }) }
  }
  const quitar = (id) => {
    setPiezas((l) => { const n = l.filter((p) => p.id !== id); return n.length ? n : null })
    setElegidos((m) => { const n = new Map(m); n.delete(id); return n })
  }

  async function guardar(publicar) {
    const falta = piezas.find((p) => p.nombre.trim().length < 2 || !p.categoria)
    if (falta) {
      setMsj({ mal: true, texto: `Falta el nombre o la categoría de «${falta.nombre || falta.d.nombre}».` })
      document.getElementById(`pieza-${falta.id}`)?.scrollIntoView({ block: 'center' })
      return
    }
    setMsj(null)
    const versiones = {}, mal = []
    let listos = 0, problema = ''
    for (const p of piezas) {
      setTrabajo(`Guardando ${Object.keys(versiones).length + mal.length + 1} de ${piezas.length}…`)
      try {
        const { nombre, categoria, ancho_cm, alto_cm, imagen } = p
        const j = await (await pedir(`/api/disenos/${p.id}/vitrina`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre, categoria, tecnica: p.d.tec, ancho_cm, alto_cm, imagen }),
        })).json()
        versiones[p.id] = j.version
      } catch (e) { mal.push({ id: p.id, error: e.message }) }
    }
    const ids = Object.keys(versiones).map(Number)
    if (publicar) {
      try {
        for (let i = 0; i < ids.length; i += MAX_POR_TANDA) {
          setTrabajo(`Poniendo en la web ${i + 1} de ${ids.length}…`)
          const j = await (await pedir('/api/disenos/vitrina', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'aprobar', ids: ids.slice(i, i + MAX_POR_TANDA), versiones, deClientes }),
          })).json()
          listos += j.listos.length
          if (j.fallos.length) problema = `${j.fallos.length} quedó en «Por aprobar»: ${j.fallos[0].error}.`
          problema = j.avisoIndice || problema
        }
      } catch (e) { problema = `${e.message} Los que faltan quedaron en «Por aprobar».` }
    }
    const quedan = piezas.filter((p) => mal.some((m) => m.id === p.id))
    if (mal.length) problema = `${mal.length} no se guardó: ${mal[0].error} ${problema}`
    const n = publicar ? listos : ids.length
    setMsj({ mal: !!problema, texto: `${n} ${publicar ? (n === 1 ? 'ya está en la web' : 'ya están en la web') : (n === 1 ? 'quedó por aprobar' : 'quedaron por aprobar')}. ${problema}`.trim() })
    setPiezas(quedan.length ? quedan : null)
    setElegidos(new Map(quedan.map((p) => [p.id, p.d])))
    setDeClientes(false); setTrabajo(''); window.scrollTo(0, 0)
    cargarVitrina()
  }

  const nClientes = piezas ? piezas.filter((p) => p.d.origen === 'cliente').length : 0
  const nAviso = piezas ? piezas.filter((p) => aviso(p.d)).length : 0
  const pastilla = (si) => `whitespace-nowrap rounded-full px-3 min-h-[40px] text-sm font-semibold border transition-colors ${si ? 'bg-mandarina-500 border-mandarina-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-200 hover:border-gray-500'}`
  return (
    <div className="max-w-6xl mx-auto p-3 sm:p-4 space-y-4">
      <Link href="/dashboard/biblioteca/vitrina" className="text-mandarina-400 text-sm hover:underline inline-block min-h-[40px] leading-[40px]">← Volver a la vitrina web</Link>
      <div>
        <h1 className="text-xl font-display font-bold text-white">{piezas ? 'Revisa cómo quedan' : 'Publicar en la web'}</h1>
        <p className="text-sm text-gray-400">{piezas ? 'A la izquierda, la foto de la biblioteca. A la derecha, como lo verá el cliente sobre la prenda.' : tec ? 'Toca los que te gusten. Puedes pasar de bordado a DTF, cambiar de grupo y buscar sin perder lo elegido.' : '¿Para qué es lo que vas a subir? En la tienda, cada uno sale en su propia sección.'}</p>
      </div>
      {msj && <div role={msj.mal ? 'alert' : 'status'} className={`rounded-lg border p-3 text-sm ${msj.mal ? 'border-red-600/50 bg-red-500/10 text-red-200' : 'border-emerald-600/50 bg-emerald-500/10 text-emerald-200'}`}>{msj.texto}</div>}

      {!piezas && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="¿Para qué es?">
          {Object.entries(TEC).map(([id, [t, ayuda]]) => (
            <button key={id} type="button" aria-pressed={tec === id} disabled={!!trabajo} onClick={() => elegirTec(id)}
              className={`rounded-xl border-2 text-left px-4 transition-colors ${tec ? 'py-3' : 'py-8'} ${tec === id ? 'border-mandarina-400 bg-mandarina-500/15' : 'border-gray-700 bg-gray-800 hover:border-gray-500'}`}>
              <span className="block text-lg font-bold text-white">{t}</span>
              <span className="block text-sm text-gray-300">{ayuda}</span>
            </button>
          ))}
        </div>
      )}
      {subiendo && <SubirBiblioteca cerrar={() => setSubiendo(false)} alTerminar={() => { setTexto(''); setGrupo('todos'); setVez((n) => n + 1); setMsj({ mal: false, texto: 'Lo que subiste sale primero en la lista. Tócalo para elegirlo.' }) }} />}

      {!piezas && tec && <>
        <div className="flex gap-2">
        <input className="input flex-1 min-w-0 min-h-[44px]" type="search" inputMode="search" placeholder="Ej.: lobo, rosa, calavera" aria-label="Buscar diseños" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm whitespace-nowrap" onClick={() => setSubiendo(true)}>⬆️ Subir el mío</button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Grupo">
          {GRUPOS[tec].map(([id, t]) => <button key={id} type="button" aria-pressed={grupo === id} className={pastilla(grupo === id)} onClick={() => setGrupo(id)}>{t}</button>)}
        </div>
        {lista.estado === 'cargando' && <div className="card p-6 text-center text-sm text-gray-400">Buscando…</div>}
        {lista.estado === 'error' && (
          <div className="card p-6 text-center text-sm text-red-300" role="alert">{lista.error}
            <div className="mt-3"><button type="button" className="btn-secondary min-h-[44px] px-4" onClick={() => setVez((n) => n + 1)}>Reintentar</button></div>
          </div>
        )}
        {lista.estado === 'ok' && !lista.items.length && <div className="card p-6 text-center text-sm text-gray-400">No hay diseños {tec === 'DTF' ? 'para DTF' : 'con .DST'} en este grupo con esa búsqueda.</div>}
        <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {lista.items.map((d) => {
            const si = elegidos.has(d.id), ya = YA[enVitrina[d.id]]
            return (
              <li key={d.id}>
                <button type="button" aria-pressed={si} disabled={!!trabajo || !!ya || !d.muestra_url} onClick={() => marcar(d)} className={`card p-0 overflow-hidden w-full text-left ${si ? 'ring-4 ring-mandarina-400' : ''}`}>
                  <span className="relative block aspect-square bg-[#f8f6f2]">
                    {d.muestra_url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={d.muestra_url} alt="" loading="lazy" className={`absolute inset-0 w-full h-full object-contain p-2 ${ya ? 'opacity-40' : ''}`} />
                      : <span className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">Sin foto</span>}
                    {!ya && d.muestra_url && <span aria-hidden="true" className={`absolute top-2 left-2 w-7 h-7 rounded border-2 flex items-center justify-center text-base font-bold ${si ? 'bg-mandarina-500 border-mandarina-500 text-white' : 'bg-white/90 border-gray-500 text-transparent'}`}>✓</span>}
                    {ya && <span className="absolute top-2 left-2 rounded bg-gray-900 text-white text-xs font-semibold px-2 py-1">{ya}</span>}
                  </span>
                  <span className="block p-2 min-w-0">
                    <span className="block text-white text-sm font-semibold truncate" title={d.nombre}>{d.nombre}</span>
                    {aviso(d) && <span className="block text-xs text-amber-300">⚠️ {aviso(d)}</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {lista.hayMas && <div className="text-center"><button type="button" className="btn-secondary min-h-[44px] px-6" disabled={lista.estado === 'mas'} onClick={() => traer(lista.items.length)}>{lista.estado === 'mas' ? 'Cargando…' : `Ver más (van ${lista.items.length})`}</button></div>}
      </>}

      {piezas && <>
        <div className="card p-3 flex flex-wrap items-center gap-3">
          <label className="text-sm text-gray-300 flex items-center gap-2">Categoría para todos
            <select className="input min-h-[44px]" value="" disabled={!!trabajo} onChange={(e) => e.target.value && setPiezas((l) => l.map((p) => ({ ...p, categoria: e.target.value })))}>
              <option value="">Elige…</option>{CATEGORIAS_WEB.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm" aria-pressed={oscuro} onClick={() => setOscuro((v) => !v)}>{oscuro ? 'Ver en prenda clara' : 'Ver en prenda oscura'}</button>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {piezas.map((p) => (
            <li key={p.id} id={`pieza-${p.id}`} className="card p-0 overflow-hidden">
              <div className="grid grid-cols-2 h-44">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <div className="relative bg-[#f8f6f2]"><img src={p.d.muestra_url} alt="Foto de la biblioteca" className="absolute inset-0 w-full h-full object-contain p-2" /></div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <div className="relative" style={{ background: oscuro ? '#20242c' : '#dfe2e6' }}><img src={p.imagen} alt={`${p.nombre} sin fondo`} className="absolute inset-0 w-full h-full object-contain p-2" /></div>
              </div>
              <fieldset disabled={!!trabajo} className="p-3 space-y-2 min-w-0">
                <input className="input w-full min-h-[44px]" aria-label="Nombre que verá el cliente" maxLength={40} value={p.nombre} onChange={(e) => cambiar(p.id, { nombre: e.target.value })} />
                <select className="input w-full min-h-[44px]" aria-label={`Categoría de ${p.nombre}`} value={p.categoria} onChange={(e) => cambiar(p.id, { categoria: e.target.value })}>
                  <option value="">Elige la categoría…</option>{CATEGORIAS_WEB.map((c) => <option key={c}>{c}</option>)}
                </select>
                <p className="text-xs font-semibold text-gray-300">{TEC[p.d.tec][0]}</p>
                {p.d.tec === 'DTF' && <>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-300">
                    <label className="flex items-center gap-2 min-h-[44px]">
                      <input type="checkbox" className="w-5 h-5" checked={p.sinFondo} onChange={(e) => cambiar(p.id, { sinFondo: e.target.checked, ...armarDTF(p.lienzo, e.target.checked, p.ancho_cm) })} /> Quitar el fondo
                    </label>
                    <label className="flex items-center gap-2">Ancho
                      <select className="input min-h-[44px]" value={p.ancho_cm} onChange={(e) => cambiar(p.id, armarDTF(p.lienzo, p.sinFondo, e.target.value))}>
                        {[...new Set([p.ancho_cm, '8', '10', '15', '20', '25', '28', '32'])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n} cm</option>)}
                      </select>
                    </label>
                  </div>
                  {p.conFondo === true && <p className="text-xs text-amber-300">⚠️ El fondo no es liso y no se pudo quitar: en la prenda se verá un cuadro.</p>}
                  {p.px < 500 && <p className="text-xs text-amber-300">⚠️ La imagen es pequeña y puede verse borrosa.</p>}
                  <label className="btn-secondary min-h-[44px] px-4 inline-flex items-center text-sm cursor-pointer focus-within:ring-2 focus-within:ring-mandarina-400">Usar otra imagen
                    <input type="file" accept="image/png,image/webp,image/jpeg" className="sr-only" onChange={(e) => cambiarImagen(p, e)} />
                  </label>
                </>}
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Colores del hilo">
                  {p.colores?.map((c, i) => <input key={i} type="color" value={c} aria-label={`Color de hilo ${i + 1}`} className="w-10 h-10 rounded cursor-pointer bg-transparent" onChange={(e) => cambiarColor(p, i, e.target.value)} />)}
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-gray-400">
                  <span>{p.ancho_cm} × {p.alto_cm} cm{p.grande ? ' (máximo de la web: 40)' : ''}</span>
                  <button type="button" className="text-red-300 hover:underline min-h-[40px] px-2 text-sm" onClick={() => quitar(p.id)}>Quitar</button>
                </div>
                {aviso(p.d) && <p className="text-xs text-amber-300">⚠️ {aviso(p.d)}</p>}
              </fieldset>
            </li>
          ))}
        </ul>
      </>}

      {(elegidos.size > 0 || piezas) && (
        <div className="card p-3 flex flex-wrap items-center gap-2 sticky bottom-2 z-10 shadow-xl">
          {!piezas ? <>
            <button type="button" className="btn-primary min-h-[44px] px-4 text-sm" disabled={!!trabajo} onClick={revisar}>{trabajo || `Ver cómo quedan (${elegidos.size})`}</button>
            <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm" disabled={!!trabajo} onClick={() => setElegidos(new Map())}>Desmarcar todos</button>
          </> : <>
            {nAviso > 0 && <p className="text-sm text-amber-200 w-full">⚠️ {nAviso === 1 ? '1 tiene dueño o se hizo para un cliente' : `${nAviso} tienen dueño o se hicieron para un cliente`}: te pueden reclamar si lo vendes en la web.</p>}
            {esAdmin && nClientes > 0 && (
              <label className="flex items-center gap-2 text-sm text-amber-200 min-h-[44px] w-full">
                <input type="checkbox" className="w-5 h-5" checked={deClientes} onChange={(e) => setDeClientes(e.target.checked)} /> Quiero mostrar igual {nClientes === 1 ? 'el que se hizo' : `los ${nClientes} que se hicieron`} para clientes
              </label>
            )}
            {esAdmin && <button type="button" className="btn-primary min-h-[44px] px-4 text-sm" disabled={!!trabajo || (nClientes > 0 && !deClientes)} onClick={() => guardar(true)}>{trabajo || `Poner en la web (${piezas.length})`}</button>}
            <button type="button" className={`${esAdmin ? 'btn-secondary' : 'btn-primary'} min-h-[44px] px-4 text-sm`} disabled={!!trabajo} onClick={() => guardar(false)}>{!esAdmin && trabajo ? trabajo : 'Dejar por aprobar'}</button>
            <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm" disabled={!!trabajo} onClick={() => setPiezas(null)}>Seguir eligiendo</button>
          </>}
        </div>
      )}
    </div>
  )
}
