// POST /api/mandi/venta/retomar { codigo } → la compra a medias, con precios y existencias de ahora
export const dynamic = 'force-dynamic'

import { rutaTablet, json } from '@/lib/ventaTienda/ruta'
import { revisarLimite, MENSAJE_TOPE } from '@/lib/limitePublico'
import { usarCodigo, abrirCarrito } from '@/lib/ventaTienda/retomar'
import { paraTablet } from '@/lib/ventaTienda/carrito'

export const POST = rutaTablet('/api/mandi/venta/retomar', async (req) => {
  if (!(await revisarLimite({ req, accion: 'compraCodigo' })).ok) return json({ error: MENSAJE_TOPE }, 429)
  const body = await req.json().catch(() => null)
  const v = await usarCodigo(String(body?.codigo ?? '').replace(/\D/g, ''))
  if (!v) return json({ error: 'Ese código no sirve o ya se usó. Pídele otro a Jackeline.' }, 404)
  const vista = await abrirCarrito(v)
  if (!vista.compra) return json({ error: 'Ya no queda nada de esa compra. Puedes armar una nueva.' }, 409)
  return json({ retoma: paraTablet(v, vista) })
})
