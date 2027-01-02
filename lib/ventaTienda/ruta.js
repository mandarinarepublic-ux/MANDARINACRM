// lib/ventaTienda/ruta.js — lo común de las rutas de compra de la tablet.
import { createHash } from 'node:crypto'
import { usuarioTienda, requireAdmin } from '../auth'
import { quienLlevaTienda } from '../quienInventaria'
import { leerAjustes, leerVenta, claveLoopValida } from '../db/ventasTienda'
import { registrarEvento } from '../eventos'
import { contextoDeError } from '../detalle-evento'

export const json = (datos, status = 200) => Response.json(datos, { status, headers: { 'Cache-Control': 'no-store' } })

/** Solo la tablet. `apagada: true` deja pasar aunque la venta esté apagada. */
export const rutaTablet = (ruta, hacer, { apagada = false } = {}) => async (req, ctx) => {
  let usuario = null
  try {
    const auth = await usuarioTienda()
    if (!auth.ok) return json({ error: auth.error }, auth.status)
    usuario = auth.usuario
    const ajustes = await leerAjustes()
    if (!ajustes.venta && !apagada) return json({ error: 'La compra en la tablet no está disponible ahora. Pídele ayuda a la persona de la tienda.' }, 403)
    return await hacer(req, { ajustes, params: ctx?.params })
  } catch (e) {
    console.error(`${req.method} ${ruta}:`, e)
    await registrarEvento({
      fuente: 'otro', nivel: 'error', mensaje: `Compra en la tablet: falló ${req.method} ${ruta}: ${e.message}`,
      detalle: contextoDeError({ error: e, ruta, usuario }),
    })
    return json({ error: 'No pudimos seguir ahora. Intenta de nuevo en un momento.' }, 500)
  }
}

/** El otro lado del mostrador: la responsable de la caja y ADMIN. */
export const rutaMostrador = (ruta, hacer) => async (req, ctx) => {
  let usuario = null
  try {
    const auth = await quienLlevaTienda()
    if (!auth.ok) return json({ error: auth.error }, auth.status)
    usuario = auth.usuario
    return await hacer(req, { usuario, params: ctx?.params })
  } catch (e) {
    console.error(`${req.method} ${ruta}:`, e)
    // P0001 = lo que la base explica en palabras («El sticker 147 no está disponible»).
    if (e?.code === 'P0001') return json({ error: e.message }, 409)
    await registrarEvento({
      fuente: 'otro', nivel: 'error', mensaje: `Compras de la tienda: falló ${req.method} ${ruta}: ${e.message}`,
      detalle: contextoDeError({ error: e, ruta, usuario }),
    })
    return json({ error: 'No se pudo terminar. Vuelve a intentar.' }, 500)
  }
}

/**
 * El Loop del inbox, con SU clave (Bearer): la base guarda solo el sha256 y esa clave no abre
 * nada más del CRM. También un ADMIN con su sesión. CRM_API_TOKEN aquí no sirve.
 */
export const rutaLoop = (ruta, hacer) => async (req) => {
  try {
    const clave = (req.headers.get('authorization') || '').match(/^Bearer ([0-9a-f]{64})$/)?.[1]
    let quien = clave && await claveLoopValida(createHash('sha256').update(clave).digest('hex')) ? 'Loop' : null
    if (!quien) {
      const auth = await requireAdmin(req)
      if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status)
      quien = auth.usuario.NOMBRE
    }
    return await hacer(req, { quien })
  } catch (e) {
    // Un error NO es «no hay compras»: quien pregunta tiene que saber que no se pudo mirar.
    console.error(`${req.method} ${ruta}:`, e)
    await registrarEvento({ fuente: 'otro', nivel: 'error', mensaje: `Compra en tienda, el Loop: falló ${req.method} ${ruta}: ${e.message}` })
    return json({ ok: false, error: 'No se pudo. Intenta de nuevo.' }, 500)
  }
}

export const ID_VENTA = /^[a-z0-9]{20}$/
const HORAS = 12

/** La venta, si es de hoy. Su id lo inventó la tablet al azar: solo ella lo sabe. */
export async function ventaDeTablet(id) {
  if (!ID_VENTA.test(String(id || ''))) return null
  const v = await leerVenta(id)
  return v && Date.now() - new Date(v.creada_en).getTime() < HORAS * 3600e3 ? v : null
}

/** «Ya no queda…» con lo que hay, para que la tablet marque la prenda. */
export const respuestaFaltan = (faltan) => json({
  error: 'Ya no queda esa prenda en la cantidad que elegiste. Revisa tu compra.',
  faltan: faltan.map(({ id, clave, hay, numeros }) => ({ clave: clave ?? id, hay, ...(numeros?.length && { numeros }) })),
}, 409)

/** Personalizado apagado (o recién apagado) y la compra trae uno. */
export const sinPersonalizado = ({ lineas }, ajustes) => (!ajustes.personalizado && lineas.some((l) => l.origen === 'PERSONALIZADO')
  ? json({ error: 'El personalizado no está disponible ahora. Quítalo de tu compra para seguir.' }, 403) : null)

const AJUSTE = { EFECTIVO: 'efectivo', TRANSFERENCIA: 'transferencia', DEUNA: 'deuna', TARJETA: 'tarjeta' }
export const formaPrendida = (forma, ajustes) => Object.hasOwn(AJUSTE, forma) && ajustes[AJUSTE[forma]] === true
