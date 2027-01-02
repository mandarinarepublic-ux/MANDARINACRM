// «¿Cómo va mi pedido?»: número Y celular, como mandarinaec.com/pedido. Sin enlaces que
// saquen de Mandi, y sin decir que debe un saldo: la pantalla la ven otros clientes.
import { useState } from 'react'
import { ETAPAS_CLIENTE } from '@/lib/etapaCliente'
import { Campo, Foto, cls } from './piezas'
import s from './tienda.module.css'

function Resultado({ p }) {
  return (
    <div className={s.t}>
      <h3>{p.primerNombre ? `¡Hola, ${p.primerNombre}!` : '¡Hola!'} Pedido {p.pedidoId}</h3>
      {p.cancelado ? <p>Este pedido fue cancelado. Si tienes dudas, pregúntale a Jackeline.</p> : (
        <>
          <ol className={s.pasos}>
            {ETAPAS_CLIENTE.map((e, k) => (
              <li key={e.nombre} className={k < p.etapa ? s.hecho : k === p.etapa ? s.actual : undefined} aria-current={k === p.etapa ? 'step' : undefined}>{e.nombre}</li>
            ))}
          </ol>
          <p>{ETAPAS_CLIENTE[p.etapa].mensaje}</p>
          {p.guia && <p>Guía {p.guia.transportista}: <b>{p.guia.numero}</b></p>}
        </>
      )}
      {p.prendas.map((i, k) => (
        <div key={k} className={s.li}>
          <Foto src={i.foto} ancho={160} />
          <div><h3>{i.nombre}</h3><span className={s.gris}>{[i.talla && `Talla ${i.talla}`, i.color, `Cantidad: ${i.cantidad}`].filter(Boolean).join(' · ')}</span></div>
        </div>
      ))}
    </div>
  )
}

export default function Seguimiento({ ir, api }) {
  const [numero, setNumero] = useState('')
  const [celular, setCelular] = useState('')
  const [error, setError] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [pedido, setPedido] = useState(null)

  async function buscar(ev) {
    ev.preventDefault()
    if (buscando) return
    setBuscando(true); setError('')
    try {
      const r = await api('/api/mandi/seguimiento', { method: 'POST', body: { numero, celular } })
      if (r.ok) setPedido(r.d)
      else setError(r.d.error)
    } catch { setError('No hay conexión a internet. Intenta de nuevo.') }
    setBuscando(false)
  }

  return (
    <form className={s.p} autoComplete="off" onSubmit={buscar}>
      <h2 tabIndex={-1}>¿Cómo va mi pedido?</h2>
      {pedido ? <Resultado p={pedido} /> : (
        <>
          <p>Escribe los dos datos, así nadie más puede ver tu pedido.</p>
          <div className={s.dos}>
            <Campo etiqueta="Número de pedido" valor={numero} onCambio={setNumero} max={30} placeholder="7601" />
            <Campo etiqueta="Tu celular" modo="tel" valor={celular} onCambio={setCelular} max={20} placeholder="0991234567" />
          </div>
          {error && <p className={s.error} role="alert">{error}</p>}
        </>
      )}
      <div className={cls(s.fila, s.pie)}>
        <button type="button" className={pedido ? cls(s.big, s.crece) : s.sec} onClick={() => ir('inicio')}>{pedido ? 'Terminar' : 'Volver'}</button>
        {!pedido && <button type="submit" className={cls(s.big, s.crece)} disabled={buscando || !numero.trim() || !celular.trim()}>{buscando ? 'Buscando…' : 'Ver mi pedido'}</button>}
      </div>
    </form>
  )
}
