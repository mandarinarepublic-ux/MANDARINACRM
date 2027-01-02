// lib/ventaTienda/subirDisenos.js — las imágenes de un personalizado suben recién al confirmar la compra:
// la foto de quien no compró nunca sale de la tablet.
import { subirArchivo } from '../subirImagen.js'
import { archivoConLado } from '../disenadorMarco.js'

export const idDiseno = (l) => l.clave.split('-')[0]

/**
 * @param {object} disenos  { id: { fotos: {k: Blob}, originales: [{archivo,nombre,lados}], subidas: Map } }
 * @returns {{ [id]: { fotos, originales } }} con direcciones. Repetirla no sube dos veces lo mismo.
 */
export async function subirDisenos(compra, disenos) {
  const r = {}
  for (const id of new Set(compra.filter((l) => l.origen === 'PERSONALIZADO').map(idDiseno))) {
    const d = disenos[id]
    const subir = async (clave, archivo) => {
      if (!d.subidas.has(clave)) d.subidas.set(clave, await subirArchivo(archivo, 'tienda', '/api/mandi/venta/diseno'))
      return d.subidas.get(clave)
    }
    const [fotos, originales] = await Promise.all([
      Promise.all(Object.entries(d.fotos).map(async ([k, b]) => [k, await subir(k, new File([b], `${k}.jpg`, { type: 'image/jpeg' }))])),
      Promise.all(d.originales.map(async (o, i) => ({ lados: o.lados.join(' + '), url: await subir(`o${i}`, archivoConLado(o)) }))),
    ])
    r[id] = { fotos: Object.fromEntries(fotos), originales }
  }
  return r
}
