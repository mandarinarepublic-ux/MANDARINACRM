'use client'
// 🔮 Mandi en la tablet del mostrador: el cliente compra solo. La usa el rol
// AUTOSERVICIO; el personal sigue viendo la pantalla de siempre (app/mandi/page.js).
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { nuevoIdCheckout } from '@/lib/checkoutTienda'
import { leerCliente } from '@/lib/ventaTienda/entrada'
import { reducir, estadoInicial, paraServidor } from '@/lib/ventaTienda/reductor'
import Inicio from './Inicio'
import Elegir from './Elegir'
import Producto from './Producto'
import Personalizado from './Personalizado'
import Carrito from './Carrito'
import Datos from './Datos'
import Pago from './Pago'
import Espera from './Espera'
import Codigo from './Codigo'
import Seguimiento from './Seguimiento'
import { subirDisenos } from '@/lib/ventaTienda/subirDisenos'
import HojaAutomatica from '@/components/ventaTienda/HojaAutomatica'
import s from './tienda.module.css'

const CLAVE_ID = 'mandi_compra'   // solo el id, al azar: con él se recupera la compra si se corta
const SIN_TOCAR = 180e3
const AVISO = 30e3
const SIN_RED = 'No hay conexión a internet. Revisa el Wi-Fi e intenta de nuevo.'
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))

