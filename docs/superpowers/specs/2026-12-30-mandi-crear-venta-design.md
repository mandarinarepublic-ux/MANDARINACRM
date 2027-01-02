# Mandi: CREAR UNA VENTA (autoservicio en la tienda)

30-dic-2026 · estado: **APROBADO por Rodrigo el 1-ene-2027** («OK emita todos los ajustes y vamos a produción»). Se construye por etapas, cada una apagada para el público hasta probarla
Maqueta: artifact privado «Mandi vende en tienda» (lo tiene Rodrigo).

Marcas: ✅ lo dijo Rodrigo · 🟡 propuesta, falta que la confirme · 🔧 decisión técnica de Claude.

## Por qué

✅ Mandi hoy solo responde «¿cómo va mi pedido?». Rodrigo quiere que el **cliente** compre
solo en la tablet del mostrador, con un usuario propio del CRM, y que la hoja le llegue
como **imagen por WhatsApp** en vez de imprimirse. El proceso actual de la tienda «genera
muchos problemas»: no se toma como modelo.

**Resultado esperado:** el cliente elige, llena sus datos, paga en ese momento y el pedido
entra bien al CRM sin que Jackeline lo vuelva a escribir.

**No-objetivos:** YAW; perfumes, billeteras y accesorios de IND (✅ fuera); un diseñador
nuevo; impresión en la tienda; cambiar «¿Cómo va mi pedido?» para el personal.

**Sería un fracaso si:** se fabrica o entrega algo sin pago confirmado; un pago crea dos
pedidos; se vende dos veces la última prenda; la tablet deja ver datos de otros clientes;
el cliente puede cambiar un precio.

## Decisiones

| Tema | Decisión | |
|---|---|---|
| Quién la usa | El cliente; Jackeline está al lado y ayuda | ✅ |
| Datos | Se piden después de elegir | ✅ |
| Qué se vende | Sucursal, webs de Mandarina e IND, y Personalizado | ✅ |
| Pago | En el momento de la venta. Sin plazo de 2 días | ✅ |
| Formas | Transferencia, De Una, efectivo, tarjeta (Payphone) | ✅ |
| Número de WhatsApp | Siempre el de Mandarina | ✅ |
| Tienda del pedido | Siempre MANDARINA, también si lleva algo de IND («siempre Mandarina») | ✅ |
| Quién revisa transferencia y De Una | El Loop (`/ronda-inbox`) | ✅ |
| Respaldo a los 5 min | WhatsApp a Rodrigo VIP, no Telegram | ✅ |
| Hoodie personalizado | $20; $18 desde 2; $17 desde 6; $16 desde 12; $15 desde 24. Suman las tallas del mismo diseño y color | ✅ |
| Abono | 50 % solo en lo personalizado o lo que se manda a hacer; completo lo que se lleva hoy | ✅ |
| Bocetos | No hay. Pago o abono confirmado = a fábrica | ✅ |
| Precio del bordado | Se define en el momento de la compra, antes de pagar | ✅ |
| Bordado de una mascota | $30 con la prenda incluida | ✅ |
| Hasta dónde llega ese $30 | Ver «Personalizado» | 🟡 |
| Texto del catálogo | «Modelos disponibles» en vez de «Te lo hacemos» | ✅ |
| Entrega | 3 días laborables desde que paga o abona, también lo personalizado | ✅ |
| Factura | Viene marcada y pide correo; se puede quitar | ✅ |
| Promociones como 3 x $60 | No van en esta versión | ✅ |
| Boceto que ofrece la web | La web se mantiene; solo cambia la tablet | ✅ |
| Usuario | «Autoservicio» | ✅ |
| Ventas de la tablet | Cuentan en el tablero de Jackeline | ✅ |
| Inventario de la tienda | Un número de sticker por cada prenda; Jackeline le pone foto y lo registra | ✅ |
| Dónde vive | En el CRM, un solo inventario para la tablet, Nueva Venta, Editar y CATÁLOGO | ✅ |
| Conteo de Sucursal | Jackeline, en 3 días laborables, ya con sticker | ✅ |
| Desde qué día cuenta | Lunes 4 a miércoles 6 de enero de 2027 | 🟡 |
| Si se va sin pagar | Se puede retomar como carrito abandonado | ✅ |
| Cómo funciona ese carrito | Un WhatsApp 1 hora después; ver «Carrito abandonado» | ✅ |

