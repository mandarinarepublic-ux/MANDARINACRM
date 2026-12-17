// lib/normalizar-busqueda.js
//
// Deja un texto como lo guarda la columna generada `crm.clientes.busqueda`:
// minúsculas, sin tildes y sin la ñ.
//
// ☠️ LOS DOS LADOS TIENEN QUE COINCIDIR. Postgres normalizó lo que está
// GUARDADO; esto normaliza lo que TECLEA el vendedor. Si se separan, la
// búsqueda deja de encontrar y nadie se entera: no hay error, solo cero
// resultados — que es exactamente como se ve un cliente que no existe.
//
// La definición de la base es:
//   translate(lower(nombre), 'áéíóúñÁÉÍÓÚÑ', 'aeiounaeioun')
//
// Vive aparte y sin dependencias para que `node --test` pueda importarlo: el
// repo de clientes arrastra `sheets` y `supabase`, y ninguno resuelve en ESM.

export function normalizarBusqueda(valor) {
  return String(valor ?? '')
    .toLowerCase()
    .replace(/[áàä]/g, 'a').replace(/[éèë]/g, 'e').replace(/[íìï]/g, 'i')
    .replace(/[óòö]/g, 'o').replace(/[úùü]/g, 'u').replace(/ñ/g, 'n');
}

/**
 * Un patrón `like` por palabra: TODAS tienen que estar, en cualquier orden. La
 * gente dice nombre y apellido, y la ficha suele tener los dos nombres en medio.
 */
export function patronesBusqueda(valor) {
  return normalizarBusqueda(valor).split(/\s+/).filter(Boolean).slice(0, 8).map((p) => `%${p}%`)
}

/**
 * Lo mismo, dejando libre (`_`) cada letra que suena igual a otra: s/z/c y b/v.
 * Solo para cuando lo exacto no encontró nada. null = no hay nada distinto que probar.
 */
export function patronesParecidos(valor) {
  if (/\d/.test(String(valor ?? ''))) return null
  const exactos = patronesBusqueda(valor)
  // Las palabras muy cortas quedan exactas: «_a_» coincidiría con todo el mundo.
  const parecidos = exactos.map((p) => (p.length >= 6 ? p.replace(/[szcbv]/g, '_') : p))
  return parecidos.some((p, i) => p !== exactos[i]) ? parecidos : null
}
