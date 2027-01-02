// lib/ventaTienda/estados.js — reglas de la venta de la tablet que no tocan la base. Puro.
import { ESTADOS_QUE_EXIGEN_PAGO } from '../transferenciaTienda.js'
import { AREA_ENTREGA_TIENDA } from '../estadoInicialPedido.js'
import { fechaEntregaPedido } from '../plazoEntrega.js'
import { hoyEcuador } from '../parseFecha.js'
import { areaWeb } from '../areaAutomatica.js'
import { unirImagenes } from '../imagenesDetalle.js'
import { PRENDAS, areaDeDiseno, notaMascota } from './personalizado.js'

// Siempre Mandarina, aunque lleve algo de IND (decisión de Rodrigo).
export const TIENDA_VENTA = 'MANDARINA'

const PASOS = {
  ESPERA_PAGO: ['PAGADA', 'CARRITO', 'CERRADA'],
  CARRITO: ['RETOMADA', 'CERRADA'],
}
export const puedePasar = (de, a) => Boolean(PASOS[de]?.includes(a))

/** ¿Se lleva todo hoy? (nada que hacer en el taller) */
export const todoDeHoy = (compra) =>
  Boolean(compra?.lineas?.length) && compra.lineas.every((l) => l.origen === 'SUCURSAL')

/** La fecha corre desde que se PAGA: hoy si no hay nada que hacer; si no, la regla de siempre. */
export const entregaDeVenta = (compra, hoy = hoyEcuador()) => (todoDeHoy(compra) ? hoy : fechaEntregaPedido(hoy))

/** Las líneas de la compra, como las espera createItem (precios en dólares). */
export function itemsDeVenta(compra) {
  return compra.lineas.map((l) => {
    const hoy = l.origen === 'SUCURSAL'
    return {
      tiendaId: TIENDA_VENTA,
      productoNombre: l.nombre,
      detalle: l.detalle || '',
      color: l.color || '',
      talla: l.talla || '',
      cantidad: l.cantidad,
      precioUnit: l.unitarioC / 100,
      subtotal: l.subtotalC / 100,
      area: hoy ? AREA_ENTREGA_TIENDA : areaWeb(l.nombre),
      subestado: hoy ? 'ENTREGADO_TIENDA' : 'SOLICITADO',
      fotoPecho: l.foto || '',
      shopifyVariantId: l.variantId || '',
      // Igual que Nueva Venta: el área según la técnica, una foto por lado y las imágenes originales.
      ...(l.origen === 'PERSONALIZADO' && {
        productoNombre: PRENDAS[l.prenda].tipo, esPersonalizado: true, area: areaDeDiseno(l.diseno),
        detalle: unirImagenes([notaMascota(l.diseno), l.detalle].filter(Boolean).join('\n'), l.originales),
        fotoPecho: l.fotos?.fotoPecho || '', fotoEspalda: l.fotos?.fotoEspalda || '', fotoMangaD: l.fotos?.fotoMangaD || '', fotoMangaI: l.fotos?.fotoMangaI || '',
      }),
    }
  })
}

// De Una llega al banco como transferencia, y es el tipo que conocen las pantallas.
const TIPOS = { EFECTIVO: 'EFECTIVO', TRANSFERENCIA: 'TRANSFERENCIA', DEUNA: 'TRANSFERENCIA', TARJETA: 'TARJETA' }
export function tipoDePago(forma) {
  if (!Object.hasOwn(TIPOS, forma)) throw new Error(`Forma de pago desconocida: ${forma}`)
  return TIPOS[forma]
}

/** Compra de la tablet sin pagar: su pago y su estado se mueven en una sola parte. Texto para la pantalla, o null. */
export const sinPagarEnTienda = (pedido) => (pedido?.TIENDA_SIN_PAGAR === 'TRUE'
  ? 'Esta compra de la tablet todavía no está pagada. El pago se confirma en «Compras de la tienda», no desde aquí.' : null)

/** ¿Este cambio de PATCH /api/pedidos/:id toca la plata, la producción o el despacho del pedido? */
export const mueveElPago = (body) => Boolean(body.nuevoPago || body.GUIA_NUMERO || ESTADOS_QUE_EXIGEN_PAGO.has(body.ESTADO_PEDIDO)
  || ['MONTO_TOTAL', 'MONTO_ABONADO', 'MONTO_PENDIENTE', 'ESTADO_PAGO'].some((k) => body[k] !== undefined))