## Enfoques

1. **Mandi con sus propias rutas de venta, sobre las piezas del CRM. ← elegido 🔧** El
   servidor arma precios, pedido y cobro. Es más trabajo, pero la tablet no puede tocar nada más.
2. Abrir Nueva Venta al cliente. Más rápido, pero toma el precio del navegador, muestra
   fichas de clientes y está hecha para un vendedor.
3. Mandar al cliente a la web. No vende Sucursal ni acepta efectivo o De Una, y separa los
   pedidos de la tienda en dos caminos.

## Recorrido

1. **Inicio:** «Quiero comprar» o «¿Cómo va mi pedido?». En modo tienda, esta última pide
   número de pedido **y** celular (reglas de `lib/seguimientoPublico.js`), no la búsqueda abierta de hoy.
2. **Elegir:** *Llévatelo hoy* (Sucursal) · *Modelos disponibles* (catálogo de las webs; debajo dice
   «Elige del catálogo · listo en 3 días laborables») · *Personalizado*.
3. **Talla y cantidad**, con − y +. Misma prenda, talla y diseño = una línea. En *Llévatelo
   hoy* el tope es el stock y se explica; en lo demás no hay tope. Con la prenda en la mano, el
   cliente también puede escribir el **número del sticker** y le sale esa misma.
4. **Mi compra:** cambiar cantidades o quitar.
5. **Sus datos:** nombre, cédula o RUC, celular, correo (para la factura, que viene marcada y se puede quitar) y cómo lo recibe. Se avisa: «Te escribiremos por WhatsApp sobre esta compra, también si la dejas a medias». No se muestra nada de lo que ya tengamos guardado.
6. **Pago:** abono o todo (si hay algo por hacer) y la forma de pago.
7. **Confirmación** en la tablet; WhatsApp al cliente; Jackeline lo ve en su celular.
8. Con el pago confirmado: hoja como imagen, entrega de lo de hoy y el resto a fábrica.

La tablet vuelve al inicio y **borra datos, compra y foto** al terminar o tras 3 minutos
sin uso (avisa 30 segundos antes). Mientras espera la foto del celular, no se reinicia. Ya
confirmada la compra, no espera el pago: el cliente toca «Listo» o se libera a los 3 minutos,
y la compra sigue en el celular de Jackeline. El QR de De Una también le queda en WhatsApp. 🔧 Nunca se dice «atrasado» ni se muestran fechas vencidas.

## Precios

El navegador manda solo qué, talla, cantidad y opciones. **El servidor calcula todo** y
guarda el detalle con el que se cobró.

- Sucursal: precio de `crm.sucursal`. Lo que esté en $0 no se muestra.
- Webs: precio actual de la variante en Shopify, con la rebaja que ya tenga puesta.
- Promociones que no están en ese precio (como 3 x $60): no van en esta versión ✅.
- Envío: retiro $0; Quito $3; resto $5; gratis si las prendas suman **más de $50**. Una vez por pedido.
- Personalizado (tabla de Personaliza de Mandarina): hoodie $20, buzo $18, camiseta oversize
  $15, camiseta normal $12; 2XL +$2; los estampados y bordados con su tabla y el primer estampado de regalo.
- **Bordado de mascota:** $30 con la prenda incluida ✅. Reemplaza a prenda + bordado.
- **Hoodie por cantidad:** $20; $18 desde 2; $17 desde 6; $16 desde 12; $15 desde 24. Cuentan
  juntos los del **mismo diseño y color**, aunque sean de tallas distintas. Baja la prenda, no
  los extras ni el recargo de la 2XL.

