import { randomUUID } from 'node:crypto'
import { leerDiseno, envioDiseno, origenPermitido, MAX_POR_DIA } from '@/lib/disenoWeb'
import { enviadosHoy, crearDisenoWeb, actualizarDisenoWeb } from '@/lib/db/disenosWeb'
import { revisarLimite, MENSAJE_TOPE } from '@/lib/limitePublico'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { ultimoEntrante } from '@/lib/inbox-supabase'
import { canalDeTienda } from '@/lib/pedidoWebPendiente'
import { enviarPorInbox } from '@/lib/avisarCompraWeb'
import { registrarEvento } from '@/lib/eventos'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// ── «Personaliza»: el cliente comparte o descarga su diseño (pública) ───────
// POST { celular, accion, ofertas, imagen, prenda, color, … } → { ok, enviado }
// Guarda el contacto (crm.disenos_web) y le manda la imagen por WhatsApp.
// Se defiende sola: tope por IP, por celular (hora y día) y total por hora, solo
// números de Ecuador, y el mensaje no lleva nada escrito por quien llama.
// El origen NO es un candado (se falsifica fuera del navegador). Nadie comprueba
// que el celular sea de quien lo escribe: por eso los topes son bajos.

const TIENDA = 'MANDARINA'
const cors = (req) => {
  const o = origenPermitido(req.headers.get('origin'))
  return o ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : null
}

export function OPTIONS(req) {
  const h = cors(req)
  return new Response(null, { status: h ? 204 : 403, headers: h || {} })
}

export async function POST(req) {
  const headers = cors(req)
  if (!headers) return Response.json({ ok: false, error: 'Origen no permitido' }, { status: 403 })
  const no = (error, status) => Response.json({ ok: false, error }, { status, headers })
  const fallo = (m, detalle) => registrarEvento({ fuente: 'otro', nivel: 'aviso', mensaje: m, detalle }).catch(() => {})

  try {
    const r = leerDiseno(await req.json().catch(() => ({})))
    if (!r.ok) return no(r.error, 400)
    const { datos, imagen } = r
    if (!(await revisarLimite({ req, accion: 'diseno', checkoutId: datos.celular })).ok) return no(MENSAJE_TOPE, 429)
    if (!(await revisarLimite({ req, accion: 'disenoTotal', checkoutId: 'todos' })).ok) {
      await fallo('Personaliza: se llegó al tope de 60 diseños por hora; revisar si es abuso')
      return no(MENSAJE_TOPE, 429)
    }
    if ((await enviadosHoy(datos.celular)) >= MAX_POR_DIA) {
      return no('Ya te mandamos varios diseños hoy a ese número. Escríbenos por WhatsApp si necesitas otro.', 429)
    }

    // El contacto primero: es lo que no se puede perder.
    const id = await crearDisenoWeb(datos)
    let imagenUrl
    try {
      imagenUrl = (await uploadToCloudinary(imagen, `diseno_${id}_${randomUUID().slice(0, 8)}.jpg`, 'mandarina-pro/disenos-web')).url
      await actualizarDisenoWeb(id, { imagen_url: imagenUrl })
    } catch (e) {
      await actualizarDisenoWeb(id, { wa_estado: 'NO_ENVIADO', wa_detalle: `foto: ${e.message}`.slice(0, 300) }).catch(() => {})
      await fallo(`Personaliza: no se guardó la imagen del diseño ${id}: ${e.message}`, { id })
      return Response.json({ ok: true, enviado: false }, { headers })
    }

    const ultimo = await ultimoEntrante(TIENDA, datos.celular)
    const { via, body } = envioDiseno({ datos, imagenUrl, ultimo, canal: canalDeTienda(TIENDA) })
    const e = await enviarPorInbox(TIENDA, body)
    await actualizarDisenoWeb(id, { wa_estado: e.ok ? 'ENVIADO' : 'NO_ENVIADO', wa_via: via, wa_detalle: e.ok ? e.wamid : String(e.error || '').slice(0, 300) })
      .catch((x) => console.error('[/api/publico/diseno] estado:', x.message))
    if (!e.ok) await fallo(`Personaliza: el diseño ${id} no salió por WhatsApp (${via}): ${e.error}`, { id })
    return Response.json({ ok: true, enviado: !!e.ok }, { headers })
  } catch (e) {
    console.error('[/api/publico/diseno]', e.message)
    await fallo(`Personaliza: falló el envío del diseño: ${e.message}`)
    return no('No pudimos enviártelo por WhatsApp. Intenta otra vez en un momento.', 500)
  }
}
