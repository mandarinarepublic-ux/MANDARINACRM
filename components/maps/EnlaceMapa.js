'use client'
import { useEffect, useState } from 'react'
import { linkGoogleMaps } from '@/lib/ubicacionMapa'

/**
 * Copia un texto. Dentro del panel del inbox (iframe) el navegador puede negar
 * el portapapeles moderno; ahí se usa el método viejo. Devuelve si se pudo.
 */
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true } catch {}
  const t = document.createElement('textarea')
  t.value = texto
  t.style.cssText = 'position:fixed;opacity:0'
  document.body.appendChild(t)
  t.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch {}
  t.remove()
  return ok
}

/** El link del punto marcado: se ve, se abre, se copia y se manda por WhatsApp. */
export default function EnlaceMapa({ lat, lng, onQuitar }) {
  const link = linkGoogleMaps(lat, lng)
  const [aviso, setAviso] = useState('')
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 3000)
    return () => clearTimeout(t)
  }, [aviso])
  if (!link) return null

  const boton = 'text-xs px-3 min-h-[40px] inline-flex items-center rounded-lg border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 transition-colors'
  return (
    <div className="bg-gray-800/60 rounded-xl px-3 py-2.5 space-y-2 text-left">
      <a href={link} target="_blank" rel="noopener noreferrer"
        className="block text-mandarina-400 text-xs break-all hover:underline">
        <span aria-hidden="true">📍 </span>{link}
      </a>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={boton}
          onClick={async () => setAviso(await copiar(link) ? '✅ Link copiado' : 'No se pudo copiar: mantén presionado el link')}>
          Copiar link
        </button>
        <a className={boton} target="_blank" rel="noopener noreferrer"
          href={`https://wa.me/?text=${encodeURIComponent(`📍 Ubicación de entrega: ${link}`)}`}>
          Compartir por WhatsApp
        </a>
        {onQuitar && <button type="button" className={boton} onClick={onQuitar}>Quitar punto</button>}
      </div>
      <div role="status" className={aviso ? 'text-xs text-gray-300' : 'sr-only'}>{aviso}</div>
    </div>
  )
}
