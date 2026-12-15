'use client'
// ORQUESTADOR IA (15-dic-2026): proyecto de sublimación → productos con tallas y cantidad →
// resumen de las mesas → un PDF por mesa. Solo ADMIN y DISEÑO, desde la computadora.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { fichaDe, mandarJson, pedirJson } from '@/lib/artesBiblioteca'
import { acomodar, PIEZAS, piezasDeProyecto, puedeOrquestar, revisarProyecto, TALLAS_POR_CONFIRMAR, verificarAcomodo } from '@/lib/orquestador'
import { tamanosDeArtes } from '@/lib/mesaNavegador'
import { useEsCelular } from '@/lib/useEsCelular'
import ElegirDiseno from '@/components/orquestador/ElegirDiseno'
import Producto from '@/components/orquestador/Producto'
import Resumen from '@/components/orquestador/Resumen'
import Medidas from '@/components/orquestador/Medidas'

const fechaCorta = (f) => String(f || '').split('-').reverse().join('/')
const VACIO = { id: null, nombre: '', fecha: '', acomodo: null, medidas: null, mesas_listas: [] }
let clave = 0
const conClave = (p) => ({ ...p, k: ++clave })
const paraGuardar = (productos) => productos.map(({ k, distintas, ...p }) => p)

export default function OrquestadorPage() {
  const router = useRouter()
  const celular = useEsCelular()
  const [rol, setRol] = useState(null)
  const [vista, setVista] = useState('lista') // lista | editar | resumen
  const [proyectos, setProyectos] = useState(null)
  const [medidas, setMedidas] = useState([])
  const [verMedidas, setVerMedidas] = useState(false)
  const [proyecto, setProyecto] = useState(VACIO)
  const [productos, setProductos] = useState([])
  const [archivosDe, setArchivosDe] = useState({}) // disenoId → archivos de la Biblioteca
  const [guardado, setGuardado] = useState('')     // lo que está en la base, para saber si cambió
  const [eligiendo, setEligiendo] = useState(false)
  const [errores, setErrores] = useState([])
  const [plan, setPlan] = useState(null)           // { piezas, acomodo, avisos, medidas }
  const [ocupado, setOcupado] = useState('')
  const [guardandoPdf, setGuardandoPdf] = useState(false)

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem('mp_user') || 'null')
      if (!u) router.push('/')
      else setRol(u.rol || '')
    } catch { router.push('/') }
  }, [router])

  const puede = puedeOrquestar(rol)
  useEffect(() => {
    if (!puede || vista !== 'lista') return
    Promise.all([pedirJson('/api/orquestador/proyectos'), pedirJson('/api/orquestador/medidas')])
      .then(([p, m]) => { setProyectos(p.proyectos); setMedidas(m.medidas); setErrores([]) })
      .catch((e) => setErrores([e.message]))
  }, [puede, vista])

  const traerArchivos = useCallback(async (id) => {
    if (!id) return
    try {
      const f = await fichaDe(id)
      setArchivosDe((a) => ({ ...a, [id]: f.archivos }))
    } catch { setArchivosDe((a) => ({ ...a, [id]: a[id] || [] })) }
  }, [])

  const filas = useMemo(() => [...medidas, ...TALLAS_POR_CONFIRMAR.filter((t) => !medidas.some((m) => m.talla === t.talla))]
    .sort((a, b) => a.orden - b.orden || a.talla.localeCompare(b.talla)), [medidas])
  const tallas = useMemo(() => filas.map((f) => ({ talla: f.talla, lista: f.cuerpo_ancho != null })), [filas])
  const huella = JSON.stringify([proyecto.nombre.trim(), paraGuardar(productos)])
  const sinGuardar = vista !== 'lista' && huella !== guardado && (productos.length > 0 || !!proyecto.nombre)

  useEffect(() => {
    if (!sinGuardar) return
    const aviso = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [sinGuardar])

  function nuevo() {
    setProyecto(VACIO)
    setProductos([])
    setGuardado('')
    setErrores([])
    setVista('editar')
  }

  async function abrir(id, copiar = false) {
    setOcupado('Abriendo…')
    try {
      const { proyecto: p } = await pedirJson(`/api/orquestador/proyectos/${id}`)
      const prods = p.productos.map(conClave)
      setProductos(prods)
      if (copiar) { setProyecto({ ...VACIO, nombre: `${p.nombre} (copia)` }); setGuardado('') }
      else { setProyecto(p); setGuardado(JSON.stringify([p.nombre, paraGuardar(prods)])) }
      for (const d of new Set(prods.map((x) => x.disenoId))) traerArchivos(d)
      setErrores([])
      setVista('editar')
    } catch (e) { setErrores([e.message]) }
    setOcupado('')
  }

  // Guarda si algo cambió. Cambiar los productos invalida el acomodo aceptado.
  async function guardar() {
    if (proyecto.id && huella === guardado) return proyecto
    const cuerpo = { nombre: proyecto.nombre, productos: paraGuardar(productos) }
    const { proyecto: p } = proyecto.id
      ? await mandarJson(`/api/orquestador/proyectos/${proyecto.id}`, 'PATCH', { ...cuerpo, acomodo: null })
      : await mandarJson('/api/orquestador/proyectos', 'POST', cuerpo)
    setProyecto(p)
    setGuardado(huella)
    return p
  }

  async function soloGuardar() {
    setOcupado('Guardando…')
    try { await guardar(); setErrores([]) } catch (e) { setErrores([e.message]) }
    setOcupado('')
  }

  async function generar() {
    setOcupado('Armando las mesas…')
    setErrores([])
    try {
      const base = revisarProyecto({ nombre: proyecto.nombre, productos }, medidas)
      if (base.errores.length) { setErrores(base.errores); return }
      const p = await guardar()
      // Un proyecto ya aceptado y sin cambios se abre tal como se aprobó, con sus medidas de ese día.
      const med = p.acomodo && p.medidas ? p.medidas : medidas
      const piezas = piezasDeProyecto(productos, med)
      const tamanos = await tamanosDeArtes(piezas.map((x) => x.arteId))
      await new Promise((ok) => setTimeout(ok, 30)) // deja pintar «Armando…» antes del cálculo
      const acomodo = p.acomodo || acomodar(piezas, { intentos: piezas.length > 600 ? 300 : 1500 })
      const mal = verificarAcomodo(piezas, acomodo)
      if (mal.length) { setErrores(['El acomodo no pasó la revisión y no se puede imprimir:', ...mal.slice(0, 10)]); return }
      setPlan({ piezas, acomodo, medidas: med, avisos: revisarProyecto({ nombre: p.nombre, productos }, med, tamanos).avisos })
      setVista('resumen')
      window.scrollTo(0, 0)
    } catch (e) { setErrores([e.message]) } finally { setOcupado('') }
  }

  async function aceptar() {
    if (proyecto.acomodo) return proyecto.mesas_listas || []
    const { proyecto: p } = await mandarJson(`/api/orquestador/proyectos/${proyecto.id}`, 'PATCH', { acomodo: plan.acomodo, medidas: plan.medidas })
    setProyecto(p)
    return []
  }
  async function anotar(listas) {
    const { proyecto: p } = await mandarJson(`/api/orquestador/proyectos/${proyecto.id}`, 'PATCH', { mesas_listas: listas })
    setProyecto((a) => ({ ...a, mesas_listas: p.mesas_listas }))
  }
  async function quitarProyecto(p) {
    try {
      await mandarJson(`/api/orquestador/proyectos/${p.id}`, 'PATCH', { eliminado: true })
      setProyectos((l) => l.filter((x) => x.id !== p.id))
    } catch (e) { setErrores([e.message]) }
  }

  if (rol === null) return <div className="p-4 text-sm text-gray-400">Cargando…</div>
  if (!puede) return <div className="p-6 text-sm text-gray-300">Solo ADMIN y DISEÑO usan el Orquestador.</div>
  if (celular) return <div className="p-6 text-sm text-amber-300">📵 El Orquestador se usa desde la computadora: los artes y los PDF son muy pesados para el celular.</div>

  const avisoErrores = errores.length > 0 && (
    <ul className="rounded-lg border border-red-600/60 bg-red-500/10 p-3 text-sm text-red-200 space-y-1" role="alert">{errores.map((e) => <li key={e}>{e}</li>)}</ul>
  )

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">🧩 ORQUESTADOR IA</h1>
          <p className="text-sm text-gray-400">Arma las mesas de sublimación: 158 cm de ancho, hasta 500 de largo.</p>
        </div>
        {vista === 'lista'
          ? <div className="flex gap-2">
            <button type="button" className="btn-secondary min-h-[44px] px-4" aria-expanded={verMedidas} onClick={() => setVerMedidas((v) => !v)}>📐 Medidas</button>
            <button type="button" className="btn-primary min-h-[44px] px-5" onClick={nuevo}>➕ Nuevo proyecto</button>
          </div>
          : <button type="button" className="btn-secondary min-h-[44px] px-4" disabled={guardandoPdf || !!ocupado}
            onClick={async () => { if (sinGuardar && proyecto.nombre.trim()) { try { await guardar() } catch (e) { setErrores([e.message]); return } } setVista('lista') }}>
            ← Proyectos
          </button>}
      </div>
      {avisoErrores}

      {vista === 'lista' && <>
        {verMedidas && <Medidas filas={filas} admin={rol === 'ADMIN'} guardada={(m) => setMedidas((l) => [...l.filter((x) => x.talla !== m.talla), m].sort((a, b) => a.orden - b.orden))} />}
        {ocupado && <p className="text-sm text-gray-400">{ocupado}</p>}
        {!proyectos && !errores.length && <p className="text-sm text-gray-400">Cargando…</p>}
        {proyectos?.length === 0 && <div className="card p-8 text-center text-gray-300">Todavía no hay proyectos. Empieza con «Nuevo proyecto».</div>}
        <ul className="space-y-2">
          {(proyectos || []).map((p) => (
            <li key={p.id} className="card p-3 flex flex-wrap items-center gap-3">
              <button type="button" className="flex-1 min-w-[14rem] text-left min-h-[44px]" onClick={() => abrir(p.id)}>
                <span className="block text-white font-semibold hover:underline">{p.nombre}</span>
                <span className="text-sm text-gray-400">{fechaCorta(p.fecha)}{p.cm ? ` · ${(p.cm / 100).toLocaleString('es-EC', { maximumFractionDigits: 1 })} m · ${p.mesas_listas.length} PDF guardados` : ' · sin aceptar'}</span>
              </button>
              <button type="button" className="btn-secondary min-h-[40px] px-3 text-sm" onClick={() => abrir(p.id, true)}>Copiar</button>
              <Quitar alConfirmar={() => quitarProyecto(p)} />
            </li>
          ))}
        </ul>
      </>}

      {vista === 'editar' && <>
        <div className="card p-4 flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[16rem] text-sm text-gray-300 space-y-1"><span>Proyecto de sublimación</span>
            <input className="input w-full min-h-[48px] text-lg font-semibold" value={proyecto.nombre} maxLength={80} placeholder="Ej.: Ugly pedidos del lunes"
              onChange={(e) => { const v = e.target.value; setProyecto((p) => ({ ...p, nombre: v })) }} />
          </label>
          <span className="text-sm text-gray-300 pb-3">📅 {proyecto.fecha ? fechaCorta(proyecto.fecha) : new Date().toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
        </div>
        {productos.map((p, i) => (
          <Producto key={p.k} n={i + 1} p={p} archivos={archivosDe[p.disenoId] || []} tallas={tallas}
            cambiar={(fn) => setProductos((l) => l.map((x) => (x.k === p.k ? fn(x) : x)))}
            cambiarArchivos={() => traerArchivos(p.disenoId)}
            quitar={() => setProductos((l) => l.filter((x) => x.k !== p.k))} />
        ))}
        <button type="button" className="w-full min-h-[56px] rounded-xl border-2 border-dashed border-gray-600 text-gray-200 hover:border-mandarina-500 font-semibold" onClick={() => setEligiendo(true)}>➕ Agregar producto</button>
        <div className="flex flex-wrap justify-end gap-2 pb-6">
          <button type="button" className="btn-secondary min-h-[48px] px-5" disabled={!!ocupado || !proyecto.nombre.trim() || !sinGuardar} onClick={soloGuardar}>Guardar borrador</button>
          <button type="button" className="btn-primary min-h-[48px] px-8 text-base" disabled={!!ocupado || !productos.length} onClick={generar}>{ocupado || 'GENERAR'}</button>
        </div>
        {avisoErrores}
      </>}

      {vista === 'resumen' && plan && (
        <Resumen proyecto={proyecto} productos={productos} medidas={plan.medidas} piezas={plan.piezas} acomodo={plan.acomodo} avisos={plan.avisos}
          hechas={proyecto.mesas_listas || []} aceptar={aceptar} anotar={anotar} alOcupar={setGuardandoPdf}
          volver={() => setVista('editar')} />
      )}

      {eligiendo && (
        <ElegirDiseno cerrar={() => setEligiendo(false)} elegir={({ disenoId, nombre, artes, archivos }) => {
          setArchivosDe((a) => ({ ...a, [disenoId]: archivos }))
          setProductos((l) => [...l, conClave({ disenoId, nombre, nota: '', piezas: [...PIEZAS], tallas: {}, artes })])
          setEligiendo(false)
        }} />
      )}
    </div>
  )
}

function Quitar({ alConfirmar }) {
  const [seguro, setSeguro] = useState(false)
  return seguro
    ? <span className="flex gap-2"><button type="button" className="min-h-[40px] px-3 rounded-lg bg-red-600 text-white text-sm font-semibold" onClick={alConfirmar}>Sí, quitar</button>
      <button type="button" className="btn-secondary min-h-[40px] px-3 text-sm" onClick={() => setSeguro(false)}>No</button></span>
    : <button type="button" className="min-h-[40px] px-2 text-sm text-gray-400 hover:text-red-300" onClick={() => setSeguro(true)}>Quitar</button>
}
