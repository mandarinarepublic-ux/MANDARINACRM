import { urlDeTienda } from '@/lib/personalizadoWeb'
import { urlDescarga } from '@/lib/imagenesDetalle'

// Las imágenes del cliente en «Personaliza», abribles. Solo enlaces de nuestras
// tiendas o nuestro Cloudinary: cualquier otro queda como texto.
export default function TextoConEnlaces({ texto }) {
  return String(texto || '').split(/(https:\/\/\S+)/g).map((t, i) => (
    i % 2 && urlDeTienda(t)
      ? (
        <span key={i} className="whitespace-nowrap">
          <a href={urlDeTienda(t)} target="_blank" rel="noopener noreferrer" className="text-mandarina-400 underline">abrir imagen</a>
          {urlDescarga(t) !== t && <a href={urlDescarga(t)} className="ml-3 text-purple-300 underline">⬇ bajar</a>}
        </span>
      )
      : t
  ))
}
