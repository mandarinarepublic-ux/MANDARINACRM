// Foto de muestra de un diseño, sacada en el navegador.
const LADO_MUESTRA = 800

/** Saca una foto .webp (máx. 800 px) de una imagen con el navegador. null si no puede. */
export async function fotoDeImagen(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, mal) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = mal
      i.src = url
    })
    const w = img.naturalWidth || LADO_MUESTRA
    const h = img.naturalHeight || LADO_MUESTRA
    const k = Math.min(1, LADO_MUESTRA / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * k))
    canvas.height = Math.max(1, Math.round(h * k))
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise((ok) => canvas.toBlob((b) => ok(b), 'image/webp', 0.85))
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}
