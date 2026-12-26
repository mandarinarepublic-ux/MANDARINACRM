import test from 'node:test'
import assert from 'node:assert/strict'
import { puntoValido, linkGoogleMaps, partesDeGoogle, ponerCallesEnDireccion, ponerUrlEnDireccion, direccionDelMapa, direccionSinUrl, puntoDeDireccion } from '../lib/ubicacionMapa.js'
import { qrDataUrl } from '../lib/qr.js'
import { enlacesDeHoja } from '../lib/generarPdf.js'

const comp = (long_name, ...types) => ({ long_name, types })
const PLANTILLA = 'Calle principal: \nCalle secundaria: \nLugar de referencia: '

test('sin punto no hay link: vacío y null no son 0', () => {
  for (const [a, b] of [['', ''], [null, null], [undefined, 1], [0, 0], [91, 0], ['x', 1]]) {
    assert.equal(puntoValido(a, b), null)
    assert.equal(linkGoogleMaps(a, b), '')
  }
})
test('el link sale de las coordenadas, aunque vengan como texto de la base', () => {
  assert.equal(linkGoogleMaps('-0.1807', '-78.4678'), 'https://maps.google.com/?q=-0.180700,-78.467800')
})
test('ciudad, calle con número y secundaria del cruce en el texto', () => {
  assert.deepEqual(partesDeGoogle([{
    formatted_address: 'Av. Amazonas N34-451 y Av. Atahualpa, Quito 170135, Ecuador',
    address_components: [comp('N34-451', 'street_number'), comp('Avenida Amazonas', 'route'), comp('Quito', 'locality', 'political')],
  }]), { ciudad: 'Quito', principal: 'Avenida Amazonas N34-451', secundaria: 'Av. Atahualpa' })
})
test('secundaria desde un cruce, solo si es de la misma calle', () => {
  const calle = { formatted_address: 'Olmedo, Ambato', address_components: [comp('Olmedo', 'route'), comp('Ambato', 'locality')] }
  const cruce = (t) => ({ formatted_address: t, address_components: [comp(t, 'intersection')] })
  assert.equal(partesDeGoogle([calle, cruce('Montalvo & Olmedo')]).secundaria, 'Montalvo')
  assert.equal(partesDeGoogle([calle, cruce('Bolívar & Sucre')]).secundaria, '')
})
test('«Ramón y Cajal» no se parte en dos calles', () => {
  assert.equal(partesDeGoogle([{ formatted_address: 'Ramón y Cajal, Quito', address_components: [comp('Ramón y Cajal', 'route')] }]).secundaria, '')
})
test('código plus o calle sin nombre: no se inventa la calle', () => {
  const r = partesDeGoogle([
    { formatted_address: 'RG9J+2X Quito', address_components: [comp('RG9J+2X', 'plus_code'), comp('Quito', 'locality')] },
    { formatted_address: 'Unnamed Road, Quito', address_components: [comp('Unnamed Road', 'route')] },
  ])
  assert.deepEqual(r, { ciudad: 'Quito', principal: '', secundaria: '' })
})
test('acepta la forma nueva de Places (longText)', () => {
  assert.equal(partesDeGoogle([{ formattedAddress: 'x', addressComponents: [{ longText: 'Cuenca', types: ['locality'] }] }]).ciudad, 'Cuenca')
  assert.deepEqual(partesDeGoogle(null), { ciudad: '', principal: '', secundaria: '' })
})
test('llena la plantilla y conserva la referencia', () => {
  const t = ponerCallesEnDireccion(PLANTILLA + 'casa blanca', { principal: 'Olmedo', secundaria: 'Montalvo' })
  assert.equal(t, 'Calle principal: Olmedo\nCalle secundaria: Montalvo\nLugar de referencia: casa blanca')
})
test('otra calle sin secundaria: la vieja se vacía; misma calle: se conserva', () => {
  const t = 'Calle principal: Olmedo\nCalle secundaria: Montalvo\nLugar de referencia: x'
  assert.match(ponerCallesEnDireccion(t, { principal: 'Bolívar' }), /secundaria: \n/)
  assert.match(ponerCallesEnDireccion(t, { principal: 'OLMEDO' }), /secundaria: Montalvo/)
})
test('un texto libre no se pierde: pasa a la referencia', () => {
  assert.match(ponerCallesEnDireccion('Junto al Supermaxi\ncasa 3', { principal: 'Olmedo' }), /referencia: Junto al Supermaxi, casa 3$/)
})
test('sin calle no se toca lo escrito', () => {
  assert.equal(ponerCallesEnDireccion('lo mío', { secundaria: 'x' }), 'lo mío')
})
test('el QR es una imagen propia, sin servicio externo', () => {
  assert.match(qrDataUrl(linkGoogleMaps(-0.18, -78.46)), /^data:image\/gif;base64,/)
})
test('los enlaces del PDF caen sobre la dirección, también con la hoja escalada', () => {
  const caja = (left, top, width, height) => ({ getBoundingClientRect: () => ({ left, top, width, height }) })
  const hoja = {
    ...caja(100, 0, 397, 561.5),
    querySelectorAll: () => [{ ...caja(100 + 198.5, 0, 198.5, 561.5), dataset: { linkMapa: 'https://maps.google.com/?q=1,2' } }],
  }
  assert.deepEqual(enlacesDeHoja(hoja), [{ url: 'https://maps.google.com/?q=1,2', x: 105, y: 0, w: 105, h: 297 }])
})

