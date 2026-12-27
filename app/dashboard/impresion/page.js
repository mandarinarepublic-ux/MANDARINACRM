'use client'
import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { PdfConfeccionPagina, paginarItems } from '@/components/pedido/PdfPedido'
import { HojaDespachoPagina } from '@/components/pedido/HojaDespacho'
import HojaCorte from '@/components/pedido/HojaCorte'
import { paginarDespacho } from '@/lib/hojasPedido'
import { resumenCorte } from '@/lib/resumenCorte'
import { parseFecha, formatFechaHumana, inicioDiaEcuador, finDiaEcuador } from '@/lib/parseFecha'
import { useEstadoPantalla, useScrollGuardado } from '@/lib/useEstadoPantalla'
import AvisoFiltros from '@/components/AvisoFiltros'
import BarraFiltros from '@/components/BarraFiltros'

const MAX_LOTE_IMPRESION = 30

const H2C_OPTS = {
  scale: 2,
  useCORS: true,
  allowTaint: true,
  backgroundColor: '#ffffff',
  width: 794,
  windowWidth: 794,
  scrollX: 0,
  scrollY: 0,
  logging: false,
}

// Filtro por estado de impresión. Arranca en PENDIENTES porque es el trabajo
// real del día; ver los ya impresos es la excepción (reimpresiones).
const F_PENDIENTES = 'PENDIENTES'
const F_IMPRESOS   = 'IMPRESOS'
// La pestana "Todos" se fue: era la union exacta de las otras dos (10 + 65 = 75)
// y el lote maximo son 30, asi que nadie iba a imprimirlos juntos. Lo unico que
// aportaba era buscar sin saber si el pedido ya se imprimio — y eso ahora lo
// resuelve la busqueda, que mira SIEMPRE las dos pestanas.

// «Lunes, 28 de diciembre de 2026», en hora de Ecuador.
const hoyLargo = () => {
  const f = new Date().toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return f[0].toUpperCase() + f.slice(1)
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms))

// Cede el hilo para que React pinte antes de volver a bloquearlo con html2canvas
// (que es síncrono y pesado). Sin esto el texto de progreso nunca se ve avanzar.
const dejarPintar = () =>
  new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0))))

// Con lo que arranca la pantalla: estado inicial Y referencia del aviso.
//
// ⚠️ La SELECCIÓN del lote NO se guarda a propósito. Volver mañana y encontrar
// 30 pedidos ya marcados, elegidos en otra sesión y quizá ya impresos por otra
// persona, es pedir que alguien le dé a Imprimir sin mirar.
const CHIP_I = {
  busqueda:     (v) => `🔍 ${v}`,
  filtroTienda: (v) => ({ MANDARINA: '🍊 Mandarina', INDSTORE: '🏪 Indstore' }[v] || v),
  fechaDesde:   (v) => `Desde ${v}`,
  fechaHasta:   (v) => `Hasta ${v}`,
}

const POR_DEFECTO_I = {
  busqueda: '', filtroTienda: 'TODAS', filtroImpresion: F_PENDIENTES,
  fechaDesde: '', fechaHasta: '', scroll: 0, panelAbierto: false,
}

