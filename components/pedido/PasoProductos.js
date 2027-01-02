'use client'
import { useState, useEffect, useRef, useCallback, useId } from 'react'
import { ProductoDetail, ProductoPersonalizado, armarItemShopify } from '@/components/pedido/BuscadorProductos'
import { filtrarProductos, precioDesde } from '@/lib/filtrarProductos'
import { useSticker } from '@/lib/useSticker'
import { textoStickers } from '@/lib/sticker'
import ResultadoSticker from '@/components/catalogo/ResultadoSticker'
import { imagenAncho } from '@/lib/imagenes'
import { puedeVerTienda } from '@/lib/tiendasUsuario'

// Paso 2 de Nueva Venta: cuatro botones, el buscador y los productos en tarjetas.
//
// ☠️ Qué se MIRA y en qué tienda se REGISTRA el pedido son dos cosas. Sucursal y
// Personalizado son solo vistas: `tienda` se queda en la última elegida. Si
// SUCURSAL llegara a ser la tienda, el pedido saldría con una que no existe.
const VISTAS = [
  { key: 'MANDARINA', label: '🍊 Mandarina', color: '#FF6B00' },
  { key: 'INDSTORE', label: '🏪 Indstore', color: '#E91E8C' },
  { key: 'SUCURSAL', label: '🏬 Sucursal', color: '#10B981' },
  { key: 'PERSONALIZADO', label: '✏️ Personalizado', color: '#7C3AED' },
]
const REJILLA = { gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }

function Tarjeta({ foto, titulo, onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 230px' }}
      className="card text-left overflow-hidden transition-colors hover:border-gray-500 focus-visible:border-mandarina-500">
      <div className="aspect-square bg-gray-800">
        {foto
          ? <img src={imagenAncho(foto, 300)} alt="" loading="lazy" className="w-full h-full object-cover" />
          : <div className="w-full h-full flex items-center justify-center text-3xl text-gray-600" aria-hidden="true">👕</div>}
      </div>
      <div className="p-2">
        <div className="text-xs font-medium text-white leading-tight line-clamp-2 mb-1">{titulo}</div>
        {children}
      </div>
    </button>
  )
}

// YAW no tiene catálogo propio: sus pedidos abren en Personalizado.
const vistaDe = (tienda) => (VISTAS.some(v => v.key === tienda) ? tienda : 'PERSONALIZADO')

