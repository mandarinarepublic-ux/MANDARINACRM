# ESTADO DEL CRM · al 1-ene-2027

**Qué es esto:** el único documento que dice en qué punto está el CRM **hoy**.
Los `HANDOFF-*.md` cuentan lo que pasó en una sesión y no se tocan más; este se
**actualiza al cerrar cada sesión** y siempre habla en presente.

**Cómo usarlo:** léelo antes de tocar el CRM, junto con la skill
`/crm-mandarina`. Si algo de aquí contradice a otro documento, **gana lo que
puedas comprobar contra el código o la base en 30 segundos** — y arregla el otro.

> Todo lo de aquí está **medido el 30-ago-2026**, no copiado de documentos
> anteriores. Varias cosas que se daban por ciertas ya no lo eran.
>
> ⚠️ **Este archivo nació incompleto y eso dice algo.** Se escribió el 30-ago sin
> la integración de Shopify, que llevaba dos días en el repo desde otra sesión.
> Si trabajas en paralelo, `git log --oneline -15` antes de darlo por bueno.

---

## Coordenadas

| cosa | valor |
|---|---|
| Repo local | `C:\Users\RodrigoWork\Desktop\MANDARINACRM` (⚠️ la carpeta con espacio NO es) |
| GitHub | `mandarinarepublic-ux/MANDARINACRM` — **público** |
| Vercel | `mandarina-pro-sales`, región `gru1` |
| Dominio | `crm.apps.mandarinaec.com` (el viejo `mandarina-pro-sales.vercel.app` sigue vivo) |
| Supabase | `piingkecjgoisnxccvaa` (mandarina-DATA), schema `crm`, `service_role` |
| Backend | `DATA_BACKEND=supabase` · Sheets **apagado** desde el 19-ago |
| Pruebas | `npm test` → **1.412** (16-dic-2026). ⚠️ En la PC de Windows fallan DOS, `pedido-no-duplicado` y `shopify-pedido-pendiente-inbox`, solo por los saltos de línea CRLF; con los archivos en LF pasan (comprobado el 29-dic) |

---

## ☠️ El tope de 1000 de PostgREST: DÓNDE ESTÁ HOY

Fue la causa raíz más cara del repo. **Ya no es un riesgo activo en ninguna de
las rutas que lo tenían.** `docs/../skills/crm-mandarina/tope-1000.md` predice
roturas que **ya no van a pasar**: se blindaron antes de la fecha prevista.

| tabla | filas hoy | ¿expuesta? |
|---|---|---|
| `crm.detalle_pedido` | **1510** | ✅ no — `joinSupabase` pagina en tandas de 120 pedidos |
| `crm.clientes` | **966** | ✅ no — todas las lecturas acotadas; `idsClientesQueCoinciden` avisa con el `count` si trunca |
| `crm.pagos` | 834 | ✅ no — siempre por `pedido_id` |
| `crm.pedidos` | 808 | ✅ no — `listPedidoIds()` **se borró**; el número sale de `siguienteNumeroPedido()`, que lee UNA fila |
| `crm.pauta_dia` | 1382 (655 IND · 727 MANDI, 20-nov) | ✅ no — paginado con `lib/leerTodo.js` desde el 20-nov |

### `pauta_dia`: cerrado el 20-nov-2026

La predicción del ~16-nov apuntaba a `gastoPorAnuncio` (por tienda), que todavía no cruzaba. El que SÍ estaba roto era otro: **`GET /api/pauta/arte`** (`/dashboard/pauta/artes`) leía la tabla ENTERA sin rango y, con 1.382 filas, **escondía 38 de 89 anuncios y $765 de $2.949 de gasto**. Los tres lectores van ahora por `leerTodo` (orden total `fecha + ad_id`).

☠️ La guardia `tests/lecturas-acotadas.test.js` no lo vio porque cortaba cada consulta en el primer `;` y este repo casi no usa punto y coma: sin `;` cerca, la consulta ni se miraba. Ahora lee la cadena entera y tiene una prueba de sí misma.

> **Cómo se comprueba, siempre:** `select count(*)` contra la tabla, no leer un
> documento. Las cifras de arriba caducan solas.

---

## Qué está en producción

### Diseñador de IND en ✏️ Personalizado (26-dic-2026)
En Nueva Venta y Editar pedido, Personalizado pide primero **Hoodie / Camiseta**, **Jogger** u **Otro** (el formulario de siempre). Los dos primeros abren el diseñador a pantalla completa y «Usar este diseño» llena los MISMOS campos; talla, cantidad y precio los pone el vendedor. YAW no lo usa.
- `public/disenador/` es una **copia congelada** del personalizador de indlovers.com (`estacion-v41c.js`), sin precios, carrito, cotizador ni biblioteca. ☠️ Un cambio en IND no llega solo. Lo del CRM está en `puente.js` / `puente.css`; el marco y las subidas, en `components/pedido/DisenadorPrenda.js`.
- Imágenes ORIGINALES: suben sin recomprimir a Cloudinary y se guardan como líneas `📎 Imagen N (lado): enlace` al final del detalle (`lib/imagenesDetalle.js`), la misma forma de los pedidos web. Producción, Corte y el pedido muestran «abrir» y «bajar»; la hoja del cliente dice «ver en el sistema». En los formularios se separan del texto.
- La **X** roja sobre el diseño lo quita (ocupa la esquina de arriba a la derecha; el tamaño se cambia con las otras tres).
- ☠️ Corre en el dominio del CRM, con la sesión del vendedor: por eso NO carga diseños por enlace (`#d=` de IND se quitó), fabric está en el repo y `/disenador` tiene su propia CSP en `next.config.js`. Al traer una versión nueva de IND hay que repetir esos cambios.
- Paso 2: el botón «Ocultar / Mostrar productos» pliega el catálogo o el formulario (sin borrar lo escrito); en Nueva Venta se pliega solo al agregar una prenda.
- Debajo de la prenda se escribe el color elegido (y el de cada parte, si va en otro).
- Celular: la prenda va chica (26.6vh) y los lados y el menú Prenda/Colores/Diseños/Texto quedan fijos; al elegir un diseño crece (46vh, clase `crm-grande`) y con «✓ OK» vuelve. ☠️ El tamaño cambia solo con el dedo levantado: si cambia mientras se toca, el diseño salta de lugar.
- Colores: primero la paleta (en celular, filas que se deslizan) y debajo las partes en una fila; izquierda/derecha/forro salen al tocar Mangas, Puños o Capucha. Lo arma `puente.js` reacomodando los botones que `disenador.js` vuelve a dibujar en cada toque.
- «Atrás» del celular cierra el diseñador, no la venta. Un diseño sin pasar al formulario frena «Siguiente».
- El recorte de fondo con IA corre en el navegador (baja el modelo de jsdelivr y Hugging Face); si falla, recorta por color.

### Pedido nuevo: celular y mapa (25-dic-2026)
- El **celular** rellena igual que la cédula (`lib/clientePorCelular.js`). Varias fichas → elige el vendedor; en 10 o más es un número compartido y no ofrece nada. Si cambian la cédula de una ficha cargada, ya no se pisa la ficha.
- El **mapa** llena ciudad y calles, que siguen visibles y editables (`lib/ubicacionMapa.js`, `MapaPicker.js`). Usa Places API (New): `AutocompleteSuggestion`, no `Autocomplete`.
- La dirección termina con la línea `URL de dirección: …` (`direccionDelMapa`); borrarla quita el punto. La etiqueta sale sin ella.
- ⚠️ La app instalada desde `mandarina-pro-sales.vercel.app` muestra el mapa en negro (403 de Google): se reinstala desde `crm.apps.mandarinaec.com`.
- **Paso 2 (productos)**: `components/pedido/PasoProductos.js`, cuatro botones, buscador y tarjetas. SUCURSAL y PERSONALIZADO son solo vistas; la tienda del pedido es la última elegida entre Mandarina e Indstore.
- Editar pedido usa el mismo catálogo con la tienda fija; una prenda de sucursal pide confirmar y descuenta stock.
- **Color del personalizado**: `SelectorColor` con los 54 de la página Personaliza (`lib/coloresPrenda.js`), y texto libre para combinaciones.
- **RETIRO EN TIENDA** (botón morado): ciudad `QUITO`, dirección `Local Mandarina Republic` (`lib/direccionPedido.js`). No se copia a la ficha del cliente, para no pisar su dirección.
- El link y el **QR** de la hoja salen de `latitud/longitud`, nunca del texto. Si un PATCH cambia la dirección sin mandar el punto, el servidor lo borra.
- La llave está limitada a `crm.apps.mandarinaec.com`: **en local y en Preview el mapa no carga**. Tope de 150 usos al día por cuota en Google Cloud.

**🔮 Mandi, la ayudante de la tienda: `/mandi` (16-dic).** Se instala en el celular con su
propio ícono. Busca por celular, número o nombre y dice en qué va el pedido, en pantalla y
en voz. Solo lectura, SIN IA (`lib/mandi.js`), con la sesión y el alcance del Historial.
El saldo va tapado porque la pantalla se le enseña al cliente. COMPLETADO sin guía NO se
anuncia como entregado. Sigue: «Quiero comprar» con pedidos por confirmar.

**Mandi, ajustes de la noche del 16-dic** (Rodrigo la probó hablándole; todo en producción hasta `368841fb`):
- **Frases completas y números dictados:** `terminoMandi` saca el nombre, celular o número de la frase, y entiende «71:33» o «siete mil ciento treinta y tres». Si no encuentra, dice qué buscó.
- **Nombre + apellido:** `idsClientesQueCoinciden` busca palabra por palabra, en cualquier orden; si da cero, prueba parecidos (s/z/c, b/v). ⚠️ Lo comparte el **Historial**.
- **Micrófono:** ondas y texto en vivo. Las ondas son animación a propósito: medir el volumen abre el micrófono otra vez y puede dejar sordo al dictado en Android.
- **Caja y saldo:** la caja se vacía al tocarla después de buscar; «Ver saldo» responde en color.
- ☠️ **Mandi habla DELANTE del cliente:** nunca dice «atrasado» ni la fecha vencida. Dice «Confirma la fecha de entrega con el taller», y esa es la señal para Jackeline.

**Mandi, todas las fotos (20-dic):** cada prenda muestra pecho, espalda y mangas (`fotos` en `lib/mandi.js`), y al tocar una se amplía. El visor es un `<dialog>` a propósito: «atrás» de Android lo cierra sin salir de Mandi. Debajo van las «Fotos de la tienda», leídas de Shopify al buscar (`lib/db/galeriaTienda.js`, máx. 4 s; si falla, se ven solo las del pedido y queda un aviso en `eventos_sistema`). ☠️ Lo «Personalizado» NO toma fotos de la tienda: coincide con un producto genérico. ☠️ `shopify_variant_id` trae la variante O `producto_talla`. Objetivo de Rodrigo: que vendedores y costureras no le pregunten qué va adelante o atrás. La foto ampliada se cierra TOCÁNDOLA otra vez: Rodrigo no quiere botón «Cerrar». ☠️ Mandi queda abierta días en el celular: no quitar de `/api/mandi` campos que lea la pantalla anterior (pasó con `foto`). Decidido: NO avisar al vendedor si faltan fotos al crear el pedido. Sin respuesta: fotos de la tienda en Producción y Corte. Sin confirmar con usuario real: que salgan las de la tienda (7458). Aparte, por revisar: 2 pruebas fallan desde antes (`pedido-no-duplicado` y `shopify-pedido-pendiente-inbox`); no se sabe si es la prueba o el código.