/** { ok, status, d }. Lanza solo si no hubo respuesta. */
async function api(url, { method = 'GET', body } = {}) {
  const r = await fetch(url, {
    method, cache: 'no-store', signal: AbortSignal.timeout(25e3),
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  if (r.status === 401) { window.location.href = '/?volver=/mandi'; return new Promise(() => {}) }
  return { ok: r.ok, status: r.status, d: await r.json().catch(() => ({ error: 'No pudimos seguir ahora. Intenta de nuevo.' })) }
}

const guardarId = (id) => { try { sessionStorage.setItem(CLAVE_ID, id) } catch { /* sin almacenamiento */ } }
const leerId = () => { try { return sessionStorage.getItem(CLAVE_ID) } catch { return null } }
const borrarId = () => { try { sessionStorage.removeItem(CLAVE_ID) } catch { /* sin almacenamiento */ } }

export default function ModoTienda({ build }) {
  const [e, hacer] = useReducer(reducir, null, estadoInicial)
  const [catalogo, setCatalogo] = useState(null) // { ajustes, hoy, modelos, error? }
  const [ocupado, setOcupado] = useState(false)
  const [cortada, setCortada] = useState(false)
  const [restan, setRestan] = useState(null)     // segundos para borrar, cuando nadie toca
  const turno = useRef(0)                         // cambia con cada cliente: lo que llegue tarde se ignora
  const id = useRef(null)
  const disenos = useRef({})                      // imágenes de lo personalizado: suben recién al confirmar
  const raiz = useRef(null)
  const ir = useCallback((paso) => hacer({ tipo: 'IR', paso }), [])

  // Nadie volvió y ya había escrito sus datos: la compra queda guardada para retomarla.
  const guardarAMedias = useRef(null)
  guardarAMedias.current = async () => {
    if (!catalogo?.ajustes?.carrito || e.retoma || e.venta || !e.compra.length) return
    if (leerCliente(paraServidor(e), { factura: e.factura }).errores) return
    const suyo = id.current || nuevoIdCheckout()   // antes de esperar: enseguida se borra para el siguiente
    try {
      const pedido = paraServidor(e, await subirDisenos(e.compra, disenos.current))
      await api('/api/mandi/venta/carrito', { method: 'POST', body: { id: suyo, ...pedido } })
    } catch { /* sin internet: se pierde, como antes */ }
  }

  const reiniciar = useCallback(() => {
    turno.current++
    id.current = null
    disenos.current = {}
    borrarId()
    setOcupado(false); setCortada(false); setRestan(null)
    hacer({ tipo: 'REINICIAR' })
  }, [])

  const cargar = useCallback(async () => {
    try {
      const r = await api('/api/mandi/venta/catalogo')
      setCatalogo((c) => (r.ok ? r.d : { ...c, error: r.d.error }))
    } catch { setCatalogo((c) => (c?.ajustes ? c : { ...c, error: SIN_RED })) }
  }, [])

  // Al volver a empezar y al abrir la lista, lo que hay AHORA en la tienda.
  useEffect(() => { if (e.paso === 'inicio' || e.paso === 'elegir') cargar() }, [e.paso, cargar])
  useEffect(() => {
    if (e.paso !== 'inicio') return
    // La tablet queda abierta días: sigue sola si vuelve el internet, renueva su sesión
    // y toma la versión nueva, siempre entre un cliente y otro.
    const t = setInterval(async () => {
      cargar()
      try {
        const r = await api('/api/auth/yo')
        if (r.ok && build && r.d.build && r.d.build !== build) window.location.reload()
      } catch { /* sin internet: en la próxima */ }
    }, 5 * 60e3)
    return () => clearInterval(t)
  }, [e.paso, build, cargar])
  const sinAjustes = e.paso === 'inicio' && Boolean(catalogo?.error) && !catalogo.ajustes
  useEffect(() => {
    if (!sinAjustes) return
    const t = setInterval(cargar, 10e3)
    return () => clearInterval(t)
  }, [sinAjustes, cargar])

  // Se recargó la página con una compra hecha: se sigue donde iba.
  useEffect(() => {
    const guardado = leerId()
    if (!guardado) return
    const mio = turno.current
    ;(async () => {
      for (let i = 0; i < 10; i++) {
        try {
          const r = await api(`/api/mandi/venta/${guardado}`)
          if (mio !== turno.current || (id.current && id.current !== guardado)) return
          if (r.ok) { id.current = guardado; hacer({ tipo: 'VENTA', venta: r.d.venta }) } else if (r.status === 404) borrarId()
          if (r.status < 500) return
        } catch { /* sin internet: se intenta otra vez */ }
        await pausa(3000)
      }
    })()
  }, [])
  useEffect(() => () => { turno.current++ }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
    raiz.current?.querySelector('h2')?.focus({ preventScroll: true })
  }, [e.paso])

  // Nadie toca por 3 minutos: se borra todo para el siguiente, con aviso 30 s antes.
  const limpia = e.paso === 'inicio' && !e.compra.length
  useEffect(() => {
    if (limpia || cortada) return   // sin internet se le pidió esperar: los 3 minutos empiezan cuando vuelve
    let ultimo = Date.now()
    const toco = () => { ultimo = Date.now(); setRestan(null) }
    const t = setInterval(() => {
      const falta = SIN_TOCAR - (Date.now() - ultimo)
      if (falta <= 0) { guardarAMedias.current(); reiniciar() }
      else setRestan(falta <= AVISO ? Math.ceil(falta / 1000) : null)
    }, 1000)
    const eventos = ['pointerdown', 'keydown', 'input', 'scroll']
    eventos.forEach((x) => window.addEventListener(x, toco, { capture: true, passive: true }))
    return () => { clearInterval(t); eventos.forEach((x) => window.removeEventListener(x, toco, { capture: true })) }
  }, [limpia, cortada, reiniciar])

  // ¿Ya entró el pago?
  const esperando = e.paso === 'espera' && e.venta.estado === 'ESPERA_PAGO' ? e.venta.id : null
  useEffect(() => {
    if (!esperando) return
    const mio = turno.current
    const t = setInterval(async () => {
      try {
        const r = await api(`/api/mandi/venta/${esperando}`)
        if (r.ok && mio === turno.current) hacer({ tipo: 'VENTA', venta: r.d.venta })
      } catch { /* sin internet: en la próxima */ }
    }, 5000)
    return () => clearInterval(t)
  }, [esperando])

  /** Lo que respondió el servidor cuando no se pudo. */
  const rechazo = (r, paso) => {
    if (r.d.retoma) hacer({ tipo: 'RETOMAR', r: r.d.retoma, aviso: r.d.error })
    else if (r.d.faltan) hacer({ tipo: 'FALTAN', faltan: r.d.faltan, error: r.d.error })
    else if (r.d.compra) hacer({ tipo: 'COTIZADA', compra: r.d.compra, aviso: r.d.error })
    else hacer({ tipo: 'ERROR', error: r.d.error, errores: r.d.errores, paso: r.d.errores ? 'datos' : paso })
  }

  async function cotizar() {
    if (ocupado) return
    const pedido = paraServidor(e)
    const c = leerCliente(pedido, { factura: e.factura })
    if (c.errores) { hacer({ tipo: 'ERROR', error: 'Revisa tus datos.', errores: c.errores }); return }
    const mio = turno.current
    setOcupado(true)
    try {
      const r = await api('/api/mandi/venta/cotizar', { method: 'POST', body: { lineas: pedido.lineas, entrega: { tipo: pedido.entrega.tipo } } })
      if (mio !== turno.current) return
      if (r.ok) hacer({ tipo: 'COTIZADA', compra: r.d.compra })
      else rechazo(r, 'datos')
    } catch { if (mio === turno.current) hacer({ tipo: 'ERROR', error: SIN_RED }) }
    if (mio === turno.current) setOcupado(false)
  }

  async function confirmar() {
    if (ocupado) return
    const mio = turno.current
    setOcupado(true)
    let subidas
    try { subidas = await subirDisenos(e.compra, disenos.current) } catch {
      if (mio === turno.current) { setOcupado(false); hacer({ tipo: 'ERROR', error: 'No pudimos enviar tu diseño. Toca el botón otra vez.' }) }
      return
    }
    if (mio !== turno.current) return
    id.current ||= e.retoma?.nuevaId || nuevoIdCheckout()
    guardarId(id.current) // ANTES de enviar: si se corta, con esto se sabe si la compra quedó
    const url = `/api/mandi/venta/${id.current}`
    const pago = { id: id.current, forma: e.forma, modo: e.cot.hacerC > 0 ? e.modo : 'TOTAL' }
    const body = e.retoma ? { ...pago, retomar: e.retoma.id, huella: e.retoma.huella } : { ...pago, ...paraServidor(e, subidas), totalC: e.cot.totalC }
    const listo = (venta) => { setOcupado(false); setCortada(false); hacer({ tipo: 'VENTA', venta }) }
    let guardada = null
    for (let intento = 0, fallas = 0; ; intento++) {
      try {
        if (intento) {
          const g = await api(url)
          if (mio !== turno.current) return
          guardada = g.ok ? g.d.venta : null
          if (guardada && (guardada.pedidoId || guardada.forma === 'EFECTIVO')) { listo(guardada); return }
        }
        // Repetir el mismo id nunca crea otra compra: termina la que quedó a medias.
        const r = await api('/api/mandi/venta', { method: 'POST', body })
        if (mio !== turno.current) return
        if (r.ok) { listo(r.d.venta); return }
        if (r.status < 500 || ++fallas >= 3) {
          if (guardada) { listo(guardada); return }
          setOcupado(false); setCortada(false); rechazo(r, 'pago')
          return
        }
      } catch {
        if (mio !== turno.current) return
        setCortada(true)
      }
      await pausa(3000)
      if (mio !== turno.current) return
    }
  }

  const comun = { e, hacer, ir, api }
  return (
    <main className={s.raiz} ref={raiz}>
      {e.paso === 'inicio' && <Inicio ir={ir} sePuedeComprar={catalogo?.ajustes?.venta === true} conCodigo={catalogo?.ajustes?.carrito === true} />}
      {e.paso === 'codigo' && <Codigo {...comun} />}
      {e.paso === 'seguimiento' && <Seguimiento ir={ir} api={api} />}
      {e.paso === 'elegir' && <Elegir {...comun} catalogo={catalogo} recargar={cargar} />}
      {e.paso === 'producto' && <Producto {...comun} />}
      {e.paso === 'personalizado' && <Personalizado {...comun} disenos={disenos} />}
      {e.paso === 'carrito' && <Carrito {...comun} />}
      {e.paso === 'datos' && <Datos {...comun} ocupado={ocupado} onSeguir={cotizar} />}
      {e.paso === 'pago' && <Pago {...comun} ajustes={catalogo?.ajustes} ocupado={ocupado} onConfirmar={confirmar} onSalir={reiniciar} />}
      {e.paso === 'espera' && <Espera venta={e.venta} nombre={e.nombre} hacer={hacer} api={api} terminar={reiniciar} />}
      {/* Si aquí no sale, la manda el celular de Jackeline al abrir su lista. */}
      {e.paso === 'espera' && e.venta.hoja === 'pendiente' && <HojaAutomatica key={e.venta.id} url={`/api/mandi/venta/${e.venta.id}/hoja`} />}

      {cortada && restan === null && (
        <div className={s.velo} role="alert"><div>
          <h2>Se cortó el internet</h2>
          <p>Estamos confirmando tu compra. Espera aquí: apenas vuelva, seguimos donde íbamos.</p>
        </div></div>
      )}
      {restan !== null && (
        <div className={s.velo} role="alertdialog" aria-label="¿Sigues aquí?"><div>
          <h2>¿Sigues aquí?</h2>
          <p>Por tu seguridad borramos todo en {restan} {restan === 1 ? 'segundo' : 'segundos'}.</p>
          <button type="button" className={s.big} onClick={() => setRestan(null)}>Sí, sigo aquí</button>
        </div></div>
      )}
    </main>
  )
}
