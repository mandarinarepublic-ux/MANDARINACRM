'use client'
// Retomar desde el celular la compra que quedó a medias en la tienda (/compra/[clave]).
import { useCallback, useEffect, useRef, useState } from 'react'
import { cuentasDe } from '@/lib/cuentasBancarias'
import { Foto, Opcion, dinero, cls } from './piezas'
import s from './tienda.module.css'

const CUENTAS = cuentasDe('MANDARINA')
const FORMAS = {
  TRANSFERENCIA: ['Transferencia', 'Te mostramos las cuentas'],
  DEUNA: ['De Una', 'Te mostramos el código QR'],
  TARJETA: ['Tarjeta de crédito o débito', 'Pagas en una página segura'],
}
const SIN_RED = 'No hay conexión a internet. Intenta de nuevo.'

function Aviso({ titulo, children }) {
  return <div className={`${s.p} ${s.centro}`}><img className={s.mandi} src="/icons/mandi-cuerpo.webp" alt="" width="480" height="493" /><h2>{titulo}</h2><p>{children}</p></div>
}

function ComoPagar({ d }) {
  const valor = <b>{dinero(d.esperadoC)}</b>
  const bancos = CUENTAS.filter((c) => !c.qr)
  return (
    <div className={`${s.p} ${s.centro}`}>
      <h2>Paga {dinero(d.esperadoC)}</h2>
      {d.pedidoId && <p className={s.tot}>Pedido {d.pedidoId}</p>}
      {d.forma === 'TRANSFERENCIA' && (
        <div className={s.t} style={{ textAlign: 'left', width: 'min(460px,100%)' }}>
          {bancos.map((c) => <p key={c.id}><b>{c.banco}</b> · {c.tipo}<br /><span className={s.tot}>{c.numero}</span></p>)}
          <p>A nombre de {bancos[0].titular}<br />Cédula {bancos[0].cedula}</p>
        </div>
      )}
      {d.forma === 'DEUNA' && <><div className={s.qr}><img src={CUENTAS.find((c) => c.id === 'deuna').qr} alt="Código QR de De Una de Mandarina Republic" /></div><p>Guarda el código o escanéalo desde otro celular, y escribe el valor: {valor}.</p></>}
      {d.forma === 'TARJETA' && (d.link
        ? <a className={s.big} href={d.link} rel="noreferrer">Pagar con tarjeta</a>
        : <p className={s.error}>No pudimos abrir el pago con tarjeta. Respóndenos por WhatsApp y te ayudamos.</p>)}
      {d.forma === 'EFECTIVO' && <p>Acércate al mostrador de la tienda y paga {valor} en efectivo.</p>}
      {['TRANSFERENCIA', 'DEUNA'].includes(d.forma) && <p>Cuando pagues, mándanos la foto de tu comprobante por WhatsApp, en el mismo chat donde te enviamos este link.</p>}
      <p role="status">Esta página te avisa cuando tu pago esté confirmado.</p>
    </div>
  )
}

