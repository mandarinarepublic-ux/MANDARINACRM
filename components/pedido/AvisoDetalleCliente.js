// El detalle de la prenda sale impreso en la hoja que recibe el cliente
// (WhatsApp, correo y PDF). Quien carga el pedido tiene que saberlo al escribir.
export default function AvisoDetalleCliente() {
  return (
    <p className="mt-1 text-xs text-yellow-300">
      👀 El cliente lee esto en su hoja. Escríbelo para él, sin notas internas.
    </p>
  )
}
