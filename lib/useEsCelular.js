'use client'
import { useEffect, useState } from 'react'
import { esCelularNavegador } from './dispositivo.js'

/** true en celular/tablet. Arranca en false y se calcula al montar (evita el desfase de hidratación). */
export function useEsCelular() {
  const [celular, setCelular] = useState(false)
  useEffect(() => { setCelular(esCelularNavegador()) }, [])
  return celular
}
