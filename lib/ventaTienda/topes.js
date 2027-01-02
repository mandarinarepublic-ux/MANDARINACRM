// lib/ventaTienda/topes.js — cuántas compras acepta la tablet sin que nadie pague. Puro.
// Cada una aparta prendas de verdad: sin tope, alguien jugando deja la tienda sin stock.
export const MAX_SIN_PAGAR_CELULAR = 5   // en el día
export const MAX_POR_HORA = 30
export const MAX_APARTADAS = 20          // prendas de la tienda en una sola compra

export function motivoTope({ porCelular, porHora }) {
  if (porCelular >= MAX_SIN_PAGAR_CELULAR) return 'Ese celular ya tiene varias compras sin pagar hoy. Pídele ayuda a la persona de la tienda.'
  if (porHora >= MAX_POR_HORA) return 'Hay muchas compras en este momento. Pídele ayuda a la persona de la tienda.'
  return null
}
