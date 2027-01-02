import { Opcion, dinero, cls } from './piezas'
import s from './tienda.module.css'

const FORMAS = [
  ['TRANSFERENCIA', 'transferencia', 'Transferencia', 'Te enviamos las cuentas por WhatsApp', 'Generar mi pedido'],
  ['DEUNA', 'deuna', 'De Una', 'Escaneas el código QR aquí mismo', 'Generar mi pedido y ver el QR'],
  ['EFECTIVO', 'efectivo', 'Efectivo', 'Le pagas a Jackeline en el mostrador', 'Pagar en el mostrador'],
  ['TARJETA', 'tarjeta', 'Tarjeta de crédito o débito', 'Te enviamos el link de pago por WhatsApp', 'Enviarme el link de pago'],
]

export default function Pago({ e, hacer, ir, ajustes, ocupado, onConfirmar, onSalir }) {
  const { totalC, minimoC, hacerC, envioC } = e.cot
  const formas = FORMAS.filter(([, ajuste]) => ajustes?.[ajuste])
  const elegida = formas.find(([f]) => f === e.forma)
  return (
    <div className={s.p}>
      <div className={cls(s.fila, s.entre)}><h2 tabIndex={-1}>¿Cómo vas a pagar?</h2><span className={s.tot}>Total {dinero(totalC)}</span></div>
      {envioC > 0 && <p>Incluye {dinero(envioC)} de envío.</p>}
      {e.retoma && (
        <div className={s.t}>
          {e.cot.lineas.map((l, i) => <p key={i}>{l.cantidad} × {l.nombre}{l.talla ? `, talla ${l.talla}` : ''} · {dinero(l.subtotalC)}</p>)}
          {e.retoma.cambios.map((c) => <p key={c} className={s.mal}>{c}</p>)}
        </div>
      )}
      {hacerC > 0 && (
        <div className={s.fila}>
          <Opcion titulo={`Abono ${dinero(minimoC)}`} elegida={e.modo === 'ABONO'} onClick={() => hacer({ tipo: 'MODO', valor: 'ABONO' })}>Saldo {dinero(totalC - minimoC)} al recibir</Opcion>
          <Opcion titulo={`Todo ${dinero(totalC)}`} elegida={e.modo === 'TOTAL'} onClick={() => hacer({ tipo: 'MODO', valor: 'TOTAL' })}>Quedas al día</Opcion>
        </div>
      )}
      <h3>Elige una forma de pago</h3>
      <div className={s.formas}>
        {formas.map(([f, , titulo, nota]) => <Opcion key={f} titulo={titulo} elegida={e.forma === f} onClick={() => hacer({ tipo: 'FORMA', valor: f })}>{nota}</Opcion>)}
      </div>
      {!formas.length && <p className={s.error}>Ahora no podemos cobrar aquí. Pídele ayuda a Jackeline.</p>}
      {elegida && <p>{e.forma === 'EFECTIVO' ? 'La hoja de tu pedido te llega al' : 'Te escribimos al'} <b>{e.cliente.celular}</b>. {e.retoma ? 'Si no es tu WhatsApp, lo corriges en el siguiente paso.' : 'Si no es tu WhatsApp, toca Volver y corrígelo.'}</p>}
      {e.error && <p className={s.error} role="alert">{e.error}</p>}
      <div className={cls(s.fila, s.pie)}>
        <button type="button" className={s.sec} disabled={ocupado} onClick={() => (e.retoma ? onSalir() : ir('datos'))}>{e.retoma ? 'Salir' : 'Volver'}</button>
        <button type="button" className={cls(s.big, s.crece)} disabled={!elegida || ocupado} onClick={onConfirmar}>
          {ocupado ? 'Un momento…' : elegida ? elegida[4] : 'Elige una forma de pago'}
        </button>
      </div>
    </div>
  )
}
