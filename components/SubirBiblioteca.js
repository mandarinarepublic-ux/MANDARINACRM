'use client'
// Panel «Subir diseños» de la Biblioteca: uno o muchos a la vez (archivos sueltos o una
// carpeta entera). Con `disenoId` agrega archivos a ese diseño en vez de crear diseños.
//
// Por cada diseño: huella md5 → PUT directo a R2 (lib/subirDiseno) → foto de muestra si hay
// un PNG/JPG → POST /api/disenos/biblioteca, que comprueba en R2 y registra.
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { md5DeArchivo, pesoLegible, postJson, subirAR2, subirBlob, validarArchivo } from '@/lib/subirDiseno'
import { agruparArchivos, agruparEnUno, esImagenMuestra, indiceMuestra, indicePortada, MAX_ARCHIVOS_LOTE } from '@/lib/biblioteca'
import { COLECCIONES_SUBIDA, ORIGENES, origenPorColeccion } from '@/lib/disenos'

const NOMBRE_COLECCION = {
  mandarina: 'Mandarina', anime: 'Anime y personajes', bordados_propios: 'Bordados propios', otras: 'Otras carpetas',
}
const NOMBRE_ORIGEN = {
  propio: 'Propio (lo hicimos nosotros)', personaje: 'Personaje (no se publica en tienda)',
  cliente: 'De un cliente', marca: 'Marca / logo de empresa', tercero: 'Comprado a terceros (no revender)',
}
const PARALELO = 3          // diseños subiendo a la vez
const POR_PETICION = 50     // archivos por llamada a la API (el resto se agrega al mismo diseño)
const LADO_MUESTRA = 800

/** Saca una foto .webp (máx. 800 px) de una imagen con el navegador. null si no puede. */
async function fotoDeImagen(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, mal) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = mal
      i.src = url
    })
    const w = img.naturalWidth || LADO_MUESTRA
    const h = img.naturalHeight || LADO_MUESTRA
    const k = Math.min(1, LADO_MUESTRA / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * k))
    canvas.height = Math.max(1, Math.round(h * k))
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise((ok) => canvas.toBlob((b) => ok(b), 'image/webp', 0.85))
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * props: disenoId? (agregar a ese diseño), franquicias? (para sugerir), cerrar(), alTerminar(resumen)
 */
