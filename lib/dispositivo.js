// ¿La petición o el navegador es un CELULAR / tablet? Las descargas de diseños
// (biblioteca y producción) solo se permiten desde la computadora (4-dic-2026).
// ⚠️ Es una barrera, no una caja fuerte: el modo «versión de escritorio» del
// navegador del celular se hace pasar por computadora.
const UA_MOVIL = /Android|iPhone|iPad|iPod|Mobile|Windows Phone|webOS|BlackBerry|Opera Mini|IEMobile/i

/** Lado servidor: con los headers de la petición. Sin user-agent → no se bloquea. */
export function esCelularPeticion(headers) {
  const get = (k) => (typeof headers?.get === 'function' ? headers.get(k) : headers?.[k]) || ''
  if (get('sec-ch-ua-mobile') === '?1') return true
  return UA_MOVIL.test(get('user-agent'))
}

/** Lado navegador. El iPad moderno dice «Macintosh»: se delata por la pantalla táctil. */
export function esCelularNavegador(nav = typeof navigator !== 'undefined' ? navigator : null) {
  if (!nav) return false
  if (nav.userAgentData?.mobile) return true
  if (UA_MOVIL.test(nav.userAgent || '')) return true
  return /Macintosh/.test(nav.userAgent || '') && (nav.maxTouchPoints || 0) > 1
}

export const MENSAJE_SOLO_COMPUTADORA = 'Los diseños solo se descargan desde la computadora.'
