'use client'
import { useEffect, useState } from 'react'
import { leerNumero } from '@/lib/sticker'

/**
 * Lo escrito en un buscador, si es un número de sticker.
 * → { numero, estado: 'no' | 'buscando' | 'libre' | 'usado' | 'error', unidad, producto }
 * «libre» = nadie lo ha usado todavía.
 */
export function useSticker(texto, activo = true) {
  const numero = activo ? leerNumero(texto) : null
  const [r, setR] = useState({ numero: null })
  useEffect(() => {
    if (!numero) return
    let vigente = true
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/sucursal/unidades?numero=${numero}`)
        if (!res.ok) throw new Error()
        const d = await res.json()
        if (vigente) setR({ numero, estado: d.unidad ? 'usado' : 'libre', unidad: d.unidad, producto: d.producto })
      } catch { if (vigente) setR({ numero, estado: 'error' }) }
    }, 300)
    return () => { vigente = false; clearTimeout(t) }
  }, [numero])
  if (!numero) return { numero: null, estado: 'no' }
  return r.numero === numero ? r : { numero, estado: 'buscando' }
}
