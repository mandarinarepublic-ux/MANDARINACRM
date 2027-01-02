import { useEffect, useMemo, useRef, useState } from 'react'
import { PRENDAS, TALLAS_PERSONALIZADO, MASCOTA_C, MASCOTA_HASTA } from '@/lib/ventaTienda/personalizado'
import { repreciar } from '@/lib/ventaTienda/precios'
import { MAX_CANTIDAD } from '@/lib/checkoutTienda'
import { borrarGuardado } from '@/lib/disenadorMarco'
import { qrDataUrl } from '@/lib/qr'
import { Opcion, Cantidad, dinero, cls } from './piezas'
import s from './tienda.module.css'

// El mismo diseñador de Nueva Venta (public/disenador), con lo que vende la tablet.
const MARCO = `/disenador/index.html?modo=cliente&prendas=${Object.keys(PRENDAS).join(',')}&mascota=${MASCOTA_C / 100}&hasta=${MASCOTA_HASTA}`
const LADOS = [['fotoPecho', 'Frente'], ['fotoEspalda', 'Espalda'], ['fotoMangaD', 'Manga derecha'], ['fotoMangaI', 'Manga izquierda']]
const SIN_RED = 'No hay conexión a internet. Intenta de nuevo.'
const nuevoId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => (n % 36).toString(36)).join('')

/** El QR para pasar fotos del celular. Avisa cada foto que llega con `onFotos([File])`. */
function DesdeCelular({ api, abierto, onCerrar, onFotos }) {
  const [codigo, setCodigo] = useState(null)   // { clave, url, hasta }
  const [error, setError] = useState('')
  const [vuelta, setVuelta] = useState(0)
  const vistas = useRef(new Set())
  const entregar = useRef(onFotos)
  entregar.current = onFotos

  useEffect(() => {
    if (!abierto || (codigo && codigo.hasta > Date.now())) return
    let vivo = true
    setError('')
    api('/api/mandi/venta/foto', { method: 'POST' }).then((r) => {
      if (!vivo) return
      if (!r.ok) { setError(r.d.error); return }
      vistas.current = new Set()
      setCodigo({ clave: r.d.clave, qr: qrDataUrl(r.d.url), hasta: Date.now() + r.d.minutos * 60e3 })
    }, () => vivo && setError(SIN_RED))
    return () => { vivo = false }
  }, [abierto, vuelta])   // eslint-disable-line react-hooks/exhaustive-deps

  // Aunque se cierre el cuadro, la segunda foto también tiene que llegar.
  const clave = codigo?.clave
  useEffect(() => {
    if (!clave) return
    let ocupado = false, vivo = true
    const t = setInterval(async () => {
      if (Date.now() > codigo.hasta + 60e3) { clearInterval(t); setCodigo(null); return }
      if (ocupado) return
      ocupado = true
      try {
        const r = await api(`/api/mandi/venta/foto?clave=${clave}`)
        for (const a of r.ok ? r.d.archivos.filter((x) => !vistas.current.has(x.n)) : []) {
          const b = await (await fetch(a.url, { cache: 'no-store' })).blob()
          if (!vivo) return
          vistas.current.add(a.n)
          entregar.current([new File([b], `celular-${a.n}.${b.type === 'image/png' ? 'png' : 'jpg'}`, { type: b.type })])
        }
      } catch { /* en la próxima */ }
      ocupado = false
    }, 2500)
    return () => { vivo = false; clearInterval(t) }
  }, [clave, api])   // eslint-disable-line react-hooks/exhaustive-deps

  if (!abierto) return null
  return (
    <div className={s.velo} role="dialog" aria-modal="true" aria-label="Pasar una foto de tu celular"><div>
      <h2>Escanea con la cámara de tu celular</h2>
      {error ? <><p className={s.error} role="alert">{error}</p><button type="button" className={s.big} onClick={() => setVuelta(vuelta + 1)}>Intentar de nuevo</button></>
        : codigo ? <><img src={codigo.qr} alt="Código QR para pasar tu foto" style={{ width: 'min(300px,100%)', margin: '0 auto', imageRendering: 'pixelated' }} /><p>Se abre una página para escoger tu foto. Cuando la envíes, aparece aquí sola.</p></>
          : <p role="status">Preparando tu código…</p>}
      <button type="button" className={s.sec} onClick={onCerrar}>Volver al diseño</button>
    </div></div>
  )
}

