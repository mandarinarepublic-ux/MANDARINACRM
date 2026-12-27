'use client'
// La hoja «Resumen de corte» del lote de Impresión. Qué lleva: lib/resumenCorte.js.
//
// Se pinta dos veces: primero todo seguido para MEDIR (nombres y notas ocupan uno, dos o tres
// renglones) y luego repartido en hojas A4 con id `pdf-corte-N`, que Impresión captura.
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { hexDe, paginarCorte, SUBLIMACION, TALLAS_CORTE, TALLAS_NINO } from '@/lib/resumenCorte'

const ANCHO = 794, ALTO = 1123, MARGEN = 30, UTIL = ALTO - 40 /* 1 cm libre abajo para la impresora */
const MAX_MODELOS = 42
// Un número nunca se parte en dos renglones: si es largo, va más chico.
const num = (n, ancho, max) => ({ whiteSpace: 'nowrap', overflowWrap: 'normal', padding: '2px 0', fontWeight: 700, fontSize: `${Math.min(max, Math.floor((ancho - 3) / (0.57 * Math.max(1, String(n || '').length))))}px` })
const raya = '1px solid #999', gruesa = '2px solid #111'
const celda = { borderRight: raya, borderBottom: raya, padding: '3px 4px', textAlign: 'center', verticalAlign: 'middle', overflowWrap: 'anywhere' }
const titulo = { ...celda, background: '#eee', fontSize: '13px', fontWeight: 700, padding: '4px 1px', overflowWrap: 'normal' }
const caja = { boxSizing: 'border-box', width: `${ANCHO}px`, padding: `${MARGEN}px ${MARGEN}px 0`, background: '#fff', color: '#111', lineHeight: 1.3, fontSize: '14px', fontFamily: 'Arial, Helvetica, sans-serif' }

const Bolita = ({ color }) => (
  <span style={{ display: 'inline-block', boxSizing: 'border-box', width: '16px', height: '16px', borderRadius: '50%', border: '1.5px solid #111', flex: 'none',
    background: color === SUBLIMACION ? 'linear-gradient(90deg,#e33 0%,#fc3 50%,#27c 100%)' : hexDe(color) || '#fff' }} />
)

function Cabecera({ r, fecha, n, de }) {
  const k = r.incluidos.length
  return (
    <div data-m="cab" style={{ paddingBottom: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '24px', borderBottom: '4px solid #111', paddingBottom: '10px', minHeight: '66px', boxSizing: 'border-box' }}>
        <div>
          <div style={{ fontSize: '28px', lineHeight: 1.1, fontWeight: 700 }}>Resumen de corte</div>
          <div style={{ fontSize: '15px', marginTop: '4px' }}>{fecha}, {k} {k === 1 ? 'pedido' : 'pedidos'}{n === 1 && r.porRevisar > 0 && <>. Para cortar: <b>{r.porCortar}</b>. Por revisar: <b>{r.porRevisar}</b></>}</div>
        </div>
        <div style={{ textAlign: 'right', flex: 'none' }}>
          {n === 1 && <div style={{ fontSize: '30px', lineHeight: 1.1, fontWeight: 700 }}>{r.total} {r.total === 1 ? 'prenda' : 'prendas'}</div>}
          <div style={{ fontSize: '15px', fontWeight: 700, marginTop: '4px' }}>Hoja {n} de {de}</div>
        </div>
      </div>
    </div>
  )
}

