// lib/disenoWeb.js — El diseño de «Personaliza» que el cliente comparte o descarga
// (19-dic-2026): se guarda su celular y se le manda la imagen por WhatsApp.
// Puro: sin red, sin base, sin '@/'.

import { ventanaAbierta } from './compraWeb.js'

// Plantilla de Meta con la imagen en la cabecera. {{1}} = «Hoodie».
export const PLANTILLA_DISENO = 'diseno_personalizado'
export const MAX_IMAGEN = 2_500_000 // caracteres del data:… (≈1,8 MB)
// Cualquiera puede escribir el celular de otro: pocos envíos por número al día.
export const MAX_POR_DIA = 5

const ORIGENES = ['https://mandarinaec.com', 'https://www.mandarinaec.com']
export const origenPermitido = (o) => (ORIGENES.includes(String(o || '')) ? String(o) : '')

const corto = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n)

/** Celular de Ecuador → 593XXXXXXXXX. Solo Ecuador: cada envío cuesta. */
export function celularEC(v) {
  const d = String(v || '').replace(/\D/g, '').replace(/^00/, '')
  const m = d.match(/^(?:593|0)?(9\d{8})$/)
  return m ? `593${m[1]}` : ''
}

/** El cuerpo de la tienda → { ok, datos } | { ok:false, error }. */
export function leerDiseno(b) {
  const celular = celularEC(b?.celular)
  if (!celular) return { ok: false, error: 'Escribe un celular de Ecuador, por ejemplo 0991234567.' }
  const accion = b?.accion === 'compartir' ? 'compartir' : b?.accion === 'descargar' ? 'descargar' : ''
  if (!accion) return { ok: false, error: 'Solicitud no válida' }
  const imagen = String(b?.imagen || '')
  // El JPG empieza por FF D8 FF → «/9j/» en base64.
  if (imagen.length > MAX_IMAGEN || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(imagen)) {
    return { ok: false, error: 'No pudimos leer la imagen de tu diseño.' }
  }
  const total = Number(b?.total)
  const enlace = String(b?.enlace || '')
  return {
    ok: true,
    imagen,
    datos: {
      celular, accion,
      acepta_ofertas: b?.ofertas === true,
      prenda: corto(b?.prenda, 40) || null,
      color: corto(b?.color, 40) || null,
      talla: corto(b?.talla, 10) || null,
      total: Number.isFinite(total) && total > 0 && total < 1000 ? Math.round(total * 100) / 100 : null,
      disenos: corto(b?.disenos, 1500) || null,
      enlace: enlace.length <= 4000 && /^https:\/\/(www\.)?mandarinaec\.com\/pages\/[a-z-]+#d=[\w-]+$/.test(enlace) ? enlace : null,
    },
  }
}

// ☠️ La ruta es pública: lo que llega en `prenda` o `color` puede ser cualquier
// texto. Al mensaje solo entra una prenda de ESTA lista; el resto queda en la base.
export const PRENDAS = ['Hoodie', 'Buzo', 'Camiseta oversize', 'Camiseta corte normal']
export const nombreDiseno = (d) => (PRENDAS.includes(d?.prenda) ? d.prenda : 'Tu prenda')

export const textoDiseno = (d) =>
  `Hola 👋 Aquí tienes el diseño que armaste en mandarinaec.com: *${nombreDiseno(d)}*.\n\nSi quieres pedirlo o cambiarle algo, responde este mensaje y te ayudamos.`

/** El cuerpo para /api/saliente: foto si escribió hace menos de 24 h; si no, plantilla. */
export function envioDiseno({ datos, imagenUrl, ultimo, canal, ahora = Date.now() }) {
  const base = { Telefono: datos.celular, Canal: ultimo?.phoneId || canal }
  const texto = textoDiseno(datos)
  if (ventanaAbierta(ultimo, ahora)) return { via: 'foto', body: { ...base, ImagenURL: imagenUrl, Caption: texto } }
  return {
    via: 'plantilla',
    body: {
      ...base, Canal: canal, // la plantilla vive en la WABA del número principal
      TipoMensaje: 'template', TemplateName: PLANTILLA_DISENO, TemplateLang: 'es',
      TemplateHeaderImage: imagenUrl,
      TemplateBodyParams: JSON.stringify([nombreDiseno(datos)]),
      TemplatePreview: `${texto}\n🖼️ ${imagenUrl}`,
    },
  }
}
