import { useState } from 'react'
import { cuentasDe } from '@/lib/cuentasBancarias'
import { Campo, dinero } from './piezas'
import s from './tienda.module.css'

const QR = cuentasDe('MANDARINA').find((c) => c.id === 'deuna').qr

function Corregir({ venta, hacer, api, efectivo }) {
  const [abierto, setAbierto] = useState(false)
  const [celular, setCelular] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  async function enviar(ev) {
    ev.preventDefault()
    if (enviando) return
    setEnviando(true); setError('')
    try {
      const r = await api(`/api/mandi/venta/${venta.id}`, { method: 'PATCH', body: { celular } })
      if (r.ok) { hacer({ tipo: 'VENTA', venta: r.d.venta }); setAbierto(false); setCelular('') } else setError(r.d.error)
    } catch { setError('No hay conexión a internet. Intenta de nuevo.') }
    setEnviando(false)
  }
  if (!abierto) return <button type="button" className={s.sec} onClick={() => setAbierto(true)}>{efectivo ? 'Corregir mi celular' : '¿No te llegó? Corregir mi celular'}</button>
  return (
    <form className={s.col} style={{ width: 'min(460px,100%)' }} autoComplete="off" onSubmit={enviar}>
      <Campo etiqueta="Tu celular con WhatsApp" modo="tel" max={20} valor={celular} onCambio={setCelular} error={error} autoFocus />
      <button type="submit" className={s.big} disabled={enviando || !celular.trim()}>{enviando ? 'Enviando…' : efectivo ? 'Guardar este número' : 'Enviar a este número'}</button>
      <button type="button" className={s.sec} onClick={() => setAbierto(false)}>Cancelar</button>
    </form>
  )
}

export default function Espera({ venta: v, nombre, hacer, api, terminar }) {
  const n = nombre ? `, ${nombre}` : ''
  const valor = <b>{dinero(v.esperadoC)}</b>
  const hoy = v.lineas.some((l) => l.origen === 'SUCURSAL')
  const otra = <button type="button" className={s.sec} onClick={terminar}>Terminar</button>
  const pedido = v.pedidoId && <p className={s.tot}>Pedido {v.pedidoId}</p>
  const caja = (...hijos) => <div className={`${s.p} ${s.centro}`} role="status">{hijos}</div>

  if (v.estado === 'PAGADA') return caja(
    <h2 key="t" tabIndex={-1}>¡Pago confirmado{n}! 🧡</h2>, <div key="p">{pedido}</div>,
    <p key="h">{hoy ? 'Jackeline te entrega lo que te llevas hoy. ' : ''}La hoja de tu pedido te llega por WhatsApp.</p>, <div key="o">{otra}</div>,
  )
  if (v.estado !== 'ESPERA_PAGO') return caja(
    <h2 key="t" tabIndex={-1}>Esta compra ya no está activa</h2>, <p key="p">Si todavía la quieres, pídele ayuda a Jackeline.</p>, <div key="o">{otra}</div>,
  )
  if (v.forma === 'EFECTIVO') return caja(
    <h2 key="t" tabIndex={-1}>¡Gracias{n}! Este es tu turno</h2>, <div key="n" className={s.turno}>{v.turno}</div>,
    <p key="p">Acércate a Jackeline y paga {valor} en efectivo.<br />La hoja de tu pedido te llega por WhatsApp al <b>{v.celular}</b>.</p>,
    <Corregir key="c" venta={v} hacer={hacer} api={api} efectivo />, <div key="o">{otra}</div>,
  )

  // El servidor falló varias veces: todavía no hay pedido ni salió ningún mensaje.
  if (!v.pedidoId) return caja(
    <h2 key="t" tabIndex={-1}>Tu compra quedó guardada{n}</h2>,
    <p key="p">Estamos generando tu pedido y está demorando. Todavía no te enviamos nada: pídele ayuda a Jackeline.</p>, <div key="o">{otra}</div>,
  )

  const al = <b>{v.celular}</b>
  return (
    <div className={`${s.p} ${s.centro}`}>
      <h2 tabIndex={-1}>{v.forma === 'DEUNA' ? <>Escanea y paga {dinero(v.esperadoC)}</> : `¡Listo${n}! Revisa tu WhatsApp`}</h2>
      {pedido}
      {v.forma === 'TRANSFERENCIA' && <p>Te enviamos las cuentas al {al}.<br />Transfiere ahora {valor} y responde ese mensaje con la foto de tu comprobante. Si necesitas ayuda, Jackeline está a tu lado.</p>}
      {v.forma === 'DEUNA' && (
        <>
          <div className={s.qr}><img src={QR} alt="Código QR de De Una de Mandarina Republic" /></div>
          <p>Escanéalo con De Una o con la app de tu banco y escribe el valor: {valor}.<br />También te lo enviamos al {al}. Responde ese mensaje con tu comprobante.</p>
        </>
      )}
      {v.forma === 'TARJETA' && <p>Te enviamos el link para pagar {valor} con tarjeta al {al}.<br />Ábrelo y paga ahora desde tu celular. Si necesitas ayuda, Jackeline está a tu lado.</p>}
      {v.whatsapp === 'fallo' && <p className={s.error} role="alert">El mensaje no salió. Revisa tu celular o pídele ayuda a Jackeline.</p>}
      {hoy && <p>Lo que te llevas hoy está apartado. Jackeline te lo entrega apenas se confirme tu pago.</p>}
      <Corregir venta={v} hacer={hacer} api={api} />
      {otra}
    </div>
  )
}