**A pagar hoy, si elige abono** = lo que se lleva hoy + envío + 50 % de lo que se hace o
personaliza. Ejemplo: chaqueta de $35 y camiseta de $20, con retiro → $45 hoy y $10 al
recibir. Que el envío vaya completo en el primer pago es decisión de Claude 🔧.

**Envío en el pedido 🔧:** hoy `monto_total` son solo prendas y el envío entra como pago de
más; con un abono, el saldo saldría $3 o $5 menor. Se agrega `pedidos.valor_envio` (0 por
defecto) y el saldo pasa a ser prendas + envío − pagado. Hay que cambiarlo en **todos** los
sitios que calculan saldo: creación, `recalcPago`, `recalcTotales`/`calcularTotales`,
`tieneSaldoPendiente`, `pagoDe` y las hojas. `monto_total` sigue siendo solo prendas en
reportes y Meta. Los pedidos anteriores no cambian.

## Personalizado

- ✅ (1-ene-2027) Es **el diseñador del CRM tal como está** en Nueva Venta → Personalizado
  (`public/disenador/`): mismas pantallas, «Diseños» es solo «Sube tu imagen», **sin biblioteca**,
  y las mismas familias (Adultos, Joggers, Niños). No se dibuja otro. Nueva Venta sigue igual.
- Solo se le agrega: el precio automático, la foto desde el celular con un QR, y la talla y la
  cantidad con botones grandes **después** del diseño.
- **Sin precio no se vende.** Arranca con las prendas de adulto que ya tienen precio en
  Mandarina: hoodie regular, buzo normal, camiseta oversize y camiseta normal. Joggers, niños,
  hoodie y buzo oversize y los de cierre se suman al escribir su precio en una sola tabla; ese
  precio lo da Rodrigo, no se inventa.
- **Precio 🔧:** esa copia trae la tabla de extras, pero escondida y tomada de IND: se compara con la de
  Mandarina antes de usarla. `puente.js` hoy devuelve texto y fotos; tiene que devolver
  también el diseño como datos (técnica, lado y medida). El servidor recalcula con eso,
  y rechaza medidas imposibles.
- **Foto desde el celular:** la tablet muestra un QR de un solo uso (10 minutos). Abre una
  página pública mínima para escoger hasta 5 fotos (JPG, PNG o WebP; HEIC se convierte), que
  aparecen en la tablet. No muestra datos ni pedidos. Si no se compra, se borran a las 24 h.
- **Sin bocetos.** Antes de pagar, el cliente revisa en la tablet el diseño, el color y la
  talla: así se hace. Esa imagen queda guardada en el pedido y va en la hoja. Con el pago
  confirmado, pasa a fábrica igual que lo demás, también en un pedido mezclado.
- **Bordado de mascota: $30 con la prenda incluida** ✅. Jackeline ya no pone precios. Rodrigo
  no dijo el alcance; se propone 🟡:
  - vale igual en las 4 prendas, con un bordado de hasta 15 cm;
  - la foto de una persona u otra foto cuesta lo mismo que una mascota;
  - no baja por cantidad y no suma para el descuento del hoodie;
  - la 2XL lleva sus $2; un bordado más grande suma la diferencia de la tabla (25 cm +$8,
    30 cm +$18) y un segundo diseño se cobra por la tabla.

  Dato: en la tabla de hoy, hoodie de $20 + bordado de hasta 15 cm de $10 ya da $30. En una
  camiseta normal la tabla daría $22.
- **Los demás bordados** (texto o logo) salen de la tabla: texto $5; 8 cm $6; 15 cm
  $10; 25 cm $18; 30 cm $28. Si `revisarBordado` avisa que la imagen es una foto, la tablet
  ofrece «Bordado de mascota o foto» o pasarla a estampado. Después de pagar, el precio no se mueve.
- **La web** sigue ofreciendo boceto antes de producir ✅. Este cambio es solo de la tablet.

## Pedido y estados

El número nace al tocar el botón de pago; en efectivo, al cobrar. Una clave de envío evita duplicados.

