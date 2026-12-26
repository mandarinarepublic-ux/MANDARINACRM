'use client'
import { useState, useEffect, useRef, useCallback, useId, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import MapaPicker from '@/components/maps/MapaPicker'
import BuscadorProductos from '@/components/pedido/BuscadorProductos'
import ItemProducto from '@/components/pedido/ItemProducto'
import BuscadorCliente from '@/components/pedido/BuscadorCliente'
import SeccionPago from '@/components/pedido/SeccionPago'
import { PdfGracias } from '@/components/pedido/PdfPedido'
import PdfScaler from '@/components/pedido/PdfScaler'
import { TIPOS_ID, tipoIdMeta, validarIdentificacion, inferirTipo } from '@/lib/identificacion'
import { puedeVerTienda, tiendasDisponibles } from '@/lib/tiendasUsuario'
import { parseFechaCalendario } from '@/lib/parseFecha'
import { DIAS_ENTREGA, DIAS_ENTREGA_MIN_ELEGIDA, fechaEntregaPedido, fechaMinimaElegida, resolverFechaEntrega } from '@/lib/plazoEntrega'
import { avisarPedidoCreado } from '@/lib/aviso-padre'
import { emailPareceValido, limpiarEmail } from '@/lib/email-cliente'
import { direccionSinCiudad, RETIRO_EN_TIENDA, esRetiroEnTienda } from '@/lib/direccionPedido'
import { nuevoUid } from '@/lib/itemPlegado'
import { resolverPendientes } from '@/lib/productoPendiente'
import { llaveBorrador, armarBorrador, borradorVigente, hayTrabajo, resumenBorrador, haceCuanto } from '@/lib/borradorPedido'
import { useDialogo } from '@/lib/useDialogo'
import EnlaceMapa from '@/components/maps/EnlaceMapa'
import { puntoValido, direccionDelMapa, direccionSinUrl, puntoDeDireccion, urlCambio } from '@/lib/ubicacionMapa'
import { claveCelular, celularEscrito, motivoSinFicha, celularSirveParaBuscar, fichasPorCelular, rellenarConFicha, mismaFicha } from '@/lib/clientePorCelular'
import { fotosDeUrl, leerFotoPedido, agregarFotoPago } from '@/lib/fotoDesdeInbox'

const TIENDAS = ['MANDARINA', 'INDSTORE', 'SUCURSAL']

const TIENDA_COLORS = {
  MANDARINA: '#FF6B00',
  INDSTORE: '#E91E8C',
  YAW: '#6C3FC5',
}

// Cliente fijo para la tienda YAW (no editable por los vendedores YAW)
const CLIENTE_YAW_ID = 'YAW1'
const CLIENTE_YAW = {
  nombre:   'YAW',
  cedula:   '0101010101',
  celular:  '010101010',
  email:    'YAW@YAW.COM',
  ciudad:   'CUMBAYA',
  direccion:'TIENDA YAW- CENTRO COMERCIAL VILLA CUMBAYA',
}

function validarCelular(v) {
  if (!v) return 'Requerido'
  if (!/^0\d{9}$/.test(v)) return 'Formato: 0987654321 (10 dígitos, empieza en 0)'
  return null
}

// Formato de dirección que la empresa pide llenar SIEMPRE. El cuadro arranca con
// estas etiquetas y el vendedor escribe al lado de cada una. La ciudad NO va aquí:
// tiene su propio campo ("Ciudad de entrega") y se guarda aparte.
const PLANTILLA_DIRECCION = 'Calle principal: \nCalle secundaria: \nLugar de referencia: '

/** ¿El texto sigue siendo la plantilla vacía (nadie escribió nada)? */
function plantillaVacia(texto) {
  // "Vacía" solo si NINGUNA línea tiene contenido real. Una línea con etiqueta
  // ("Calle principal: valor") cuenta si tiene valor; una línea de TEXTO LIBRE
  // (sin ":") cuenta si tiene algo escrito. Así se acepta la dirección escrita
  // libremente, no solo con la plantilla.
  // El link del mapa no cuenta: no reemplaza a la calle escrita.
  return direccionSinUrl(texto).split('\n').every(linea => {
    const l = linea.trim()
    if (!l) return true
    if (l.includes(':')) return !l.split(':').slice(1).join(':').trim()
    return false
  })
}

/** Valor escrito al lado de una etiqueta, p.ej. campoDireccion(txt, 'Calle principal'). */
function campoDireccion(texto, etiqueta) {
  const linea = String(texto || '').split('\n').find(l => l.trim().toLowerCase().startsWith(etiqueta.toLowerCase()))
  if (!linea) return ''
  return linea.split(':').slice(1).join(':').trim()
}

function itemsValidos(items) {
  return items.every(i =>
    parseInt(i.cantidad || 0) >= 1 &&
    parseFloat(i.precioUnit || 0) >= 0
  )
}

/**
 * Traduce los ítems del formulario (minúsculas) al shape de la hoja DETALLE
 * (MAYÚSCULAS) que esperan los componentes de PDF. Es solo para el preview de
 * aprobación del paso 4: el pedido todavía no existe, así que no hay fila que
 * leer y los datos se pintan directo del formulario. Las fotos aún son data:
 * URIs — el <img> del PDF las muestra igual.
 */
function itemsParaPreview(items) {
  return items.map(i => ({
    PRODUCTO_NOMBRE: i.productoNombre || i.nombre || '',
    COLOR: i.color || '',
    TALLA: i.talla || '',
    CANTIDAD: i.cantidad || 1,
    DETALLE_PERSONALIZADO: i.detalle || '',
    FOTO_PECHO_URL:   i.fotoPecho || i.imagenShopify || i.foto || '',
    FOTO_ESPALDA_URL: i.fotoEspalda || '',
    FOTO_MANGA_D_URL: i.fotoMangaD || '',
    FOTO_MANGA_I_URL: i.fotoMangaI || '',
    SUBTOTAL: (parseFloat(i.precioUnit || 0) * parseInt(i.cantidad || 1)).toFixed(2),
  }))
}

function NuevoPedidoContenido() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const esEmbed = searchParams?.get('embed') === '1'
  const [user, setUser] = useState(null)
  const [tienda, setTienda] = useState('MANDARINA')
  const [clienteId, setClienteId] = useState(null)
  const [clienteKey, setClienteKey] = useState(0)
  const [cliente, setCliente] = useState({ nombre: '', cedula: '', celular: '', email: '', ciudad: '', direccion: PLANTILLA_DIRECCION })
  const [tipoId, setTipoId] = useState('CEDULA')
  const [cedulaError, setCedulaError] = useState('')
  const [celularError, setCelularError] = useState('')
  // Fichas encontradas por cédula o celular, para ofrecer autocompletar. Una
  // lista: el mismo celular puede estar en varias fichas y elige el vendedor.
  const [clienteExistente, setClienteExistente] = useState(null)
  const cedulaFichaRef = useRef('')      // la cédula de la ficha cargada (clienteId)
  const celularBuscadoRef = useRef('')   // el último consultado: no se pregunta dos veces por el mismo
  const [avisoCelular, setAvisoCelular] = useState('') // qué pasó con la búsqueda por celular
  const antesDeRetiroRef = useRef(null)  // la dirección que había antes de marcar RETIRO EN TIENDA
  const refDireccion = useRef(null)
  // Paso 1 sin regaños antes de empezar: los avisos de "falta" (bordes
  // amarillos, "necesitas el correo") salían con el formulario VACÍO, antes de
  // que el vendedor escribiera nada, y la pantalla arrancaba toda en amarillo.
  // Ahora salen cuando el campo ya se visitó y se dejó (`tocados`) o después
  // de un "Siguiente" que no pasó (`intentoAvanzar`). Los errores de formato
  // (cédula, celular, correo mal escrito) siguen saliendo mientras se escribe.
  const [tocados, setTocados] = useState(() => new Set())
  const [intentoAvanzar, setIntentoAvanzar] = useState(false)
  const marcarTocado = useCallback((campo) => {
    setTocados(prev => (prev.has(campo) ? prev : new Set(prev).add(campo)))
  }, [])
  const faltaVisible = (campo) => intentoAvanzar || tocados.has(campo)
  // Confirmación de la factura (antes un window.confirm del navegador).
  const [confirmFactura, setConfirmFactura] = useState(false)
  const uid = useId()
  const idCampo = (n) => `${uid}-${n}`
  const [emitirFactura, setEmitirFactura] = useState(true)
  const [usarMapa, setUsarMapa] = useState(false)
  const [items, setItems] = useState([])
  // Productos llenados en el buscador pero sin "+ Agregar al pedido" todavía.
  // Al dar Siguiente se agregan solos si están completos (lib/productoPendiente.js).
  const [pendientes, setPendientes] = useState({})
  const reportarPendiente = useCallback((clave, valor) => {
    setPendientes(prev => {
      if (!valor) {
        if (!(clave in prev)) return prev
        const n = { ...prev }; delete n[clave]; return n
      }
      return { ...prev, [clave]: valor }
    })
  }, [])
  const [pagos, setPagos] = useState([{ tipo: 'EFECTIVO', monto: '', notas: '' }])
  const [latitud, setLatitud] = useState(null)
  const [longitud, setLongitud] = useState(null)
  // Vacío = la fecha automática (3 días laborables). Solo se llena si el vendedor
  // la cambia, y entonces el mínimo es 4. Regla única en lib/plazoEntrega.js.
  const [fechaEntrega, setFechaEntrega] = useState('')
  const [notasVendedor, setNotasVendedor] = useState('')
  const pagoRef = useRef(null)
  const errorRef = useRef(null)
  const scrollRef = useRef(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // Limpiar el banner de error apenas el vendedor edita los datos del cliente:
  // evita que un error ya corregido (p.ej. "nombre obligatorio") quede pegado.
  useEffect(() => { setError('') }, [cliente])
  const [step, setStep] = useState(1)

  // Sucursal
  const [sucursalProductos, setSucursalProductos] = useState([])
  const [loadingSucursal, setLoadingSucursal] = useState(false)
  const [sucursalIdVendido, setSucursalIdVendido] = useState(null)

  // Borrador (ver "Borrador: que refrescar no borre el pedido", más abajo)
  const [borradorOfrecido, setBorradorOfrecido] = useState(null)
  const [listoParaGuardar, setListoParaGuardar] = useState(false)
  const [avisoComprobante, setAvisoComprobante] = useState(false)
  const creadoRef = useRef(false)
  // 🔁 Una clave por formulario (4-dic-2026): si el pedido llega dos veces al
  // servidor, la base devuelve el primero en vez de crear otro.
  const claveEnvioRef = useRef(null)
  if (claveEnvioRef.current === null) {
    claveEnvioRef.current = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
  }
  // Candado síncrono: `loading` es estado de React y tarda un render en llegar
  // al botón; dos toques seguidos pasaban los dos.
  const enviandoRef = useRef(false)

  // 📌 Fotos del chat (lib/fotoDesdeInbox.js): PAGO → comprobante, PRODUCTO →
  // foto de pecho de un personalizado. `fotoFrente` = { url, n } hasta que el
  // vendedor agrega ese producto al pedido.
  const [fotoFrente, setFotoFrente] = useState(null)
  const [avisoFoto, setAvisoFoto] = useState('')
  // Las fotos esperan a que se conteste «¿recuperar el pedido?»: recuperar
  // reemplaza pagos y productos, y se llevaría la foto recién puesta.
  const fotosEnEsperaRef = useRef([])
  const listoRef = useRef(false)
  const aplicarFoto = useCallback(({ destino, url }) => {
    if (destino === 'pago') {
      setPagos(p => agregarFotoPago(p, url))
      setAvisoFoto('📷 Foto del chat lista como comprobante de pago (paso 3). Escribe el monto ahí.')
    } else {
      setFotoFrente({ url, n: Date.now() })
      setAvisoFoto('📷 Foto del chat lista como PECHO de un producto personalizado (paso 2). Completa el resto.')
    }
  }, [])
  const recibirFoto = useCallback((f) => {
    if (listoRef.current) aplicarFoto(f)
    else fotosEnEsperaRef.current.push(f)
  }, [aplicarFoto])

  // Los modales de esta pantalla se portan como diálogos (lib/useDialogo.js):
  // el foco entra y Escape cierra cuando cerrar no pierde nada.
  //   · ¿Recuperar el pedido? → SIN Escape: hay que contestar, o el borrador
  //     no se vuelve a guardar (listoParaGuardar se queda en false).
  //   · Cliente ya registrado → Escape = "No, seguir".
  //   · Confirmar factura → Escape = Cancelar (no crea nada).
  const cajaBorradorRef = useDialogo(!!borradorOfrecido, null)
  const cajaClienteRef = useDialogo(!!clienteExistente && !borradorOfrecido, () => setClienteExistente(null))
  const cajaFacturaRef = useDialogo(confirmFactura, () => cancelarFactura())
  // «Cancelar» del primer paso: con algo escrito pregunta antes de borrarlo.
  const [confirmCancelar, setConfirmCancelar] = useState(false)
  const cajaCancelarRef = useDialogo(confirmCancelar, () => setConfirmCancelar(false))

  useEffect(() => {
    const stored = localStorage.getItem('mp_user')
    if (!stored) { router.push('/'); return }
    const u = JSON.parse(stored)
    setUser(u)
    // Precarga desde el inbox: solo celular y nombre. El buscador de cliente que
    // ya existe hace el resto — si la cédula está registrada, trae dirección,
    // ciudad y correo solo.
    //
    // El celular llega ya en formato ecuatoriano (0987654321) porque el inbox lo
    // convierte antes de armar la URL; acá NO se vuelve a tocar. Si viene algo
    // que no calza, se deja el campo vacío a propósito: un valor inválido
    // precargado traba el formulario y es peor que no precargar nada.
    // 📌 Las fotos que trae la URL esperan su turno (ver `recibirFoto`).
    const fotosUrl = fotosDeUrl(searchParams)
    if (fotosUrl.pago) fotosEnEsperaRef.current.push({ destino: 'pago', url: fotosUrl.pago })
    if (fotosUrl.producto) fotosEnEsperaRef.current.push({ destino: 'producto', url: fotosUrl.producto })
    const celularUrl = searchParams?.get('celular') || ''
    const nombreUrl  = searchParams?.get('nombre') || ''
    // 📝 Formulario de WhatsApp (inbox, 14-nov-2026): el cliente ya llenó sus
    // datos de facturación y envío, y el botón "Crear pedido" de esa burbuja los
    // manda acá. Cada uno es opcional: lo que no viene queda como siempre.
    const cedulaUrl    = (searchParams?.get('cedula') || '').replace(/\D/g, '')
    const emailUrl     = (searchParams?.get('email') || '').trim()
    const ciudadUrl    = (searchParams?.get('ciudad') || '').trim()
    const direccionUrl = (searchParams?.get('direccion') || '').trim()
    if (celularUrl || nombreUrl || cedulaUrl || emailUrl || ciudadUrl || direccionUrl) {
      setCliente((p) => ({
        ...p,
        ...(/^0\d{9}$/.test(celularUrl) ? { celular: celularUrl } : {}),
        ...(nombreUrl ? { nombre: nombreUrl } : {}),
        ...(cedulaUrl ? { cedula: cedulaUrl } : {}),
        ...(emailUrl ? { email: emailUrl } : {}),
        ...(ciudadUrl ? { ciudad: ciudadUrl } : {}),
        ...(direccionUrl ? { direccion: direccionUrl } : {}),
      }))
      if (cedulaUrl) {
        // Mismo trato que al elegir un cliente del buscador: el tipo sale de la
        // cédula/RUC y con él la factura; el error se ve de una si no valida.
        const t = inferirTipo(cedulaUrl)
        setTipoId(t)
        setEmitirFactura(tipoIdMeta(t).factura)
        setCedulaError(validarIdentificacion(t, cedulaUrl) || '')
      }
    }
    // El celular que viene del inbox también rellena, salvo que el cliente ya
    // haya mandado sus datos por el formulario de WhatsApp.
    if (!cedulaUrl && u.rol !== 'VENDEDOR_YAW') buscarPorCelular(celularUrl, '')
    // Modo YAW: precargar cliente fijo y saltar directo a productos
    if (u.rol === 'VENDEDOR_YAW') {
      setTienda('YAW')
      setClienteId(CLIENTE_YAW_ID)
      setCliente(CLIENTE_YAW)
      setEmitirFactura(false)
      setStep(2)
      return
    }
    // La tienda arranca en MANDARINA: si el vendedor no la tiene asignada hay
    // que moverlo a la suya o registraría la venta en la tienda equivocada.
    if (!puedeVerTienda(u, 'MANDARINA')) {
      const suyas = tiendasDisponibles(u, ['MANDARINA', 'INDSTORE'])
      if (suyas.length > 0) setTienda(suyas[0])
    }
  }, [])

  useEffect(() => {
    if (tienda === 'SUCURSAL') loadSucursal()
  }, [tienda])

  // Cada cambio de paso empieza arriba. Sin esto, al volver del paso 4 (que es
  // alto por el preview del documento) al de Productos se aterrizaba al FINAL de
  // la lista, con el buscador fuera de pantalla: parecía que ya no se podían
  // agregar más prendas.
  // En móvil scrollea el contenedor (h-dvh) y en escritorio la ventana
  // (md:h-auto), así que se reinician los dos. Va en un efecto y dentro de un
  // rAF porque hay que esperar a que React pinte el paso nuevo: hacerlo en el
  // mismo clic no servía, el navegador reajustaba el scroll al acortarse la
  // página.
  useEffect(() => {
    const alInicio = () => {
      scrollRef.current?.scrollTo({ top: 0 })
      window.scrollTo(0, 0)
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }
    alInicio()
    const id = requestAnimationFrame(alInicio)
    return () => cancelAnimationFrame(id)
  }, [step])

  async function loadSucursal() {
    setLoadingSucursal(true)
    try {
      const res = await fetch('/api/sucursal')
      const data = await res.json()
      setSucursalProductos(data.productos || [])
    } catch (e) { console.error(e) }
    finally { setLoadingSucursal(false) }
  }

  function agregarDesdeSucursal(prod) {
    setSucursalIdVendido(prod.ID)
    // Los nombres de campo deben ser los MISMOS que usa BuscadorProductos
    // (productoNombre / detalle / imagen / fotoPecho): son los que leen
    // ItemProducto y el POST de /api/pedidos. Con `nombre` y `descripcion`
    // las prendas de sucursal se guardaban sin nombre y llegaban en blanco
    // a la orden de fábrica.
    setItems(p => [...p, {
      _uid: nuevoUid(),
      tipo: 'SUCURSAL',
      sucursalId: prod.ID,
      productoNombre: prod.NOMBRE,
      talla: prod.TALLA,
      color: prod.COLOR,
      imagen: prod.FOTO_URL,
      imagenShopify: prod.FOTO_URL || null,
      fotoPecho: prod.FOTO_URL || null,
      cantidad: 1,
      precioUnit: prod.PRECIO || '',
      area: '',
      detalle: `${prod.NOMBRE} - Talla ${prod.TALLA}${prod.COLOR ? ' - ' + prod.COLOR : ''}`,
    }])
    setTienda('MANDARINA') // volver a Shopify después de agregar
  }

  /**
   * Copia un producto ya agregado, en blanco solo la talla y el precio.
   *
   * Un pedido de varias prendas iguales en tallas distintas obligaba a
   * recapturar todo por cada talla: color, área, fotos, archivo de diseño y el
   * detalle. Acá se conserva todo eso y queda por llenar lo único que cambia.
   *
   * La copia va JUSTO DEBAJO del original y no al final: con ocho prendas en la
   * lista, mandarla al final obliga a bajar a buscarla y se pierde de vista de
   * cuál se copió.
   *
   * `cantidad` queda en 0, no en 1: así la copia NO se puede enviar hasta que
   * alguien la escriba. Heredar la cantidad del original (o asumir 1) deja una
   * prenda lista para mandarse sin que nadie la haya mirado, y ese es el error
   * caro — se fabrica de más.
   *
   * El `detalle` SE CONSERVA: es la descripción del diseño que el vendedor
   * escribe a mano, o sea justo lo más caro de recapturar y la razón de que
   * exista este botón. Lo único que se le quita es el "- Talla X" del final,
   * que en las prendas de sucursal se arma solo y quedaría mintiendo.
   */
  function duplicarItem(idx) {
    setItems(p => {
      const copia = {
        ...p[idx],
        _uid: nuevoUid(),
        talla: '', precioUnit: '', cantidad: 0,
        detalle: String(p[idx].detalle || '').replace(/\s*[-–]\s*talla\s+\S+\s*$/i, ''),
      }
      return [...p.slice(0, idx + 1), copia, ...p.slice(idx + 1)]
    })
  }

  // ─── Borrador: que refrescar no borre el pedido ────────────────────────────
  //
  // ☠️ En el celular, bajar con el dedo desde arriba RECARGA la página, y el
  // vendedor perdía el pedido a medio llenar. Tres capas, de la más barata a
  // la que de verdad salva el trabajo:
  //   1. Se bloquea el gesto de "bajar para refrescar" en esta pantalla.
  //   2. Si igual se intenta salir con trabajo, el navegador pregunta (su texto
  //      es fijo: no se puede personalizar).
  //   3. El pedido se guarda mientras se llena y, al volver, se pregunta
  //      "¿Deseas volver a llenar el pedido?". Regla en lib/borradorPedido.js.
  const llave = user ? llaveBorrador(user.id, { embed: esEmbed, celular: searchParams?.get('celular') || '' }) : null
  const estadoBorrador = {
    tienda, clienteId, cedulaFicha: cedulaFichaRef.current, cliente, tipoId, emitirFactura, usarMapa, items, pagos,
    latitud, longitud, fechaEntrega, notasVendedor, step, sucursalIdVendido,
  }
  const conTrabajo = hayTrabajo(estadoBorrador)

  // 1. Sin "bajar para refrescar" mientras se está en esta pantalla.
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const antes = [html.style.overscrollBehaviorY, body.style.overscrollBehaviorY]
    html.style.overscrollBehaviorY = 'contain'
    body.style.overscrollBehaviorY = 'contain'
    return () => {
      html.style.overscrollBehaviorY = antes[0]
      body.style.overscrollBehaviorY = antes[1]
    }
  }, [])

  // 2. El aviso del navegador si se intenta recargar o cerrar con trabajo.
  useEffect(() => {
    if (!conTrabajo || loading) return
    const avisar = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [conTrabajo, loading])

  // 3a. Al entrar: ¿hay un pedido a medio llenar?
  useEffect(() => {
    if (!llave) return
    let b = null
    try { b = borradorVigente(localStorage.getItem(llave)) } catch {}
    if (b) setBorradorOfrecido(b)
    else setListoParaGuardar(true)
  }, [llave])

  // 3b. Guardar mientras se llena. NO antes de que el vendedor conteste la
  // pregunta: si no, el formulario vacío pisaría el borrador que se le ofrece.
  useEffect(() => {
    if (!llave || !listoParaGuardar || creadoRef.current) return
    const t = setTimeout(() => {
      if (creadoRef.current) return
      try {
        if (conTrabajo) localStorage.setItem(llave, JSON.stringify(armarBorrador(estadoBorrador)))
        else localStorage.removeItem(llave)
      } catch (e) {
        // Lleno o bloqueado (modo privado): no se puede guardar, pero el
        // pedido sigue funcionando igual.
        console.warn('No se pudo guardar el borrador del pedido:', e?.message || e)
      }
    }, 500)
    return () => clearTimeout(t)
  }, [llave, listoParaGuardar, JSON.stringify(estadoBorrador)])

  // 📌 Contestada la pregunta del borrador (o sin borrador), entran las fotos
  // que esperaban. Va DESPUÉS de recuperar: suma sobre lo recuperado.
  useEffect(() => {
    if (!listoParaGuardar) return
    listoRef.current = true
    const espera = fotosEnEsperaRef.current
    fotosEnEsperaRef.current = []
    espera.forEach(aplicarFoto)
  }, [listoParaGuardar, aplicarFoto])

  // 📌 Con el formulario YA abierto, el inbox manda la foto por postMessage
  // para sumarla sin borrar lo escrito. Solo en modo embed y solo de quien nos
  // enmarca (lo valida `leerFotoPedido`).
  useEffect(() => {
    if (!esEmbed) return
    const alMensaje = (e) => { const f = leerFotoPedido(e); if (f) recibirFoto(f) }
    window.addEventListener('message', alMensaje)
    return () => window.removeEventListener('message', alMensaje)
  }, [esEmbed, recibirFoto])

  useEffect(() => {
    if (!avisoFoto) return
    const t = setTimeout(() => setAvisoFoto(''), 9000)
    return () => clearTimeout(t)
  }, [avisoFoto])

  function recuperarBorrador() {
    const d = borradorOfrecido?.datos
    if (!d) return
    if (d.tienda) setTienda(d.tienda)
    // Un borrador anterior no trae `cedulaFicha`: no se sabe de quién era la ficha,
    // así que se suelta y el servidor busca al cliente por su cédula.
    const fichaConocida = d.clienteId && d.cedulaFicha !== undefined
    setClienteId(fichaConocida ? d.clienteId : null)
    cedulaFichaRef.current = fichaConocida ? d.cedulaFicha : ''
    celularBuscadoRef.current = claveCelular(d.cliente?.celular)
    setClienteExistente(null)
    // Borradores de antes: con el mapa activo la dirección iba en `direccionTexto`.
    if (d.cliente) setCliente(d.direccionTexto && plantillaVacia(d.cliente.direccion) ? { ...d.cliente, direccion: d.direccionTexto } : d.cliente)
    if (d.tipoId) setTipoId(d.tipoId)
    if (typeof d.emitirFactura === 'boolean') setEmitirFactura(d.emitirFactura)
    setUsarMapa(!!d.usarMapa)
    setItems((d.items || []).map(it => (it && it._uid ? it : { ...it, _uid: nuevoUid() })))
    if (Array.isArray(d.pagos) && d.pagos.length) setPagos(d.pagos)
    setLatitud(d.latitud ?? null)
    setLongitud(d.longitud ?? null)
    // La fecha que eligió a mano se respeta solo si todavía cumple la regla (el
    // borrador puede ser de ayer). Si no, vuelve a la automática.
    setFechaEntrega(d.fechaEntrega && !resolverFechaEntrega(d.fechaEntrega).error ? d.fechaEntrega : '')
    setNotasVendedor(d.notasVendedor || '')
    setSucursalIdVendido(d.sucursalIdVendido ?? null)
    if (d.step) setStep(d.step)
    // Los campos del cliente se vuelven a montar con los datos recuperados.
    setClienteKey(k => k + 1)
    setAvisoComprobante(!!borradorOfrecido.sinComprobante)
    setBorradorOfrecido(null)
    setListoParaGuardar(true)
  }

  function descartarBorrador() {
    borrarBorrador()
    setBorradorOfrecido(null)
    setListoParaGuardar(true)
  }

  function borrarBorrador() {
    try { if (llave) localStorage.removeItem(llave) } catch {}
  }

  // Cancelar el pedido: se borra el borrador (si no, al volver a entrar
  // ofrecería recuperarlo) y se sale como con la flecha ←.
  function cancelarPedido() {
    creadoRef.current = true // que el guardado automático no lo vuelva a escribir
    borrarBorrador()
    setConfirmCancelar(false)
    volverAtras()
  }

  const montoTotal = items.reduce((s, i) => s + (parseFloat(i.precioUnit || 0) * parseInt(i.cantidad || 1)), 0)
  const montoAbonado = pagos.reduce((s, p) => s + parseFloat(p.monto || 0), 0)
  const tiendaColor = TIENDA_COLORS[tienda] || '#6C3FC5'
  const isYAW = user?.rol === 'VENDEDOR_YAW'

  // Solo la dirección: la ciudad es un campo aparte (ciudadPedido). Si un
  // borrador viejo trae una línea "CIUDAD: X" dentro del texto, se quita.
  function buildDireccion() {
    return direccionSinCiudad(cliente.direccion)
  }

  // Pedido "borrador" para el preview del paso 4. Misma forma que una fila real
  // de PEDIDOS, pero sin PEDIDO_ID: ese número se genera recién al confirmar.
  const clientePreview = {
    NOMBRE:  cliente.nombre || '',
    CELULAR: cliente.celular || '',
    CEDULA:  cliente.cedula || '',
    CIUDAD:  cliente.ciudad || '',
  }
  const pedidoPreview = {
    PEDIDO_ID: 'POR ASIGNAR',
    TIENDA_ID: tienda === 'SUCURSAL' ? 'MANDARINA' : tienda,
    DIRECCION_TEXTO: buildDireccion(),
    CIUDAD_PEDIDO: (cliente.ciudad || '').trim(),
    LATITUD: latitud,
    LONGITUD: longitud,
    MONTO_TOTAL: montoTotal.toFixed(2),
    MONTO_ABONADO: montoAbonado.toFixed(2),
    ESTADO_PAGO: montoAbonado >= montoTotal - 0.01 ? 'PAGADO' : 'ABONO',
    items: itemsParaPreview(items),
  }

  // Punto elegido en el mapa: llena ciudad y calles, que siguen editables. Lo
  // que Google no sabe no se toca.
  function ubicacionElegida(u) {
    setLatitud(u.lat)
    setLongitud(u.lng)
    setCliente(p => ({ ...p, ciudad: u.ciudad || p.ciudad, direccion: direccionDelMapa(p.direccion, u) }))
  }

  function quitarPunto() {
    setLatitud(null)
    setLongitud(null)
    setCliente(p => ({ ...p, direccion: direccionSinUrl(p.direccion) }))
  }

  // El punto va siempre con la dirección cargada: si la guardada trae su link, se
  // recupera; si no, se quita, o el QR llevaría a la casa de otro cliente.
  function puntoDeLaFicha(direccion) {
    const p = puntoDeDireccion(direccion)
    setLatitud(p?.lat ?? null)
    setLongitud(p?.lng ?? null)
  }

  async function buscarPorCelular(celular, cedula) {
    const clave = claveCelular(celular)
    if (!celularSirveParaBuscar(celular) || clave === celularBuscadoRef.current) return
    celularBuscadoRef.current = clave
    setAvisoCelular('Buscando cliente…')
    try {
      const r = await fetch(`/api/clientes?q=${clave}`)
      if (!r.ok) throw new Error(`Error ${r.status}`)
      const d = await r.json()
      // Mientras se buscaba cambiaron el celular: esta respuesta ya no aplica.
      if (celularBuscadoRef.current !== clave) return
      const fichas = fichasPorCelular(d.clientes, celular, cedula)
      setAvisoCelular(fichas.length ? '' : motivoSinFicha(d.clientes, celular))
      if (fichas.length) setClienteExistente(fichas)
    } catch (e) {
      if (celularBuscadoRef.current !== clave) return
      celularBuscadoRef.current = '' // que se pueda volver a intentar
      setAvisoCelular('No se pudo buscar el cliente. Vuelve a escribir el celular.')
    }
  }

  const retiro = esRetiroEnTienda(cliente.direccion)

  function ponerRetiro() {
    antesDeRetiroRef.current = { ciudad: cliente.ciudad, direccion: cliente.direccion }
    setCliente(p => ({ ...p, ...RETIRO_EN_TIENDA }))
    setLatitud(null)
    setLongitud(null)
    setUsarMapa(false)
  }

  // Vuelve la dirección que había (y su punto, si traía link).
  function quitarRetiro() {
    const previa = antesDeRetiroRef.current
    // Hay fichas cuya dirección guardada YA es la del local: volver a esa dejaría
    // el botón marcado. Ahí se deja en blanco para escribir la entrega.
    const antes = previa && !esRetiroEnTienda(previa.direccion) ? previa : { ciudad: '', direccion: PLANTILLA_DIRECCION }
    antesDeRetiroRef.current = null
    setCliente(p => ({ ...p, ...antes }))
    puntoDeLaFicha(antes.direccion)
  }

  // Pone al cliente elegido. Si ya marcaron retiro, se respeta: la dirección de
  // su ficha queda lista por si lo desmarcan.
  function ponerCliente(nuevo) {
    if (retiro) {
      antesDeRetiroRef.current = { ciudad: nuevo.ciudad, direccion: nuevo.direccion }
      setCliente({ ...nuevo, ...RETIRO_EN_TIENDA })
      return
    }
    setCliente(nuevo)
    puntoDeLaFicha(nuevo.direccion)
  }

  // Carga una ficha en el formulario.
  function usarFicha(f) {
    // Si ya había OTRA ficha cargada, sus datos no se mezclan con los de esta.
    const base = clienteId ? { direccion: PLANTILLA_DIRECCION }
      : retiro ? { ...cliente, ...(antesDeRetiroRef.current || { ciudad: '', direccion: PLANTILLA_DIRECCION }) }
      : cliente
    const ced = String(f.CEDULA || base.cedula || '').trim()
    setClienteId(f.CLIENTE_ID)
    cedulaFichaRef.current = String(f.CEDULA || '')
    celularBuscadoRef.current = claveCelular(base.celular || f.CELULAR)
    ponerCliente(rellenarConFicha(base, f, direccionSinCiudad(f.DIRECCION)))
    if (ced) {
      const t = inferirTipo(ced)
      setTipoId(t); setEmitirFactura(tipoIdMeta(t).factura)
      setCedulaError(validarIdentificacion(t, ced) || '')
    }
    setCelularError(validarCelular(String(base.celular || f.CELULAR || '')) || '')
    setClienteKey(k => k + 1)
    setClienteExistente(null)
  }

  // Cambiar tipo de identificación: revalida y ajusta la factura.
  // Pasaporte no tiene validación SRI → desactiva y bloquea la factura.
  function cambiarTipoId(nuevo) {
    setTipoId(nuevo)
    setCedulaError(cliente.cedula ? (validarIdentificacion(nuevo, cliente.cedula) || '') : '')
    setEmitirFactura(tipoIdMeta(nuevo).factura)
  }

  function validateStep1() {
    // Para YAW el step 1 siempre es válido (cliente prellenado)
    if (isYAW) return null
    const errCedula = validarIdentificacion(tipoId, cliente.cedula)
    const errCelular = validarCelular(cliente.celular)
    if (!cliente.nombre.trim()) return 'El nombre es obligatorio'
    if (errCedula) return errCedula
    if (errCelular) return errCelular
    if (!cliente.ciudad.trim()) return 'La ciudad de entrega es obligatoria'
    // La dirección acepta TEXTO LIBRE; la plantilla es solo una recomendación de
    // formato. Solo se exige que haya contenido real (no las etiquetas vacías).
    if (!cliente.direccion.trim() || plantillaVacia(cliente.direccion)) {
      return 'La dirección completa es obligatoria'
    }
    if (emitirFactura && !cliente.email.trim()) return '⚠️ Para emitir factura necesitas el correo del cliente'
    // ☠️ Que el campo NO esté vacío no es que sea un correo. Medido el
    // 21-ago-2026: 9 clientes con correos imposibles —"diegopicotv@@mail.com",
    // "gabrielasalvador3108@gmailcom", ".con", ".conm"— y cada uno es una factura
    // que rebota DESPUÉS de la venta, cuando el cliente ya se fue.
    //
    // Solo frena cuando va con factura: ahí falla seguro y el momento de
    // arreglarlo es con el cliente enfrente. Sin factura solo se avisa (ver el
    // campo), porque trabar una venta por un correo mal dictado es peor.
    if (emitirFactura && !emailPareceValido(cliente.email)) {
      return `⚠️ Ese correo no va a servir para la factura: "${limpiarEmail(cliente.email)}". Revísalo con el cliente.`
    }
    return null
  }

  // Igual que el onAdd del buscador: _uid propio y cantidad/precio por defecto.
  function normalizarItem(item) {
    return { ...item, _uid: nuevoUid(), cantidad: item.cantidad || 1, precioUnit: item.precioUnit || '' }
  }

  // Los ítems + los productos completos que siguen en el formulario sin agregar.
  function itemsConPendientes() {
    const { agregar } = resolverPendientes(Object.values(pendientes))
    return agregar.length ? [...items, ...agregar.map(normalizarItem)] : items
  }

  function validateStep2(lista = items) {
    if (lista.length === 0) return 'Debes agregar al menos un producto'
    if (!itemsValidos(lista)) return 'Completa cantidad y precio en todos los productos'
    return null
  }

  function validateStep3() {
    const totalPagado = pagos.reduce((s, p) => s + parseFloat(p.monto || 0), 0)
    if (totalPagado <= 0) return 'Debes registrar al menos una forma de pago (puede ser abono parcial)'
    return null
  }

  function canGoToStep(s) {
    if (s <= 1) return true
    if (s === 2) return !validateStep1()
    if (s >= 3) return !validateStep1() && !validateStep2(itemsConPendientes())
    return true
  }

  function scrollToError() {
    setTimeout(() => errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100)
  }

  function goToStep(s) {
    if (s > step) {
      if (step === 1) {
        const err = validateStep1()
        if (err) { setIntentoAvanzar(true); setError(err); scrollToError(); return }
      }
      if (step === 2) {
        // Un producto llenado y no agregado se perdía al avanzar (el paso 2 se
        // desmonta). Completo → entra solo; a medias → no avanza y dice qué falta.
        const { agregar, error: errPendiente } = resolverPendientes(Object.values(pendientes))
        if (errPendiente) { setError(errPendiente); scrollToError(); return }
        const lista = agregar.length ? [...items, ...agregar.map(normalizarItem)] : items
        const err = validateStep2(lista)
        if (err) { setError(err); scrollToError(); return }
        if (agregar.length) { setItems(lista); setPendientes({}) }
      }
      if (step === 3) {
        const err = validateStep3()
        if (err) {
          setError(err)
          setTimeout(() => pagoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100)
          setTimeout(() => pagoRef.current?.querySelector('input[inputmode="decimal"]')?.focus(), 300)
          return
        }
      }
    }
    setError('')
    setStep(s)
  }

  async function dispararFactura(pedidoId, clienteData, montoTotal) {
    // Se llama a NUESTRO endpoint, no a Datil directo, para que la key nunca
    // salga al navegador.
    //
    // Ojo con el silencio: `fetch` NO lanza cuando el servidor responde 500 o
    // 503, solo cuando se cae la red. Este try/catch estaba tragandose todo y
    // la unica senal de que una factura no salio era un console.error que nadie
    // mira. Ahora se revisa la respuesta y se avisa en pantalla; el servidor
    // ademas lo deja en el tablero de ERRORES.
    //
    // Lo que NO puede pasar: que un fallo al FACTURAR se vea como un fallo al
    // CREAR el pedido. Por eso esto vive fuera del try grande y solo avisa
    // (mismo motivo que la nota del inbox, mas abajo): el pedido ya esta en la
    // base y reintentarlo lo duplicaria.
    const cedula = String(clienteData.cedula || '')
    try {
      const res = await fetch('/api/factura/emitir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pedidoId,
          montoTotal,
          tipoId: clienteData.tipoCodigo || (cedula.length === 13 ? '04' : '05'),
          cliente: {
            nombre:  clienteData.nombre,
            cedula,
            celular: clienteData.celular,
            email:   clienteData.email,
          },
        }),
      })

      const d = await res.json().catch(() => ({}))
      // Un 200 no basta: la factura existe cuando Datil devolvio su id.
      if (!res.ok || !d.ok) throw new Error(d.error || `Error ${res.status}`)
    } catch(e) {
      console.error('Error disparando factura:', e)
      // El pedido SI se creo. Lo que fallo es la factura, y hay que decirlo:
      // callarlo es justo lo que dejo ~40 pedidos sin facturar sin que nadie
      // se enterara.
      alert(
        `⚠️ El pedido ${pedidoId} se creó bien, pero la FACTURA NO se emitió.\n\n` +
        `${e.message || 'error desconocido'}\n\n` +
        'Queda registrada en el tablero de ERRORES. Puedes reintentar desde la pantalla del pedido.'
      )
    }
  }

  async function handleSubmit() {
    const err1 = validateStep1()
    const err2 = validateStep2()
    const err3 = validateStep3()
    if (err1) { setIntentoAvanzar(true); setError(err1); setStep(isYAW ? 2 : 1); return }
    if (err2) { setError(err2); setStep(2); return }
    if (err3) { setError(err3); setStep(3); return }

    // El check "emitir factura" nace MARCADO, así que sin este aviso se emitían
    // facturas al SRI que el cliente no pidió. Se confirma con los datos reales
    // ANTES de crear el pedido, para poder volver y desmarcar si fue un error.
    //
    // Antes era un window.confirm: en el celular (y dentro del panel del inbox)
    // sale con el nombre del dominio arriba, se ve como un error del navegador y
    // no se le puede dar el color de la tienda. Ahora es el mismo modal de la
    // pantalla; la decisión es idéntica: Cancelar → vuelve, Sí → crea.
    if (emitirFactura) { setConfirmFactura(true); return }

    await crearPedido()
  }

  // "Cancelar" en la confirmación de factura: igual que el Cancelar del
  // window.confirm de antes, vuelve al paso de pago sin crear nada.
  function cancelarFactura() {
    setConfirmFactura(false)
    setStep(isYAW ? 2 : 3)
  }

  function aceptarFactura() {
    setConfirmFactura(false)
    crearPedido()
  }

  async function crearPedido() {
    // Ya se está creando, o ya se creó: nunca un segundo pedido desde este formulario.
    if (enviandoRef.current || creadoRef.current) return
    enviandoRef.current = true
    setLoading(true); setError('')

    // Una sola fuente para la dirección: la misma que se muestra en el preview y
    // en el PDF. Antes aquí se rearmaba con join(': ') y quedaba distinta.
    const direccionFinal = buildDireccion()

    // Para YAW no actualizamos el cliente (es un cliente compartido de tienda)
    // Si esto falla (sin internet), se suelta el candado: si no, el botón quedaría
    // en «Guardando…» para siempre.
    // Con OTRA cédula es otra persona: no se pisa la ficha cargada; el servidor
    // busca o crea la que corresponde.
    if (clienteId && !isYAW && mismaFicha(cedulaFichaRef.current, cliente.cedula)) {
      try {
      await fetch(`/api/clientes/${clienteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          NOMBRE: cliente.nombre,
          CEDULA: String(cliente.cedula),
          CELULAR: String(cliente.celular),
          EMAIL: cliente.email || '',
          // Retiro en tienda: no se pisa la dirección de su casa con la del local.
          ...(retiro ? {} : { CIUDAD: cliente.ciudad || '', DIRECCION: direccionFinal }),
        }),
      })
      } catch (e) {
        enviandoRef.current = false
        setError('No hay conexión. Revisa el internet y vuelve a intentar.')
        setLoading(false)
        return
      }
    }

    try {
      const res = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tiendaId: tienda,
          vendedorId: user.id,
          vendedorNombre: user.nombre || user.id,
          vendedorCodigo: user.codigo,
          cliente: { ...cliente, cedula: String(cliente.cedula), celular: String(cliente.celular), direccion: direccionFinal },
          items,
          pagos,
          emitirFactura,
          // Vacío = automática; el servidor la calcula y valida con la misma regla.
          fechaEntregaPrometida: fechaEntrega,
          notasVendedor,
          direccionTexto: direccionFinal,
          ciudadPedido: (cliente.ciudad || '').trim(),
          latitud, longitud,
          claveEnvio: claveEnvioRef.current,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      // ☠️ El pedido YA existe: el borrador se borra ahora mismo, antes de nada
      // que pueda fallar. Si sobreviviera, al volver se ofrecería "recuperar"
      // un pedido ya creado y saldría DOS veces.
      creadoRef.current = true
      borrarBorrador()

      // Repetido = el servidor devolvió el pedido que este formulario YA creó:
      // stock y factura ya se hicieron la primera vez. Solo se navega.
      const repetido = data.repetido === true

      // Descontar stock de sucursal si hay items de sucursal
      const itemsSucursal = repetido ? [] : items.filter(i => i.tipo === 'SUCURSAL' && i.sucursalId)
      for (const item of itemsSucursal) {
        try {
          await fetch('/api/sucursal', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: item.sucursalId,
              accion: 'vender',
              usuario: user?.nombre || user?.id || 'desconocido',
            }),
          })
        } catch (e) {
          console.error('Error descontando stock sucursal:', e)
        }
      }

      if (emitirFactura && !repetido) {
        dispararFactura(data.pedidoId, { ...cliente, cedula: String(cliente.cedula), celular: String(cliente.celular), tipoCodigo: tipoIdMeta(tipoId).codigo }, montoTotal)
      }
      // El inbox necesita el número para dejar su nota y marcar la venta. Se
      // avisa ANTES de navegar: después de router.push esta pantalla se va.
      //
      // ⚠️ En su PROPIO try/catch, igual que el PATCH de sucursal y que
      // dispararFactura. Si esto lanzara dentro del try grande lo agarraría el
      // `catch (e) { setError(e.message) }` de abajo: se pintaría el banner rojo
      // de error con el pedido YA creado en la base y `router.push` nunca
      // correría. El vendedor vería "error", lo intentaría de nuevo y el pedido
      // quedaría DUPLICADO. Un fallo al avisar no puede hacerse pasar por un
      // fallo al crear.
      if (esEmbed) {
        try {
          avisarPedidoCreado({
            // El monto que manda el servidor gana: hoy coincide con el del
            // formulario porque la fórmula está duplicada, pero si algún día allá
            // se aplica un descuento o un redondeo, la nota del inbox mentiría.
            pedidoId: data.pedidoId,
            montoTotal: data.montoTotal ?? montoTotal,
            url: `${window.location.origin}/dashboard/pedido/${data.pedidoId}`,
          })
        } catch (e) {
          console.error('Error avisando al inbox del pedido creado:', e)
        }
      }
      // Se conserva el embed al navegar: si no, el pedido recién creado
      // aparecería con el menú entero dentro del panel del inbox.
      // ☠️ El botón se queda en «Guardando…» hasta que la ficha nueva reemplace
      // esta pantalla. Antes un `finally` lo reactivaba en el acto y, mientras
      // cargaba la ficha, el formulario lleno invitaba a apretar otra vez.
      router.push(`/dashboard/pedido/${data.pedidoId}?nuevo=1${esEmbed ? '&embed=1' : ''}`)
    } catch (e) {
      // Falló de verdad: se puede reintentar, y con la MISMA clave, así que si
      // el pedido sí alcanzó a crearse el servidor devuelve ese.
      enviandoRef.current = false
      setError(e.message)
      setLoading(false)
    }
  }

  if (!user) return null

  // ← del encabezado. `router.back()` solo sirve si hay de dónde volver: si la
  // pantalla se abrió directo (enlace, panel del inbox, pestaña nueva) el
  // historial tiene una sola entrada y "atrás" sacaba del CRM o no hacía nada.
  // Ahí se va al tablero, sin perder el modo incrustado.
  function volverAtras() {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back()
    else router.push(`/dashboard${esEmbed ? '?embed=1' : ''}`)
  }

  const steps = ['Cliente', 'Productos', 'Entrega y Pago', 'Revisar']

  // Ancho del contenido.
  //
  // Suelto en el CRM el formulario va con tope de 672px centrado (`max-w-2xl
  // mx-auto`): en una pantalla ancha, sin ese tope, los campos quedarían
  // larguísimos y feos.
  //
  // Dentro del panel del inbox el ancho YA lo acota el panel (el CRM cree tener
  // 800px), así que el tope solo agrega vacío a los lados y desperdicia el poco
  // sitio que hay. En embed se usa el ancho completo. El aire lateral no se
  // pierde: el relleno `px-4` de los contenedores de arriba se conserva.
  const anchoContenido = esEmbed ? 'w-full' : 'max-w-2xl mx-auto'

  return (
    // h-dvh y no h-screen: en el celular 100vh mide la pantalla como si la
    // barra del navegador estuviera escondida, y con la barra a la vista el
    // final del formulario quedaba tapado.
    <div className="flex flex-col h-dvh md:h-auto">
      <div className="sticky top-0 z-10 bg-gray-950 border-b border-gray-800 px-4 pt-4 pb-3 md:static md:border-0 md:bg-transparent">
        <div className={`flex items-center gap-3 mb-4 ${anchoContenido}`}>
          <button type="button" onClick={volverAtras} aria-label="Volver"
            className="text-gray-500 hover:text-white min-w-[44px] min-h-[44px] -ml-3 flex items-center justify-center rounded-lg transition-colors">
            <span aria-hidden="true">←</span>
          </button>
          <h1 className="text-xl font-display font-bold text-white">Nueva Venta</h1>
        </div>
        <div className={anchoContenido}>
          <div className="flex items-center gap-1 mb-2">
            {steps.map((s, i) => (
              <div key={s} className="flex items-center gap-1 flex-1">
                <button onClick={() => goToStep(canGoToStep(i + 1) ? i + 1 : Math.min(i + 1, step + 1))}
                  aria-label={`Paso ${i + 1}: ${s}`} aria-current={step === i + 1 ? 'step' : undefined}
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors flex-shrink-0
                    ${step > i + 1 ? 'bg-green-500 text-white' : step === i + 1 ? 'text-white' : 'bg-gray-800 text-gray-500'}
                    ${canGoToStep(i + 1) ? '' : 'opacity-40'} cursor-pointer`}
                  style={step === i + 1 ? { backgroundColor: tiendaColor } : {}}>
                  {step > i + 1 ? '✓' : i + 1}
                </button>
                <span className={`text-xs hidden sm:block truncate ${step === i + 1 ? 'text-white' : 'text-gray-600'}`}>{s}</span>
                {i < steps.length - 1 && <div className={`flex-1 h-px min-w-1 ${step > i + 1 ? 'bg-green-500' : 'bg-gray-800'}`} />}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* overscroll-y-contain: en el celular este es el contenedor que se
          desliza; sin esto, el tirón de más al llegar arriba pasa a la página y
          el navegador lo toma como "refrescar".

          ☠️ SOLO en el celular (md:overscroll-y-auto). En escritorio (y dentro del
          inbox, que lo muestra a más de 768 px) este div NO tiene alto fijo: crece
          con el contenido y quien se desliza es la PÁGINA. Con contain, la rueda le
          llega primero a este div, que no tiene nada que deslizar, y no se la pasa
          a la página: no se podía bajar a los botones (8-oct, desde e862e7dd). */}
      {/* El relleno de abajo deja ver lo último por encima de la barra fija de
          Atrás/Siguiente, que ahora suma la zona segura del iPhone. */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-y-contain md:overscroll-y-auto"
        style={{ paddingBottom: 'calc(7rem + env(safe-area-inset-bottom))' }}>
        <div className={`${anchoContenido} px-4 pt-4`}>
          {confirmCancelar && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center p-4"
              onClick={() => setConfirmCancelar(false)}>
              <div ref={cajaCancelarRef} role="dialog" aria-modal="true" aria-labelledby={idCampo('cancelar-titulo')}
                onClick={e => e.stopPropagation()}
                className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-5 space-y-4">
                <div>
                  <h3 id={idCampo('cancelar-titulo')} className="text-white font-semibold text-base">¿Cancelar este pedido?</h3>
                  <p className="text-sm text-gray-400 mt-1">Se borra lo que ya llenaste. No se guarda nada.</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" data-autofocus onClick={() => setConfirmCancelar(false)}
                    className="btn-secondary flex-1 py-3">No, seguir</button>
                  <button type="button" onClick={cancelarPedido}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-500 transition-colors">Sí, cancelar</button>
                </div>
              </div>
            </div>
          )}
          {/* ¿Recuperar el pedido que se estaba llenando? */}
          {borradorOfrecido && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center p-4">
              <div ref={cajaBorradorRef} role="dialog" aria-modal="true" aria-labelledby={idCampo('borrador-titulo')}
                className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-5 space-y-4">
                <div>
                  <div className="text-2xl mb-2" aria-hidden="true">📝</div>
                  <h3 id={idCampo('borrador-titulo')} className="text-white font-semibold text-base">¿Deseas volver a llenar el pedido?</h3>
                  <p className="text-sm text-gray-400 mt-1">
                    Tenías un pedido sin terminar ({haceCuanto(borradorOfrecido.guardado)}):
                  </p>
                  <div className="mt-2 bg-gray-800/60 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white">
                    {resumenBorrador(borradorOfrecido)}
                  </div>
                  {borradorOfrecido.sinComprobante && (
                    <p className="text-xs text-yellow-400 mt-2">
                      La foto del comprobante de pago no se guarda: tendrás que volver a subirla.
                    </p>
                  )}
                </div>
                <button type="button" onClick={recuperarBorrador} data-autofocus
                  className="w-full py-3 rounded-xl text-sm font-semibold text-white"
                  style={{ backgroundColor: tiendaColor }}>
                  ✅ Sí, recuperar el pedido
                </button>
                <button type="button" onClick={descartarBorrador}
                  className="w-full py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-gray-400 border border-gray-700 hover:bg-gray-800 transition-colors">
                  No, empezar uno nuevo
                </button>
              </div>
            </div>
          )}

          {avisoFoto && (
            <div role="status" className="bg-mandarina-500/10 border border-mandarina-500/40 text-mandarina-300 text-sm px-4 py-3 rounded-xl mb-4 flex items-start gap-2">
              <span className="flex-1">{avisoFoto}</span>
              <button type="button" onClick={() => setAvisoFoto('')} aria-label="Cerrar aviso"
                className="text-mandarina-400 hover:text-white -my-2 -mr-2 min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors">
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          )}

          {avisoComprobante && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-sm px-4 py-3 rounded-xl mb-4 flex items-start gap-2">
              <span className="flex-1">Pedido recuperado. Vuelve a subir la foto del comprobante de pago.</span>
              <button type="button" onClick={() => setAvisoComprobante(false)} aria-label="Cerrar aviso"
                className="text-yellow-500 hover:text-white -my-2 -mr-2 min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors">
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          )}

          {error && (
            <div ref={errorRef} role="alert" className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl mb-4 scroll-mt-20">
              {error}
            </div>
          )}

          {/* Confirmar la FACTURA ELECTRÓNICA antes de crear el pedido. Mismo
              molde que el de "cliente ya registrado"; ver handleSubmit. */}
          {confirmFactura && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center p-4"
              onClick={e => e.target === e.currentTarget && cancelarFactura()}>
              <div ref={cajaFacturaRef} role="dialog" aria-modal="true" aria-labelledby={idCampo('factura-titulo')}
                className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-2xl" aria-hidden="true">🧾</span>
                  <h3 id={idCampo('factura-titulo')} className="text-white font-semibold text-base">Se emitirá FACTURA ELECTRÓNICA al SRI</h3>
                </div>
                <div className="bg-gray-800/60 rounded-xl px-4 py-3 space-y-1.5 text-sm">
                  <div className="flex justify-between gap-4"><span className="text-gray-500">Cliente</span><span className="text-white text-right">{cliente.nombre || '(sin nombre)'}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-gray-500">{tipoId === 'RUC' ? 'RUC' : 'Cédula'}</span><span className="text-white text-right font-mono">{cliente.cedula}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-gray-500">Correo</span><span className="text-white text-right break-all">{limpiarEmail(cliente.email)}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-gray-500">Total</span><span className="text-white text-right font-bold">${montoTotal.toFixed(2)}</span></div>
                </div>
                <p className="text-gray-400 text-sm">
                  Si el cliente <strong className="text-white">NO</strong> pidió factura, dale Cancelar y desmarca “Emitir factura electrónica” en el paso 1.
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={cancelarFactura} data-autofocus
                    className="btn-secondary flex-1 py-3">Cancelar</button>
                  <button type="button" onClick={aceptarFactura} disabled={loading}
                    className="btn-primary flex-1 py-3" style={{ backgroundColor: tiendaColor }}>
                    Sí, emitir factura
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal: cliente ya existe (reemplaza window.confirm nativo) */}
          {clienteExistente && !borradorOfrecido && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center p-4"
              onClick={e => e.target === e.currentTarget && setClienteExistente(null)}>
              <div ref={cajaClienteRef} role="dialog" aria-modal="true" aria-labelledby={idCampo('existe-titulo')}
                className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-2xl" aria-hidden="true">👤</span>
                  <h3 id={idCampo('existe-titulo')} className="text-white font-semibold text-base">Cliente ya registrado</h3>
                </div>
                {clienteExistente.length === 1 ? (
                  <>
                    <div className="bg-gray-800/60 rounded-xl px-4 py-3 space-y-1.5 text-sm">
                      <div className="flex justify-between gap-4"><span className="text-gray-500">Nombre</span><span className="text-white text-right">{clienteExistente[0].NOMBRE}</span></div>
                      <div className="flex justify-between gap-4"><span className="text-gray-500">Cédula</span><span className="text-white text-right">{clienteExistente[0].CEDULA || '—'}</span></div>
                      <div className="flex justify-between gap-4"><span className="text-gray-500">Celular</span><span className="text-white text-right">{clienteExistente[0].CELULAR || '—'}</span></div>
                      <div className="flex justify-between gap-4"><span className="text-gray-500">Dirección</span><span className="text-white text-right">{clienteExistente[0].DIRECCION || 'No registrada'}</span></div>
                    </div>
                    <p className="text-gray-400 text-sm">¿Autocompletar los datos de este cliente?</p>
                  </>
                ) : (
                  <>
                    <p className="text-gray-400 text-sm">Ese celular está en {clienteExistente.length} fichas. ¿Quién es?</p>
                    <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                      {clienteExistente.map(f => (
                        <button key={f.CLIENTE_ID} type="button" onClick={() => usarFicha(f)}
                          className="w-full text-left bg-gray-800/60 hover:bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 transition-colors">
                          <span className="block text-white text-sm font-medium">{f.NOMBRE}</span>
                          <span className="block text-gray-400 text-xs">{[f.CEDULA, f.CIUDAD].filter(Boolean).join(' · ')}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <div className="flex gap-2">
                  <button type="button" onClick={() => setClienteExistente(null)}
                    className="btn-secondary flex-1 py-3">No, seguir</button>
                  {clienteExistente.length === 1 && (
                    <button type="button" data-autofocus onClick={() => usarFicha(clienteExistente[0])}
                      className="btn-primary flex-1 py-3">Sí, autocompletar</button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 1 — oculto para YAW (saltan directo al 2) */}
          {step === 1 && !isYAW && (
            <div className="space-y-4">
              <BuscadorCliente onSelect={c => {
                setClienteId(c.CLIENTE_ID || c.id || null)
                const ced = String(c.CEDULA||c.cedula||'').trim()
                cedulaFichaRef.current = ced
                celularBuscadoRef.current = claveCelular(c.CELULAR||c.celular)
                ponerCliente({ nombre: c.NOMBRE||c.nombre||'', cedula: ced, celular: String(c.CELULAR||c.celular||''), email: c.EMAIL||c.email||'', ciudad: c.CIUDAD||c.ciudad||'', direccion: direccionSinCiudad(c.DIRECCION||c.direccion) || PLANTILLA_DIRECCION })
                const t = inferirTipo(ced); setTipoId(t); setEmitirFactura(tipoIdMeta(t).factura)
                setClienteKey(k => k + 1)
                setUsarMapa(false)
                setCedulaError(''); setCelularError('')
              }} />
              {clienteId && (
                <div className="flex items-center justify-between bg-green-500/10 border border-green-500/30 rounded-xl px-3 py-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-green-400 text-sm">✅</span>
                    <span className="text-green-400 text-xs font-medium">Cliente existente cargado</span>
                  </div>
                  <button type="button" onClick={() => { setClienteId(null); antesDeRetiroRef.current = null; cedulaFichaRef.current = ''; celularBuscadoRef.current = ''; setAvisoCelular(''); quitarPunto(); setClienteKey(k => k + 1); setCliente({ nombre: '', cedula: '', celular: '', email: '', ciudad: '', direccion: PLANTILLA_DIRECCION }); setTipoId('CEDULA'); setEmitirFactura(true) }}
                    className="text-xs text-gray-500 hover:text-red-400 px-2 -my-2 -mr-2 min-h-[40px] transition-colors">
                    <span aria-hidden="true">✕ </span>Limpiar
                  </button>
                </div>
              )}
              {/* ☠️ autoComplete="off" y los `name="x-…"` se quedan a propósito
                  (commit 2790113d): el vendedor llena los datos del CLIENTE, y
                  con "name"/"tel"/"email" el navegador le ofrecía los SUYOS. */}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <div className="label" id={idCampo('tipo-id')}>Tipo de identificación *</div>
                  <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby={idCampo('tipo-id')}>
                    {TIPOS_ID.map(t => (
                      <button key={t.key} type="button" onClick={() => cambiarTipoId(t.key)}
                        aria-pressed={tipoId === t.key}
                        className={`py-2.5 min-h-[44px] rounded-xl text-sm font-semibold border-2 transition-colors
                          ${tipoId === t.key ? 'border-mandarina-500 bg-mandarina-500/10 text-mandarina-400' : 'border-gray-700 bg-gray-800/50 text-gray-400 hover:text-white'}`}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
                {/* Cédula y celular: lado a lado desde sm, uno debajo del otro
                    en el celular. Antes el celular quedaba solo en media
                    columna con la otra mitad vacía. */}
                <div className="col-span-2 sm:col-span-1">
                  <label className="label" htmlFor={idCampo('celular')}>Celular *</label>
                  <input id={idCampo('celular')}
                    className={`input ${celularError ? 'border-red-500' : faltaVisible('celular') && !cliente.celular.trim() ? 'border-yellow-500/50' : ''}`}
                    type="tel" placeholder="0987654321" value={cliente.celular}
                    autoComplete="off" inputMode="tel" name="x-celular"
                    aria-invalid={!!celularError || (faltaVisible('celular') && !cliente.celular.trim()) || undefined}
                    aria-describedby={celularError ? idCampo('celular-err') : undefined}
                    onBlur={e => {
                      marcarTocado('celular')
                      // Con una ficha ya cargada, un celular distinto es su número nuevo.
                      if (!clienteId && !validarCelular(e.target.value)) buscarPorCelular(e.target.value, cliente.cedula)
                    }}
                    onChange={e => {
                      const v = celularEscrito(e.target.value)
                      setCliente(p => ({...p, celular: v}))
                      setCelularError(validarCelular(v) || '')
                      // Busca apenas está completo, sin esperar a que salga de la
                      // casilla. Si lo borra y lo reescribe, vuelve a preguntar.
                      if (clienteId) return
                      if (!validarCelular(v)) buscarPorCelular(v, cliente.cedula)
                      else { celularBuscadoRef.current = ''; setAvisoCelular('') }
                    }} />
                  {avisoCelular && !clienteId && <p role="status" className="text-gray-400 text-xs mt-1">{avisoCelular}</p>}
                  {celularError && <p id={idCampo('celular-err')} className="text-red-400 text-xs mt-1">{celularError}</p>}
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="label" htmlFor={idCampo('cedula')}>{tipoIdMeta(tipoId).label} *</label>
                  <input id={idCampo('cedula')}
                    className={`input ${cedulaError ? 'border-red-500' : faltaVisible('cedula') && !cliente.cedula.trim() ? 'border-yellow-500/50' : ''}`}
                    placeholder={tipoIdMeta(tipoId).placeholder} value={cliente.cedula}
                    autoComplete="off" inputMode={tipoIdMeta(tipoId).inputMode} name="x-cedula"
                    autoCapitalize={tipoId === 'PASAPORTE' ? 'characters' : 'none'} spellCheck={false}
                    aria-invalid={!!cedulaError || (faltaVisible('cedula') && !cliente.cedula.trim()) || undefined}
                    aria-describedby={cedulaError ? idCampo('cedula-err') : undefined}
                    onChange={e => { const v = e.target.value.replace(/\s/g, ''); setCliente(p => ({...p, cedula: v})); setCedulaError(validarIdentificacion(tipoId, v) || '') }}
                    onBlur={async e => {
                      marcarTocado('cedula')
                      const ced = e.target.value.trim()
                      if (ced.length < 5) return
                      if (clienteId && ced === cedulaFichaRef.current.trim()) return
                      try {
                        const r = await fetch(`/api/clientes?q=${encodeURIComponent(ced)}`)
                        const d = await r.json()
                        const found = (d.clientes||[]).find(c => String(c.CEDULA).trim()===ced)
                        if (found) setClienteExistente([found])
                      } catch(err) {}
                    }} />
                  {clienteId && !cedulaError && !mismaFicha(cedulaFichaRef.current, cliente.cedula) && (
                    <p role="status" className="text-yellow-400 text-xs mt-1">Cédula distinta a la del cliente cargado: se guardará como otra persona.</p>
                  )}
                  {cedulaError && <p id={idCampo('cedula-err')} className="text-red-400 text-xs mt-1">{cedulaError}</p>}
                </div>
                <div className="col-span-2">
                  <label className="label" htmlFor={idCampo('nombre')}>Nombre completo *</label>
                  <input id={idCampo('nombre')} className={`input ${faltaVisible('nombre') && !cliente.nombre.trim() ? 'border-yellow-500/50' : ''}`}
                    placeholder="María García" value={cliente.nombre}
                    autoComplete="off" autoCapitalize="words"
                    aria-invalid={(faltaVisible('nombre') && !cliente.nombre.trim()) || undefined}
                    onBlur={() => marcarTocado('nombre')}
                    onChange={e => setCliente(p => ({...p, nombre: e.target.value}))} />
                </div>
                <div className="col-span-2">
                  <label className="label" htmlFor={idCampo('email')}>Email {emitirFactura ? '* (requerido para factura)' : '(opcional)'}</label>
                  <input id={idCampo('email')}
                    className={`input ${emitirFactura && !cliente.email && faltaVisible('email') ? 'border-yellow-500/50' : ''}`}
                    type="email" inputMode="email" autoCapitalize="none" spellCheck={false}
                    autoComplete="off" name="x-email" placeholder="cliente@gmail.com" value={cliente.email}
                    aria-invalid={(!!cliente.email.trim() && !emailPareceValido(cliente.email)) || (emitirFactura && !cliente.email && faltaVisible('email')) || undefined}
                    aria-describedby={idCampo('email-ayuda')}
                    onBlur={() => marcarTocado('email')}
                    onChange={e => setCliente(p => ({...p, email: e.target.value}))} />
                  <div id={idCampo('email-ayuda')}>
                  {emitirFactura && !cliente.email && faltaVisible('email') && (
                    <p className="text-yellow-400 text-xs mt-1">⚠️ Necesitas el correo para emitir factura</p>
                  )}
                  {/* El aviso sale mientras escribe, no al intentar avanzar: si el
                      cliente está enfrente, este es el único momento de corregirlo.
                      Se muestra el correo YA LIMPIO porque es lo que se va a
                      guardar — los espacios se quitan solos y no valen un regaño. */}
                  {!!cliente.email.trim() && !emailPareceValido(cliente.email) && (
                    <p className="text-red-400 text-xs mt-1">
                      ✗ Eso no parece un correo: <span className="font-mono">{limpiarEmail(cliente.email)}</span>
                      {emitirFactura ? ' — la factura va a rebotar.' : ' — se va a guardar así.'}
                    </p>
                  )}
                  {!!cliente.email.trim() && emailPareceValido(cliente.email)
                    && limpiarEmail(cliente.email) !== cliente.email && (
                    <p className="text-gray-400 text-xs mt-1">
                      Se guardará como <span className="font-mono">{limpiarEmail(cliente.email)}</span>
                    </p>
                  )}
                  </div>
                </div>
              </div>
              {tipoId === 'PASAPORTE' ? (
                <div className="flex items-center gap-3 card p-4 opacity-70">
                  <span className="text-xl">🚫</span>
                  <div>
                    <div className="text-gray-300 text-sm font-medium">Factura electrónica no disponible</div>
                    <div className="text-gray-500 text-xs">Con pasaporte no se emite factura al SRI (sin validación).</div>
                  </div>
                </div>
              ) : (
                <label className="flex items-center gap-3 card p-4 cursor-pointer hover:border-gray-600 transition-colors">
                  <input type="checkbox" checked={emitirFactura} onChange={e => setEmitirFactura(e.target.checked)}
                    className="w-5 h-5 accent-orange-500" />
                  <div>
                    <div className="text-white text-sm font-medium">Emitir factura electrónica</div>
                    <div className="text-gray-500 text-xs">Se enviará al SRI via Dátil</div>
                  </div>
                </label>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <div className="label mb-0 mr-auto" id={idCampo('direccion-titulo')}>Dirección de entrega *</div>
                  <button type="button" onClick={retiro ? quitarRetiro : ponerRetiro} aria-pressed={retiro}
                    className={`text-xs px-3 min-h-[36px] rounded-full border transition-colors ${retiro ? 'bg-purple-600 border-purple-600 text-white font-semibold' : 'border-purple-500/60 text-purple-300 hover:bg-purple-500/10'}`}>
                    <span aria-hidden="true">{retiro ? '✓ ' : '🏪 '}</span>RETIRO EN TIENDA
                  </button>
                  <button type="button" onClick={() => { if (retiro) quitarRetiro(); setUsarMapa(!usarMapa) }} aria-pressed={usarMapa}
                    className={`text-xs px-3 min-h-[36px] rounded-full border transition-colors ${usarMapa ? 'text-white border-transparent' : 'border-gray-700 text-gray-500'}`}
                    style={usarMapa ? { backgroundColor: tiendaColor } : {}}>
                    <span aria-hidden="true">📍 </span>{usarMapa ? 'Ocultar mapa' : 'Usar mapa'}
                  </button>
                </div>
                {/* El mapa AYUDA a llenar los campos, no los reemplaza: antes los
                    escondía y la ciudad, que es obligatoria, no se podía escribir. */}
                {usarMapa && (
                  <div className="mb-3">
                    <MapaPicker lat={latitud} lng={longitud} onSelect={ubicacionElegida} />
                  </div>
                )}
                  <div className="space-y-3">
                    <div>
                      <label htmlFor={idCampo('ciudad')} className="block text-xs text-gray-500 mb-1">Ciudad de entrega *</label>
                      <input id={idCampo('ciudad')}
                        className={`input ${faltaVisible('ciudad') && !cliente.ciudad.trim() ? 'border-yellow-500/40' : ''}`}
                        autoComplete="off" autoCapitalize="words" name="x-ciudad" placeholder="Ej: Quito, Guayaquil, Cuenca" value={cliente.ciudad}
                        aria-invalid={(faltaVisible('ciudad') && !cliente.ciudad.trim()) || undefined}
                        onBlur={() => marcarTocado('ciudad')}
                        onChange={e => setCliente(p => ({...p, ciudad: e.target.value}))} />
                    </div>
                    <div>
                      <label htmlFor={idCampo('direccion')} className="block text-xs text-gray-500 mb-1">Dirección completa *</label>
                      {/* Llega con las etiquetas del formato de la empresa ya
                          escritas; el vendedor completa al lado de cada una. */}
                      <textarea id={idCampo('direccion')} ref={refDireccion} autoComplete="off" name="x-direccion" rows={6}
                        className={`input resize-none leading-relaxed ${faltaVisible('direccion') && plantillaVacia(cliente.direccion) ? 'border-yellow-500/40' : ''}`}
                        placeholder={PLANTILLA_DIRECCION}
                        value={cliente.direccion}
                        aria-invalid={(faltaVisible('direccion') && plantillaVacia(cliente.direccion)) || undefined}
                        aria-describedby={idCampo('direccion-ayuda')}
                        onBlur={() => marcarTocado('direccion')}
                        onChange={e => {
                          const v = e.target.value
                          // Borrar o cambiar la línea del link también mueve el punto (y el QR).
                          if (urlCambio(cliente.direccion, v)) puntoDeLaFicha(v)
                          setCliente(p => ({...p, direccion: v}))
                        }} />
                      <p id={idCampo('direccion-ayuda')} className="text-xs text-gray-600 mt-1">Completa cada línea. La ciudad se guarda aparte, en el campo de arriba.</p>
                    </div>
                    {buildDireccion() && (
                      <div className="bg-gray-800 rounded-xl px-3 py-2 text-xs text-gray-400">
                        📋 PDF:
                        <span className="text-white block whitespace-pre-line mt-0.5">{buildDireccion()}</span>
                      </div>
                    )}
                  </div>
                {puntoValido(latitud, longitud) && (
                  <div className="mt-3">
                    <EnlaceMapa lat={latitud} lng={longitud} onQuitar={quitarPunto} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Selector de tienda — oculto para YAW.
                  Solo se ofrecen las tiendas asignadas al vendedor en Usuarios.
                  SUCURSAL no es una tienda: es la vía de venta desde stock de
                  sucursal, así que se muestra siempre. */}
              {!isYAW && (
                <div className="flex gap-2" role="group" aria-label="Tienda">
                  {[
                    { key: 'MANDARINA', label: '🍊 Mandarina', color: '#FF6B00' },
                    { key: 'INDSTORE',  label: '🏪 Indstore',  color: '#E91E8C' },
                    { key: 'SUCURSAL',  label: '🏬 Sucursal',  color: '#10B981' },
                  ].filter(t => t.key === 'SUCURSAL' || puedeVerTienda(user, t.key)).map(t => (
                    <button key={t.key} type="button" onClick={() => setTienda(t.key)} aria-pressed={tienda === t.key}
                      className={`flex-1 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold transition-colors border
                        ${tienda === t.key ? 'text-white border-transparent' : 'bg-transparent text-gray-500 border-gray-700'}`}
                      style={tienda === t.key ? { backgroundColor: t.color } : {}}>
                      {t.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Vista Sucursal */}
              {tienda === 'SUCURSAL' && !isYAW && (
                <div>
                  {loadingSucursal ? (
                    <div className="flex justify-center py-8" role="status">
                      <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                      <span className="sr-only">Cargando productos de sucursal…</span>
                    </div>
                  ) : sucursalProductos.length === 0 ? (
                    <div className="card p-6 text-center text-gray-500 border-dashed">
                      <div className="text-3xl mb-2">🏬</div>
                      <div className="text-sm">No hay productos en sucursal con stock disponible</div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {sucursalProductos.map(p => (
                        <button key={p.ID} type="button" onClick={() => agregarDesdeSucursal(p)}
                          className="card text-left hover:border-green-500/50 overflow-hidden transition-colors">
                          <div className="aspect-square bg-gray-800">
                            {p.FOTO_URL
                              ? <img src={p.FOTO_URL} alt="" loading="lazy" className="w-full h-full object-cover" />
                              : <div className="w-full h-full flex items-center justify-center text-3xl text-gray-600">👕</div>}
                          </div>
                          <div className="p-2">
                            <div className="text-xs font-medium text-white line-clamp-2 mb-1">{p.NOMBRE}</div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-gray-500">{p.TALLA}{p.COLOR ? ` · ${p.COLOR}` : ''}</span>
                              <span className="text-xs font-bold text-green-400">{p.STOCK} uds</span>
                            </div>
                            {p.PRECIO > 0 && <div className="text-xs text-mandarina-400 font-medium mt-1">${parseFloat(p.PRECIO).toFixed(2)}</div>}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {/* Banner YAW — muestra tienda y cliente fijo */}
              {isYAW && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-purple-500/30 bg-purple-500/5">
                  <span className="text-purple-400 text-lg">🛒</span>
                  <div>
                    <div className="text-purple-300 text-sm font-semibold">Tienda YAW</div>
                    <div className="text-xs text-gray-500">{cliente.nombre} · {cliente.ciudad}</div>
                  </div>
                </div>
              )}
              {/* soloPersonalizado=true para YAW: no muestra búsqueda Shopify ni catálogo */}
              <BuscadorProductos
                tienda={tienda}
                soloPersonalizado={isYAW}
                onAdd={item => setItems(p => [...p, normalizarItem(item)])}
                onPendiente={reportarPendiente}
                fotoFrente={fotoFrente}
                onFrenteUsada={() => setFotoFrente(null)}
              />
              {items.length === 0 && (
                <div className="card p-6 text-center text-gray-500 border-dashed">
                  <div className="text-3xl mb-2">👕</div>
                  <div className="text-sm">{isYAW ? 'Agrega un producto personalizado' : 'Busca un producto o agrega uno personalizado'}</div>
                </div>
              )}
              {items.length > 0 && (
                <div className="space-y-3">
                  {items.map((item, idx) => (
                    <ItemProducto key={item._uid || idx} item={item} index={idx}
                      onChange={updated => setItems(p => p.map((it, i) => i === idx ? updated : it))}
                      onRemove={() => setItems(p => p.filter((_, i) => i !== idx))}
                      onDuplicate={() => duplicarItem(idx)} />
                  ))}
                  <div className="card p-4 flex justify-between items-center">
                    <span className="text-gray-400 text-sm">{items.reduce((s,i) => s + parseInt(i.cantidad||1), 0)} prendas</span>
                    <span className="text-white font-bold text-lg">${montoTotal.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="card p-5">
                <h3 className="font-semibold text-white mb-3">📅 Fecha estimada de entrega</h3>
                {!fechaEntrega ? (
                  <>
                    <p className="text-white">{parseFechaCalendario(fechaEntregaPedido())?.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                    <p className="text-xs text-gray-500 mt-1">Automática: {DIAS_ENTREGA} días laborables desde hoy.</p>
                    <button type="button" className="text-xs text-orange-400 underline mt-2 min-h-[40px]"
                      onClick={() => setFechaEntrega(fechaMinimaElegida())}>
                      Cambiar fecha
                    </button>
                  </>
                ) : (
                  <>
                    <div className="text-xs text-gray-500 mb-2">Si la cambias, mínimo <span className="text-white">{DIAS_ENTREGA_MIN_ELEGIDA} días laborables</span>.</div>
                    <input type="date" className="input" min={fechaMinimaElegida()} value={fechaEntrega}
                      aria-label="Fecha de entrega"
                      aria-invalid={!!resolverFechaEntrega(fechaEntrega).error || undefined}
                      aria-describedby={resolverFechaEntrega(fechaEntrega).error ? idCampo('fecha-err') : undefined}
                      onChange={e => setFechaEntrega(e.target.value)} />
                    {resolverFechaEntrega(fechaEntrega).error && (
                      <p id={idCampo('fecha-err')} className="text-red-400 text-xs mt-2">⚠️ Lo más pronto que puedes escoger es {parseFechaCalendario(fechaMinimaElegida())?.toLocaleDateString('es-EC', { day: 'numeric', month: 'long' })}.</p>
                    )}
                    <button type="button" className="text-xs text-orange-400 underline mt-2 min-h-[40px]"
                      onClick={() => setFechaEntrega('')}>
                      Volver a la automática ({DIAS_ENTREGA} días)
                    </button>
                  </>
                )}
              </div>
              <div ref={pagoRef}><SeccionPago pagos={pagos} onChange={setPagos} montoTotal={montoTotal} /></div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-white">Revisa con el cliente</h2>

              {/* Preview del documento que verá el cliente. Es el punto de no
                  retorno: al dar DE ACUERDO el pedido se crea y se va a fábrica,
                  y a partir de ahí solo un ADMIN puede modificar los productos. */}
              <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-xs px-4 py-3 rounded-xl">
                ⚠️ Revisa tallas, colores, cantidades y precios. Al dar <strong>DE ACUERDO</strong> el
                pedido entra a fábrica y ya no lo podrás editar: los cambios los tendrá que hacer un ADMIN.
              </div>

              <div className="card p-3 overflow-hidden">
                <PdfScaler>
                  <PdfGracias
                    pedido={pedidoPreview}
                    items={pedidoPreview.items}
                    cliente={clientePreview}
                    tiendaColor={tiendaColor}
                  />
                </PdfScaler>
              </div>

              <div className="card p-5 space-y-2.5 text-sm">
                {[
                  ['Tienda', tienda],
                  ['Cliente', cliente.nombre],
                  [tipoIdMeta(tipoId).label, cliente.cedula],
                  ['Ciudad', (cliente.ciudad || '').trim() || '—'],
                  ['Dirección', buildDireccion() || cliente.direccion],
                  ['Factura', tipoId === 'PASAPORTE' ? '🚫 No (pasaporte)' : emitirFactura ? '✅ Sí' : '❌ No'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <span className="text-gray-500 shrink-0">{k}</span>
                    <span className="text-white text-right text-xs whitespace-pre-line">{v}</span>
                  </div>
                ))}
                <hr className="border-gray-800" />
                <div className="flex justify-between"><span className="text-gray-500">Productos</span><span className="text-white">{items.length} ítems</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Total</span><span className="text-white font-bold text-xl">${montoTotal.toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Pagos</span>
                  <span className="text-green-400">${montoAbonado.toFixed(2)}</span>
                </div>
                <hr className="border-gray-800" />
                <div className="flex justify-between"><span className="text-gray-500">Entrega</span>
                  <span className="text-white">{parseFechaCalendario(fechaEntrega || fechaEntregaPedido())?.toLocaleDateString('es-EC', {day:'numeric',month:'long',year:'numeric'}) || fechaEntrega}</span>
                </div>
              </div>
              <div>
                <label className="label" htmlFor={idCampo('notas')}>Notas internas</label>
                <textarea id={idCampo('notas')} className="input resize-none" rows={3} placeholder="Instrucciones especiales para fábrica, urgencias…"
                  value={notasVendedor} onChange={e => setNotasVendedor(e.target.value)} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* La barra de Atrás / Siguiente. Ojo: acá el problema NO era un tope de
          ancho —esta barra nunca tuvo `max-w-2xl`— sino el corrimiento para
          dejarle sitio al menú lateral. En embed ese menú NO existe (lo quita el
          layout), así que ese hueco quedaba muerto y el botón Siguiente no
          llegaba al borde izquierdo. Los botones son `flex-1`, así que al soltar
          la barra se estiran solos.
          El hueco es `md:left-56` = el ancho real del menú (`w-56`, 224px).
          Antes era `md:left-60` y dejaba 16px de formulario asomando (21-nov).
          Abajo suma la zona segura del iPhone (la barrita de inicio tapaba la
          mitad de los botones). */}
      <div className={`fixed bottom-0 left-0 right-0 ${esEmbed ? '' : 'md:left-56'} bg-gray-950/95 backdrop-blur border-t border-gray-800 p-4 flex gap-3`}
        style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
        {/* En el paso 4 "Atrás" se convierte en EDITAR: devuelve al paso de
            productos, que es lo que el cliente pide corregir el 99% de las veces. */}
        {step === 4 ? (
          <button type="button" onClick={() => goToStep(2)} disabled={loading} className="btn-secondary flex-1">✏️ EDITAR</button>
        ) : step > 1 && !(isYAW && step === 2) ? (
          <button type="button" onClick={() => goToStep(step - 1)} className="btn-secondary flex-1">← Atrás</button>
        ) : (
          // Primer paso: no hay "Atrás", así que va Cancelar (21-nov, pedido de Rodrigo).
          <button type="button" onClick={() => conTrabajo ? setConfirmCancelar(true) : cancelarPedido()}
            className="btn-secondary flex-1">✕ Cancelar</button>
        )}
        {step < 4 ? (
          // Siempre se puede tocar. Antes se apagaba en gris sin decir por qué y
          // los mensajes de goToStep («La ciudad de entrega es obligatoria»…)
          // nunca llegaban a verse. Ahora, si falta algo, lo dice y lleva ahí.
          <button type="button" onClick={() => goToStep(step + 1)}
            className="btn-primary flex-1"
            style={{ backgroundColor: tiendaColor }}>
            Siguiente →
          </button>
        ) : (
          <button type="button" onClick={handleSubmit} disabled={loading || confirmFactura} className="btn-primary flex-1"
            style={{ backgroundColor: tiendaColor }}>
            {loading
              ? <span className="flex items-center justify-center gap-2"><svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Guardando…</span>
              : '✅ DE ACUERDO'}
          </button>
        )}
      </div>
    </div>
  )
}

// useSearchParams() exige <Suspense> encima o el build falla.
export default function NuevoPedidoPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <NuevoPedidoContenido />
    </Suspense>
  )
}