function EnResumen({ r }) {
  const lista = r.modelos.slice(0, MAX_MODELOS), faltan = r.modelos.length - lista.length
  const cols = r.modelos.length > 9 ? 3 : 2, letra = cols === 3 ? 15 : 18
  // Las columnas se arman a mano: html2canvas no pinta bien `columns` de CSS.
  const peso = lista.map((m) => 1 + (m.disenos.length ? Math.ceil(m.disenos.join(', ').length / 34) * 0.8 : 0))
  const tope = peso.reduce((a, b) => a + b, 0) / cols
  const grupos = Array.from({ length: cols }, () => [])
  let acum = 0
  lista.forEach((m, i) => { grupos[Math.min(cols - 1, Math.floor((acum + peso[i] / 2) / tope))].push(m); acum += peso[i] })
  return (
    <div data-m="res" style={{ paddingBottom: '12px' }}>
      <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>En resumen</div>
      <div style={{ display: 'flex', gap: '22px' }}>
        {grupos.map((g, i) => (
          <div key={i} style={{ flex: 1, minWidth: 0 }}>
            {g.map((m, j) => (
              <div key={j} style={{ display: 'flex', gap: '7px', marginBottom: '5px' }}>
                <span style={{ fontSize: `${letra}px`, lineHeight: 1.2 }}>•</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: `${letra}px`, lineHeight: 1.2, fontWeight: 700 }}>{m.n} {m.nombre}</div>
                  {m.disenos.length > 0 && <div style={{ fontSize: '13px', lineHeight: 1.25 }}>{m.disenos.join(', ')}</div>}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      {faltan > 0 && <div style={{ fontSize: '13px' }}>Y {faltan} modelos más, en la tabla.</div>}
      <div style={{ fontSize: '13px', marginTop: '6px' }}><b>Pedidos incluidos:</b> {r.incluidos.join(', ')}</div>
    </div>
  )
}

function Tabla({ r, tramos, tallas, mide, ultima, varias }) {
  const nino = tallas.filter((t) => TALLAS_NINO.includes(t)).length
  const ancho = Math.min(32, Math.floor(350 / Math.max(1, tallas.length)))
  const totalDe = (t) => tramos.reduce((s, x) => s + r.colores[x.i].filas.slice(x.desde, x.hasta).reduce((a, f) => a + (t ? f.tallas[t] || 0 : f.total), 0), 0)
  const tono = (negro) => ({ borderTop: raya, ...(negro ? { background: '#111', color: '#fff' } : {}) })
  const fin = (texto, de, negro) => (
    <tr>
      <td colSpan={3} style={{ ...celda, ...tono(negro), textAlign: 'left', padding: '5px 8px', fontWeight: 700, fontSize: '15px' }}>{texto}</td>
      {tallas.map((t) => <td key={t} style={{ ...celda, ...tono(negro), ...num(de(t), ancho, 16) }}>{de(t) || ''}</td>)}
      <td style={{ ...celda, ...tono(negro), ...num(de(''), 46, 16) }}>{de('')}</td>
    </tr>
  )
  return (
    <>
      <div data-m="trae" style={{ paddingBottom: '9px' }}><b>{varias ? 'Colores de esta hoja' : 'Colores'}:</b> {tramos.map((x) => r.colores[x.i].color).join(', ')}</div>
      <table style={{ borderCollapse: 'separate', borderSpacing: 0, width: '100%', tableLayout: 'fixed', borderTop: raya, borderLeft: raya, fontSize: '14px' }}>
        <colgroup><col style={{ width: '124px' }} /><col /><col style={{ width: '70px' }} />{tallas.map((t) => <col key={t} style={{ width: `${ancho}px` }} />)}<col style={{ width: '46px' }} /></colgroup>
        <thead data-m="thead">
          <tr>
            <th rowSpan={2} style={titulo}>Color</th><th rowSpan={2} style={{ ...titulo, textAlign: 'left', paddingLeft: '8px' }}>Modelo y pedido</th><th rowSpan={2} style={titulo}>Tela</th>
            {nino > 0 && <th colSpan={nino} style={titulo}>Niño</th>}{tallas.length > nino && <th colSpan={tallas.length - nino} style={titulo}>Adulto</th>}
            <th rowSpan={2} style={titulo}>Total</th>
          </tr>
          <tr>{tallas.map((t) => <th key={t} style={{ ...titulo, fontSize: ancho < 26 ? '10px' : '12px' }}>{t}</th>)}</tr>
        </thead>
        {tramos.map(({ i, desde, hasta }) => {
          const c = r.colores[i], filas = c.filas.slice(desde, hasta)
          return (
            <tbody key={`${i}-${desde}`}>
              {filas.map((f, j) => {
                const arriba = j === 0 ? { borderTop: gruesa } : {}
                return (
                  <tr key={j} data-m={mide ? `fila-${i}` : undefined}>
                    {(mide || j === 0) && (
                      <td rowSpan={mide ? 1 : filas.length} style={{ ...celda, ...arriba, textAlign: 'left', paddingLeft: '7px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Bolita color={c.color} /><b style={{ minWidth: 0 }}>{c.color}{desde > 0 ? ' (sigue)' : ''}</b></div>
                      </td>
                    )}
                    <td style={{ ...celda, ...arriba, textAlign: 'left', paddingLeft: '8px' }}>
                      <div style={{ fontWeight: 700, lineHeight: 1.2 }}>{f.modelo}</div>
                      {f.corte && <div style={{ fontSize: '13px', lineHeight: 1.25, fontWeight: 700 }}>{f.corte}</div>}
                      {f.extra && <div style={{ fontSize: '13px', lineHeight: 1.25 }}>{f.extra.toLowerCase()}</div>}
                      <div style={{ fontSize: '13px', lineHeight: 1.25 }}>{f.pedidos.join(', ')}</div>
                    </td>
                    <td style={{ ...celda, ...arriba, padding: '3px 1px', fontSize: '12px', lineHeight: 1.2, overflowWrap: 'normal' }}>{f.tela || <span style={{ display: 'inline-block', width: '60px', height: '14px', borderBottom: '1.5px solid #111' }} />}</td>
                    {tallas.map((t) => <td key={t} style={{ ...celda, ...arriba, ...num(f.tallas[t], ancho, 18) }}>{f.tallas[t] || ''}</td>)}
                    <td style={{ ...celda, ...arriba, ...num(f.total, 46, 18), background: '#f1f1f1' }}>{f.total}</td>
                  </tr>
                )
              })}
            </tbody>
          )
        })}
        <tbody data-m="tot">
          {(mide || varias) && fin('Total de esta hoja', totalDe, false)}
          {(mide || ultima) && fin(varias ? 'Total del lote' : 'Total por talla', (t) => (t ? r.tallas[t] : r.porCortar), true)}
        </tbody>
      </table>
    </>
  )
}

/** Los renglones del final. Cada uno se mide y puede pasar solo a la hoja siguiente. */
function colaDe(r) {
  const nota = (k, q, l) => l.length > 0 && <div key={k} style={{ fontSize: '13px', paddingTop: '10px' }}><b>{q}:</b> {l.join(', ')}</div>
  const ojo = { borderLeft: '6px solid #111', paddingLeft: '12px' }
  return [
    r.revisar.length > 0 && <div key="ojo" style={{ paddingTop: '14px' }}><div style={{ ...ojo, fontSize: '17px', fontWeight: 700 }}>No cortar todavía ({r.porRevisar} {r.porRevisar === 1 ? 'prenda' : 'prendas'})</div></div>,
    ...r.revisar.map((x, i) => (
      <div key={`r${i}`} style={{ ...ojo, fontSize: '14px', paddingTop: '4px' }}><b>{x.pedido}</b>: {x.n} {x.modelo}{x.diseno ? ` ${x.diseno}` : ''}{x.talla ? `, talla ${x.talla}` : ''}. <b>{x.motivo[0].toUpperCase() + x.motivo.slice(1)}</b></div>
    )),
    nota('rei', 'OJO, estos pedidos ya se habían impreso antes, revisa que no estén cortados', r.reimpresos),
    nota('hec', 'Ya hecho o entregado, no cortar', r.hechas),
    nota('apa', 'Fuera de la tabla', r.aparte),
  ].filter(Boolean)
}

export default function HojaCorte({ resumen: r, fecha }) {
  const ref = useRef(null)
  const [hojas, setHojas] = useState(null)
  const tallas = useMemo(() => TALLAS_CORTE.filter((t) => r.tallas[t]), [r])
  const cola = useMemo(() => colaDe(r), [r])
  const todo = r.colores.map((c, i) => ({ i, desde: 0, hasta: c.filas.length }))

  useLayoutEffect(() => {
    if (hojas) return
    const alto = (e) => (e ? e.getBoundingClientRect().height : 0)
    const de = (m) => [...ref.current.querySelectorAll(`[data-m="${m}"]`)]
    setHojas(paginarCorte({
      alto: UTIL, cabecera: MARGEN + alto(de('cab')[0]), resumen: alto(de('res')[0]), tabla: 46 /* dos renglones de «Colores de esta hoja» */ + alto(de('thead')[0]) + 2,
      totales: alto(de('tot')[0]) + 2, colores: r.colores.map((_, i) => de(`fila-${i}`).map(alto)), cola: de('cola').map(alto),
    }))
  }, [hojas, r])

  if (!hojas) {
    return (
      <div ref={ref} style={caja}>
        <Cabecera r={r} fecha={fecha} n={1} de={1} /><EnResumen r={r} />
        {todo.length > 0 && <Tabla r={r} tramos={todo} tallas={tallas} mide ultima varias />}
        {cola.map((c, i) => <div key={i} data-m="cola">{c}</div>)}
      </div>
    )
  }
  const conTabla = hojas.filter((h) => h.colores.length)
  return hojas.map((h, i) => (
    <div key={i} id={`pdf-corte-${i}`} data-hoja-corte="" style={{ ...caja, height: `${ALTO}px`, overflow: 'hidden' }}>
      <Cabecera r={r} fecha={fecha} n={i + 1} de={hojas.length} />
      {i === 0 && <EnResumen r={r} />}
      {h.colores.length > 0 && <Tabla r={r} tramos={h.colores} tallas={tallas} varias={conTabla.length > 1} ultima={h === conTabla[conTabla.length - 1]} />}
      {h.cola.map((c) => <div key={c}>{cola[c]}</div>)}
    </div>
  ))
}
