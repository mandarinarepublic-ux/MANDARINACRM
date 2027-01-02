// Página PÚBLICA: retomar desde el celular la compra que quedó a medias en la tienda.
// Lo que la protege vive en /api/publico/compra.
export const dynamic = 'force-dynamic'

import CompraCelular from '@/components/mandi/CompraCelular'

// El link es la llave de la compra: no se indexa ni se cuenta a otros sitios.
export const metadata = { title: 'Tu compra en Mandarina', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default function Page({ params }) {
  return <CompraCelular clave={String(params.clave)} />
}
