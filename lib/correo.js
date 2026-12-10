// lib/correo.js — envío de correo por SMTP de Zoho (9-dic-2026).
//
// Variables en Vercel (Production):
//   SMTP_USER   el buzón que envía (info@…). Es también el remitente.
//   SMTP_PASS   CONTRASEÑA DE APLICACIÓN de Zoho, NO la del buzón.
//   SMTP_HOST   opcional. Por defecto smtppro.zoho.com (cuentas de organización
//               con dominio propio). smtp.zoho.com es para cuentas personales.
//   SMTP_PORT   opcional, 465 (SSL).
//   SMTP_NOMBRE opcional, nombre que ve el cliente. Por defecto "Mandarina Republic".
//
// Solo dice "ok" si el servidor de Zoho ACEPTÓ el correo (devuelve messageId y
// el destinatario en `accepted`). Un "no lanzó" no basta.

import nodemailer from 'nodemailer'

export function correoConfigurado() {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS)
}

let transporte = null
function getTransporte() {
  if (transporte) return transporte
  const port = Number(process.env.SMTP_PORT || 465)
  transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtppro.zoho.com',
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    // Que una conexión colgada no se coma los 10 s de la función.
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
  })
  return transporte
}

/**
 * Manda un correo. Devuelve { ok, messageId } o { ok:false, error }. No lanza.
 * adjuntos: [{ filename, content (base64), contentType }]
 */
export async function enviarCorreo({ para, asunto, texto, html, adjuntos = [] }) {
  if (!correoConfigurado()) return { ok: false, error: 'falta configurar SMTP_USER / SMTP_PASS en el servidor' }
  try {
    const nombre = process.env.SMTP_NOMBRE || 'Mandarina Republic'
    const info = await getTransporte().sendMail({
      from: { name: nombre, address: process.env.SMTP_USER },
      to: para,
      subject: asunto,
      text: texto,
      html,
      attachments: adjuntos.map((a) => ({ ...a, encoding: 'base64' })),
    })
    const aceptado = (info?.accepted || []).map(String).map((s) => s.toLowerCase())
    if (!info?.messageId || !aceptado.includes(String(para).toLowerCase())) {
      return { ok: false, error: `Zoho no aceptó el correo (${(info?.rejected || []).join(', ') || info?.response || 'sin respuesta'})` }
    }
    return { ok: true, messageId: info.messageId }
  } catch (e) {
    // Si la contraseña cambió, el transporte guardado ya no sirve.
    transporte = null
    return { ok: false, error: e?.message || String(e) }
  }
}
