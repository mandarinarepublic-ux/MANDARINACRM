'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { imagenAncho } from '@/lib/imagenes'
import { useTeclaEscape } from '@/lib/useTeclaEscape'
import { LLAVE_COMPRA_SUCURSAL } from '@/lib/itemSucursal'
import { filtrarProductos } from '@/lib/filtrarProductos'
import { useSticker } from '@/lib/useSticker'
import LlegoPrenda from '@/components/catalogo/LlegoPrenda'
import FichaStickers from '@/components/catalogo/FichaStickers'
import NumerosSticker from '@/components/catalogo/NumerosSticker'
import { escritos, leerNumeros, resumenStickers } from '@/lib/sticker'
import ResultadoSticker from '@/components/catalogo/ResultadoSticker'
import InputDinero from '@/components/InputDinero'

// Redimensiona y comprime la foto en el navegador ANTES de subirla.
// Evita el 413 de Vercel (límite 4.5MB de body) con fotos de celular grandes.
function comprimirImagen(file, maxLado = 1200, calidad = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Imagen inválida'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxLado || height > maxLado) {
          if (width >= height) { height = Math.round(height * maxLado / width); width = maxLado }
          else { width = Math.round(width * maxLado / height); height = maxLado }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        canvas.getContext('2d').drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', calidad))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export default function CatalogoPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [tienda, setTienda] = useState('MANDARINA')
  const [productos, setProductos] = useState([])
  const [loading, setLoading] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [selected, setSelected] = useState(null)
  const [sincronizando, setSincronizando] = useState(false)

  // Sucursal
  const [sucursal, setSucursal] = useState([])
  const [loadingSuc, setLoadingSuc] = useState(false)
  const [modalAgregar, setModalAgregar] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [form, setForm] = useState({ nombre: '', tienda: 'Mandarina', talla: 'U', color: '', stock: '', precio: '', foto_base64: '', foto_preview: '' })
  const fileRef = useRef()
  const [puedeInventario, setPuedeInventario] = useState(false)
  const [llego, setLlego] = useState(false)
  const sticker = useSticker(busqueda, tienda === 'SUCURSAL')
  // El conteo se hace recorriendo las que todavía no tienen sticker.
  const [soloSinSticker, setSoloSinSticker] = useState(false)
  const conStock = sucursal.filter(p => parseInt(p.STOCK) > 0)
  const sinSticker = conStock.filter(p => !p.CON_STICKER).length
  const enTienda = filtrarProductos(soloSinSticker ? conStock.filter(p => !p.CON_STICKER) : conStock, busqueda, p => [p.NOMBRE, p.COLOR, p.TALLA])

  // Quién registra prendas con sticker lo dice el servidor; aquí solo se pinta el botón.
  useEffect(() => {
    if (tienda !== 'SUCURSAL') return
    fetch('/api/sucursal/unidades').then(r => r.json()).then(d => setPuedeInventario(d.puede === true)).catch(() => {})
  }, [tienda])

  useEffect(() => {
    const stored = localStorage.getItem('mp_user')
    if (!stored) { router.push('/'); return }
    setUser(JSON.parse(stored))
  }, [])

  useEffect(() => {
    if (!user) return
    if (tienda === 'SUCURSAL') loadSucursal()
    else loadProductos()
  }, [tienda, user])

  // ── Shopify ──────────────────────────────────────────────────────────────
  async function loadProductos(q = '') {
    setLoading(true)
    try {
      const url = `/api/shopify/products?tienda=${tienda}${q ? `&q=${encodeURIComponent(q)}` : ''}`
      const res = await fetch(url)
      const data = await res.json()
      setProductos(data.products || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  // Sincroniza el catálogo desde Shopify hacia la hoja PRODUCTOS_SHOPIFY (ambas tiendas),
  // luego recarga la vista. Para el caso raro de subir un producto y quererlo ver ya.
  async function handleSync() {
    setSincronizando(true)
    try {
      const res = await fetch('/api/shopify/sync', { method: 'POST' })
      const data = await res.json()
      if (data.ok) {
        const detalle = Object.entries(data.porTienda || {}).map(([k, v]) => `${k}: ${v}`).join(' · ')
        const errs = Object.entries(data.errores || {})
        let msg = `Catálogo actualizado ✓  (${data.total} productos)\n${detalle}`
        if (errs.length) {
          const errDetalle = errs.map(([k, v]) => `⚠️ ${k}: ${v}`).join('\n')
          msg += `\n\nTiendas con problemas (se conservó su catálogo anterior):\n${errDetalle}`
        }
        alert(msg)
        await loadProductos(busqueda)
      } else {
        alert('No se pudo actualizar: ' + (data.error || 'error desconocido'))
      }
    } catch (e) {
      alert('Error al sincronizar con Shopify')
    } finally {
      setSincronizando(false)
    }
  }

  // Filtrado 100% client-side: al cambiar de tienda ya cargamos todos sus productos
  // en `productos`, así que buscar es filtrar en memoria (0 llamadas a Sheets por tecla).
  function handleBusqueda(val) {
    setBusqueda(val)
  }

  const filtered = productos.filter(p =>
    !busqueda || p.title?.toLowerCase().includes(busqueda.toLowerCase())
  )

  // ── Sucursal ─────────────────────────────────────────────────────────────
  async function loadSucursal() {
    setLoadingSuc(true)
    try {
      const res = await fetch('/api/sucursal?todos=true')
      const data = await res.json()
      setSucursal(data.productos || [])
    } catch (e) { console.error(e) }
    finally { setLoadingSuc(false) }
  }

  function comprar(p) {
    sessionStorage.setItem(LLAVE_COMPRA_SUCURSAL, JSON.stringify(p))
    router.push('/dashboard/nuevo-pedido')
  }

  async function handleFoto(e) {
    const file = e.target.files[0]
    if (!file) return
    try {
      const dataUrl = await comprimirImagen(file)
      setForm(f => ({ ...f, foto_base64: dataUrl, foto_preview: dataUrl }))
    } catch (err) { alert('No se pudo procesar la foto: ' + err.message) }
  }

  async function handleGuardar() {
    if (!form.nombre || !form.stock) return alert('Nombre y stock son obligatorios')
    setGuardando(true)
    try {
      const res = await fetch('/api/sucursal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, usuario: user?.nombre || user?.email || 'desconocido' })
      })
      const data = await res.json()
      if (data.ok) {
        setModalAgregar(false)
        setForm({ nombre: '', tienda: 'Mandarina', talla: 'U', color: '', stock: '', precio: '', foto_base64: '', foto_preview: '' })
        await loadSucursal()
      } else { alert('Error: ' + data.error) }
    } catch (e) { alert('Error al guardar') }
    finally { setGuardando(false) }
  }

  const [modalEditar, setModalEditar] = useState(false)
  const [editForm, setEditForm]       = useState(null)
  const [editando, setEditando]       = useState(false)
  const editFileRef = useRef()

  function abrirEditar(p) {
    setEditForm({
      id:           p.ID,
      nombre:       p.NOMBRE,
      tienda:       p.TIENDA,
      talla:        p.TALLA || 'U',
      color:        p.COLOR || '',
      stock:        p.STOCK,
      conSticker:   p.CON_STICKER === true,
      habia:        Number(p.STOCK) || 0,
      numeros:      Array.from({ length: Math.min(20, Math.max(1, Number(p.STOCK) || 0)) }, () => ''),
      confirma:     undefined,   // el stock que vio al aceptar quedarse con menos
      error:        '',
      precio:       p.PRECIO,
      foto_base64:  '',
      foto_preview: p.FOTO_URL || '',
    })
    setModalEditar(true)
  }

  async function handleFotoEditar(e) {
    const file = e.target.files[0]
    if (!file) return
    try {
      const dataUrl = await comprimirImagen(file)
      setEditForm(f => ({ ...f, foto_base64: dataUrl, foto_preview: dataUrl }))
    } catch (err) { alert('No se pudo procesar la foto: ' + err.message) }
  }

  async function handleGuardarEdicion() {
    const numeros = editForm.conSticker ? [] : escritos(editForm.numeros)
    if (!editForm.nombre || (!editForm.conSticker && !numeros.length && editForm.stock === '')) return alert('Nombre y stock son obligatorios')
    const avisar = (error, mas) => setEditForm(f => f && ({ ...f, error, ...mas }))
    if (numeros.length) {
      const { error } = leerNumeros(numeros)
      if (error) return avisar(error)
      if (!(Number(editForm.precio) > 0)) return avisar('Ponle precio a la prenda antes de darle sticker.')
      if (resumenStickers(editForm.habia, numeros.length).faltan && editForm.confirma !== editForm.habia) return avisar('Marca la casilla para confirmar que quedan menos.')
    }
    avisar('')
    setEditando(true)
    try {
      const res = await fetch('/api/sucursal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id:       editForm.id,
          usuario:  user?.nombre || user?.email || 'desconocido',
          nombre:   editForm.nombre,
          tienda:   editForm.tienda,
          talla:    editForm.talla,
          color:    editForm.color,
          ...(editForm.conSticker || numeros.length ? {} : { stock: editForm.stock }),
          precio:   editForm.precio,
          ...(editForm.foto_base64 ? { foto_base64: editForm.foto_base64 } : {}),
        })
      })
      const data = await res.json()
      if (!data.ok) return alert('Error: ' + data.error)
      if (numeros.length) {
        const r = await fetch('/api/sucursal/unidades', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ poner: true, id: editForm.id, numeros, confirma: editForm.confirma }),
        })
        const d = await r.json().catch(() => ({}))
        // Si cambió cuántas hay mientras tanto, se vuelve a preguntar con la cantidad nueva.
        if (!r.ok) return avisar(d.error || 'No se guardaron los stickers. Vuelve a intentar.', Number.isInteger(d.stock) ? { habia: d.stock, stock: d.stock, confirma: undefined } : {})
      }
      setModalEditar(false)
      setEditForm(null)
      await loadSucursal()
    } catch (e) {
      if (numeros.length) avisar('No hay internet. Los números siguen aquí: vuelve a tocar Guardar.')
      else alert('Error al guardar')
    } finally { setEditando(false) }
  }


  const tallasOpciones = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'U']

  // Escape cierra el modal abierto (solo puede haber uno a la vez).
  useTeclaEscape(!!(selected || modalEditar || modalAgregar), () => {
    if (modalEditar) setModalEditar(false)
    else if (modalAgregar) setModalAgregar(false)
    else setSelected(null)
  })

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-dvh md:h-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-gray-950 border-b border-gray-800 px-4 pt-4 pb-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-xl font-display font-bold text-white">
              {tienda === 'SUCURSAL' ? 'Inventario Sucursal' : 'Catálogo Shopify'}
            </h1>
            <div className="flex items-center gap-2">
              {tienda === 'SUCURSAL' && (
                <button onClick={() => setModalAgregar(true)}
                  className="text-xs px-3 py-1.5 rounded-xl bg-mandarina-500 text-white font-semibold hover:bg-mandarina-600 transition-colors">
                  + Agregar
                </button>
              )}
              {tienda !== 'SUCURSAL' && (
                <button onClick={handleSync} disabled={sincronizando}
                  title="Trae los productos más recientes desde Shopify"
                  className="text-xs px-3 py-1.5 rounded-xl border border-gray-700 text-gray-300 font-semibold hover:border-gray-500 transition-colors disabled:opacity-50 min-h-[44px] md:min-h-0">
                  {sincronizando ? 'Actualizando…' : '↻ Actualizar'}
                </button>
              )}
              <span className="text-xs text-gray-500">
                {tienda === 'SUCURSAL' ? `${sucursal.filter(p => parseInt(p.STOCK) > 0).length} producto(s)` : `${filtered.length} producto(s)`}
              </span>
            </div>
          </div>

          {tienda === 'SUCURSAL' && puedeInventario && (
            <button onClick={() => setLlego(true)}
              className="w-full mb-3 text-sm min-h-[48px] rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors">
              📦 Llegó una prenda
            </button>
          )}
          {tienda === 'SUCURSAL' && puedeInventario && (
            <a href="/dashboard/stickers" className="flex items-center justify-center w-full mb-3 text-sm min-h-[44px] rounded-xl border border-gray-700 text-gray-200 font-semibold hover:border-gray-500 transition-colors">
              🏷️ Imprimir stickers
            </a>
          )}
          {/* Tabs tienda */}
          <div className="flex gap-2 mb-3">
            {[
              { key: 'MANDARINA', label: '🍊 Mandarina', color: '#FF6B00' },
              { key: 'INDSTORE',  label: '🏪 Indstore',  color: '#E91E8C' },
              { key: 'SUCURSAL',  label: '🏬 Sucursal',  color: '#10B981' },
            ].map(t => (
              // aria-pressed: la tienda elegida no puede decirse solo con el color de fondo.
              <button key={t.key} onClick={() => { setTienda(t.key); setSelected(null); setBusqueda('') }}
                aria-pressed={tienda === t.key}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors border
                  ${tienda === t.key ? 'text-white border-transparent' : 'border-gray-700 text-gray-500'}`}
                style={tienda === t.key ? { backgroundColor: t.color } : {}}>
                {t.label}
              </button>
            ))}
          </div>

          <input className="input" placeholder={tienda === 'SUCURSAL' ? 'Número de sticker, nombre, talla o color…' : 'Buscar producto…'} aria-label="Buscar producto"
            autoComplete="off" spellCheck={false}
            value={busqueda} onChange={e => handleBusqueda(e.target.value)} />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-3">

          {/* ── Vista Sucursal ── */}
          {tienda === 'SUCURSAL' && puedeInventario && (sinSticker > 0 || soloSinSticker) && (
            <button onClick={() => setSoloSinSticker(v => !v)} aria-pressed={soloSinSticker}
              className={`w-full mb-3 min-h-[44px] rounded-xl text-sm font-semibold border ${soloSinSticker ? 'bg-amber-500/20 border-amber-500 text-amber-200' : 'border-gray-700 text-gray-300'}`}>
              {soloSinSticker ? `Viendo solo las que no tienen sticker (${sinSticker}). Ver todas` : `Ver solo las que no tienen sticker (${sinSticker})`}
            </button>
          )}
          {tienda === 'SUCURSAL' && sticker.estado !== 'no' && (
            <div className="mb-3">
              <ResultadoSticker sticker={sticker}>
                {(u, p) => (
                  <div className="flex gap-2">
                    {u.estado === 'DISPONIBLE' && <button onClick={() => comprar({ ...p, STICKER: u.numero })} className="min-h-[44px] px-4 rounded-xl text-sm font-bold text-white bg-mandarina-500">Comprar</button>}
                    <button onClick={() => abrirEditar(p)} className="min-h-[44px] px-3 rounded-xl text-sm text-gray-300 border border-gray-700">Ver ficha</button>
                  </div>
                )}
              </ResultadoSticker>
            </div>
          )}
          {tienda === 'SUCURSAL' && (
            loadingSuc ? (
              <div className="flex justify-center py-12" role="status">
                <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                <span className="sr-only">Cargando…</span>
              </div>
            ) : sucursal.length === 0 ? (
              <div className="card p-8 text-center text-gray-600">
                <div className="text-3xl mb-3">🏬</div>
                <p className="text-sm">Sin productos en sucursal todavía</p>
                <button onClick={() => setModalAgregar(true)}
                  className="mt-4 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors">
                  + Agregar primer producto
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {enTienda.map(p => (
                    // content-visibility: la grilla no se pagina; el navegador se salta
                    // pintar las tarjetas que están fuera de pantalla. No cambia nada visible.
                    <div key={p.ID} className="card overflow-hidden transition-colors hover:border-gray-600"
                      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 300px' }}>
                      {/* Imagen */}
                      <div className="aspect-square bg-gray-800 relative">
                        {p.FOTO_URL
                          ? <img src={p.FOTO_URL} alt={p.NOMBRE} loading="lazy" className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center text-gray-600 text-3xl" aria-hidden="true">👕</div>}
                        {/* Badge tienda */}
                        <div className="absolute top-2 right-2">
                          <span className="text-xs px-1.5 py-0.5 rounded-full text-white"
                            style={{ backgroundColor: p.TIENDA === 'Mandarina' ? '#FF6B00' : '#E91E8C' }}>
                            {p.TIENDA === 'Mandarina' ? 'MAN' : 'IND'}
                          </span>
                        </div>
                      </div>
                      {/* Info */}
                      <div className="p-3">
                        <div className="text-xs font-medium text-white leading-tight mb-1 line-clamp-2">{p.NOMBRE}</div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-gray-500">{p.TALLA} {p.COLOR ? `· ${p.COLOR}` : ''}</span>
                          <span className="text-xs font-bold text-green-400">Stock: {p.STOCK}</span>
                        </div>
                        {puedeInventario && !p.CON_STICKER && <div className="text-xs font-semibold text-amber-300 mt-1">Sin sticker</div>}
                        {p.PRECIO > 0 && (
                          <div className="text-xs text-mandarina-400 font-medium mt-1">${parseFloat(p.PRECIO).toFixed(2)}</div>
                        )}
                        {/* Acciones */}
                        <button
                          onClick={() => comprar(p)}
                          className="w-full mt-2 py-1.5 rounded-lg text-xs font-bold text-white transition-colors"
                          style={{ backgroundColor: p.TIENDA === 'Mandarina' ? '#FF6B00' : '#E91E8C' }}>
                          Comprar
                        </button>
                        <button
                          onClick={() => abrirEditar(p)}
                          className="w-full mt-1 py-2 text-center text-xs text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors">
                          ✏️ Editar
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )
          )}

          {/* ── Vista Shopify ── */}
          {tienda !== 'SUCURSAL' && (
            loading ? (
              <div className="flex justify-center py-12" role="status">
                <div className="w-8 h-8 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                <span className="sr-only">Cargando…</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="card p-8 text-center text-gray-600">
                <div className="text-3xl mb-3">📦</div>
                {busqueda ? 'No se encontraron productos' : 'No hay productos en esta tienda'}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {filtered.map(p => (
                  <button key={p.id} onClick={() => setSelected(selected?.id === p.id ? null : p)}
                    style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 280px' }}
                    className={`card text-left transition-colors hover:border-gray-600 overflow-hidden
                      ${selected?.id === p.id ? 'border-mandarina-500' : ''}`}>
                    <div className="aspect-square bg-gray-800 relative">
                      {p.image
                        ? <img src={imagenAncho(p.image, 300)} alt={p.title} loading="lazy" className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center text-gray-600 text-3xl" aria-hidden="true">👕</div>}
                      <div className="absolute top-2 right-2">
                        <span className="text-xs px-1.5 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: tienda === 'MANDARINA' ? '#FF6B00' : '#E91E8C' }}>
                          {tienda === 'MANDARINA' ? 'MAN' : 'IND'}
                        </span>
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="text-xs font-medium text-white leading-tight mb-1 line-clamp-2">{p.title}</div>
                      <div className="text-xs text-mandarina-400 font-medium">
                        {(() => {
                          const precios = (p.variants || []).map(v => parseFloat(v.price || 0)).filter(n => !isNaN(n))
                          return precios.length ? `desde $${Math.min(...precios).toFixed(2)}` : 'Sin precio'
                        })()}
                      </div>
                      <div className="text-xs text-gray-600 mt-0.5">{p.variants?.length || 0} variante(s)</div>
                    </div>
                  </button>
                ))}
              </div>
            )
          )}

          {/* Product detail panel (Shopify) */}
          {selected && tienda !== 'SUCURSAL' && (
            // En el celular es una hoja que sale de abajo: margen seguro para la barra
            // de gestos y overscroll-contain para que el scroll no arrastre la grilla.
            <div className="fixed inset-0 bg-black/80 z-50 flex items-end md:items-center justify-center p-4"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
              onClick={e => e.target === e.currentTarget && setSelected(null)}>
              <div className="bg-gray-900 rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto overscroll-contain"
                role="dialog" aria-modal="true" aria-labelledby="titulo-producto-shopify">
                <div className="sticky top-0 bg-gray-900 flex items-center justify-between p-4 border-b border-gray-800">
                  <h3 id="titulo-producto-shopify" className="font-semibold text-white text-sm">{selected.title}</h3>
                  <button onClick={() => setSelected(null)} aria-label="Cerrar"
                    className="text-gray-500 hover:text-white min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-lg">
                    <span aria-hidden="true">✕</span>
                  </button>
                </div>
                {selected.image && (
                  <div className="aspect-video bg-gray-800">
                    <img src={imagenAncho(selected.image, 800)} alt={selected.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="p-4">
                  {selected.tags && (
                    <div className="flex flex-wrap gap-1 mb-4">
                      {selected.tags.split(',').map(tag => (
                        <span key={tag} className="text-xs px-2 py-0.5 bg-gray-800 text-gray-400 rounded-full">{tag.trim()}</span>
                      ))}
                    </div>
                  )}
                  {selected.options?.length > 0 && (
                    <div className="mb-4">
                      <div className="text-xs text-gray-500 uppercase tracking-wide mb-2">Opciones</div>
                      <div className="flex flex-wrap gap-2">
                        {selected.options.map(opt => (
                          <div key={opt.name} className="text-xs">
                            <span className="text-gray-400">{opt.name}:</span>{' '}
                            <span className="text-white">{opt.values?.join(', ')}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2">Variantes</div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto overscroll-contain">
                    {selected.variants?.map(v => (
                      <div key={v.id} className="flex items-center justify-between bg-gray-800 rounded-xl px-3 py-2">
                        <div>
                          <span className="text-sm text-white">{v.title}</span>
                          {v.sku && <span className="text-xs text-gray-500 ml-2">SKU: {v.sku}</span>}
                        </div>
                        <span className="text-mandarina-400 font-medium text-sm">${parseFloat(v.price).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-800">
                    <div className="text-xs text-gray-600">Shopify ID: {selected.id}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {llego && <LlegoPrenda onCerrar={() => setLlego(false)} onGuardada={loadSucursal} />}

      {/* ── Modal Editar Sucursal ── */}
      {modalEditar && editForm && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end md:items-center justify-center p-4"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          onClick={e => e.target === e.currentTarget && setModalEditar(false)}>
          <div className="bg-gray-900 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain"
            role="dialog" aria-modal="true" aria-labelledby="titulo-editar-sucursal">
            <div className="sticky top-0 bg-gray-900 flex items-center justify-between p-4 border-b border-gray-800">
              <h3 id="titulo-editar-sucursal" className="font-semibold text-white">Editar producto</h3>
              <button onClick={() => setModalEditar(false)} aria-label="Cerrar"
                className="text-gray-500 hover:text-white min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-lg">
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <div className="p-4 space-y-4">

              {/* Foto */}
              <div>
                <label htmlFor="editar-foto" className="text-xs text-gray-400 mb-1 block">Foto del producto</label>
                {/* <label> y no <div onClick>: el input queda sr-only (no `hidden`), así
                    se llega con Tab y el anillo de focus-within muestra dónde está el foco. */}
                <label htmlFor="editar-foto"
                  className="w-full h-36 rounded-xl border-2 border-dashed border-gray-700 flex items-center justify-center cursor-pointer hover:border-gray-500 overflow-hidden transition-colors focus-within:ring-2 focus-within:ring-mandarina-500/60">
                  {editForm.foto_preview
                    ? <img src={editForm.foto_preview} alt="Foto del producto" className="w-full h-full object-cover" />
                    : <div className="text-center text-gray-600"><div className="text-2xl mb-1" aria-hidden="true">📷</div><div className="text-xs">Subir imagen</div></div>
                  }
                  <input id="editar-foto" ref={editFileRef} type="file" accept="image/*" className="sr-only" onChange={handleFotoEditar} />
                </label>
              </div>

              {/* Nombre */}
              <div>
                <label htmlFor="editar-nombre" className="text-xs text-gray-400 mb-1 block">Nombre *</label>
                <input id="editar-nombre" className="input" value={editForm.nombre}
                  onChange={e => setEditForm(f => ({ ...f, nombre: e.target.value }))} />
              </div>

              {/* Tienda */}
              <div>
                {/* Un <label> sin campo no nombra nada: el título nombra al GRUPO de
                    botones y cada botón dice con aria-pressed si es el elegido. */}
                <div id="editar-etq-tienda" className="text-xs text-gray-400 mb-1 block">Tienda *</div>
                <div className="flex gap-2" role="group" aria-labelledby="editar-etq-tienda">
                  {['Mandarina', 'Indstore'].map(t => (
                    <button key={t} onClick={() => setEditForm(f => ({ ...f, tienda: t }))} aria-pressed={editForm.tienda === t}
                      className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-colors
                        ${editForm.tienda === t ? 'text-white border-transparent' : 'border-gray-700 text-gray-500'}`}
                      style={editForm.tienda === t ? { backgroundColor: t === 'Mandarina' ? '#FF6B00' : '#E91E8C' } : {}}>
                      {t === 'Mandarina' ? '🍊 Mandarina' : '🏣 Indstore'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Talla */}
              <div>
                <div id="editar-etq-talla" className="text-xs text-gray-400 mb-1 block">Talla</div>
                <div className="flex gap-2 flex-wrap" role="group" aria-labelledby="editar-etq-talla">
                  {tallasOpciones.map(t => (
                    <button key={t} onClick={() => setEditForm(f => ({ ...f, talla: t }))} aria-pressed={editForm.talla === t}
                      className={`px-3 py-1.5 rounded-xl text-sm font-semibold border transition-colors
                        ${editForm.talla === t ? 'bg-gray-600 border-gray-500 text-white' : 'border-gray-700 text-gray-500'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color */}
              <div>
                <label htmlFor="editar-color" className="text-xs text-gray-400 mb-1 block">Color</label>
                <input id="editar-color" className="input" placeholder="Ej: Negro, Rojo…" value={editForm.color}
                  onChange={e => setEditForm(f => ({ ...f, color: e.target.value }))} />
              </div>

              {/* Stock y Precio */}
              {editForm.conSticker && <FichaStickers prendaId={editForm.id} puede={puedeInventario} onCambio={loadSucursal} />}
              {!editForm.conSticker && puedeInventario && (() => {
                const n = escritos(editForm.numeros).length
                const r = resumenStickers(editForm.habia, n)
                return (
                  <div className="rounded-xl border border-green-500/40 p-3 space-y-3">
                    <div>
                      <div className="text-sm font-semibold text-white">Números de sticker</div>
                      <p className="text-xs text-gray-400">Pega uno en cada prenda y escribe su número. Si todavía no tienes stickers, déjalo vacío.</p>
                    </div>
                    <NumerosSticker key={editForm.id} obligatorio={false} numeros={editForm.numeros}
                      onCambio={numeros => setEditForm(f => ({ ...f, numeros, confirma: undefined, error: '' }))} />
                    {n > 0 && <p className={`text-sm font-semibold ${r.faltan ? 'text-amber-300' : 'text-green-300'}`} role="status">{r.texto}</p>}
                    {n > 0 && r.faltan > 0 && (
                      <label className="flex items-center gap-3 min-h-[44px] text-sm text-amber-100">
                        <input type="checkbox" className="w-5 h-5 flex-none" checked={editForm.confirma === editForm.habia}
                          onChange={e => setEditForm(f => ({ ...f, confirma: e.target.checked ? f.habia : undefined, error: '' }))} />
                        {`Sí, ya no ${r.faltan === 1 ? 'está la otra' : `están las otras ${r.faltan}`}.`}
                      </label>
                    )}
                  </div>
                )
              })()}
              <div className="grid grid-cols-2 gap-3">
                {/* Con sticker no se escribe cuántas hay: se cuentan sus números. */}
                <div className={editForm.conSticker || escritos(editForm.numeros).length ? 'hidden' : ''}>
                  <label htmlFor="editar-stock" className="text-xs text-gray-400 mb-1 block">Stock *</label>
                  <input id="editar-stock" inputMode="numeric" className="input" type="number" min="0" value={editForm.stock}
                    onChange={e => setEditForm(f => ({ ...f, stock: e.target.value }))} />
                </div>
                <div>
                  <label htmlFor="editar-precio" className="text-xs text-gray-400 mb-1 block">Precio $</label>
                  <InputDinero id="editar-precio" className="input" value={editForm.precio}
                    onChange={e => setEditForm(f => ({ ...f, precio: e.target.value }))} />
                </div>
              </div>

              {/* Botones */}
              {editForm.error && <p className="text-red-400 text-sm" role="alert">{editForm.error}</p>}
              <div className="flex gap-3 pt-2">
                <button onClick={() => setModalEditar(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-700 text-gray-400 text-sm font-semibold hover:border-gray-500 transition-colors">
                  Cancelar
                </button>
                <button onClick={handleGuardarEdicion} disabled={editando}
                  className="flex-1 py-3 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-50">
                  {editando ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Agregar Sucursal ── */}
      {modalAgregar && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end md:items-center justify-center p-4"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          onClick={e => e.target === e.currentTarget && setModalAgregar(false)}>
          <div className="bg-gray-900 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain"
            role="dialog" aria-modal="true" aria-labelledby="titulo-agregar-sucursal">
            <div className="sticky top-0 bg-gray-900 flex items-center justify-between p-4 border-b border-gray-800">
              <h3 id="titulo-agregar-sucursal" className="font-semibold text-white">Agregar a Sucursal</h3>
              <button onClick={() => setModalAgregar(false)} aria-label="Cerrar"
                className="text-gray-500 hover:text-white min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-lg">
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <div className="p-4 space-y-4">

              {/* Foto */}
              <div>
                <label htmlFor="agregar-foto" className="text-xs text-gray-400 mb-1 block">Foto del producto</label>
                {/* Igual que en Editar: label + input sr-only para que se pueda con teclado. */}
                <label htmlFor="agregar-foto"
                  className="w-full h-36 rounded-xl border-2 border-dashed border-gray-700 flex items-center justify-center cursor-pointer hover:border-gray-500 overflow-hidden transition-colors focus-within:ring-2 focus-within:ring-mandarina-500/60">
                  {form.foto_preview
                    ? <img src={form.foto_preview} alt="Foto del producto" className="w-full h-full object-cover" />
                    : <div className="text-center text-gray-600">
                        <div className="text-2xl mb-1" aria-hidden="true">📷</div>
                        <div className="text-xs">Subir imagen</div>
                      </div>
                  }
                  <input id="agregar-foto" ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={handleFoto} />
                </label>
              </div>

              {/* Nombre */}
              <div>
                <label htmlFor="agregar-nombre" className="text-xs text-gray-400 mb-1 block">Nombre *</label>
                <input id="agregar-nombre" className="input" placeholder="Ej: Hoodie Naruto" value={form.nombre}
                  onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} />
              </div>

              {/* Tienda */}
              <div>
                {/* Un <label> sin campo no nombra nada: el título nombra al GRUPO de
                    botones y cada botón dice con aria-pressed si es el elegido. */}
                <div id="agregar-etq-tienda" className="text-xs text-gray-400 mb-1 block">Tienda *</div>
                <div className="flex gap-2" role="group" aria-labelledby="agregar-etq-tienda">
                  {['Mandarina', 'Indstore'].map(t => (
                    <button key={t} onClick={() => setForm(f => ({ ...f, tienda: t }))} aria-pressed={form.tienda === t}
                      className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-colors
                        ${form.tienda === t ? 'text-white border-transparent' : 'border-gray-700 text-gray-500'}`}
                      style={form.tienda === t ? { backgroundColor: t === 'Mandarina' ? '#FF6B00' : '#E91E8C' } : {}}>
                      {t === 'Mandarina' ? '🍊 Mandarina' : '🏪 Indstore'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Talla */}
              <div>
                <div id="agregar-etq-talla" className="text-xs text-gray-400 mb-1 block">Talla</div>
                <div className="flex gap-2 flex-wrap" role="group" aria-labelledby="agregar-etq-talla">
                  {tallasOpciones.map(t => (
                    <button key={t} onClick={() => setForm(f => ({ ...f, talla: t }))} aria-pressed={form.talla === t}
                      className={`px-3 py-1.5 rounded-xl text-sm font-semibold border transition-colors
                        ${form.talla === t ? 'bg-gray-600 border-gray-500 text-white' : 'border-gray-700 text-gray-500'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color */}
              <div>
                <label htmlFor="agregar-color" className="text-xs text-gray-400 mb-1 block">Color</label>
                <input id="agregar-color" className="input" placeholder="Ej: Negro, Rojo…" value={form.color}
                  onChange={e => setForm(f => ({ ...f, color: e.target.value }))} />
              </div>

              {/* Stock y Precio */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="agregar-stock" className="text-xs text-gray-400 mb-1 block">Stock *</label>
                  <input id="agregar-stock" inputMode="numeric" className="input" type="number" min="1" placeholder="0" value={form.stock}
                    onChange={e => setForm(f => ({ ...f, stock: e.target.value }))} />
                </div>
                <div>
                  <label htmlFor="agregar-precio" className="text-xs text-gray-400 mb-1 block">Precio $</label>
                  <InputDinero id="agregar-precio" className="input" placeholder="0.00" value={form.precio}
                    onChange={e => setForm(f => ({ ...f, precio: e.target.value }))} />
                </div>
              </div>

              {/* Botones */}
              <div className="flex gap-3 pt-2">
                <button onClick={() => setModalAgregar(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-700 text-gray-400 text-sm font-semibold hover:border-gray-500 transition-colors">
                  Cancelar
                </button>
                <button onClick={handleGuardar} disabled={guardando}
                  className="flex-1 py-3 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-50">
                  {guardando ? 'Guardando…' : 'Guardar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
