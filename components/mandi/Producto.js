import { useCallback, useEffect, useState } from 'react'
import { verNumero } from '@/lib/sticker'
import { quedan, tallasDe } from '@/lib/ventaTienda/reductor'
import { Foto, Opcion, Cantidad, dinero, hayEnTienda } from './piezas'
import s from './tienda.module.css'

export default function Producto({ e, hacer, ir, api }) {
  const { origen, ficha, numero } = e.sel
  const hoy = origen === 'SUCURSAL'
  const [modelo, setModelo] = useState(hoy ? ficha : null)
  const [error, setError] = useState('')
  const [talla, setTalla] = useState(null)
  const [clave, setClave] = useState(null)
  const [cantidad, setCantidad] = useState(1)

  const abrir = useCallback(async () => {
    setError('')
    try {
      const r = await api(`/api/mandi/venta/catalogo?modelo=${encodeURIComponent(ficha.clave)}`)
      if (r.ok) setModelo(r.d.modelo)
      else setError(r.d.error)
    } catch { setError('No hay conexión a internet. Intenta de nuevo.') }
  }, [api, ficha.clave])
  useEffect(() => { if (!hoy) abrir() }, [hoy, abrir])

  const tallas = tallasDe((modelo?.tallas || []).map((t) => ({ ...t, color: t.color ?? ficha.color ?? '' })))
  // Si solo hay una, ya está elegida.
  const t = tallas.length === 1 ? tallas[0] : tallas.find((x) => x.talla === talla)
  const o = t && (t.opciones.length === 1 ? t.opciones[0] : t.opciones.find((x) => x.clave === clave))
  const precioC = o?.precioC ?? t?.opciones[0].precioC ?? modelo?.tallas?.[0]?.precioC ?? ficha.precioC
  const linea = o && { origen, clave: o.clave, nombre: modelo.nombre, talla: o.talla, color: o.color, foto: o.foto || modelo.foto, precioC, ...(hoy && { hay: o.hay }) }
  const ya = linea ? e.compra.find((l) => l.clave === linea.clave)?.cantidad || 0 : 0
  // La que tiene en la mano puede ser una de las que ya eligió sin número.
  const suya = Boolean(linea && numero && !e.compra.some((l) => l.numeros.includes(numero)))
  const max = linea ? Math.max(quedan(e, linea), suya ? 1 : 0) : 50
  const c = Math.max(1, Math.min(cantidad, max))

  return (
    <div className={s.p}>
      <div><button type="button" className={s.sec} onClick={() => ir('elegir')}>Volver</button></div>
      <div className={s.dos}>
        <Foto src={o?.foto || ficha.foto} ancho={900} alt={ficha.nombre} />
        <div className={s.col}>
          <h2 tabIndex={-1}>{ficha.nombre}</h2>
          <p className={s.tot}>{dinero(precioC)}</p>
          {numero && <p className={s.tope}>Sticker {verNumero(numero)}: es la que tienes en la mano.</p>}
          <p>{hoy ? 'Está en la tienda. Pídele a Jackeline que te la muestre.' : 'La hacemos para ti: lista en 3 días laborables.'}</p>
          {error && <><p className={s.error} role="alert">{error}</p><button type="button" className={s.sec} onClick={abrir}>Intentar de nuevo</button></>}
          {!modelo && !error && <p role="status">Buscando las tallas…</p>}
          {modelo && (
            <>
              <h3>{hoy ? 'Talla disponible' : 'Elige tu talla'}</h3>
              <div className={s.fila}>
                {tallas.map((x) => <Opcion key={x.talla} className={s.talla} titulo={x.talla || 'Única'} elegida={x === t} onClick={() => { setTalla(x.talla); setClave(null); setCantidad(1) }} />)}
              </div>
              {t?.opciones.length > 1 && (
                <>
                  <h3>Elige el color</h3>
                  <div className={s.fila}>{t.opciones.map((x) => <Opcion key={x.clave} className={s.talla} titulo={x.color || 'Único'} elegida={x === o} onClick={() => { setClave(x.clave); setCantidad(1) }} />)}</div>
                </>
              )}
              {linea && max < 1 ? (
                <>
                  <p className={s.tope}>{hoy ? (linea.hay === 1 ? 'Ya tienes en tu compra la única que hay en la tienda.' : `Ya tienes en tu compra las ${linea.hay} que hay en la tienda.`) : 'Ya tienes el máximo de esta prenda en tu compra.'}</p>
                  <button type="button" className={s.big} onClick={() => ir('carrito')}>Ver mi compra</button>
                </>
              ) : (
                <>
                  <h3>¿Cuántas quieres?</h3>
                  <Cantidad n={c} max={max} onCambio={setCantidad} nombre={ficha.nombre} />
                  {ya > 0 ? <p>Ya tienes {ya} en tu compra. {!hoy ? 'Se suman a esas.' : quedan(e, linea) > 0 && `Puedes agregar ${quedan(e, linea)} más.`}</p>
                    : hoy && linea && c >= max && <p className={s.tope}>{hayEnTienda(linea.hay)}</p>}
                  <button type="button" className={s.big} disabled={!linea} onClick={() => hacer({ tipo: 'AGREGAR', linea, cantidad: c, numero })}>
                    {linea ? `Agregar ${c} · ${dinero(precioC * c)}` : t ? 'Elige el color' : 'Elige tu talla'}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