export default function SubirBiblioteca({ disenoId = null, franquicias = [], cerrar, alTerminar }) {
  const agregando = !!disenoId
  const [archivos, setArchivos] = useState([])   // File[]
  const [rechazados, setRechazados] = useState([]) // [{ nombre, motivo }]
  // false = cada nombre es un diseño · true = todo junto (frente + espalda + mangas)
  const [unSolo, setUnSolo] = useState(false)
  const [portada, setPortada] = useState(null)   // File elegido como foto principal (solo con unSolo)
  const [juntar, setJuntar] = useState(true)
  const [coleccion, setColeccion] = useState('mandarina')
  const [origen, setOrigen] = useState(origenPorColeccion('mandarina'))
  const [franquicia, setFranquicia] = useState('')
  const [personaje, setPersonaje] = useState('')
  const [nombres, setNombres] = useState({})     // clave de grupo → nombre editado
  const [quitados, setQuitados] = useState(new Set())
  const [estados, setEstados] = useState({})     // clave → { fase, progreso, error, disenoId, yaEstaban }
  const [corriendo, setCorriendo] = useState(false)
  const [terminado, setTerminado] = useState(false)
  const [arrastrando, setArrastrando] = useState(false)
  const inputArchivos = useRef(null)
  const inputCarpeta = useRef(null)

  // La carpeta: el atributo no estándar se pone a mano (React no lo pasa).
  useEffect(() => {
    if (inputCarpeta.current) {
      inputCarpeta.current.setAttribute('webkitdirectory', '')
      inputCarpeta.current.setAttribute('directory', '')
    }
  }, [])

  // Cerrar o recargar a mitad de subida pierde lo que falta: el navegador avisa.
  useEffect(() => {
    if (!corriendo) return
    const aviso = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [corriendo])

  const grupos = useMemo(() => {
    const lista = archivos.map((f) => ({ nombre: f.name, ruta: f.webkitRelativePath || '' }))
    if (agregando) return lista.length ? [{ clave: 'todo', nombre: '', carpeta: '', indices: lista.map((_, i) => i) }] : []
    if (unSolo) return agruparEnUno(lista)
    return agruparArchivos(lista, { juntar }).filter((g) => !quitados.has(g.clave))
  }, [archivos, juntar, quitados, agregando, unSolo])
  const archivoPortada = archivos.includes(portada) ? portada
    : archivos[indicePortada(archivos.map((f) => ({ nombre: f.name })))] || null
  // Con algo ya subido no se cambia de modo: los archivos ya quedaron en su diseño.
  const modoFijo = corriendo || Object.keys(estados).length > 0
  const totalArchivos = grupos.reduce((s, g) => s + g.indices.length, 0)
  const totalBytes = grupos.reduce((s, g) => s + g.indices.reduce((t, i) => t + archivos[i].size, 0), 0)

  function agregar(lista) {
    if (corriendo || !lista.length) return
    // «Agregar archivos» y «Un solo diseño» son UNA fila. Si esa fila ya se subió, lo que se
    // elige ahora empieza de cero: sumado a la fila terminada, no se subía y decía «Todo subido».
    const deCero = (estados.todo || estados.uno)?.fase === 'listo'
    const previos = deCero ? [] : archivos
    if (deCero) { setEstados({}); setNombres({}); setQuitados(new Set()); setRechazados([]); setPortada(null) }
    const nuevos = []
    const malos = []
    const yaElegidos = new Set(previos.map((f) => `${f.webkitRelativePath || f.name}|${f.size}`))
    for (const f of lista) {
      if (f.name.startsWith('.') || /^(thumbs\.db|desktop\.ini)$/i.test(f.name)) continue // basura del sistema
      const motivo = validarArchivo(f)
      if (motivo) { malos.push({ nombre: f.name, motivo }); continue }
      const id = `${f.webkitRelativePath || f.name}|${f.size}`
      if (yaElegidos.has(id)) continue
      yaElegidos.add(id)
      nuevos.push(f)
    }
    const cupo = MAX_ARCHIVOS_LOTE - previos.length
    if (nuevos.length > cupo) malos.push({ nombre: `${nuevos.length - cupo} archivos más`, motivo: `máximo ${MAX_ARCHIVOS_LOTE} por tanda` })
    setArchivos([...previos, ...nuevos.slice(0, Math.max(0, cupo))])
    setRechazados((r) => [...r, ...malos])
    setTerminado(false)
  }

  // Saca UN archivo del diseño. Las claves '#n' dependen de la posición: ya no valen.
  function quitarArchivo(f) {
    setArchivos((a) => a.filter((x) => x !== f))
    setQuitados((q) => new Set([...q].filter((k) => !k.startsWith('#'))))
    setNombres((n) => Object.fromEntries(Object.entries(n).filter(([k]) => !k.startsWith('#'))))
  }

  function soltar(e) {
    e.preventDefault()
    setArrastrando(false)
    agregar([...(e.dataTransfer?.files || [])])
  }

  const fijarEstado = (clave, cambio) => setEstados((s) => ({ ...s, [clave]: { ...s[clave], ...cambio } }))

  async function subirGrupo(g) {
    const clave = g.clave
    const files = g.indices.map((i) => archivos[i])
    const total = files.reduce((s, f) => s + f.size, 0) || 1
    let hechos = 0
    const subidos = []
    let muestraMd5 = null
    const iMuestra = clave === 'uno' ? files.indexOf(archivoPortada)
      : indiceMuestra(files.map((f) => ({ nombre: f.name })), files.map((_, i) => i))

    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i]
        fijarEstado(clave, { fase: 'huella', progreso: hechos / total, error: '' })
        const md5 = await md5DeArchivo(f)
        const r = await subirAR2(f, {
          md5,
          onFase: (fase, p) => fijarEstado(clave, { fase, progreso: (hechos + f.size * (p || 0)) / total }),
        })
        subidos.push({ md5: r.md5, bytes: r.bytes, nombre: r.nombre, key: r.key })
        hechos += f.size

        if (i === iMuestra) {
          fijarEstado(clave, { fase: 'foto' })
          const foto = await fotoDeImagen(f)
          if (foto) {
            try {
              const m = await postJson('/api/disenos/biblioteca/muestra', { md5 })
              if (!m.existe) await subirBlob(m.url, foto)
              muestraMd5 = md5
            } catch { /* sin foto no se cae la subida */ }
          }
        }
      }

      fijarEstado(clave, { fase: 'confirmando', progreso: 1 })
      let destino = disenoId
      const yaEstaban = []
      for (let k = 0; k < subidos.length; k += POR_PETICION) {
        const tanda = subidos.slice(k, k + POR_PETICION)
        const cuerpo = destino
          ? { disenoId: destino, archivos: tanda, muestraMd5 }
          : {
            nombre: (nombres[clave] ?? g.nombre).trim(), coleccion, origen, franquicia, personaje,
            carpeta: g.carpeta, archivos: tanda, muestraMd5,
          }
        const r = await postJson('/api/disenos/biblioteca', cuerpo)
        if (r.diseno?.id) destino = r.diseno.id
        yaEstaban.push(...(r.yaEstaban || []))
      }
      fijarEstado(clave, { fase: 'listo', progreso: 1, disenoId: destino, yaEstaban })
      return { ok: true, nuevo: !!destino && !disenoId, yaEstaban }
    } catch (e) {
      fijarEstado(clave, { fase: 'error', error: e.message || 'No se pudo subir' })
      return { ok: false }
    }
  }

  async function empezar(soloPendientes = false) {
    if (!grupos.length) return
    if (!agregando && grupos.some((g) => !(nombres[g.clave] ?? g.nombre).trim())) return
    setCorriendo(true)
    setTerminado(false)
    const cola = grupos.filter((g) => !soloPendientes || estados[g.clave]?.fase !== 'listo')
    const resultados = []
    let siguiente = 0
    const trabajador = async () => {
      while (siguiente < cola.length) {
        const g = cola[siguiente++]
        resultados.push(await subirGrupo(g))
      }
    }
    await Promise.all(Array.from({ length: Math.min(PARALELO, cola.length) }, trabajador))
    setCorriendo(false)
    setTerminado(true)
    alTerminar?.({
      creados: resultados.filter((r) => r.nuevo).length,
      errores: resultados.filter((r) => !r.ok).length,
      // Archivos idénticos (mismo md5) que ya estaban: no se duplican, pero hay que decirlo
      // o el «0 diseños» parece una falla.
      yaEstaban: resultados.reduce((s, r) => s + (r.yaEstaban?.length || 0), 0),
    })
  }

  const listos = grupos.filter((g) => estados[g.clave]?.fase === 'listo').length
  const conError = grupos.filter((g) => estados[g.clave]?.fase === 'error').length
  const sinNombre = !agregando && grupos.some((g) => !(nombres[g.clave] ?? g.nombre).trim())

  return (
    <div role="dialog" aria-modal="true" aria-label={agregando ? 'Agregar archivos al diseño' : 'Subir diseños'}
      className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-gray-900 border border-gray-700 w-full sm:max-w-3xl max-h-[100dvh] sm:max-h-[90vh] rounded-t-2xl sm:rounded-2xl flex flex-col">
        <div className="flex items-center justify-between gap-2 p-4 border-b border-gray-700">
          <h2 className="text-lg font-display font-bold text-white">{agregando ? '➕ Agregar archivos' : '⬆️ Subir diseños'}</h2>
          <button type="button" className="btn-secondary min-h-[44px] px-4" onClick={cerrar} disabled={corriendo}>
            {terminado ? 'Listo' : 'Cerrar ✕'}
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          <div
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={soltar}
            className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${arrastrando ? 'border-mandarina-400 bg-mandarina-500/10' : 'border-gray-600'}`}>
            <p className="text-sm text-gray-300 mb-3">
              Arrastra aquí los archivos ({agregando ? 'se suman a este diseño' : 'AI, PDF, PSD, PNG, DST, PES, EMB…'})
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className="btn-primary min-h-[44px] px-4" disabled={corriendo} onClick={() => inputArchivos.current?.click()}>
                Elegir archivos
              </button>
              {!agregando && (
                <button type="button" className="btn-secondary min-h-[44px] px-4" disabled={corriendo} onClick={() => inputCarpeta.current?.click()}>
                  Elegir una carpeta
                </button>
              )}
            </div>
            <input ref={inputArchivos} type="file" multiple className="hidden"
              onChange={(e) => { agregar([...e.target.files]); e.target.value = '' }} />
            <input ref={inputCarpeta} type="file" multiple className="hidden"
              onChange={(e) => { agregar([...e.target.files]); e.target.value = '' }} />
          </div>

          {!agregando && (
            <fieldset disabled={modoFijo} className="grid grid-cols-1 sm:grid-cols-2 gap-2 disabled:opacity-60">
              <legend className="text-sm text-gray-300 mb-1">Los archivos que subes son…</legend>
              {[
                [false, 'Diseños diferentes', 'Cada uno queda por separado en la biblioteca'],
                [true, 'Un solo diseño', 'Frente, espalda, mangas… quedan juntos'],
              ].map(([valor, titulo, ayuda]) => (
                <label key={titulo} className={`flex items-start gap-2 rounded-xl border p-3 min-h-[44px] cursor-pointer transition-colors
                  ${unSolo === valor ? 'border-mandarina-500 bg-mandarina-500/10' : 'border-gray-700 hover:border-gray-500'}`}>
                  <input type="radio" name="biblio-modo" className="mt-0.5 h-5 w-5 flex-shrink-0 accent-mandarina-500"
                    checked={unSolo === valor} onChange={() => setUnSolo(valor)} />
                  <span className="text-sm font-semibold text-white">{titulo}
                    <span className="block text-xs font-normal text-gray-400">{ayuda}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          {!agregando && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-sm text-gray-300 space-y-1">
                <span>Colección</span>
                <select className="input w-full min-h-[44px]" value={coleccion} disabled={corriendo}
                  onChange={(e) => { setColeccion(e.target.value); setOrigen(origenPorColeccion(e.target.value)) }}>
                  {COLECCIONES_SUBIDA.map((c) => <option key={c} value={c}>{NOMBRE_COLECCION[c]}</option>)}
                </select>
              </label>
              <label className="text-sm text-gray-300 space-y-1">
                <span>Origen</span>
                <select className="input w-full min-h-[44px]" value={origen} disabled={corriendo} onChange={(e) => setOrigen(e.target.value)}>
                  {ORIGENES.map((o) => <option key={o} value={o}>{NOMBRE_ORIGEN[o]}</option>)}
                </select>
              </label>
              <label className="text-sm text-gray-300 space-y-1">
                <span>Franquicia <span className="text-gray-500">(opcional, para todos)</span></span>
                <input className="input w-full min-h-[44px]" list="biblio-franquicias" value={franquicia} disabled={corriendo}
                  placeholder="Ej.: Dragon Ball" onChange={(e) => setFranquicia(e.target.value)} />
                <datalist id="biblio-franquicias">
                  {franquicias.map((f) => <option key={f} value={f} />)}
                </datalist>
              </label>
              <label className="text-sm text-gray-300 space-y-1">
                <span>Personaje <span className="text-gray-500">(opcional, para todos)</span></span>
                <input className="input w-full min-h-[44px]" value={personaje} disabled={corriendo}
                  placeholder="Ej.: Goku" onChange={(e) => setPersonaje(e.target.value)} />
              </label>
              {!unSolo && (
              <label className="sm:col-span-2 flex items-start gap-2 text-sm text-gray-300 min-h-[44px]">
                <input type="checkbox" className="mt-1 h-5 w-5" checked={juntar} disabled={corriendo}
                  onChange={(e) => { setJuntar(e.target.checked); setEstados({}) }} />
                <span>Juntar los archivos con el mismo nombre en un solo diseño
                  <span className="block text-xs text-gray-500">goku.ai + goku.dst + goku.png = 1 diseño con 3 formatos (solo dentro de la misma carpeta)</span>
                </span>
              </label>
              )}
            </div>
          )}

          {rechazados.length > 0 && (
            <div className="rounded-lg border border-amber-600/50 bg-amber-500/10 p-3 text-sm text-amber-200" role="status">
              No se agregaron {rechazados.length}:{' '}
              {rechazados.slice(0, 5).map((r) => `${r.nombre} (${r.motivo})`).join(' · ')}
              {rechazados.length > 5 ? ` · y ${rechazados.length - 5} más` : ''}
            </div>
          )}

          {grupos.length > 0 && (
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <h3 className="text-sm font-semibold text-white">
                  {agregando ? `${totalArchivos} ${totalArchivos === 1 ? 'archivo' : 'archivos'}`
                    : `${grupos.length} ${grupos.length === 1 ? 'diseño' : 'diseños'} · ${totalArchivos} ${totalArchivos === 1 ? 'archivo' : 'archivos'}`}
                  {' '}· {pesoLegible(totalBytes)}
                </h3>
                {(listos > 0 || conError > 0) && (
                  <span className="text-xs text-gray-400">{listos} listos{conError ? ` · ${conError} con error` : ''}</span>
                )}
              </div>
              <ul className="divide-y divide-gray-700 border border-gray-700 rounded-lg">
                {grupos.slice(0, 300).map((g) => (
                  <FilaGrupo key={g.clave} g={g} archivos={archivos} agregando={agregando} corriendo={corriendo}
                    estado={estados[g.clave]} nombre={nombres[g.clave] ?? g.nombre}
                    cambiarNombre={(v) => setNombres((n) => ({ ...n, [g.clave]: v }))}
                    quitar={() => setQuitados((q) => new Set([...q, g.clave]))}
                    portada={archivoPortada} elegirPortada={setPortada} quitarArchivo={quitarArchivo} />
                ))}
              </ul>
              {grupos.length > 300 && <p className="text-xs text-gray-400 mt-2">Se muestran 300 de {grupos.length}; se suben todos.</p>}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-700 flex flex-wrap items-center justify-end gap-2">
          {sinNombre && <span className="text-xs text-amber-300 mr-auto">Hay un diseño sin nombre.</span>}
          {terminado && conError > 0 && (
            <button type="button" className="btn-secondary min-h-[44px] px-4" onClick={() => empezar(true)} disabled={corriendo}>
              Reintentar los {conError} con error
            </button>
          )}
          <button type="button" className="btn-primary min-h-[44px] px-5"
            disabled={corriendo || !grupos.length || sinNombre || (terminado && conError === 0)}
            onClick={() => empezar(Object.keys(estados).length > 0)}>
            {corriendo ? `Subiendo… ${listos}/${grupos.length}`
              : terminado && conError === 0 ? '✓ Todo subido'
                : agregando ? `Agregar ${totalArchivos} ${totalArchivos === 1 ? 'archivo' : 'archivos'}`
                  : unSolo ? `Subir 1 diseño con ${totalArchivos} ${totalArchivos === 1 ? 'archivo' : 'archivos'}`
                    : `Subir ${grupos.length} ${grupos.length === 1 ? 'diseño' : 'diseños'}`}
          </button>
        </div>
      </div>
    </div>
  )
}

const TEXTO_FASE = { huella: 'Leyendo', subiendo: 'Subiendo', foto: 'Foto', confirmando: 'Guardando' }

function FilaGrupo({ g, archivos, agregando, corriendo, estado, nombre, cambiarNombre, quitar, portada, elegirPortada, quitarArchivo }) {
  const files = g.indices.map((i) => archivos[i])
  const fase = estado?.fase
  const enCurso = fase && fase !== 'listo' && fase !== 'error'
  const uno = g.clave === 'uno'
  return (
    <li className="p-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {agregando ? (
          <span className="text-sm text-white flex-1 min-w-0 truncate">{files.map((f) => f.name).join(', ')}</span>
        ) : (
          <input className="input flex-1 min-w-[10rem] min-h-[40px] text-sm" value={nombre} aria-label="Nombre del diseño"
            placeholder="Nombre del diseño"
            disabled={corriendo || fase === 'listo'} onChange={(e) => cambiarNombre(e.target.value)} />
        )}
        {fase === 'listo' && estado.disenoId && (
          <Link href={`/dashboard/biblioteca/${estado.disenoId}`} target="_blank" className="text-sm text-emerald-400 hover:underline min-h-[40px] inline-flex items-center">✓ Ver</Link>
        )}
        {fase === 'listo' && !estado.disenoId && <span className="text-sm text-gray-400">Ya estaba</span>}
        {!fase && !corriendo && !agregando && !uno && (
          <button type="button" className="text-sm text-gray-400 hover:text-red-300 min-h-[40px] px-2" onClick={quitar} aria-label={`Quitar ${nombre}`}>Quitar</button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-400">
        {g.carpeta && <span className="truncate max-w-[16rem]" title={g.carpeta}>📁 {g.carpeta}</span>}
        {!agregando && !uno && files.map((f, i) => (
          <span key={i} className="uppercase font-semibold bg-gray-700 text-gray-100 rounded px-1.5 py-0.5" title={f.name}>
            {(f.name.split('.').pop() || '?').slice(0, 5)}
          </span>
        ))}
        <span>{pesoLegible(files.reduce((s, f) => s + f.size, 0))}</span>
      </div>
      {uno && (
        <ul className="space-y-1">
          {files.map((f, i) => (
            <li key={i} className="flex items-center gap-2 text-sm text-gray-200">
              <span className="flex-1 min-w-0 truncate" title={f.name}>{f.name}</span>
              {f === portada ? <span className="text-xs text-mandarina-400 px-2">★ Foto principal</span>
                : esImagenMuestra(f.name) && !fase && !corriendo && (
                  <button type="button" className="text-xs text-gray-400 hover:text-white min-h-[40px] px-2" onClick={() => elegirPortada(f)}
                    aria-label={`Usar ${f.name} como foto principal`}>☆ Usar de foto</button>
                )}
              {!fase && !corriendo && (
                <button type="button" className="text-sm text-gray-400 hover:text-red-300 min-h-[40px] px-2" onClick={() => quitarArchivo(f)}
                  aria-label={`Quitar ${f.name}`}>Quitar</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {enCurso && (
        <div className="flex items-center gap-2" aria-live="polite">
          <div className="h-2 flex-1 bg-gray-700 rounded overflow-hidden">
            <div className="h-full bg-mandarina-500 transition-[width]" style={{ width: `${Math.round((estado.progreso || 0) * 100)}%` }} />
          </div>
          <span className="text-xs text-gray-300 w-24 text-right">{TEXTO_FASE[fase] || ''} {Math.round((estado.progreso || 0) * 100)}%</span>
        </div>
      )}
      {fase === 'error' && <p className="text-xs text-red-300" role="alert">{estado.error}</p>}
      {fase === 'listo' && estado.yaEstaban?.length > 0 && (
        <p className="text-xs text-amber-200">
          {estado.yaEstaban.length === 1 ? 'Un archivo ya estaba' : `${estado.yaEstaban.length} archivos ya estaban`} en la biblioteca:{' '}
          {estado.yaEstaban.slice(0, 3).map((y, i) => (
            <span key={i}>{i > 0 && ', '}
              <Link href={`/dashboard/biblioteca/${y.disenoId}`} target="_blank" className="underline">{y.disenoNombre || y.nombre}</Link>
            </span>
          ))}
        </p>
      )}
    </li>
  )
}
