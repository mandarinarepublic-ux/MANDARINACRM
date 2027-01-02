'use client'
// La prenda exacta de un número de sticker, arriba de la lista de Sucursal.
import { imagenAncho } from '@/lib/imagenes'
import { textoStickers } from '@/lib/sticker'

export const ESTADO_UNIDAD = {
  DISPONIBLE: { texto: 'En la tienda', color: 'text-green-400' },
  APARTADA: { texto: 'Apartada en una compra de la tablet', color: 'text-yellow-400' },
  VENDIDA: { texto: 'Vendida', color: 'text-gray-400' },
  BAJA: { texto: 'Fuera del inventario', color: 'text-red-400' },
}

export default function ResultadoSticker({ sticker, children }) {
  const { numero, estado, unidad, producto: p } = sticker
  if (estado === 'no' || estado === 'buscando') return null
  const titulo = textoStickers([numero])
  if (estado !== 'usado') {
    return (
      <div className="card p-3 text-sm text-gray-400" role="status">
        {estado === 'libre' ? `Ninguna prenda tiene el ${titulo.toLowerCase()}.` : `No se pudo buscar el ${titulo.toLowerCase()}. Revisa el internet.`}
      </div>
    )
  }
  const e = ESTADO_UNIDAD[unidad.estado] || {}
  return (
    <div className="card p-3 flex flex-wrap items-center gap-3 border-green-500/50" role="status">
      {p.FOTO_URL
        ? <img src={imagenAncho(p.FOTO_URL, 200)} alt="" className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
        : <div className="w-16 h-16 rounded-lg bg-gray-800 flex items-center justify-center text-2xl flex-shrink-0" aria-hidden="true">👕</div>}
      <div className="flex-1 min-w-[140px]">
        <div className="text-xs font-bold text-green-400">{titulo}</div>
        <div className="text-sm text-white font-medium">{p.NOMBRE}</div>
        <div className="text-xs text-gray-400">{p.TALLA}{p.COLOR ? ` · ${p.COLOR}` : ''} · ${Number(p.PRECIO || 0).toFixed(2)}</div>
        <div className={`text-xs font-semibold ${e.color}`}>{e.texto}{unidad.pedido_id ? ` · ${unidad.pedido_id}` : ''}{unidad.estado === 'BAJA' && unidad.motivo ? `: ${unidad.motivo}` : ''}</div>
      </div>
      {children?.(unidad, p)}
    </div>
  )
}
