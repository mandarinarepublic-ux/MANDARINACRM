// Lo común de /api/orquestador: solo ADMIN y DISEÑO, con la identidad de la cookie firmada.
import { contextoDisenos, falla, MD5_RE } from '@/lib/disenosRuta'
import { limpiarMarcas, MAX_PRENDAS, PIEZAS, puedeOrquestar } from '@/lib/orquestador'

export async function contextoOrquestador() {
  const ctx = await contextoDisenos()
  if (!ctx.ok) return ctx
  if (!puedeOrquestar(ctx.usuario.ROL)) return { ok: false, res: falla('Solo ADMIN y DISEÑO usan el Orquestador', 403) }
  return ctx
}

const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

/** Se queda solo con los campos conocidos de cada producto (lo demás no entra a la base). */
function limpiarProductos(lista) {
  return (Array.isArray(lista) ? lista : []).slice(0, 100).map((p) => {
    const artes = {}
    for (const m of limpiarMarcas(Object.keys(p?.artes || {}))) {
      const id = Number(p.artes[m]?.id)
      if (Number.isInteger(id) && id > 0) artes[m] = { id, nombre: texto(p.artes[m].nombre, 255), ...(MD5_RE.test(p.artes[m].md5) ? { md5: p.artes[m].md5 } : {}) }
    }
    const disenoId = Number(p?.disenoId)
    return {
      disenoId: Number.isInteger(disenoId) && disenoId > 0 ? disenoId : null,
      nombre: texto(p?.nombre, 80),
      nota: texto(p?.nota, 40),
      piezas: PIEZAS.filter((k) => p?.piezas?.includes?.(k)),
      tallas: Object.fromEntries(Object.entries(p?.tallas || {}).slice(0, 60).map(([t, n]) => [texto(t, 30), texto(n, 6)])),
      artes,
    }
  })
}

/** Campos guardables de un proyecto a partir del cuerpo. Devuelve { error } o { campos }. */
export function camposProyecto(body) {
  const campos = {}
  if (body.nombre !== undefined) {
    campos.nombre = texto(body.nombre, 80)
    if (!campos.nombre) return { error: 'Ponle un nombre al proyecto' }
  }
  if (body.productos !== undefined) campos.productos = limpiarProductos(body.productos)
  if (body.acomodo !== undefined) {
    if (body.acomodo === null) Object.assign(campos, { acomodo: null, medidas: null, cm: null, mesas_listas: [] })
    else {
      const mesas = body.acomodo?.mesas
      if (!Array.isArray(mesas) || !mesas.length || mesas.length > MAX_PRENDAS || !Array.isArray(body.medidas)) return { error: 'El acomodo no es válido' }
      const cm = mesas.reduce((s, m) => s + Number(m?.largo), 0)
      if (!(cm > 0)) return { error: 'El acomodo no es válido' }
      Object.assign(campos, { acomodo: { mesas, cm }, medidas: body.medidas.slice(0, 200), cm, mesas_listas: [] })
    }
  }
  if (body.mesas_listas !== undefined) {
    campos.mesas_listas = [...new Set((Array.isArray(body.mesas_listas) ? body.mesas_listas : []).map(Number))]
      .filter((n) => Number.isInteger(n) && n >= 0 && n < MAX_PRENDAS)
  }
  if (body.eliminado === true) campos.eliminado = true
  return { campos }
}
