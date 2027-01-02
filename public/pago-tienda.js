/*
 * pago-tienda.js — Botones de pago propios de las tiendas (11/12-nov-2026).
 * Lo sirve el CRM; el tema lo carga en TODAS las páginas con una línea (sección
 * "Liquid personalizado" del pie de página):
 *
 *   mandarinaec.com → <script src="https://crm.apps.mandarinaec.com/pago-tienda.js" defer></script>
 *   indlovers.com   → <script src="https://crm.apps.mandarinaec.com/pago-tienda.js" data-tienda="INDSTORE" defer></script>
 *
 * Cada tienda tiene su config en TIENDAS (abierto, bancos, colores). IND además:
 *   - 🌎 PAGO INTERNACIONAL → el checkout de Shopify de siempre (lo que esté configurado ahí).
 *   - Fuera de Ecuador (mercado de Shopify ≠ EC) no toca nada: la tienda queda como siempre.
 * Skill: ~/.claude/skills/pasarela-tienda.
 *
 * Esconde el "Pagar pedido" y el "Comprar ahora" de Shopify y pone en su lugar
 * dos botones, en el carrito, en la ventanita "Artículo agregado" y en la ficha
 * del producto:
 *   💳 PAGAR CON TARJETA      → recuadro con CRM/pagar (Payphone) sin salir de la tienda.
 *   🏦 PAGAR CON TRANSFERENCIA → el mismo recuadro con &m=t: bancos, cuenta, monto y foto
 *      del comprobante (docs/superpowers/specs/2026-11-12-transferencia-en-tienda-design.md).
 *
 * SALIDA SEGURA: con ABIERTO_A_TODOS=false solo actúa en el navegador que entró con
 * ?pagotarjeta=1 (y ?pagotarjeta=0 lo apaga). Si este archivo no carga, el tema
 * queda con sus botones de Shopify de siempre: nadie se queda sin poder pagar.
 */
