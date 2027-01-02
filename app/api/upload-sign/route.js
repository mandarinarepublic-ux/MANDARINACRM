export const dynamic = 'force-dynamic'

import { firmarSubida } from '@/lib/firmaCloudinary'

// Devuelve una FIRMA para que el navegador suba el archivo DIRECTO a Cloudinary,
// sin pasar por esta función serverless (así se evita el límite de ~4.5 MB de
// Vercel con archivos de diseño pesados: AI/PSD/PDF). Solo viaja JSON pequeño;
// el API secret nunca sale del servidor.
export async function POST(req) {
  try {
    const { tipo = 'diseno', filename = '' } = await req.json().catch(() => ({}))
    const firma = firmarSubida({ tipo, filename })
    if (!firma) return Response.json({ error: 'Cloudinary no configurado' }, { status: 500 })
    return Response.json(firma)
  } catch (e) {
    console.error('upload-sign error:', e)
    return Response.json({ error: e.message }, { status: 500 })
  }
}