export default function Personalizado({ e, hacer, ir, api, disenos }) {
  const marco = useRef(null)
  const [listo, setListo] = useState(false)
  const [aviso, setAviso] = useState('')
  const [conQr, setConQr] = useState(false)
  const [salir, setSalir] = useState(false)
  const [d, setD] = useState(null)             // lo que entregó el diseñador
  const [cuantas, setCuantas] = useState({})   // { M: 2 }
  const [talla, setTalla] = useState(null)

  useEffect(() => { borrarGuardado(); return borrarGuardado }, [])
  useEffect(() => {
    function recibir(ev) {
      if (ev.origin !== window.location.origin || ev.source !== marco.current?.contentWindow) return
      const { disenador: tipo, datos } = ev.data || {}
      if (tipo === 'listo') setListo(true)
      else if (tipo === 'foto') setConQr(true)
      else if (tipo === 'toco') window.dispatchEvent(new Event('pointerdown'))   // sigue aquí: no se borra
      else if (tipo === 'error') setAviso('No pudimos preparar tu diseño. Toca «Usar este diseño» otra vez.')
      else if (tipo === 'usar') { setAviso(''); setD(datos) }
    }
    window.addEventListener('message', recibir)
    return () => window.removeEventListener('message', recibir)
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [d])

  const fotos = useMemo(() => (d ? LADOS.filter(([k]) => d.fotos[k]).map(([k, lado]) => ({ k, lado, url: URL.createObjectURL(d.fotos[k]) })) : []), [d])
  const poner = (archivos) => {
    marco.current?.contentWindow?.postMessage({ crm: 'imagenes', archivos }, window.location.origin)
    window.dispatchEvent(new Event('pointerdown'))
    setConQr(false)
  }
  const volver = () => {
    let sinUsar = true
    try { sinUsar = marco.current.contentWindow.crmSinUsar() } catch { /* todavía cargando */ sinUsar = false }
    if (sinUsar || d) setSalir(true)
    else ir('elegir')
  }

  const id = useRef(nuevoId())
  const elegidas = TALLAS_PERSONALIZADO.filter((t) => cuantas[t] > 0)
  const nuevas = d ? elegidas.map((t) => ({
    origen: 'PERSONALIZADO', clave: `${id.current}-${t}`, nombre: PRENDAS[d.prenda].nombre, prenda: d.prenda, talla: t, color: d.color, cantidad: cuantas[t],
    foto: fotos[0].url, diseno: d.diseno, huella: d.huella, detalle: d.detalle, notas: d.notas,
  })) : []
  // El hoodie baja de precio por cantidad: cuentan también las iguales que ya están en la compra.
  const conPrecio = repreciar([...e.compra, ...nuevas]).slice(e.compra.length)
  const unidades = nuevas.reduce((n, l) => n + l.cantidad, 0)
  const total = conPrecio.reduce((n, l) => n + l.precioC * l.cantidad, 0)
  const desde = d && repreciar([{ origen: 'PERSONALIZADO', clave: 'x', prenda: d.prenda, talla: 'M', color: d.color, diseno: d.diseno, huella: d.huella, cantidad: 1 }])[0].precioC

  function agregar() {
    disenos.current[id.current] = { fotos: d.fotos, originales: d.archivos, subidas: new Map() }
    hacer({ tipo: 'AGREGAR_DISENO', lineas: nuevas })
  }

  return (
    <>
      <div className={s.marco} hidden={Boolean(d)}>
        <div className={cls(s.fila, s.entre)}>
          <button type="button" className={s.sec} onClick={volver}>Volver</button>
          <h2 tabIndex={-1}>Diseña tu prenda</h2>
        </div>
        {aviso && <p className={s.error} role="alert">{aviso}</p>}
        <div>
          <iframe ref={marco} title="Diseñador de prendas" src={MARCO} />
          {!listo && <p role="status">Abriendo el diseñador…</p>}
        </div>
      </div>

      {d && (
        <div className={s.p}>
          <div><button type="button" className={s.sec} onClick={() => setD(null)}>Cambiar el diseño</button></div>
          <div className={s.dos}>
            <div className={s.col}>
              {fotos.map((f) => <figure key={f.k} className={s.lado}><img src={f.url} alt={`Tu diseño: ${f.lado}`} />{fotos.length > 1 && <figcaption>{f.lado}</figcaption>}</figure>)}
            </div>
            <div className={s.col}>
              <h2 tabIndex={-1}>{PRENDAS[d.prenda].nombre}</h2>
              <p>{d.color}</p>
              <p className={s.tot}>{dinero(desde)}{PRENDAS[d.prenda].porCantidad && !d.diseno.some((x) => x.mascota) && <small className={s.baja}> · si llevas más, baja el precio</small>}</p>
              <h3>Elige tu talla</h3>
              <div className={s.fila}>
                {TALLAS_PERSONALIZADO.map((t) => (
                  <Opcion key={t} className={s.talla} titulo={t} elegida={t === talla} onClick={() => { setTalla(t); setCuantas((c) => ({ ...c, [t]: c[t] || 1 })) }}>{cuantas[t] ? `${cuantas[t]}` : ''}</Opcion>
                ))}
              </div>
              {talla && cuantas[talla] > 0 && (
                <>
                  <h3>¿Cuántas en talla {talla}?</h3>
                  <div className={s.fila}>
                    <Cantidad n={cuantas[talla]} max={MAX_CANTIDAD} nombre={`talla ${talla}`} onCambio={(n) => setCuantas((c) => ({ ...c, [talla]: n }))} />
                    <button type="button" className={s.sec} onClick={() => { setCuantas((c) => ({ ...c, [talla]: 0 })); setTalla(null) }}>Quitar {talla}</button>
                  </div>
                  <p>Puedes tocar otra talla para llevar el mismo diseño.</p>
                </>
              )}
              <p className={s.ojo}><b>La hacemos como la ves aquí.</b> Revisa bien el diseño, el color y la talla antes de pagar.</p>
              <p>Lista en 3 días laborables.</p>
              <button type="button" className={s.big} disabled={!unidades} onClick={agregar}>{unidades ? `Agregar ${unidades} · ${dinero(total)}` : 'Elige tu talla'}</button>
            </div>
          </div>
        </div>
      )}

      <DesdeCelular api={api} abierto={conQr} onCerrar={() => setConQr(false)} onFotos={poner} />
      {salir && (
        <div className={s.velo} role="alertdialog" aria-label="¿Dejar este diseño?"><div>
          <h2>¿Dejar este diseño?</h2>
          <p>Si sales, se borra lo que armaste.</p>
          <button type="button" className={s.big} onClick={() => setSalir(false)}>Seguir diseñando</button>
          <button type="button" className={s.sec} onClick={() => ir('elegir')}>Salir</button>
        </div></div>
      )}
    </>
  )
}