test('fichas de Google con conectores sueltos (Quicentro, 25-dic-2026)', () => {
  const lugar = {
    formattedAddress: 'El Comercio & y Av. 6 de Diciembre &, Quito, Ecuador',
    addressComponents: [{ longText: 'El Comercio &', types: ['route'] }, { longText: 'Quito', types: ['locality'] }],
  }
  assert.deepEqual(partesDeGoogle([lugar]), { ciudad: 'Quito', principal: 'El Comercio', secundaria: 'Av. 6 de Diciembre' })
  const yy = { formattedAddress: 'Yaguachi y y, Quito', addressComponents: [{ longText: 'Yaguachi y y', types: ['route'] }] }
  assert.deepEqual(partesDeGoogle([yy]), { ciudad: '', principal: 'Yaguachi', secundaria: '' })
})

test('respuestas reales de Google: Guayaquil no repite el número y «Vía Sin Nombre» no es calle', () => {
  const c = (t, l) => ({ types: [t], long_name: l })
  assert.deepEqual(partesDeGoogle([{
    formatted_address: 'Policentro y Av del Periodista 97, 090510 Guayaquil, Ecuador',
    address_components: [c('street_number', '97'), c('route', 'Policentro'), c('locality', 'Guayaquil')],
  }]), { ciudad: 'Guayaquil', principal: 'Policentro 97', secundaria: 'Av del Periodista' })
  assert.deepEqual(partesDeGoogle([{ address_components: [c('route', 'Vía Sin Nombre'), c('locality', 'Zumbagua')] }]),
    { ciudad: 'Zumbagua', principal: '', secundaria: '' })
})

test('el link va al último, una sola vez, y mover el punto lo cambia', () => {
  const uno = direccionDelMapa(PLANTILLA + 'casa blanca', { lat: -0.18, lng: -78.46, principal: 'Olmedo', secundaria: 'Montalvo' })
  assert.equal(uno, 'Calle principal: Olmedo\nCalle secundaria: Montalvo\nLugar de referencia: casa blanca\nURL de dirección: https://maps.google.com/?q=-0.180000,-78.460000')
  const dos = direccionDelMapa(uno, { lat: -1.24, lng: -78.62, principal: 'Bolívar' })
  assert.equal(dos.match(/URL de dirección/g).length, 1)
  assert.match(dos, /referencia: casa blanca\nURL de dirección: .*-1\.240000,-78\.620000$/)
  assert.doesNotMatch(direccionSinUrl(dos), /http/)
})
test('texto libre: el link no se mete en la referencia; sin punto no queda link', () => {
  const t = direccionDelMapa('Junto al parque\nURL de dirección: https://maps.google.com/?q=1,2', { lat: -1, lng: -78, principal: 'Sucre' })
  assert.match(t, /referencia: Junto al parque\nURL de dirección: https:\S+-78\.000000$/)
  assert.equal(ponerUrlEnDireccion('x\nURL de dirección: y', null, null), 'x')
})
test('la dirección guardada devuelve su punto', () => {
  assert.deepEqual(puntoDeDireccion(ponerUrlEnDireccion('x', -0.18, -78.46)), { lat: -0.18, lng: -78.46 })
  assert.equal(puntoDeDireccion('Calle principal: x'), null)
})

test('una esquina del buscador llena las dos calles (Francisco Nieto y Montalvo)', () => {
  assert.deepEqual(partesDeGoogle([{
    formattedAddress: 'Franciso Nieto & Montalvo, 170138 Quito',
    addressComponents: [{ longText: 'Franciso Nieto & Montalvo', types: ['intersection'] }, { longText: 'Quito', types: ['locality'] }],
  }]), { ciudad: 'Quito', principal: 'Franciso Nieto', secundaria: 'Montalvo' })
})
