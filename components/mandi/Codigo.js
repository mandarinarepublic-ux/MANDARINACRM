import { useState } from 'react'
import { Campo } from './piezas'
import s from './tienda.module.css'

/** La compra que quedó a medias: Jackeline da un código de 6 números. */
export default function Codigo({ hacer, ir, api }) {
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  async function abrir(ev) {
    ev.preventDefault()
    if (ocupado) return
    setOcupado(true); setError('')
    try {
      const r = await api('/api/mandi/venta/retomar', { method: 'POST', body: { codigo } })
      if (r.ok) { hacer({ tipo: 'RETOMAR', r: r.d.retoma }); return }
      setError(r.d.error)
    } catch { setError('No hay conexión a internet. Intenta de nuevo.') }
    setOcupado(false)
  }
  return (
    <form className={`${s.p} ${s.centro}`} autoComplete="off" onSubmit={abrir}>
      <h2 tabIndex={-1}>Sigamos con tu compra</h2>
      <p>Pídele a Jackeline el código de tu compra guardada.</p>
      <div style={{ width: 'min(460px,100%)' }}><Campo etiqueta="Código de 6 números" modo="numeric" max={6} valor={codigo} onCambio={setCodigo} error={error} /></div>
      <button type="submit" className={s.big} disabled={ocupado || codigo.length !== 6}>{ocupado ? 'Un momento…' : 'Abrir mi compra'}</button>
      <button type="button" className={s.sec} disabled={ocupado} onClick={() => ir('inicio')}>Volver</button>
    </form>
  )
}
