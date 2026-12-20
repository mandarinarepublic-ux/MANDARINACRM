// Texto con los enlaces https abribles (las imágenes del cliente en «Personaliza»).
export default function TextoConEnlaces({ texto }) {
  return String(texto || '').split(/(https:\/\/\S+)/g).map((t, i) => (
    i % 2
      ? <a key={i} href={t} target="_blank" rel="noopener noreferrer" className="text-mandarina-400 underline">abrir imagen</a>
      : t
  ))
}
