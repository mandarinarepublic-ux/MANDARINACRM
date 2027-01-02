// Los números de sticker de la tienda. Mirar: cualquiera con sesión. Registrar,
// corregir o dar de baja: la responsable de la caja y ADMIN.
import { usuarioDeSesion } from '@/lib/auth'
import { quienInventaria } from '@/lib/quienInventaria'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { toProductoPublico } from '@/lib/db/sucursal'
import { prendaDeSucursal, buscarUnidad, unidadesDePrenda, registrarPrenda, corregirNumero, bajaUnidad, cambiarUnidad } from '@/lib/db/unidades'
import { leerNumero, leerNumeros, verNumero, conLetra, rechazoAlPoner } from '@/lib/sticker'

export const dynamic = 'force-dynamic'

const no = (error, status = 400) => Response.json({ error }, { status })

function falla(ruta, e) {
  console.error(`${ruta} unidades:`, e)
  // P0001 = lo que la base explica en palabras («El sticker 147 ya está usado»).
  if (e?.code === 'P0001') return no(conLetra(e.message), 409)
  return no('No se pudo guardar. Vuelve a intentar.', 500)
}

// ?numero=147 → { unidad, producto } · ?prenda=ID → { unidades } · sin nada → { puede }
export async function GET(req) {
  try {
    const auth = await usuarioDeSesion()
    if (!auth.ok) return no(auth.error, auth.status)
    const { searchParams } = new URL(req.url)
    if (searchParams.has('numero')) {
      const numero = leerNumero(searchParams.get('numero'))
      const fila = numero && await buscarUnidad(numero)
      if (!fila) return Response.json({ unidad: null })
      const { sucursal, ...unidad } = fila
      return Response.json({ unidad, producto: toProductoPublico(sucursal) })
    }
    const prenda = searchParams.get('prenda')
    if (prenda) return Response.json({ unidades: await unidadesDePrenda(prenda) })
    return Response.json({ puede: (await quienInventaria()).ok })
  } catch (e) {
    console.error('GET unidades:', e)
    return no('No se pudo leer el inventario.', 500)
  }
}

// «Llegó una prenda» ({ nueva:true, id, nombre, … , numeros }) sumar iguales ({ id, numeros }), o
// ponerle stickers a una prenda que iba por cantidad ({ poner:true, id, numeros, confirma }).
export async function POST(req) {
  try {
    const quien = await quienInventaria()
    if (!quien.ok) return no(quien.error, quien.status)
    const b = await req.json()
    const { numeros, error } = leerNumeros(b.numeros)
    if (error) return no(error)
    if (!/^SUC-[\w-]{6,60}$/.test(b.id || '')) return no('Falta la prenda.')

    let prenda = { id: b.id }
    if (b.nueva) {
      const precio = Number(b.precio)
      if (!String(b.nombre || '').trim()) return no('Falta el nombre de la prenda.')
      if (!String(b.talla || '').trim()) return no('Falta la talla.')
      if (!(precio > 0 && precio < 1000)) return no('Falta el precio.')
      if (!['Mandarina', 'Indstore'].includes(b.tienda)) return no('Falta la tienda.')
      let foto_url = String(b.foto_url || '')
      if (String(b.foto_base64 || '').startsWith('data:image/')) {
        foto_url = (await uploadToCloudinary(b.foto_base64, `sucursal_${Date.now()}`, 'sucursal')).url
      }
      if (!foto_url.startsWith('https://')) return no('Falta la foto de la prenda.')
      prenda = { id: b.id, nombre: b.nombre, tienda: b.tienda, talla: b.talla, color: b.color || '', precio, foto_url }
    }

    // Sumar iguales es solo para las que ya van por número: en una contada a mano, el conteo pisaría su stock.
    else if (b.poner) {
      const fila = await prendaDeSucursal(b.id)
      const rechazo = rechazoAlPoner(fila, numeros.length, b.confirma)
      if (rechazo) return Response.json({ error: rechazo, stock: fila?.stock }, { status: 409 })
    }
    else if (!(await prendaDeSucursal(b.id))?.con_sticker) return no('Esta prenda todavía no tiene stickers. Regístrala con «Llegó una prenda».', 409)

    const r = await registrarPrenda(prenda, numeros, quien.nombre)
    if (r.ok) return Response.json({ ok: true, id: r.id, numeros })
    // Se guardó pero la respuesta no llegó y volvieron a tocar Guardar: ya está hecho.
    if ((b.nueva || b.poner) && r.repetidos.length === numeros.length) {
      const dueños = await Promise.all(numeros.map(buscarUnidad))
      if (dueños.every((u) => u?.sucursal?.id === b.id)) return Response.json({ ok: true, id: b.id, numeros })
    }
    const x = r.repetidos[0]
    return Response.json({
      error: `El ${verNumero(x.numero)} ya lo tiene ${x.nombre} talla ${x.talla}. Revisa el sticker.`,
      repetidos: r.repetidos.map((y) => y.numero),
    }, { status: 409 })
  } catch (e) {
    return falla('POST', e)
  }
}

// { accion:'corregir', numero, nuevo } · { accion:'baja', numero, motivo } · { accion:'cambiar', numero, nuevo }
export async function PATCH(req) {
  try {
    const quien = await quienInventaria()
    if (!quien.ok) return no(quien.error, quien.status)
    const b = await req.json()
    const numero = leerNumero(b.numero)
    if (!numero) return no('Falta el número del sticker.')
    if (b.accion === 'baja') await bajaUnidad(numero, String(b.motivo || '').slice(0, 200), quien.nombre)
    else if (b.accion === 'corregir' || b.accion === 'cambiar') {
      const nuevo = leerNumero(b.nuevo)
      if (!nuevo) return no('Falta el número correcto.')
      await (b.accion === 'corregir' ? corregirNumero : cambiarUnidad)(numero, nuevo, quien.nombre)
    } else return no('Acción inválida.')
    return Response.json({ ok: true })
  } catch (e) {
    return falla('PATCH', e)
  }
}
