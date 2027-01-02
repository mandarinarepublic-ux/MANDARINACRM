// La foto del cliente, desde su celular (QR de la tablet). Nunca devuelve fotos ni datos de nadie.
// GET  → { quedan }  cuántas puede subir todavía
// POST { tipo, bytes } → { n, url }  dónde subirla, directo a R2 (Vercel corta los cuerpos de más de 4,5 MB)
// POST { lista: n }    → { quedan }  ya la subió: se copia, se comprueba que sea una foto y pasa a la tablet
// Sin sesión: clave al azar de 20 caracteres, 10 minutos, 5 fotos y un tope por IP.
export const dynamic = 'force-dynamic'

import { json, ID_VENTA } from '@/lib/ventaTienda/ruta'
import { revisarLimite, MENSAJE_TOPE } from '@/lib/limitePublico'
import { leerFotos, cambiarFotos } from '@/lib/db/fotosTienda'
import { validarFoto, estadoClave, pedirLugar, confirmarLugar, claveTemporal, MAX_FOTOS } from '@/lib/ventaTienda/foto'
import { cabecera } from '@/lib/r2'
import { urlSubidaTemporal, copiarTemporal, leerInicio, borrarTemporal } from '@/lib/r2Temporal'
import { registrarEvento } from '@/lib/eventos'

const MOTIVO = {
  404: 'No encontramos ese código. Escanea otra vez el que está en la tablet.',
  410: 'Ese código ya venció. Pide uno nuevo en la tablet.',
}

const ruta = (hacer) => async (req, { params }) => {
  try {
    const clave = String(params.clave || '')
    if (!(await revisarLimite({ req, accion: 'fotoTienda' })).ok) return json({ error: MENSAJE_TOPE }, 429)
    const fila = ID_VENTA.test(clave) ? await leerFotos(clave) : null
    const estado = estadoClave(fila)
    if (estado !== 200) return json({ error: MOTIVO[estado] }, estado)
    return await hacer(req, clave, fila)
  } catch (e) {
    console.error(`${req.method} /api/publico/foto:`, e)
    await registrarEvento({ fuente: 'otro', nivel: 'error', mensaje: `Foto desde el celular: falló ${req.method}: ${e.message}` })
    return json({ error: 'No pudimos pasar tu foto. Intenta de nuevo.' }, 500)
  }
}

export const GET = ruta(async (_req, _clave, fila) => json({ quedan: MAX_FOTOS - fila.archivos.length }))

export const POST = ruta(async (req, clave, fila) => {
  const body = await req.json().catch(() => null)
  if (body?.lista === undefined) {
    const v = validarFoto({ tipo: body?.tipo, bytes: body?.bytes })
    if (v.error) return json(v, 400)
    const r = await cambiarFotos(clave, (a) => pedirLugar(a, body.tipo))
    if (r.error) return json(r, 400)
    return json({ n: r.n, url: await urlSubidaTemporal(claveTemporal(clave, r.n), body) })
  }

  const foto = fila.archivos.find((a) => a.n === body.lista)
  if (!foto) return json({ error: 'No encontramos esa foto. Intenta de nuevo.' }, 400)
  if (!foto.lista) {
    const subida = claveTemporal(clave, foto.n), revisada = claveTemporal(clave, foto.n, true)
    const { existe, bytes } = await cabecera(subida)
    if (!existe) return json({ error: 'La foto no llegó completa. Intenta de nuevo.' }, 400)
    let v = validarFoto({ tipo: foto.tipo, bytes })
    try {
      if (!v.error) {
        // Se revisa la COPIA: la original se podría cambiar mientras su dirección de subida siga viva.
        await copiarTemporal(subida, revisada, foto.tipo)
        v = validarFoto({ tipo: foto.tipo, bytes: (await cabecera(revisada)).bytes, cabecera: await leerInicio(revisada, 32) })
        if (v.error) await borrarTemporal(revisada)
      }
    } finally { await borrarTemporal(subida) }   // pase o no, la que llegó ya no hace falta
    if (v.error) return json(v, 400)
    await cambiarFotos(clave, (a) => ({ archivos: confirmarLugar(a, foto.n) }))
  }
  return json({ quedan: MAX_FOTOS - fila.archivos.length })
})
