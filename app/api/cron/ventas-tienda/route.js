// Cada minuto (vercel.json): lo que una compra de la tienda dejó a medias. WhatsApp que no
// salió, aviso a Rodrigo a los 5 minutos, y factura, Telegram o Meta de una venta pagada.
// También el cierre del día y el mensaje de la compra que quedó a medias.
// Cada cosa se reclama en la base, hasta 3 veces: dos pasadas a la vez no mandan doble.
export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { ventasPorRepasar } from '@/lib/db/ventasTienda'
import { toca } from '@/lib/ventaTienda/mensajes'
import { avisarVip } from '@/lib/ventaTienda/enviar'
import { enviarFormaDePago, revisarTarjetas } from '@/lib/ventaTienda/cobro'
import { avisosDeVenta } from '@/lib/ventaTienda/confirmar'
import { avisarCarritos, cerrarElDia } from '@/lib/ventaTienda/retomar'
import { fotosViejas, olvidarFotos } from '@/lib/db/fotosTienda'
import { claveTemporal } from '@/lib/ventaTienda/foto'
import { borrarTemporal } from '@/lib/r2Temporal'
import { registrarEvento } from '@/lib/eventos'

function autorizado(req) {
  const secreto = String(process.env.CRON_SECRET || '').replace(/[^\x21-\x7E]/g, '')
  if (!secreto) return process.env.VERCEL_ENV !== 'production'
  return req.headers.get('authorization') === `Bearer ${secreto}`
}

const HACER = {
  mensaje: (v) => enviarFormaDePago(v),
  vip: (v) => avisarVip(v, { quien: 'el CRM, a los 5 minutos' }),
  avisos: (v) => avisosDeVenta(v.id),
}

/** Una vez por hora: las fotos que pasaron del celular a la tablet hace más de un día. Solo tienda-temporal/. */
async function borrarFotosViejas() {
  if (new Date().getUTCMinutes() !== 17) return []
  const r = []
  try {
    for (const { clave, archivos } of await fotosViejas()) {
      for (const { n } of archivos) await Promise.all([borrarTemporal(claveTemporal(clave, n)), borrarTemporal(claveTemporal(clave, n, true))])
      await olvidarFotos(clave)
      r.push(`fotos ${clave.slice(0, 4)}: borradas`)
    }
  } catch (e) {
    await registrarEvento({ fuente: 'otro', nivel: 'aviso', mensaje: `Fotos de la tienda: no se pudieron borrar las de ayer: ${e.message}` })
  }
  return r
}

export async function GET(req) {
  if (!autorizado(req)) return Response.json({ error: 'no autorizado' }, { status: 401 })
  try {
    const hechas = await revisarTarjetas()   // primero: una que ya pagó no necesita más mensajes
    for (const v of await ventasPorRepasar()) {
      for (const que of toca(v)) {
        await HACER[que](v)
        hechas.push(`${v.pedido_id}: ${que}`)
      }
    }
    hechas.push(...await cerrarElDia(), ...await avisarCarritos(), ...await borrarFotosViejas())
    return Response.json({ ok: true, hechas })
  } catch (e) {
    await registrarEvento({ fuente: 'otro', nivel: 'error', mensaje: `cron ventas-tienda: ${e.message}` })
    return Response.json({ ok: false, error: e.message }, { status: 500 })
  }
}
