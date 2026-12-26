import qrcode from 'qrcode-generator'

/** QR como imagen `data:` (GIF). Se arma aquí mismo: ningún servicio externo ve la dirección del cliente. */
export function qrDataUrl(texto) {
  const q = qrcode(0, 'M')
  q.addData(texto)
  q.make()
  return q.createDataURL(6, 6)
}