| Momento | Pedido | Pago | Sucursal |
|---|---|---|---|
| Transferencia, De Una, tarjeta: al confirmar | `PENDIENTE_FABRICA` | ninguno todavía | apartada |
| Efectivo: al confirmar | todavía no hay: venta en espera con turno | — | apartada |
| Pagado, hay algo por hacer | `EN_FABRICA` | registrado | se descuenta |
| Pagado, todo es de hoy y lo retira | `COMPLETADO` | registrado | se descuenta |
| Pagado, todo es de hoy y va por envío | `DESPACHO` | registrado | se descuenta |
| «No compró» o cierre del día sin pago | `CANCELADO`; en efectivo se cierra la espera. La compra pasa a carrito | ninguno | liberada |

- 🔧 **No se crea un pago «pendiente».** El valor esperado vive en la venta de tienda y el
  pago se registra solo al confirmarse: el CRM hoy cuenta un `LINK_PAGO` pendiente como
  plata recibida, y así no hay que tocar los pedidos viejos. De Una se registra como
  TRANSFERENCIA con «De Una» en la nota.
- 🔧 Las compras de tienda sin pagar **no salen** en Despacho, Calendario, Tablero ni en
  saldos por cobrar (columna `pedidos.tienda_sin_pagar`); hoy esas pantallas muestran todo lo que no está cerrado.
- Jackeline marca «Entregado» en su lista. Queda quién y cuándo; no cambia el estado.
- **Fecha de entrega:** 3 días laborables desde el **pago o abono confirmado**, también en lo
  personalizado ✅. Se calcula en ese momento, no al crear el pedido, y así lo dice la hoja.
- **Factura ✅:** como en Nueva Venta, viene marcada y pide correo; se puede quitar. Se emite al
  confirmarse el primer pago, por el total de las prendas. Si la factura falla, la venta sigue y queda el aviso.
- Telegram de venta y Purchase a Meta salen **solo con el pago confirmado**, una vez, como venta física.
- **Pago que llega después de «No compró»:** no revive el pedido solo. Va a Rodrigo VIP.
- **Cliente existente:** como en la tienda web (`decidirClienteWeb`), solo se completan datos
  vacíos; nunca se pisa la ficha. El celular escrito manda para los WhatsApp de esa compra.

**Stock 🔧:** apartar, liberar y vender van en funciones de la base, todo o nada y **por número
de sticker**. Las usan la tablet, Nueva Venta y Editar, para no vender dos veces la misma prenda.

## Inventario por número de sticker ✅

Rodrigo (1-ene-2027): «le doy un rollo con stickers numerados; llega la prenda, pone foto y asigna
sticker; Jackeline hace todo», y «debe estar atado al CRM».

**Un número = una prenda.** Tres hoodies iguales llevan tres números. El sticker solo trae el
número; foto, nombre, talla y precio se le unen al registrarlo. El taller y Erika no intervienen.

**«Llegó una prenda»** (celular de Jackeline, dentro de CATÁLOGO › Sucursal):
1. Pega el sticker y toma la foto.
2. Escribe número, nombre, talla y precio. La tienda viene en Mandarina y el color es opcional 🔧.
3. ¿Hay más iguales? Agrega un número por cada una, con la misma foto y los mismos datos.
4. Guarda. Si un número ya existe, avisa de qué prenda es y no guarda ninguno.

**Prenda que ya existía sin sticker ✅** (Rodrigo, 1-ene-2027: «lo que falta es cuando editas el producto existente»): en
CATÁLOGO › Sucursal › Editar se escribe un número por cada prenda física. Avisa «Tenías 3, vas a dejar 2 con sticker» y, si
son menos, pide confirmar. La lista marca las que no tienen y se puede ver solo esas: así se hace el conteo.

Si llega otra igual a una que ya está registrada, se abre esa prenda y se le suma el número.

| Estado del número | Cuándo |
|---|---|
| Disponible | Recién registrada, o volvió de una venta que no se hizo |
| Apartada | Está en una compra de la tablet que espera el pago |
| Vendida | El pedido está pagado, o se vendió desde Nueva Venta o Editar |
| De baja | Dañada, perdida o devuelta al taller; se escribe el motivo |

