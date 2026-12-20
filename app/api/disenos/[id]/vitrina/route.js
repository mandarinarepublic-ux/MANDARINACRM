// «Exponer a web» de UN diseño. GET → { fila, bloqueo, aviso } · PUT → lo propone como candidato.
// ADMIN y DISEÑO. Proponer nunca publica: eso lo hace un ADMIN en /api/disenos/vitrina.
import { contextoDisenos, errorDisenos, falla } from '@/lib/disenosRuta'
import { puedeSubirBiblioteca } from '@/lib/disenos'
import { avisoDerechos, codigoWeb, leerPropuesta, motivoBloqueo } from '@/lib/vitrina'
import { disenoParaVitrina, filaVitrina, proponer } from '@/lib/db/vitrina'
import { borrarImagen, publicarIndice } from '@/lib/vitrinaPublicar'
import { registrarEvento } from '@/lib/eventos'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

async function preparar(params) {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return { res: ctx.res }
  if (!puedeSubirBiblioteca(ctx.usuario)) return { res: falla('Solo Diseño y Administración pueden exponer diseños', 403) }
  const id = Number(params.id)
  if (!Number.isInteger(id) || id <= 0) return { res: falla('Diseño no válido', 400) }
  return { id, usuario: ctx.usuario }
}

export async function GET(_req, { params }) {
  const p = await preparar(params)
  if (p.res) return p.res
  try {
    const [diseno, fila] = await Promise.all([disenoParaVitrina(p.id), filaVitrina(p.id)])
    if (fila) delete fila.diseno
    return Response.json({ fila, bloqueo: motivoBloqueo(diseno), aviso: avisoDerechos(diseno) })
  } catch (e) { return errorDisenos('GET /api/disenos/[id]/vitrina', e) }
}

export async function PUT(req, { params }) {
  const p = await preparar(params)
  if (p.res) return p.res
  try {
    const [diseno, fila] = await Promise.all([disenoParaVitrina(p.id), filaVitrina(p.id)])
    const bloqueo = motivoBloqueo(diseno)
    if (bloqueo) return falla(bloqueo, 403)
    const r = leerPropuesta(await req.json().catch(() => ({})), { conImagen: !!fila })
    if (!r.ok) return falla(r.error, 400)
    const quien = String(p.usuario.NOMBRE || p.usuario.USUARIO_ID)
    const version = await proponer(p.id, r.datos, quien)
    // Si ya estaba en la web, sale hasta que un ADMIN apruebe el cambio.
    if (fila?.estado === 'APROBADO') { await publicarIndice(); await borrarImagen(p.id) }
    await registrarEvento({ fuente: 'disenos', nivel: 'ok', mensaje: `Vitrina web: ${quien} propuso «${r.datos.nombre}» (${codigoWeb(p.id, r.datos.tecnica)})`, detalle: { id: p.id } })
    return Response.json({ ok: true, version })
  } catch (e) { return errorDisenos('PUT /api/disenos/[id]/vitrina', e, { id: p.id }) }
}
