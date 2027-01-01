'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import ConsultarGuia from '@/components/ConsultarGuia'
import ItemDetalle from '@/components/pedido/ItemDetalle'
import { ESTADO_LABELS, ESTADO_LABELS_LARGO } from '@/lib/labels'
import { parseFecha, formatFechaHumana, formatFechaCorta } from '@/lib/parseFecha'
import { PdfConfeccion, PdfConfeccionPagina, paginarItems } from '@/components/pedido/PdfPedido'
import { HojaCliente, HojaClientePagina } from '@/components/pedido/HojaCliente'
import { HojaDespacho, HojaDespachoPagina } from '@/components/pedido/HojaDespacho'
import { AvisoInstrucciones } from '@/components/pedido/Instrucciones'
import { fotosCliente, paginarDespacho, avisoColorPendiente, FOTO_CLIENTE } from '@/lib/hojasPedido'
import TextoLineas from '@/components/pedido/TextoLineas'
import PdfScaler from '@/components/pedido/PdfScaler'
import ConversacionPanel from '@/components/pedido/ConversacionPanel'
import Origen from './Origen'
import { capturarFotosCliente, pesoKbDataUrl, dejarPintar, pdfDataUrlDesdeIds, ponerEnlaces } from '@/lib/generarPdf'
import EnlaceMapa from '@/components/maps/EnlaceMapa'
import { linkGoogleMaps, direccionSinUrl } from '@/lib/ubicacionMapa'
import { enviarHojaPedido, avisarHojaFallida } from '@/lib/aviso-padre'
import { numeroWhatsapp, mensajeWhatsappPedido, urlWhatsapp, dataUrlABlob } from '@/lib/whatsappPedido'
import { botonFactura } from '@/lib/facturas-visibilidad'
import { CORREO_AUTOMATICO_ACTIVO, entraEnAutomatico } from '@/lib/correoPedido'
import { MOTIVOS, etiquetaMotivo } from '@/lib/motivos-factura'
import { pideConfirmacion } from '@/lib/estados-finales'
import { useTeclaEscape } from '@/lib/useTeclaEscape'
import InputDinero from '@/components/InputDinero'
import { LLAVE_AVISO_STOCK } from '@/lib/itemSucursal'

