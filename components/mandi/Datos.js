import { Campo, Opcion, cls } from './piezas'
import s from './tienda.module.css'

export default function Datos({ e, hacer, ir, ocupado, onSeguir }) {
  const campo = (k, etiqueta, modo, max) => (
    <Campo etiqueta={etiqueta} modo={modo} max={max} valor={e.cliente[k]} error={e.errores[k]} onCambio={(valor) => hacer({ tipo: 'CLIENTE', campo: k, valor })} />
  )
  const envio = (k, etiqueta, max) => (
    <Campo etiqueta={etiqueta} max={max} valor={e.entrega[k]} error={e.errores[k]} onCambio={(valor) => hacer({ tipo: 'ENTREGA', campo: k, valor })} />
  )
  const entrega = (tipo, titulo, nota) => (
    <Opcion titulo={titulo} elegida={e.entrega.tipo === tipo} onClick={() => hacer({ tipo: 'ENTREGA', campo: 'tipo', valor: tipo })}>{nota}</Opcion>
  )
  return (
    <form className={s.p} autoComplete="off" noValidate onSubmit={(ev) => { ev.preventDefault(); onSeguir() }}>
      <h2 tabIndex={-1}>¿A nombre de quién va?</h2>
      <div className={s.dos}>
        {campo('nombre', 'Nombre y apellido', 'text', 120)}
        {campo('cedula', 'Cédula o RUC', 'numeric', 20)}
        {campo('celular', 'Celular con WhatsApp', 'tel', 20)}
        {e.factura && campo('email', 'Correo para la factura', 'email', 120)}
      </div>
      <h3>¿Quieres factura?</h3>
      <div className={s.fila}>
        <Opcion titulo="Sí, con factura" elegida={e.factura} onClick={() => hacer({ tipo: 'FACTURA', valor: true })}>Te llega al correo</Opcion>
        <Opcion titulo="Sin factura" elegida={!e.factura} onClick={() => hacer({ tipo: 'FACTURA', valor: false })} />
      </div>
      <h3>¿Cómo lo recibes?</h3>
      <div className={s.fila}>
        {entrega('RETIRO', 'Lo retiro aquí', 'Sin costo')}
        {entrega('QUITO', 'Envío en Quito', '$3, gratis en más de $50')}
        {entrega('RESTO', 'Envío a otra ciudad', '$5, gratis en más de $50')}
      </div>
      {e.entrega.tipo !== 'RETIRO' && (
        <div className={s.dos}>
          {e.entrega.tipo === 'RESTO' && envio('ciudad', 'Ciudad', 60)}
          {envio('direccion', 'Dirección', 200)}
        </div>
      )}
      <p>Te escribiremos por WhatsApp sobre esta compra, también si la dejas a medias.</p>
      {e.error && <p className={s.error} role="alert">{e.error}</p>}
      <div className={cls(s.fila, s.pie)}>
        <button type="button" className={s.sec} onClick={() => ir('carrito')}>Volver</button>
        <button type="submit" className={cls(s.big, s.crece)} disabled={ocupado}>{ocupado ? 'Revisando…' : 'Confirmar mi compra'}</button>
      </div>
    </form>
  )
}