- **Nunca se reutiliza** un número vendido o de baja. 🔧 Si Jackeline se equivocó al escribirlo, lo
  corrige mientras la prenda siga disponible.
- **Atado al pedido:** el número vendido se ve en el pedido, en su hoja de despacho y en la
  bitácora. Buscando el número se ve la prenda, su estado y en qué pedido salió.
- **Al anular** el pedido o quitar esa prenda, el número vuelve solo a disponible 🔧: lo hace la
  base, sin importar desde qué pantalla se anuló. Hoy el CRM no devuelve el stock al anular.
- **Cuál número sale 🔧:** si el cliente escribió el número, esa misma. Si eligió por la foto, el
  sistema aparta el más antiguo. Al entregar, Jackeline ve el número; si entregó otra igual, lo
  cambia ahí mismo y el inventario queda exacto.
- **La cantidad ya no se escribe:** sale de contar los números disponibles.
- **Lo viejo:** las prendas sin sticker siguen funcionando por cantidad en el CRM hasta terminar el
  conteo, pero la tablet solo muestra las que tienen sticker. Lo que quede sin sticker se
  **archiva, no se borra**, y solo cuando Rodrigo lo confirme.
- **Stickers en la Zebra ✅** (Rodrigo, 1-ene-2027: «tengo una impresora zebra», «la etiqueta mide 2cm por 5cm»): los imprime
  el CRM, ya no se compra un rollo numerado. Etiqueta de 50 x 20 mm con MANDARINA pequeño y el número muy grande, sin talla, precio ni QR.
  - Formato **T-0001**. En la base sigue siendo el entero; se puede escribir 27, 0027 o T-0027.
  - Botón **«Imprimir stickers»** en CATÁLOGO › Sucursal: cuántos (100 por defecto), desde el siguiente nunca impreso.
    Los números se apartan en la base antes de imprimir, así dos personas no sacan los mismos.
  - Reimprimir un rango es otra acción y avisa que no queden dos prendas con el mismo número.
  - Columnas del rollo configurables, 1 por defecto: falta saber cuántas trae a lo ancho.

## Carrito abandonado ✅

Rodrigo pidió poder retomar la compra y aprobó esta forma.

**Cuándo una compra pasa a carrito** (siempre que ya haya escrito un celular válido):
1. Jackeline toca «No compró».
2. El cliente deja la tablet a medias después de sus datos y ella se reinicia.
3. Llega la hora de cierre y sigue sin pago. Si hay un comprobante en revisión, se espera.

En ese momento **se libera la prenda** y se cancela el pedido si ya existía. Sin celular, se borra.

**El mensaje:** UNO solo, desde el número de Mandarina, con lo que eligió, el total y un link.
Sale 1 hora después; si cae fuera de 9:00 a 20:00, a la mañana siguiente. No sale si ya
compró, si ya está conversando con nosotros o si pidió que no le escriban. Nunca más de uno
por celular en 7 días.

**Cómo se retoma:**
- **Desde su celular:** el link abre solo esa compra, con una clave al azar, por 7 días. No
  muestra cédula ni dirección. Paga con transferencia, De Una o tarjeta; el efectivo es en la tienda.
- **En la tienda:** Jackeline la busca por celular y la abre en la tablet.
- Al abrirla **se revisan otra vez precio y existencias**. Si algo cambió o ya no hay, se le
  dice antes de pagar.
- Al confirmar nace un pedido **nuevo**; el cancelado no revive. Un carrito retomado no se puede pagar dos veces.

**El Loop:** el carrito aparece en el chat como nota INTERNA, igual que los de la web
(`/api/cron/carritos`, `avisarPedidoEnInbox`), y sigue la conversación si responde. No crea el
pedido a mano: manda el link. 🔧 Se reutiliza ese aviso y su tarea de cada 10 minutos; el
mensaje automático al cliente es nuevo, porque hoy la web solo avisa al equipo.