**Pendiente de Mandi:**
1. Probar en la tablet Lenovo el dictado con voz real y la instalación. Hay que **entrar con usuario primero**: en la pantalla de ingreso el manifiesto es el del CRM y se instalaría el CRM (por corregir).
2. **«Quiero comprar»**, para que el cliente toque la tablet. SIN diseño aprobado. Propuesto: modo cliente con PIN (hoy, con la sesión abierta, vería pedidos ajenos), catálogo de `productos_shopify` y solicitud aparte que se vuelve pedido cuando Jackeline cobra. Falta que Rodrigo cuente qué pide la gente que entra y cómo la atiende Jackeline.
3. La dirección se queda en `/mandi` de este dominio (decidido).

**🔮 Aviso de venta a Mandi, el dispositivo de escritorio (15-dic).**
`notificarVenta` (`lib/telegram.js`) avisa también al servidor del dispositivo con
`lib/avisoDispositivo.js`. Manda SOLO el número de pedido; el detalle lo lee ese servidor
con `inbox.voz_ventas` (solo lectura, sin datos del cliente). Solo MANDARINA e INDSTORE.
Variables: `DISPOSITIVO_URL` y `DISPOSITIVO_CLAVE`; sin ellas no hace nada. Si el
dispositivo no contesta en 3 s se abandona: Telegram y la venta salen igual.

**✉️ Hoja de la venta por correo desde info@ (15-dic).**
Automático para ventas NUEVAS de MANDARINA con email válido; además, botón «✉️ Correo» en
la ficha. Interruptor: `CORREO_AUTOMATICO_ACTIVO` en `lib/correoPedido.js`. Cada envío
queda en `crm.correos_pedido`; tope de 5 por pedido en 24 h. Las dos primeras ventas
(`MAN-AND-7439` y `7440`) constan `ENVIADO`.

**🏭 Producción: filtros siempre a la vista, orden y PDF de la lista (7-dic, falta prueba en el celular del taller).**
Los filtros ya no van en el panel plegable: son pastillas en `debajo` de `BarraFiltros`
(solo esta bandeja). Un filtro SIN control en pantalla sigue saliendo como chip (`conControl`).
El botón de orden alterna Urgencia → Antiguos → Nuevos (`comparadorOrden`, por FECHA_PEDIDO).
«📄 PDF» baja TODO lo que pasa los filtros, no la página de 20: `lib/pdf-pendientes.js`, texto
de jsPDF + miniaturas. Medido con 410 pedidos inventados: 137 hojas, 7 MB, 12 s. Con la lista INCOMPLETA no baja.