export default function CompraCelular({ clave }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [forma, setForma] = useState(null)
  const [modo, setModo] = useState('TOTAL')
  const enCurso = useRef(false)
  const [ocupado, setOcupado] = useState(false)

  const pedir = useCallback(async (body) => {
    const r = await fetch(`/api/publico/compra/${encodeURIComponent(clave)}`, {
      cache: 'no-store', signal: AbortSignal.timeout(55e3),
      ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    })
    const x = await r.json().catch(() => ({ error: 'No pudimos seguir ahora. Intenta de nuevo.' }))
    if (x.estado) setD(x)
    return x
  }, [clave])
  const cargar = useCallback(() => pedir().then((x) => setError(x.error || ''), () => setError(SIN_RED)), [pedir])

  useEffect(() => { cargar() }, [cargar])
  const espera = d?.estado === 'ESPERA'
  useEffect(() => {
    if (!espera) return
    const ver = () => { if (document.visibilityState === 'visible') pedir().catch(() => { /* en la próxima */ }) }
    const t = setInterval(ver, 10e3)
    document.addEventListener('visibilitychange', ver)   // vuelve de la app del banco
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', ver) }
  }, [espera, pedir])

  async function pagar() {
    if (enCurso.current) return   // dos toques son uno; y el servidor tampoco crea dos
    enCurso.current = true; setOcupado(true); setError('')
    try { setError((await pedir({ forma, modo: d.hacerC > 0 ? modo : 'TOTAL', huella: d.huella })).error || ''); window.scrollTo(0, 0) } catch { setError(SIN_RED) }
    enCurso.current = false; setOcupado(false)
  }

  let pantalla
  if (!d) {
    pantalla = error
      ? <div className={`${s.p} ${s.centro}`}><p className={s.error} role="alert">{error}</p><button type="button" className={s.big} onClick={cargar}>Intentar de nuevo</button></div>
      : <div className={`${s.p} ${s.centro}`} role="status">Abriendo tu compra…</div>
  } else if (d.estado === 'PAGADA') pantalla = <Aviso titulo="¡Esta compra ya está pagada! 🧡">{d.pedidoId ? `Es tu pedido ${d.pedidoId}. ` : ''}La hoja te llega por WhatsApp.</Aviso>
  else if (d.estado === 'VENCIDA') pantalla = <Aviso titulo="Esta compra ya no está guardada">Las guardamos 7 días. Escríbenos por WhatsApp y armamos una nueva.</Aviso>
  else if (d.estado === 'APAGADA') pantalla = <Aviso titulo="Ahora no podemos abrir tu compra">Escríbenos por WhatsApp y te ayudamos.</Aviso>
  else if (espera) pantalla = <ComoPagar d={d} />
  else if (!d.lineas.length) pantalla = <Aviso titulo="Ya no queda lo que elegiste">{d.cambios.join(' ')} Escríbenos por WhatsApp y te mostramos otras opciones.</Aviso>
  else pantalla = (
    <div className={s.p}>
      <h2>Tu compra en Mandarina</h2>
      {error && <p className={s.error} role="alert">{error}</p>}
      {d.cambios.length > 0 && <div className={s.error}>{d.cambios.map((c) => <p key={c}>{c}</p>)}</div>}
      <div className={s.t}>
        {d.lineas.map((l, i) => (
          <div key={i} className={s.li}>
            <Foto src={l.foto} ancho={160} />
            <div><h3>{l.cantidad > 1 ? `${l.cantidad} × ` : ''}{l.nombre}</h3><span className={s.gris}>{[l.talla && `Talla ${l.talla}`, l.color, l.origen === 'SUCURSAL' ? 'lista en la tienda' : 'lista en 3 días laborables'].filter(Boolean).join(' · ')}</span></div>
            <b className={s.monto}>{dinero(l.subtotalC)}</b>
          </div>
        ))}
        {d.envioC > 0 && <p>Envío {dinero(d.envioC)}</p>}
        <p className={s.tot}>Total {dinero(d.totalC)}</p>
      </div>
      {d.hacerC > 0 && (
        <div className={s.fila}>
          <Opcion titulo={`Todo ${dinero(d.totalC)}`} elegida={modo === 'TOTAL'} onClick={() => setModo('TOTAL')}>Quedas al día</Opcion>
          <Opcion titulo={`Abono ${dinero(d.minimoC)}`} elegida={modo === 'ABONO'} onClick={() => setModo('ABONO')}>Saldo {dinero(d.totalC - d.minimoC)} al recibir</Opcion>
        </div>
      )}
      <h3>Elige una forma de pago</h3>
      <div className={s.formas}>
        {d.formas.map((f) => <Opcion key={f} titulo={FORMAS[f][0]} elegida={forma === f} onClick={() => setForma(f)}>{FORMAS[f][1]}</Opcion>)}
      </div>
      {!d.formas.length && <p className={s.error}>Ahora no podemos cobrar por aquí. Escríbenos por WhatsApp.</p>}
      <p>Si prefieres pagar en efectivo, acércate a la tienda: ahí abrimos esta misma compra.</p>
      <button type="button" className={cls(s.big, s.pie)} disabled={!forma || ocupado} onClick={pagar}>{ocupado ? 'Un momento…' : forma ? 'Confirmar y pagar' : 'Elige una forma de pago'}</button>
    </div>
  )
  return <main className={s.raiz}>{pantalla}</main>
}
