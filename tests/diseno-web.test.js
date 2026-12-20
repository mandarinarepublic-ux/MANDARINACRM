import { test } from 'node:test'
import assert from 'node:assert/strict'
import { celularEC, leerDiseno, envioDiseno, origenPermitido, nombreDiseno } from '../lib/disenoWeb.js'

const IMG = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
const base = { celular: '0991234567', accion: 'descargar', imagen: IMG, prenda: 'Hoodie', color: 'Negro', total: 23 }

test('celular: solo Ecuador', () => {
  for (const v of ['0991234567', '991234567', '+593 99 123 4567', '00593991234567']) assert.equal(celularEC(v), '593991234567')
  for (const v of ['', '12345', '022345678', '+573001234567', '09912345678']) assert.equal(celularEC(v), '')
})

test('origen: solo la tienda', () => {
  assert.ok(origenPermitido('https://mandarinaec.com'))
  for (const o of [null, 'https://mandarinaec.com.evil.com', 'http://mandarinaec.com']) assert.equal(origenPermitido(o), '')
})

test('las ofertas solo con un sí explícito', () => {
  assert.equal(leerDiseno(base).datos.acepta_ofertas, false)
  assert.equal(leerDiseno({ ...base, ofertas: 'true' }).datos.acepta_ofertas, false)
  assert.equal(leerDiseno({ ...base, ofertas: true }).datos.acepta_ofertas, true)
})

test('rechaza lo que no es un JPG y limpia el enlace ajeno', () => {
  for (const imagen of ['', 'https://x.com/a.jpg', 'data:image/svg+xml;base64,/9j/AAAA', 'data:image/jpeg;base64,PHN2Zz4=']) assert.equal(leerDiseno({ ...base, imagen }).ok, false)
  assert.equal(leerDiseno({ ...base, accion: 'x' }).ok, false)
  assert.equal(leerDiseno({ ...base, enlace: 'https://evil.com/pages/personaliza#d=abc' }).datos.enlace, null)
  assert.ok(leerDiseno({ ...base, enlace: 'https://mandarinaec.com/pages/personaliza#d=ab_c-1' }).datos.enlace)
})

test('ventana abierta → foto por el número donde escribió; cerrada → plantilla por el principal', () => {
  const { datos } = leerDiseno(base)
  const ahora = Date.parse('2026-12-19T12:00:00Z')
  const a = envioDiseno({ datos, imagenUrl: 'https://i/x.jpg', canal: 'P', ultimo: { fecha: '2026-12-19T10:00:00Z', phoneId: 'R' }, ahora })
  assert.equal(a.via, 'foto'); assert.equal(a.body.Canal, 'R'); assert.equal(a.body.ImagenURL, 'https://i/x.jpg')
  const b = envioDiseno({ datos, imagenUrl: 'https://i/x.jpg', canal: 'P', ultimo: { fecha: '2026-12-10T10:00:00Z', phoneId: 'R' }, ahora })
  assert.equal(b.via, 'plantilla'); assert.equal(b.body.Canal, 'P')
  assert.deepEqual(JSON.parse(b.body.TemplateBodyParams), [nombreDiseno(datos)])
  assert.equal(b.body.TemplateHeaderImage, 'https://i/x.jpg')
})

test('nada escrito por quien llama entra al mensaje', () => {
  const { datos } = leerDiseno({ ...base, prenda: 'Ganaste, entra a evil.com', color: 'evil.com' })
  for (const ultimo of [null, { fecha: new Date().toISOString(), phoneId: 'R' }]) {
    const e = envioDiseno({ datos, imagenUrl: 'https://i/x.jpg', canal: 'P', ultimo })
    assert.ok(!JSON.stringify(e).includes('evil'))
  }
  assert.equal(nombreDiseno({ prenda: 'Buzo', color: 'x' }), 'Buzo')
})
