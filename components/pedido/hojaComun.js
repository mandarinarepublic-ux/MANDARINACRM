// Lo que comparten las tres hojas del pedido: la marca de cada tienda y la foto.

export const LOGO_MANDARINA = '/logos/logo_mandarina.png'
export const LOGO_INDSTORE  = '/logos/logo_indstore.png'

// `qr` es el del paquete: lleva utm_source=paquete para poder medir cuántas ventas
// salen de ahí. YAW no tiene tienda en línea: va sin cupón, sin QR y sin enlace.
const MARCAS = {
  MANDARINA: {
    nombre: 'MANDARINA REPUBLIC', logo: LOGO_MANDARINA, color: '#ff6b00', sobreColor: '#241205', oscuro: '#241205',
    suave: '#ffe3cc', fondoFoto: '#fbf3ec', raya: '#f1e4d8',
    cupon: 'MANDI', web: 'mandarinaec.com', seguimiento: 'mandarinaec.com/pedido',
    qr: 'https://www.mandarinaec.com/?coupon=MANDI&utm_source=paquete',
    retiro: 'Av. 6 de Diciembre y Mercurio, Quito.',
  },
  INDSTORE: {
    nombre: 'INDSTORE', logo: LOGO_INDSTORE, color: '#e91e8c', sobreColor: '#ffffff', oscuro: '#2a0a1c',
    suave: '#fde3f1', fondoFoto: '#fbeff6', raya: '#f3dfe9',
    cupon: 'INDLOVERS', web: 'indlovers.com', seguimiento: 'indlovers.com/pedido',
    qr: 'https://indlovers.com/discount/INDLOVERS?redirect=%2F%3Futm_source%3Dpaquete',
    retiro: '',
  },
  YAW: {
    nombre: 'YAW', logo: '', color: '#1a1a1a', sobreColor: '#ffffff', oscuro: '#1a1a1a',
    suave: '#eeeeee', fondoFoto: '#f5f5f5', raya: '#e5e5e5',
    cupon: '', web: '', seguimiento: '', qr: '', retiro: '',
  },
}

export const marcaDe = (tiendaId) => MARCAS[tiendaId] || MARCAS.INDSTORE

/**
 * Foto dentro de una hoja que se captura. Va como FONDO y no como <img> porque
 * html2canvas no conoce `object-fit`: estiraba las fotos verticales al cuadrado.
 * Se muestra ENTERA: recortada al centro le cortaba la capucha a los hoodies.
 */
export function FotoHoja({ url, lado, alto, style }) {
  return (
    <div role="img" aria-label="Foto de la prenda" style={{
      width:`${lado}px`, height:`${alto || lado}px`, boxSizing:'border-box', borderRadius:'8px', flex:'none',
      backgroundImage: url ? `url("${String(url).replace(/["\\\n]/g, encodeURIComponent)}")` : 'none',
      backgroundSize:'contain', backgroundPosition:'center', backgroundRepeat:'no-repeat', ...style,
    }} />
  )
}