export default function PedidoDetailPage() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const isNew = searchParams.get('nuevo') === '1'
  const fromHistorial = searchParams.get('from') === 'historial'
  // Con embed=1 esta pantalla vive dentro del panel del inbox. Se llega acá justo
  // después de crear el pedido desde el formulario, que conserva el parámetro al
  // navegar. Es un cambio de presentación, NO de permisos.
  const esEmbed = searchParams.get('embed') === '1'
  // Con autoenviar=1 (y embed) la hoja se manda SOLA al terminar de cargar: es el
  // botón «📤 Enviar» del historial del inbox, que abre esta pantalla escondida.
  // El «¿seguro?» lo pregunta el inbox antes de abrirla.
  const autoEnviar = esEmbed && searchParams.get('autoenviar') === '1'
  // ?correoprueba=1 (solo ADMIN): el botón ✉️ manda al email de quien la pide, no al cliente.
  const correoPrueba = searchParams.get('correoprueba') === '1'
  const autoEnviadoRef = useRef(false)
  const [user, setUser] = useState(null)
  const [decidiendoPago, setDecidiendoPago] = useState(null) // transferencia de la tienda: confirmando/rechazando
  const [pedido, setPedido] = useState(null)
  const [items, setItems] = useState([])
  const [cliente, setCliente] = useState(null)
  const [loading, setLoading] = useState(true)
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [generatingPdf, setGeneratingPdf] = useState(false)
  const [showPdfPreview, setShowPdfPreview] = useState(false)
  const [sinStock, setSinStock] = useState([])              // prendas de sucursal que ya no estaban
  const [vistaHojas, setVistaHojas] = useState('cliente')   // 'cliente' (fotos) | 'impresas'
  const [logs, setLogs] = useState([])
  useEffect(() => {
    try {
      const a = JSON.parse(sessionStorage.getItem(LLAVE_AVISO_STOCK) || 'null')
      if (a?.id !== params.id) return
      setSinStock(a.lineas || [])
      sessionStorage.removeItem(LLAVE_AVISO_STOCK)
    } catch { /* sin almacenamiento */ }
  }, [params.id])
  const [showBitacora, setShowBitacora] = useState(false)
  // ☠️ El hueco que deja la barra fija del fondo se MIDE, no se adivina.
  //
  // Era `pb-32 md:pb-24` (128 / 96 px) contra una barra que cambia de alto según
  // quién mira y cómo está el pedido: `esEmbed` suma la fila de "Enviar al
  // cliente", ADMIN suma "Editar productos" y una factura pendiente suma
  // "Generar FACTURA SRI". Con tres filas la barra pasa de 170 px y tapaba lo
  // último de la página — la Bitácora, que es justo lo que queda al final.
  //
  // Un número fijo vuelve a quedarse corto en cuanto alguien agregue una fila, y
  // el síntoma es contenido invisible: nadie reporta lo que no ve.
  const [altoBarra, setAltoBarra] = useState(0)
  const observadorBarra = useRef(null)
  // Ref de CALLBACK, no un efecto sin dependencias: así el observador se engancha
  // una sola vez cuando la barra entra al DOM, en vez de crearse y destruirse en
  // cada pintado. Esta pantalla ya pagó una vez el precio de repintar de más.
  const barraRef = useCallback((nodo) => {
    observadorBarra.current?.disconnect()
    if (!nodo) return
    const medir = () => setAltoBarra(nodo.offsetHeight)
    medir()
    if (typeof ResizeObserver === 'undefined') return  // navegador viejo: queda la medida inicial
    observadorBarra.current = new ResizeObserver(medir)
    observadorBarra.current.observe(nodo)
  }, [])
  const [fotoComprobanteAbierta, setFotoComprobanteAbierta] = useState(null)
  const [showConversacion, setShowConversacion] = useState(false)
  const [showModalAbono, setShowModalAbono] = useState(false)
  const [abonoTipo, setAbonoTipo] = useState('EFECTIVO')
  const [abonoMonto, setAbonoMonto] = useState('')
  const [abonoNotas, setAbonoNotas] = useState('')
  const [abonoFoto, setAbonoFoto] = useState(null)
  const [abonoFotoPreview, setAbonoFotoPreview] = useState(null)
  const [guardandoAbono, setGuardandoAbono] = useState(false)
  // Corregir un abono ya registrado (solo ADMIN): { PAGO_ID, tipo, monto, notas, original }
  const [pagoEditando, setPagoEditando] = useState(null)
  const [guardandoEdicionPago, setGuardandoEdicionPago] = useState(false)
  // Envío de la hoja al chat. Solo existe en modo embed (ver enviarHojaAlInbox).
  const [enviandoHoja, setEnviandoHoja] = useState(false)
  const [hojaEstado, setHojaEstado] = useState(null)   // { tipo: 'ok'|'error', texto }
  // Botón 📱 WA: texto + foto de la hoja (27-nov-2026).
  const [enviandoWa, setEnviandoWa] = useState(false)
  const [waEstado, setWaEstado] = useState(null)       // { tipo, texto, url? }
  const [waCompartir, setWaCompartir] = useState(null) // { archivo, texto } listo para compartir
  // ✉️ Hoja por correo (9-dic-2026): sale sola al guardar (MANDARINA) y se reenvía a mano.
  const [enviandoCorreo, setEnviandoCorreo] = useState(false)
  const [correoEstado, setCorreoEstado] = useState(null)  // { tipo: 'ok'|'error'|'info', texto }
  const correoAutoRef = useRef(false)

  useEffect(() => {
    const stored = localStorage.getItem('mp_user')
    if (!stored) { router.push('/'); return }
    const u = JSON.parse(stored)
    setUser(u)
    loadPedido(u)
  }, [])

  // Al desmontar la pantalla, soltar el observador de la barra.
  useEffect(() => () => observadorBarra.current?.disconnect(), [])

  // Escape cierra el diálogo que esté ENCIMA (la foto se abre sobre los otros).
  // Va antes de los `return` tempranos: un hook no puede quedar detrás de un if.
  // Mientras se guarda una corrección no se cierra, igual que al tocar el fondo.
  useTeclaEscape(
    !!(fotoComprobanteAbierta || pagoEditando || showModalAbono || showPdfPreview),
    () => {
      if (fotoComprobanteAbierta) return setFotoComprobanteAbierta(null)
      if (pagoEditando) { if (!guardandoEdicionPago) setPagoEditando(null); return }
      if (showModalAbono) return setShowModalAbono(false)
      if (showPdfPreview) return setShowPdfPreview(false)
    }
  )

  const [descartandoFactura, setDescartandoFactura] = useState(false)
  const [eligiendoMotivo, setEligiendoMotivo] = useState(false)
  const [motivoFactura, setMotivoFactura] = useState('')
  const [notaFactura, setNotaFactura] = useState('')

  /** Marca o desmarca "esta factura no se va a emitir". Solo ADMIN. */
  async function cambiarDescarteFactura(descartada) {
    setDescartandoFactura(true)
    try {
      const res = await fetch('/api/factura/descartar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-mp-usuario-id': user?.id || '' },
        body: JSON.stringify({ pedidoId: pedido.PEDIDO_ID, descartada, motivo: motivoFactura, nota: notaFactura }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(d.error || `Error ${res.status}`)
      setEligiendoMotivo(false); setMotivoFactura(''); setNotaFactura('')
      // Se recarga del servidor en vez de tocar el estado a mano: así lo que se
      // ve es lo que quedó guardado, no lo que creemos que quedó.
      await loadPedido()
    } catch (e) {
      alert(`No se pudo guardar: ${e.message}`)
    } finally { setDescartandoFactura(false) }
  }

  async function loadPedido(u = user) {
    try {
      // La cabecera de sesión permite al servidor filtrar por propiedad: un
      // VENDEDOR solo puede abrir sus propios pedidos (si no, responde 403).
      const res = await fetch(`/api/pedidos/${params.id}`, { headers: { 'x-mp-usuario-id': u?.id || '' } })
      const data = await res.json()
      const p = data.pedido
      if (!p) { setNoEncontrado(true); return }
      setNoEncontrado(false)
      setPedido({ ...p, pagos: Array.isArray(p.pagos) ? p.pagos : [], items: Array.isArray(p.items) ? p.items : [] })
      setItems(Array.isArray(p.items) ? p.items : [])
      const cr = await fetch(`/api/clientes?id=${encodeURIComponent(p.CLIENTE_ID || '')}`)
      const cd = await cr.json()
      setCliente(cd.clientes?.[0] || null)
      const lr = await fetch(`/api/pedidos/logs?pedidoId=${params.id}`)
      const ld = await lr.json()
      setLogs(ld.logs || [])
    } finally { setLoading(false) }
  }

  const H2C ={ scale:2, useCORS:true, allowTaint:true, backgroundColor:'#ffffff', width:794, windowWidth:794, scrollX:0, scrollY:0, logging:false }

  async function generatePDF() {
    setGeneratingPdf(true)
    try {
      const { jsPDF } = await import('jspdf')
      const html2canvas = (await import('html2canvas')).default
      const pdf = new jsPDF({ unit:'mm', format:'a4', orientation:'portrait' })
      let primera = true

      let omitidas = 0
      async function capturar(id) {
        const el = document.getElementById(id)
        // Antes salía en silencio: el PDF perdía hojas y nadie se enteraba.
        if (!el) { omitidas++; return }
        await new Promise(r => setTimeout(r, 40))
        const canvas = await html2canvas(el, H2C)
        const img = canvas.toDataURL('image/jpeg', 0.92)
        if (!primera) pdf.addPage()
        pdf.addImage(img, 'JPEG', 0, 0, 210, 297)
        ponerEnlaces(pdf, el)
        primera = false
        canvas.width = 1; canvas.height = 1
      }

      // El PDF es lo que se IMPRIME: despacho y confección. Las fotos del cliente
      // van por WhatsApp o correo.
      const nDespacho = paginarDespacho(items, pedido.INSTRUCCIONES).length
      for (let i = 0; i < nDespacho; i++) await capturar(`pdf-despacho-${i}`)
      const nPags = paginarItems(items, pedido.INSTRUCCIONES).length
      for (let i = 0; i < nPags; i++) await capturar(`pdf-conf-${i}`)

      if (primera) { alert('No se pudo generar ninguna hoja del PDF.'); return }
      if (omitidas > 0) alert(`Atención: ${omitidas} hoja(s) no se pudieron generar.`)
      pdf.save(`${pedido.PEDIDO_ID}.pdf`)
    } catch(e) { alert('Error PDF: ' + e.message) }
    finally { setGeneratingPdf(false) }
  }

  // Con un color «Pendiente» el cliente no puede revisar su pedido: se avisa antes
  // de mandarle nada. Devuelve false si el vendedor prefiere corregirlo primero.
  function seguirConColorPendiente() {
    const aviso = avisoColorPendiente(items)
    return !aviso || window.confirm(`⚠️ ${aviso}.\n\nEl cliente no va a ver qué color le toca. ¿Enviar igual?`)
  }

  async function descargarFotos(fotos) {
    for (let i = 0; i < fotos.length; i++) {
      const a = document.createElement('a')
      a.href = fotos[i]
      a.download = `${pedido.PEDIDO_ID}${fotos.length > 1 ? `-${i + 1}` : ''}.jpg`
      a.click()
      // Sin la pausa el navegador se queda solo con la última.
      await new Promise(r => setTimeout(r, 250))
    }
  }

  // 📱 WA (27-nov-2026): texto + foto de la hoja del cliente. wa.me no lleva
  // fotos, así que (ver lib/whatsappPedido.js):
  //  - celular → menú de compartir del teléfono con la foto y el texto;
  //  - computadora → la foto va al portapapeles y WhatsApp se abre con el texto;
  //    allá se pega con Ctrl+V. Con varias fotos se descargan (el portapapeles
  //    solo guarda una) y se arrastran juntas al chat. Nunca en silencio: el aviso dice qué pasó.
  async function sendWhatsApp() {
    if (enviandoWa) return
    if (!cliente) { alert('No hay datos del cliente'); return }
    const num = numeroWhatsapp(cliente.CELULAR)
    if (!num) { alert('El cliente no tiene celular'); return }
    if (!seguirConColorPendiente()) return
    const texto = mensajeWhatsappPedido({ cliente, pedido })
    const url = urlWhatsapp(num, texto)
    const ids = fotosCliente(items).map((_, i) => `pdf-gracias-${i}`)
    const capturar = async () => { await dejarPintar(); return (await capturarFotosCliente(ids)).fotos }
    const esCelular = typeof window.matchMedia === 'function'
      && window.matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function'

    setEnviandoWa(true); setWaEstado(null); setWaCompartir(null)
    try {
      if (esCelular) {
        const fotos = await capturar()
        const archivos = await Promise.all(fotos.map(async (f, i) =>
          new File([await dataUrlABlob(f)], `${pedido.PEDIDO_ID}${fotos.length > 1 ? `-${i + 1}` : ''}.jpg`, { type: 'image/jpeg' })))
        if (!navigator.canShare?.({ files: archivos })) {
          window.open(url, '_blank')
          setWaEstado({ tipo: 'error', texto: '⚠️ Este celular no deja compartir fotos desde el navegador: se abrió WhatsApp solo con el texto. Descarga las fotos desde 👁️ PDF.' })
          return
        }
        await compartirEnCelular({ archivos, texto })
        return
      }

      if (ids.length > 1) {
        await descargarFotos(await capturar())
        const ventana = window.open(url, '_blank')
        setWaEstado({ tipo: 'ok', texto: `⬇️ Se descargaron ${ids.length} fotos. Arrástralas juntas al chat de WhatsApp, en orden.`, url: ventana ? null : url })
        return
      }

      // Computadora. El portapapeles se pide YA (dentro del clic) con la foto
      // como promesa: si se espera a tenerla, el navegador niega el permiso.
      let copiada = false, motivo = ''
      try {
        if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) throw new Error('este navegador no copia fotos')
        const png = capturar().then(([jpg]) => dataUrlABlob(jpg, 'image/png'))
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
        copiada = true
      } catch (e) { motivo = e?.message || 'error desconocido' }

      let descargada = false
      if (!copiada) {
        // Plan B: bajar la foto para arrastrarla al chat.
        try {
          await descargarFotos(await capturar())
          descargada = true
        } catch (e) { motivo += ` · ${e?.message || 'tampoco se pudo descargar'}` }
      }
      const ventana = window.open(url, '_blank')
      const enlace = ventana ? null : url   // ventana bloqueada: queda el enlace
      setWaEstado(copiada
        ? { tipo: 'ok', texto: '📋 Hoja copiada. En el chat de WhatsApp pégala con Ctrl+V: el texto queda como pie de foto.', url: enlace }
        : descargada
          ? { tipo: 'error', texto: `⚠️ No se pudo copiar la foto (${motivo}). Se descargó la hoja: arrástrala al chat de WhatsApp.`, url: enlace }
          : { tipo: 'error', texto: `⚠️ NO se preparó la foto (${motivo}). WhatsApp va solo con el texto.`, url: enlace })
    } catch (e) {
      window.open(url, '_blank')
      setWaEstado({ tipo: 'error', texto: `⚠️ NO se preparó la foto — se abrió WhatsApp solo con el texto. ${e?.message || 'error desconocido'}` })
    } finally {
      setEnviandoWa(false)
    }
  }

  // Compartir pide un toque "fresco": si la foto tardó en prepararse, el
  // teléfono lo niega y queda un botón para tocar de nuevo (ya con la foto lista).
  async function compartirEnCelular({ archivos, texto }) {
    // Algunas versiones de WhatsApp botan el texto al recibir una foto: queda
    // copiado por si hay que pegarlo.
    navigator.clipboard?.writeText?.(texto).catch(() => {})
    try {
      await navigator.share({ files: archivos, text: texto })
      setWaCompartir(null)
      setWaEstado({ tipo: 'ok', texto: '✅ Listo. Si el texto no salió junto a la foto, ya está copiado: pégalo en el chat.' })
    } catch (e) {
      if (e?.name === 'AbortError') { setWaCompartir(null); setWaEstado(null); return }
      if (e?.name === 'NotAllowedError') {
        setWaCompartir({ archivos, texto })
        setWaEstado({ tipo: 'ok', texto: '📸 La hoja está lista. Toca «Compartir por WhatsApp» y elige el chat del cliente.' })
        return
      }
      setWaEstado({ tipo: 'error', texto: `⚠️ No se pudo compartir: ${e?.message || 'error desconocido'}` })
    }
  }

  // Manda la hoja del cliente al inbox como foto, para que la reenvíe por
  // WhatsApp. SOLO tiene sentido en modo embed: fuera del iframe no hay a quién
  // pasársela, y por eso el botón ni se pinta (ver la barra de abajo).
  //
  // Se capturan los MISMOS nodos que ya usa el PDF (`pdf-gracias-N`, la zona
  // oculta del final de esta pantalla), así que la foto y el PDF salen del mismo
  // diseño: si un día cambia la hoja, cambian los dos juntos.
  async function enviarHojaAlInbox(opciones) {
    if (enviandoHoja) return       // doble click = dos fotos al chat
    const automatico = opciones?.automatico === true   // un onClick pasa el evento, no esto
    // Preguntar antes, a pedido de Rodrigo: esto le manda una foto a un cliente
    // REAL por WhatsApp y no hay forma de deshacerlo. El botón está justo debajo
    // de la hoja, o sea al alcance de un clic distraído mientras se revisa el
    // pedido. Un "¿seguro?" cuesta un segundo; un envío equivocado no se borra.
    // En automático ya lo preguntó el inbox.
    const pendiente = avisoColorPendiente(items)
    if (automatico && pendiente) {
      // Acá nadie puede contestar un «¿enviar igual?»: se le dice al inbox por qué.
      avisarHojaFallida({ pedidoId: pedido?.PEDIDO_ID || params.id, motivo: `${pendiente}. Ponle el color, o abre el pedido y envíala desde ahí` })
      return
    }
    if (!automatico && !window.confirm(`${pendiente ? `⚠️ ${pendiente}.\n\n` : ''}¿Estás seguro que quieres enviar la foto del pedido al cliente?`)) return
    setEnviandoHoja(true)
    setHojaEstado(null)
    try {
      const ids = fotosCliente(items).map((_, i) => `pdf-gracias-${i}`)
      // Que el botón alcance a mostrar que está trabajando ANTES de que
      // html2canvas bloquee el hilo (puede tardar un par de segundos).
      await dejarPintar()
      const { fotos, apilada } = await capturarFotosCliente(ids)
      const r = enviarHojaPedido({ pedidoId: pedido.PEDIDO_ID, imagen: apilada, imagenes: fotos })
      if (!r.ok) throw new Error(r.motivo)
      setHojaEstado({
        tipo: 'ok',
        texto: `✅ Enviado al chat (${fotos.length === 1 ? '1 foto' : `${fotos.length} fotos`} · ${fotos.reduce((s, f) => s + pesoKbDataUrl(f), 0)} KB)`,
      })
    } catch (e) {
      // Nunca en silencio: si el vendedor cree que mandó la hoja y no salió, el
      // cliente se queda esperando algo que nadie va a volver a mandar.
      setHojaEstado({
        tipo: 'error',
        texto: `⚠️ NO se envió la hoja — el cliente no la recibió. ${e?.message || 'error desconocido'}`,
      })
      // En automático esta pantalla está escondida: el fallo viaja al inbox.
      if (automatico) avisarHojaFallida({ pedidoId: pedido?.PEDIDO_ID || params.id, motivo: e?.message })
    } finally {
      setEnviandoHoja(false)
    }
  }

  // ?autoenviar=1: mandar la hoja UNA vez, cuando el pedido y sus prendas ya
  // cargaron. La pausa deja que la zona oculta de las hojas (y sus fotos) se pinte
  // antes de capturarla. Si el pedido no existe, se le avisa al inbox igual.
  useEffect(() => {
    if (!autoEnviar || autoEnviadoRef.current || loading) return
    autoEnviadoRef.current = true
    if (!pedido) { avisarHojaFallida({ pedidoId: params.id, motivo: noEncontrado ? 'el pedido no existe o no tienes permiso' : 'no se pudo cargar el pedido' }); return }
    // Sin clearTimeout a propósito: si `pedido` cambia en la espera, la limpieza
    // cancelaría el envío y el candado (autoEnviadoRef) ya no dejaría reintentar.
    setTimeout(async () => {
      // El inbox cierra esta pantalla oculta apenas recibe la hoja: el correo va
      // ANTES, con tope de 10 s para que nunca frene la hoja del chat.
      if (CORREO_AUTOMATICO_ACTIVO && String(pedido.TIENDA_ID || '').toUpperCase() === 'MANDARINA' && entraEnAutomatico(pedido.FECHA_PEDIDO)) {
        await Promise.race([enviarCorreoHoja({ automatico: true }), new Promise((r) => setTimeout(r, 10000))])
      }
      enviarHojaAlInbox({ automatico: true })
    }, 1500)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- corre una sola vez (candado)
  }, [autoEnviar, loading, pedido])

  // ✉️ Manda la hoja del CLIENTE en PDF al correo del cliente (desde info@ por
  // Zoho, ver lib/correo.js). Se arma acá porque la hoja es la misma del ⬇️ PDF.
  // Automático: al abrir la ficha recién creada (?nuevo=1), como la factura.
  // El servidor tiene candado: un solo automático por pedido, aunque se recargue.
  // Nunca en silencio: el resultado queda pintado sobre la barra de abajo.
  async function enviarCorreoHoja(opciones) {
    if (enviandoCorreo) return
    const automatico = opciones?.automatico === true
    if (!automatico && !correoPrueba) {
      if (!cliente?.EMAIL) { alert('El cliente no tiene email.'); return }
      if (!seguirConColorPendiente()) return
      if (!window.confirm(`¿Mandar la hoja del pedido por correo a ${cliente.EMAIL}?`)) return
    }
    setEnviandoCorreo(true)
    if (!automatico) setCorreoEstado(null)
    try {
      const ids = fotosCliente(items).map((_, i) => `pdf-gracias-${i}`)
      await dejarPintar()
      const pdf = await pdfDataUrlDesdeIds(ids)
      const res = await fetch(`/api/pedidos/${encodeURIComponent(pedido.PEDIDO_ID)}/correo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pdf, automatico, prueba: correoPrueba && !automatico }),
      })
      const d = await res.json().catch(() => ({}))
      if (d.omitido) {
        // Otra tienda (YAW/IND): no se dice nada. Sin email: se avisa.
        if (!d.silencioso) setCorreoEstado({ tipo: 'info', texto: `✉️ ${d.error}` })
        return
      }
      if (!res.ok || !d.ok) throw new Error(d.error || `Error ${res.status}`)
      setCorreoEstado({ tipo: 'ok', texto: d.yaEnviado ? `✉️ La hoja ya se había enviado a ${d.para}` : `✉️ Hoja enviada por correo a ${d.para}` })
    } catch (e) {
      setCorreoEstado({ tipo: 'error', texto: `⚠️ La hoja NO salió por correo — el cliente no la recibió. ${e?.message || 'error desconocido'}` })
    } finally {
      setEnviandoCorreo(false)
    }
  }

  // Ficha recién creada → correo automático UNA vez, cuando ya cargaron pedido,
  // prendas y cliente (la pausa deja pintar la zona oculta de las hojas).
  useEffect(() => {
    if (!CORREO_AUTOMATICO_ACTIVO || !isNew || correoAutoRef.current || loading || !pedido) return
    if (String(pedido.TIENDA_ID || '').toUpperCase() !== 'MANDARINA') return
    correoAutoRef.current = true
    setTimeout(() => { enviarCorreoHoja({ automatico: true }) }, 1800)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- corre una sola vez (candado)
  }, [isNew, loading, pedido])

  const [enviandoFactura, setEnviandoFactura] = useState(false)
  // Cambio de estado del pedido (combo de ADMIN). Los estados finales se
  // confirman en línea, y si el servidor lo rechaza se dice por qué.
  const [estadoPorConfirmar, setEstadoPorConfirmar] = useState(null)
  const [guardandoEstado, setGuardandoEstado] = useState(false)
  const [estadoAviso, setEstadoAviso] = useState(null)   // { tipo: 'ok'|'error', texto }
  const [facturaEnviada, setFacturaEnviada]   = useState(false)
  const [facturaError,   setFacturaError]     = useState('')

  async function emitirFactura() {
    if (!cliente) return alert('No hay datos del cliente')
    if (!cliente.EMAIL) return alert('El cliente no tiene email — necesario para la factura')
    if (!cliente.CEDULA) return alert('El cliente no tiene cédula')

    // Emitir al SRI NO se deshace. Se confirma con los datos reales, mismo
    // patrón que al crear el pedido (nuevo-pedido/page.js:479).
    const total = parseFloat(pedido.MONTO_TOTAL || 0)
    const ok = window.confirm(
      '🧾 Se emitirá FACTURA ELECTRÓNICA al SRI\n\n' +
      `Pedido: ${pedido.PEDIDO_ID}\n` +
      `Cliente: ${cliente.NOMBRE || '(sin nombre)'}\n` +
      `${String(cliente.CEDULA).trim().length === 13 ? 'RUC' : 'Cédula'}: ${cliente.CEDULA}\n` +
      `Total: $${total.toFixed(2)}\n\n` +
      'Esto NO se puede deshacer.'
    )
    if (!ok) return

    setEnviandoFactura(true); setFacturaError('')
    try {
      const cedula = String(cliente.CEDULA).trim()

      // Por la ruta del servidor, que es la unica que habla con Datil.
      //
      // Antes este boton le pegaba al webhook de Make DESDE EL NAVEGADOR y daba
      // por emitida la factura con solo ver un 200. Dos problemas: el servidor
      // nunca se enteraba (asi que un fallo no podia llegar al tablero de
      // ERRORES), y un webhook de Make con el escenario apagado contesta 200
      // igual. Desde el 28-jul este boton decia "Factura emitida" sin emitir
      // absolutamente nada.
      const res = await fetch('/api/factura/emitir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pedidoId: pedido.PEDIDO_ID,
          montoTotal: total,
          tipoId: cedula.length === 13 ? '04' : '05',   // 13 digitos = RUC
          cliente: {
            nombre:  cliente.NOMBRE,
            cedula,
            email:   cliente.EMAIL,
            celular: (cliente.CELULAR || '').replace(/\D/g, ''),
          },
        }),
      })

      const d = await res.json().catch(() => ({}))
      // Un 200 no basta: la factura existe cuando Datil devolvio su id.
      if (!res.ok || !d.ok) throw new Error(d.error || `Error ${res.status}`)
      setFacturaEnviada(true)
      // Recargar para que se vea el RIDE de verdad, no un cartel que dice que
      // salió. Un "✅ emitida" sin la prueba al lado es exactamente lo que dejó
      // pasar 13 días de facturación muerta.
      await loadPedido()
      // Log en bitácora
      await fetch(`/api/pedidos/${pedido.PEDIDO_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ _log: `Factura ${d.numero || d.datilId} emitida a ${cliente.EMAIL} · ${total.toFixed(2)}`, _usuarioId: user?.id }),
      }).catch(() => {})
    } catch(e) {
      setFacturaError(e.message || 'Error al enviar')
    } finally {
      setEnviandoFactura(false)
    }
  }

  function elegirEstado(nuevoEstado) {
    setEstadoAviso(null)
    if (pideConfirmacion(pedido.ESTADO_PEDIDO, nuevoEstado)) { setEstadoPorConfirmar(nuevoEstado); return }
    updateEstado(nuevoEstado)
  }

  // Antes: no miraba la respuesta ni mandaba quién lo hizo. Un 409 («falta
  // confirmar la transferencia») se tragaba en silencio y la bitácora decía SISTEMA.
  async function updateEstado(nuevoEstado) {
    setEstadoPorConfirmar(null)
    if (!nuevoEstado || nuevoEstado === pedido.ESTADO_PEDIDO) return
    setGuardandoEstado(true); setEstadoAviso(null)
    try {
      const res = await fetch(`/api/pedidos/${pedido.PEDIDO_ID}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ESTADO_PEDIDO: nuevoEstado, _usuarioId: user?.id }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setEstadoAviso({ tipo: 'error', texto: `No se cambió el estado. ${d.error || `Error ${res.status}`}` })
      } else {
        setEstadoAviso({ tipo: 'ok', texto: `✓ Estado: ${ESTADO_LABELS_LARGO[nuevoEstado] || nuevoEstado}` })
        setTimeout(() => setEstadoAviso(a => (a?.tipo === 'ok' ? null : a)), 3000)
      }
    } catch {
      setEstadoAviso({ tipo: 'error', texto: 'No se cambió el estado: sin conexión. Intenta otra vez.' })
    } finally {
      setGuardandoEstado(false)
      loadPedido()
    }
  }

  if (!loading && noEncontrado) return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className="text-4xl mb-3">🔒</div>
      <div className="text-white font-medium">Este pedido no está disponible</div>
      <div className="text-sm text-gray-500 mt-1">
        No existe o pertenece a otro vendedor. Si necesitas verlo, pídeselo a un ADMIN.
      </div>
      <button onClick={() => router.back()} className="btn-secondary mt-5 text-sm px-6 py-2">← Volver</button>
    </div>
  )

  if (loading || !pedido) return (
    // role=status: sin él, un lector de pantalla no anuncia que algo está cargando.
    <div className="flex items-center justify-center h-64" role="status">
      <div className="w-8 h-8 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
      <span className="sr-only">Cargando…</span>
    </div>
  )

  async function guardarAbono() {
    if (!abonoMonto || parseFloat(abonoMonto) <= 0) return alert('Ingresa un monto válido')
    if ((abonoTipo === 'TRANSFERENCIA') && !abonoFoto) return alert('Sube el comprobante de transferencia')
    setGuardandoAbono(true)
    try {
      const body = {
        pedidoId: pedido.PEDIDO_ID,
        tipo: abonoTipo,
        monto: abonoMonto,
        notas: abonoNotas,
        vendedorId: user?.id || user?.USUARIO_ID || '',
        vendedorNombre: user?.nombre || user?.NOMBRE || user?.username || '',
        fotoComprobante: abonoFotoPreview || '',
      }
      const res = await fetch('/api/pagos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error al guardar')
      setShowModalAbono(false)
      setAbonoMonto('')
      setAbonoNotas('')
      setAbonoFoto(null)
      setAbonoFotoPreview(null)
      setAbonoTipo('EFECTIVO')
      await loadPedido()
    } catch (e) {
      alert('Error: ' + e.message)
    } finally {
      setGuardandoAbono(false)
    }
  }

  function handleAbonoFoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setAbonoFoto(file)
    const reader = new FileReader()
    reader.onload = ev => setAbonoFotoPreview(ev.target.result)
    reader.readAsDataURL(file)
  }

  // Corregir un abono: SOLO ADMIN. La ruta lo exige igual (requireAdmin); esto
  // solo esconde el botón a quien no puede usarlo.
  const canEditarAbono = user?.rol === 'ADMIN'

  function abrirEdicionPago(pago) {
    setPagoEditando({
      PAGO_ID: pago.PAGO_ID,
      tipo: pago.TIPO_PAGO || 'EFECTIVO',
      monto: String(parseFloat(pago.MONTO || 0)),
      notas: pago.NOTAS || '',
      original: pago,
    })
  }

  async function guardarEdicionPago() {
    if (!pagoEditando) return
    if (!(parseFloat(pagoEditando.monto) > 0)) return alert('El monto tiene que ser mayor a 0. Si el pago sobra, elimínalo.')
    setGuardandoEdicionPago(true)
    try {
      const res = await fetch(`/api/pagos/${pagoEditando.PAGO_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tipo: pagoEditando.tipo, monto: pagoEditando.monto, notas: pagoEditando.notas }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar')
      setPagoEditando(null)
      await loadPedido()
    } catch (e) {
      alert('Error: ' + e.message)
    } finally {
      setGuardandoEdicionPago(false)
    }
  }

  // 🏦 Transferencia de la tienda: SOLO ADMIN confirma (→ producción) o rechaza (→ cancelado).
  async function decidirTransferencia(pago, accion) {
    const monto = `$${parseFloat(pago.MONTO || 0).toFixed(2)}`
    let motivo = ''
    if (accion === 'confirmar') {
      if (!confirm(`¿Confirmas que la transferencia de ${monto} ENTRÓ al banco?\n\nEl pedido pasa a producción, se crea pagado en Shopify y se avisa la venta a Meta.`)) return
    } else {
      motivo = prompt(`¿Por qué rechazas la transferencia de ${monto}? (el pedido se CANCELA)`) ?? null
      if (motivo === null) return
    }
    setDecidiendoPago(pago.PAGO_ID)
    try {
      const res = await fetch(`/api/pagos/${pago.PAGO_ID}/transferencia`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion, motivo }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar')
      if (data.avisos?.length) alert('Listo, pero ojo:\n\n' + data.avisos.join('\n'))
      await loadPedido()
    } catch (e) {
      alert('Error: ' + e.message)
    } finally {
      setDecidiendoPago(null)
    }
  }

  async function eliminarPago() {
    if (!pagoEditando) return
    const o = pagoEditando.original
    const ok = confirm(`¿Eliminar el pago de $${parseFloat(o.MONTO || 0).toFixed(2)} (${o.TIPO_PAGO})?\n\nEl saldo del pedido se recalcula. Queda anotado en la bitácora.`)
    if (!ok) return
    setGuardandoEdicionPago(true)
    try {
      const res = await fetch(`/api/pagos/${pagoEditando.PAGO_ID}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'No se pudo eliminar')
      setPagoEditando(null)
      await loadPedido()
    } catch (e) {
      alert('Error: ' + e.message)
    } finally {
      setGuardandoEdicionPago(false)
    }
  }

  // Pedido de OTRO vendedor (lo abre quien tiene VER_TODAS_LAS_VENTAS): se ve
  // completo pero no se modifica. El servidor lo exige igual (lib/pedidoAjeno.js);
  // esto solo evita ofrecer botones que van a responder 403. (27-nov-2026)
  const esPedidoAjeno = user?.rol === 'VENDEDOR' && !!pedido.VENDEDOR_ID
    && pedido.VENDEDOR_ID !== user?.nombre && pedido.VENDEDOR_ID !== user?.id
  const canAddAbono = ['ADMIN', 'VENDEDOR', 'VENDEDOR_YAW'].includes(user?.rol) && !esPedidoAjeno

  const tiendaColor = pedido.TIENDA_ID === 'MANDARINA' ? '#FF6B00' : '#E91E8C'
  const canEditItems = user?.rol === 'ADMIN' || ['DISEÑO','ESTAMPADO','SUBLIMACION','BORDADO'].includes(user?.rol)
  const montoTotal = parseFloat(pedido.MONTO_TOTAL || 0)
  const montoAbonado = parseFloat(pedido.MONTO_ABONADO || 0)
  const valorEnvio = parseFloat(pedido.VALOR_ENVIO || 0)
  const montoPendiente = montoTotal + valorEnvio - montoAbonado
  const tieneGuia = !!(pedido.GUIA_NUMERO)

  const BANNERS = {
    PENDIENTE_FABRICA: { bg:'bg-yellow-500/10 border-yellow-500/30', icon:'⏳', color:'text-yellow-400', label:'Pendiente Fábrica' },
    EN_FABRICA:        { bg:'bg-blue-500/10 border-blue-500/30',     icon:'🏭', color:'text-blue-400',   label:'En Producción' },
    DESPACHO:          { bg:'bg-purple-500/10 border-purple-500/30', icon:'🚚', color:'text-purple-400', label:'En Despacho' },
    COMPLETADO:        { bg:'bg-green-500/15 border-green-500/50',   icon:'✅', color:'text-green-400',  label:'Completado' },
    ENTREGADO:         { bg:'bg-green-500/10 border-green-500/30',   icon:'✅', color:'text-green-400',  label:'Entregado' },
    CANCELADO:         { bg:'bg-red-500/10 border-red-500/30',       icon:'❌', color:'text-red-400',    label:'Cancelado' },
  }
  const banner = BANNERS[pedido.ESTADO_PEDIDO] || BANNERS.EN_FABRICA

  // Mismo criterio que en nuevo-pedido: suelto en el CRM el contenido va con
  // tope de 672px centrado, porque en una pantalla ancha si no queda larguísimo.
  // Dentro del panel del inbox el ancho ya lo acota el panel, así que el tope
  // solo agregaría vacío a los lados. El aire lateral no se pierde: el `px-4` de
  // los contenedores se conserva.
  const anchoContenido = esEmbed ? 'w-full' : 'max-w-2xl mx-auto'

  return (
    // h-dvh y no h-screen: en el celular 100vh incluye la barra del navegador y
    // el final de la página quedaba escondido detrás de ella.
    <div className="flex flex-col h-dvh md:h-auto">
      <div className="sticky top-0 z-20 bg-gray-950 border-b border-gray-800 px-4 pt-4 pb-3">
        <div className={anchoContenido}>
          <div className="flex items-center gap-3 mb-3">
            {/* Botón solo con flecha: necesita nombre para el lector y 40px de área táctil. */}
            <button onClick={() => router.back()} aria-label="Volver"
              className="text-gray-500 hover:text-white text-lg min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center rounded-lg">
              <span aria-hidden="true">←</span>
            </button>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-display font-bold text-white">{pedido.PEDIDO_ID}</h1>
                <span>{pedido.TIENDA_ID === 'MANDARINA' ? '🍊' : '🏪'}</span>
              </div>
              <div className="text-gray-500 text-sm">{pedido.TIENDA_ID === 'MANDARINA' ? 'Mandarina Republic' : 'Indstore'}</div>
            </div>
            {isNew && <span className="badge bg-green-500/20 text-green-400 text-xs">✅ Creado</span>}
            <div className="text-right flex-shrink-0">
              <div className="text-base font-bold text-white">${montoTotal.toFixed(2)}</div>
              {valorEnvio > 0 && <div className="text-xs text-gray-400">+ ${valorEnvio.toFixed(2)} de envío</div>}
              <div className={`text-sm font-medium ${montoPendiente > 0.01 ? 'text-yellow-400' : 'text-green-400'}`}>
                {montoPendiente > 0.01 ? `Debe $${montoPendiente.toFixed(2)}` : '✓ Pagado'}
              </div>
            </div>
          </div>
          {user?.rol === 'ADMIN' && !fromHistorial ? (
            <div className="space-y-2">
              <select className={`w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-xl px-3 py-2.5 ${guardandoEstado ? 'opacity-50' : ''}`}
                aria-label="Estado del pedido" disabled={guardandoEstado || !!estadoPorConfirmar}
                value={pedido.ESTADO_PEDIDO} onChange={e => elegirEstado(e.target.value)}>
                {Object.entries(ESTADO_LABELS_LARGO).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              {estadoPorConfirmar && (
                <div role="group" aria-label="Confirmar cambio de estado"
                  className="flex items-center gap-2 flex-wrap rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2">
                  <span className="text-sm text-amber-200 flex-1 min-w-[180px]">
                    ¿Pasar {pedido.PEDIDO_ID} a <b>{ESTADO_LABELS_LARGO[estadoPorConfirmar] || estadoPorConfirmar}</b>? Sale de las bandejas del taller.
                  </span>
                  <button onClick={() => updateEstado(estadoPorConfirmar)}
                    className="px-4 min-h-[40px] rounded-lg text-sm font-semibold bg-red-600 text-white hover:bg-red-500">Sí, cambiar</button>
                  <button onClick={() => setEstadoPorConfirmar(null)} autoFocus
                    className="px-4 min-h-[40px] rounded-lg text-sm font-semibold bg-gray-700 text-white hover:bg-gray-600">No</button>
                </div>
              )}
              {estadoAviso && (
                <div role={estadoAviso.tipo === 'error' ? 'alert' : 'status'}
                  className={`text-sm rounded-xl px-3 py-2 ${estadoAviso.tipo === 'error'
                    ? 'bg-red-500/10 border border-red-500/30 text-red-300' : 'text-green-400'}`}>
                  {estadoAviso.tipo === 'error' ? '⚠️ ' : ''}{estadoAviso.texto}
                </div>
              )}
            </div>
          ) : (
            <div className={`flex items-center gap-3 border rounded-xl px-4 py-2.5 ${banner.bg}`}>
              <span className="text-2xl">{banner.icon}</span>
              <span className={`font-bold text-base ${banner.color}`}>{banner.label}</span>
              {tieneGuia && <span className="ml-auto text-xs text-gray-400 font-mono">Guía #{pedido.GUIA_NUMERO}</span>}
            </div>
          )}
        </div>
      </div>

      {/* El pb-* queda de red por si la medición aún no corrió (primer pintado);
          en cuanto mide, manda el alto real + un respiro de 16 px. */}
      <div className="flex-1 overflow-y-auto pb-32 md:pb-24"
        style={altoBarra ? { paddingBottom: altoBarra + 16 } : undefined}>
        <div className={`${anchoContenido} px-4 py-4 space-y-4`}>

          {isNew && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-4">
              <div className="font-semibold text-green-400 mb-3">🎉 Pedido creado exitosamente</div>
              <Link href="/dashboard/nuevo-pedido" className="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-xl bg-mandarina-500 text-white font-medium hover:bg-mandarina-600 transition-colors">
                ➕ Nueva Venta
              </Link>
            </div>
          )}

          {sinStock.length > 0 && (
            <div role="alert" className="bg-yellow-500/10 border border-yellow-500/40 rounded-2xl p-4 text-sm text-yellow-200">
              <div className="font-semibold mb-1">El pedido se creó, pero estas prendas no se descontaron de la sucursal:</div>
              <ul className="list-disc pl-5">{sinStock.map((t) => <li key={t}>{t}</li>)}</ul>
              <p className="mt-2">Confirma que la prenda está antes de entregarla y corrige el stock en Catálogo &gt; Sucursal.</p>
            </div>
          )}

          {tieneGuia && (
            <div className="bg-green-500/10 border-2 border-green-500/40 rounded-2xl p-4">
              <div className="flex items-start gap-4">
                <div className="text-4xl">✅</div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-green-400 font-bold uppercase tracking-wide mb-1">Pedido completado · Guía registrada</div>
                  <div className="text-white font-mono font-bold text-xl mb-0.5"># {pedido.GUIA_NUMERO}</div>
                  <div className="text-gray-400 text-sm">
                    {pedido.GUIA_TRANSPORTISTA}
                    {/* formatFechaCorta y no split(' '): Supabase manda ISO sin espacios y salía la cadena entera */}
                    {pedido.GUIA_FECHA && <span> · Despachado el {formatFechaCorta(pedido.GUIA_FECHA) || pedido.GUIA_FECHA}</span>}
                  </div>
                  <ConsultarGuia numero={pedido.GUIA_NUMERO} transportista={pedido.GUIA_TRANSPORTISTA} className="mt-2" />
                </div>
                {pedido.GUIA_FOTO_URL && (
                  // Enlace y no img con onClick: así se llega con teclado y el
                  // navegador ofrece "abrir en pestaña nueva" como con cualquier link.
                  <a href={pedido.GUIA_FOTO_URL} target="_blank" rel="noopener noreferrer"
                    className="flex-shrink-0 rounded-xl focus-visible:ring-2 focus-visible:ring-mandarina-500/60 outline-none">
                    <img src={pedido.GUIA_FOTO_URL} alt={`Foto de la guía ${pedido.GUIA_NUMERO || ''}`}
                      className="w-20 h-20 rounded-xl object-cover border-2 border-green-500/40 cursor-pointer hover:opacity-80 transition-opacity" />
                  </a>
                )}
              </div>
            </div>
          )}

          {cliente && (
            <div className="card p-4">
              <h3 className="text-sm font-semibold text-white mb-3">👤 Cliente</h3>
              <div className="space-y-1.5 text-sm">
                {[['Nombre',cliente.NOMBRE],['Cédula',cliente.CEDULA],['Celular',cliente.CELULAR],['Email',cliente.EMAIL]].map(([k,v])=>
                  v ? <div key={k} className="flex justify-between"><span className="text-gray-500">{k}</span><span className="text-white">{v}</span></div> : null
                )}
                {(pedido.CIUDAD_PEDIDO||cliente.CIUDAD) && (
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-500 shrink-0">Ciudad</span>
                    <span className="text-white text-right">{pedido.CIUDAD_PEDIDO||cliente.CIUDAD}</span>
                  </div>
                )}
                {(pedido.DIRECCION_TEXTO||pedido.DIRECCION_PEDIDO) && (
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-500 shrink-0">Dirección</span>
                    {linkGoogleMaps(pedido.LATITUD, pedido.LONGITUD) ? (
                      <a href={linkGoogleMaps(pedido.LATITUD, pedido.LONGITUD)} target="_blank" rel="noopener noreferrer"
                        aria-label="Abrir la dirección en Google Maps" className="text-mandarina-400 hover:underline">
                        {/* El link va justo debajo, con sus botones. */}
                        <TextoLineas texto={direccionSinUrl(pedido.DIRECCION_TEXTO||pedido.DIRECCION_PEDIDO)} style={{ textAlign:"right" }} />
                      </a>
                    ) : (
                      <TextoLineas texto={pedido.DIRECCION_TEXTO||pedido.DIRECCION_PEDIDO} style={{ textAlign:"right" }} />
                    )}
                  </div>
                )}
                <EnlaceMapa lat={pedido.LATITUD} lng={pedido.LONGITUD} />
              </div>
            </div>
          )}

          <div className="card">
            <div className="px-4 py-3 border-b border-gray-800">
              <h3 className="text-base font-semibold text-white">👕 Productos ({items.length})</h3>
            </div>
            <div className="divide-y divide-gray-800">
              {items.map(item => (
                <ItemDetalle key={item.ITEM_ID} item={item} readOnly={!canEditItems} canChangeSubestado={canEditItems && !fromHistorial} tiendaColor={tiendaColor} user={user} loadPedido={loadPedido} />
              ))}
            </div>
          </div>

          {/* Factura — feedback de éxito o error */}
          {facturaEnviada && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-4 flex items-center gap-3">
              <span className="text-2xl">🧾</span>
              <div>
                <div className="text-green-400 font-semibold text-sm">Factura emitida correctamente</div>
                <div className="text-gray-500 text-xs mt-0.5">Enviada a {cliente?.EMAIL}</div>
              </div>
            </div>
          )}
          {facturaError && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-center gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <div className="text-red-400 font-semibold text-sm">Error al emitir factura</div>
                <div className="text-gray-500 text-xs mt-0.5">{facturaError}</div>
              </div>
            </div>
          )}

          {/* Factura — si ya fue procesada por Make/Dátil */}
          {(pedido.FACTURA_ID || pedido.FACTURA_PDF_URL) && (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4 flex items-center gap-3">
              <span className="text-2xl">🧾</span>
              <div className="flex-1">
                <div className="text-blue-400 font-semibold text-sm">Factura electrónica emitida</div>
                {pedido.FACTURA_ID && <div className="text-gray-500 text-xs mt-0.5">Dátil ID: {pedido.FACTURA_ID}</div>}
              </div>
              <a href={pedido.FACTURA_ID ? `/api/factura/${pedido.FACTURA_ID}/ride` : pedido.FACTURA_PDF_URL}
                target="_blank" rel="noopener noreferrer"
                className="btn-primary text-xs px-4 py-2" style={{backgroundColor:'#3b82f6'}}>
                📄 Ver RIDE
              </a>
            </div>
          )}

          {/* Sección de Pagos */}
          {pedido.pagos?.length > 0 && (
            <div className="card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-white">💳 Pagos</h3>
                {canAddAbono && pedido.ESTADO_PEDIDO !== 'CANCELADO' && (
                  <button onClick={() => setShowModalAbono(true)}
                    className="text-xs px-3 py-1.5 rounded-lg font-medium bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30 transition-colors">
                    + Abono
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {pedido.pagos.map((pago, i) => {
                  const TIPO_CONFIG = {
                    EFECTIVO:     { icon: '💵', label: 'Efectivo',      color: 'text-green-400',  bg: 'bg-green-500/10 border-green-500/20' },
                    TRANSFERENCIA:{ icon: '🏦', label: 'Transferencia', color: 'text-blue-400',   bg: 'bg-blue-500/10 border-blue-500/20' },
                    LINK_PAGO:    { icon: '🔗', label: 'Link de pago',  color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
                  }
                  const cfg = TIPO_CONFIG[pago.TIPO_PAGO] || { icon: '💰', label: pago.TIPO_PAGO || 'Pago', color: 'text-gray-400', bg: 'bg-gray-800/50 border-gray-700' }
                  return (
                    <div key={i} className={`flex items-center gap-3 border rounded-xl px-3 py-2.5 ${cfg.bg}`}>
                      <span className="text-xl flex-shrink-0">{cfg.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-semibold ${cfg.color}`}>{cfg.label}</div>
                        {pago.FECHA_PAGO && <div className="text-xs text-gray-500">{formatFechaCorta(pago.FECHA_PAGO)}</div>}
                        {pago.NOTAS && <div className="text-xs text-gray-400 mt-0.5">{pago.NOTAS}</div>}
                        {pago.TIPO_PAGO === 'TRANSFERENCIA' && pago.ESTADO_PAGO === 'PENDIENTE' && (
                          <div className="mt-1.5">
                            <div className="text-xs font-semibold text-amber-400">⏳ Sin confirmar — el pedido espera hasta que un ADMIN la confirme</div>
                            {canEditarAbono && (
                              <div className="flex gap-2 mt-1.5">
                                <button disabled={decidiendoPago === pago.PAGO_ID} onClick={() => decidirTransferencia(pago, 'confirmar')}
                                  className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-green-500/20 text-green-300 border border-green-500/40 hover:bg-green-500/30 disabled:opacity-50">
                                  ✅ Confirmar pago
                                </button>
                                <button disabled={decidiendoPago === pago.PAGO_ID} onClick={() => decidirTransferencia(pago, 'rechazar')}
                                  className="text-xs px-3 py-1.5 rounded-lg font-semibold bg-red-500/15 text-red-300 border border-red-500/40 hover:bg-red-500/25 disabled:opacity-50">
                                  ❌ Rechazar
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                        {canEditarAbono && pago.TIPO_PAGO === 'TRANSFERENCIA' && pago.ESTADO_PAGO === 'PAGADO' && pedido.ESTADO_PEDIDO === 'PENDIENTE_FABRICA' && (
                          <div className="mt-1.5">
                            <div className="text-xs font-semibold text-amber-400">⚠️ La confirmación quedó a medias: el pedido no pasó a producción</div>
                            <button disabled={decidiendoPago === pago.PAGO_ID} onClick={() => decidirTransferencia(pago, 'confirmar')}
                              className="mt-1.5 text-xs px-3 py-1.5 rounded-lg font-semibold bg-green-500/20 text-green-300 border border-green-500/40 hover:bg-green-500/30 disabled:opacity-50">
                              ✅ Terminar confirmación
                            </button>
                          </div>
                        )}
                        {pago.TIPO_PAGO === 'TRANSFERENCIA' && pago.ESTADO_PAGO === 'RECHAZADO' && (
                          <div className="text-xs font-semibold text-red-400 mt-1">❌ Rechazada</div>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-white font-bold">${parseFloat(pago.MONTO||0).toFixed(2)}</div>
                        {pago.FOTO_COMPROBANTE_URL && (
                          <button onClick={() => setFotoComprobanteAbierta(pago.FOTO_COMPROBANTE_URL)}
                            className="text-xs text-blue-400 hover:text-blue-300 mt-0.5 underline block">
                            🖼️ Ver foto
                          </button>
                        )}
                      </div>
                      {canEditarAbono && pago.PAGO_ID && (
                        <button onClick={() => abrirEdicionPago(pago)} title="Corregir este pago" aria-label="Corregir este pago"
                          className="flex-shrink-0 text-gray-400 hover:text-white p-2 -mr-1 rounded-lg hover:bg-gray-700/50 min-w-[40px] min-h-[40px]">
                          <span aria-hidden="true">✏️</span>
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Botón abono cuando no hay pagos todavía */}
          {canAddAbono && (!pedido.pagos || pedido.pagos.length === 0) && pedido.ESTADO_PEDIDO !== 'CANCELADO' && montoPendiente > 0 && (
            <div className="card p-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">💳 Pagos</div>
                <div className="text-xs text-gray-500">Sin pagos registrados</div>
              </div>
              <button onClick={() => setShowModalAbono(true)}
                className="text-sm px-4 py-2 rounded-xl font-medium bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30 transition-colors">
                + Agregar pago
              </button>
            </div>
          )}

          {/* Modal de nuevo abono */}
          {showModalAbono && (
            // Hoja de abajo: role=dialog para que el lector sepa que es un diálogo
            // y el margen seguro para que el botón no quede bajo la barra del iPhone.
            <div className="fixed inset-0 bg-black/90 z-50 flex items-end justify-center p-4"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
              onClick={e => e.target === e.currentTarget && setShowModalAbono(false)}>
              <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-5 space-y-4"
                role="dialog" aria-modal="true" aria-labelledby="titulo-registrar-pago">
                <div className="flex items-center justify-between">
                  <h3 id="titulo-registrar-pago" className="text-white font-semibold text-base">💰 Registrar pago</h3>
                  <button onClick={() => setShowModalAbono(false)} aria-label="Cerrar"
                    className="text-gray-500 hover:text-white text-lg min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-lg">
                    <span aria-hidden="true">✕</span>
                  </button>
                </div>

                {/* Tipo — aria-pressed: el elegido no puede decirse solo con el color */}
                <div role="group" aria-labelledby="etq-tipo-abono">
                  <div id="etq-tipo-abono" className="text-xs text-gray-500 mb-2">Tipo de pago</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[['EFECTIVO','💵','Efectivo'],['TRANSFERENCIA','🏦','Transferencia'],['LINK_PAGO','🔗','Link']].map(([val,icon,label]) => (
                      <button key={val} onClick={() => setAbonoTipo(val)} aria-pressed={abonoTipo === val}
                        className={`flex flex-col items-center gap-1 p-3 rounded-xl border text-xs font-medium transition-colors ${
                          abonoTipo === val ? 'border-mandarina-500 bg-mandarina-500/20 text-mandarina-400' : 'border-gray-700 bg-gray-800/50 text-gray-400'
                        }`}>
                        <span className="text-xl" aria-hidden="true">{icon}</span>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Monto — inputMode=decimal: en el celular sale el teclado numérico con punto */}
                <div>
                  <label htmlFor="abono-monto" className="block text-xs text-gray-500 mb-2">Monto ($)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium" aria-hidden="true">$</span>
                    <InputDinero id="abono-monto" placeholder="0.00" value={abonoMonto} onChange={e => setAbonoMonto(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl pl-7 pr-4 py-3 text-sm focus:border-mandarina-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-mandarina-500/60" />
                  </div>
                  {montoPendiente > 0.01 && (
                    <div className="text-xs text-yellow-400 mt-1">Saldo pendiente: ${montoPendiente.toFixed(2)}
                      <button onClick={() => setAbonoMonto(montoPendiente.toFixed(2))} className="ml-2 underline">Completar</button>
                    </div>
                  )}
                </div>

                {/* Foto comprobante (transferencia) */}
                {abonoTipo === 'TRANSFERENCIA' && (
                  <div>
                    <div className="text-xs text-gray-500 mb-2">Foto comprobante <span className="text-red-400">*</span></div>
                    {abonoFotoPreview ? (
                      <div className="relative">
                        <img src={abonoFotoPreview} alt="Comprobante elegido" className="w-full h-32 object-cover rounded-xl border border-gray-700" />
                        {/* Se ve de 28px pero el área táctil es de 40px (el padding transparente). */}
                        <button onClick={() => { setAbonoFoto(null); setAbonoFotoPreview(null) }} aria-label="Quitar foto del comprobante"
                          className="absolute top-0 right-0 p-1.5 rounded-full">
                          <span aria-hidden="true" className="bg-black/70 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm">✕</span>
                        </button>
                      </div>
                    ) : (
                      // sr-only y no hidden: con `hidden` el input sale del orden del
                      // tabulador y no hay forma de elegir la foto con teclado.
                      // focus-within dibuja el anillo en la zona cuando el input tiene el foco.
                      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-600 rounded-xl cursor-pointer hover:border-mandarina-500 transition-colors focus-within:ring-2 focus-within:ring-mandarina-500/60">
                        <span className="text-2xl" aria-hidden="true">📸</span>
                        <span className="text-xs text-gray-500 mt-1">Toca para subir foto</span>
                        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={handleAbonoFoto} />
                      </label>
                    )}
                  </div>
                )}

                {/* Notas */}
                <div>
                  <label htmlFor="abono-notas" className="block text-xs text-gray-500 mb-2">Notas (opcional)</label>
                  <input id="abono-notas" type="text" placeholder="Ej: Saldo pendiente, abono parcial…" value={abonoNotas} onChange={e => setAbonoNotas(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:border-mandarina-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-mandarina-500/60" />
                </div>

                <button onClick={guardarAbono} disabled={guardandoAbono}
                  className="w-full py-3 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-50"
                  style={{ backgroundColor: '#22c55e' }}>
                  {guardandoAbono ? '⏳ Guardando…' : '✅ Registrar pago'}
                </button>
              </div>
            </div>
          )}

          {/* Modal: corregir un pago ya registrado (solo ADMIN) */}
          {pagoEditando && (
            <div className="fixed inset-0 bg-black/90 z-50 flex items-end justify-center p-4"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
              onClick={e => e.target === e.currentTarget && !guardandoEdicionPago && setPagoEditando(null)}>
              <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-5 space-y-4"
                role="dialog" aria-modal="true" aria-labelledby="titulo-corregir-pago">
                <div className="flex items-center justify-between">
                  <h3 id="titulo-corregir-pago" className="text-white font-semibold text-base">✏️ Corregir pago</h3>
                  <button onClick={() => setPagoEditando(null)} disabled={guardandoEdicionPago} aria-label="Cerrar"
                    className="text-gray-500 hover:text-white text-lg min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-lg">
                    <span aria-hidden="true">✕</span>
                  </button>
                </div>
                <div className="text-xs text-gray-500">
                  Registrado: {pagoEditando.original.TIPO_PAGO} ${parseFloat(pagoEditando.original.MONTO || 0).toFixed(2)}
                  {pagoEditando.original.FECHA_PAGO && ` · ${formatFechaCorta(pagoEditando.original.FECHA_PAGO)}`}
                </div>

                <div role="group" aria-labelledby="etq-tipo-corregir">
                  <div id="etq-tipo-corregir" className="text-xs text-gray-500 mb-2">Tipo de pago</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[['EFECTIVO','💵','Efectivo'],['TRANSFERENCIA','🏦','Transferencia'],['LINK_PAGO','🔗','Link']].map(([val,icon,label]) => (
                      <button key={val} onClick={() => setPagoEditando(p => ({ ...p, tipo: val }))} aria-pressed={pagoEditando.tipo === val}
                        className={`flex flex-col items-center gap-1 p-3 rounded-xl border text-xs font-medium transition-colors ${
                          pagoEditando.tipo === val ? 'border-mandarina-500 bg-mandarina-500/20 text-mandarina-400' : 'border-gray-700 bg-gray-800/50 text-gray-400'
                        }`}>
                        <span className="text-xl" aria-hidden="true">{icon}</span>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="corregir-monto" className="block text-xs text-gray-500 mb-2">Monto ($)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium" aria-hidden="true">$</span>
                    <InputDinero id="corregir-monto" value={pagoEditando.monto}
                      onChange={e => setPagoEditando(p => ({ ...p, monto: e.target.value }))}
                      className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl pl-7 pr-4 py-3 text-sm focus:border-mandarina-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-mandarina-500/60" />
                  </div>
                </div>

                <div>
                  <label htmlFor="corregir-notas" className="block text-xs text-gray-500 mb-2">Notas</label>
                  <input id="corregir-notas" type="text" value={pagoEditando.notas}
                    onChange={e => setPagoEditando(p => ({ ...p, notas: e.target.value }))}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:border-mandarina-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-mandarina-500/60" />
                </div>

                <button onClick={guardarEdicionPago} disabled={guardandoEdicionPago}
                  className="w-full py-3 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-50"
                  style={{ backgroundColor: '#22c55e' }}>
                  {guardandoEdicionPago ? '⏳ Guardando…' : '✅ Guardar corrección'}
                </button>
                <button onClick={eliminarPago} disabled={guardandoEdicionPago}
                  className="w-full py-2.5 rounded-xl text-sm font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10 transition-colors disabled:opacity-50">
                  🗑️ Eliminar este pago
                </button>
              </div>
            </div>
          )}

          {/* Modal foto comprobante de pago */}
          {fotoComprobanteAbierta && (
            // El ✕ cerraba solo porque el clic "burbujeaba" al fondo; con teclado
            // (Enter/Espacio) eso no pasa igual en todos lados, así que tiene su onClick.
            <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4"
              role="dialog" aria-modal="true" aria-label="Foto del comprobante"
              onClick={() => setFotoComprobanteAbierta(null)}>
              <img src={fotoComprobanteAbierta} className="max-w-full max-h-full object-contain rounded-xl" alt="Comprobante" />
              <button onClick={(e) => { e.stopPropagation(); setFotoComprobanteAbierta(null) }} aria-label="Cerrar foto"
                className="absolute top-4 right-4 text-white text-2xl bg-black/50 rounded-full w-10 h-10 flex items-center justify-center">
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          )}

          <AvisoInstrucciones texto={pedido.INSTRUCCIONES} className="text-base" />

          {pedido.NOTAS_VENDEDOR && (
            <div className="card p-4">
              <h3 className="text-base font-semibold text-white mb-2">📝 Notas internas <span className="text-xs font-normal text-gray-400">(no se imprimen)</span></h3>
              <div className="text-base text-gray-300 bg-gray-800/50 rounded-xl px-4 py-3"><TextoLineas texto={pedido.NOTAS_VENDEDOR} style={{}} /></div>
            </div>
          )}

          <div className="card p-4">
            <h3 className="text-base font-semibold text-white mb-2">📦 Entrega</h3>
            <div className="text-base text-gray-400">
              Fecha creación de pedido:
              <span className="text-white ml-2">
                {(() => {
                  const f = parseFecha(pedido.FECHA_PEDIDO)
                  return f
                    ? f.toLocaleDateString('es-EC',{day:'numeric',month:'long',year:'numeric'})
                    : '-'
                })()}
              </span>
            </div>
            <div className="text-base text-gray-400 mt-1">
              Fecha comprometida:
              <span className="text-white ml-2">
                {parseFecha(pedido.FECHA_ENTREGA_PROMETIDA)
                  ?.toLocaleDateString('es-EC',{day:'numeric',month:'long',year:'numeric'})
                  || '-'}
              </span>
            </div>
            {/* La guía puede llegar con el pedido aún en fábrica (botón 🚚 del
                inbox), así que se muestra aquí aunque no esté COMPLETADO. */}
            {(pedido.GUIA_NUMERO || pedido.GUIA_FOTO_URL) && (
              <div className="mt-3 pt-3 border-t border-gray-800">
                <div className="text-base text-gray-400">
                  Guía:
                  <span className="text-white font-mono ml-2">{pedido.GUIA_NUMERO || '-'}</span>
                  {pedido.GUIA_TRANSPORTISTA && <span className="text-gray-500 ml-2">· {pedido.GUIA_TRANSPORTISTA}</span>}
                  <ConsultarGuia numero={pedido.GUIA_NUMERO} transportista={pedido.GUIA_TRANSPORTISTA} className="ml-3 align-middle" />
                </div>
                {pedido.GUIA_FECHA && (
                  <div className="text-base text-gray-400 mt-1">
                    Despachado:
                    <span className="text-white ml-2">{formatFechaHumana(pedido.GUIA_FECHA) || pedido.GUIA_FECHA}</span>
                  </div>
                )}
                {pedido.GUIA_FOTO_URL ? (
                  <a href={pedido.GUIA_FOTO_URL} target="_blank" rel="noopener noreferrer" className="block mt-3">
                    <img src={pedido.GUIA_FOTO_URL} alt={`Guía ${pedido.GUIA_NUMERO || ''}`} loading="lazy"
                      className="w-full max-h-96 object-contain rounded-xl border border-gray-700 bg-gray-800/50 hover:opacity-90 transition-opacity" />
                    <span className="block text-xs text-gray-500 mt-1">Toca la foto para verla en grande</span>
                  </a>
                ) : (
                  <div className="text-xs text-gray-600 mt-2">Sin foto de la guía</div>
                )}
              </div>
            )}
          </div>

          {!['DISEÑO','ESTAMPADO','SUBLIMACION','BORDADO','DESPACHO'].includes(user?.rol) && (
            <div className="card overflow-hidden">
              <button onClick={()=>setShowConversacion(true)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-800/30 transition-colors">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">💬 Conversación (WhatsApp · Instagram)</span>
                </div>
                <span className="text-gray-500">›</span>
              </button>
            </div>
          )}

          {/* De dónde vino la venta. Dato de apoyo: va después de la
              conversación, que es lo que se abre a diario. */}
          {!['DISEÑO','ESTAMPADO','SUBLIMACION','BORDADO','DESPACHO'].includes(user?.rol) && (
            <Origen pedidoId={pedido.PEDIDO_ID} />
          )}

          <div className="card overflow-hidden">
            <button onClick={() => setShowBitacora(b=>!b)} aria-expanded={showBitacora}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-800/30 transition-colors">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">📋 Bitácora</span>
                {logs.length > 0 && <span className="text-xs text-gray-500">{logs.length} evento(s)</span>}
              </div>
              <span className="text-gray-500" aria-hidden="true">{showBitacora?'▲':'▼'}</span>
            </button>
            {showBitacora && (
              <div className="border-t border-gray-800 px-4 py-3">
                {logs.length === 0
                  ? <div className="text-xs text-gray-600 text-center py-4">Sin eventos</div>
                  : <div className="space-y-3 max-h-80 overflow-y-auto overscroll-contain">
                      {logs.map((log,i)=>(
                        <div key={i} className="flex gap-3 text-xs">
                          <div className="flex-shrink-0 w-1 bg-gray-700 rounded-full" />
                          <div className="flex-1 pb-3 border-b border-gray-800/50 last:border-0">
                            <div className="flex items-center gap-2 mb-1">
                              {/* Supabase manda ISO UTC ("2026-10-06T18:59:45+00:00"): partirlo por
                                  espacio pintaba la cadena cruda y en hora UTC. */}
                              <span className="text-gray-600">{formatFechaHumana(log.fecha) || log.fecha}</span>
                              <span className="text-mandarina-400 font-medium">{log.usuario}</span>
                            </div>
                            <div className="text-gray-300">
                              {(()=>{
                                const c=log.campo
                                if(c==='CREACION') return '🆕 Pedido creado → EN PRODUCCIÓN'
                                if(c==='ESTADO_PEDIDO') return `📦 Estado: ${log.antes} → ${log.despues}`
                                if(c==='GUIA_DESPACHO') return `✅ Guía registrada: ${log.despues}`
                                if(c==='ENVIO_PARCIAL') return `📦 ${log.despues}`
                                if(c==='DIRECCION') return `📍 Dirección actualizada`
                                if(c==='UBICACION') return log.despues ? `📍 Punto del mapa ${log.antes ? 'cambiado' : 'marcado'}` : '📍 Punto del mapa quitado'
                                if(c==='CIUDAD') return `🏙️ Ciudad: ${log.antes||'—'} → ${log.despues||'—'}`
                                if(c==='ITEM_AGREGADO') return `➕ Ítem agregado: ${log.despues}`
                                if(c==='ITEM_ELIMINADO') return `❌ Ítem eliminado: ${log.antes}`
                                if(c==='PAGO_AGREGADO') return `💰 Pago: ${log.despues}`
                                if(c.startsWith('SUBESTADO')) return `🔧 ${c.replace('SUBESTADO ','')}: ${log.antes} → ${log.despues}`
                                if(c.startsWith('EDICION')) return `✏️ ${c.replace('EDICION ','')} editado`
                                if(c.startsWith('NOTA')) return `📝 Nota: ${log.despues}`
                                if(c==='ETIQUETA') return log.despues==='NO_SALIO' ? '🏷️ La etiqueta de despacho no salió' : `🏷️ Etiqueta de despacho impresa: ${log.despues}`
                                if(c==='IMPRESION_PRODUCCION') {
                                  // El valor guardado es la fecha cruda del backend (ISO en Supabase).
                                  // El campo del pedido se SOBRESCRIBE en cada impresión, así que este
                                  // es el único rastro de las anteriores: hay que poder leerlo.
                                  const esReimpresion = log.antes && log.antes !== '(nunca impreso)'
                                  return esReimpresion
                                    ? `🖨️ REIMPRESO (anterior: ${formatFechaHumana(log.antes) || log.antes})`
                                    : `🖨️ Impreso para producción`
                                }
                                return `${c}: ${log.despues}`
                              })()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                }
              </div>
            )}
          </div>
        </div>
      </div>

      {showPdfPreview && (
        <div className="fixed inset-0 bg-black/90 z-50 overflow-auto overscroll-contain p-4" onClick={e=>e.target===e.currentTarget&&setShowPdfPreview(false)}>
          <div className="max-w-3xl mx-auto" role="dialog" aria-modal="true" aria-labelledby="titulo-vista-pdf">
            <div className="flex items-center justify-between mb-4">
              <h3 id="titulo-vista-pdf" className="text-white font-semibold">{pedido.PEDIDO_ID}</h3>
              <div className="flex gap-2">
                {(user?.rol==='ADMIN'||user?.rol==='VENDEDOR')&&<button disabled={generatingPdf} className="btn-primary text-sm px-4 py-2"
                  onClick={async()=>{
                    if (vistaHojas === 'impresas') { setShowPdfPreview(false); generatePDF(); return }
                    try { await descargarFotos((await capturarFotosCliente(fotosCliente(items).map((_, i) => `pdf-gracias-${i}`))).fotos) }
                    catch (e) { alert('No se pudieron descargar las fotos: ' + e.message) }
                  }}>{generatingPdf?'⏳…':'⬇️ Descargar'}</button>}
                <button onClick={()=>setShowPdfPreview(false)} aria-label="Cerrar vista previa" className="btn-secondary text-sm px-4 py-2"><span aria-hidden="true">✕</span></button>
              </div>
            </div>
            <div className="flex gap-2 mb-3" role="group" aria-label="Qué hojas ver">
              {[['cliente', '📱 Lo que recibe el cliente'], ['impresas', '🖨️ Lo que se imprime']].map(([v, t]) => (
                <button key={v} onClick={() => setVistaHojas(v)} aria-pressed={vistaHojas === v}
                  className={`flex-1 min-h-[44px] rounded-xl px-3 text-sm font-semibold border ${vistaHojas === v ? 'bg-white text-gray-900 border-white' : 'border-gray-600 text-gray-300 hover:text-white'}`}>{t}</button>
              ))}
            </div>
            {vistaHojas === 'cliente' ? (
              <div className="max-w-md mx-auto">
                <PdfScaler ancho={FOTO_CLIENTE.ancho}><HojaCliente pedido={pedido} items={items} cliente={cliente} /></PdfScaler>
              </div>
            ) : (
              <div className="bg-white rounded-xl overflow-hidden">
                <PdfScaler>
                  <HojaDespacho pedido={pedido} items={items} cliente={cliente} />
                  <PdfConfeccion pedido={pedido} items={items} tiendaColor={tiendaColor} />
                </PdfScaler>
              </div>
            )}
          </div>
        </div>
      )}

      <div style={{position:'fixed',top:'-9999px',left:'-9999px',width:'794px',backgroundColor:'white',fontFamily:"'Helvetica Neue',Arial,sans-serif"}}>
        {/* Las fotos del cliente. Los ids `pdf-gracias-N` los buscan también las
            rondas del inbox: no renombrarlos. */}
        {fotosCliente(items).map((pagina, i, todas) => (
          <div key={i} id={`pdf-gracias-${i}`} style={{ width:`${FOTO_CLIENTE.ancho}px` }}>
            <HojaClientePagina pedido={pedido} items={items} cliente={cliente} pagina={pagina} siguientes={todas.length - 1} />
          </div>
        ))}
        {paginarDespacho(items, pedido.INSTRUCCIONES).map((hoja, i, todas) => (
          <div key={i} id={`pdf-despacho-${i}`} style={{width:'794px'}}>
            <HojaDespachoPagina pedido={pedido} items={items} cliente={cliente} hoja={hoja} paginaActual={i + 1} totalPaginas={todas.length} />
          </div>
        ))}
        {paginarItems(items, pedido.INSTRUCCIONES).map((pag, pIdx, todas) => (
          <div key={pIdx} id={`pdf-conf-${pIdx}`} style={{width:'794px'}}>
            <PdfConfeccionPagina pedido={pedido} items={pag.items} tiendaColor={tiendaColor}
              paginaActual={pIdx+1} totalPaginas={todas.length} offsetIdx={pag.offset} />
          </div>
        ))}
      </div>

      {/* `md:left-56` corre la barra 224px (= menú `w-56`) para dejarle sitio al menú lateral. En
          embed ese menú no existe (lo quita el layout), así que ese hueco quedaba
          muerto y los botones no llegaban al borde izquierdo. Mismo arreglo que
          en nuevo-pedido.
          El padding de abajo respeta la barra de gestos del iPhone; el alto que
          mide `barraRef` ya lo incluye, así que el hueco del contenido sigue cuadrando. */}
      <div ref={barraRef}
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        className={`fixed bottom-0 left-0 right-0 ${esEmbed ? '' : 'md:left-56'} bg-gray-950/95 backdrop-blur border-t border-gray-800 p-3`}>
        {/* Mandarle la hoja al cliente por el chat. Solo dentro del inbox: suelto
            en el CRM no hay a quién pasársela y sería un botón que no hace nada. */}
        {esEmbed && (
          <>
            {hojaEstado && (
              <div role={hojaEstado.tipo === 'ok' ? 'status' : 'alert'} className={`mb-2 rounded-xl px-3 py-2 text-xs border ${
                hojaEstado.tipo === 'ok'
                  ? 'bg-green-500/10 border-green-500/30 text-green-400'
                  : 'bg-red-500/10 border-red-500/30 text-red-400'
              }`}>
                {hojaEstado.texto}
              </div>
            )}
            <div className="flex gap-2 mb-2">
              {/* Verde de WhatsApp, no el color de la tienda: es el ÚNICO botón de
                  esta pantalla que manda algo HACIA AFUERA, al celular de un cliente.
                  Con el color de la tienda se lee como una acción más del CRM; en
                  verde se ve de un vistazo que sale del sistema. */}
              <button onClick={enviarHojaAlInbox} disabled={enviandoHoja}
                aria-busy={enviandoHoja}
                className="w-full py-2 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-60 disabled:cursor-wait"
                style={{ backgroundColor: '#25D366' }}>
                {enviandoHoja ? '⏳ Preparando la hoja…' : '📤 Enviar al cliente'}
              </button>
            </div>
          </>
        )}
        {/* Aviso del botón 📱 WA: qué pasó con la foto (nunca en silencio). */}
        {waEstado && (
          <div role={waEstado.tipo === 'ok' ? 'status' : 'alert'} className={`mb-2 rounded-xl px-3 py-2 text-xs border flex flex-wrap items-center gap-2 ${
            waEstado.tipo === 'ok'
              ? 'bg-green-500/10 border-green-500/30 text-green-400'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}>
            <span className="flex-1 min-w-0">{waEstado.texto}</span>
            {waEstado.url && (
              <a href={waEstado.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Abrir WhatsApp</a>
            )}
            {waCompartir && (
              <button onClick={() => compartirEnCelular(waCompartir)}
                className="px-3 py-1.5 rounded-lg font-semibold text-white" style={{ backgroundColor: '#25D366' }}>
                📤 Compartir por WhatsApp
              </button>
            )}
            <button onClick={() => { setWaEstado(null); setWaCompartir(null) }} aria-label="Cerrar aviso" className="px-1 text-gray-400 hover:text-white">✕</button>
          </div>
        )}
        {/* Aviso del ✉️ correo: qué pasó con la hoja (nunca en silencio). */}
        {(correoEstado || enviandoCorreo) && (
          <div role={correoEstado?.tipo === 'error' ? 'alert' : 'status'} className={`mb-2 rounded-xl px-3 py-2 text-xs border flex items-center gap-2 ${
            !correoEstado ? 'bg-gray-500/10 border-gray-500/30 text-gray-300'
              : correoEstado.tipo === 'ok' ? 'bg-green-500/10 border-green-500/30 text-green-400'
              : correoEstado.tipo === 'info' ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}>
            <span className="flex-1 min-w-0">{correoEstado ? correoEstado.texto : '⏳ Mandando la hoja por correo…'}</span>
            {correoEstado && <button onClick={() => setCorreoEstado(null)} aria-label="Cerrar aviso" className="px-1 text-gray-400 hover:text-white">✕</button>}
          </div>
        )}
        {/* Fila 1: acciones principales */}
        <div className="flex gap-2 mb-2">
          {!['DISEÑO','ESTAMPADO','SUBLIMACION','BORDADO','DESPACHO'].includes(user?.rol) && (
            <button onClick={sendWhatsApp} disabled={enviandoWa} aria-busy={enviandoWa}
              className="btn-secondary flex-1 text-sm disabled:opacity-60 disabled:cursor-wait">
              {enviandoWa ? '⏳ Hoja…' : '📱 WA'}
            </button>
          )}
          {(user?.rol==='ADMIN'||user?.rol==='VENDEDOR') && String(pedido.TIENDA_ID||'').toUpperCase()==='MANDARINA' && (
            <button onClick={() => enviarCorreoHoja()} disabled={enviandoCorreo} aria-busy={enviandoCorreo}
              title={cliente?.EMAIL ? `Mandar la hoja a ${cliente.EMAIL}` : 'El cliente no tiene email'}
              className="btn-secondary flex-1 text-sm disabled:opacity-60 disabled:cursor-wait">
              {enviandoCorreo ? '⏳ Correo…' : correoPrueba ? '✉️ Prueba' : '✉️ Correo'}
            </button>
          )}
          <button onClick={()=>setShowPdfPreview(true)} className="btn-secondary flex-1 text-sm">👁️ PDF</button>
          {user?.rol==='DESPACHO'&&pedido?.ESTADO_PEDIDO!=='COMPLETADO'&&(
            <Link href="/dashboard/despacho" className="btn-primary flex-1 text-sm flex items-center justify-center gap-1" style={{backgroundColor:'#7C3AED'}}>🚚 Despacho</Link>
          )}
          {(user?.rol==='ADMIN'||user?.rol==='VENDEDOR')&&(
            <button onClick={generatePDF} disabled={generatingPdf} className="btn-primary flex-1 text-sm" style={{backgroundColor:tiendaColor}}>
              {generatingPdf?'⏳…':'⬇️ PDF'}
            </button>
          )}
        </div>
        {/* Única puerta al editor: los productos de un pedido confirmado solo los
            cambia un ADMIN (el vendedor aprobó el pedido antes de crearlo). */}
        {user?.rol==='ADMIN' && (
          <div className="flex gap-2 mb-2">
            <Link href={`/dashboard/editar-pedido/${pedido.PEDIDO_ID}${esEmbed ? '?embed=1' : ''}`}
              className="w-full py-2 rounded-xl text-sm font-medium border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 text-center transition-colors">
              ✏️ Editar productos del pedido
            </Link>
          </div>
        )}
        {/* Fila 2: factura. Solo aparece si FALTA la factura — si ya existe, el
            botón no se dibuja y arriba se ve la tarjeta azul con el RIDE.
            La regla vive en lib/facturas-visibilidad.js, donde se puede probar. */}
        {esPedidoAjeno && (
          <div role="note" className="mb-2 rounded-xl px-3 py-2 text-xs border border-sky-500/30 bg-sky-500/10 text-sky-300">
            👁️ Pedido de {pedido.VENDEDOR_ID}: lo puedes ver, pero no modificar.
          </div>
        )}
        {!esPedidoAjeno && botonFactura(pedido, user?.rol) && (
          <div className="flex gap-2">
            <button onClick={emitirFactura} disabled={enviandoFactura}
              className={botonFactura(pedido, user?.rol) === 'PENDIENTE'
                ? 'w-full py-2 rounded-xl text-sm font-medium border border-yellow-500/40 text-yellow-400 bg-yellow-500/10'
                : 'w-full py-2 rounded-xl text-sm font-medium border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-colors'}>
              {enviandoFactura ? '⏳ Emitiendo…' : '🧾 Generar FACTURA SRI'}
            </button>
          </div>
        )}

        {/* Descartar la factura: el pedido la pidió y se decide no emitirla.
            ☠️ No apaga que el cliente la pidió ni anula nada en el SRI: solo lo
            saca de la lista de pendientes del cuadro de errores. Reversible a
            propósito — no se pide motivo, así que equivocarse es fácil. */}
        {user?.rol === 'ADMIN' && pedido?.FACTURA_SOLICITADA === 'TRUE' && !pedido?.FACTURA_ID && (
          <div className="mt-2">
            {pedido?.FACTURA_DESCARTADA === 'TRUE' ? (
              <>
                {/* La decisión se MUESTRA, no solo se guarda: quien abra este
                    pedido dentro de tres meses tiene que ver por qué no se
                    facturó sin ir a buscarlo a la Bitácora. */}
                <div className="mb-1.5 rounded-xl border border-gray-800 bg-gray-900/40 px-3 py-2 text-[11px] text-gray-400">
                  🧾 <span className="text-gray-300">No se emite:</span>{' '}
                  {etiquetaMotivo(pedido.FACTURA_DESCARTADA_MOTIVO) || 'sin motivo registrado'}
                  {pedido.FACTURA_DESCARTADA_NOTA && <> · «{pedido.FACTURA_DESCARTADA_NOTA}»</>}
                  {pedido.FACTURA_DESCARTADA_POR && <> · {pedido.FACTURA_DESCARTADA_POR}</>}
                </div>
                <button onClick={() => cambiarDescarteFactura(false)} disabled={descartandoFactura}
                  className="w-full py-2 rounded-xl text-xs font-medium border border-gray-700 text-gray-500 hover:text-white hover:border-gray-500 transition-colors disabled:opacity-50">
                  {descartandoFactura ? '⏳…' : '↩︎ Volver a marcarla como pendiente'}
                </button>
              </>
            ) : eligiendoMotivo ? (
              <div className="flex flex-col gap-1.5">
                {/* La primera opción hace de etiqueta: al elegir otra desaparece, por eso aria-label.
                    outline-none sin reemplazo dejaba sin ver dónde está el foco: va el anillo. */}
                <select value={motivoFactura} onChange={e => setMotivoFactura(e.target.value)} aria-label="Motivo para no emitir la factura"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-xs text-gray-200 outline-none focus:ring-2 focus:ring-mandarina-500/60">
                  <option value="">¿Por qué no se va a emitir?</option>
                  {MOTIVOS.map(m => <option key={m.codigo} value={m.codigo}>{m.label}</option>)}
                </select>
                <input value={notaFactura} onChange={e => setNotaFactura(e.target.value)} maxLength={300}
                  aria-label="Nota sobre la factura"
                  placeholder={motivoFactura === 'OTRO' ? 'Explica el caso (obligatorio)' : 'Nota (opcional)'}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-xs text-gray-200 outline-none focus:ring-2 focus:ring-mandarina-500/60" />
                <div className="flex gap-2">
                  <button onClick={() => { setEligiendoMotivo(false); setMotivoFactura(''); setNotaFactura('') }}
                    className="flex-1 py-2 rounded-xl text-xs border border-gray-800 text-gray-500 hover:text-gray-300">
                    Cancelar
                  </button>
                  <button onClick={() => cambiarDescarteFactura(true)}
                    disabled={descartandoFactura || !motivoFactura || (motivoFactura === 'OTRO' && !notaFactura.trim())}
                    className="flex-1 py-2 rounded-xl text-xs font-medium border border-yellow-500/40 text-yellow-400 bg-yellow-500/10 disabled:opacity-40 disabled:cursor-not-allowed">
                    {descartandoFactura ? '⏳…' : 'Confirmar'}
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setEligiendoMotivo(true)}
                className="w-full py-2 rounded-xl text-xs font-medium border border-gray-800 text-gray-500 hover:text-gray-300 hover:border-gray-600 transition-colors">
                ✓ Esta factura no se va a emitir
              </button>
            )}
          </div>
        )}
      </div>

      {showConversacion && (
        <ConversacionPanel
          celular={cliente?.CELULAR}
          pedidoId={pedido?.PEDIDO_ID || params.id}
          nombreCliente={cliente?.NOMBRE}
          onClose={()=>setShowConversacion(false)}
        />
      )}
    </div>
  )
}
