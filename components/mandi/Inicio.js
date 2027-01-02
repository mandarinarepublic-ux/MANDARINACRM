import s from './tienda.module.css'

export default function Inicio({ sePuedeComprar, conCodigo, ir }) {
  return (
    <div className={`${s.p} ${s.centro}`}>
      <img className={s.mandi} src="/icons/mandi-cuerpo.webp" alt="Mandi" width="480" height="493" />
      <h2 tabIndex={-1}>¡Hola! Soy Mandi. ¿Qué hacemos hoy?</h2>
      {sePuedeComprar && <button type="button" className={s.big} onClick={() => ir('elegir')}>Quiero comprar</button>}
      <button type="button" className={sePuedeComprar ? s.sec : s.big} onClick={() => ir('seguimiento')}>¿Cómo va mi pedido?</button>
      {sePuedeComprar && conCodigo && <button type="button" className={s.sec} onClick={() => ir('codigo')}>Seguir una compra guardada</button>}
    </div>
  )
}
