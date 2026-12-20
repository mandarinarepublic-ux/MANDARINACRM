import { urlDeTienda } from '@/lib/personalizadoWeb'

// Las imágenes del cliente en «Personaliza», abribles. Solo enlaces de nuestras
// tiendas o nuestro Cloudinary: cualquier otro queda como texto.
export default function TextoConEnlaces({ texto }) {
  return String(texto || '').split(/(https:\/\/\S+)/g).map((t, i) => (
    i % 2 && urlDeTienda(t)
      ? <a key={i} href={urlDeTienda(t)} target="_blank" rel="noopener noreferrer" className="text-mandarina-400 underline">abrir imagen</a>
      : t
  ))
}
