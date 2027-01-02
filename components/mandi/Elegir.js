import { useEffect, useMemo, useState } from 'react'
import { leerNumero, verNumero } from '@/lib/sticker'
import { ordenarTallas, unidades } from '@/lib/ventaTienda/reductor'
import { Foto, Opcion, Campo, dinero, cls } from './piezas'
import s from './tienda.module.css'

const PAGINA = 60
const llano = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Elegir({ e, hacer, ir, catalogo, recargar, api }) {
  const [cuantas, setCuantas] = useState(PAGINA)
  const [porNumero, setPorNumero] = useState(null) // { numero, prenda?, error? }
  const numero = leerNumero(e.q)

  useEffect(() => {
    setPorNumero(null)
    if (!numero) return
    let vigente = true
    const t = setTimeout(async () => {
      try {
        const r = await api(`/api/mandi/venta/catalogo?numero=${numero}`)
        if (vigente) setPorNumero({ numero, prenda: r.d.prenda, error: r.ok ? '' : r.d.error })
      } catch {
        if (vigente) setPorNumero({ numero, error: 'No hay conexión a internet. Intenta de nuevo.' })
      }
    }, 350)
    return () => { vigente = false; clearTimeout(t) }
  }, [numero, api])
  useEffect(() => setCuantas(PAGINA), [e.q, e.pestana])

  const hoy = e.pestana === 'HOY'
  const lista = useMemo(() => {
    const palabras = llano(e.q).split(/\s+/).filter(Boolean)
    return (catalogo?.[hoy ? 'hoy' : 'modelos'] || []).filter((p) => {
      const t = llano(`${p.nombre} ${p.color || ''}`)
      return palabras.every((w) => t.includes(w))
    })
  }, [catalogo, hoy, e.q])

  const abrir = (ficha, n) => hacer({ tipo: 'ABRIR', sel: { origen: n || hoy ? 'SUCURSAL' : 'CATALOGO', ficha, numero: n } })
  const ficha = (p, n) => (
    <button key={n || p.clave} type="button" className={s.pr} onClick={() => abrir(p, n)}>
      <Foto src={p.foto} />
      <span>{p.nombre}{p.color ? ` · ${p.color}` : ''}</span>
      <b>{dinero(p.precioC)}</b>
      {p.tallas && <span className={s.gris}>{n ? `Sticker ${verNumero(n)} · ` : ''}Talla {ordenarTallas(p.tallas.map((t) => t.talla)).join(', ') || 'única'}</span>}
    </button>
  )

  let resultado
  if (porNumero?.prenda) resultado = <div className={s.gr}>{ficha(porNumero.prenda, porNumero.numero)}</div>
  else if (!catalogo) resultado = <p role="status">Buscando las prendas…</p>
  else if (catalogo.error) resultado = (<><p className={s.error} role="alert">{catalogo.error}</p><button type="button" className={s.sec} onClick={recargar}>Intentar de nuevo</button></>)
  else if (lista.length) resultado = (
    <>
      <div className={s.gr}>{lista.slice(0, cuantas).map((p) => ficha(p))}</div>
      {lista.length > cuantas && <button type="button" className={s.sec} onClick={() => setCuantas(cuantas + PAGINA)}>Ver más ({lista.length - cuantas})</button>}
    </>
  )
  else if (numero) resultado = <p role="status">{porNumero ? porNumero.error : 'Buscando ese número…'}</p>
  else if (e.q.trim()) resultado = <p role="status">No encontré nada con ese nombre o número.</p>
  else resultado = <p role="status">{hoy ? 'Ahora no hay prendas para llevar hoy. Mira los modelos disponibles.' : 'Ahora no hay modelos disponibles.'}</p>

  const n = unidades(e)
  return (
    <div className={s.p}>
      <div className={cls(s.fila, s.entre)}>
        <h2 tabIndex={-1}>¿Qué te gusta?</h2>
        <div className={s.fila}>
          <button type="button" className={s.sec} onClick={() => ir('inicio')}>Inicio</button>
          <button type="button" className={s.sec} onClick={() => ir('carrito')}>Mi compra ({n})</button>
        </div>
      </div>
      <div className={s.fila}>
        <Opcion titulo="Llévatelo hoy" elegida={hoy} onClick={() => hacer({ tipo: 'PESTANA', valor: 'HOY' })}>Está aquí en la tienda</Opcion>
        <Opcion titulo="Modelos disponibles" elegida={!hoy} onClick={() => hacer({ tipo: 'PESTANA', valor: 'CATALOGO' })}>Elige del catálogo · listo en 3 días laborables</Opcion>
        {catalogo?.ajustes?.personalizado && <Opcion titulo="Personalizado" elegida={false} onClick={() => ir('personalizado')}>Con tu foto, tu logo o un texto</Opcion>}
      </div>
      <Campo etiqueta="Buscar por nombre o número del sticker" valor={e.q} onCambio={(q) => hacer({ tipo: 'BUSCAR', q })}
        max={60} placeholder="Marvel, hoodie, 0152…" enterKeyHint="search" />
      {resultado}
    </div>
  )
}