## Cobro

| Forma | Qué ve el cliente | Quién confirma |
|---|---|---|
| Transferencia | WhatsApp con cuentas, valor, n.º de pedido y «compra en TIENDA» | El Loop |
| De Una | QR fijo en la tablet y por WhatsApp; el cliente escribe el valor | El Loop |
| Efectivo | Turno en la tablet | Jackeline: «Ya me pagó» |
| Tarjeta | Link de Payphone por WhatsApp | Payphone |

- Jackeline puede pasar una compra a efectivo. En la misma operación se comprueba que no haya
  otro pago confirmado. Si había un link y se paga después, va a Rodrigo VIP como pago de más.
- Tarjeta: con una pantalla abierta se consulta a Payphone cada 10 segundos. Además, una tarea
  del CRM lo hace cada minuto mientras haya links de tienda vigentes (48 h), aunque no haya
  ninguna pantalla abierta. Al cambiar de forma o tocar «No compró» se consulta una última vez.
- El efectivo entra en la CAJA de Jackeline, aunque la venta sea del usuario de autoservicio.
- La venta queda a nombre de Autoservicio y **cuenta en el tablero de Jackeline** ✅. El pedido no
  cambia de vendedor: su tablero suma las dos fuentes, sin contarlas dos veces en el total de la tienda 🔧.

### El Loop

1. Llega un comprobante. Busca compras de TIENDA sin pagar con el celular del chat o el
   número de pedido. Si hay más de una, pregunta cuál.
2. Aplica las **mismas reglas de hoy**: `validar.js` todo ✅ contra el valor esperado, y no repetido.
3. Todo bien → llama a la ruta de confirmación. **Nunca crea otro pedido.**
4. Algo no cuadra → `PAGO Pn` a Rodrigo VIP, con «el cliente está en la TIENDA». Si ya salió
   el aviso de los 5 minutos, no se repite.

Mientras haya una compra de tienda sin pagar, el Loop pasa cada 60 s y no cada 300. Cambia el
skill `ronda-inbox`: hoy dice que las compras de tienda las registra Jackeline en la noche y
que no se crea el pedido. Esa regla queda solo para las ventas que no pasan por Mandi.

**Medido en 14 días, de día:** cuando confirma el Loop, mediana de unos 2 min; cuando depende
de Rodrigo, unos 27 min. Casi la mitad depende de él.

### Aviso a Rodrigo VIP

- A los 5 minutos sin confirmar, a Jackeline se le activa «Avisar a Rodrigo». Un aviso por
  compra; puede repetirlo a los 10 minutos.
- **Lo manda el CRM directo al inbox**, sin pasar por el Loop: sale aunque esté caído.
- Se entiende solo: pedido, cliente, celular, qué compró, valor, forma de pago, foto del
  comprobante si ya llegó, link del CRM y la pregunta «¿Entró este pago?».
- Se registra también en «MANDI PREGUNTA», con el código de siempre.
- Rodrigo confirma **en el CRM** (funciona con el Loop caído) o citando el mensaje (lo ejecuta el Loop).
- **Ventana de 24 h:** Meta solo deja texto libre si Rodrigo escribió a Mandarina en las
  últimas 24 h. En 30 días estuvo cerrada cerca del 3 % del horario de 9:00 a 20:00. Para esos
  casos hace falta una plantilla. Si tampoco sale, Jackeline ve «No salió el aviso: llámalo».

## WhatsApp al cliente

Con la ventana abierta sale texto o imagen; si no, plantilla. Hay que crear y aprobar en Meta:

1. Cuentas para transferir
2. QR De Una (imagen)
3. Link de tarjeta
4. Hoja del pedido (imagen)
5. Aviso de pago a Rodrigo VIP
6. Retomar la compra. Meta puede tomarla como MARKETING, que tiene más límites

La hoja es la que ya genera el CRM (`HojaCliente`, sin cédula). Hoy se dibuja en el navegador:
la captura la pantalla que confirma (tablet o celular de Jackeline) y, si ninguna está
abierta, queda «hoja por enviar» y sale al abrir la lista 🔧. Si un WhatsApp falla, la venta
no se pierde: la tablet deja corregir el celular y Jackeline puede reenviar.

