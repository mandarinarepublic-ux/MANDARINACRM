// La sesión se renueva con el uso: vence a los 30 días de NO entrar al CRM.
import test from 'node:test'
import assert from 'node:assert/strict'
import { debeRenovarse, DIAS_VALIDEZ } from '../lib/sesion.js'

const DIA = 24 * 60 * 60 * 1000
const AHORA = 1_800_000_000_000
const emitidaHace = (dias) => ({ id: 'u1', rol: 'ADMIN', exp: AHORA + (DIAS_VALIDEZ - dias) * DIA })

test('recién emitida no se renueva; con más de un día, sí', () => {
  assert.equal(debeRenovarse(emitidaHace(0), AHORA), false)
  assert.equal(debeRenovarse(emitidaHace(0.9), AHORA), false)
  assert.equal(debeRenovarse(emitidaHace(1.1), AHORA), true)
  assert.equal(debeRenovarse(emitidaHace(29.9), AHORA), true)
})

test('una sesión vencida o sin dueño NO se revive', () => {
  assert.equal(debeRenovarse(emitidaHace(30), AHORA), false)
  assert.equal(debeRenovarse(emitidaHace(31), AHORA), false)
  assert.equal(debeRenovarse(null, AHORA), false)
  assert.equal(debeRenovarse({ exp: AHORA + DIA }, AHORA), false)
})
