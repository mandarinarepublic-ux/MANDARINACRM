import { uploadToCloudinary } from '@/lib/cloudinary'
import {
  listSucursal,
  createSucursalProducto,
  updateSucursalProducto,
  ajustarStock,
} from '@/lib/db/sucursal'
import { generateItemId } from '@/lib/db/detalle'
import { stickersDePedido } from '@/lib/db/unidades'
import { getPedidoById } from '@/lib/db/pedidos'
import { rechazoSiPedidoAjeno } from '@/lib/pedidoAjeno'
import { usuarioDeSesion } from '@/lib/auth'
import { quienInventaria } from '@/lib/quienInventaria'

export const dynamic = 'force-dynamic'

const HOJA = 'SUCURSAL'

// ─── GET — listar productos de sucursal ──────────────────────────────────────
// ?tienda=Mandarina | Indstore   (opcional)
// ?todos=true                    (incluye stock=0, solo para admin/catálogo)
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url)
    const tiendaFiltro = searchParams.get('tienda')
    const todos = searchParams.get('todos') === 'true'

    // Lectura vía repo (respeta DATA_BACKEND). listSucursal aplica el filtro por
    // tienda, el default activos+stock>0, y parsea numéricos (mismo shape de hoy).
    const productos = await listSucursal({ tienda: tiendaFiltro, todos })

    return Response.json({ productos })
  } catch (e) {
    console.error('GET sucursal error:', e)
    return Response.json({ error: e.message }, { status: 500 })
  }
}

// ─── POST — agregar producto nuevo ───────────────────────────────────────────
export async function POST(req) {
  try {
    // El precio de aquí es el que cobra la tablet de la tienda.
    const quien = await quienInventaria()
    if (!quien.ok) return Response.json({ error: quien.error }, { status: quien.status })
    const body = await req.json()
    const {
      nombre, tienda, talla, color,
      stock, precio, foto_url, foto_base64,
    } = body

    if (!nombre || !tienda || !stock) {
      return Response.json({ error: 'Faltan campos requeridos: nombre, tienda, stock' }, { status: 400 })
    }

    // Subir foto a Cloudinary si viene en base64
    let fotoFinal = foto_url || ''
    if (foto_base64 && foto_base64.startsWith('data:')) {
      const result = await uploadToCloudinary(foto_base64, `sucursal_${Date.now()}`, 'sucursal')
      fotoFinal = result.url
    }

    // dual-write: Sheets (append A-N idéntico) + Supabase (insert).
    const id = await createSucursalProducto({
      nombre, tienda, talla, color, stock, precio,
      foto_url: fotoFinal, usuario: quien.nombre,
    })

    return Response.json({ ok: true, id })
  } catch (e) {
    console.error('POST sucursal error:', e)
    return Response.json({ error: e.message }, { status: 500 })
  }
}

// ─── PATCH — editar producto o descontar stock ───────────────────────────────
export async function PATCH(req) {
  try {
    const body = await req.json()
    const { id, usuario, accion, cantidad, numeros, pedidoId, linea, itemId, ...campos } = body

    if (!id) return Response.json({ error: 'Falta id' }, { status: 400 })

    if (accion !== undefined && !['vender', 'despachar', 'cancelar'].includes(accion)) {
      return Response.json({ error: 'Acción inválida' }, { status: 400 })
    }
    if (accion === 'vender' || accion === 'despachar' || accion === 'cancelar') {
      // Ajuste de stock (dual-write). Corrige el bug del rowIndex+4: el repo
      // localiza la fila por readSheet+updateRow (misma convención de lectura).
      if (cantidad !== undefined && !(Number.isInteger(cantidad) && cantidad > 0)) {
        return Response.json({ error: 'Cantidad inválida' }, { status: 400 })
      }
      if (numeros !== undefined && !(Array.isArray(numeros) && numeros.length && numeros.every((n) => Number.isInteger(n) && n > 0))) {
        return Response.json({ error: 'Número de sticker inválido' }, { status: 400 })
      }
      // Quién lo hizo sale de la sesión; lo que diga el navegador vale solo para las máquinas.
      const auth = await usuarioDeSesion()
      if (!auth.ok && auth.status !== 401) return Response.json({ error: auth.error }, { status: auth.status })
      let autor = auth.ok ? auth.usuario.NOMBRE : usuario
      if (accion !== 'vender') {
        const quien = await quienInventaria()
        if (!quien.ok) return Response.json({ error: quien.error }, { status: quien.status })
        autor = quien.nombre
      }
      if ((numeros || itemId || linea !== undefined) && !pedidoId) return Response.json({ error: 'Falta el pedido del sticker' }, { status: 400 })
      // El número queda con la prenda en que salió: en Nueva Venta llega su puesto en el pedido.
      const item = itemId || (pedidoId && Number.isInteger(linea) ? generateItemId(pedidoId, linea) : undefined)
      if (pedidoId) {
        const pedido = await getPedidoById(String(pedidoId))
        if (!pedido) return Response.json({ error: 'Pedido no encontrado' }, { status: 404 })
        const ajeno = await rechazoSiPedidoAjeno(pedido)
        if (ajeno) return ajeno
        if (item && !pedido.items.some((i) => i.ITEM_ID === item)) return Response.json({ error: 'Esa prenda no es de este pedido' }, { status: 400 })
        if (numeros && accion !== 'vender') {
          const suyos = new Set(Object.values(await stickersDePedido(pedido.PEDIDO_ID)).flat())
          if (!numeros.every((n) => suyos.has(n))) return Response.json({ error: 'Ese sticker no salió en este pedido' }, { status: 409 })
        }
      }
      await ajustarStock(id, accion, autor, cantidad ?? numeros?.length ?? 1, {
        numeros,
        pedidoId,
        itemId: item,
      })
    } else {
      const quien = await quienInventaria()
      if (!quien.ok) return Response.json({ error: quien.error }, { status: quien.status })
      // Edición manual. La foto base64 se sube antes; el repo espera foto_url.
      if (campos.foto_base64 && campos.foto_base64.startsWith('data:')) {
        const result = await uploadToCloudinary(campos.foto_base64, `sucursal_${Date.now()}`, 'sucursal')
        campos.foto_url = result.url
      }
      await updateSucursalProducto(id, {
        nombre:   campos.nombre,
        tienda:   campos.tienda,
        talla:    campos.talla,
        color:    campos.color,
        stock:    campos.stock,
        precio:   campos.precio,
        foto_url: campos.foto_url,
      }, quien.nombre)
    }

    return Response.json({ ok: true })
  } catch (e) {
    console.error('PATCH sucursal error:', e)
    const msg = e.message || ''
    if (/sin stock/i.test(msg))    return Response.json({ error: msg }, { status: 400 })
    if (/no encontrado/i.test(msg)) return Response.json({ error: msg }, { status: 404 })
    return Response.json({ error: msg }, { status: 500 })
  }
}
