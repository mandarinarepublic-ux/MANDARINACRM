'use client'
import { useEffect, useId, useRef, useState } from 'react'
// Maps ya no viene del layout (lo bajaban todas las páginas): se pide aquí,
// la primera vez que alguien abre el mapa. Ver lib/cargarGoogleMaps.js.
import { cargarGoogleMaps } from '@/lib/cargarGoogleMaps'
import { partesDeGoogle, puntoValido } from '@/lib/ubicacionMapa'

const QUITO = { lat: -0.1807, lng: -78.4678 }
// Cada consulta de sugerencias gasta el tope diario de Google: se espera a que
// dejen de escribir y no se pregunta con menos de 4 letras.
const ESPERA_MS = 450
const MIN_LETRAS = 4

/**
 * Mapa para marcar la entrega. Se elige buscando, tocando o arrastrando el punto.
 * `onSelect({ lat, lng, ciudad, principal, secundaria })`: las coordenadas van
 * SIEMPRE; las calles y la ciudad, solo si Google las sabe.
 */
export default function MapaPicker({ onSelect, lat, lng }) {
  const uid = useId()
  const cajaRef = useRef(null)
  const mapaRef = useRef(null)
  const marcaRef = useRef(null)
  const sesionRef = useRef(null)
  // Cada búsqueda o elección nueva invalida las respuestas que aún no llegan.
  const turnoBusqueda = useRef(0)
  const turnoPunto = useRef(0)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  const [estado, setEstado] = useState('cargando') // cargando · listo · error
  const [texto, setTexto] = useState('')
  const [sugerencias, setSugerencias] = useState([])
  const [activa, setActiva] = useState(-1)
  const [aviso, setAviso] = useState('')

  function mostrarPunto(p, zoom) {
    const mapa = mapaRef.current, marca = marcaRef.current
    if (!mapa || !marca) return
    marca.setPosition(p)
    marca.setVisible(true)
    if (zoom) { mapa.setCenter(p); mapa.setZoom(zoom) }
  }

  function entregar(p, resultados) {
    const partes = partesDeGoogle(resultados)
    setAviso(partes.principal ? '' : 'Punto marcado. Google no sabe el nombre de la calle: escríbela abajo.')
    onSelectRef.current({ ...p, ...partes })
  }

  /** Punto tocado o arrastrado: se guarda YA; las calles llegan un momento después. */
  function elegirPunto(p) {
    const turno = ++turnoPunto.current
    setSugerencias([])
    mostrarPunto(p)
    onSelectRef.current({ ...p, ciudad: '', principal: '', secundaria: '' })
    new window.google.maps.Geocoder().geocode({ location: p }, (resultados, status) => {
      if (turno !== turnoPunto.current) return
      entregar(p, status === 'OK' ? resultados : [])
    })
  }

  useEffect(() => {
    let vivo = true
    // Google avisa por aquí cuando rechaza la llave (si no, solo pinta su cartel gris).
    const antes = window.gm_authFailure
    window.gm_authFailure = () => { if (vivo) setEstado('error') }

    cargarGoogleMaps().then(() => {
      if (!vivo || !cajaRef.current) return
      const { maps } = window.google
      const inicial = puntoValido(lat, lng)
      const mapa = new maps.Map(cajaRef.current, {
        center: inicial || QUITO, zoom: inicial ? 17 : 12,
        disableDefaultUI: true, zoomControl: true, clickableIcons: false,
      })
      const marca = new maps.Marker({ map: mapa, draggable: true, position: inicial || QUITO, visible: !!inicial })
      mapaRef.current = mapa
      marcaRef.current = marca
      mapa.addListener('click', (e) => elegirPunto({ lat: e.latLng.lat(), lng: e.latLng.lng() }))
      marca.addListener('dragend', () => { const q = marca.getPosition(); elegirPunto({ lat: q.lat(), lng: q.lng() }) })
      setEstado('listo')
    }).catch(() => { if (vivo) setEstado('error') })

    return () => {
      vivo = false
      turnoPunto.current++
      window.gm_authFailure = antes
    }
  }, [])

  // Quitaron el punto desde afuera (o cambiaron de cliente): la marca se va y
  // una respuesta de Google que venga en camino ya no cuenta.
  useEffect(() => {
    const p = puntoValido(lat, lng)
    if (p) mostrarPunto(p)
    else { turnoPunto.current++; marcaRef.current?.setVisible(false); setAviso('') }
  }, [lat, lng])

  useEffect(() => {
    const turno = ++turnoBusqueda.current
    const q = texto.trim()
    if (estado !== 'listo' || q.length < MIN_LETRAS) { setSugerencias([]); return }
    const t = setTimeout(async () => {
      try {
        const { AutocompleteSuggestion, AutocompleteSessionToken } = window.google.maps.places
        sesionRef.current = sesionRef.current || new AutocompleteSessionToken()
        const r = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: q, includedRegionCodes: ['ec'], language: 'es', region: 'ec',
          locationBias: mapaRef.current?.getBounds() || undefined,
          sessionToken: sesionRef.current,
        })
        if (turno !== turnoBusqueda.current) return
        const lista = r.suggestions.map(s => s.placePrediction).filter(Boolean)
        setSugerencias(lista)
        setActiva(-1)
        setAviso(lista.length ? '' : 'Sin resultados. Prueba con otra calle o toca el punto en el mapa.')
      } catch (e) {
        if (turno !== turnoBusqueda.current) return
        console.warn('Sugerencias de Google Maps:', e?.message || e)
        setSugerencias([])
        setAviso('El buscador no responde ahora. Toca el punto en el mapa.')
      }
    }, ESPERA_MS)
    return () => clearTimeout(t)
  }, [texto, estado])

  async function elegirSugerencia(pred) {
    const turno = ++turnoPunto.current
    turnoBusqueda.current++
    setSugerencias([])
    setTexto('')
    try {
      const lugar = pred.toPlace()
      await lugar.fetchFields({ fields: ['location', 'formattedAddress', 'addressComponents'] })
      sesionRef.current = null // fetchFields cierra la sesión de cobro
      if (turno !== turnoPunto.current) return
      if (!lugar.location) throw new Error('sin ubicación')
      const p = { lat: lugar.location.lat(), lng: lugar.location.lng() }
      mostrarPunto(p, 17)
      entregar(p, [{ formattedAddress: lugar.formattedAddress, addressComponents: lugar.addressComponents }])
    } catch (e) {
      sesionRef.current = null
      if (turno !== turnoPunto.current) return
      console.warn('Lugar de Google Maps:', e?.message || e)
      setAviso('No se pudo abrir esa dirección. Toca el punto en el mapa.')
    }
  }

  function teclas(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      const s = sugerencias[activa] || sugerencias[0]
      if (s) elegirSugerencia(s)
    } else if (e.key === 'Escape') setSugerencias([])
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && sugerencias.length) {
      e.preventDefault()
      const d = e.key === 'ArrowDown' ? 1 : -1
      setActiva(i => (i + d + sugerencias.length) % sugerencias.length)
    }
  }

  if (estado === 'error') {
    return (
      <div role="status" className="rounded-xl border border-gray-700 bg-gray-900 px-4 py-3 text-xs text-gray-300">
        No se pudo cargar el mapa. Escribe la dirección abajo: el pedido se puede guardar igual.
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <input
          className="input" type="text" role="combobox"
          aria-label="Buscar dirección en el mapa" aria-autocomplete="list"
          aria-expanded={sugerencias.length > 0} aria-controls={`${uid}-lista`}
          aria-activedescendant={activa >= 0 ? `${uid}-${activa}` : undefined}
          autoComplete="off" name="x-buscar-mapa" placeholder="🔎 Buscar calle, sector o lugar…"
          value={texto} onChange={e => setTexto(e.target.value)} onKeyDown={teclas}
        />
        {sugerencias.length > 0 && (
          <ul id={`${uid}-lista`} role="listbox" aria-label="Direcciones encontradas"
            className="absolute z-20 left-0 right-0 mt-1 rounded-xl border border-gray-700 bg-gray-900 overflow-hidden shadow-xl">
            {sugerencias.map((s, i) => (
              <li key={s.placeId || i} id={`${uid}-${i}`} role="option" aria-selected={i === activa}
                onMouseDown={e => e.preventDefault()} onClick={() => elegirSugerencia(s)}
                className={`px-3 py-2.5 min-h-[44px] cursor-pointer border-b border-gray-800 last:border-0 ${i === activa ? 'bg-gray-800' : 'hover:bg-gray-800'}`}>
                <div className="text-white text-sm">{s.mainText?.text || s.text?.text}</div>
                {s.secondaryText?.text && <div className="text-gray-400 text-xs">{s.secondaryText.text}</div>}
              </li>
            ))}
            <li role="presentation" className="px-3 py-1.5 text-[11px] text-gray-400 text-right">Google Maps</li>
          </ul>
        )}
      </div>
      <div className="relative rounded-xl overflow-hidden border border-gray-700">
        <div ref={cajaRef} style={{ height: 280, width: '100%' }} />
        {estado === 'cargando' && (
          <div role="status" className="absolute inset-0 flex items-center justify-center bg-gray-900 text-xs text-gray-400">Cargando mapa…</div>
        )}
      </div>
      <p role="status" className={`text-xs ${aviso ? 'text-yellow-400' : 'text-gray-400'}`}>
        {aviso || 'Busca la dirección, toca el mapa o arrastra el punto hasta la puerta.'}
      </p>
    </div>
  )
}
