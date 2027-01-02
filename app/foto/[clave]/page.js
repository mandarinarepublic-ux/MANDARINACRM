// Página PÚBLICA: el cliente escanea el QR de la tablet y le pasa sus fotos.
// Lo que la protege vive en /api/publico/foto.
export const dynamic = 'force-dynamic'

import FotoCelular from '@/components/mandi/FotoCelular'

export const metadata = { title: 'Tu foto para Mandarina', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default function Page({ params }) {
  return <FotoCelular clave={String(params.clave)} />
}