// Sin `onTienda` (Editar pedido) la tienda es fija: los botones solo cambian lo
// que se mira. Con `confirmarSucursal`, la prenda de sucursal pide confirmar: ahí
// se guarda de una en un pedido que ya existe.
// `agregados` (Nueva Venta) = cuántas prendas lleva el pedido: al agregar una, los
// productos se ocultan solos y la prenda queda a la vista.
export default function PasoProductos({
  user, tienda, onTienda, onAdd, onAddSucursal, confirmarSucursal = false, onPendiente, revelar, fotoFrente, onFrenteUsada, agregados,
}) {
  const [vista, setVista] = useState(fotoFrente ? 'PERSONALIZADO' : vistaDe(tienda))
  // Ocultar no cierra nada: lo que está a medio llenar sigue ahí.
  const [abierto, setAbierto] = useState(!agregados || !!fotoFrente)
  const ocultarAlAgregar = () => { if (agregados !== undefined) setAbierto(false) }
  const [porConfirmar, setPorConfirmar] = useState(null)
  // Lo último que reportó cada formulario, para saber si ya escribieron algo.
  const pendientesRef = useRef({})
  const reportar = useCallback((clave, valor) => {
    pendientesRef.current[clave] = valor
    onPendiente?.(clave, valor)
  }, [onPendiente])
  const [query, setQuery] = useState('')
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [reintento, setReintento] = useState(0)
  // { prod, tienda }: el producto de Shopify con el formulario abierto.
  const [elegido, setElegido] = useState(null)
  const formRef = useRef(null)
  const idProductos = useId()

  useEffect(() => { if (fotoFrente) { setVista('PERSONALIZADO'); setAbierto(true) } }, [fotoFrente?.n])  // eslint-disable-line react-hooks/exhaustive-deps

  // Recuperar un borrador cambia la tienda desde afuera.
  useEffect(() => {
    setVista(v => (v === 'SUCURSAL' || v === 'PERSONALIZADO' ? v : vistaDe(tienda)))
  }, [tienda])

  // "Siguiente" encontró un producto a medias: se muestra, aunque esté en otra vista.
  useEffect(() => {
    if (!revelar) return
    setAbierto(true)
    if (revelar.clave === 'personalizado') setVista('PERSONALIZADO')
    else if (elegido) { setVista(elegido.tienda); onTienda?.(elegido.tienda) }
  }, [revelar?.n])  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (vista === 'PERSONALIZADO') return
    // Al cambiar de botón rápido, la respuesta que llega tarde no pisa a la nueva.
    let vigente = true
    setCargando(true); setError(''); setProductos([])
    fetch(vista === 'SUCURSAL' ? '/api/sucursal' : `/api/shopify/products?tienda=${vista}`)
      .then(async r => { if (!r.ok) throw new Error(`Error ${r.status}`); return r.json() })
      .then(d => { if (vigente) setProductos(d.products || d.productos || []) })
      .catch(() => { if (vigente) setError('No se pudieron cargar los productos.') })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [vista, reintento])

  function ver(v) {
    // Un producto abierto solo para mirar se cierra; si ya escribieron, se conserva.
    if (elegido && (pendientesRef.current.shopify?.faltan?.length ?? 0) >= 5) setElegido(null)
    if (v !== vista) setQuery('')
    setPorConfirmar(null)
    setAbierto(true)
    setVista(v)
    if (v !== 'SUCURSAL' && v !== 'PERSONALIZADO') onTienda?.(v)
  }

  function abrir(prod) {
    setElegido({ prod, tienda: vista })
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }

  const esSucursal = vista === 'SUCURSAL'
  const esPersonalizado = vista === 'PERSONALIZADO'
  const formAbierto = !!elegido && elegido.tienda === vista
  // Un número escrito en Sucursal trae ESA prenda, con su sticker.
  const sticker = useSticker(query, esSucursal)
  const elegirSucursal = p => { if (confirmarSucursal) setPorConfirmar(p); else { onAddSucursal(p); ocultarAlAgregar() } }
  const lista = filtrarProductos(productos, query, esSucursal ? p => [p.NOMBRE, p.COLOR, p.TALLA] : p => [p.title])

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Qué productos ver">
        {VISTAS.filter(v => v.key === 'SUCURSAL' || v.key === 'PERSONALIZADO' || puedeVerTienda(user, v.key)).map(v => (
          <button key={v.key} type="button" onClick={() => ver(v.key)} aria-pressed={vista === v.key}
            className={`px-2 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold whitespace-nowrap transition-colors border
              ${vista === v.key ? 'text-white border-transparent'
                : v.key === 'PERSONALIZADO' ? 'text-purple-300 border-purple-500/60 hover:bg-purple-500/10'
                : 'text-gray-400 border-gray-700 hover:border-gray-500'}`}
            style={vista === v.key ? { backgroundColor: v.color } : {}}>
            {v.label}
          </button>
        ))}
      </div>

      <button type="button" onClick={() => setAbierto(a => !a)} aria-expanded={abierto} aria-controls={idProductos}
        className="w-full flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-xl border border-gray-700 bg-gray-900 hover:border-gray-500 text-sm font-semibold text-gray-200 transition-colors">
        <span aria-hidden="true">{abierto ? '▲' : '▼'}</span>
        {abierto ? (agregados ? `Ocultar y ver lo agregado (${agregados})` : 'Ocultar productos') : 'Mostrar productos para agregar'}
      </button>

      <div id={idProductos} className={abierto ? 'space-y-3' : 'hidden'}>
      {!esPersonalizado && !formAbierto && (
        <input className="input" type="search" enterKeyHint="search" autoComplete="off" spellCheck={false}
          placeholder={esSucursal ? 'Número de sticker, nombre, color o talla…' : 'Buscar producto…'}
          aria-label="Buscar producto" value={query} onChange={e => setQuery(e.target.value)} />
      )}

      <div className="flex justify-between gap-3 text-xs text-gray-500">
        <span>{onTienda ? 'El pedido se registra en' : 'Este pedido es de'} <strong className="text-gray-300">{tienda}</strong></span>
        {!esPersonalizado && !formAbierto && !cargando && !error && <span role="status">{lista.length} producto(s)</span>}
      </div>

      {porConfirmar && (
        <div className="card p-3 border-green-500/50 space-y-2" role="group" aria-label="Confirmar prenda de sucursal">
          <div className="text-sm text-white">
            ¿Agregar <strong>{porConfirmar.NOMBRE}</strong>{porConfirmar.STICKER ? `, ${textoStickers([porConfirmar.STICKER]).toLowerCase()}` : ''} ({porConfirmar.TALLA}{porConfirmar.COLOR ? ` · ${porConfirmar.COLOR}` : ''}) por ${parseFloat(porConfirmar.PRECIO || 0).toFixed(2)}?
          </div>
          <div className="text-xs text-gray-400">Se suma al pedido y se descuenta 1 del stock de la sucursal.</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPorConfirmar(null)} className="btn-secondary flex-1 text-sm">No</button>
            <button type="button" onClick={() => { const p = porConfirmar; setPorConfirmar(null); onAddSucursal(p); ocultarAlAgregar() }}
              className="flex-1 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600">Sí, agregar</button>
          </div>
        </div>
      )}

      {esSucursal && (
        <ResultadoSticker sticker={sticker}>
          {(u, p) => u.estado === 'DISPONIBLE' && (
            <button type="button" onClick={() => elegirSucursal({ ...p, STICKER: u.numero })}
              className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600">Agregar esta</button>
          )}
        </ResultadoSticker>
      )}

      {!esPersonalizado && !formAbierto && !(sticker.estado === 'usado' && !lista.length) && (
        cargando ? (
          <div className="flex justify-center py-10" role="status">
            <div className="w-6 h-6 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
            <span className="sr-only">Cargando productos…</span>
          </div>
        ) : error ? (
          <div className="card p-6 text-center text-sm text-gray-400" role="alert">
            {error}
            <button type="button" onClick={() => setReintento(n => n + 1)} className="block mx-auto mt-2 text-orange-400 underline min-h-[40px]">Volver a intentar</button>
          </div>
        ) : lista.length === 0 ? (
          <div className="card p-6 text-center text-sm text-gray-500">
            {query ? `No hay productos con «${query}»` : esSucursal ? 'No hay productos en sucursal con stock disponible' : 'No hay productos en esta tienda'}
          </div>
        ) : (
          // Con tope de alto: los productos ya agregados quedan justo debajo.
          <div className="max-h-[60vh] overflow-y-auto pr-1">
            <div className="grid gap-3" style={REJILLA}>
              {esSucursal ? lista.map(p => (
                <Tarjeta key={p.ID} foto={p.FOTO_URL} titulo={p.NOMBRE} onClick={() => elegirSucursal(p)}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">{p.TALLA}{p.COLOR ? ` · ${p.COLOR}` : ''}</span>
                    <span className="font-bold text-green-400">{p.STOCK} uds</span>
                  </div>
                  {p.PRECIO > 0 && <div className="text-xs text-mandarina-400 font-medium mt-1">${parseFloat(p.PRECIO).toFixed(2)}</div>}
                </Tarjeta>
              )) : lista.map(p => (
                <Tarjeta key={p.id} foto={p.image} titulo={p.title} onClick={() => abrir(p)}>
                  <div className="text-xs text-mandarina-400 font-medium">{precioDesde(p.variants)}</div>
                </Tarjeta>
              ))}
            </div>
          </div>
        )
      )}

      {/* Los formularios se esconden en vez de cerrarse: cambiar de botón no borra
          lo escrito, y "Siguiente" avisa si quedó algo a medias. */}
      {elegido && (
        <div ref={formRef} className={formAbierto ? '' : 'hidden'}>
          <ProductoDetail key={`${elegido.tienda}-${elegido.prod.id}`} producto={elegido.prod}
            onAdd={(...args) => { onAdd(armarItemShopify(...args)); setElegido(null); ocultarAlAgregar() }}
            onCancel={() => setElegido(null)}
            onPendiente={reportar} />
        </div>
      )}
      <div className={esPersonalizado ? '' : 'hidden'}>
        <ProductoPersonalizado fotoFrente={fotoFrente} ocultarCancelar conDisenador
          onAdd={data => { onAdd(data); if (fotoFrente) onFrenteUsada?.(); ocultarAlAgregar() }}
          onPendiente={reportar} />
      </div>
      </div>
    </div>
  )
}
