// Los colores de tela que se ofrecen en mandarinaec.com/pages/tallas?view=personaliza
// (hoodie, camiseta oversize y camiseta normal juntos), con el mismo tono.
// Copiados el 26-dic-2026: si cambian allá, se cambian acá.
export const COLORES_PRENDA = [
  { nombre: 'Agua marina jaspeado', hex: '#BAD6E2', jaspeado: true },
  { nombre: 'Agua marina', hex: '#6DC1E5' },
  { nombre: 'Celeste', hex: '#5896DF' },
  { nombre: 'Azul cielo', hex: '#2F64CC' },
  { nombre: 'Cardenillo', hex: '#017ED8' },
  { nombre: 'Azul eléctrico', hex: '#2810F8' },
  { nombre: 'Índigo', hex: '#19326B' },
  { nombre: 'Azul rey', hex: '#0A226C' },
  { nombre: 'Verde agua', hex: '#94FEB6' },
  { nombre: 'Verde neón', hex: '#4AFF00' },
  { nombre: 'Verde perico', hex: '#14D16A' },
  { nombre: 'Verde manzana', hex: '#099041' },
  { nombre: 'Verde oliva', hex: '#4A8531' },
  { nombre: 'Verde militar', hex: '#2B592A' },
  { nombre: 'Verde pino', hex: '#035223' },
  { nombre: 'Verde botella', hex: '#002A12' },
  { nombre: 'Gris jaspeado', hex: '#B6B7B9', jaspeado: true },
  { nombre: 'Blanco jaspeado', hex: '#F1F1F1', jaspeado: true },
  { nombre: 'Blanco', hex: '#FFFFFF' },
  { nombre: 'Beige claro', hex: '#FAFAE0' },
  { nombre: 'Melón', hex: '#FFEBD8' },
  { nombre: 'Rosa pastel', hex: '#FBCFE8' },
  { nombre: 'Fucsia neón', hex: '#FF70B0' },
  { nombre: 'Rosado', hex: '#FDAAD6' },
  { nombre: 'Rojo', hex: '#FE0000' },
  { nombre: 'Vino', hex: '#780001' },
  { nombre: 'Camote', hex: '#32104D' },
  { nombre: 'Magenta', hex: '#65025D' },
  { nombre: 'Lila medio', hex: '#AA7BBF' },
  { nombre: 'Morado jaspeado', hex: '#BA98B8', jaspeado: true },
  { nombre: 'Beige oscuro', hex: '#FDFFCE' },
  { nombre: 'Amarillo pastel', hex: '#FFFB98' },
  { nombre: 'Papaya', hex: '#FABC1D' },
  { nombre: 'Naranja neón', hex: '#FF7E3D' },
  { nombre: 'Naranja', hex: '#FE5500' },
  { nombre: 'Ladrillo', hex: '#DB3400' },
  { nombre: 'Arena', hex: '#F8F7B9' },
  { nombre: 'Capuchino', hex: '#C4B480' },
  { nombre: 'Café', hex: '#391507' },
  { nombre: 'Amarillo neón', hex: '#CFFF31' },
  { nombre: 'Azul marino', hex: '#01184C' },
  { nombre: 'Turquesa', hex: '#06766A' },
  { nombre: 'Menta', hex: '#3DDAA7' },
  { nombre: 'Negro', hex: '#000000' },
  { nombre: 'Gris ratón', hex: '#383735' },
  { nombre: 'Coral', hex: '#FF687B' },
  { nombre: 'Palo de rosa', hex: '#C15471' },
  { nombre: 'Gris cemento', hex: '#88898B' },
  { nombre: 'Fucsia', hex: '#FF195A' },
  { nombre: 'Amarillo bandera', hex: '#EFEA08' },
  { nombre: 'Amarillo maíz', hex: '#F9CA08' },
  { nombre: 'Amarillo miel', hex: '#FFB810' },
  { nombre: 'Verde neón oscuro', hex: '#36B30F' },
  { nombre: 'Mostaza', hex: '#A2861F' },
]

// Los que más se piden en el CRM (medido el 26-dic-2026) salen primero.
const MAS_PEDIDOS = ['Negro', 'Beige claro', 'Blanco', 'Azul marino', 'Vino', 'Rojo', 'Índigo', 'Verde pino',
  'Verde botella', 'Gris jaspeado', 'Gris ratón', 'Capuchino']

const clave = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export const COLORES_ORDENADOS = [
  ...MAS_PEDIDOS.map(n => COLORES_PRENDA.find(c => c.nombre === n)),
  ...COLORES_PRENDA.filter(c => !MAS_PEDIDOS.includes(c.nombre)),
]

export function colorDeLista(texto) {
  const k = clave(texto)
  return k ? COLORES_PRENDA.find(c => clave(c.nombre) === k) || null : null
}

export function filtrarColores(texto) {
  const palabras = clave(texto).split(/\s+/).filter(Boolean)
  return COLORES_ORDENADOS.filter(c => palabras.every(p => clave(c.nombre).includes(p)))
}

/** Los colores de un texto combinado: "Negro con rojo" → Negro y Rojo. Vacío si no los reconoce todos. */
export function coloresDeTexto(texto) {
  const partes = String(texto ?? '').split(/\s+(?:con|y)\s+|[/,+]/i).map(colorDeLista)
  return partes.every(Boolean) ? partes : []
}
