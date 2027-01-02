# Mandi: CREAR UNA VENTA. Plan de trabajo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **ESTADO: APROBADO por Rodrigo el 1-ene-2027.** Código, migraciones, commits y push a `main`, por etapas. Cada etapa sube apagada para el público. Pagos, pedidos y mensajes reales: se acuerdan antes con él.

**Goal:** que el cliente compre solo en la tablet de la tienda, pague en ese momento y el pedido entre bien al CRM, con la hoja como imagen por WhatsApp.

**Architecture:** `/mandi` gana un modo tienda para el rol nuevo `AUTOSERVICIO`, con rutas propias en `/api/mandi/venta/*`. El navegador manda qué, talla y cantidad; el servidor calcula precios, aparta stock y crea el pedido retenido. Una sola función de la base (`crm.confirmar_venta_tienda`) registra el pago y libera el pedido, la llame quien la llame.

**Tech Stack:** Next.js 14.2 (app router), Supabase JS (schemas `crm` e `inbox`), Payphone, inbox MANDI (`/api/saliente`, `/api/consultas`), R2, html2canvas, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-30-mandi-crear-venta-design.md`

## Etapas, en simple

| Etapa | Qué queda funcionando | Tareas | Qué se prueba con Rodrigo |
|---|---|---|---|
| 0. Preparar | Diseño aprobado, rollo de stickers, conteo de Sucursal (con la tarea 3C lista), 6 plantillas enviadas a Meta | — | Aprueba textos de plantillas |
| 1. Base | Saldos con envío, permisos y pago único (nada visible), e inventario por sticker: «Llegó una prenda» en el CRM | 1 a 6, 3B y 3C | Que Nueva Venta y Despacho sigan igual; Jackeline registra una prenda |
| 2. Primera venta | «Llévatelo hoy» y «Modelos disponibles», con efectivo y transferencia; Loop y aviso a VIP | 7 a 11 | Una venta real en efectivo y una por transferencia |
| 3. De Una y tarjeta | Las cuatro formas de pago | 12 | Un pago De Una y uno con tarjeta |
| 4. Carrito abandonado | WhatsApp 1 hora después y retomar la compra | 13 | Un carrito con el celular de Rodrigo |
| 5. Personalizado | Diseñador, foto desde el celular, mascota a $30 | 14 a 16 | Un hoodie con foto y un bordado de mascota |

Cada etapa se sube apagada, se prueba en la tablet real y recién ahí se prende. Las pruebas con
pedidos, pagos o mensajes reales se acuerdan antes con Rodrigo.

**Para empezar la etapa 1** basta la aprobación. **Para abrir la etapa 2 al público** hacen falta
el conteo terminado y las plantillas aprobadas. **Para la tarea 14** hace falta confirmar el alcance de los $30.

## Global Constraints

- Siempre `main`. `git status -sb` antes de cada commit; `git add` por nombre, nunca `-A` ni `.`. Mensajes de commit en español.
- Repo PÚBLICO: sin claves, celulares, cuentas ni datos de clientes en código, pruebas, SQL o documentos.
- No tocar el tmux `brain` ni las rondas del inbox que corren en este servidor.
- Las variables de Vercel no se leen ni cambian sin que Rodrigo lo pida (`vercel env` bloqueado).
- Migraciones: archivo en `docs/sql/` y `apply_migration` en `piingkecjgoisnxccvaa`; empiezan con `set lock_timeout = '3s';`. Tablas nuevas: RLS activado, sin políticas. Funciones nuevas: `revoke` a `public, anon, authenticated` y `grant execute` a `service_role`.
- Un `lib/` con prueba usa imports relativos (`node --test` no entiende `@/`). Los `select` se arman con `array.join(',')`.
- Montos dentro de `lib/ventaTienda/` en **centavos enteros**; en la base, `numeric`.
- La respuesta de `POST /api/mandi` no pierde campos. La dirección sigue siendo `/mandi`.
- Mandi habla delante del cliente: nunca «atrasado» ni fechas vencidas. Español de Ecuador, con tuteo.
- Pedido siempre `MANDARINA`. Mensajes siempre desde el número de Mandarina.
- Textos exactos: «Llévatelo hoy» / «Está aquí en la tienda»; «Modelos disponibles» / «Elige del catálogo · listo en 3 días laborables»; «Personalizado» / «Con tu foto, logo o frase»; en datos, «Te escribiremos por WhatsApp sobre esta compra, también si la dejas a medias.».
- Precios: hoodie personalizado 20 / 18 (≥2) / 17 (≥6) / 16 (≥12) / 15 (≥24); buzo 18; camiseta oversize 15; normal 12; 2XL +2; mascota 30 con prenda. Envío 0 / 3 Quito / 5 resto, gratis si las prendas suman **más de** 50. Abono 50 % solo de lo que se hace.
- Sin promociones, sin bocetos, sin YAW, sin perfumes, billeteras ni accesorios de IND. La web no se toca.

## Review Focus

1. **Doble toque o dos pantallas en «Generar mi pedido»:** un solo pedido y un solo apartado de stock (tarea 5).
2. **El Loop y Rodrigo confirman a la vez, o Payphone avisa dos veces:** un pago, una factura, un aviso (tarea 5).
3. **Dos clientes por la última prenda, o Nueva Venta y la tablet a la vez:** gana uno; el otro lee «Ya no queda en esa talla» (tareas 3 y 3B).
4. **El cliente escribe mal su celular:** corrige desde la tablet sin crear otro pedido, y al número equivocado no le llega nada más (tarea 8).
5. **Se cae internet justo al confirmar:** al volver, la tablet recupera esa misma compra (tarea 9).

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `lib/ventaTienda/precios.js` | Aritmética pura: líneas, envío, abono |
| `lib/ventaTienda/estados.js` | Estados de la venta y qué transición vale; puro |
| `lib/ventaTienda/mensajes.js` | Textos y parámetros de los 6 WhatsApp; puro |
| `lib/ventaTienda/enviar.js` | Decide texto o plantilla y manda por el inbox |
| `lib/ventaTienda/crear.js` | De la compra al pedido retenido |
| `lib/ventaTienda/confirmar.js` | Llama a la función de la base y a lo que va después del pago |
| `lib/ventaTienda/carrito.js` | Cuándo una compra es carrito y si le toca mensaje; puro |
| `lib/db/ventasTienda.js` | Única puerta a `crm.ventas_tienda` |
| `lib/rutasAutoservicio.js` | Lista blanca del rol; puro |
| `app/api/mandi/venta/**` | Rutas de la tablet |
| `app/api/ventas-tienda/**` | Rutas de Jackeline, Rodrigo y el Loop |
| `components/mandi/**` | Pantallas de la tablet, una por paso |
| `app/dashboard/compras-tienda/page.js` | Lista de Jackeline en su celular |
| `app/compra/[clave]/page.js`, `app/foto/[clave]/page.js` | Páginas públicas: retomar y subir foto |

---

## Etapa 1. Base

### Tarea 1: Saldo con envío y pedidos de tienda sin pagar

**Files:** Create `docs/sql/2027-01-tienda-pedidos.sql`. Modify `lib/totalesPedido.js`, `lib/db/totales.js`, `lib/db/pagos.js` (`recalcPago`), `lib/db/pedidos.js` (`createPedido` y la lectura), `lib/hojasPedido.js` (`pagoDe`), `lib/seguimientoPublico.js` (`tieneSaldoPendiente`), `lib/mandi.js` (`tarjetaMandi`), `lib/db/seguimiento.js`, `lib/db/mandi.js`, `lib/db/impresion.js` y toda pantalla que reste `MONTO_TOTAL - MONTO_ABONADO`. Test: `tests/saldo-con-envio.test.js`.

**Interfaces — Produces:** columnas `pedidos.valor_envio numeric not null default 0` y `pedidos.tienda_sin_pagar boolean not null default false`; `calcularTotales(items, pagos, valorEnvio = 0)`; `createPedido({..., valorEnvio = 0, tiendaSinPagar = false})`; campos `VALOR_ENVIO` y `TIENDA_SIN_PAGAR` en el pedido leído.

- [ ] **1. Prueba que falla**
```js
test('el envío entra en el saldo, no en el total de prendas', () => {
  const t = calcularTotales([{ SUBTOTAL: 40 }], [{ MONTO: 23 }], 3)
  assert.deepEqual(t, { montoTotal: 40, montoAbonado: 23, montoPendiente: 20, estadoPago: 'ABONO' })
})
test('los pedidos de antes no cambian', () => {
  assert.equal(calcularTotales([{ SUBTOTAL: 40 }], [{ MONTO: 43 }]).montoPendiente, 0)
  assert.equal(pagoDe({ MONTO_TOTAL: '40', MONTO_ABONADO: '20', ESTADO_PAGO: 'ABONO' }).saldo, 20)
})
test('hoja, seguimiento y Mandi dan el mismo saldo', () => {
  assert.equal(pagoDe({ MONTO_TOTAL: '40', MONTO_ABONADO: '40', VALOR_ENVIO: '3', ESTADO_PAGO: 'ABONO' }).saldo, 3)
  assert.equal(tieneSaldoPendiente({ monto_total: 40, monto_abonado: 40, valor_envio: 3, estado_pago: 'ABONO' }), true)
})
```
- [ ] **2.** `node --test tests/saldo-con-envio.test.js` → FAIL.
- [ ] **3.** Migración: solo las dos columnas. Si el candado de 3 s falla, se reintenta; no se sube el tiempo.
- [ ] **4.** Cambiar los cálculos. Buscar los que falten con `grep -rnE "MONTO_TOTAL|monto_total" app lib components`: cada resta de total menos abono suma el envío; lo que solo muestra o reporta `monto_total` no se toca. `calcularTotales` recibe pagos ya filtrados con `cuentaComoAbono`, como hoy.
- [ ] **5.** `npm test` completo → sin fallas nuevas (ver en `docs/ESTADO-CRM.md` las dos que ya fallan por CRLF).
- [ ] **6.** Consulta de solo lectura antes y después: `select count(*), sum(monto_pendiente) from crm.pedidos` → iguales.
- [ ] **7.** Commit: «Saldo del pedido: el envío cuenta aparte de las prendas».

### Tarea 2: Precios de la compra

**Files:** Create `lib/ventaTienda/precios.js`. Test: `tests/venta-tienda-precios.test.js`.

**Interfaces — Produces:**
- `calcularCompra({ lineas, entrega }) → { lineas, prendasC, envioC, totalC, hoyC, hacerC, minimoC, unidades }`.
- Línea: `{ origen: 'SUCURSAL'|'CATALOGO'|'PERSONALIZADO', clave, talla, cantidad, precioC?, prenda?, color?, diseno? }`. `precioC` lo pone el servidor, nunca el navegador. Cada línea sale con `unitarioC` y `subtotalC`.
- `entrega`: `'RETIRO' | 'QUITO' | 'RESTO'`.
- `aPagarC(compra, modo)` con modo `'ABONO' | 'TODO'`.
- `validarCantidad(n) → entero de 1 a 50 | null` (`MAX_CANTIDAD` de `lib/checkoutTienda.js`).

- [ ] **1. Prueba que falla**
```js
const s = (c, q = 1) => ({ origen: 'SUCURSAL', clave: 's' + c, talla: 'L', cantidad: q, precioC: c })
const w = (c, q = 1) => ({ origen: 'CATALOGO', clave: 'w' + c, talla: 'M', cantidad: q, precioC: c })
test('abono: lo de hoy completo y la mitad de lo que se hace', () => {
  const k = calcularCompra({ lineas: [s(3500), w(2000)], entrega: 'RETIRO' })
  assert.deepEqual([k.totalC, k.minimoC], [5500, 4500])
})
test('envío: gratis solo en MÁS de $50 y completo en el primer pago', () => {
  assert.equal(calcularCompra({ lineas: [w(5000)], entrega: 'QUITO' }).envioC, 300)
  assert.equal(calcularCompra({ lineas: [w(5001)], entrega: 'RESTO' }).envioC, 0)
  assert.equal(calcularCompra({ lineas: [w(2000)], entrega: 'RESTO' }).minimoC, 1500)
})
test('si todo se lo lleva hoy no hay abono', () => {
  const k = calcularCompra({ lineas: [s(3500)], entrega: 'RETIRO' })
  assert.equal(aPagarC(k, 'ABONO'), k.totalC)
})
test('el medio centavo del abono se redondea hacia arriba', () => {
  assert.equal(calcularCompra({ lineas: [w(1999)], entrega: 'RETIRO' }).minimoC, 1000)
})
test('cantidades raras', () => {
  assert.deepEqual([0, -1, 1.5, 'x', 51, 50].map(validarCantidad), [null, null, null, null, null, 50])
})
```
- [ ] **2.** Correr → FAIL. **3.** Implementar. `PERSONALIZADO` lanza `Error('Personalizado llega en la etapa 5')` hasta la tarea 14. **4.** Correr → PASS.
- [ ] **5.** Commit: «Venta en tienda: precios, envío y abono».

### Tarea 3: Stock sin vender dos veces la última

**Files:** Create `docs/sql/2027-01-tienda-stock.sql`. Modify `lib/db/sucursal.js` (`ajustarStock`), `app/api/sucursal/route.js`, `app/dashboard/nuevo-pedido/page.js` (≈915), `app/dashboard/editar-pedido/[id]/page.js` (≈320). Test: `tests/stock-sucursal.test.js` y `docs/sql/pruebas/tienda-stock.sql`.

**Interfaces — Produces:** `crm.mover_stock(p_lineas jsonb, p_accion text, p_usuario text) returns jsonb`, con `p_lineas = [{"id","cantidad"}]` y acción `vender | despachar | cancelar`; `moverStock(lineas, accion, usuario) → { ok, faltan: [{ id, hay }] }`. `ajustarStock(id, accion, usuario, cantidad = 1)` conserva su firma y usa la misma función.

- [ ] **1.** Prueba en SQL, dentro de `begin … rollback` y con filas inventadas: stock 1, `vender` 1 → `ok`; otra vez → `ok:false`, `hay:0` y stock 0; dos líneas donde la segunda no alcanza → **ninguna** se mueve; `cancelar` 1 → stock 1 y `activo = true`; `despachar` nunca deja `reservado` bajo cero.
- [ ] **2.** Función: bloquea las filas con `for update` ordenadas por `id` (evita trabas cruzadas), revisa todas y recién ahí actualiza. Misma semántica que `ajustarStock` de hoy.
- [ ] **3.** Prueba de concurrencia: dos llamadas a la vez con `Promise.all` sobre una fila de prueba con stock 1 → exactamente un `ok`. Se crea y se borra una fila `PRUEBA-…` inactiva en la base real: **avisar a Rodrigo antes**.
- [ ] **4.** Nueva Venta y Editar mandan `cantidad` (hoy descuentan de a una aunque la línea diga 2). Sin stock, muestran el mensaje; el pedido ya creado no se toca.
- [ ] **5.** `npm test` y `npm run build` → bien. Commit: «Sucursal: el stock se aparta todo o nada».

### Tarea 3B: Un número de sticker por prenda (base)

Cambio de Rodrigo del 1-ene-2027. Reemplaza el stock por cantidad de la tarea 3, que ya está en producción y queda solo para las prendas sin sticker.

**Files:** Create `docs/sql/2027-01-inventario-sticker.sql`, `docs/sql/pruebas/inventario-sticker.sql`, `lib/sticker.js`, `lib/db/unidades.js`. Modify `docs/sql/pruebas/ventas-tienda.sql`, `lib/db/sucursal.js`, `lib/ventaTienda/confirmar.js`. Test: `tests/sticker.test.js`.

**Interfaces — Produces:**
- `crm.sucursal_unidades(numero int pk, sucursal_id text fk, estado 'DISPONIBLE'|'APARTADA'|'VENDIDA'|'BAJA', venta_id, pedido_id, item_id, creada_en, creada_por, cambiada_en)` y `crm.sucursal_movimientos` (solo se agrega: número, de, a, quién, pedido, motivo, cuándo). `sucursal.archivado_en`.
- `crm.registrar_unidades(p_sucursal, p_numeros int[], p_quien) → { ok, repetidos: [{ numero, nombre, talla, estado }] }`.
- `crm.mover_stock(p_lineas, p_accion, p_usuario, p_ref jsonb default null)`: la línea acepta `numeros: [147]`. Sin `numeros`, una prenda con stickers toma los disponibles más antiguos. Responde `numeros` por línea. Una prenda sin stickers sigue por cantidad.
- `crm.cambiar_unidad(p_de, p_a, p_quien)` (se entregó otra igual), `crm.corregir_numero(p_de, p_a, p_quien)` (solo disponible) y `crm.baja_unidad(p_numero, p_motivo, p_quien)`.
- `leerNumero(texto) → int | null`; `verNumero(147) → '0147'`.

- [ ] **1.** Pruebas SQL en el Postgres local, con `rollback`: registrar 3 números → stock 3; uno repetido → no entra ninguno y dice de qué prenda es; vender el 148 → stock 2 y ese número queda con su pedido; pedir el 148 otra vez → `ok:false`; sin número → sale el más antiguo; `BAJA` y `VENDIDA` no se vuelven a registrar; corregir un número vendido → error; prenda sin stickers → igual que hoy.
- [ ] **2.** `sucursal.stock`, `reservado` y `activo` de una prenda con stickers salen de contar sus números, con un trigger: CATÁLOGO, Nueva Venta y la tablet siguen leyendo las mismas columnas y no pueden discrepar. Escribirles el stock a mano da error.
- [ ] **3.** Trigger en `pedidos` (pasa a `CANCELADO`) y en `detalle_pedido` (`eliminado`): los números de ese pedido o prenda vuelven a `DISPONIBLE`, con bitácora. Así vale para todas las pantallas.
- [ ] **4.** `crear_venta_tienda` guarda los números apartados en la compra; `confirmar_venta_tienda` los pasa a `VENDIDA` con `pedido_id` e `item_id`.
- [ ] **5.** Carrera en el Postgres local: 8 compras a la vez por el mismo número → gana una.
- [ ] **6.** Migración en producción, pruebas y build. Commit: «Sucursal: un número de sticker por prenda».

### Tarea 3C: «Llegó una prenda», y el número en Nueva Venta, Editar y CATÁLOGO

**Files:** Create `components/catalogo/LlegoPrenda.js`, `app/api/sucursal/unidades/route.js` (GET `?numero=`, POST registrar, PATCH corregir, baja o cambiar). Modify `app/dashboard/catalogo/page.js`, `app/api/sucursal/route.js`, `components/pedido/PasoProductos.js`, `lib/itemSucursal.js`, `app/dashboard/nuevo-pedido/page.js`, `app/dashboard/editar-pedido/[id]/page.js`, `app/dashboard/pedido/[id]/page.js` y la hoja de despacho. Test: `tests/sticker-pantallas.test.js`.

- [ ] **1.** «Llegó una prenda» para celular: foto (cámara), número con teclado numérico, nombre, talla, precio y «Agregar otra igual». La foto se sube una vez. Un número repetido se avisa al salir del campo y otra vez al guardar.
- [ ] **2.** Mientras guarda no se puede tocar dos veces; si falla, no se pierde lo escrito.
- [ ] **3.** CATÁLOGO › Sucursal busca por número, nombre, talla o color; la ficha lista sus números con estado y pedido; ahí se suma otra igual, se corrige o se da de baja. La cantidad no se edita a mano en las que tienen sticker.
- [ ] **4.** Nueva Venta y Editar: el buscador de Sucursal acepta el número y agrega esa prenda exacta. Con número, la línea es de 1 y su cantidad no se cambia. El mismo número no entra dos veces.
- [ ] **5.** El pedido y su hoja de despacho muestran «Sticker 0147».
- [ ] **6.** Pasar por la lista blanca: Autoservicio no llega a `/api/sucursal/*`. Solo la responsable de la caja y ADMIN registran, corrigen o dan de baja.
- [ ] **7.** Commit: «Llegó una prenda: inventario por sticker en el CRM».

### Tarea 17: Imprimir stickers en la Zebra (agregada el 1-ene-2027)

**Files:** Create `docs/sql/2027-01-imprimir-stickers.sql` y su prueba, `lib/tiraStickers.js`, `lib/db/stickerTiras.js`, `app/api/sucursal/stickers/route.js`, `app/dashboard/stickers/page.js`. Modify `lib/sticker.js` (T-0001), `app/dashboard/catalogo/page.js`. Test: `tests/imprimir-stickers.test.js`.

- [x] **1.** Base: `reservar_stickers(clave, cuantos, quien)` todo o nada y repetible; `reimprimir_stickers(desde, hasta, quien)` solo lo anota. Carrera en Postgres local sin repetidos.
- [x] **2.** Pantalla, botón en CATÁLOGO y el número con T en todo el CRM y la tablet.
- [ ] **3.** Aplicar el SQL en producción.
- [ ] **4.** Rodrigo imprime una tira de 3 y confirma medida y columnas.

### Tarea 18: Sticker al editar una prenda que ya existe (agregada el 1-ene-2027)

**Files:** Create `components/catalogo/NumerosSticker.js`, `docs/sql/pruebas/sticker-al-editar.sql`. Modify `lib/sticker.js`, `lib/db/unidades.js`, `app/api/sucursal/unidades/route.js`, `app/dashboard/catalogo/page.js`, `components/catalogo/LlegoPrenda.js`. Test: `tests/sticker-al-editar.test.js`.

- [x] **1.** SQL: pasar a sticker con `reservado` viejo; anular, completar o devolver esos pedidos no falla ni mueve el conteo.
- [x] **2.** Editar: campos de número, aviso de cuántas quedan, confirmación si son menos y reintento sin repetir.
- [x] **3.** Lista: marca «Sin sticker» y botón para ver solo esas.

### Tarea 4: Usuario Autoservicio y sus permisos

**Files:** Create `lib/rutasAutoservicio.js`. Modify `middleware.js`, `lib/roles.js`, `app/mandi/page.js`, `app/api/mandi/route.js`, `app/api/auth/login/route.js`. Test: `tests/rutas-autoservicio.test.js`.

**Interfaces — Produces:** rol `'AUTOSERVICIO'` en `ROLES` y `ROL_LABEL`; `puedeAutoservicio(metodo, pathname) → boolean`; `usuarioTienda() → { ok, usuario } | { ok: false, status, error }`, que exige ese rol leído de la base.

- [ ] **1. Prueba que falla**
```js
test('solo entra a lo suyo', () => {
  for (const [m, p] of [['GET', '/mandi'], ['GET', '/api/mandi/venta/catalogo'], ['POST', '/api/mandi/venta'], ['POST', '/api/mandi/seguimiento']])
    assert.equal(puedeAutoservicio(m, p), true, p)
  for (const [m, p] of [['GET', '/api/clientes'], ['GET', '/api/pedidos'], ['POST', '/api/pagos'], ['POST', '/api/mandi'], ['GET', '/dashboard'], ['PATCH', '/api/sucursal'], ['GET', '/api/mandi/ventas'], ['POST', '/api/ventas-tienda/confirmar'], ['GET', '/api/mandi/venta/../../clientes']])
    assert.equal(puedeAutoservicio(m, p), false, p)
})
```
- [ ] **2.** Correr → FAIL. **3.** El middleware, con `sesion.rol === 'AUTOSERVICIO'` y ruta no permitida: 403 en `/api`, redirección a `/mandi` en páginas. La lista negra no existe: una ruta nueva nace cerrada.
- [ ] **4.** `POST /api/mandi/seguimiento` `{ numero, celular }` reutiliza `lib/seguimientoPublico.js` y `lib/db/seguimiento.js`, con su límite de intentos por número.
- [ ] **5.** El login de este rol va directo a `/mandi`. Con otros roles, Mandi se ve como hoy: comparar capturas antes y después a 500 y 900 px.
- [ ] **6.** El usuario se crea **después** de la aprobación, desde Usuarios, con nombre «Autoservicio», sin accesos a los inbox. La clave la pone Rodrigo; no se escribe en ningún archivo.
- [ ] **7.** Commit: «Rol AUTOSERVICIO: lista blanca de rutas».

### Tarea 5: La venta y su confirmación única

**Files:** Create `docs/sql/2027-01-ventas-tienda.sql`, `lib/ventaTienda/estados.js`, `lib/ventaTienda/crear.js`, `lib/ventaTienda/confirmar.js`, `lib/db/ventasTienda.js`. Test: `tests/venta-tienda-estados.test.js`, `docs/sql/pruebas/ventas-tienda.sql`.

**Interfaces — Consumes:** tareas 1 a 3; `decidirClienteWeb`, `crearPedidoConReintento`, `generatePedidoId`, `createPedido`, `createItem`, `fechaEntregaPedido`, `emitirFacturaDatil`, `notificarVenta`, `enviarPurchase`. **Produces:**
- Tabla `crm.ventas_tienda`: `id text pk` (20 caracteres al azar, `nuevoIdCheckout()`), `creada_en`, `actualizada_en`, `estado`, `forma`, `modo_pago`, `compra jsonb`, `cliente jsonb`, `entrega jsonb`, `factura bool`, `total_c int`, `esperado_c int`, `turno int`, `pedido_id text unique`, `pago_id uuid unique`, `link_id bigint`, `confirmada_en`, `confirmada_por`, `entregada_en`, `entregada_por`, `avisos jsonb default '{}'`, `hoja_enviada_en`, `carrito_desde`, `carrito_avisado_en`, `carrito_vence_en`, `retomada_de text`.
- Tabla `crm.tienda_ajustes(clave text pk, valor bool)`: `venta`, `transferencia`, `efectivo`, `deuna`, `tarjeta`, `carrito`, `personalizado`; todos nacen en `false`. Apagan una parte sin desplegar.
- Estados: `ESPERA_PAGO → PAGADA | CARRITO | CERRADA`; `CARRITO → RETOMADA | CERRADA`. `puedePasar(de, a) → boolean`.
- `crearVenta({ id, compra, cliente, entrega, forma, modo, factura }) → { venta, repetida }`; `crearPedidoDeVenta(venta) → pedidoId`.
- `crm.confirmar_venta_tienda(p_venta text, p_tipo text, p_monto numeric, p_vendedor_pago text, p_quien text, p_comprobante text, p_notas text, p_entrega date) returns jsonb` → `{ ok, repetida, pedido_id, pago_id }` o `{ ok:false, motivo:'NO_EXISTE'|'CANCELADA'|'MONTO'|'SIN_PEDIDO' }`.
- `confirmarVenta({ ventaId, tipo, montoC, quien, comprobante, notas }) → { ok, repetida, pedidoId, avisos }`.

- [ ] **1.** Pruebas puras: `puedePasar('ESPERA_PAGO','PAGADA')` true; `('CARRITO','PAGADA')`, `('CERRADA','PAGADA')` y `('PAGADA','CARRITO')` false.
- [ ] **2.** Pruebas SQL con `rollback`: confirmar dos veces → mismo `pago_id`, una fila en `pagos`, segunda con `repetida: true`; monto menor al esperado → `MONTO` y nada cambia; venta `CARRITO` → `CANCELADA`; mixta → `EN_FABRICA`; todo de hoy con retiro → `COMPLETADO`; todo de hoy con envío → `DESPACHO`; al confirmar, `tienda_sin_pagar = false`, `monto_pendiente` incluye el envío y el reservado de Sucursal baja.
- [ ] **3.** `crearVenta`: inserta la venta con el `id` que manda la tablet; si ya existe, devuelve esa. Aparta stock una sola vez; si falta, borra la venta y responde qué falta. Transferencia, De Una y tarjeta crean el pedido ahí mismo; efectivo recibe turno del día y su pedido nace al cobrar.
- [ ] **4.** `crearPedidoDeVenta`: `clave_envio = 'tienda-' + id`, `estadoPedido: 'PENDIENTE_FABRICA'`, `tiendaSinPagar: true`, vendedor = nombre del usuario Autoservicio, prendas de hoy con área `ENTREGA EN TIENDA`. No reutiliza `POST /api/pedidos`: esa ruta toma precios del cuerpo y avisa la venta antes del pago.
- [ ] **5.** La función de la base bloquea la venta y el pedido con `for update`, inserta el pago, recalcula, cambia el estado, fija la fecha de entrega (`p_entrega`, que viene de `fechaEntregaPedido()`) y cierra la venta, en una transacción.
- [ ] **6.** `confirmarVenta` después del pago y solo si `repetida` es falso: bitácora, factura si está marcada (por el total de las prendas), Telegram, Purchase como venta física. Cada uno en su propio `try`: si falla, `registrarEvento` y la venta sigue. Factura, Telegram y Purchase quedan marcados en `avisos` para poder reintentar el que faltó sin repetir los demás.
- [ ] **7.** `EFECTIVO`: `p_vendedor_pago` = `responsable_usuario_id` de la caja activa, para que entre en la CAJA de Jackeline. Los demás: el usuario Autoservicio.
- [ ] **8.** Commit: «Venta en tienda: pedido retenido y confirmación única».

### Tarea 6: Que lo no pagado no estorbe, y el tablero de Jackeline

**Files:** Modify `lib/db/despacho.js`, `lib/db/calendario.js`, `lib/db/tablero.js`, `lib/db/historial.js`, `app/api/inicio/tablero/route.js`, `lib/tablero.js` (`recortarTableroPropio`). Create `docs/sql/2027-01-tablero-autoservicio.sql`. Test: `tests/tienda-sin-pagar.test.js`, ampliar `tests/tablero*.test.js`.

**Interfaces — Produces:** `tablero_admin(..., p_vendedor_extra text default null)`; `recortarTableroPropio(tablero, vendedor, extra = null)`.

- [ ] **1.** Pruebas: el código de las tres bandejas contiene `.eq('tienda_sin_pagar', false)`; `recortarTableroPropio({ porVendedor: { A: { pedidos: 2, monto: 50 }, Autoservicio: { pedidos: 1, monto: 20 }, B: {} } }, 'A', 'Autoservicio')` devuelve solo `{ A: { pedidos: 3, monto: 70 } }`; sin `extra`, igual que hoy.
- [ ] **2.** Despacho, Calendario y Tablero filtran. Historial sí los muestra, con la etiqueta «Compra en tienda sin pagar».
- [ ] **3.** Migración: `drop function` de la firma vieja y `create` de la nueva en la misma transacción, para no dejar dos versiones que PostgREST no sepa elegir. `base` excluye `tienda_sin_pagar`; `ok_v` acepta `p_vendedor` o `p_vendedor_extra`. Lo mismo en `crm.resumen_inicio`: excluir los no pagados. Su definición no está en `docs/sql/`: se saca de la base con `pg_get_functiondef` y se guarda en la migración.
- [ ] **4.** La ruta pasa `extra = 'Autoservicio'` solo a quien es responsable de una caja activa (`cajaDeResponsable`). El tablero de ADMIN muestra Autoservicio como un vendedor más y el total no se duplica.
- [ ] **5.** Verificar con lectura que el tablero de ADMIN de un mes ya cerrado da los mismos números antes y después.
- [ ] **6.** Las vistas `rep_crm.ventas*` de AtiendeTodo Reportes copian la regla de venta: anotar el cambio en ese repo (`Desktop/atiendetodo-reportes`) y aplicarlo aparte, con su prueba `cuadre-crm`.
- [ ] **7.** Commit: «Compras de tienda sin pagar fuera de las bandejas; tablero de Jackeline con Autoservicio».

---

## Etapa 2. Primera venta

### Tarea 7: Rutas de la tablet

**Files:** Create `app/api/mandi/venta/catalogo/route.js` (GET), `cotizar/route.js` (POST), `route.js` (POST crear), `[id]/route.js` (GET estado, PATCH celular o forma), `lib/ventaTienda/entrada.js`. Test: `tests/venta-tienda-entrada.test.js`.

**Interfaces — Produces:** `leerCompra(body) → { lineas, entrega } | { error }`; `leerCliente(body, { factura }) → { cliente } | { errores }`; catálogo `{ hoy: [], modelos: [], ajustes }` con `{ clave, nombre, foto, precio, tallas: [{ talla, hay? }] }`. En `hoy` solo salen prendas con sticker, y `GET catalogo?numero=147` devuelve esa prenda si está disponible. La línea puede traer `numeros`; el servidor revisa que sean de esa prenda.

- [ ] **1.** Pruebas: un `precio` en el cuerpo se ignora; más de 30 líneas → error; cédula o RUC con las reglas de `cedulaEC`/`validarDatos`; celular con `celularEC`; correo obligatorio **solo** con factura; envío exige ciudad y dirección; el catálogo no trae prendas en $0 ni sin stock, ni accesorios, perfumes o billeteras de IND.
- [ ] **2.** El precio de «Modelos disponibles» se lee de Shopify al cotizar y otra vez al confirmar. Si cambió, 409 con el valor nuevo: «El precio cambió a $X. ¿Seguimos?».
- [ ] **3.** Topes: 5 compras sin pagar por celular al día y 30 por hora en la tablet, contadas en `ventas_tienda`. `[id]` responde solo a ventas creadas por esa sesión en las últimas 12 horas y sin cédula ni dirección.
- [ ] **4.** `npm test` → PASS. Commit: «Mandi: rutas de la compra en tienda».

### Tarea 8: WhatsApp al cliente y a Rodrigo

**Files:** Create `lib/ventaTienda/mensajes.js`, `lib/ventaTienda/enviar.js`, `app/api/cron/ventas-tienda/route.js`. Modify `middleware.js` (ruta pública del cron, con `CRON_SECRET`), `vercel.json` (`* * * * *`). Test: `tests/venta-tienda-mensajes.test.js`.

**Interfaces — Consumes:** `ultimoEntrante`, `ventanaAbierta`, `enviarPorInbox`, `pedirInbox`, `cuentasDe`. **Produces:** `mensaje(tipo, venta) → { texto, parametros }` con tipos `CUENTAS | DEUNA | TARJETA | HOJA | AVISO_VIP | RETOMAR`; `enviarVenta(tipo, venta, { imagen } = {}) → { ok, via, motivo }`; `avisarVip(venta, { quien }) → { ok, codigo, motivo }`.

- [ ] **1.** Pruebas: `CUENTAS` contiene «TIENDA», el número de pedido y el valor a pagar; `AVISO_VIP` se entiende solo: pedido, cliente, celular, prendas, valor, forma, link `/dashboard/pedido/<id>` y «¿Entró este pago?»; ningún texto dice «boceto» ni «atrasado»; las cuentas salen de `cuentasDe('MANDARINA')`, no escritas en la prueba.
- [ ] **2.** Con ventana abierta, texto o imagen; si no, la plantilla. Si la plantilla no está aprobada, `ok:false` con motivo, y la tablet dice qué hacer.
- [ ] **3.** `avisarVip` crea la tarjeta con `POST /api/consultas` `{ accion: 'abrir', tipo: 'PAGO', … }`, manda el mensaje y anota `enviada`. Una vez por venta, y otra solo pasados 10 minutos. El clon local de `wa-inbox-next` está atrasado: hacer `git pull` ahí antes de leer esa ruta. El celular de Rodrigo sale de configuración, no del código.
- [ ] **4.** Corregir el celular (`PATCH`) reenvía al nuevo y no vuelve a escribir al anterior. Prueba con el envío simulado.
- [ ] **5.** El cron, en cada pasada: activa el aviso a VIP si pasaron 5 minutos y nadie lo tocó, y reintenta hojas y avisos que fallaron, hasta 3 veces.
- [ ] **6. Fuera del repo, con el visto bueno de Rodrigo a los textos:** crear las 6 plantillas en Meta: `tienda_cuentas`, `tienda_deuna`, `tienda_tarjeta`, `tienda_hoja`, `tienda_aviso_pago`, `tienda_retomar`.
- [ ] **7.** Commit: «Venta en tienda: mensajes al cliente y aviso a Rodrigo».

### Tarea 9: Pantallas de la tablet

**Files:** Create `components/mandi/ModoTienda.js` y `Inicio.js`, `Elegir.js`, `Producto.js`, `Carrito.js`, `Datos.js`, `Pago.js`, `Espera.js`, `Seguimiento.js`; `lib/ventaTienda/reductor.js`. Modify `app/mandi/page.js` (solo elegir el modo). Test: `tests/venta-tienda-reductor.test.js`.

**Interfaces — Produces:** `reducir(estado, accion) → estado`, con `estadoInicial()`. La maqueta aprobada manda en orden, textos y tamaños.

- [ ] **1.** Pruebas del reductor: misma prenda, talla y diseño se junta en una línea; en «Llévatelo hoy» no pasa del stock contando lo que ya está en la compra, y el mismo número de sticker no entra dos veces; `reiniciar` deja todo igual a `estadoInicial()`, sin datos del cliente; cambiar la entrega o las cantidades borra la cotización.
- [ ] **2.** Pantallas. Botones de 48 px o más; etiquetas y foco visibles; sin desborde a 500, 800 y 1280 px.
- [ ] **3.** Reinicio: 3 minutos sin tocar, con aviso 30 segundos antes. No corre mientras se espera la foto del celular. Al reiniciar con celular válido y compra armada, avisa al servidor (carrito, tarea 13).
- [ ] **4.** El `id` de la compra se guarda en `sessionStorage` antes de confirmar. Si la respuesta no llega, la tablet consulta ese `id` y sigue donde iba. Probar cortando la red.
- [ ] **5.** Datos del cliente fuera de `localStorage`, del título y de la dirección; `autocomplete="off"`.
- [ ] **6.** Recorrido automático como el de la maqueta y revisión de capturas. `npm run build` y `tests/hooks-orden.test.js` → bien. Commit: «Mandi en modo tienda».

### Tarea 10: Lista de Jackeline, efectivo y hoja como imagen

**Files:** Create `app/dashboard/compras-tienda/page.js`, `app/api/ventas-tienda/route.js` (GET), `[id]/route.js` (POST `{ accion: 'cobrar'|'no-compro'|'entregado'|'avisar'|'a-efectivo'|'hoja' }`), `lib/ventaTienda/permisos.js`. Modify `lib/menu.js`, `app/dashboard/page.js`, `lib/generarPdf.js` (reutilizar la captura a JPG). Test: `tests/venta-tienda-permisos.test.js`.

**Interfaces — Produces:** `puedeAccion(usuario, accion, venta) → boolean`; `confirmarVenta` recibe siempre `quien` desde la sesión.

- [ ] **1.** Pruebas: la responsable de la caja puede `cobrar` solo si la forma es `EFECTIVO`; no puede confirmar transferencia, De Una ni tarjeta; ADMIN puede todo; Autoservicio, nada; `entregado` solo con la venta `PAGADA`; otro vendedor no entra.
- [ ] **2.** Lista para celular: turno, primer nombre, celular, prendas con su número de sticker, valor, forma, estado y botones. Al entregar puede cambiar el número si dio otra igual (`cambiar_unidad`). Se refresca cada 10 segundos con la pantalla visible.
- [ ] **3.** `a-efectivo` consulta antes si hay otro pago confirmado o un link pagado. `no-compro` libera el stock, cancela el pedido y pasa a `CARRITO` (o `CERRADA` si el carrito está apagado).
- [ ] **4.** Hoja: `HojaCliente` se captura en la tablet o en este celular, se sube y sale con `enviarVenta('HOJA')`. Si no hay pantalla abierta, queda pendiente y sale al abrir la lista. Se manda una vez. El celular de Jackeline sube con `subirFoto`; la tablet no puede usar esa ruta (403) y sube por `POST /api/mandi/venta/[id]/hoja`, solo para una venta `PAGADA` de su sesión.
- [ ] **5.** Aparece en los dos menús. Commit: «Compras de la tienda: lista, efectivo y hoja por WhatsApp».

### Tarea 11: El Loop confirma en la misma compra

**Files:** Create `app/api/ventas-tienda/confirmar/route.js`, `app/api/ventas-tienda/pendientes/route.js`. Modify `middleware.js`. Fuera del repo: `~/.claude/skills/ronda-inbox/SKILL.md` y `scripts/tienda.mjs`. Test: `tests/venta-tienda-loop.test.js`.

**Interfaces — Produces:** `GET pendientes?celular=` → `[{ id, pedidoId, esperado, forma, minutos }]`; `POST confirmar { ventaId, monto, comprobante, notas }`. Aceptan ADMIN con sesión o una clave propia, guardada en la base solo como sha256 (igual que `banco-consulta`). `CRM_API_TOKEN` no sirve aquí.

- [ ] **1.** Pruebas: sin clave → 401; con `CRM_API_TOKEN` → 401; monto distinto → 409 y nada cambia; repetir → 200 con `repetida: true`; un comprobante ya usado en otro pago → 409.
- [ ] **2.** Rutas sobre `confirmarVenta`.
- [ ] **3.** Skill: respaldo con fecha y **solo insertar líneas**. Con comprobante, buscar compras de tienda por celular o número; si hay varias, preguntar cuál; `validar.js` todo bien y no repetido → `tienda.mjs confirmar`; nunca crear otro pedido. Con compras de tienda sin pagar, la ronda pasa cada 60 s. La regla de las ventas que Jackeline registra en la noche queda para lo que no pasa por Mandi.
- [ ] **4.** El cambio del skill se muestra a Rodrigo antes de guardarlo, y se hace entre rondas, sin tocar el tmux `brain`.
- [ ] **5.** Commit (solo el repo): «El Loop confirma la compra de la tienda».

**Cierre de la etapa 2, acordado con Rodrigo:** en la tablet real, una venta en efectivo y una transferencia de valor bajo; revisar pedido, stock, caja, factura, tablero, WhatsApp y Telegram. Luego se decide si se anulan. Recién ahí `venta`, `efectivo` y `transferencia` pasan a `true`.

---

## Etapa 3. De Una y tarjeta

### Tarea 12: Las otras dos formas

**Files:** Modify `lib/ventaTienda/crear.js`, `components/mandi/Espera.js`, `app/api/mandi/venta/[id]/route.js`, `app/api/cron/ventas-tienda/route.js`, `lib/db/linksPago.js`. Test: `tests/venta-tienda-tarjeta.test.js`.

**Interfaces — Consumes:** `crearLinkPayphone({ monto, telefono, storeId, reference })`, `consultarLink`, `crearLinkPago`, `actualizarEstadoLink`. **Produces:** `revisarTarjeta(venta) → 'PAGADO' | 'PENDIENTE' | 'RECHAZADO'`.

- [ ] **1.** Pruebas con Payphone simulado: pagado por el valor exacto → confirma una vez aunque pantalla y cron lleguen juntos; pagado por otro valor → no confirma y avisa a VIP; pagado después de «No compró» → el pedido no revive y avisa a VIP; Payphone caído → sigue pendiente.
- [ ] **2.** De Una: QR fijo en la tablet y por WhatsApp, con el valor grande al lado porque el QR no lo trae. Se registra como `TRANSFERENCIA` con «De Una» en la nota. La imagen del QR no va al repo.
- [ ] **3.** Tarjeta: link a nombre de Mandarina; consulta cada 10 segundos con pantalla abierta y cada minuto en el cron, durante `HORAS_VIGENCIA`. Al cambiar de forma o tocar «No compró» se consulta una última vez.
- [ ] **4.** El pago se registra como `LINK_PAGO` en estado `PAGADO`; nunca se crea uno pendiente.
- [ ] **5.** Commit: «Venta en tienda: De Una y tarjeta». Prueba real de las dos, acordada, y se prenden.

---

## Etapa 4. Carrito abandonado

### Tarea 13: Guardar, avisar una vez y retomar

**Files:** Create `lib/ventaTienda/carrito.js`, `app/compra/[clave]/page.js`, `app/api/publico/compra/[clave]/route.js`. Modify `app/api/cron/ventas-tienda/route.js`, `middleware.js`, `components/mandi/ModoTienda.js`, `app/dashboard/compras-tienda/page.js`. Test: `tests/venta-tienda-carrito.test.js`.

**Interfaces — Produces:** `horaDeAviso(carritoDesde) → Date`; `tocaAvisar(venta, { ahora, comproDespues, conversando, noEscribir, avisadoHace7Dias }) → boolean`; `retomar(ventaId, { desde: 'CELULAR'|'TIENDA' }) → { compra, cambios }`.

- [ ] **1. Prueba que falla** (horas de Ecuador)
```js
test('1 hora después, y de noche espera a las 9:00', () => {
  assert.equal(horaDeAviso(ec('2027-01-11 15:00')).getTime(), ec('2027-01-11 16:00').getTime())
  assert.equal(horaDeAviso(ec('2027-01-11 19:30')).getTime(), ec('2027-01-12 09:00').getTime())
})
test('un solo mensaje, y ninguno si no toca', () => {
  const si = { ahora: ec('2027-01-11 16:01'), comproDespues: false, conversando: false, noEscribir: false, avisadoHace7Dias: false }
  const v = { estado: 'CARRITO', carrito_desde: ec('2027-01-11 15:00'), carrito_avisado_en: null }
  assert.equal(tocaAvisar(v, si), true)
  for (const k of ['comproDespues', 'conversando', 'noEscribir', 'avisadoHace7Dias']) assert.equal(tocaAvisar(v, { ...si, [k]: true }), false, k)
  assert.equal(tocaAvisar({ ...v, carrito_avisado_en: ec('2027-01-11 16:00') }, si), false)
})
```
- [ ] **2.** Pasa a carrito con celular válido: «No compró», reinicio de la tablet después de los datos, o las 20:00 sin pago ni comprobante en revisión. Siempre libera el stock.
- [ ] **3.** El envío se reserva con un `update … where carrito_avisado_en is null` antes de mandar. Además, nota INTERNA en el chat con `avisarPedidoEnInbox`; nunca `ENTRANTE`.
- [ ] **4.** La página pública abre con la clave al azar durante 7 días; muestra prendas y total, sin cédula, dirección ni celular. Vencida o ya pagada, lo dice. Límite por IP con `revisarLimite`.
- [ ] **5.** Al retomar se cotiza otra vez y se dicen los cambios antes de pagar. Confirmar crea una venta y un pedido nuevos con `retomada_de`; el candado `CARRITO → RETOMADA` impide pagarla dos veces. Desde el celular no hay efectivo.
- [ ] **6.** Jackeline busca el carrito por celular y lo abre en la tablet con un código de un solo uso.
- [ ] **7.** Commit: «Venta en tienda: carrito abandonado». Prueba con el celular de Rodrigo y se prende.

---

## Etapa 5. Personalizado

### Tarea 14: Precio del personalizado

**Files:** Create `lib/ventaTienda/personalizado.js`. Modify `lib/ventaTienda/precios.js`. Test: `tests/venta-tienda-personalizado.test.js`.

**Interfaces — Produces:** `precioPersonalizado({ prenda, talla, diseno, iguales }) → { unitarioC, detalle } | { error }`; `diseno = [{ vista: 'frente'|'espalda'|'derecha'|'izquierda', tecnica: 'estampado'|'bordado', tipo: 'imagen'|'texto', cm, mascota }]`; `claveDiseno({ prenda, color, diseno, huella })`. La tabla `PRENDAS` es el único sitio con los precios y de ahí sale qué ofrece la tablet. Las prendas usan las claves del diseñador: `hoodie-regular` $20, `buzo-regular` $18, `camiseta` (oversize) $15, `camiseta-normal` $12. Ojo: `hoodie` a secas es el oversize de IND y aquí no se vende. Confirmar esa equivalencia contra Personaliza de Mandarina en vivo.

- [ ] **0. Antes de empezar:** Rodrigo confirma el alcance de los $30. Los casos marcados (P) usan la propuesta.
- [ ] **1. Prueba que falla**
```js
const est = (cm, vista = 'frente') => ({ vista, tecnica: 'estampado', tipo: 'imagen', cm })
const bor = (cm, x = {}) => ({ vista: 'frente', tecnica: 'bordado', tipo: 'imagen', cm, ...x })
const p = (prenda, diseno, talla = 'M', iguales = 1) => precioPersonalizado({ prenda, talla, diseno, iguales }).unitarioC
test('hoodie por cantidad', () => {
  assert.deepEqual([1, 2, 5, 6, 11, 12, 23, 24].map((n) => p('hoodie-regular', [est(20)], 'M', n)), [2000, 1800, 1800, 1700, 1700, 1600, 1600, 1500])
})
test('estampados: el primero de regalo; el grande paga la diferencia', () => {
  assert.equal(p('hoodie-regular', [est(20), est(42, 'espalda')]), 2600)
  assert.equal(p('hoodie-regular', [est(42, 'espalda')]), 2200)
})
test('bordados de tabla y 2XL', () => {
  assert.equal(p('hoodie-regular', [bor(15)]), 3000)
  assert.equal(p('hoodie-regular', [bor(5, { tipo: 'texto' })], '2XL'), 2700)
})
test('mascota $30 con la prenda incluida', () => {
  assert.equal(p('hoodie-regular', [bor(15, { mascota: true })]), 3000)
  assert.equal(p('camiseta-normal', [bor(15, { mascota: true })]), 3000)            // (P) las 4 prendas
  assert.equal(p('hoodie-regular', [bor(15, { mascota: true })], 'M', 12), 3000)            // (P) no baja por cantidad
  assert.equal(p('hoodie-regular', [bor(25, { mascota: true })], '2XL'), 4000)              // (P) 30 + 8 + 2
})
test('medidas imposibles', () => {
  assert.ok(precioPersonalizado({ prenda: 'hoodie-regular', talla: 'M', iguales: 1, diseno: [bor(31)] }).error)
  assert.ok(precioPersonalizado({ prenda: 'jogger', talla: 'M', iguales: 1, diseno: [] }).error)
})
```
- [ ] **2.** Tabla: estampado 10/20/29/42/50/60 cm = 2/3/4/6/8/10; bordado 8/15/25/30 cm = 6/10/18/28; texto bordado hasta 10 cm = 5. Compararla con la de Personaliza de Mandarina en vivo antes de usarla; si difieren, manda la de Mandarina y se avisa.
- [ ] **3.** Regalo igual que `calcular()` de `public/disenador/disenador.js`: el estampado de hasta 29 cm más caro; si no hay, el mayor paga su precio menos 4.
- [ ] **4.** Hoodies iguales = misma `claveDiseno`, sumando tallas; los de mascota no suman (P).
- [ ] **5.** Correr → PASS. Commit: «Venta en tienda: precio del personalizado».

### Tarea 15: Foto desde el celular del cliente

**Files:** Create `docs/sql/2027-01-fotos-tienda.sql`, `app/foto/[clave]/page.js`, `app/api/publico/foto/[clave]/route.js`, `app/api/mandi/venta/foto/route.js`. Modify `middleware.js`, `app/api/cron/ventas-tienda/route.js`. Test: `tests/foto-tienda.test.js`.

**Interfaces — Produces:** tabla `crm.fotos_tienda(clave, creada_en, vence_en, archivos jsonb, venta_id)`; `POST` tablet → `{ clave, url }`; `GET` tablet → `{ archivos }`; `validarFoto({ tipo, bytes, cabecera }) → { ok } | { error }`.

- [ ] **1.** Pruebas: vencida a los 10 minutos → 410; sexta foto → 400; un archivo que dice JPG y no lo es → 400; más de 15 MB → 400; clave inventada → 404 sin pistas; la respuesta pública no trae datos de la compra.
- [ ] **2.** Subida directa a R2 con `urlSubida` bajo `tienda-temporal/<clave>/` (Vercel corta los cuerpos de más de 4,5 MB). El celular reduce la foto y convierte HEIC a JPG; si no puede, dice «Prueba con una captura de esa foto».
- [ ] **3.** El cron borra lo no comprado a las 24 horas, solo dentro de `tienda-temporal/`.
- [ ] **4.** Commit: «Foto del cliente desde su celular». Probar en un Android y un iPhone reales.

### Tarea 16: Diseñador en la tablet

**Files:** Create `components/mandi/Personalizado.js`. Modify `public/disenador/puente.js` y `puente.css` (nunca `disenador.js`), `components/pedido/DisenadorPrenda.js` (sacar lo común), `lib/ventaTienda/crear.js`. Test: `tests/disenador-puente.test.js`.

**Interfaces — Consumes:** tareas 14 y 15. **Produces:** con `?modo=cliente`, `recoger()` agrega `diseno`, `prenda` y `huella` a lo que ya devuelve; acepta `{ crm: 'imagenes', archivos }` para poner las fotos.

- [ ] **1.** Pruebas: sin `modo=cliente` el mensaje «usar» conserva todos sus campos de hoy; con el modo, las prendas sin precio no se pueden elegir y una familia sin ninguna con precio no sale; al poner un precio en la tabla, aparece sola; solo acepta mensajes del mismo origen.
- [ ] **2.** Es el diseñador de Nueva Venta sin rediseñar y sin biblioteca. Solo se agrega «Subir una foto de mi celular» junto a «Sube tu imagen» y, al tocar «Usar este diseño», el paso de talla y cantidad con botones grandes. El precio lo muestra Mandi desde `cotizar`, no el diseñador.
- [ ] **3.** Al bordar una imagen: «Bordado de mascota o foto · $30 con la prenda incluida». Si `revisarBordado` avisa que es una foto, ofrece esa opción o el estampado. Texto y logos usan la tabla.
- [ ] **4.** Antes de agregar: «La hacemos como la ves aquí. Revisa bien el diseño, el color y la talla antes de pagar.» Se guardan la imagen final y los originales, y llegan al taller como en Nueva Venta (área, detalle, archivos fijados). La tablet sube por `POST /api/mandi/venta/diseno`, que firma la subida; las rutas de Nueva Venta le responden 403.
- [ ] **5.** Nueva Venta sigue igual: recorrido completo de su diseñador antes y después.
- [ ] **6.** Commit: «Mandi: personalizado en la tablet». Prueba real de un hoodie con foto y uno de mascota, y se prende.

## Al terminar cada etapa

- [ ] `npm test` y `npm run build`; comprobar que el despliegue de producción es el del commit y que las rutas nuevas responden.
- [ ] Revisar `crm.eventos_sistema` al día siguiente.
- [ ] Actualizar `docs/ESTADO-CRM.md` con lo que quedó, lo apagado y lo pendiente.
- [ ] Para volver atrás sin desplegar: poner en `false` la clave de `crm.tienda_ajustes`. Las compras ya creadas se siguen cobrando desde la lista de Jackeline.
