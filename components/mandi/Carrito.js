import { totalC, unidades } from '@/lib/ventaTienda/reductor'
import { Foto, Cantidad, dinero, detalle, hayEnTienda, cls } from './piezas'
import s from './tienda.module.css'

export default function Carrito({ e, hacer, ir }) {
  const n = unidades(e)
  return (
    <div className={s.p}>
      <h2 tabIndex={-1}>Mi compra</h2>
      {e.error && <p className={s.error} role="alert">{e.error}</p>}
      <div className={s.t}>
        {!e.compra.length && 'Todavía no eliges nada.'}
        {e.compra.map((l, i) => {
          const hoy = l.origen === 'SUCURSAL'
          return (
            <div key={l.clave} className={s.li}>
              <Foto src={l.foto} ancho={160} />
              <div>
                <h3>{l.nombre}</h3>
                <span className={s.gris}>{detalle(l)}</span>
                {l.falta === 0 ? <p className={s.mal}>Ya no está disponible. Quítala para seguir.</p> : (
                  <>
                    <Cantidad n={l.cantidad} max={hoy ? l.hay : 50} nombre={l.nombre} onCambio={(cantidad) => hacer({ tipo: 'CANTIDAD', i, cantidad })} />
                    {l.falta > 0 ? <p className={s.mal}>{l.falta === 1 ? 'Ahora solo queda 1.' : `Ahora solo quedan ${l.falta}.`} Baja la cantidad para seguir.</p>
                      : hoy && l.cantidad >= l.hay && <p className={s.tope}>{hayEnTienda(l.hay)}</p>}
                  </>
                )}
              </div>
              <div className={s.monto}><b>{dinero(l.precioC * l.cantidad)}</b>{l.cantidad > 1 && <><br /><span className={s.gris}>{l.cantidad} × {dinero(l.precioC)}</span></>}</div>
              <button type="button" className={s.x} aria-label={`Quitar ${l.nombre}`} onClick={() => hacer({ tipo: 'QUITAR', i })}>✕</button>
            </div>
          )
        })}
      </div>
      <div className={cls(s.fila, s.entre)}><span>Total · {n} {n === 1 ? 'prenda' : 'prendas'}</span><span className={s.tot}>{dinero(totalC(e))}</span></div>
      <div className={cls(s.fila, s.pie)}>
        <button type="button" className={s.sec} onClick={() => ir('elegir')}>Agregar más</button>
        <button type="button" className={cls(s.big, s.crece)} disabled={!n || e.compra.some((l) => l.falta !== undefined)} onClick={() => ir('datos')}>Seguir</button>
      </div>
    </div>
  )
}
