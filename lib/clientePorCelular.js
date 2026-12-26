// lib/clientePorCelular.js — Rellenar el pedido con el CELULAR, igual que con la
// cédula (25-dic-2026). Regla pura: la pantalla es app/dashboard/nuevo-pedido.

/**
 * Desde cuántas fichas un celular deja de identificar a alguien. Son los del
 * equipo, que se ponían cuando el cliente no daba el suyo: medido el 25-dic-2026,
 * uno estaba en 27 fichas. Con menos se muestra la lista y elige el vendedor (el
 * de Rodrigo está en 5). Es 10 porque /api/clientes devuelve 10 como máximo: con
 * 10 ya no se sabe si la lista está completa.
 * ☠️ No se listan los números: este repo es PÚBLICO.
 */
const FICHAS_DE_NUMERO_COMPARTIDO = 10

/** Últimos 9 dígitos: 0987654321, +593 98 765 4321 y 593987654321 son el mismo. */
export function claveCelular(v) {
  const d = String(v ?? '').replace(/\D/g, '')
  return d.length >= 9 ? d.slice(-9) : ''
}

export function celularSirveParaBuscar(v) {
  const c = claveCelular(v)
  return !!c && !/^(\d)\1+$/.test(c)
}

/** Lo pegado desde WhatsApp («+593 98 765 4321») queda como 0987654321. */
export function celularEscrito(v) {
  const s = String(v ?? '').replace(/[\s()-]/g, '')
  return /^\+?593\d{9}$/.test(s) ? `0${s.slice(-9)}` : s
}

const id = (v) => String(v ?? '').replace(/\s/g, '').toUpperCase()

/**
 * Las fichas que se pueden ofrecer para ese celular. Si ya hay una cédula
 * escrita, solo las de ESA cédula: el mismo teléfono lo usan familias enteras.
 */
export function fichasPorCelular(clientes, celular, cedulaEscrita = '') {
  if (!celularSirveParaBuscar(celular)) return []
  const c = claveCelular(celular)
  const ced = id(cedulaEscrita)
  const suyas = (clientes || []).filter(f => claveCelular(f?.CELULAR) === c)
  if (suyas.length >= FICHAS_DE_NUMERO_COMPARTIDO) return []
  return suyas.filter(f => !ced || id(f?.CEDULA) === ced)
}

/**
 * Por qué NO se ofreció ninguna ficha. Se dice siempre: el 25-dic-2026 no salía
 * nada y parecía que el relleno estaba dañado.
 */
export function motivoSinFicha(clientes, celular) {
  const c = claveCelular(celular)
  const n = (clientes || []).filter(f => claveCelular(f?.CELULAR) === c).length
  if (!n) return 'Cliente nuevo: no hay nadie registrado con este celular.'
  if (n >= FICHAS_DE_NUMERO_COMPARTIDO) return 'Este celular está en demasiadas fichas (parece del equipo). Busca por cédula o nombre.'
  return 'Este celular está registrado con otra cédula.'
}

/** Los datos de la ficha sobre lo escrito: lo vacío de la ficha no borra nada. */
export function rellenarConFicha(actual, ficha, direccion) {
  return {
    ...actual,
    nombre: ficha.NOMBRE || actual.nombre || '',
    cedula: String(ficha.CEDULA || actual.cedula || '').trim(),
    celular: String(actual.celular || ficha.CELULAR || ''),
    email: ficha.EMAIL || actual.email || '',
    ciudad: ficha.CIUDAD || actual.ciudad || '',
    direccion: direccion || actual.direccion || '',
  }
}

/**
 * ¿El pedido sigue siendo de la ficha cargada? Si le cambiaron la cédula es OTRA
 * persona: guardar encima pisaba los datos del primer cliente.
 */
export function mismaFicha(cedulaCargada, cedulaActual) {
  return !id(cedulaCargada) || id(cedulaCargada) === id(cedulaActual)
}
