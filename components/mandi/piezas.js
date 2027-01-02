// Lo que repiten las pantallas de la tablet.
import { imagenAncho } from '@/lib/imagenes'
import { verNumero } from '@/lib/sticker'
import s from './tienda.module.css'

export const cls = (...c) => c.filter(Boolean).join(' ')
export const dinero = (c) => `$${(c / 100).toFixed(2)}`

export function Foto({ src, ancho = 400, alt = '' }) {
  return src ? <img className={s.foto} src={imagenAncho(src, ancho)} alt={alt} loading="lazy" /> : <span className={s.foto} />
}

export function Opcion({ elegida, onClick, titulo, children, className }) {
  return (
    <button type="button" className={cls(s.op, className)} aria-pressed={elegida} onClick={onClick}>
      {titulo}{children && <small>{children}</small>}
    </button>
  )
}

export function Campo({ etiqueta, valor, onCambio, error, modo = 'text', max = 120, ...r }) {
  return (
    <label className={s.campo}>
      {etiqueta}
      <input value={valor} onChange={(e) => onCambio(e.target.value)} inputMode={modo} maxLength={max}
        aria-invalid={Boolean(error)} autoComplete="off" autoCorrect="off" spellCheck={false} {...r} />
      {error && <span className={s.mal} role="alert">{error}</span>}
    </label>
  )
}

export function Cantidad({ n, max, onCambio, nombre }) {
  return (
    <div className={s.can} role="group" aria-label={`Cantidad de ${nombre}`}>
      <button type="button" aria-label="Una menos" disabled={n <= 1} onClick={() => onCambio(n - 1)}>−</button>
      <output>{n}</output>
      <button type="button" aria-label="Una más" disabled={n >= max} onClick={() => onCambio(n + 1)}>+</button>
    </div>
  )
}

/** «Talla M · Negro · sticker 0147» */
export const detalle = (l) => [
  l.talla && `Talla ${l.talla}`, l.color,
  l.origen === 'SUCURSAL' ? 'para llevar hoy' : 'listo en 3 días laborables',
  l.numeros?.length && `sticker ${l.numeros.map(verNumero).join(', ')}`,
].filter(Boolean).join(' · ')

export const hayEnTienda = (n) => (n === 1 ? 'Es la única que hay en la tienda en esta talla.' : `En la tienda hay ${n} en esta talla.`)
