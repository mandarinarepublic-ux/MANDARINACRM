'use client'
// Dibuja la hoja del cliente fuera de la vista, la convierte en JPG y la manda.
// La misma para la tablet y para el celular de Jackeline: la que llegue primero la envía.
import { useEffect, useRef, useState } from 'react'
import { HojaClientePagina } from '@/components/pedido/HojaCliente'
import { fotosCliente, FOTO_CLIENTE } from '@/lib/hojasPedido'
import { capturarFotosCliente, dejarPintar } from '@/lib/generarPdf'

async function pedir(url, cuerpo) {
  const r = await fetch(url, {
    cache: 'no-store', signal: AbortSignal.timeout(60e3),
    ...(cuerpo && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'La hoja no salió.')
  return d
}

/** `url`: de ahí se leen los datos y ahí se manda. `onFin(error|null)` una sola vez. */
export default function HojaAutomatica({ url, onFin }) {
  const [hoja, setHoja] = useState(null)
  const fin = useRef(onFin)
  fin.current = onFin

  useEffect(() => {
    let vivo = true
    pedir(url).then((d) => { if (vivo) { if (d.hoja) setHoja(d.hoja); else fin.current?.(null) } })
      .catch((e) => { if (vivo) fin.current?.(e.message) })
    return () => { vivo = false }
  }, [url])

  useEffect(() => {
    if (!hoja) return
    let vivo = true
    ;(async () => {
      await dejarPintar()
      const { apilada } = await capturarFotosCliente(fotosCliente(hoja.items).map((_, i) => `hoja-tienda-${i}`))
      // Aunque se cierre esta pantalla, lo ya dibujado se manda.
      await pedir(url, { accion: 'hoja', imagen: apilada })
    })().then(() => { if (vivo) fin.current?.(null) }, (e) => { if (vivo) fin.current?.(e.message) })
    return () => { vivo = false }
  }, [hoja, url])

  if (!hoja) return null
  return (
    <div aria-hidden="true" style={{ position: 'fixed', top: '-9999px', left: '-9999px', width: `${FOTO_CLIENTE.ancho}px`, textAlign: 'left' }}>
      {fotosCliente(hoja.items).map((pagina, i, todas) => (
        <div key={i} id={`hoja-tienda-${i}`} style={{ width: `${FOTO_CLIENTE.ancho}px` }}>
          <HojaClientePagina {...hoja} pagina={pagina} siguientes={todas.length - 1} />
        </div>
      ))}
    </div>
  )
}