(function () {
  if (window.__mpPagoTienda) return
  window.__mpPagoTienda = true

  var CRM = 'https://crm.apps.mandarinaec.com'
  var CLAVE = 'mp_pago_tarjeta'

  // abierto=false → solo actúa en el navegador que entró con ?pagotarjeta=1 (pruebas).
  var TIENDAS = {
    MANDARINA: {
      abierto: true, param: '',
      bancos: 'Pichincha · Guayaquil · Produbanco · Deuna',
      colorTarjeta: '#c2410c', internacional: false, soloEcuador: false,
    },
    INDSTORE: {
      abierto: true, param: 'ind',
      bancos: 'Pichincha · Produbanco · Pacífico · Austro · Bolivariano · Deuna',
      colorTarjeta: '#e5007d', internacional: true, soloEcuador: true,
    },
  }
  var guion = document.currentScript
  var pedida = String((guion && guion.getAttribute('data-tienda')) || '').toUpperCase()
  var TIENDA = TIENDAS[pedida] ? pedida : (/indlovers\./.test(location.hostname) ? 'INDSTORE' : 'MANDARINA')
  var CFG = TIENDAS[TIENDA]
  var ABIERTO_A_TODOS = CFG.abierto

  // IND vende al exterior: fuera de Ecuador la tienda queda con el pago de Shopify.
  // ☠️ NO usar window.Shopify.country: en IND da 'US' a un cliente EN Ecuador (es el
  // país del mercado activo, no dónde está). El país real lo detecta Shopify por IP en
  // /browsing_context_suggestions.json. Si esa consulta falla, se muestran los botones
  // (el extranjero igual tiene 🌎 Pago internacional).
  var activo = false
  function paisPermitido() {
    if (!CFG.soloEcuador) return Promise.resolve(true)
    return fetch('/browsing_context_suggestions.json', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : {} })
      .then(function (d) {
        var p = d && d.detected_values && d.detected_values.country && d.detected_values.country.handle
        return !p || p === 'EC'
      })
      .catch(function () { return true })
  }

  function leer(k) { try { return localStorage.getItem(k) } catch (e) { return null } }
  function guardar(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch (e) {} }

  var q = new URLSearchParams(location.search).get('pagotarjeta')
  if (q === '1') guardar(CLAVE, '1')
  if (q === '0') guardar(CLAVE, null)
  if (!ABIERTO_A_TODOS && leer(CLAVE) !== '1') return

  var estilos = document.createElement('style')
  estilos.textContent = [
    // Los botones de Shopify que mandan a su checkout se esconden SOLO donde ya
    // pusimos los nuestros (si este script falla, la tienda queda como siempre).
    '.mp-escondido{display:none!important}',
    '.mp-con-par .shopify-payment-button,.mp-activo .additional-checkout-buttons{display:none!important}',
    '.mp-par{display:flex;flex-direction:column;gap:10px;margin:12px 0 0;width:100%}',
    '.mp-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;min-height:54px;padding:12px 16px;border:0;border-radius:6px;cursor:pointer;font-family:inherit;font-size:16px;font-weight:700;line-height:1.2;letter-spacing:.04em;text-transform:uppercase;color:#fff}',
    '.mp-btn small{font-weight:400;font-size:12px;letter-spacing:0;text-transform:none;opacity:.92;margin-top:3px}',
    '.mp-btn:hover{filter:brightness(1.06)}',
    '.mp-btn[disabled]{opacity:.6;cursor:wait}',
    '.mp-tarjeta{background:' + CFG.colorTarjeta + '}',
    '.mp-transfer{background:#121212}',
    '.mp-inter{background:#fff;color:#121212;border:2px solid #121212}',
    '.mp-aviso{font-family:inherit;font-size:13px;line-height:1.3;color:#b42318;margin:6px 0 0;text-align:center}',
    '.mp-armado{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483001;max-width:min(92vw,480px);padding:14px 18px;border-radius:10px;background:#111;color:#fff;font:600 15px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3)}',
    '.mp-pago-fondo{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:12px}',
    '.mp-pago-caja{background:#fff;width:min(520px,100%);height:min(820px,94vh);border-radius:14px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.3)}',
    '.mp-pago-barra{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #eee;font:600 15px system-ui,sans-serif;color:#111}',
    '.mp-pago-barra button{background:none;border:0;font-size:22px;line-height:1;cursor:pointer;color:#444}',
    '.mp-pago-caja iframe{border:0;width:100%;flex:1}',
  ].join('')
  document.head.appendChild(estilos)

  var pagado = false

  // ── Medición (6-dic-2026) ──────────────────────────────────────────────────
  // Antes de esto, quien tocaba Tarjeta/Transferencia se volvía INVISIBLE para
  // Google Analytics y el píxel de Meta: GA veía 112 carritos y 9 "inicios de
  // pago" al mes, y las compras llegaban sin origen ("unassigned").
  //   - begin_checkout / InitiateCheckout al abrir el recuadro.
  //   - add_payment_info / AddPaymentInfo cuando manda el comprobante.
  //   - Compra con tarjeta: en GA va como `compra_pasarela` (NO `purchase`: la app
  //     de Google de Shopify ya manda un `purchase` del servidor con otro id y se
  //     contaría doble). En Meta va como Purchase con eventID = pedido del CRM, el
  //     MISMO event_id que manda el CAPI (lib/metaCapi.js) → Meta deduplica.
  // Si gtag/fbq no existen o fallan, no pasa nada: medir nunca rompe el pago.
  var compra = null // { valor, items, metodo, total }
  // ☠️ (6-dic) Un gtag('event') SIN send_to le llegaba a Google Ads y Merchant
  // Center pero NO a GA4: el G-… lo carga la app de Google de Shopify y solo toma
  // lo que va dirigido a él. Por eso se manda a cada G-/AW- configurado en la página
  // (así sirve igual en IND, que tiene otros ids). Probado en vivo con el Network.
  function destinosGoogle() {
    var ids = []
    try {
      var dl = window.dataLayer || []
      for (var i = 0; i < dl.length; i++) {
        var e = dl[i]
        if (e && e[0] === 'config' && /^(G|AW)-/.test(String(e[1])) && ids.indexOf(e[1]) < 0) ids.push(e[1])
      }
    } catch (e) {}
    return ids
  }
  function medirGA(evento, datos) {
    try {
      if (typeof window.gtag !== 'function') return
      var ids = destinosGoogle()
      var d = {}
      for (var k in datos) d[k] = datos[k]
      if (ids.length) d.send_to = ids
      window.gtag('event', evento, d)
    } catch (e) {}
  }
  function medirMeta(evento, datos, eventID) {
    try {
      if (typeof window.fbq !== 'function') return
      if (eventID) window.fbq('track', evento, datos, { eventID: eventID })
      else window.fbq('track', evento, datos)
    } catch (e) {}
  }
  // ☠️ (1-ene-2027) El recuadro manda el total en CENTAVOS: una compra de $50 llegaba
  // a Google y a Meta como $5.000. A los dos se les mide en dólares.
  function totalEnDolares(centavos) { return Math.round(Number(centavos)) / 100 }
  function datosCompra(c, extra) {
    var d = { currency: 'USD', value: c.total || c.valor, items: c.items }
    for (var k in extra) d[k] = extra[k]
    return d
  }
  function datosMeta(c) {
    return {
      currency: 'USD', value: c.total || c.valor,
      content_type: 'product',
      content_ids: c.items.map(function (i) { return String(i.item_id) }),
      contents: c.items.map(function (i) { return { id: String(i.item_id), quantity: i.quantity } }),
      num_items: c.items.reduce(function (s, i) { return s + i.quantity }, 0),
    }
  }

  // <armado> Prenda de «Personaliza» y sus estampados van ATADOS (21-dic-2026).
  // La prenda lleva _grupo y _cobros = [[variante, Para], …] por unidad; cada
  // estampado lleva el mismo _grupo. ☠️ Antes se podía borrar el estampado en el
  // carrito y pagar la prenda sola. Devuelve lo que hay que cambiar para que cuadre:
  // { updates: { key: cantidad }, add: [ … ], que: 'repuso' | 'huerfanos' | '' }.
  function cambiosArmado(items) {
    var grupos = {}, out = { updates: {}, add: [], que: '' }
    ;(items || []).forEach(function (i) {
      var p = i && i.properties, g = p && p._grupo
      if (!g) return
      var x = grupos[g] || (grupos[g] = { u: 0, cobros: null, malos: false, tops: [] })
      if (p._cobros != null) {
        x.u += Number(i.quantity) || 0
        try {
          var l = JSON.parse(p._cobros)
          if (!Array.isArray(l) || !l.every(function (c) { return Array.isArray(c) && /^\d{5,20}$/.test(String(c[0])) && typeof c[1] === 'string' })) throw 0
          x.cobros = l
        } catch (e) { x.malos = true }
      } else x.tops.push(i)
    })
    Object.keys(grupos).forEach(function (g) {
      var x = grupos[g]
      if (x.malos) return // no se entiende: no se toca nada
      if (!x.u) { // borró la prenda: sus estampados solos no se cobran
        x.tops.forEach(function (t) { out.updates[t.key] = 0 })
        if (x.tops.length) out.que = out.que || 'huerfanos'
        return
      }
      var quiere = {}
      ;(x.cobros || []).forEach(function (c) { var k = c[0] + '|' + c[1]; quiere[k] = (quiere[k] || 0) + x.u })
      x.tops.forEach(function (t) {
        var k = t.variant_id + '|' + (t.properties.Para || ''), q = quiere[k] || 0
        if (q !== t.quantity) { out.updates[t.key] = q; out.que = 'repuso' }
        quiere[k] = 0
      })
      Object.keys(quiere).forEach(function (k) {
        if (!quiere[k]) return
        var c = k.split('|')
        out.add.push({ id: Number(c[0]), quantity: quiere[k], properties: { Para: k.slice(c[0].length + 1), _grupo: g } })
        out.que = 'repuso'
      })
    })
    return out
  }
  // </armado>

  function enviarCarrito(ruta, cuerpo) {
    return fetch(ruta, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(cuerpo) })
      .then(function (r) { if (!r.ok) throw new Error('carrito') })
  }

  var hayArmado = false
  /** Arregla el carrito si una prenda personalizada perdió sus estampados. Devuelve 'repuso' | 'huerfanos' | ''. */
  function repararArmado() {
    return fetch('/cart.js', { credentials: 'same-origin' })
      .then(function (r) { return r.json() })
      .then(function (cart) {
        hayArmado = (cart.items || []).some(function (i) { return i.properties && i.properties._grupo })
        var c = cambiosArmado(cart.items)
        var p = Promise.resolve()
        if (Object.keys(c.updates).length) p = p.then(function () { return enviarCarrito('/cart/update.js', { updates: c.updates }) })
        if (c.add.length) p = p.then(function () { return enviarCarrito('/cart/add.js', { items: c.add }) })
        return p.then(function () { return c.que })
      })
      .catch(function () { return '' })
  }

  var AVISOS = {
    repuso: 'Tu prenda personalizada va con sus estampados: los volvimos a poner. Para cambiar un diseño, ármala de nuevo en Personaliza.',
    huerfanos: 'Quitamos los estampados de la prenda que borraste.',
  }
  function avisarArmado(texto) {
    var a = document.createElement('div')
    a.className = 'mp-armado'
    a.setAttribute('role', 'status')
    a.textContent = texto
    document.body.appendChild(a)
    setTimeout(function () { a.remove() }, 9000)
  }
  var ultimoArreglo = 0
  function vigilarArmado() {
    if (!hayArmado || Date.now() - ultimoArreglo < 2000) return
    ultimoArreglo = Date.now()
    repararArmado().then(despuesDeArreglar)
  }
  function despuesDeArreglar(que) {
    if (!que) return
    // En /cart el tema no se entera del cambio: se recarga (máximo 3 veces seguidas).
    var n = Number(sessionStorage.getItem('mp_armado') || 0)
    if (/^\/cart\/?$/.test(location.pathname) && n < 3) {
      try { sessionStorage.setItem('mp_armado', String(n + 1)); sessionStorage.setItem('mp_armado_que', que) } catch (e) {}
      location.reload()
    } else avisarArmado(AVISOS[que])
  }

  function abrirTarjeta() { return abrirRecuadro('tarjeta') }

  function abrirRecuadro(modo) {
    return repararArmado().then(function () { return fetch('/cart.js', { credentials: 'same-origin' }) })
      .then(function (r) { return r.json() })
      .then(function (cart) {
        var lineas = (cart.items || []).map(function (i) { return i.variant_id + ':' + i.quantity })
        if (!lineas.length) { alert('Tu carrito está vacío'); return }
        // El diseño de «Personaliza» va en las propiedades de cada línea. Solo se
        // manda si hay alguna: el carrito normal sigue igual que siempre.
        var conProps = (cart.items || []).some(function (i) { return i.properties && Object.keys(i.properties).length })
        var detalle = conProps ? '#d=' + encodeURIComponent(JSON.stringify((cart.items || []).map(function (i) {
          return { v: String(i.variant_id), q: i.quantity, p: i.properties || {} }
        }))) : ''
        // Solo para MOSTRAR qué está pagando mientras llena sus datos. Lo que se
        // cobra lo calcula Shopify en el servidor, nunca esto.
        var vista = { s: cart.total_price || 0, l: (cart.items || []).slice(0, 12).map(function (i) {
          return { t: i.product_title, v: i.variant_title || '', q: i.quantity, p: i.final_line_price || 0, i: i.image || '' }
        }) }
        detalle += (detalle ? '&' : '#') + 'r=' + encodeURIComponent(JSON.stringify(vista))
        compra = {
          metodo: modo, total: null,
          valor: (cart.total_price || 0) / 100,
          items: (cart.items || []).map(function (i) {
            return {
              item_id: String(i.product_id), item_variant: i.variant_title || undefined,
              item_name: i.product_title, price: (i.final_price || i.price || 0) / 100, quantity: i.quantity,
            }
          }),
        }
        medirGA('begin_checkout', datosCompra(compra, { payment_type: modo }))
        medirMeta('InitiateCheckout', datosMeta(compra))
        var abierta = document.querySelector('cart-notification.active, cart-notification [aria-modal]')
        if (abierta && abierta.close) try { abierta.close() } catch (e) {}
        // La bolsa lateral de Dawn (IND la usa) se queda abierta detrás del recuadro.
        var bolsa = document.querySelector('cart-drawer.active, cart-drawer[open]')
        if (bolsa && bolsa.close) try { bolsa.close() } catch (e) {}
        // El carrito flotante propio de la home (assets/mrh.js) se cierra con su ✕.
        var xHome = document.querySelector('.mrh-drawer.is-open [data-close]')
        if (xHome) try { xHome.click() } catch (e) {}
        var fondo = document.createElement('div')
        fondo.className = 'mp-pago-fondo'
        var titulo = modo === 'transferencia' ? '🏦 Pago por transferencia' : '🔒 Pago seguro con tarjeta'
        fondo.innerHTML = '<div class="mp-pago-caja" role="dialog" aria-label="Pago">' +
          '<div class="mp-pago-barra"><span>' + titulo + '</span><button type="button" aria-label="Cerrar">×</button></div>' +
          '<iframe allow="payment" title="Pago"></iframe></div>'
        fondo.querySelector('iframe').src = CRM + '/pagar?c=' + encodeURIComponent(lineas.join(',')) +
          (modo === 'transferencia' ? '&m=t' : '') + (CFG.param ? '&t=' + CFG.param : '') + detalle
        fondo.querySelector('button').onclick = function () { cerrar(fondo) }
        document.body.appendChild(fondo)
        document.documentElement.style.overflow = 'hidden'
      })
      .catch(function () { alert('No pudimos abrir el pago. Intenta de nuevo.') })
  }

  function irATransferencia() { return abrirRecuadro('transferencia') }

  // 🌎 Pago internacional: el checkout de Shopify tal cual. Va por location (no por
  // un <a>), así la red de seguridad de abajo no lo intercepta.
  function irAInternacional() { location.href = '/checkout' }

  function cerrar(fondo) {
    fondo.remove()
    document.documentElement.style.overflow = ''
    if (pagado) location.href = '/'
  }

  window.addEventListener('message', function (e) {
    if (e.origin !== CRM || !e.data || e.data.origen !== 'mandarina-pago') return
    // El recuadro ya calculó envío y descuentos: ese es el total real.
    if (e.data.evento === 'datos_listos' && compra && Number(e.data.total) > 0) compra.total = totalEnDolares(e.data.total)
    if (e.data.evento === 'resultado' && e.data.estado === 'PAGADO' && !pagado) {
      pagado = true
      if (compra) {
        if (Number(e.data.total) > 0) compra.total = totalEnDolares(e.data.total)
        var ped = e.data.pedido ? String(e.data.pedido) : undefined
        if (e.data.metodo === 'transferencia') {
          // Aún no es venta: la confirma un ADMIN y ahí sale el Purchase por CAPI.
          medirGA('add_payment_info', datosCompra(compra, { payment_type: 'transferencia', transaction_id: ped }))
          medirMeta('AddPaymentInfo', datosMeta(compra))
        } else {
          medirGA('compra_pasarela', datosCompra(compra, { payment_type: 'tarjeta', transaction_id: ped }))
          // Sin número de pedido no hay con qué deduplicar contra el CAPI: mejor
          // no mandar nada que contar la venta dos veces.
          if (ped) medirMeta('Purchase', datosMeta(compra), ped)
        }
      }
      fetch('/cart/clear.js', { method: 'POST', credentials: 'same-origin' }).catch(function () {})
    }
    if (e.data.evento === 'cerrar') {
      var abierto = document.querySelector('.mp-pago-fondo')
      if (abierto) cerrar(abierto)
    }
  })

  // En la ficha del producto: primero agrega lo elegido al carrito (con talla y
  // personalización: se manda el formulario tal cual) y luego paga.
  function agregarDesdeFicha(form) {
    return fetch('/cart/add.js', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      body: new FormData(form),
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.description || d.message || 'No se pudo agregar al carrito')
        return d
      })
    })
  }

  function crearPar(form) {
    var par = document.createElement('div')
    par.className = 'mp-par'
    par.innerHTML =
      '<button type="button" class="mp-btn mp-tarjeta">💳 Pagar con tarjeta<small>Crédito o débito · sin salir de la tienda</small></button>' +
      '<button type="button" class="mp-btn mp-transfer">🏦 Pagar con transferencia<small>' + CFG.bancos + '</small></button>' +
      (CFG.internacional ? '<button type="button" class="mp-btn mp-inter">🌎 Pago internacional<small>Si compras desde fuera de Ecuador</small></button>' : '')
    var aviso = null
    function correr(accion) {
      return function () {
        if (aviso) { aviso.remove(); aviso = null }
        var botones = par.querySelectorAll('button')
        for (var i = 0; i < botones.length; i++) botones[i].disabled = true
        var paso = form ? agregarDesdeFicha(form) : Promise.resolve()
        paso.then(accion).catch(function (e) {
          aviso = document.createElement('p')
          aviso.className = 'mp-aviso'
          aviso.textContent = (e && e.message) || 'Algo falló. Intenta de nuevo.'
          par.appendChild(aviso)
        }).then(function () {
          for (var i = 0; i < botones.length; i++) botones[i].disabled = false
        })
      }
    }
    par.querySelector('.mp-tarjeta').onclick = correr(abrirTarjeta)
    par.querySelector('.mp-transfer').onclick = correr(irATransferencia)
    var inter = par.querySelector('.mp-inter')
    if (inter) inter.onclick = correr(irAInternacional)
    return par
  }

  // ☠️ IND (12-nov): el tema fuerza display:flex en su "Pagar pedido" con una regla más
  // específica que la clase: se esconde TAMBIÉN con estilo en línea !important.
  function esconder(el) {
    el.classList.add('mp-escondido')
    el.style.setProperty('display', 'none', 'important')
  }

  function ponerBotones() {
    // Carrito (/cart) y ventanita "Artículo agregado": junto a cada "Pagar pedido".
    var checkouts = document.querySelectorAll('[name="checkout"]')
    for (var i = 0; i < checkouts.length; i++) {
      var co = checkouts[i]
      var cont = co.closest('form') || co.parentNode
      if (!cont || !cont.parentNode) continue
      if (!cont.parentNode.querySelector(':scope > .mp-par')) cont.parentNode.insertBefore(crearPar(null), cont)
      esconder(co)
      document.body.classList.add('mp-activo')
    }
    // Enlaces sueltos al checkout de Shopify, p. ej. el "Ir a pagar" del carrito
    // flotante de la home (assets/mrh.js arma <a href="/checkout">, no un botón
    // name="checkout", por eso se escapaba — 12-nov).
    var enlaces = document.querySelectorAll('a[href]')
    for (var k = 0; k < enlaces.length; k++) {
      var a = enlaces[k]
      if (!esLinkCheckout(a) || a.classList.contains('mp-escondido')) continue
      if (!a.parentNode) continue
      a.parentNode.insertBefore(crearPar(null), a)
      esconder(a)
    }
    // Ficha del producto: debajo de "Agregar al carrito".
    var cajas = document.querySelectorAll('.product-form__buttons')
    for (var j = 0; j < cajas.length; j++) {
      var caja = cajas[j]
      if (caja.querySelector('.mp-par')) continue
      var form = caja.closest('form')
      if (!form) continue
      caja.appendChild(crearPar(form))
      form.classList.add('mp-con-par')
    }
  }

  var pendiente = false
  function programar() {
    if (pendiente) return
    pendiente = true
    requestAnimationFrame(function () { pendiente = false; ponerBotones() })
  }

  // ¿Este enlace lleva al checkout de Shopify? (/checkout o /checkouts/…)
  function esLinkCheckout(a) {
    var h = a.getAttribute('href') || ''
    try {
      var u = new URL(h, location.href)
      return u.host === location.host && /^\/checkouts?(\/|$)/.test(u.pathname)
    } catch (e) { return false }
  }

  // Red de seguridad: si algún botón o enlace al checkout viejo se nos escapa
  // (una app, un tema nuevo), el clic abre NUESTRO recuadro en vez de Shopify.
  document.addEventListener('click', function (e) {
    if (!activo) return
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null
    if (!a || !esLinkCheckout(a)) return
    e.preventDefault()
    e.stopPropagation()
    abrirTarjeta()
  }, true)

  function iniciar() {
    paisPermitido().then(function (ok) {
      if (!ok) return // fuera de Ecuador: la tienda queda como siempre
      activo = true
      ponerBotones()
      var que = null
      try { que = sessionStorage.getItem('mp_armado_que'); sessionStorage.removeItem('mp_armado_que') } catch (e) {}
      if (que && AVISOS[que]) avisarArmado(AVISOS[que])
      repararArmado().then(function (r) {
        if (!r) try { sessionStorage.removeItem('mp_armado') } catch (e) {}
        despuesDeArreglar(r)
      })
      // El tema vuelve a pintar el carrito al cambiar cantidades: reponer los botones
      // y revisar que la prenda personalizada no haya perdido sus estampados.
      new MutationObserver(function () { programar(); vigilarArmado() }).observe(document.body, { childList: true, subtree: true })
    })
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar)
  else iniciar()
})()