**🛒 Pedido web SIN PAGAR → aviso en el inbox de la tienda (20-oct, sin prueba con pedido real).**
`orders/create` sin pagar (depósito, dLocal efectivo…) ahora, además del Telegram:
marca el pedido en **`crm.shopify_sin_pagar`** y deja un aviso **INTERNO** resaltado
(ámbar, «el cliente no lo ve») en el chat del cliente del inbox de esa tienda
(MANDARINA→MANDI, INDSTORE→IND), y lo pone en **Pendientes**. Si no hay chat, lo crea
en el número principal con la IA apagada; ahí sale «📋 Enviar plantilla».
☠️ **Un pedido que nació sin pagar NUNCA entra solo**, aunque lo marquen pagado en
Shopify: el vendedor lo carga con Pedido manual (si no, entraba dos veces a fábrica:
#1191 → `MAN-AND-6409`). `orders/paid` solo manda Telegram. El aviso va con
`direccion='INTERNO'`, nunca ENTRANTE (abriría una ventana de 24 h falsa).
Detalle: `docs/HANDOFF-2026-10-20-pedido-web-sin-pagar.md`.

**🧾 «Validar comprobante» en el menú (20-oct, probado por Rodrigo).**
Entrada externa (↗, pestaña nueva) a `https://lector-qr-pagos.vercel.app` en
`app/dashboard/layout.js`. La ven `ADMIN`, `VENDEDOR`, `VENDEDOR_YAW` y quien
tenga el acceso `VENTAS`; a los vendedores les sale después de «Mis Pedidos»
(`ROL_PRIORITY`, slug `lector-qr`). **No es parte del CRM**: página estática
aparte, sin sesión y sin repo, en `Desktop\LECTOR-QR-PAGOS` (su `HANDOFF.md`
cuenta qué lee del QR y qué NO puede comprobar). Solo está en el menú lateral, no
en la rejilla de Inicio.

**Seguimiento del pedido para el cliente: `crm.apps.mandarinaec.com/pedido` (9-oct, falta prueba de Rodrigo y Shopify).**
El cliente escribe su celular (últimos 9 dígitos) y el número de pedido (`6308`
o `MAN-JAC-6308`) y ve la hoja «¡Gracias!» a una columna con 5 etapas:
Recibido · Diseño · Producción · Tránsito · Entregado (= COMPLETADO + 24 h,
calculado, no se guarda). La regla vive en `lib/etapaCliente.js` y nunca
retrocede. Solo pedidos de **MANDARINA**; INDSTORE y YAW dan el mismo 404 que un
pedido inexistente. Se tapa: cédula (5 dígitos del medio), dirección (solo
ciudad), email, montos (solo «tiene saldo» sí/no), notas, área y vendedor; la
lista blanca es `armarRespuesta` en `lib/seguimientoPublico.js`.
Ruta pública: `POST /api/publico/pedido`. Límite: 10 consultas por IP y 5 fallos
por número (el número LIMPIO: `6308` y `MAN-JAC-6308` cuentan juntos) cada
15 min → 429. Cada consulta se reserva como `pendiente` ANTES de contar (así una
ráfaga no pasa entera) y queda en `crm.consultas_publicas` con IP, número y
resultado: ahí se ve si alguien barre números. La promo se prende y cambia en
**«Promo del seguimiento»** (solo ADMIN) → `crm.config_publica`, clave
`promo_mandarina`. `next.config.js` deja enmarcar SOLO `/pedido` desde
`mandarinaec.com`. Pendiente: página en Shopify (`mandarinaec.com/pedido`),
Fase 2 (mensajes de WhatsApp por etapa) e INDSTORE en `indlovers.com/pedido`.

**Pedido nuevo: refrescar no borra lo llenado (7-oct, confirmado por Rodrigo).**
Se bloquea el «bajar para refrescar» del celular, el navegador avisa si se
intenta salir con trabajo, y el pedido se guarda en localStorage mientras se
llena: al volver pregunta «¿Deseas volver a llenar el pedido?». Por usuario (y
por cliente dentro del inbox), vence a las 12 h, sin la foto del comprobante
(base64). ☠️ Se borra al crear el pedido, ANTES de navegar: si no, se ofrecería
recuperar uno ya creado. Regla en `lib/borradorPedido.js`.

**Tipos de prenda: limpieza + solo ADMIN crea (7-oct).** El catálogo pasó de 346
a **194 activos**: 75 sin uso borrados, 77 desactivados (mal escritos, notas
metidas como tipo y **personajes**, que los vendedores no deben vender), 4
renombrados. Respaldo: `crm.respaldo_productos_catalogo_20261007`.
☠️ La causa: en el buscador del pedido «Crear» iba primero y resaltado, así que
Enter creaba lo escrito a medias. Ahora Enter elige la coincidencia, «Crear» va
al final, sugiere «¿Quisiste decir…?» (`lib/tiposParecidos.js`) y **solo ADMIN
crea** (`POST /api/productos` con `requireAdmin`). Crear uno desactivado ya no lo
reactiva en silencio. La lista avisa «↓ N más» porque la barra no se veía.
⚠️ Las ventas viejas siguen con el nombre mal escrito (no se reescribió
`detalle_pedido`): un reporte por producto las ve separadas. Sin decidir: DZ,
selecciones (ARGENTINA, BRASIL, PORTUGAL), CAMISETA NORMAL, CAMISETA TELA JERSEY,
POLO.

**Corregir abonos, solo ADMIN (7-oct).** En el detalle del pedido cada pago lleva
un ✏️ para cambiar tipo, monto y notas, o eliminarlo. `PATCH`/`DELETE
/api/pagos/[id]` con `requireAdmin`; recalcula el saldo y deja `PAGO_EDITADO` /
`PAGO_ELIMINADO` en la bitácora con el antes completo (no hay papelera). Fecha,
comprobante y quién lo registró no se tocan. Regla en `lib/editarPago.js`.

**Historial: búsqueda corta (7-oct).** Con 1-2 caracteres daba «Bad Request»: los
ids de ~1000 clientes iban en la URL (26-33 KB). 75 errores desde el 18-sep, sobre
todo Despacho. Ahora <3 caracteres busca solo el número de pedido y nunca van más
de 200 ids (`lib/historial-busqueda.js`).

**Corte por PEDIDO (22-sep).** La bandeja de Corte actúa sobre el pedido entero
desde su cabecera, sin expandir: `✅ Cortar las N` y `✂️ Falta algo`.

- **Por qué:** se marcaba prenda por prenda. Medido el 22-sep sobre los 67
  pedidos en fábrica: **233 clics** para marcarlo todo, y el pedido más grande
  del taller tiene **28 prendas**. Con el botón son 66 clics.
- **La traba.** `Falta algo` pide un texto libre, devuelve el pedido **entero** a
  `PENDIENTE` y lo deja **trabado**: se ve en la bandeja en cualquier filtro y
  arriba del todo, hasta que el cortador dé `Cortar las N`. Se confía **solo en
  ese texto** — no se sabe qué prenda falta, y es decisión de producto.
- ☠️ **Mientras está trabado, el corte automático queda bloqueado.** Sin eso, el
  pedido recién trabado se iba de la bandeja en cuanto el área tocara la prenda,
  y el contador decía «6/6 cortados» sin que nadie cortara.
- **Las fechas viven en dos sitios a propósito:** la bitácora del pedido (campo
  `CORTE PEDIDO`, que `crm.pedido_ultimo_movimiento` ya cuenta como trabajo) y
  las columnas `corte_pendiente_*` / `corte_terminado_*` de `crm.pedidos`.
  `logCambio` es **no-throw**: si fuera la única fuente, la fecha se perdería en
  silencio.
- **UNA petición por pedido** (`PATCH /api/corte/pedido/{id}`, roles ADMIN y
  CORTE, identidad por cookie). Seis PATCH desde el navegador dejan el pedido a
  medio marcar si el cuarto falla, con los seis botones ya pintados en verde.
- Regla pura y probada en `lib/cortePedido.js`; 27 pruebas en
  `tests/corte-por-pedido.test.js`.
- ⚠️ **Falta la prueba con tráfico real**: al cerrar la sesión nadie había
  marcado todavía un pedido de verdad. Se comprueba con `crm.logs_pedidos` donde
  `campo = 'CORTE PEDIDO'` y las columnas del pedido.

**Cargar productos a Shopify (12 al 14-sep).** `/dashboard/producto-nuevo`, **solo
ADMIN**: fotos + precio → la IA redacta la ficha → se publica. Una tienda por
carga, un producto a la vez, sale **ACTIVO**.

- Dos caminos desde el paso 01: **`Redactar con IA`** y **`Llenar a mano`**. El
  segundo no toca ninguna API, así que sirve con la cuenta de Anthropic sin saldo.
- Las **siete tallas (XS a 3XL) arrancan marcadas** en los dos caminos. Ya no las
  elige la IA: cuando se quedaba corta, el producto salía a la venta sin
  variantes que sí hay en bodega.
- Publicar está **bloqueado sin categoría y sin el texto alternativo de cada
  foto**. Es el único control que queda, porque el producto sale ACTIVO.
- ⛔ **MANDARINA sí publica; INDSTORE no**: le faltan `write_products`,
  `read_publications` y `write_publications` en su app de Shopify.
- 🔑 La app de Shopify de MANDARINA es **"MANDI Token"** (Dev Dashboard de Mandarina).
  11-nov-2026: versión **`mandi-token-5`** suma `write_draft_orders` para el pago con
  tarjeta dentro de la tienda (`/pagar`: draftOrderCalculate/Create/Complete).
  ☠️ Lanzar la versión NO basta: la tienda tiene que **aprobar** el permiso nuevo
  (Dev Dashboard → Apps → ⋮ de MANDI Token → Instalar app → Mandarina →
  "Actualizar acceso a los datos" → Actualizar). Sin eso, `ACCESS_DENIED` aunque se redespliegue.
  Además el CRM guarda el token de Shopify ~24 h en memoria: tras aprobar, redesplegar.
- ⚠️ Necesita `ANTHROPIC_API_KEY` y **hoy la cuenta está sin saldo**.

Lo puro vive en `lib/shopifyProducto.js` (arma el input y verifica lo devuelto).
Las trampas de Shopify y de la API de Claude están en la skill.

**Opciones en las cotizaciones (12-sep).** Una cotización puede ofrecer
escenarios completos —`Opción A: $920 · Opción B: $1.380`—, cada uno con sus
productos y su tiempo de entrega; el descuento, el anticipo y las condiciones son
de toda la cotización. **Si no agregas una segunda opción, todo se ve como
antes.** El Historial muestra un rango cuando hay varias.

`opcionesDe()` en `lib/cotizacion.js` es **el único sitio que conoce las dos
formas**. Migración aplicada: `crm.cotizaciones.opciones jsonb`.

El documento también muestra el **precio por unidad con IVA** en el mismo
renglón, que es lo que el cliente paga de verdad.

**Pedidos y taller.** Colas propias por pantalla (`/api/produccion`, `/api/corte`,
`/api/despacho`, `/api/impresion`, `/api/historial`), cada una con su repositorio
en `lib/db/`. Ninguna pantalla usa ya la lista completa.

**Las ocho bandejas** guardan filtros, paginación, tarjetas abiertas y scroll
(`lib/useEstadoPantalla.js`). Caduca a las 12 h y **avisa** cuando restaura.
Cabecera compartida en cinco de ellas (`components/BarraFiltros.js`): una fila,
panel plegable, chips de lo que está filtrado.

**Historial** filtra por área (`?area=`), pagina de a 30 en el servidor y admite
el permiso `VER_TODAS_LAS_VENTAS`.

**Gráficos de ventas en Inicio (31-ago, RECIÉN DESPLEGADO).** Dos cuadros de
barras: histórico por mes a la izquierda, día a día del mes en curso a la
derecha (`components/GraficosVentas.js` + `GraficoBarras.js`, helpers puros y
probados en `lib/grafico.js`). Los ve **ADMIN** con todo y cada **VENDEDOR** con
lo suyo; **YAW queda fuera a propósito** y hay una prueba que lo sostiene.

Las series las agrega la base: `crm.resumen_inicio` devuelve `ventasPorDia`,
`ventasPorMes`, `primerPedido` y `hoyEcuador`. El recorte por vendedor lo hace
**la función**, a partir de la cookie firmada — la pantalla no filtra nada.

☠️ **Las barras suman EXACTAMENTE lo que dicen las tarjetas de arriba** (sin
excluir CANCELADO, igual que ellas): medido, $15.025,14 contra $15.025,14. Si
algún día se cambia el criterio en un lado, hay que cambiarlo en los dos o la
diferencia se leerá como un bug del panel.

**Filtros en Inicio (1-sep).** Tocar un vendedor en «Top vendedores» o una
tienda en «Ventas por tienda» acota **toda la hoja**: tarjetas, gráficos y
estados. Se combinan (vendedor Y tienda) y cada uno se quita por separado.

☠️ **El filtro solo puede ACOTAR, nunca ampliar.** El rol sigue saliendo de la
cookie firmada y `resumen_inicio` aplica el filtro DENTRO de lo que ese rol ya
permitía; además `/api/inicio` ni se lo pasa a quien no es ADMIN. Comprobado:
GRACE pidiendo el filtro de JACKELINE recibe **$0 y cero vendedores**.

☠️ **Un panel filtrado se ve igual de sano que uno completo.** Por eso el aviso
ámbar «No estás viendo todo» es obligatorio, y por eso el filtro **NO se
guarda** entre visitas: devolverle a alguien un filtro que no acaba de poner es
fabricar el engaño de que $3.768 son las ventas de la casa.

⚠️ **Las dos listas son selectores CRUZADOS**: la de vendedores obedece al
filtro de tienda pero no al de vendedor, y al revés. Si cada una se filtrara a
sí misma, al elegir un vendedor te quedarías sin forma de saltar a otro. Por lo
mismo, la fila seleccionada **nunca desaparece** aunque no tenga ventas: si
JACKELINE no vendió en INDSTORE, INDSTORE sigue en la lista en $0 — es el único
botón capaz de quitar ese filtro.

⚠️ Las dos listas son del **mes en curso**: el día 1, hasta la primera venta,
están vacías y no hay nada que clicar. No es una avería (medido el 1-sep:
`porTienda` y `porVendedor` llegaron `{}`), y el texto lo dice.

✅ **YAW ya aparece en «Ventas por tienda».** Eran dos claves escritas a mano y
YAW se caía: **$2.779 y 53 pedidos de agosto** que contaban en el total de
arriba y en ninguna barra. Ahora las filas salen de los DATOS y las tres suman
exacto la tarjeta. La tabla de nombres/colores es solo el vestuario, con salida
por defecto para una tienda nueva.

☠️ **`crm.resumen_inicio` es UNA sola función de 5 parámetros.** `CREATE OR
REPLACE` con más parámetros **no reemplaza: crea una sobrecarga**, y con la
nueva trayendo DEFAULTs la llamada de dos argumentos se volvió **ambigua**
(`42725: is not unique`) — el panel de Inicio se rompe en producción sin que
nadie toque nada. Si alguna vez se le agregan parámetros, hay que **borrar la
firma vieja EN LA MISMA MIGRACIÓN** (una transacción): separar el `DROP` del
`CREATE` abre esa misma ventana. Así se hizo al añadir `p_filtro_mes`. Para
comprobarlo, `pg_proc` tiene que devolver **una sola firma**.

**El histórico manda sobre el diario (1-sep).** Tocar un mes en «Ventas por
mes» acota **todo el panel** a ese mes: las cuatro tarjetas, las dos listas, el
gráfico diario y los estados. Volver a tocarlo devuelve al mes en curso. Los
meses pasados salen completos (día 1 al último); el actual, del 1 a hoy.

☠️ **Sin mes elegido el panel se comporta EXACTAMENTE como siempre**: «Por
cobrar» sigue siendo de toda la historia ($6.774 el 1-sep) y el subtítulo sigue
diciendo «838 total». Solo al elegir un mes se acota todo. Es a propósito:
cambiar en silencio cifras que se leen a diario es peor que no tener el filtro.

☠️ **«Ventas hoy» no se traduce a un mes pasado** — hoy no está en agosto, así
que valdría $0 y se leería como un día malo. Con un mes anterior elegido esa
caja pasa a **«Promedio por día»** (agosto $485/día, julio $648/día), que además
es lo que sirve para comparar meses. El divisor sale de `ventasPorDia`, que trae
justo los días del mes mirado, para que no se pueda desalinear del numerador.

⚠️ **Esta regla ya fue al revés una vez.** Al principio el mes solo movía el
gráfico diario, y la nota de ese gráfico avisaba de que las tarjetas seguían en
el mes en curso. Al pasar a acotarlo todo, esa frase quedó FALSA y hubo que
cambiarla, igual que «Ver todo» pasó a limpiar también el mes. Si vuelve a
cambiar, las dos cosas van juntas — hay pruebas que lo sujetan.

⚠️ El mes es la única de las tres selecciones que **no pasa por la guardia de
ADMIN**, y es correcto: es una ventana de TIEMPO, no una identidad. Elegir
agosto no puede enseñar ni un pedido que el rol no dejara ver ya, así que un
vendedor también puede mirar su propio agosto. La base valida la forma
(`^\d{4}-(0[1-9]|1[0-2])$`) y cualquier otra cosa cae al mes en curso.

⚠️ El mes **cuenta para el aviso ámbar y «Ver todo» lo limpia**, como los otros
dos: desde que acota el panel entero, esconde tanto como ellos.

☠️ Tres trampas de lectura ya cerradas, cada una con su prueba: un día sin
ventas sale como **barra en cero** (marca gris al ras) y no desaparece · el
**primer mes va marcado como parcial** —el CRM arrancó el **18-jun-2026**, así
que junio son 13 días y no una caída— y a un vendedor la nota le habla de **su**
primer pedido, no del CRM · el **mes en curso** también va marcado, y la
advertencia se apaga sola el día que el mes cierra.

**Pedidos de Shopify → CRM (28/30-ago, RECIÉN DESPLEGADO).** Un webhook mete
solos los pedidos pagados de la tienda web: `POST /api/shopify/pedidos`, con
verificación **HMAC por tienda** (`lib/shopifyWebhook.js`) y mapeo puro en
`lib/shopifyPedido.js`. Entra como el usuario **TIENDA WEB**, firmando una sesión
con `SHOPIFY_VENDEDOR_USUARIO_ID`. Cuatro archivos de prueba.

- La ruta está **abierta en el middleware** a propósito: se defiende sola con el
  HMAC, no con la cookie.
- A Shopify se le devuelve **200 siempre que ya se hizo lo que había que hacer**.
  Si recibe un error reintenta 19 veces y acaba borrando la suscripción sola.
- ☠️ Shopify manda `orders/create` **y** `orders/paid` del mismo pedido con
  milisegundos de diferencia. Se ramifica por `x-shopify-topic`: sin eso los dos
  pasaban el `select` a la vez y creaban dos pedidos — el índice único llega un
  paso tarde.

**Variables (comprobadas el 30-ago):** `SHOPIFY_VENDEDOR_USUARIO_ID` ✅ (puesta
ese mismo día), `SESSION_SECRET` ✅, y los `CLIENT_SECRET`/`STORE`/`TOKEN` de las
dos tiendas ✅.

⚠️ **NO existe ningún `SHOPIFY_<TIENDA>_WEBHOOK_SECRET`.** No es un fallo por sí
solo: `secretoDeFirma()` cae al `CLIENT_SECRET`, que es el correcto **si el
webhook se creó desde la app**. Pero si se crea **a mano en el panel de Shopify**,
Shopify genera un secreto propio y **todas las firmas fallarán con 401** hasta que
se añada esa variable. Es exactamente para lo que existe el commit `792f6e70`.

⚠️ **Cero pedidos web en la base al 30-ago.** Está desplegado pero **no ha pasado
un solo pedido real todavía**: no está verificado de punta a punta. Ver pendientes.

**Facturación Dátil** emisión directa + botón manual de rescate.
**Pauta** tablero, artes y CAPI `Purchase` con atribución.
**Impresión** hoja de cliente + hoja de confección, con el pago correcto.

**Eventos por prenda (4-sep, RECIÉN DESPLEGADO).** `crm.prenda_eventos` guarda
cada movimiento con **`item_id`** — la llave que faltaba. `logs_pedidos` guarda
el `campo` como texto libre con el nombre del producto dentro (`"SUBESTADO HOODIE
PREMIUM"`, con erratas reales como `HODIE`) y sin `item_id`: dos hoodies iguales
en un pedido eran indistinguibles y por eso no se podía medir cuánto tarda un
área. La tabla nueva es **aditiva**: `logs_pedidos` se sigue escribiendo igual.

Se escribe desde UN solo sitio, `app/api/pedidos/item/[id]/route.js`, más el
trigger de cierre. Reglas puras y probadas en `lib/prendaEventos.js`.

**El corte se marca solo** cuando un área pasa la prenda a `EN_PROCESO` o
`LISTO`. ☠️ **`ENVIADO_APROBACION` NO cuenta**: mandar el arte al cliente no
exige tocar la tela. Medido el 4-sep: 42 de las 46 prendas vivas «en curso sin
marca de corte» estaban ahí, y marcarlas las habría **borrado de la bandeja de
Corte** teniendo que cortarse. El error barato es dejar una prenda de más en la
bandeja; el caro es sacarla. Lo vigila una prueba que lee el **bundle**
(`tests/corte-automatico-en-el-build.test.js`), no el fuente.

✅ Verificado con tráfico real el mismo día: 17 movimientos de Estampado y sus
17 marcas de corte automáticas, emparejadas al segundo.

⚠️ **Desde el 22-sep el corte automático NO corre si el pedido está trabado**
(ver abajo). Es la única excepción, y existe porque el automatismo era justo lo
que le desaparecía de la bandeja al cortador el pedido que acababa de trabar.

**Tablero por SUB-ÁREA (4-sep, RECIÉN DESPLEGADO).** Reemplaza las tres columnas
CORTE → PRODUCCIÓN → DESPACHO, que metían **69 de 74 pedidos vivos en la
primera**: con el 93% en una columna no repartía trabajo, solo repetía que todo
seguía atascado. Ahora seis tarjetas —Corte, Estampado, Sublimación, Bordado, Sin
área, Por entregar— y clic para ver los pedidos, con orden y filtros de fecha.
Regla pura y probada en `lib/pivot-areas.js`; la pantalla solo pinta.

☠️ **El corte NO es una puerta.** La primera versión solo dejaba ver a un área lo
ya marcado `CORTADO` y **BORDADO salía en CERO teniendo 23 prendas suyas**. Estar
cortada o no es un **dato de la fila** (`✂ n sin marcar`), nunca un filtro. Una
prenda sin cortar sale a la vez en Corte y en su área: son dos pendientes
distintos sobre la misma prenda.

☠️ **Un pedido sin prendas que fabricar no desaparece**: va a «Por entregar». La
prueba `bandeja-tablero.test.js` cazó justo eso al reescribir, y de paso pasó de
mirar el código con una regex a comprobar el **comportamiento**.

**Tres columnas de tiempo**: `Venta→taller`, `En taller` y **`Quieto`** (días
desde el último evento). Cuando «Quieto» se acerca a «En taller», nadie tocó ese
pedido desde que entró. Sale de la vista `crm.pedido_ultimo_movimiento`, que
**agrupa en la base**: leer `logs_pedidos` en crudo cruzaría el tope de 1000 filas
en silencio. ⚠️ **NO usar `detalle_pedido.fecha_modificacion`** para esto: nunca
se actualiza (ver la tabla de más abajo).

⚠️ Las áreas salen del **servidor**, no de la url. Con áreas asignadas se ven las
suyas + Corte; **un rol transversal sin áreas (CORTE, DESPACHO, ADMIN) ve TODO** —
recortarlo a «sus áreas» lo dejaría con la pantalla vacía.

**Cuadro de errores (4-sep).** Cada error de bandeja guarda ahora `detalle` con
código, ruta, usuario y parámetros (`lib/detalle-evento.js`), y la pantalla pinta
**todas** las claves por regla. ☠️ Antes mostraba UNA (`detalle.telefono`, y solo
del inbox): de 745 eventos, **634 traían contexto invisible**.

**Facturas que no se van a emitir (4-sep).** Botón «no facturar» en el cuadro de
errores y en el pedido, con **motivo de lista corta + nota** (`lib/motivos-factura.js`)
y reversible. ☠️ No apaga `factura_solicitada`: que el cliente la pidió es un
HECHO y no emitirla una DECISIÓN; se guardan las dos.

### ☠️ El trigger de cierre: lo que hay que saber

`crm.pedidos` tiene `pedidos_marcar_cortado` (19-ago) que, al entrar el pedido a
`COMPLETADO`/`ENTREGADO`/`DESPACHO`, marca sus prendas `CORTADO` y `LISTO`.
**Escribe directo a la tabla, sin pasar por la app.** Tres consecuencias que ya
hicieron sacar conclusiones falsas:

- **`subestado_corte = CORTADO` no significa «alguien cortó esto»**, significa
  «este pedido se cerró». Que 1.403 de 1.449 prendas completadas estén marcadas
  **no prueba** disciplina de registro: lo hizo el trigger y dos backfills.
- **El registro de CORTE en `logs_pedidos` no se apagó en agosto** (98 pedidos en
  julio → 5 en agosto → 0 en septiembre). Se mudó a un sitio que no registra.
- ⚠️ Los respaldos que prometen aquellas migraciones —`crm.respaldo_corte_20260818`
  (759 prendas) y `crm.respaldo_corte_20260819` (22)— **NO EXISTEN en la base**.
  Lo que se sobrescribió entonces no se puede reconstruir.

**Arreglado el 4-sep** (`docs/sql/2026-09-04-cierre-no-aplana-y-deja-rastro.sql`):
el trigger ya **no aplana** el subestado compuesto —`ESTAMPADO:X|BORDADO:Y` pasa a
`ESTAMPADO:LISTO|BORDADO:LISTO`, no a `LISTO` a secas— y **deja rastro** en
`prenda_eventos` con `origen = 'AUTO_CIERRE'`. Antes aplanaba **136 de 136**
prendas multi-área cerradas, así que el desglose por área se borraba al cerrar
aunque se midiera perfecto todo el camino.

Cuántas prendas se cierran a medias, ahora se puede contar:

```sql
select count(*) from crm.prenda_eventos where origen = 'AUTO_CIERRE';
```

⚠️ **Sigue forzando `LISTO`** a prendas que no lo estaban (la migración de agosto
volteó 475 así). Es a propósito —mantiene limpias las bandejas— pero ahora queda
contado en vez de borrado.

---

## Quién ve qué

Tres cosas **distintas**, y se confunden todo el rato:

| decide | de dónde sale | a quién aplica |
|---|---|---|
| Qué **pedidos** | el ROL (`VENDEDOR` → solo los suyos, por `vendedor_id`) | todos menos ADMIN |
| De qué **tienda** | `usuarios.tiendas` | solo roles de venta |
| De qué **área** | `usuarios.areas` | producción |

Permisos por persona en `usuarios.accesos`, marcables en la pantalla de Usuarios:
`VENTAS` · `INBOX_MANDARINA` · `INBOX_INDSTORE` · `VER_TODAS_LAS_VENTAS`
(hoy **solo JACKELINE**: ve las ventas de todos en MANDARINA e INDSTORE, 678; YAW
no). **Viajan en la cookie → hay que reentrar.**

☠️ **Antes de tocar permisos, mira `crm.usuarios` PRIMERO.** El 29-ago se pidió
que JACKELINE viera las dos tiendas y `tiendas` **ya tenía las dos**: lo que
limitaba era el ROL. Cambiar `tiendas` no habría hecho nada.

✅ Las APIs están blindadas (ago-2026): la identidad sale de la cookie firmada y
`/api/pedidos` ignora `?rol`/`?vendedor`/`?scope`. `?all=1` ya no existe.

⚠️ `VER_TODAS_LAS_VENTAS` **no toca los gráficos de Inicio**: levanta el filtro
por vendedor del Historial **y solo ese**. JACKELINE ve ahí sus propias ventas.
Es lo documentado, no un descuido.

⚠️ Los **filtros de Inicio son solo de ADMIN**. Un vendedor que los mande a mano
no consigue nada: se ignoran en el route y, aun pasando, caerían dentro de lo
suyo.

### Cotizaciones: los vendedores SÍ emiten

`POST /api/cotizaciones` **no pide ADMIN**: basta una sesión válida. El menú y la
pantalla dejan pasar a `ADMIN`, `VENDEDOR` y `VENDEDOR_YAW`, y la API tampoco
filtra por rol.

Lo que sí depende del rol es **qué cotizaciones ve cada quien**: un vendedor solo
las suyas, ADMIN todas.

☠️ **Sin permiso responde 404 «no encontrada», no 403.** Un 403 confirmaría que
ese id existe, y probar ids hasta que uno deje de dar 404 es justo el mapa que no
hay que regalar.

El **dueño** y el **número** los pone el servidor, nunca el cuerpo: no se puede
crear una cotización a nombre de otro ni reasignarla con un PATCH.

⚠️ Los **tokens de máquina (`CRM_API_TOKEN`) reciben 401 aquí.** Cotizaciones es
un módulo de personas: `created_by` es un usuario y una máquina no tiene «lo
suyo». Los agentes de WhatsApp crean **pedidos**, no cotizaciones.

### Panel de productos: ese sí es solo ADMIN

`/dashboard/producto-nuevo` y las tres rutas de `/api/productos-shopify/*` exigen
`requireAdmin`. Publica en la tienda real y en ACTIVO.

---

## Sesión 20-21 nov-2026 (cambios en el CRM)

El detalle de la sesión está en `wa-inbox-next/docs/HANDOFF-2026-11-21-ux-firma-dashboard.md`.

- `c557f1dd` — **🔎 Guías** (`/dashboard/guias`): consulta con qué guía salió un pedido. Se
  busca por guía, nombre, celular, cédula, dirección o pedido. El alcance es el mismo del
  Historial (`aplicarAlcance`). Roles: ADMIN, VENDEDOR, VENDEDOR_YAW, DESPACHO o acceso VENTAS.
  **Falta probarla con una sesión de VENDEDOR.**
- `cde52b9e` — `pauta_dia` paginada con `lib/leerTodo.js`. La pantalla de artes escondía 38
  de 89 anuncios.
  ☠️ La guardia `lecturas-acotadas` cortaba cada consulta en el primer `;` y por eso no veía
  nada en este repo, que casi no usa punto y coma. Ahora lee la cadena entera.
- `b2865b6c` — «✏️ Editar productos del pedido» dentro del inbox abría el CRM completo, porque
  el enlace perdía `?embed=1`. Estaba así desde julio.

## Sesión 23-nov-2026 (cambios en el CRM)

El detalle está en `wa-inbox-next/docs/HANDOFF-2026-11-23-fotos-pedido.md`.

- `15d7ae8b` — **Fotos del chat en el pedido nuevo.** El «📌 Usar» del inbox manda una foto del
  cliente como **PAGO** (comprobante de una TRANSFERENCIA, sin monto) o **PRODUCTO** (Pecho de un
  personalizado). Entra por la URL (`fotoPago` / `fotoFrente`) o por postMessage
  `{tipo:'foto-pedido'}` si el formulario ya estaba abierto, y se SUMA sin borrar.
  Se guarda la URL de `inbox-media` tal cual, sin pasar por Cloudinary.
  La validación está en `lib/fotoDesdeInbox.js`, con pruebas: solo fotos públicas de
  `inbox-media` y solo mensajes de quien nos enmarca desde un inbox nuestro.
  ☠️ Las fotos esperan a que se conteste «¿recuperar el pedido?»: recuperar reemplaza pagos y
  productos y se llevaría la foto. Probado por Rodrigo en prod.
- `a2b2a53c..7a98f632` (24-nov): **💵 Caja de la tienda** (`/dashboard/caja`).
  - **Qué hace:** cierre diario con arqueo a ciegas. La responsable escribe solo cuánto contó y no ve el esperado hasta guardar. El excedente sobre el fondo de $20 sale a 💵 sobre o a 🏦 depósito, y el ADMIN confirma sobres, depósitos y transferencias en «Por confirmar».
  - **Diseño y plan:** `docs/superpowers/specs/2026-11-23-caja-tienda-design.md` y `plans/2026-11-23-caja-tienda.md`.
  - **Tablas:** `crm.cajas`, `cierres_caja`, `cierre_pagos`, `movimientos_caja` y `verificaciones_banco`, en `docs/sql/2026-11-23-caja-tienda.sql`.
  - **Código:** lo puro está en `lib/caja.js` (en centavos y con tests) y la base en `lib/db/caja.js`.
  - **No toca nada existente:** `crm.pagos` y los pedidos no se modifican. Los cobros se leen de `crm.pagos`: EFECTIVO, PAGADO y con `vendedor_id` igual a la responsable.
  - **Caja 1 «Tienda»:** su responsable es Jackeline (`uuid-007`, acceso `CAJA`). Le falta hacer el ARRANQUE, en el que cuenta todo el cajón.
  - **Caja 2 «PRUEBA»** (Andrés Admin): sirvió para la prueba en prod y está `activa=false`. Tiene 3 cierres y 4 movimientos de prueba.
  - **Probado en prod:** arranque, doble toque (409), tope del sobre, faltante con motivo obligatorio, confirmar, reposición, reabrir solo el último y el 409 al reabrir con un depósito pendiente.
  - ☠️ Un ADMIN que también es responsable ve «Mi caja / Control».
  - ⚠️ El CRM no valida en el servidor `foto_comprobante_url` de `/api/pagos` y `/api/pedidos`. La caja solo enlaza URLs `https://` (`urlSegura`).

## INICIO de ADMIN (dic-2026)

Plan: `docs/superpowers/plans/2026-12-01-inicio-tablero-admin.md`. **Solo ADMIN**; los demás roles
siguen con `/api/inicio` + `crm.resumen_inicio`, sin cambios.

- **Base:** `crm.tablero_admin(...)` (`docs/sql/2026-12-01-tablero-admin.sql`), solo `service_role`.
  Agrega todo en la base (nada de traer `detalle_pedido` por PostgREST). **Excluye CANCELADO**:
  noviembre da 472 pedidos / 1674 u. / $28.011,55 (con cancelados eran 475 / 1683 / $28.298).
- **API:** `GET /api/inicio/tablero` (ADMIN o `MI_TABLERO`, contra la base). Lo puro de fechas y comparaciones está en `lib/tablero.js`.
- **Pantalla:** `components/inicio/TableroAdmin.js` + `BarraFiltrosInicio`, `TarjetasKpi`, `GraficoEvolutivo`
  y `RepartoBarra`. El viejo `DashboardAdmin` de `app/dashboard/page.js` se borró.
  - **Filtros:** período (atajos o fechas), comparar con (anterior / año pasado / nada), tienda, vendedor, origen, pago y ciudad.
  - Cada lista ignora **su propio** filtro, para que lo elegido no desaparezca de ella.
  - **No se guardan entre visitas.** El aviso ámbar «No estás viendo todo» sale con cualquier cosa distinta de la entrada.
  - **Tocar un día** acota pedidos, unidades y monto a ese día y compara contra el día promedio del mes. **Tocar un mes** del evolutivo acota a ese mes.
  - **Atrasados:** no dependen del período. Hoy son ~171; se ven los 10 más viejos con el celular completo.
- **2-dic: permiso `MI_TABLERO` (por persona, en Usuarios: «📊 Su tablero de ventas»).** Su INICIO pasa a ser
  este tablero con **solo sus ventas**. La ruta usa `usuarioDeSesion` y fija `p_vendedor` = `NOMBRE` de la base
  (es lo que guarda `pedidos.vendedor_id`); el `?vendedor=` del navegador se borra. ☠️ `porVendedor` ignora
  el filtro de vendedor a propósito: **la ruta lo recorta** (`recortarTableroPropio`); sin eso ve los 8
  vendedores. Dado a JACKELINE (nov: 87 pedidos / 234 u. / $5.038,92).
- **2-dic, menores cerrados:** aviso de base parcial (antes del 18-jun), «Por cobrar» sin flecha, «No comparar»
  manda también en modo día, cambiar el período olvida el día tocado, el aviso ámbar dice nombres, un rango
  de >400 días avisa, prendas ordenadas dentro del `jsonb_agg`, fuera el comparado día a día, días fuera de
  un rango a mitad de mes apagados.
- **Pendiente (fuera de este plan):**
  - meta mensual (Rodrigo: «sin meta por ahora»);
  - que tocar un número abra la lista en el Historial (hoy solo acepta `?estado=`);
  - comparar contra 2025 (el CRM empieza en jun-2026);
  - reducir `origen = sin_rastro` (~32 %);
  - la línea punteada del período comparado en el gráfico diario.

## BIBLIOTECA de diseños, fase 1 (EN PROD 2-dic-2026)

Spec `docs/superpowers/specs/2026-12-01-biblioteca-disenos-design.md`, plan
`docs/superpowers/plans/2026-12-02-biblioteca-disenos-fase1.md`, SQL `docs/sql/2026-12-02-biblioteca-disenos.sql`.

- **Archivos en Cloudflare R2**, bucket `crm-disenos`, clave inmutable `disenos/<md5>.<ext>`. El navegador sube
  directo con URL firmada (15 min) y `/api/disenos/confirmar` exige que el HEAD de R2 traiga ETag = md5 y el
  tamaño exacto. Variables en Vercel (Production): `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
  `R2_BUCKET_DISENOS`. ☠️ Sin ellas la pantalla se ve pero subir/bajar falla (pasó de 05:27 a ~07:00 del 2-dic).
- **Tablas:** `crm.disenos`, `crm.diseno_archivos` (md5 UNIQUE → un archivo repetido no se sube dos veces),
  `crm.prenda_diseno` (PK `item_id, area`: el archivo FIJADO a cada prenda y área), `crm.descargas_diseno`.
  "Borrar" = `eliminado`; volver a subir un md5 eliminado lo restaura.
- **Producción:** bloque por prenda y área 🟢/🟡/⚪, «Descargar», BORDADO «Descargar para USB» (nombre corto
  `P<num><item>.<EXT>`, p. ej. `P000101.PES`). Subir en una prenda fija el archivo también en las prendas del
  mismo producto sin diseño. Solo el área (o ADMIN) sube; CORTE/DESPACHO solo descargan.
- **LISTO** aprueba el archivo (`archivo_aprobado_id`); salir de LISTO hacia atrás lo deshace.
- **Nuevo/Editar pedido:** el archivo del vendedor va a la biblioteca y `detalle_pedido.archivo_diseno` =
  `/api/disenos/archivo/<id>` (antes se perdía: 0 de 4.323 prendas lo tenían).
- **Pantalla `/dashboard/biblioteca`:** busca desde 3 letras; ficha con archivos y pedidos. Bajar desde la ficha
  sin prenda: solo ADMIN.
- **Subir diseños desde la pantalla (4-dic-2026, `0acdca0c`):** botón «⬆️ Subir diseños» en la Biblioteca y
  «➕ Agregar archivos» en la ficha, solo ADMIN y DISEÑO (`puedeSubirBiblioteca`). Uno, muchos o una carpeta
  entera (máx. 2.000 archivos por tanda, 3 diseños en paralelo). Junta formatos con el mismo nombre en la misma
  carpeta (`agruparArchivos` en `lib/biblioteca.js`). La foto sale en el navegador del PNG/JPG/SVG del grupo →
  `muestras/<md5>.webp`; AI/PDF/PSD/bordados SIN imagen quedan con ícono (la foto de esos la saca
  `REVISION-DISCOS\biblioteca\muestras.py`). Ruta `POST /api/disenos/biblioteca` (HEAD en R2 de cada archivo);
  un md5 que ya estaba NO se mueve de diseño, se avisa. Lo subido no lleva etiquetas IA todavía.
- **Varios archivos en UN diseño (7-dic-2026):** al subir se elige «Diseños diferentes» (por defecto, agrupa como
  siempre) o «Un solo diseño» (frente, espalda, mangas juntos: `agruparEnUno` e `indicePortada` en
  `lib/biblioteca.js`). Se puede cambiar la foto principal y quitar archivos. La API no cambió. Un archivo que ya
  está en la biblioteca (mismo md5) NO se mueve al diseño nuevo: avisa dónde está.
- **Probado en prod el 2-dic** con un pedido de prueba (`MAN-PRB-0001`, ya borrado): subir, repetido, USB,
  LISTO/deshacer, archivo del vendedor y búsqueda; 0 eventos de error. Quedaron 3 archivos de prueba de
  ~100 B en R2 (`pruebas/`, `disenos/5eb61ca8…pdf`, `disenos/41b59dea…pes`), inofensivos.
- **Pendiente:** fase 2 (qué cargar de los discos, etiquetas con IA), cambiar la llave de R2 (quedó en un chat),
  modelo de la bordadora y su límite de nombre, y los menores del ledger (carrera de dos `confirmar` con el
  mismo md5, «Failed to fetch» en inglés, descargas muestran el id y no el nombre, `SUBLIMADO` sin bloque).

---

## Ugly Sweater → SUBLIMACION solos (4-dic-2026)

48 prendas de Ugly Sweater (26 pedidos) estaban en `PRODUCTO SIN DISEÑO` (los de la web lo traen fijo) o en
`ESTAMPADO`, y Sublimación no las veía. Se pasaron a mano (respaldo `crm.respaldo_ugly_sin_diseno_20261204`)
y desde ahora `createItem` (`lib/db/detalle.js`, único punto donde nace una prenda) llama a
`areaAlCrear` (`lib/areaAutomatica.js`): nombre con «ugly» + área vacía / sin diseño / ESTAMPADO →
`SUBLIMACION`. Solo al crear; BORDADO, combinaciones y cambios a mano posteriores se respetan.

---

## Pedidos duplicados por re-clic: clave de envío (4-dic-2026)

- **Causa:** al crear, el `finally` de `crearPedido` reactivaba el botón mientras cargaba la ficha; el vendedor volvía a apretar. Sin freno en el servidor. Casos: MAN-JAC-6838…6841 (4 en 54 s), 6583/6584, 6771/6772 (mismo comprobante). Cancelados con respaldo en `crm.respaldo_duplicados_20261204`; sus pagos quedaron `RECHAZADO` con nota DUPLICADO.
- **Arreglo:** `crm.pedidos.clave_envio` (índice único parcial). El formulario manda un UUID por formulario; `POST /api/pedidos` devuelve el pedido existente (`repetido: true`) sin crear ítems, pagos, Telegram ni Purchase. Candado `enviandoRef` + el botón queda en «Guardando…» hasta navegar. `esNumeroOcupado` ignora la clave repetida. Pruebas: `tests/pedido-no-duplicado.test.js`.
- **Verificado en prod (5-dic):** `MAN-JAC-7147` y `7148` (Jackeline, 4-dic 23:18 y 23:38) ya nacieron con `clave_envio`.
  ⚠️ Los pedidos de IND-XAV de esa noche (20:59–22:00) salieron **sin** clave: o fueron antes del deploy o la pestaña
  tenía el código viejo cargado. **Una pestaña abierta sigue con el código viejo hasta que se recarga.**
  Los que crea la API (agentes, `ronda-inbox`, tienda web) no mandan clave: es opcional y siguen igual que antes.
- **Barrido de lo pendiente (5-dic, 471 abiertos):** sin más duplicados entre pedidos; prendas repetidas dentro de un
  pedido solo en `IND-XAV-7072` y `IND-YAW-7045`, y cuadran con el monto (son legítimas); pagos repetidos en
  `MAN-AND-6747`, `MAN-AND-6947`, `IND-XAV-7061`, con comprobantes distintos o abono + saldo (legítimos); ningún comprobante
  en dos pedidos. 5 pedidos tienen `monto_abonado` sin filas en `crm.pagos` (`IND-XAV-6636`, `6684`, `6731`, `6808`,
  `MAN-JAC-6994`): es un hueco de datos, no un duplicado.
- **Pendiente:** IND-XAV-6731 / 6934 (Jericoh, $198,50 cargado 2 veces con 15 días). Recomendado: dejar 6731 (más
  avanzado), pasarle el pago Payphone real de 6934 y cancelar 6934. **Espera a Rodrigo.**

---

## Despacho: filtro por TIENDA (4-dic-2026)

En ⚙ Filtros: Todas · 🍊 MANDARINA · 🏪 INDSTORE · 🟣 YAW, con conteos (`app/dashboard/despacho/page.js`,
`tienda` en `POR_DEFECTO_D` → sale como chip y se guarda como los otros filtros). YAW tiene su propio ícono en la
tarjeta. Commit `93bfee56`.

---

## Diseños: descarga SOLO desde la computadora (4-dic-2026)

`/api/disenos/archivo/[id]` responde 403 con una página legible si la petición es de un celular o tablet
(`lib/dispositivo.js`: `sec-ch-ua-mobile` o user-agent). La biblioteca y el bloque de Producción
(`BloqueDiseno.js`) cambian el botón por «📵 Solo desde la computadora» (`lib/useEsCelular.js`; el iPad que dice
«Macintosh» se detecta por la pantalla táctil). Aplica a **Producción también**, porque es la misma ruta.
⚠️ Es una barrera, no una caja fuerte: «versión de escritorio» en el navegador del celular la salta.
No se probó con un celular real (hace falta sesión). Commit `3b4c5400`.

---

## Reporte de pendientes de Sublimación (4-dic-2026, a mano)

PDF «Pedido de X» por diseño, con tallas y número de pedido en cada talla, para imprimir y confeccionar en masa
(`Desktop\Pendientes-Sublimacion-4dic.pdf`). Se armó con SQL por el MCP (la service key de `.env.local` viene
vacía) + un script en el scratchpad + Chrome `--print-to-pdf`, con las fotos en JPEG de 260 px incrustadas
(si no, pesa 58 MB). **No es una pantalla del CRM.** Si lo piden seguido, conviene volverlo una.

## ⚠️ Reportes lee tablas del CRM (6-dic-2026)

El constructor de reportes (`Desktop\atiendetodo-reportes`) publica las vistas `rep_crm.ventas`, `rep_crm.ventas_detalle` y `rep_crm.pagos` sobre `crm.pedidos`, `crm.detalle_pedido` y `crm.links_pago`. Las lee el rol `reportes_lector`: solo lectura, 8 s de límite, máximo 5 conexiones.

En una migración del CRM sobre esas tablas:
- Arranca con `set lock_timeout = '3s';`. Un `ALTER TABLE` que espera detrás de una lectura del reporte bloquea todo el CRM sobre esa tabla.
- Si borras, renombras o cambias el tipo de una columna que usan las vistas, rehaz la vista `rep_crm` en la misma migración.
- La regla de venta de `rep_crm.ventas` es copia de `crm.tablero_admin`. Si cambia el INICIO, cambia también la vista.

## Pendientes vivos

| # | qué | cómo se cierra |
|---|---|---|
| 1 | **El refresco silencioso de Producción y Corte no se probó en vivo** | Abrir Producción, bajar, cambiar de pestaña, volver. Si no parpadea el spinner y sigues donde estabas, cerrado |
| 2 | Corte (23%) e Impresión (19%) siguen con la cabecera alta | Decidir si los contadores encogen a píldoras. **No decidido** |
| 3 | El desplegable de Área cae solo en una 2.ª fila del panel | Cosmético |
| 4 | `AREAS` desincronizada entre `lib/pedidos.js` y `lib/pedidos-client.js` (`PREMIUM - SIN DISEÑO`) | Bomba, no incendio: hoy no rompe nada |
| 5 | `lib/useNuevosPedidos.js` avisa mal | Compara `PEDIDO_ID` como texto: **96% de silencio** medido sobre 531 pedidos |
| 6 | ~~`pauta_dia` sin `.range()`~~ ✅ 20-nov: paginado + guardia arreglada | — |
| 7 | `todosItemsListos` usa `.every()` | Un pedido **sin ítems** devuelve `true` y se auto-despacha. Mina armada, hoy no se dispara |
| 8 | ~~El webhook de Shopify no ha procesado ni un pedido real~~ ✅ **cerrado**: ya entraron 5 reales (`MAN-WEB-5903`, `MAN-WEB-6241`, `IND-WEB-5862/6312/6315`, medido 20-oct) | — |
| 9 | **El panel de productos no se ha probado con un producto real** | Subir uno a MANDARINA y mirarlo en la tienda |
| 10 | **Anthropic sin saldo** | Recargar. Rompe `Redactar con IA` y `/api/analyze-image`; «Llenar a mano» funciona igual |
| 11 | INDSTORE sin permisos de escritura en Shopify | `write_products`, `read_publications`, `write_publications` en su app |
| 12 | Las opciones de cotización no se han probado con una real de dos opciones | Crear una, mirar el PDF (pasa de una hoja), mandarla por WhatsApp, y abrir una **vieja** para confirmar que se ve igual |
| 13 | ~~`tests/pivot-areas.test.js` falla~~ ✅ 15-dic: pasa toda la batería | — |
| 14 | Cotizaciones ya enviadas llevan el dominio viejo en el PDF | No se arregla solo. Si hay alguna activa esperando respuesta, el cliente tiene una dirección muerta |
| 15 | **Corregir abonos y la búsqueda corta no se probaron en vivo** (7-oct) | Buscar `6` en Historial sin error · `select count(*) from crm.eventos_sistema where mensaje like 'El Historial fallo%Bad Request%' and fecha > '2026-10-08'` = 0 · corregir un abono y ver `PAGO_EDITADO` en la bitácora |
| 16 | 69 errores viejos del Historial siguen «abiertos» en el cuadro | Marcarlos resueltos tras confirmar el #15 |
| 17 | ~~El aviso de pedido web sin pagar no ha visto un pedido real (20-oct)~~ ✅ 15-dic: tres pedidos reales con `aviso_inbox='ok'` | — |
| 18 | **dLocal en efectivo** nace sin pagar y se confirma SOLO días después: con la regla nueva NO entra solo | Depende de que el vendedor vea el Telegram «marcado PAGADO». Si se pierden ventas, reabrir la regla para esa pasarela |
| 19 | #1190 (18-oct, dLocal efectivo) es anterior al cambio: sin marca ni aviso | Rodrigo lo dejó así; si se paga, entra solo como antes |
| 20 | **Jericoh IND-XAV-6731 / 6934 duplicado** (5-dic) | Rodrigo decide; recomendado dejar 6731 + mover el pago de 6934 + cancelar 6934 |
| 21 | Bloqueo de descargas en celular sin probar con un celular real | Abrir un diseño desde el celular con sesión: debe salir 📵 y no el botón |
| 22 | El taller pudo empezar prendas de los duplicados cancelados (6584, 6772, 6839-6841) | Avisar: ya estaban impresos |
| 23 | 5 pedidos con `monto_abonado` sin filas en `crm.pagos` | `IND-XAV-6636/6684/6731/6808`, `MAN-JAC-6994`. Hueco de datos; mirar si el Reporte de pagos los pierde |
| 24 | 🔴 **Dátil llegó al límite del plan: no sale ninguna factura desde el 10-dic 16:34** | 21 pedidos rechazados hasta el 14-dic ($1.087,99; `IND-DAV-7348` de $0,04 parece prueba). Ampliar el plan y reintentar, revisando antes que no estén ya facturados |
| 25 | Confirmación de compra web sin plantilla de WhatsApp | 20 avisos en 14 días de clientes fuera de la ventana de 24 h que no la recibieron |
| 26 | 2 transferencias web confirmadas sin pedido en Shopify | El total no cuadró ($60 vs $50 el 11-dic; $96 vs $84 el 5-dic) |

---

## Las reglas que más han costado

1. **Build limpio + pruebas en verde + deploy `Ready` NO prueban que la pantalla
   abra.** Después de desplegar una pantalla, ábrela. (Costó 8 min de Historial
   caído el 26-ago, y media jornada de taller parado el 19-ago.)
2. **Mira el BUNDLE, no el fuente.** El build se comió una coma en un `select` y
   dio tres síntomas distintos. Los `select` se arman con `array.join(',')`.
3. **Un endpoint acotado hereda traer TODO lo que su componente pinta.** Olvidar
   dos columnas hizo que la hoja del cliente cobrara dos veces (82 de 83).
4. **"Sin texto" nunca significa "no pasó nada"**, y una lista filtrada se ve
   igual de sana que una completa. Por eso los avisos y los chips.
5. **Las capturas de pantalla mienten en este entorno.** Medir con
   `getBoundingClientRect()`, no con los ojos.
6. **Siempre `main`.** Preview no sirve: Supabase solo está en Production.
7. ⚠️ **NUNCA `git add -A` ni `git add .`** — hay trabajo sin commitear.
8. Español ecuatoriano con **tuteo**, también en commits y comentarios.

---

## Dónde está cada cosa

| documento | para qué |
|---|---|
| **este archivo** | en qué punto está el CRM hoy |
| `/crm-mandarina` (skill) | arquitectura, roles, trampas, mapa del código y de la base |
| `docs/HANDOFF-2026-10-20-pedido-web-sin-pagar.md` | pedido web sin pagar → aviso INTERNO en el inbox; no entra solo al pagar |
| `docs/HANDOFF-2026-10-07-errores-abonos-catalogo-borrador.md` | errores del Historial, abonos, limpieza de tipos de prenda y el borrador del pedido |
| `docs/HANDOFF-2026-09-14-shopify-y-cotizaciones.md` | el panel de Shopify, las opciones de cotización y los dos dominios mal |
| `docs/HANDOFF-2026-08-28-...md` | bandejas, filtro de área, el pago en la hoja, permisos |
| `docs/HANDOFF-2026-08-02-pauta.md` | pauta, atribución y señales a Meta |

---

## Al cerrar una sesión

1. Actualizar **este archivo**: pendientes, lo que entró en producción, cifras que
   hayan cambiado.
2. Si la sesión dejó una lección reusable, a la **skill** (no aquí).
3. Si fue una sesión larga con contexto que se pierde, un `HANDOFF-<fecha>-<tema>.md`.
4. Volver a medir lo que este documento afirme con números. **Las cifras caducan.**

## ORQUESTADOR IA: mesas de sublimación en PDF (EN PROD 15-dic-2026)

`/dashboard/orquestador`, solo ADMIN y DISEÑO, solo computadora. Proyecto → productos (de la
Biblioteca o subidos ahí mismo) → tallas con cantidad → resumen a escala → un PDF por mesa
(158 × hasta 500 cm) en la carpeta elegida. Diseño: `docs/superpowers/specs/2026-12-15-orquestador-ia-design.md`.

- **El acomodo es cálculo, no IA** (`lib/orquestador.js`). Todo el PDF se arma en el navegador
  (`lib/mesaNavegador.js` + `lib/mesaPdf.js`); por Vercel no pasa ningún arte.
- Tablas `crm.medidas_sublimacion` y `crm.orquestador_proyectos`; columna `crm.diseno_archivos.piezas`
  (frente / espalda / manga / manga_izq / manga_der, opcional). SQL en `docs/sql/2026-12-15-orquestador.sql`.
- Medidas cargadas de 3 AÑOS a 3XL (15-dic). Una talla sin medida sale bloqueada; la pone un ADMIN en «📐 Medidas».
- ☠️ Leer un arte de R2 en el navegador va con `cache:'no-store'`: la copia que guardó un `<img>` viene sin CORS.
- **Probado en producción:** dos proyectos (24 y 28 piezas), mangas iguales y distintas, PDF con la
  medida exacta; y un pedido real de 5 prendas con artes pesados (657 cm; el PDF hecho a mano, 659).
  NO probado: la ventana de carpeta de Windows ni la sesión de un DISEÑO.
- Los 61 diseños Ugly de impresión están en la Biblioteca con sus piezas marcadas (`clave_carga` `ugly-impresion|…`).
- **Pendiente:** llenar el proyecto solo desde los pedidos.

## 🚚 Guías: calendario y emparejado (19-dic-2026)

- `/dashboard/guias` abre en el mes en curso: calendario, resumen, 3 colores, asignar y botón WhatsApp.
- Quien lee y empareja es el INBOX MANDI (`wa-inbox-next/lib/guias-registro.js`); el CRM solo muestra y pide.
  Las reglas están en la skill `inbox-mandarina`, trampa 12. Los motivos ya vienen escritos en claro.
- Con prendas sin terminar, asignar una guía NO cierra el pedido (bitácora `ENVIO_PARCIAL`).
- Una guía no puede asignarse a un pedido creado después (por día de Ecuador); lo bloquea el inbox.
- Plantilla `guia_enviada` APROBADA en MANDI e IND: el botón la usa con el chat cerrado.
- El repaso de pendientes corre solo cuando alguien toca «Procesar guías» en el inbox.
- La línea ENVIO ya no frena el paso a DESPACHO (`lib/todosListos.js`). El cambio actúa cuando se mueve
  una prenda. De los 21 que estaban trabados el 19-dic, 2 pasaron a COMPLETADO y 17 a DESPACHO con el sí de
  Rodrigo; IND-XAV-6731 y 6934 siguen EN_FABRICA hasta saber si son duplicados.
- Quedan 29 guías sin asignar. Detalle: `wa-inbox-next/docs/HANDOFF-2026-12-19-guias-calendario-y-reglas.md`.

---

## 🌐 Vitrina web: bordados y DTF de la Biblioteca en el personalizador (20-dic-2026)

Ficha del diseño → «Exponer a web» (DISEÑO o ADMIN proponen) → `/dashboard/biblioteca/vitrina` (solo ADMIN aprueba o quita).

- Tabla `crm.disenos_vitrina` (`docs/sql/2026-12-20-vitrina-web.sql`), RLS sin políticas. Reglas puras en `lib/vitrina.js`, publicación en `lib/vitrinaPublicar.js`.
- **La tienda nunca consulta el CRM.** Al aprobar se copia SOLO la imagen a Cloudinary (`vitrina-web/bor-<id>`) y se rehace `raw/upload/vitrina-web/indice.json`, que lleva únicamente código, nombre, imagen y medidas. Los archivos de bordado siguen privados en R2.
- **«Publicar en la web»** (`/dashboard/biblioteca/vitrina/elegir`): primero se dice si es 🧵 bordado o 🎨 DTF (`tecnica`, `docs/sql/2026-12-20-vitrina-tecnica.sql`); Rodrigo elige a ojo, no se preseleccionan diseños.
  - Bordado = lo que tiene `.DST`: `lib/dst.js` lo dibuja sin fondo en el navegador. El .DST no trae colores de hilo: se leen de la foto de muestra y se pueden cambiar.
  - DTF = lo imprimible: el PNG original si pesa menos de 4 MB, si no la muestra; `lib/imagenWeb.js` quita el fondo liso conectado al borde.
- Lo hecho para clientes, empresas y colegios SÍ se puede elegir (pedido de Rodrigo, 20-dic), pero el servidor exige que el ADMIN lo confirme aparte (`deClientes`). Personajes, marcas y comprados avisan.
- Se aprueba la versión que el ADMIN tenía en pantalla (`propuesto_en`); si la cambiaron, no pasa. Editar un aprobado lo saca hasta aprobarlo otra vez.
- Quitar borra también la imagen pública. El índice tarda unos segundos en refrescarse; un navegador puede guardar el viejo hasta 10 min.
- El pedido llega con `BOR-<id>` o `DTF-<id>`: escribirlo en el buscador de la Biblioteca lleva al archivo.
- Las 50 imágenes de la selección inicial están en dos hojas en Archivos de Shopify (`bor-hoja-1/2.webp`), recortadas por URL: no borrarlas mientras haya candidatos sin aprobar.

## IMPRIME ETIQUETAS (25-dic-2026)

Detalle y pendientes: `docs/HANDOFF-2026-12-25-imprime-etiquetas.md`.

`/dashboard/etiquetas` (ADMIN y DESPACHO): se marcan pedidos y salen sus etiquetas adhesivas por la Zebra ZD230.
- Solo MANDARINA e INDSTORE, creados desde el 25-dic-2026 (`ETIQUETAS_DESDE` en `lib/etiqueta.js`), sin cancelados.
- Diseño y medidas en `lib/etiqueta.js`: el mismo HTML sirve para la vista previa y para imprimir. Lo que no entra se achica (`ajustarEtiquetas`).
- PENDIENTES / YA IMPRESOS salen de la bitácora (`logs_pedidos`, campo `ETIQUETA`): imprimir anota quién, cuándo, cuántas y la medida; «No salieron» anota `NO_SALIO`, que anula la última.
- La medida (100 x 150 mm por defecto) vive en el `localStorage` de cada computadora.
- Imprime con el cuadro del navegador y el driver ZDesigner; no hay impresión automática todavía.

## 🏦 Banco y pedidos (EN PROD 25-dic-2026)

«¿Entró este pago?». Une los avisos del banco (esquema `mandarinamoney`) con los pagos del CRM. **Solo consulta** y solo Mandarina.
- Pantalla `/dashboard/banco-pedidos`: la ve UNA persona, por id (`VISOR_BANCO` en `lib/bancoPedidos.js`). En el menú, `soloId` manda sobre rol y permisos.
- `POST /api/banco-consulta`: fuera del middleware, con clave propia (la base guarda el sha256 en `mandarinamoney.claves`) o la sesión de esa persona. `CRM_API_TOKEN` no entra.
- `mandarinamoney` no está expuesto en PostgREST: se entra por las funciones `public.mm_*`, solo `service_role`. SQL: `docs/sql/2026-12-25-banco-pedidos.sql`.
- ☠️ Un error responde 500, nunca «No aparece». Las funciones leen `crm.pagos`, `pedidos`, `clientes` y `links_pago`: ojo al cambiar esas columnas.
- Pruebas: `tests/banco-pedidos.test.js`. En Windows fallan DOS de la suite por los CRLF; con LF pasan todas.

---

## Resumen de corte del lote (26-dic-2026)

Al imprimir **2 o más pedidos** en Impresión, las primeras hojas del PDF son el resumen para el señor de corte:
viñetas de lo que llevan los pedidos y una tabla por color, modelo, tela y talla. Regla en `lib/resumenCorte.js`,
hoja en `components/pedido/HojaCorte.js`, pruebas en `tests/resumen-corte.test.js`.

- **No se adivina.** Color y talla son texto libre: lo que no se entiende va a «No cortar todavía» con lo que dice el pedido.
  Un color nuevo que se use de verdad se agrega en `OTROS` o `ALIAS`.
- Si la casilla de color está vacía o dice «Estampado», vale el color del final del nombre. «CUERPO …» del detalle manda.
- Lo entregado en tienda o ya LISTO no se suma. Gorras, planchas DTF y estampados van en «Fuera de la tabla».
- Solo entran los pedidos que sí salieron en el PDF. Si el resumen falla, el lote sale igual y se avisa.
- **Tela** (Rodrigo, 27-dic-2026): fleece perchado en hoodies y buzos, jersey en camisetas, drifit en lo sublimado, Ugly incluidos. Si el pedido dice otra, manda esa. Chaquetas, joggers y polos salen con raya: se hacen de varias telas.

## Las tres hojas del pedido (26-dic-2026)

La hoja de agradecimiento hacía de foto para el cliente, guía del paquete y lista de despacho a la vez. Ahora son tres:

| hoja | dónde | qué es |
|---|---|---|
| Cliente | `HojaCliente.js`, nodos `pdf-gracias-N` | Fotos 9:16 (540×960, capturadas al doble) para WhatsApp y correo. **No se imprime** |
| Despacho | `HojaDespacho.js`, nodos `pdf-despacho-N` | Impresa. Mitad de arriba = etiqueta del paquete (se corta o dobla); abajo = lista para armar la funda |
| Confección | `PdfPedido.js`, nodos `pdf-conf-N` | Impresa. Corte y costura |

- **Barra de color en la etiqueta (29-dic, `e7ffde7f`, EN PROD, Rodrigo confirmó que funciona):** la cabecera de despacho va de borde a borde con
  `marca.color` y `marca.sobreColor` de `hojaComun.js`: naranja MANDARINA, fucsia INDSTORE, negra YAW. Es el único fondo de la hoja.
  Mide 66px (los 20 del relleno + los 46 de antes) para no mover el alto, que está medido. Solo va en la primera hoja, la que se pega.
  El logo de INDSTORE trae fondo claro y se ve como un cuadrito sobre el fucsia: si molesta, hace falta un PNG transparente.
- La regla de todo está en `lib/hojasPedido.js` (pura, con `tests/hojas-pedido.test.js`): 1 diseño = 1 foto con detalle; 2-3 = 1 foto;
  4-6 = resumen + cuadrícula; 7 o más = resumen + 12 por foto; más de 6 con el mismo diseño = agrupado por color y talla.
- **Instrucciones** (`crm.pedidos.instrucciones`, máx. 200): se imprimen en despacho y en la primera hoja de confección, y salen en Corte,
  Producción, Despacho y el pedido. El cliente no las ve. Las **notas internas** siguen sin imprimirse; se editan en Editar pedido.
- `retiroDe` reconoce los retiros escritos a mano; `esRetiroEnTienda` (exacta) sigue siendo la del servidor: no mezclarlas.
- Color «Pendiente»: avisa en Nueva Venta y antes de WhatsApp, inbox y correo. El envío automático del inbox no sale y dice por qué.
- Confección: el alto de cada prenda está MEDIDO (`altoItemConf`). Si cambias tamaños en `PdfPedido.js`, vuelve a medir: la hoja tiene alto fijo.
- Con varias fotos el CRM manda `imagenes` (en orden) y además `imagen` con todas apiladas, para un inbox abierto desde antes.

## Venta en la tablet de la tienda (ene-2027, en construcción)

Diseño y plan: `docs/superpowers/specs/2026-12-30-mandi-crear-venta-design.md` y `plans/…`. **El público
todavía no lo ve**: la compra está apagada (`crm.tienda_ajustes`, clave `venta`) y el usuario de la tablet no existe aún.

- Rol **AUTOSERVICIO** (`lib/rutasAutoservicio.js`): lista blanca de rutas; solo se da a un usuario NUEVO.
- `crm.ventas_tienda`, `crm.tienda_ajustes` y la confirmación única `confirmar_venta_tienda` (dos toques = un pago).
- `crm.pedidos.tienda_sin_pagar`: esas compras no salen en despacho, tablero, calendario ni etiquetas.
- `/mandi` elige sola: con rol AUTOSERVICIO abre la compra (`components/mandi/`); el personal ve la pantalla de siempre.
- Lo que recuerda la tablet está en `lib/ventaTienda/reductor.js`, solo en memoria. ☠️ Datos del cliente nunca en el
  navegador ni en la dirección: en `sessionStorage` va solo el id de la compra, para seguirla si se corta el internet.
- A los 3 minutos sin tocar se borra todo. Entre un cliente y otro la tablet toma sola la versión nueva.
- Los textos de WhatsApp (`lib/ventaTienda/mensajes.js`) son los de la maqueta aprobada; faltan crearlos como plantillas en Meta.
- **Compras de la tienda** (`/dashboard/compras-tienda`): la responsable de la caja y ADMIN. Ella cobra solo el EFECTIVO; transferencia,
  De Una y tarjeta no las confirma. Quién puede qué: `lib/ventaTienda/permisos.js`; qué se ve: `lista.js`; qué hace cada botón: `mostrador.js`.
- «No compró» cierra la compra, cancela el pedido y suelta la prenda. Si se corta a la mitad, la lista deja repetirlo.
- **La hoja del cliente la dibuja una pantalla** (la tablet o esa lista) y la manda el servidor, una sola vez. Con las dos cerradas
  queda pendiente 24 h. A los 3 intentos fallidos se manda a mano desde el pedido.
- **El Loop confirma la misma compra**: `GET /api/ventas-tienda/pendientes` y `POST …/confirmar`, con clave propia (sha256 en
  `crm.tienda_claves`, `docs/sql/2027-01-tienda-clave-loop.sql`). Valor exacto, pedido sin otro pago y comprobante sin usar (el número se aparta en
  `crm.tienda_comprobantes`); si no, responde que se lo pase a Rodrigo. ⚠️ Esas dos tablas y la clave **todavía no están creadas** en producción, y el skill `ronda-inbox` aún no lo usa.
- **Tarjeta**: `lib/ventaTienda/cobro.js` crea UN link de Payphone por compra y lo manda por WhatsApp; `tarjeta.js` decide. Se pregunta
  a Payphone cada 10 s con la pantalla abierta, cada minuto en el cron, y una última vez al cambiar de forma o marcar «No compró». Solo
  confirma por el valor exacto; otro valor, una compra ya cerrada o un pago de más van a Rodrigo y nunca reviven el pedido.
- **Carrito abandonado** (ajuste `carrito`, apagado): «No compró», la tablet que se reinicia con los datos ya escritos o las 20:00 sin
  pago. Libera la prenda, guarda la compra 7 días y escribe UNA vez, 1 hora después (de 9:00 a 20:00), con nota INTERNA en el chat.
  Se retoma en `/compra/[clave]` (público, sin datos de la persona) o en la tablet con un código que da Jackeline. Al retomar nace una
  compra nueva con id derivado del carrito (`idRetomada`): confirmarla dos veces da la misma. El cierre de las 20:00 corre siempre.
- **Personalizado, precio** (`lib/ventaTienda/personalizado.js`, 1-ene-2027): hoodie $20 (baja por cantidad),
  buzo $18, camiseta oversize $15, normal $12, iguales a /pages/personaliza. ☠️ El diseñador del CRM trae los precios de IND (normal $10).
  Mascota $30 con la prenda incluida: el alcance es una PROPUESTA, falta el sí de Rodrigo.
- **Foto desde el celular** (`/foto/[clave]`, público): QR de 10 minutos, 5 fotos. Van a R2 en `tienda-temporal/<clave>/`; se copia, se
  comprueba que sea una foto de verdad y solo esa copia llega a la tablet. El cron las borra a las 24 h; `borrarTemporal` (`lib/r2Temporal.js`) no
  puede tocar nada fuera de esa carpeta. ☠️ Falta aplicar `docs/sql/2027-01-fotos-tienda.sql` antes de prender `personalizado`.
- **Personalizado, pantalla** (`components/mandi/Personalizado.js`, ajuste `personalizado`, apagado): es `public/disenador/` con `?modo=cliente`,
  que solo mira `puente.js` (Nueva Venta no lo manda y sigue igual). Solo salen las prendas de `PRENDAS`: poner un precio ahí la muestra.
  El diseñador entrega el diseño como datos y el precio lo pone el servidor. Las imágenes suben a Cloudinary (`mandarina-pro/tienda/`)
  recién al confirmar la compra. Al taller llega como en Nueva Venta; la mascota va en la primera línea del detalle.
- **Compra de la tablet sin pagar**: `POST /api/pagos` y Editar pedido responden 409 (`sinPagarEnTienda`); el pago se confirma solo en
  «Compras de la tienda» o por el Loop. Antes, un abono suelto la dejaba trabada.
- **Celular mal escrito**: lo corrige el cliente en la tablet mientras no ha pagado, o Jackeline en su lista aun ya pagada; la hoja sale otra vez al número nuevo.

## Inventario de la tienda por número de sticker (1-ene-2027)

Cada prenda física = un número en `crm.sucursal_unidades` (`DISPONIBLE`, `APARTADA`, `VENDIDA`, `BAJA`); su historia en
`crm.sucursal_movimientos`. `crm.sucursal` sigue siendo la prenda (foto, nombre, talla, precio).

- ☠️ Con `con_sticker = true`, **`stock`, `reservado` y `activo` los calcula la base contando los números**: escribirlos no hace nada.
  Las prendas sin sticker siguen por cantidad hasta terminar el conteo.
- Registrar: CATÁLOGO › Sucursal › **Llegó una prenda** (solo la responsable de la caja y ADMIN). Corregir, dar de baja o
  «se entregó otra igual»: en la ficha de la prenda.
- **Una prenda que ya existía recibe sus stickers en «Editar»** (un número por prenda, sin repetir foto ni datos). Dice «Tenías 3, vas a
  dejar 2» y, si quedan menos, hay que confirmarlo. Su `reservado` viejo pasa a 0: era solo un contador, nada en el CRM lo bajaba.
  Anular un pedido anterior al sticker no devuelve la prenda: se le pone un número con «Llegó otra igual».
  Botón «Ver solo las que no tienen sticker» para hacer el conteo.
- Vender por número: se escribe en el buscador de Sucursal de Nueva Venta o Editar. Sin número sale la más antigua.
- **Anular el pedido o quitarle la prenda devuelve el número solo** (triggers en `pedidos` y `detalle_pedido`). Las prendas
  sin sticker NO vuelven solas, igual que antes.
- `archivado_en` esconde una prenda vieja sin borrarla. Se usa solo cuando Rodrigo lo confirme.
- SQL: `docs/sql/2027-01-inventario-sticker.sql`; prueba en `docs/sql/pruebas/`.
- **El número se muestra T-0147** (T de Tienda; `MAN-` es de los pedidos) y en la base es el entero 147. Se escribe 147, 0147 o T-0147.
- **Imprimir stickers** (`/dashboard/stickers`, botón en CATÁLOGO › Sucursal; responsable de la caja y ADMIN): etiqueta de 50 x 20 mm
  por la Zebra, medida y columnas editables en cada computadora. Los números se apartan en `crm.sticker_tiras` ANTES de imprimir.
  Reimprimir un rango es aparte, avisa y no mueve la numeración. SQL: `docs/sql/2027-01-imprimir-stickers.sql`
  (⏳ falta aplicarlo: hasta entonces la pantalla dice que no está activada). Falta la tira de prueba de 3 en papel.
