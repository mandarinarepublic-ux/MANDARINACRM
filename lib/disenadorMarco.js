// lib/disenadorMarco.js — lo común de abrir public/disenador en un marco (Nueva Venta y la tablet).
const LLAVES = ['crm_disenador_v1', 'crm_disenador_v1_j']

/** Lo que el diseñador guarda solo: sin esto, el diseño de un cliente aparecía en la venta siguiente. */
export function borrarGuardado() {
  try { LLAVES.forEach(k => sessionStorage.removeItem(k)) } catch { /* sin almacenamiento */ }
}

/** El lado va en el nombre: así se reconoce el archivo ya bajado. */
export const archivoConLado = ({ archivo, nombre, lados }) => new File([archivo], `${lados.join('-')}-${nombre}`, { type: archivo.type })