export default function ImpresionPage() {
  const router = useRouter()
  const [pedidos, setPedidos] = useState([])
  const [clientes, setClientesMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selected, setSelected] = useState(new Set())
  const [printing, setPrinting] = useState(false)
  const [printProgress, setPrintProgress] = useState('')
  // Ref, no estado: el bucle de impresión vive en un closure y jamás vería el
  // valor nuevo de un useState. El estado espejo existe solo para el texto.
  const cancelarRef = useRef(false)
  const [cancelando, setCancelando] = useState(false)
  // Solo los pedidos que se están capturando ahora mismo se montan en el DOM
  // oculto. Antes se montaba el lote entero (hasta 30 pedidos ≈ 90 hojas A4),
  // lo que disparaba el uso de memoria y colgaba el navegador en celular.
  const [renderIds, setRenderIds] = useState([])
  const [loteCorte, setLoteCorte] = useState(null)  // el resumen que se está capturando
  const { valores, set, setFiltro, restaurado, avisoFiltro, ocultarAviso, limpiarFiltros,
          quitarFiltro, chipsDe } =
    useEstadoPantalla('impresion', POR_DEFECTO_I, {
      alFiltrar: { scroll: 0 },
      // `filtroImpresion` son las dos pestanas, siempre a la vista y con la
      // activa resaltada: no hay forma de no ver cual esta puesta.
      noSonFiltro: ['scroll', 'panelAbierto', 'filtroImpresion'],
    })
  const { busqueda, filtroTienda, filtroImpresion, fechaDesde, fechaHasta } = valores
  const setBusqueda        = (v) => setFiltro('busqueda', v)
  const setFiltroTienda    = (v) => setFiltro('filtroTienda', v)
  const setFiltroImpresion = (v) => setFiltro('filtroImpresion', v)
  const setFechaDesde      = (v) => setFiltro('fechaDesde', v)
  const setFechaHasta      = (v) => setFiltro('fechaHasta', v)

  const contenedorRef = useRef(null)
  useScrollGuardado(contenedorRef, valores.scroll, (y) => set('scroll', y), restaurado && !loading)

  useEffect(() => {
    const stored = localStorage.getItem('mp_user')
    if (!stored) { router.push('/'); return }
    loadPedidos()
  }, [])

  async function loadPedidos() {
    setLoading(true)
    setLoadError('')
    try {
      // Solo los pedidos en fábrica (75), no los 683 con sus cinco tablas.
      //
      // El servidor ya filtra por estado, ordena FIFO y deja fuera de cada
      // pedido las prendas que NO se fabrican (eliminadas y de entrega en
      // tienda). Acá no se vuelve a filtrar nada de eso.
      //
      // Y NO se manda `?rol=ADMIN`: eso lo decidía el navegador.
      const res = await fetch('/api/impresion', { cache: 'no-store' })
      if (!res.ok) {
        const detalle = await res.json().catch(() => ({}))
        throw new Error(detalle.error || `No se pudieron cargar los pedidos (HTTP ${res.status})`)
      }
      const data = await res.json()
      const enFabrica = data.pedidos || []
      if (data.completo === false) {
        setLoadError('⚠️ La lista llegó incompleta: faltan pedidos por cargar. No imprimas a ciegas, recarga.')
      }
      setPedidos(enFabrica)
      // Solo los clientes de ESTOS pedidos, no la agenda entera.
      //
      // Antes se hacía un fetch por pedido en paralelo (hasta 30), lo que
      // saturaba Google Sheets (429) y dejaba pedidos sin la sección de datos
      // del cliente de forma aleatoria. La cura fue `?all=1`, que traía los 900
      // con cédula: se pasó de un extremo al otro. Ahora se piden por id, en
      // tandas, que es una sola lectura por tanda y nada de más.
      const idsUnicos = [...new Set(enFabrica.map(p => p.CLIENTE_ID).filter(Boolean))]
      const map = {}
      // ⚠️ En tandas de 100: los ids viajan en la URL y con cientos se pasa del
      // largo que aguanta una petición GET.
      for (let i = 0; i < idsUnicos.length; i += 100) {
        const tanda = idsUnicos.slice(i, i + 100)
        const r = await fetch(`/api/clientes?ids=${encodeURIComponent(tanda.join(','))}`)
        if (!r.ok) throw new Error(`No se pudieron cargar los clientes (HTTP ${r.status})`)
        const d = await r.json()
        for (const c of (d.clientes || [])) {
          if (c.CLIENTE_ID) map[c.CLIENTE_ID] = c
        }
      }
      setClientesMap(map)
      return enFabrica   // el llamador puede verificar contra datos frescos
    } catch (e) {
      // Antes cualquier fallo de red dejaba la lista vacía y la pantalla decía
      // "No hay pedidos con estos filtros", que es mentira y manda a buscar el
      // problema en el lugar equivocado.
      setLoadError(e.message || 'Error de conexión')
    } finally { setLoading(false) }
  }

  const filtered = useMemo(() => pedidos.filter(p => {
    if (filtroTienda !== 'TODAS' && p.TIENDA_ID !== filtroTienda) return false

    // Buscando, la pestaña NO limita: si escribes un número de pedido lo
    // encuentras esté impreso o no. Eso es lo que hacía falta de la pestaña
    // "Todos" — lo demás era ver 75 juntos, que no le sirve a nadie con un lote
    // máximo de 30.
    const yaImpreso = !!p.FECHA_IMPRESION_PRODUCCION
    if (!busqueda) {
      if (filtroImpresion === F_PENDIENTES && yaImpreso) return false
      if (filtroImpresion === F_IMPRESOS && !yaImpreso) return false
    }

    // Los extremos del rango son días de ECUADOR: 00:00:00 y 23:59:59.999 allá.
    // Tomarlos como medianoche UTC corría el rango 5 horas (se colaban pedidos
    // de la tarde del día anterior).
    if (fechaDesde) {
      const fp = parseFecha(p.FECHA_PEDIDO)
      const desde = inicioDiaEcuador(fechaDesde)
      if (fp && desde && fp < desde) return false
    }
    if (fechaHasta) {
      const fp = parseFecha(p.FECHA_PEDIDO)
      const hasta = finDiaEcuador(fechaHasta)
      if (fp && hasta && fp > hasta) return false
    }
    if (busqueda) {
      const q = busqueda.toLowerCase().replace(/[\s-]/g, '')
      const c = clientes[p.CLIENTE_ID] || {}
      const campos = [p.PEDIDO_ID, c.NOMBRE, c.CEDULA, c.CELULAR]
      if (!campos.some(v => v && String(v).toLowerCase().replace(/[\s-]/g, '').includes(q))) return false
    }
    return true
  }), [pedidos, clientes, filtroTienda, filtroImpresion, fechaDesde, fechaHasta, busqueda])

  // La selección NO se borra al cambiar de filtro (buscar un pedido para sumarlo
  // al lote es justo el flujo normal, y perder lo ya marcado enfurece). En su
  // lugar se avisa cuántos seleccionados quedaron fuera de la vista, para que
  // nadie imprima a ciegas algo que no ve.
  const seleccionadosOcultos = useMemo(() => {
    if (selected.size === 0) return []
    const visibles = new Set(filtered.map(p => p.PEDIDO_ID))
    return [...selected].filter(id => !visibles.has(id))
  }, [selected, filtered])

  const totalPendientes = useMemo(
    () => pedidos.filter(p => !p.FECHA_IMPRESION_PRODUCCION).length, [pedidos]
  )

  function toggleSelect(pedido) {
    if (printing) return
    const id = pedido.PEDIDO_ID

    if (selected.has(id)) {
      setSelected(prev => { const n = new Set(prev); n.delete(id); return n })
      return
    }

    // ☠️ NO se imprime un pedido al que le faltan prendas.
    //
    // El 17-ago-2026 el IND-XAV-5641 salió con UNA de sus tres prendas: la
    // pantalla nunca supo que las otras dos existían, así que el PDF se generó
    // "bien" y la fábrica produjo de menos. Una orden incompleta es PEOR que no
    // imprimir: en el taller parece válida y nadie la cuestiona.
    if (pedido.COMPLETO === false) {
      alert(
        `⚠️ ${id} NO se puede imprimir todavía.\n\n` +
        `El pedido tiene ${pedido.PRENDAS_TOTAL} prenda(s) y solo se pudieron leer ` +
        `${pedido.PRENDAS_LLEGARON}. Si se imprimiera así, la fábrica produciría de menos.\n\n` +
        `Recarga la pantalla (↻) e inténtalo de nuevo.`
      )
      return
    }
    // Los diálogos van FUERA del updater de estado: React puede invocar el
    // updater más de una vez, y eso mostraba el confirm por duplicado.
    if (selected.size >= MAX_LOTE_IMPRESION) {
      alert(`Máximo ${MAX_LOTE_IMPRESION} pedidos por lote de impresión.`)
      return
    }
    if (pedido.FECHA_IMPRESION_PRODUCCION) {
      const ok = window.confirm(
        `⚠️ ESTE PEDIDO YA FUE IMPRESO PARA PRODUCCIÓN\n\n` +
        `${pedido.PEDIDO_ID}\n` +
        `Impreso: ${formatFechaHumana(pedido.FECHA_IMPRESION_PRODUCCION) || '—'}\n` +
        `Por: ${pedido.IMPRESO_POR || '—'}\n\n` +
        `¿Seguro que deseas reimprimirlo?`
      )
      if (!ok) return
    }
    setSelected(prev => new Set(prev).add(id))
  }

  function selectAll() {
    if (printing) return
    if (selected.size > 0) { setSelected(new Set()); return }

    // Los incompletos quedan FUERA también acá: "Seleccionar todos" no pasa por
    // toggleSelect, así que sin esto se colarían en el lote sin que nadie lo vea.
    const completos = filtered.filter(p => p.COMPLETO !== false)
    const incompletos = filtered.length - completos.length
    if (incompletos > 0) {
      alert(
        `⚠️ ${incompletos} pedido(s) quedan fuera del lote: no se pudieron leer todas sus prendas.\n\n` +
        `Imprimirlos así haría que la fábrica produjera de menos. Recarga (↻) e inténtalo de nuevo.`
      )
    }

    const sinImprimir = completos.filter(p => !p.FECHA_IMPRESION_PRODUCCION)
    let candidatos = sinImprimir
    if (sinImprimir.length === 0 && completos.length > 0) {
      const ok = window.confirm(`Los ${completos.length} pedido(s) YA fueron impresos. ¿Reimprimirlos?`)
      if (!ok) return
      candidatos = completos
    }
    // Sobre `completos`, no sobre `filtered`: los incompletos ya se avisaron
    // aparte y no deben contarse como "omitidos por estar impresos".
    const omitidos = completos.length - candidatos.length
    if (candidatos.length > MAX_LOTE_IMPRESION) {
      alert(
        `Se seleccionan los ${MAX_LOTE_IMPRESION} más antiguos (máximo por lote).\n` +
        `Quedan ${candidatos.length - MAX_LOTE_IMPRESION} para el siguiente lote.`
      )
    } else if (omitidos > 0) {
      alert(`Se seleccionan ${candidatos.length} pendiente(s). Se omiten ${omitidos} ya impreso(s).`)
    }
    setSelected(new Set(candidatos.slice(0, MAX_LOTE_IMPRESION).map(p => p.PEDIDO_ID)))
  }

  // Captura un elemento y devuelve la imagen, SIN tocar el PDF todavía.
  // Lanza si el nodo no existe o si html2canvas falla, para que el llamador
  // sepa qué pedido quedó incompleto (antes devolvía en silencio y el pedido
  // se marcaba como impreso igual, con hojas faltantes en el PDF).
  async function capturarElemento(html2canvas, elementId) {
    const el = document.getElementById(elementId)
    if (!el) throw new Error(`No se pudo renderizar la hoja ${elementId}`)
    const canvas = await html2canvas(el, H2C_OPTS)
    const imgData = canvas.toDataURL('image/jpeg', 0.92)
    canvas.width = 1; canvas.height = 1
    return imgData
  }

  // Única fuente de verdad de la paginación, compartida con el render oculto:
  // si el contador y el render no coinciden, se capturan hojas inexistentes.
  function paginasDe(pedido) {
    return paginarItems(pedido?.items, pedido?.INSTRUCCIONES).length
  }
  function paginasDespachoDe(pedido) {
    return paginarDespacho(pedido?.items, pedido?.INSTRUCCIONES).length
  }

  async function printSelected() {
    if (selected.size === 0 || printing) return
    setPrinting(true)
    cancelarRef.current = false
    setCancelando(false)
    setPrintProgress('Preparando…')

    const ids = Array.from(selected)
    const okIds = []            // pedidos capturados completos → se registran
    const fallidos = []         // { id, detalle } → NO se registran, siguen seleccionados
    let cancelado = false

    try {
      // La sesión se revisa ANTES de generar el PDF. El 16-dic-2026 venció con
      // la pantalla abierta: el PDF salió, nada se registró, y al reintentar
      // salió un segundo PDF de los mismos 15 pedidos (riesgo de fabricar doble).
      setPrintProgress('Revisando tu sesión…')
      const resSesion = await fetch('/api/auth/yo', { cache: 'no-store' }).catch(() => null)
      if (resSesion?.status === 401 || resSesion?.status === 403) {
        alert('Tu sesión venció, vuelve a entrar.\n\nNo se generó ningún PDF ni se marcó ningún pedido.')
        router.push('/?volver=/dashboard/impresion')
        return
      }
      if (!resSesion?.ok) {
        alert('No se pudo conectar con el CRM. Revisa el internet e inténtalo de nuevo.\n\nNo se generó ningún PDF ni se marcó ningún pedido.')
        return
      }
      setPrintProgress('Preparando…')

      const { jsPDF } = await import('jspdf')
      const html2canvas = (await import('html2canvas')).default

      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
      let esPrimera = true
      let paginaActual = 0

      const totalPaginas = ids.reduce((sum, id) => {
        const p = pedidos.find(x => x.PEDIDO_ID === id)
        return sum + paginasDespachoDe(p) + paginasDe(p)   // N despacho + N confección
      }, 0)

      for (const pedidoId of ids) {
        if (cancelarRef.current) { cancelado = true; break }

        const pedido = pedidos.find(x => x.PEDIDO_ID === pedidoId)
        const nPagConf = paginasDe(pedido)

        // Montar SOLO este pedido en el DOM oculto y esperar a que React pinte.
        setRenderIds([pedidoId])
        await dejarPintar()
        await sleep(120)  // margen para que resuelvan las imágenes remotas

        // Un fallo aquí descarta ESTE pedido, no el lote entero. Antes cualquier
        // excepción rompía el try grande y se perdían las 29 capturas anteriores.
        //
        // Las hojas se acumulan aparte y solo se vuelcan al PDF si el pedido se
        // capturó COMPLETO: si no, el PDF se llevaba media orden de producción
        // (hoja de despacho sí, confección no) que en la fábrica parece válida, y
        // al reintentar se duplicaban esas hojas.
        try {
          const hojas = []
          const nPagDespacho = paginasDespachoDe(pedido)

          for (let gi = 0; gi < nPagDespacho; gi++) {
            paginaActual++
            setPrintProgress(`Generando hoja ${paginaActual} de ${totalPaginas}…`)
            await dejarPintar()
            hojas.push(await capturarElemento(html2canvas, `pdf-${pedidoId}-despacho-${gi}`))
          }

          for (let pi = 0; pi < nPagConf; pi++) {
            paginaActual++
            setPrintProgress(`Generando hoja ${paginaActual} de ${totalPaginas}…`)
            await dejarPintar()
            hojas.push(await capturarElemento(html2canvas, `pdf-${pedidoId}-conf-${pi}`))
          }

          for (const img of hojas) {
            if (!esPrimera) pdf.addPage()
            pdf.addImage(img, 'JPEG', 0, 0, 210, 297)
            esPrimera = false
          }
          okIds.push(pedidoId)
        } catch (e) {
          fallidos.push({ id: pedidoId, detalle: e.message || 'fallo al generar la hoja' })
        }
      }

      // Los que ni se llegaron a intentar por la cancelación siguen pendientes:
      // deben quedar seleccionados, no perderse en silencio.
      const procesados = new Set([...okIds, ...fallidos.map(f => f.id)])
      const noProcesados = ids.filter(id => !procesados.has(id))

      setRenderIds([])

      if (okIds.length === 0) {
        alert(
          cancelado
            ? 'Impresión cancelada. No se generó ningún PDF ni se marcó nada.'
            : 'No se pudo generar ninguna hoja. No se marcó ningún pedido como impreso.'
        )
        return   // la selección queda intacta para reintentar
      }

      // Resumen de corte: solo con los pedidos que SÍ salieron, y de primera hoja del PDF.
      // Con un solo pedido repetiría su hoja de confección. Si falla, el lote sale igual:
      // las órdenes ya están completas y perderlas por el resumen sería peor.
      let falloCorte = ''
      if (okIds.length > 1) {
        setPrintProgress('Armando el resumen de corte…')
        try {
          setLoteCorte(resumenCorte(okIds.map(id => pedidos.find(x => x.PEDIDO_ID === id))))
          await dejarPintar()
          const nCorte = document.querySelectorAll('[data-hoja-corte]').length
          if (!nCorte) throw new Error('no se pudo armar la hoja')
          const hojasCorte = []
          for (let ci = 0; ci < nCorte; ci++) hojasCorte.push(await capturarElemento(html2canvas, `pdf-corte-${ci}`))
          hojasCorte.forEach((img, ci) => {
            pdf.addPage()
            pdf.addImage(img, 'JPEG', 0, 0, 210, 297)
            pdf.movePage(pdf.getNumberOfPages(), ci + 1)
          })
        } catch (e) {
          falloCorte = e?.message || 'error desconocido'
        } finally {
          setLoteCorte(null)
        }
      }

      pdf.save(`pedidos_${new Date().toISOString().split('T')[0]}.pdf`)

      // ── Registrar la impresión SOLO de los pedidos que sí salieron en el PDF ──
      setPrintProgress('Registrando impresión…')
      let usuario = {}
      try { usuario = JSON.parse(localStorage.getItem('mp_user') || '{}') } catch {}
      // El NOMBRE, no el id: este valor se guarda en IMPRESO_POR y se muestra tal
      // cual en el badge y en el aviso de reimpresión. Un UUID ahí no dice nada.
      const usuarioId = usuario.nombre || usuario.id || 'SISTEMA'

      const registrados = []
      for (let i = 0; i < okIds.length; i++) {
        setPrintProgress(`Registrando ${i + 1} de ${okIds.length}…`)
        await dejarPintar()
        let ok = false, detalle = ''
        try {
          // fetch NO rechaza ante 4xx/5xx: hay que mirar res.ok explícitamente.
          // Antes esto era un .catch(()=>{}) que tragaba hasta los 500.
          const res = await fetch(`/api/pedidos/${okIds[i]}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ marcarImpreso: true, _usuarioId: usuarioId }),
          })
          ok = res.ok
          if (!ok) {
            const body = await res.json().catch(() => ({}))
            detalle = body.error || `HTTP ${res.status}`
          }
        } catch (e) {
          detalle = e.message || 'sin conexión'
        }
        if (ok) registrados.push(okIds[i])
        else fallidos.push({ id: okIds[i], detalle: `no se registró: ${detalle}` })
        if (i < okIds.length - 1) await sleep(350)   // throttle anti-429 de Sheets
      }

      if (falloCorte) {
        alert(`Los pedidos salieron bien, pero SIN el resumen de corte (${falloCorte}).\n\nPara sacarlo, vuelve a imprimir el lote desde «Ya impresos» y usa solo la primera hoja.`)
      }

      // Releer del servidor en vez de inventar la fecha en el cliente: así el
      // badge muestra el MISMO valor que quedó guardado, sin un tercer formato.
      setPrintProgress('Actualizando lista…')
      const frescos = await loadPedidos()

      // Un PATCH puede haberse guardado y perderse la respuesta (timeout). Se
      // confirma contra los datos recién leídos en vez de creerle al error, para
      // no decirle al usuario que reintente algo que ya quedó registrado.
      const yaImpreso = new Set(
        (frescos || []).filter(p => p.FECHA_IMPRESION_PRODUCCION).map(p => p.PEDIDO_ID)
      )
      const pendientesDeVerdad = fallidos.filter(f => !yaImpreso.has(f.id))
      const rescatados = fallidos.length - pendientesDeVerdad.length

      // Siguen seleccionados los que fallaron de verdad y los que la cancelación
      // dejó sin procesar, para poder reintentar de una.
      setSelected(new Set([...pendientesDeVerdad.map(f => f.id), ...noProcesados]))

      const listos = registrados.length + rescatados
      if (pendientesDeVerdad.length > 0) {
        alert(
          `⚠️ ${listos} de ${ids.length} pedido(s) quedaron impresos y registrados.\n\n` +
          `Estos NO:\n` +
          pendientesDeVerdad.map(f => `• ${f.id} — ${f.detalle}`).join('\n') +
          (noProcesados.length ? `\n\nY ${noProcesados.length} no se alcanzaron a procesar por la cancelación.` : '') +
          `\n\nQuedan seleccionados para que reintentes.`
        )
      } else if (cancelado) {
        alert(
          `Impresión cancelada.\n\n` +
          `${listos} pedido(s) quedaron impresos y registrados` +
          (noProcesados.length
            ? `; ${noProcesados.length} no se procesaron y siguen seleccionados.`
            : '.')
        )
      }
    } catch (e) {
      alert('Error al generar el PDF: ' + (e?.message || e))
    } finally {
      setRenderIds([])
      setLoteCorte(null)
      setPrinting(false)
      cancelarRef.current = false
      setCancelando(false)
      setPrintProgress('')
    }
  }

  const pedidosARenderizar = pedidos.filter(p => renderIds.includes(p.PEDIDO_ID))

  return (
    // h-dvh y no h-screen: en el celular 100vh cuenta la barra del navegador y
    // la lista quedaba cortada por debajo de la barra fija de "Imprimir".
    <div className="flex flex-col h-dvh md:h-auto">
      <BarraFiltros
        titulo="🖨️ Imprimir Pedidos"
        insignia={(
          <span className="text-xs text-gray-500 truncate">
            {totalPendientes > 0
              ? `${totalPendientes} pendiente(s) por imprimir`
              : 'Todo al día — no hay pendientes'}
          </span>
        )}
        accion={(
          <button onClick={() => router.back()} className="text-gray-500 hover:text-white text-sm flex-shrink-0">← Volver</button>
        )}
        busqueda={busqueda}
        onBusqueda={setBusqueda}
        chips={chipsDe(CHIP_I)}
        onQuitarChip={quitarFiltro}
        onLimpiar={limpiarFiltros}
        abierto={valores.panelAbierto}
        onAlternarPanel={() => set('panelAbierto', (v) => !v)}
        /* Las pestañas y el contador del lote NUNCA se pliegan: sin ver cuántos
           llevas seleccionados no se puede imprimir con cabeza. */
        debajo={(
          <>
            {/* Son pestañas: role=tablist/tab + aria-selected, igual que en Reporte de
                pagos. Así la elegida no se distingue solo por el color naranja. */}
            <div className="flex gap-1 mb-2 p-1 bg-gray-900 rounded-xl" role="tablist" aria-label="Qué pedidos ver">
              {[
                { v: F_PENDIENTES, label: '📋 Pendientes' },
                { v: F_IMPRESOS,   label: '🖨️ Ya impresos' },
              ].map(op => (
                <button key={op.v} onClick={() => setFiltroImpresion(op.v)} disabled={printing}
                  role="tab" aria-selected={filtroImpresion === op.v}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors disabled:opacity-50
                    ${filtroImpresion === op.v ? 'bg-mandarina-500 text-white' : 'text-gray-400 hover:text-white'}`}>
                  {op.label}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between mt-1">
              <button onClick={selectAll} disabled={printing || filtered.length === 0}
                className="text-sm text-mandarina-400 hover:text-mandarina-300 disabled:opacity-40">
                {selected.size > 0 ? 'Deseleccionar todos' : 'Seleccionar todos (sin imprimir)'}
              </button>
              <span className={`text-xs ${selected.size >= MAX_LOTE_IMPRESION ? 'text-amber-400 font-semibold' : 'text-gray-500'}`}>
                {filtered.length} en lista · {selected.size}/{MAX_LOTE_IMPRESION} seleccionado(s)
              </span>
            </div>

            {seleccionadosOcultos.length > 0 && (
              <div className="mt-2 flex items-center justify-between gap-2 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                <span className="text-xs text-amber-300">
                  ⚠️ {seleccionadosOcultos.length} seleccionado(s) no se ven con estos filtros — igual se imprimirán
                </span>
                <button disabled={printing}
                  onClick={() => setSelected(prev => {
                    const ocultos = new Set(seleccionadosOcultos)
                    return new Set([...prev].filter(id => !ocultos.has(id)))
                  })}
                  className="text-xs text-amber-400 hover:text-amber-200 underline flex-shrink-0 disabled:opacity-50">
                  Quitarlos
                </button>
              </div>
            )}
          </>
        )}
      >
          <div className="grid grid-cols-2 gap-2 mb-2">
            <div>
              <label className="label" htmlFor="impr-tienda">Tienda</label>
              <select id="impr-tienda" className="input py-2 text-sm" value={filtroTienda} disabled={printing}
                onChange={e => setFiltroTienda(e.target.value)}>
                <option value="TODAS">Todas las tiendas</option>
                <option value="MANDARINA">🍊 Mandarina Republic</option>
                <option value="INDSTORE">🏪 Indstore</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="impr-desde">Desde</label>
              <input id="impr-desde" type="date" className="input py-2 text-sm" value={fechaDesde} disabled={printing}
                onChange={e => setFechaDesde(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <div>
              <label className="label" htmlFor="impr-hasta">Hasta</label>
              <input id="impr-hasta" type="date" className="input py-2 text-sm" value={fechaHasta} disabled={printing}
                onChange={e => setFechaHasta(e.target.value)} />
            </div>
            <div className="flex items-end">
              <button disabled={printing}
                onClick={() => { setFechaDesde(''); setFechaHasta(''); setFiltroTienda('TODAS'); setBusqueda(''); setFiltroImpresion(F_PENDIENTES) }}
                className="btn-ghost text-xs w-full py-2.5 disabled:opacity-50">Limpiar filtros</button>
            </div>
          </div>
      </BarraFiltros>

      <div ref={contenedorRef} className="flex-1 overflow-y-auto pb-24">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <AvisoFiltros visible={avisoFiltro} onLimpiar={limpiarFiltros} onOcultar={ocultarAviso} />
          {loading ? (
            <div className="flex justify-center py-12" role="status">
              <div className="w-8 h-8 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
              <span className="sr-only">Cargando…</span>
            </div>
          ) : loadError ? (
            <div className="card p-8 text-center">
              <div className="text-3xl mb-3">⚠️</div>
              <p className="text-red-400 text-sm mb-1">No se pudo cargar la lista</p>
              <p className="text-gray-600 text-xs mb-4">{loadError}</p>
              <button onClick={loadPedidos} className="btn-ghost text-xs px-4 py-2">Reintentar</button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="card p-8 text-center text-gray-600">
              <div className="text-3xl mb-3">{filtroImpresion === F_PENDIENTES ? '✅' : '🏭'}</div>
              {filtroImpresion === F_PENDIENTES
                ? 'No hay pedidos pendientes de imprimir'
                : 'No hay pedidos con estos filtros'}
            </div>
          ) : (
            <div className={`space-y-2 ${printing ? 'opacity-50 pointer-events-none' : ''}`}>
              {filtered.map(p => {
                const cliente = clientes[p.CLIENTE_ID] || {}
                const isSelected = selected.has(p.PEDIDO_ID)
                const yaImpreso = !!p.FECHA_IMPRESION_PRODUCCION
                return (
                  // content-visibility: la lista no se pagina (puede tener cientos);
                  // el navegador se salta pintar las tarjetas fuera de pantalla.
                  // No cambia qué se muestra ni el orden.
                  <button key={p.PEDIDO_ID} onClick={() => toggleSelect(p)} disabled={printing}
                    aria-pressed={isSelected}
                    style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 88px' }}
                    className={`w-full card p-4 flex items-center gap-4 transition-colors text-left
                      ${isSelected ? 'border-mandarina-500 bg-mandarina-500/5' : yaImpreso ? 'border-amber-700/40' : 'hover:border-gray-700'}`}>
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center flex-shrink-0 transition-colors
                      ${isSelected ? 'bg-mandarina-500 border-mandarina-500' : 'border-gray-600'}`}>
                      {isSelected && <span className="text-white text-xs font-bold" aria-hidden="true">✓</span>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-mono text-sm font-medium text-white">{p.PEDIDO_ID}</span>
                        <span className="text-xs">{p.TIENDA_ID === 'MANDARINA' ? '🍊' : '🏪'}</span>
                        <span className={`badge text-xs ${p.ESTADO_PEDIDO === 'EN_FABRICA' ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                          {p.ESTADO_PEDIDO === 'EN_FABRICA' ? 'EN PRODUCCIÓN' : 'PEND. FÁBRICA'}
                        </span>
                        {yaImpreso && (
                          <span className="badge text-xs bg-amber-500/20 text-amber-400"
                            title={`Impreso por ${p.IMPRESO_POR || '—'}`}>
                            🖨️ Impreso {formatFechaHumana(p.FECHA_IMPRESION_PRODUCCION) || 'sin fecha'}
                            {p.IMPRESO_POR ? ` · ${p.IMPRESO_POR}` : ''}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500">
                        {cliente.NOMBRE || '…'} · {p.items?.length || 0} prendas · ${parseFloat(p.MONTO_TOTAL||0).toFixed(2)}
                      </div>
                    </div>
                    <div className="text-right text-xs text-gray-500 flex-shrink-0">
                      {formatFechaHumana(p.FECHA_PEDIDO) || '-'}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Margen seguro abajo: en el iPhone la barra de gestos tapaba el botón. */}
      <div className="fixed bottom-0 left-0 right-0 md:left-56 bg-gray-950/95 backdrop-blur border-t border-gray-800 p-4"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
        <button onClick={printSelected} disabled={selected.size === 0 || printing}
          className="btn-primary w-full flex items-center justify-center gap-2"
          style={{ opacity: selected.size === 0 ? 0.5 : 1 }}>
          {printing ? `⏳ ${printProgress || 'Preparando…'}` : `🖨️ Imprimir ${selected.size > 0 ? `${selected.size} pedido(s)` : ''}`}
        </button>
        {/* El avance ("Generando hoja 2 de 5…") cambia dentro de un botón
            deshabilitado y el lector no lo anuncia; esta copia invisible sí. */}
        <span className="sr-only" aria-live="polite">{printing ? (printProgress || 'Preparando…') : ''}</span>
        {printing ? (
          <button onClick={() => { cancelarRef.current = true; setCancelando(true) }}
            className="w-full text-center text-gray-500 hover:text-white text-xs mt-2">
            {cancelando ? 'Cancelando al terminar el pedido actual…' : 'Cancelar'}
          </button>
        ) : selected.size === 0 && (
          <p className="text-center text-gray-600 text-xs mt-2">Selecciona al menos un pedido</p>
        )}
      </div>

      {/* Zona de render oculto — cada página tiene su propio ID atómico.
          La paginación de confección se hace aquí con paginarItems, no dentro
          del componente, para que cada sub-página sea un div independiente
          que html2canvas capture por separado sin hojas en blanco.
          Solo se monta el pedido que se está capturando (ver renderIds). */}
      <div style={{ position:'fixed', top:'-9999px', left:'-9999px', width:'794px', backgroundColor:'white', fontFamily:"'Helvetica Neue', Arial, sans-serif" }}>
        {loteCorte && <HojaCorte resumen={loteCorte} fecha={hoyLargo()} />}
        {pedidosARenderizar.map(pedido => {
          const cliente = clientes[pedido.CLIENTE_ID] || {}
          const items = pedido.items || []
          const tiendaColor = pedido.TIENDA_ID === 'MANDARINA' ? '#FF6B00' : '#E91E8C'
          const paginas = paginarItems(items, pedido.INSTRUCCIONES)
          const totalPagConf = paginas.length
          const hojasDespacho = paginarDespacho(items, pedido.INSTRUCCIONES)

          return (
            <div key={pedido.PEDIDO_ID}>
              {/* Hoja(s) de despacho (paquete + funda) — 1 div atómico por hoja */}
              {hojasDespacho.map((hoja, gIdx) => (
                <div key={gIdx} id={`pdf-${pedido.PEDIDO_ID}-despacho-${gIdx}`} style={{ width:'794px' }}>
                  <HojaDespachoPagina pedido={pedido} items={items} cliente={cliente} hoja={hoja}
                    paginaActual={gIdx + 1} totalPaginas={hojasDespacho.length} />
                </div>
              ))}

              {/* Hojas confección — 1 div atómico por sub-página */}
              {paginas.map((pag, pIdx) => (
                <div key={pIdx} id={`pdf-${pedido.PEDIDO_ID}-conf-${pIdx}`} style={{ width:'794px' }}>
                  <PdfConfeccionPagina
                    pedido={pedido}
                    items={pag.items}
                    tiendaColor={tiendaColor}
                    paginaActual={pIdx + 1}
                    totalPaginas={totalPagConf}
                    offsetIdx={pag.offset}
                    esUltimaPagina={pIdx === totalPagConf - 1}
                  />
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
