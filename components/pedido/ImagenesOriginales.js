import { urlDescarga } from '@/lib/imagenesDetalle'
import { imagenAncho } from '@/lib/imagenes'

/** Las imágenes tal como se subieron, con el lado donde va cada una y su botón Bajar. */
export default function ImagenesOriginales({ imagenes }) {
  if (!imagenes?.length) return null
  return (
    <div>
      <div className="label">📎 Imágenes originales para el diseñador</div>
      <ul className="space-y-2">
        {imagenes.map((a, i) => (
          <li key={`${a.url}-${i}`} className="flex items-center gap-3 border border-gray-700 rounded-xl p-2">
            <img src={imagenAncho(a.url, 120)} alt="" loading="lazy" className="w-12 h-12 rounded-lg object-contain bg-white flex-shrink-0" />
            <span className="flex-1 min-w-0 text-sm text-white break-words">{a.lados || `Imagen ${i + 1}`}</span>
            <a href={urlDescarga(a.url)} aria-label={`Bajar imagen ${i + 1}${a.lados ? ` (${a.lados})` : ''}`}
              className="flex items-center min-h-[44px] px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors flex-shrink-0">
              <span aria-hidden="true">⬇ </span>Bajar
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