## Usuario y seguridad

- Usuario propio con rol nuevo `AUTOSERVICIO`. Se entra una vez en la tablet con clave.
- `middleware.js` hoy deja **toda** la API a cualquier sesión. Este rol queda con lista
  blanca: `/mandi`, `/api/mandi/venta/*` y el seguimiento por número + celular. Todo lo demás, 403.
- `/mandi` detecta el rol y muestra el modo tienda. Para el personal, Mandi sigue igual.
- La tablet no puede confirmar pagos, anular, ver listas ni leer fichas. Confirmar:
  Jackeline solo efectivo; Rodrigo y ADMIN todo; el Loop con clave propia de esa única ruta.
- Tope de compras sin pagar por celular y por hora: la tablet está en manos del público.
- Salir del navegador se bloquea con el «anclar pantalla» de Android.
- La respuesta actual de `/api/mandi` no pierde campos: hay pantallas abiertas por días.
- Repo público: sin claves, celulares ni cuentas en código, pruebas o documentos.

## Piezas a construir 🔧

- **Base:** tabla `crm.ventas_tienda` (la venta desde que se confirma: compra, precios, forma,
  valor esperado, turno, estado, pedido, avisos), fotos temporales, `pedidos.valor_envio`,
  `crm.sucursal_unidades` (una fila por sticker) con su historial, y funciones de stock y de confirmar pago.
- **Una sola operación de confirmar**, atómica y repetible sin daño: registra el pago, mueve
  el pedido, fija la fecha de entrega y cierra la venta. La usan Loop, Payphone, Jackeline y
  Rodrigo. `/api/pagos` de hoy registra pero **no** libera el pedido, y
  `confirmarTransferencia` está atada a Shopify.
- **Pantallas:** «Llegó una prenda» y buscar por número en CATÁLOGO, Mandi modo tienda, lista «Compras de la tienda» para Jackeline (celular),
  página de subir foto y página para retomar.
- **Fuera del repo:** skill `ronda-inbox` y las 6 plantillas.

## Orden de entrega

1. Base, confirmación de pago y permisos (nada visible) e inventario por sticker, que Jackeline usa desde el conteo.
2. Venta de Sucursal y webs con efectivo y transferencia, más Loop y aviso a VIP.
3. De Una y tarjeta.
4. Carrito abandonado.
5. Personalizado.

Cada etapa queda apagada para el público hasta probarla en la tablet real. El detalle está en
`docs/superpowers/plans/2026-12-30-mandi-crear-venta.md`.

## Pruebas

- Automáticas: precios, abono, envío, tramos del hoodie, permisos (403 en todo lo ajeno),
  dos compras a la vez por la última prenda, doble confirmación, y carrito: un solo
  mensaje, stock liberado y precio revisado al retomar.
- Con pedidos o mensajes reales: tocan producción; **se acuerdan antes con Rodrigo**.
- Antes de abrir: conteo de Sucursal terminado y plantillas aprobadas.

**Dato de Sucursal:** 125 productos disponibles, último cambio del 6-sep-2026, 2 en $0 y
fotos malas. Sin conteo, la tablet ofrecería prendas que no están.

## Por confirmar (Rodrigo)

1. **Bordado de mascota a $30:** ¿vale para las 4 prendas, la foto de una persona cuesta lo mismo y no baja por cantidad? (propuesta: sí a las tres, hasta 15 cm; la 2XL suma $2)
2. **Precios que faltan:** joggers, niños, hoodie oversize, buzo oversize y hoodies con cierre. Mientras tanto no salen en la tablet.
3. **Conteo de Sucursal:** ¿Jackeline lo hace del lunes 4 al miércoles 6 de enero? Necesita los stickers impresos en la Zebra. (propuesta: sí)
4. ~~QR en el sticker~~: resuelto el 1-ene, los imprime la Zebra y no llevan QR.
