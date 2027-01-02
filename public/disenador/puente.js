// Une el diseñador con el formulario «Producto personalizado».
// Va suelto a propósito: disenador.js es la copia de la tienda y no se toca a mano.
(function () {
  var C = window.__crm, $ = function (s) { return document.querySelector(s) }
  var FOTO = { frente: 'fotoPecho', espalda: 'fotoEspalda', derecha: 'fotoMangaD', izquierda: 'fotoMangaI' }
  // Nombres que YA existen en el catálogo de tipos de prenda del CRM.
  var NOMBRE = {
    'hoodie-regular': 'HOODIE', hoodie: 'HOODIE OVERSIZE', 'camiseta-normal': 'CAMISETA NORMAL', camiseta: 'CAMISETA OVERSIZE',
    'buzo-regular': 'BUZO', buzo: 'BUZO OVERSIZE', 'cierre-regular': 'HOODIE CON CIERRE', cierre: 'HOODIE CON CIERRE',
    'jogger-elastico': 'JOGGER', 'jogger-recta': 'JOGGER BASTAS RECTAS', 'jogger-ancha': 'JOGGER BASTA ANCHA', 'jogger-oversize': 'JOGGER BASTA ANCHA',
    'nino-hoodie': 'HOODIE', 'nino-cierre': 'HOODIE CON CIERRE', 'nino-buzo': 'BUZO', 'nino-camiseta': 'CAMISETA', 'nino-jogger': 'JOGGER',
  }
  // La tablet de la tienda (components/mandi/Personalizado.js) lo abre con ?modo=cliente: lo usa
  // el cliente solo. Sin eso, todo es como en Nueva Venta.
  var CLIENTE = /[?&]modo=cliente/.test(location.search)
  function avisar(tipo, datos) {
    parent.postMessage({ disenador: tipo, datos: datos }, location.origin)
  }
  function jpg(canvas) { return new Promise(function (ok) { canvas.toBlob(ok, 'image/jpeg', 0.9) }) }

  // Las imágenes tal como las subieron, solo las que quedaron puestas, y en qué lado va cada una.
  async function originales(lista) {
    var l = []
    for (var t of lista) {
      var x = t.obj.archivo
      if (!x) continue
      var ya = l.find(function (y) { return y.x === x })
      if (ya) { if (ya.lados.indexOf(t.vista) < 0) ya.lados.push(t.vista); continue }
      var f = x.f && x.f.size ? x.f : await (await fetch(x.url)).blob()
      l.push({ x: x, f: f, nombre: (x.f && x.f.name) || 'imagen.png', lados: [t.vista] })
    }
    return l.map(function (y) { return { archivo: y.f, nombre: y.nombre, lados: y.lados } })
  }

  async function recoger() {
    C.guardar()
    var lista = C.lista(), notas = [], tec = {}
    var lineas = lista.map(function (t) {
      tec[t.obj.tecnica === 'bordado' ? 'BORDADO' : 'ESTAMPADO'] = 1
      // El detalle lo lee el cliente en su hoja: la nota interna se separa.
      var partes = C.detalle(t).split(' · DISEÑADOR: ')
      if (partes[1]) notas.push(t.vista + ': ' + partes[1])
      return '• ' + partes[0].replace(' · retocado por el cliente', '')
    })
    var fotos = {}
    for (var v of C.ORDER) {
      if (v === 'frente' || (C.S.states[v] || []).length) fotos[FOTO[v]] = await jpg(await C.foto(v, 1000))
    }
    var d = {
      nombre: NOMBRE[C.S.prenda] || C.nombre().toUpperCase(),
      color: C.color(),
      area: ['ESTAMPADO', 'BORDADO'].filter(function (a) { return tec[a] }).join(' + ') || 'PRODUCTO SIN DISEÑO',
      detalle: [C.nombre() + ' · ' + C.prenda().tela].concat(lineas.length ? lineas : ['• Llano, sin diseño']).join('\n'),
      fotos: fotos,
      archivos: await originales(lista),
      notas: notas,
    }
    // El diseño como datos: con esto el servidor calcula el precio.
    if (CLIENTE) Object.assign(d, {
      prenda: C.S.prenda,
      huella: await resumen(huella()),
      diseno: lista.map(function (t) {
        var o = t.obj, b = o.tecnica === 'bordado'
        return { vista: t.v, tecnica: b ? 'bordado' : 'estampado', tipo: o.type === 'i-text' ? 'texto' : 'imagen', cm: t.cm, mascota: !!(b && o.crmMascota) }
      }),
    })
    return d
  }
  async function resumen(t) {
    var h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))
    return [].map.call(h, function (x) { return x.toString(16).padStart(2, '0') }).join('').slice(0, 32)
  }

  // Lleva al diseño que hay que corregir, ya elegido y, si es por el bordado, con «Acabado» abierto.
  function mostrar(t, acabado) {
    vistas.find(function (v) { return v.dataset.v === t.v }).click()
    setTimeout(function () {
      if (C.canvas.getObjects().indexOf(t.obj) < 0) return
      C.canvas.setActiveObject(t.obj); C.canvas.requestRenderAll()
      var tab = acabado && $('.u7-tabs [data-t=tecnica]')
      if (tab) tab.click()
    }, 500)
  }

  // Lo que se ve es lo que se hace: el cliente no sigue con algo que el taller tendría que preguntar.
  function falta() {
    C.guardar()
    var lista = C.lista()
    if (!lista.length) return 'Ponle una foto, un logo o un texto a tu prenda.'
    for (var t of lista) {
      var o = t.obj, texto = o.type === 'i-text', m = ''
      if (texto && /^(tu texto)?$/i.test(String(o.text || '').trim())) m = 'Escribe tu texto o quítalo.'
      else if (t.av) m = 'Un diseño no cabe completo ahí. Hazlo más pequeño.'
      else if (o.tecnica === 'bordado' && t.no && t.no.length && texto) m = 'Esas letras son muy pequeñas para bordar. Hazlas más grandes o pásalas a estampado.'
      else if (o.tecnica === 'bordado' && t.no && t.no.length && !o.crmMascota) m = 'Esa imagen parece una foto. Toca la imagen y elige «Bordado de mascota o foto», o pásala a estampado.'
      if (m) { mostrar(t, o.tecnica === 'bordado' && !t.av); return t.vista + ': ' + m }
    }
    return ''
  }

  // La X sobre el diseño: ocupa la esquina de arriba a la derecha; el tamaño se
  // cambia con las otras tres. Se puede deshacer con la flecha.
  var equis = new fabric.Control({
    x: 0.5, y: -0.5, cursorStyle: 'pointer', actionName: 'quitar',
    sizeX: 28, sizeY: 28, touchSizeX: 36, touchSizeY: 36,
    // ☠️ Por fuera de la esquina: encima, tapaba los diseños chicos y al moverlos los borraba.
    offsetX: 15, offsetY: -15,
    actionHandler: function () { return false },
    mouseUpHandler: function (e, t, x, y) {
      if (Math.hypot(x - t.ex, y - t.ey) < 25) $('.est-borrar').click()   // un toque, no un arrastre
      return true
    },
    render: function (c, x, y) {
      c.save(); c.translate(x, y)
      c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2)
      c.fillStyle = '#d92d20'; c.fill()
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke()
      c.beginPath(); c.moveTo(-4.5, -4.5); c.lineTo(4.5, 4.5); c.moveTo(4.5, -4.5); c.lineTo(-4.5, 4.5)
      c.lineWidth = 2.5; c.lineCap = 'round'; c.stroke(); c.restore()
    },
  })
  fabric.Object.prototype.controls.tr = equis
  // Los puntos y la X van en la capa de encima: en la de abajo, la vista realista los
  // copiaba sobre la tela y los recortaba en el borde de la zona de estampado.
  var dibujar = C.canvas.drawControls
  C.canvas.drawControls = function (ctx) {
    var o = this.getActiveObject()
    if (o && o.isEditing) return dibujar.call(this, ctx)   // ahí esa capa es del cursor del texto
    this.clearContext(this.contextTop)
    dibujar.call(this, this.contextTop)
  }
  if (fabric.Textbox) fabric.Textbox.prototype.controls.tr = equis

  // ¿Hay algo armado que todavía no pasó al formulario? Lo pregunta el CRM al cerrar.
  function huella() {
    C.guardar()
    return JSON.stringify([C.S.prenda, C.color(), C.lista().map(function (t) {
      var o = t.obj
      return [C.detalle(t), Math.round(o.left), Math.round(o.top), Math.round(o.angle || 0), o.fill]
    })])
  }
  var usada = ''
  window.crmSinUsar = function () { return huella() !== usada }

  var b = $('.u8-ver')
  b.innerHTML = '<span>Usar este diseño</span>'
  b.onclick = async function () {
    var no = CLIENTE && falta()
    if (no) return alert(no)
    b.disabled = true; b.firstChild.textContent = 'Preparando…'
    try { var d = await recoger(); usada = huella(); avisar('usar', d) } catch (e) { avisar('error', String(e && e.message || e)) }
    b.disabled = false; b.firstChild.textContent = 'Usar este diseño'
  }

  // «¿Dónde lo pones?»: lo nuevo cae en el lado elegido, y lo ya puesto se puede pasar a otro.
  var vistas = [].slice.call(document.querySelectorAll('.est-views button'))
  function lado(b) {
    var n = b.firstChild.textContent.trim()
    return n === 'Frente' && C.prenda().tipo !== 'jogger' ? 'Pecho' : n
  }
  function barra(titulo, alTocar) {
    var d = document.createElement('div')
    d.className = 'crm-lado'
    d.innerHTML = '<b></b><div role="group"></div>'
    d.firstChild.textContent = titulo
    d.lastChild.setAttribute('aria-label', titulo)
    vistas.forEach(function (v) {
      var x = document.createElement('button')
      x.type = 'button'; x.dataset.v = v.dataset.v
      x.onclick = function () { alTocar(v) }
      d.lastChild.appendChild(x)
    })
    return d
  }
  document.querySelectorAll('.u8-pg[data-c=diseno],.u8-pg[data-c=texto]').forEach(function (pg) {
    pg.insertBefore(barra('¿Dónde lo pones?', function (v) { v.click() }), pg.firstChild)
  })
  var pos = $('.est-pos')
  if (pos) pos.insertBefore(barra('Pasarlo a otro lado', function (v) { C.mover(v.dataset.v) }), pos.firstChild)
  function pintarLados() {
    document.querySelectorAll('.crm-lado button').forEach(function (x) {
      var v = vistas.find(function (y) { return y.dataset.v === x.dataset.v })
      var si = v.classList.contains('on'), n = lado(v)
      if (x.textContent !== n) x.textContent = n
      x.classList.toggle('on', si); x.setAttribute('aria-pressed', si)
    })
  }
  new MutationObserver(pintarLados).observe($('.est-views'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] })
  pintarLados()

  // El color elegido, escrito debajo de la prenda (si las partes van en otro color, también lo dice).
  var tono = document.createElement('p')
  tono.className = 'crm-color'; tono.setAttribute('role', 'status')
  tono.innerHTML = '<i aria-hidden="true"></i><span>Color: <b></b></span>'
  $('.est-views').before(tono)
  function pintarColor() {
    var n = C.color(), b = tono.querySelector('b')
    if (b.textContent !== n) b.textContent = n
    tono.firstChild.style.background = C.S.color.hex
  }
  // Cambia por la paleta, por partes, por prenda o al deshacer: siempre tras un toque.
  document.addEventListener('click', function () { setTimeout(pintarColor, 0); setTimeout(pintarColor, 400) }, true)
  pintarColor()

  // Colores (pedido de Rodrigo): primero los colores y debajo las partes en UNA fila; las de
  // cada lado (izquierda, derecha, forro) salen solo al tocar Capucha, Mangas o Puños.
  // disenador.js vuelve a dibujar .u8-partes en cada toque: aquí se reacomodan SUS botones.
  var pgc = $('.u8-pg[data-c=color]'), partes = pgc.querySelector('.u8-partes'), pal = pgc.querySelector('.u8-pal')
  var preg = document.createElement('p')
  preg.className = 'crm-preg'; preg.textContent = '¿Una parte de otro color?'
  pal.after(preg, partes)
  function aLaVista(caja, el) {
    if (!el || !caja.clientWidth) return
    var c = caja.getBoundingClientRect(), r = el.getBoundingClientRect()
    if (r.left < c.left + 14 || r.right > c.right - 14) caja.scrollLeft += r.left - c.left - (c.width - r.width) / 2
  }
  var corrida = 0, elegida = ''
  function ordenar() {
    var grupos = [].slice.call(partes.querySelectorAll('.u8-gr'))
    if (!grupos.length) return
    var fila = document.createElement('div'), sub = null
    fila.className = 'crm-fila'
    fila.addEventListener('scroll', function () { corrida = fila.scrollLeft })
    grupos.forEach(function (g) {
      var n = g.querySelector('span').textContent, bs = [].slice.call(g.querySelectorAll('button'))
      if (n === 'Prenda') return bs.forEach(function (x) { fila.appendChild(x) })
      var si = bs.some(function (x) { return x.classList.contains('on') }), r = document.createElement('button')
      r.type = 'button'; r.className = 'crm-grupo' + (si ? ' on' : ''); r.dataset.g = n
      r.setAttribute('aria-expanded', si)
      r.append(bs[0].querySelector('i').cloneNode(), n)
      r.onclick = function () { bs[0].click() }
      fila.appendChild(r)
      if (si && bs.length > 1) {
        sub = document.createElement('div')
        sub.className = 'crm-sub'; sub.setAttribute('role', 'group'); sub.setAttribute('aria-label', n)
        bs.forEach(function (x) { sub.appendChild(x) })
      }
    })
    // Lo que más se pinta va primero.
    ;['[data-z=bolsillo]', '[data-z=cuello]', '[data-z=pretina]', '[data-z=cintura]'].forEach(function (q) {
      var x = fila.querySelector(q); if (x) fila.appendChild(x)
    })
    partes.replaceChildren(fila); if (sub) partes.appendChild(sub)
    fila.scrollLeft = corrida
    var on = partes.querySelector('.crm-sub .on') || fila.querySelector('.on')
    if (on && on.dataset.z !== elegida) { elegida = on.dataset.z; verElegidos() }
  }
  function verElegidos() {
    var f = partes.querySelector('.crm-fila')
    if (f) aLaVista(f, f.querySelector('.on'))
    setTimeout(function () { aLaVista(pal, pal.querySelector('.on')) }, 0)
    // Izquierda/Derecha no se quedan detrás de la barra de abajo.
    var s = partes.querySelector('.crm-sub'), b = $('.u8-bar')
    if (s && b && s.offsetHeight && innerWidth <= 860) {
      var falta = s.getBoundingClientRect().bottom + 6 - b.getBoundingClientRect().top
      if (falta > 0) scrollBy(0, falta)
    }
  }
  new MutationObserver(ordenar).observe(partes, { childList: true })
  ordenar()
  $('.u8-riel [data-c=color]').addEventListener('click', function () { setTimeout(verElegidos, 60) })

  // En el celular la prenda cambia de tamaño al elegir un diseño (puente.css): el lienzo
  // se reajusta y el menú se pega justo debajo, mida lo que mida.
  var alto = $('.col-stage')
  new ResizeObserver(function () {
    $('#est').style.setProperty('--crm-alto', Math.floor(alto.offsetHeight) + 'px')
    window.dispatchEvent(new Event('resize'))
  }).observe(alto)
  // ☠️ Solo con el dedo ya levantado: si la prenda crece mientras se toca el diseño, el
  // diseño salta de lugar.
  var tocando = false
  function tamano() {
    if (tocando) return
    var o = C.canvas.getActiveObject(), c = $('#est').classList
    c.toggle('crm-grande', !!o); c.toggle('crm-texto', !!o && o.type === 'i-text')
  }
  ;['selection:created', 'selection:updated', 'selection:cleared'].forEach(function (e) { C.canvas.on(e, function () { setTimeout(tamano, 0) }) })
  ;['mousedown', 'touchstart'].forEach(function (e) { C.canvas.upperCanvasEl.addEventListener(e, function () { tocando = true }, true) })
  ;['mouseup', 'touchend', 'touchcancel'].forEach(function (e) {
    window.addEventListener(e, function (ev) { if (!(ev.touches && ev.touches.length)) { tocando = false; setTimeout(tamano, 0) } }, true)
  })
  var ok = $('.u7-cab button')
  if (ok) ok.textContent = '✓ OK'

  // Sin ventanas del navegador (en el celular estorban y en un marco pueden no abrir):
  // «Empezar de cero» pide un segundo toque y los avisos salen abajo.
  window.confirm = function () { return true }
  window.alert = function (m) {
    var a = document.createElement('p')
    a.className = 'crm-aviso'; a.setAttribute('role', 'alert'); a.textContent = m
    document.body.appendChild(a); setTimeout(function () { a.remove() }, 5000)
  }
  var cero = $('.u8-gs [data-k=nuevo]'), armado = 0
  if (cero) cero.addEventListener('click', function (e) {
    if (armado) { clearTimeout(armado); armado = 0; cero.textContent = 'Empezar de cero'; return }
    e.stopImmediatePropagation(); e.preventDefault()
    cero.textContent = '¿Seguro? Toca otra vez para borrar todo'
    armado = setTimeout(function () { armado = 0; cero.textContent = 'Empezar de cero' }, 4000)
  }, true)

  // Sin «Tu foto» (repetía «Sube tu imagen»): las imágenes ya subidas quedan en Diseños para volver a ponerlas.
  var subidas = $('.est-traywrap')
  if (subidas) $('.u8-pg[data-c=diseno]').appendChild(subidas)

  // El botón Jogger del CRM abre directo en Joggers; las tres familias quedan siempre a la vista.
  if (/para=joggers/.test(location.search) && C.prenda().tipo !== 'jogger') {
    var fj = $('.u8-fam [data-f=joggers]')
    if (fj) fj.click()
  }

  if (CLIENTE) modoCliente()
  function modoCliente() {
    var est = $('#est'), q = new URLSearchParams(location.search)
    est.classList.add('crm-cliente')
    // Solo lo que tiene precio en la tablet; una familia sin ninguna no sale.
    var ofrece = (q.get('prendas') || '').split(',').filter(function (k) { return NOMBRE[k] })
    var familia = function (k) { return /^jogger/.test(k) ? 'joggers' : /^nino/.test(k) ? 'ninos' : 'adultos' }
    var fams = ofrece.map(familia).filter(function (f, i, l) { return l.indexOf(f) === i })
    var menos = function (attr, l) { return l.map(function (k) { return ':not([' + attr + '="' + k + '"])' }).join('') }
    var css = document.createElement('style')
    css.textContent = '#est .u8-menu button' + menos('data-p', ofrece) + ',#est .u8-fam ' + (fams.length > 1 ? 'button' + menos('data-f', fams) : 'button') + '{display:none!important}'
    document.head.appendChild(css)
    if (ofrece.indexOf(C.S.prenda) < 0 && window.__estSetPrenda) window.__estSetPrenda(ofrece[0])

    // La foto que tiene en su celular: el QR lo muestra Mandi y las fotos llegan por aquí.
    var sube = $('.u8-sube')
    if (sube) {
      var cel = sube.cloneNode(true)
      cel.classList.add('crm-celular')
      cel.querySelector('b').textContent = 'Subir una foto de mi celular'
      cel.querySelector('small').textContent = 'Escaneas un código y la escoges en tu teléfono.'
      cel.onclick = function () { avisar('foto') }
      sube.before(cel)
    }
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || e.source !== parent) return
      if (!e.data || e.data.crm !== 'imagenes') return
      var dt = new DataTransfer(), i = $('.est-subir input')
      e.data.archivos.forEach(function (f) { dt.items.add(f) })
      i.files = dt.files
      i.dispatchEvent(new Event('change', { bubbles: true }))
    })

    // Bordar una mascota o una foto tiene un solo precio, con la prenda incluida.
    var caja = $('.est-bordado'), mas = document.createElement('button')
    mas.type = 'button'; mas.className = 'crm-mascota'
    mas.textContent = 'Bordado de mascota o foto · $' + (Number(q.get('mascota')) || '') + ' con la prenda incluida, hasta ' + q.get('hasta') + ' cm'
    caja.insertBefore(mas, caja.firstChild)
    function pintarMascota() {
      var o = C.canvas.getActiveObject(), img = !!o && o.type !== 'i-text', si = img && !!o.crmMascota
      mas.hidden = !img
      mas.setAttribute('aria-pressed', si)
      est.classList.toggle('crm-es-mascota', si)
    }
    mas.onclick = function () {
      var o = C.canvas.getActiveObject()
      if (!o) return
      o.crmMascota = !o.crmMascota
      // El precio del botón vale hasta ese tamaño: se ajusta solo. Si la agranda, paga la diferencia y la ve.
      var r = $('.est-rango'), hasta = Number(q.get('hasta'))
      if (o.crmMascota && hasta && Number(r.value) > hasta) { r.value = hasta; r.dispatchEvent(new Event('input', { bubbles: true })) }
      C.guardar(); pintarMascota()
      var tab = $('.u7-tabs [data-t=tecnica]')
      if (tab) tab.click()   // que vea que quedó marcada
    }
    ;['selection:created', 'selection:updated', 'selection:cleared'].forEach(function (x) { C.canvas.on(x, pintarMascota) })
    pintarMascota()

    // Mandi borra todo si nadie toca por 3 minutos: aquí adentro también se está tocando.
    var ultimo = 0
    ;['pointerdown', 'keydown', 'input'].forEach(function (x) {
      window.addEventListener(x, function () { if (Date.now() - ultimo > 1000) { ultimo = Date.now(); avisar('toco') } }, true)
    })
  }

  usada = huella()
  avisar('listo')
})()
