// GET /api/mandi/venta/catalogo            → { ajustes, hoy, modelos }
//     …?modelo=MANDARINA:123               → { modelo } con tallas y precio de Shopify, en vivo
//     …?numero=0147                        → { prenda } la del sticker, si está disponible
export const dynamic = 'force-dynamic'

import { rutaTablet, json } from '@/lib/ventaTienda/ruta'
import { prendasDeHoy, modelosDe } from '@/lib/ventaTienda/catalogo'
import { abrirModelo } from '@/lib/ventaTienda/cotizar'
import { listSucursal } from '@/lib/db/sucursal'
import { listProductosShopify } from '@/lib/db/productosShopify'
import { buscarUnidad } from '@/lib/db/unidades'
import { leerNumero } from '@/lib/sticker'

export const GET = rutaTablet('/api/mandi/venta/catalogo', async (req, { ajustes }) => {
  if (!ajustes.venta) return json({ ajustes, hoy: [], modelos: [] })
  const q = new URL(req.url).searchParams

  if (q.has('modelo')) {
    if (!/^(MANDARINA|INDSTORE):\d{5,20}$/.test(q.get('modelo'))) return json({ error: 'Modelo inválido' }, 400)
    const modelo = await abrirModelo(q.get('modelo'))
    return modelo ? json({ modelo }) : json({ error: 'Ese modelo ya no está disponible.' }, 404)
  }

  if (q.has('numero')) {
    const numero = leerNumero(q.get('numero'))
    if (!numero) return json({ error: 'Escribe el número del sticker, por ejemplo T-0147.' }, 400)
    const u = await buscarUnidad(numero)
    const ficha = u?.estado === 'DISPONIBLE' && prendasDeHoy(await listSucursal()).find((f) => f.tallas.some((t) => t.clave === u.sucursal?.id))
    if (!ficha) return json({ error: 'Ese número no está disponible. Revísalo o pídele ayuda a la persona de la tienda.' }, 404)
    return json({ prenda: { ...ficha, numero, tallas: ficha.tallas.filter((t) => t.clave === u.sucursal.id) } })
  }

  // Por tienda: juntas pasan de las 1000 filas que devuelve Supabase.
  const [filas, man, ind] = await Promise.all([
    listSucursal(), listProductosShopify({ tienda: 'MANDARINA' }), listProductosShopify({ tienda: 'INDSTORE' }),
  ])
  return json({ ajustes, hoy: prendasDeHoy(filas), modelos: modelosDe([...man, ...ind]) })
}, { apagada: true })
