// lib/guardarDisenoWeb.js — Copia a NUESTRO Cloudinary el mockup y las imágenes
// que el cliente subió en «Personaliza». En Shopify son archivos del carrito: no
// hay garantía de que sigan ahí cuando el taller los abra.
//
// Cloudinary baja el archivo desde la URL (el CRM no hace la descarga) y las URL
// ya vienen limitadas a nuestras tiendas (limpiarProps). NUNCA lanza: si una
// copia falla, queda el enlace original y la venta sigue.

import { copiarUrlACloudinary } from './cloudinary'
import { limpiarProps, esPrendaPersonalizada } from './personalizadoWeb.js'

const esArchivo = (k) => k === 'Mockup' || k.startsWith('Archivo ')

/** @returns {Promise<{ props: object[], fallos: string[] }>} una entrada por cada `lista[i]` (null si no aplica) */
export async function guardarDisenos(lista, llave) {
  const fallos = []
  const props = await Promise.all((lista || []).map(async (entrada, i) => {
    const p = limpiarProps(entrada)
    if (!esPrendaPersonalizada(p)) return p
    const copia = { ...p }
    await Promise.all(Object.keys(p).filter(esArchivo).map(async (k) => {
      if (p[k].startsWith('https://res.cloudinary.com/')) return
      try {
        const nombre = `${llave}_${i + 1}_${k.toLowerCase().replace(/\s+/g, '')}`
        copia[k] = await copiarUrlACloudinary(p[k], nombre, 'mandarina-pro/personalizados')
      } catch (e) { fallos.push(`${k}: ${e.message}`) }
    }))
    return copia
  }))
  return { props, fallos }
}
