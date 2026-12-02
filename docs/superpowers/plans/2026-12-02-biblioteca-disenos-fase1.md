# Biblioteca de diseños — Fase 1: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Lee también la skill `crm-mandarina` antes de tocar nada.

**Goal:** Que cada prenda en Producción muestre su archivo de diseño para descargar (o lo reciba de un gesto), que todo archivo subido quede en una biblioteca consultable, y que el vendedor vuelva a poder adjuntar el archivo al armar el pedido.

**Architecture:** Los archivos viven en un bucket de Cloudflare R2 (`crm-disenos`) con clave inmutable por huella (`disenos/<md5>.<ext>`); el navegador sube directo con URL firmada y el servidor confirma con un HEAD a R2 (ETag = MD5) antes de escribir en la base. Cuatro tablas nuevas en el schema `crm` enlazan diseño ↔ archivo ↔ prenda/área. La lógica pura (nombres, estados del bloque, agrupación, permisos) vive en `lib/disenos.js` con pruebas `node --test`; Supabase solo en `lib/db/disenos.js`.

**Tech Stack:** Next.js 14 (app router), Supabase schema `crm` (`service_role`), Cloudflare R2 vía `aws4fetch`, `spark-md5` en el navegador, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-01-biblioteca-disenos-design.md` (aprobado por Rodrigo el 1-dic-2026). Esta es la **fase 1** del §9; fases 2 (elegir diseño en Nuevo pedido, etiquetas IA, carga inicial) y 3 (buscar por foto, publicar en tienda) van en planes aparte.

## Global Constraints

- Siempre en `main`. **Nunca `git add -A` ni `git add .`**: agregar archivos por nombre. Commits en español con tuteo.
- Todo `select` se arma con `array.join(',')`, nunca concatenando plantillas (`tests/select-no-se-rompe-en-el-build.test.js`).
- Toda lectura de una tabla que puede pasar de 1000 filas lleva tope explícito o paginación; listas de ids en `.in()` en lotes de **200**.
- Cliente Supabase solo por `getSupabase()` de `lib/supabase.js` (ya trae `cache: 'no-store'`).
- Identidad SOLO de la cookie: `usuarioDeSesion()` / `requireAdmin()` de `lib/auth.js`. Ninguna ruta lee `rol`, `usuario` o `vendedor` del cuerpo o de la URL para decidir permisos.
- Áreas de `detalle_pedido.area` son combinaciones (`ESTAMPADO + BORDADO`): separar por `+`/`,` como `parseSubestadoP`; en SQL `ilike`, nunca `.eq()`.
- Pastillas y formatos de archivo a **11 px mínimo**; texto con contraste ≥ 4,5:1 sobre el tema oscuro. Todo `<input>` lleva clase `.input`.
- Antes de descargar se ve **el peso** del archivo. En el celular el texto dice **«Toca para subir»** (no «arrastra»).
- `detalle_pedido.archivo_diseno` guarda la ruta del CRM `/api/disenos/archivo/<archivoId>`, nunca una URL firmada ni la clave de R2.
- Bordado: botón **«Descargar para USB»** con nombre corto `[A-Z0-9]{1,8}.<EXT>` sin espacios ni tildes.
- Nada se borra de R2: borrar = marcar en la base. (R2 no tiene versionado de objetos: la clave por MD5 hace los objetos inmutables, que cumple el mismo fin del §12-bis.6.)
- Nada de cracks ni instaladores: la subida rechaza `.exe`, `.msi`, `.bat`, `.cmd`, `.dll`.
- `registrarEvento(...)` siempre con `await`.

## Review Focus

1. **Subida de 140 MB desde el celular con la red que se corta**: el bloque muestra error con «Reintentar» y la prenda NO queda enlazada a un archivo que no llegó (se enlaza solo tras el HEAD que confirma tamaño y MD5) → prueba en Task 4 (`confirmar rechaza ETag distinto`).
2. **El mismo archivo subido dos veces** (otra prenda u otro pedido): no se sube de nuevo, se reutiliza el existente → prueba en Task 4 (`subida con md5 existente devuelve existe:true`).
3. **Prenda `ESTAMPADO + BORDADO`**: dos bloques independientes; el bordador solo ve y baja el de BORDADO → prueba en Task 2 (`bloquesVisibles filtra por área del usuario`).
4. **Pedido de 38 prendas iguales sin diseño**: un solo bloque «aplica a 38 prendas»; un archivo soltado se fija en las 38 → prueba en Task 2 (`prendasQueCubre agrupa mismo producto y área`).
5. **El diseño cambió después de que la prenda llegó a Listo**: Descargar baja el archivo FIJADO en esa prenda, no el más nuevo del diseño → prueba en Task 3 (`archivoDeDescarga usa el fijado`).

---

### Task 1: Bucket R2, variables y migración SQL

**Files:**
- Create: `docs/sql/2026-12-02-biblioteca-disenos.sql`
- Create: `lib/r2.js`
- Modify: `package.json` (dependencias `aws4fetch`, `spark-md5`)
- Test: `tests/r2-config.test.js`

**Interfaces:**
- Produces: `lib/r2.js` → `urlSubida(key: string, segundos=900): Promise<string>`, `urlDescarga(key: string, {descargarComo: string, segundos=300}): Promise<string>`, `cabecera(key: string): Promise<{existe: boolean, bytes: number, etag: string}>` (etag sin comillas, minúsculas). Bucket = `process.env.R2_BUCKET_DISENOS`.
- Produces tablas (schema `crm`, RLS activado sin políticas = solo `service_role`, igual que el resto):
  - `disenos(id bigint identity pk, diseno_base_id bigint null references crm.disenos, nombre text not null, area text null, origen text not null default 'cliente' check in ('propio','personaje','cliente','marca','tercero'), origen_confirmado_por text null, origen_confirmado_en timestamptz null, archivo_aprobado_id bigint null, muestra_url text null, creado_por text, creado_en timestamptz default now(), eliminado boolean default false)`
  - `diseno_archivos(id bigint identity pk, diseno_id bigint not null references crm.disenos, r2_key text not null, nombre_original text not null, ext text not null, bytes bigint not null, md5 text not null unique, version int not null default 1, estado text not null default 'sin_aprobar' check in ('sin_aprobar','aprobada'), subido_por text, subido_en timestamptz default now(), item_id_origen text null, eliminado boolean default false)`
  - `prenda_diseno(item_id text not null, area text not null, pedido_id text not null, archivo_id bigint not null references crm.diseno_archivos, lleva_cambios boolean not null default false, origen_eleccion text not null check in ('catalogo','vendedor','sugerencia','taller'), fijado_por text, fijado_en timestamptz default now(), primary key (item_id, area))` + índice en `pedido_id` y en `archivo_id`.
  - `descargas_diseno(id bigint identity pk, archivo_id bigint not null references crm.diseno_archivos, usuario_id text not null, item_id text null, usb boolean default false, en timestamptz default now())`
  - Índices `pg_trgm` GIN sobre `disenos.nombre` y `diseno_archivos.nombre_original` (extensión `pg_trgm` ya existe; comprobar con `list_extensions`).

- [ ] **Step 1: Crear el bucket y su CORS** (cuenta Cloudflare de `ind-vectores`): `npx wrangler r2 bucket create crm-disenos`; CORS que permita `PUT` y `GET` desde `https://crm.apps.mandarinaec.com` y `http://localhost:3000` con cabecera `Content-Type`. Si wrangler no tiene sesión, pedir a Rodrigo `! npx wrangler login`.
- [ ] **Step 2: Variables en Vercel `mandarina-pro-sales` (Production)**: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` (las mismas de `ind-vectores` si el token es de toda la cuenta; si no, token nuevo con permiso Object Read & Write sobre `crm-disenos`), `R2_BUCKET_DISENOS=crm-disenos`. ☠️ Escribirlas sin BOM (memoria `vercel-env-bom-powershell`).
- [ ] **Step 3: Escribir la migración** en `docs/sql/2026-12-02-biblioteca-disenos.sql` (solo aditiva, `create ... if not exists`) y aplicarla con el MCP de Supabase `apply_migration` (proyecto `piingkecjgoisnxccvaa`, nombre `crm_2026_12_02_biblioteca_disenos`). Verificar con `list_tables` que existen las 4 tablas.
- [ ] **Step 4: Escribir la prueba** `tests/r2-config.test.js`: lee `lib/r2.js` como texto y comprueba que usa `R2_BUCKET_DISENOS`, que `cabecera` quita comillas del ETag y que no exporta ninguna función de borrar (`/export (async )?function (borrar|eliminar|delete)/` no aparece).
- [ ] **Step 5: `npm i aws4fetch spark-md5`** y escribir `lib/r2.js` tomando como base `C:\Users\RodrigoWork\Desktop\ind-vectores\lib\r2.js` (mismo `prefirmar`), con `process.env` en vez de `env()` y `cabecera` como `HEAD` firmado.
- [ ] **Step 6: `npm test`** → todo PASS.
- [ ] **Step 7: Commit** `git add docs/sql/2026-12-02-biblioteca-disenos.sql lib/r2.js package.json package-lock.json tests/r2-config.test.js` → `feat(biblioteca): bucket R2 y tablas de diseños`.

### Task 2: Lógica pura de la biblioteca (`lib/disenos.js`)

**Files:**
- Create: `lib/disenos.js`
- Test: `tests/disenos.test.js`

**Interfaces:**
- Produces:
  - `extDe(nombre: string): string` → minúsculas sin punto; `''` si no tiene.
  - `EXT_PROHIBIDAS = ['exe','msi','bat','cmd','dll']`
  - `areasDe(areaPrenda: string): string[]` → `['ESTAMPADO','BORDADO']` desde `'ESTAMPADO + BORDADO'` (solo las de `AREAS_BASE` de `lib/areas-usuario.js`).
  - `claveR2(md5: string, ext: string): string` → `disenos/<md5>.<ext>`
  - `nombreDescarga({ itemId, producto, version, ext }): string` → `"<itemId> <PRODUCTO> v<n>.<ext>"`, sin `\/:*?"<>|`, máx. 120 caracteres.
  - `nombreUsb({ pedidoId, itemId, ext }): string` → `'P' + últimos 7 dígitos de (número del pedido + sufijo del ítem)` + `.` + EXT en mayúsculas. `('MAN-AND-7028','MAN-AND-7028-02','dst') → 'P702802.DST'`.
  - `estadoBloque({ archivoId, llevaCambios, origenEleccion }): 'listo'|'cambios'|'sin'` → sin archivo = `'sin'`; `llevaCambios` o `origenEleccion==='sugerencia'` = `'cambios'`; si no, `'listo'`.
  - `bloquesDePedido(items, vinculos): Bloque[]` donde `items = [{ITEM_ID, PEDIDO_ID, PRODUCTO_NOMBRE, AREA}]`, `vinculos = [{item_id, area, archivo_id, lleva_cambios, origen_eleccion, archivo:{nombre_original, bytes, ext, version}, diseno:{id, nombre}}]`, y `Bloque = { clave, pedidoId, area, estado, archivoId|null, itemIds: string[], archivo|null, diseno|null }`. Agrupa por `(pedido, área, archivo_id)`; las prendas sin vínculo se agrupan por `(pedido, área, PRODUCTO_NOMBRE normalizado)`.
  - `prendasQueCubre(itemsDelPedido, itemId, area): string[]` → todas las del mismo pedido con el mismo producto normalizado (mayúsculas, sin tildes, espacios colapsados), que tengan esa área y no tengan vínculo en esa área.
  - `bloquesVisibles(bloques, usuario): Bloque[]` → ADMIN y CORTE ven todo; DISEÑO solo las áreas de `usuario.areas` (vacío = nada, igual que `itemEsDeUsuario`).
  - `puedeFijarDiseno(usuario, area, { esDuenoPedido = false }): boolean` → ADMIN sí; DISEÑO si el área está en sus áreas o tiene `TODAS`; VENDEDOR/VENDEDOR_YAW o acceso `VENTAS` solo si `esDuenoPedido`; CORTE y DESPACHO no.
  - `archivoDeDescarga(vinculo): number` → siempre `vinculo.archivo_id` (el fijado), nunca `diseno.archivo_aprobado_id`.
  - `veredictoSubida({ md5, bytes, cabecera }): 'ok'|'no_llego'` → `'ok'` solo si `cabecera.existe && cabecera.bytes === bytes && cabecera.etag === md5` (sus pruebas van en Task 4).

- [ ] **Step 1: Escribir las pruebas** en `tests/disenos.test.js` (importar con ruta relativa `../lib/disenos.js`), una por función, con estos casos exactos:
  - `nombreUsb({pedidoId:'MAN-AND-7028', itemId:'MAN-AND-7028-02', ext:'dst'}) === 'P702802.DST'`; resultado cumple `/^[A-Z0-9]{1,8}\.[A-Z0-9]+$/` también con `itemId` `'IND-JAC-12345-11'`.
  - `nombreDescarga({itemId:'MAN-AND-7028-02', producto:'Hoodie: Doom/Ugly', version:2, ext:'pes'}) === 'MAN-AND-7028-02 HOODIE DOOMUGLY v2.pes'`.
  - `estadoBloque({archivoId:null}) === 'sin'`; `({archivoId:5, llevaCambios:true}) === 'cambios'`; `({archivoId:5, origenEleccion:'sugerencia'}) === 'cambios'`; `({archivoId:5}) === 'listo'`.
  - `prendasQueCubre`: 38 ítems `CHAQUETA COLEGIO` área `BORDADO` + 1 `HOODIE` → al soltar en una chaqueta devuelve las 38; una chaqueta que ya tiene vínculo en BORDADO no entra.
  - `bloquesDePedido`: un ítem `ESTAMPADO + BORDADO` sin vínculos da 2 bloques `sin`; con vínculo solo en BORDADO da uno `listo` (BORDADO) y uno `sin` (ESTAMPADO).
  - `bloquesVisibles`: usuario `{rol:'DISEÑO', areas:['BORDADO']}` sobre los 2 bloques anteriores ve solo el de BORDADO; `{rol:'DISEÑO', areas:[]}` no ve ninguno.
  - `puedeFijarDiseno({rol:'CORTE'}, 'BORDADO') === false`; `({rol:'VENDEDOR'}, 'BORDADO', {esDuenoPedido:false}) === false`.
  - `archivoDeDescarga({archivo_id:7, diseno:{archivo_aprobado_id:9}}) === 7`.
- [ ] **Step 2: `node --test tests/disenos.test.js`** → FAIL (módulo no existe).
- [ ] **Step 3: Implementar `lib/disenos.js`** con las firmas de arriba. Sin imports de React ni Supabase.
- [ ] **Step 4: `node --test tests/disenos.test.js`** → PASS.
- [ ] **Step 5: Commit** `git add lib/disenos.js tests/disenos.test.js` → `feat(biblioteca): reglas de nombres, bloques y permisos`.

### Task 3: Repositorio `lib/db/disenos.js`

**Files:**
- Create: `lib/db/disenos.js`
- Test: `tests/db-disenos-lecturas.test.js`

**Interfaces:**
- Consumes: `getSupabase()`; `claveR2`, `archivoDeDescarga` de Task 2.
- Produces (todas lanzan `Error` con el mensaje de Supabase si falla):
  - `archivoPorMd5(md5): Promise<Archivo|null>`
  - `archivoPorId(id): Promise<Archivo & {diseno}|null>`
  - `crearArchivo({ md5, bytes, ext, nombreOriginal, usuarioId, itemIdOrigen, baseArchivoId, nombreDiseno, muestraUrl }): Promise<Archivo>` → si `baseArchivoId` viene, crea un diseño **variante** (`diseno_base_id` = diseño del base) con `version` = base.version + 1; si no, diseño nuevo con `origen='cliente'`.
  - `fijarEnPrendas({ itemIds, area, pedidoId, archivoId, origenEleccion, llevaCambios=false, usuarioId }): Promise<void>` → upsert en `prenda_diseno` por `(item_id, area)` y `update detalle_pedido set archivo_diseno='/api/disenos/archivo/<archivoId>' where item_id in itemIds`.
  - `vinculosDePedidos(pedidoIds): Promise<Vinculo[]>` → en lotes de 200, embebe `archivo:diseno_archivos(...)` y `diseno` (select armado con `join(',')`).
  - `marcarLlevaCambios({ itemIds, area, valor, usuarioId }): Promise<void>`
  - `aprobarPorListo({ itemId, area }): Promise<void>` → archivo fijado pasa a `aprobada` y queda como `disenos.archivo_aprobado_id`.
  - `deshacerAprobacion({ itemId, area }): Promise<void>` → vuelve a `sin_aprobar` solo si ninguna otra prenda con ese archivo está en LISTO en esa área.
  - `registrarDescarga({ archivoId, usuarioId, itemId, usb }): Promise<void>`
  - `buscarDisenos({ q, limite = 50 }): Promise<FilaBiblioteca[]>` → `ilike` sobre `disenos.nombre` y `diseno_archivos.nombre_original`, y sobre `prenda_diseno.pedido_id` si `q` parece código de pedido; solo diseños base (`diseno_base_id is null`) con `variantes: number`; `q` de menos de 3 caracteres devuelve los 50 más recientes.
  - `fichaDiseno(id, { conDescargas }): Promise<Ficha|null>` → archivos (sin eliminados), variantes, hasta 50 prendas donde se usó, y si `conDescargas` las últimas 20 descargas.

- [ ] **Step 1: Escribir la prueba** `tests/db-disenos-lecturas.test.js` leyendo el fuente como texto: cada `.in(` en el archivo está dentro de un bucle por lotes de `200`; ningún `select(` recibe una plantilla con `${` concatenada con `+`; `buscarDisenos` y `fichaDiseno` llevan `.limit(` o `.range(`.
- [ ] **Step 2: `node --test tests/db-disenos-lecturas.test.js`** → FAIL.
- [ ] **Step 3: Implementar `lib/db/disenos.js`** con las firmas de arriba.
- [ ] **Step 4: Probar contra la base real** con un script de una vez en el scratchpad (no se commitea): `crearArchivo` de prueba con md5 `'0'.repeat(32)`, `fijarEnPrendas` sobre un ítem de un pedido de prueba, `vinculosDePedidos` lo devuelve, luego borrar las filas de prueba con SQL. Anotar el resultado.
- [ ] **Step 5: `npm test`** → PASS.
- [ ] **Step 6: Commit** `git add lib/db/disenos.js tests/db-disenos-lecturas.test.js` → `feat(biblioteca): repositorio de diseños`.

### Task 4: Rutas API de subida, confirmación y descarga

**Files:**
- Create: `app/api/disenos/subida/route.js` (POST)
- Create: `app/api/disenos/confirmar/route.js` (POST)
- Create: `app/api/disenos/archivo/[id]/route.js` (GET)
- Create: `app/api/disenos/prenda/route.js` (PATCH)
- Create: `lib/disenosRuta.js` (contexto común: sesión + usuario + permisos)
- Test: `tests/api-disenos-blindada.test.js`, `tests/disenos-confirmar.test.js`

**Interfaces:**
- Consumes: Tasks 1-3; `usuarioDeSesion()`; `getPedidoById(id)` para saber el dueño (`VENDEDOR_ID`) y las prendas del pedido; `registrarEvento`.
- Produces:
  - `POST /api/disenos/subida` body `{ md5, bytes, nombre }` → `{ existe: true, archivo }` si el md5 ya está; si no `{ existe: false, key, url }` (URL PUT de 15 min). Rechaza ext prohibida (400) y md5 que no sea `/^[0-9a-f]{32}$/` (400).
  - `POST /api/disenos/confirmar` body `{ md5, bytes, nombre, key?, pedidoId?, itemId?, area?, baseArchivoId?, soloEsta? }` → hace `cabecera(key)`: si no existe, o `bytes` o `etag` no coinciden con el md5 → **409** `{ error: 'El archivo no llegó completo, vuelve a intentar' }` y no escribe nada. Si coincide (o el md5 ya existía) crea/reutiliza el archivo y, si viene `itemId`+`area`, fija en `soloEsta ? [itemId] : prendasQueCubre(...)` con `origenEleccion: 'taller'` (o `'vendedor'` si el que sube es el vendedor dueño). Devuelve `{ archivo, itemIds }`.
  - `GET /api/disenos/archivo/[id]?item=<itemId>&usb=1` → registra descarga y responde **302** a `urlDescarga` con `descargarComo` = `nombreUsb` si `usb=1`, si no `nombreDescarga`. Cualquier usuario con sesión activa.
  - `PATCH /api/disenos/prenda` body `{ itemIds, area, llevaCambios }` → `marcarLlevaCambios`; exige `puedeFijarDiseno`.
  - `lib/disenosRuta.js` → `contextoDisenos(): Promise<{ok:true, usuario} | {ok:false, res: Response}>`.

- [ ] **Step 1: Escribir `tests/api-disenos-blindada.test.js`** (mismo estilo que `tests/api-cotizaciones-blindada.test.js`): cada `route.js` bajo `app/api/disenos/` llama a `contextoDisenos(` antes de cualquier `getSupabase`/repositorio; ninguno usa `searchParams.get('rol'|'usuario'|'vendedor')` ni lee `_usuarioId`/`usuarioId` del body.
- [ ] **Step 2: Escribir `tests/disenos-confirmar.test.js`** sobre `veredictoSubida` de Task 2: `'ok'` solo si `cabecera.existe && cabecera.bytes === bytes && cabecera.etag === md5`; los casos ETag distinto, tamaño distinto y no existe dan `'no_llego'`.
- [ ] **Step 3: `npm test`** → FAIL.
- [ ] **Step 4: Implementar las cuatro rutas y `lib/disenosRuta.js`.** Errores con `await registrarEvento({ fuente: 'disenos', ... })` y respuesta JSON con mensaje entendible.
- [ ] **Step 5: `npm test`** → PASS.
- [ ] **Step 6: Commit** `git add app/api/disenos lib/disenosRuta.js lib/disenos.js tests/api-disenos-blindada.test.js tests/disenos-confirmar.test.js` → `feat(biblioteca): subir, confirmar y descargar diseños`.

### Task 5: Subida desde el navegador (`lib/subirDiseno.js` + `ZonaSubida`)

**Files:**
- Create: `lib/subirDiseno.js`
- Create: `components/diseno/ZonaSubida.js`
- Test: `tests/subir-diseno.test.js`

**Interfaces:**
- Consumes: rutas de Task 4.
- Produces:
  - `md5DeArchivo(file: File, onProgreso?: (0..1) => void): Promise<string>` → `spark-md5` `ArrayBuffer` incremental en trozos de 4 MB (`file.slice`).
  - `subirDiseno(file, { pedidoId, itemId, area, baseArchivoId, soloEsta, onFase }): Promise<{ archivo, itemIds, reutilizado: boolean }>` con `onFase('huella'|'subiendo'|'confirmando', progreso)`; el PUT con `XMLHttpRequest` para tener progreso; lanza `Error` con el mensaje de la ruta.
  - `<ZonaSubida texto="Toca para subir el archivo final" onListo={(r) => …} contexto={{pedidoId,itemId,area,baseArchivoId}} />` → estados visibles: reposo, «Leyendo archivo… 40 %», «Subiendo… 63 % de 140 MB», «Comprobando…», error en rojo con **Reintentar**. Muestra «aplica a N prendas» con enlace «solo esta» antes de subir cuando `N > 1` (dato que pasa el padre).
- [ ] **Step 1: Prueba** `tests/subir-diseno.test.js`: `md5DeArchivo` sobre un `Blob` de `'hola mundo'` da `'0ad066a5d29f3f2a2a1c7c17dd082a79'`; y sobre un Blob de 9 MB de ceros da el mismo md5 que `node:crypto` (prueba que el troceo no altera la huella).
- [ ] **Step 2: `node --test tests/subir-diseno.test.js`** → FAIL.
- [ ] **Step 3: Implementar** `lib/subirDiseno.js` y `components/diseno/ZonaSubida.js` (`'use client'`).
- [ ] **Step 4: `npm test`** → PASS.
- [ ] **Step 5: Commit** `git add lib/subirDiseno.js components/diseno/ZonaSubida.js tests/subir-diseno.test.js` → `feat(biblioteca): subida de un gesto con huella y reintento`.

### Task 6: Bloque de diseño en Producción

**Files:**
- Create: `components/diseno/BloqueDiseno.js`
- Modify: `lib/db/produccion.js` (adjuntar `DISENOS` a cada prenda)
- Modify: `app/dashboard/produccion/page.js` (dentro de `ItemCard`, después del recuadro Área/Detalle, ~línea 387)
- Modify: `app/api/pedidos/item/[id]/route.js` (CASO 2, tras `updateSubestado`)
- Test: `tests/bloque-diseno-produccion.test.js`

**Interfaces:**
- Consumes: `vinculosDePedidos`, `bloquesDePedido`, `bloquesVisibles`, `estadoBloque`, `aprobarPorListo`, `deshacerAprobacion`, `ZonaSubida`.
- Produces: cada prenda que devuelve `/api/produccion` trae `DISENOS: Vinculo[]` (vacío si no hay); `<BloqueDiseno item={item} itemsDelPedido={…} user={user} />`.

Comportamiento del bloque (uno por área visible para el usuario):
- 🟢 **Diseño listo**: nombre del archivo, versión, peso; botón **Descargar** (y para BORDADO **Descargar para USB**); enlace pequeño «¿Lleva cambios?» que llama `PATCH /api/disenos/prenda` y pasa a 🟡.
- 🟡 **Diseño base · lleva cambios**: **Descargar base** + `ZonaSubida` con `baseArchivoId`; al subir queda 🟢 con el archivo nuevo.
- ⚪ **Sin diseño**: `ZonaSubida` con texto «Toca para subir el archivo final (opcional)» y «aplica a N prendas».
- «aplica a N prendas» cuando el bloque cubre más de una.
- Ningún bloque bloquea los subestados: todo es opcional.

- [ ] **Step 1: Prueba** `tests/bloque-diseno-produccion.test.js` (lectura del fuente): `lib/db/produccion.js` llama a `vinculosDePedidos(`; `ItemCard` renderiza `<BloqueDiseno`; en `app/api/pedidos/item/[id]/route.js` el CASO 2 llama a `aprobarPorListo(` cuando el nuevo estado es `'LISTO'` y a `deshacerAprobacion(` cuando el anterior era `'LISTO'`, ambos dentro de `try/catch` que **no** tumba el cambio de subestado; y `tests/hooks-orden.test.js` sigue pasando.
- [ ] **Step 2: `npm test`** → FAIL.
- [ ] **Step 3: Implementar** el bloque, la carga de vínculos (después de leer los pedidos, una llamada por la lista de `pedido_id`) y el gancho de Listo/Deshacer.
- [ ] **Step 4: `npm test`** → PASS; `npm run build` sin errores; comprobar en `.next/server/app/api/produccion/route.js` que el `select` conserva sus comas.
- [ ] **Step 5: Commit** `git add components/diseno/BloqueDiseno.js lib/db/produccion.js app/dashboard/produccion/page.js "app/api/pedidos/item/[id]/route.js" tests/bloque-diseno-produccion.test.js` → `feat(biblioteca): bloque de diseño en cada prenda de Producción`.

### Task 7: El archivo del vendedor en Nuevo pedido (arregla el §11)

**Files:**
- Modify: `components/pedido/BuscadorProductos.js` (`ArchivoCloudinary` → usa `ZonaSubida` sin `itemId`; guarda `archivoDisenoId` y `archivoDisenoNombre` en la prenda)
- Modify: `app/api/pedidos/route.js:253-291` (quita `uploadFileToCloudinary` del archivo; tras `createItem`, si `item.archivoDisenoId` → `fijarEnPrendas({ itemIds:[itemId], area: cada área de areasDe(item.area), origenEleccion:'vendedor', … })`)
- Create: `scripts/cloudinary-disenos-huerfanos.mjs`
- Test: `tests/archivo-vendedor.test.js`

**Interfaces:**
- Consumes: `ZonaSubida` (modo sin prenda: llama `confirmar` sin `itemId`, devuelve `archivo`), `fijarEnPrendas`, `areasDe`.

- [ ] **Step 1: Confirmar el bug del §11** con el skill `auditar-sin-supuestos`: SQL `select count(*) filter (where archivo_diseno is not null and archivo_diseno <> '') , count(*) from crm.detalle_pedido` y revisar el log `Photo upload error` en Vercel de los últimos 30 días. Anotar la cifra en el commit.
- [ ] **Step 2: Script** `scripts/cloudinary-disenos-huerfanos.mjs`: lista con la Admin API de Cloudinary los recursos `raw` e `image` de la carpeta `mandarina-pro/diseno` creados desde `2026-06-15` y escribe `cloudinary-disenos-huerfanos.csv` (public_id, bytes, creado, url). Correrlo y contarle a Rodrigo cuántos hay (se rescatan en la fase 2, en la carga inicial).
- [ ] **Step 3: Prueba** `tests/archivo-vendedor.test.js` (lectura del fuente): `app/api/pedidos/route.js` ya no llama `uploadFileToCloudinary(item.archivoDiseno`; llama `fijarEnPrendas(` dentro de la creación de ítems; `BuscadorProductos.js` ya no importa `subirArchivo` para el diseño.
- [ ] **Step 4: `npm test`** → FAIL; implementar; `npm test` → PASS.
- [ ] **Step 5: Commit** `git add components/pedido/BuscadorProductos.js app/api/pedidos/route.js scripts/cloudinary-disenos-huerfanos.mjs tests/archivo-vendedor.test.js` → `fix(pedido): el archivo de diseño del vendedor por fin se guarda (va a la biblioteca)`.

### Task 8: Pantalla Biblioteca + ficha + menú

**Files:**
- Create: `app/api/disenos/route.js` (GET `?q=`), `app/api/disenos/[id]/route.js` (GET ficha)
- Create: `app/dashboard/biblioteca/page.js`, `app/dashboard/biblioteca/[id]/page.js`
- Modify: `lib/menu.js` (entrada `{ href:'/dashboard/biblioteca', label:'Biblioteca', icon:'🎨', roles:TODOS, grupo:'taller' }`)
- Modify: `app/dashboard/page.js` (tarjeta en la rejilla de Inicio, junto a Imprimir/Despachos)
- Test: `tests/menu.test.js` (agregar caso), `tests/api-disenos-blindada.test.js` (cubre las dos rutas nuevas)

**Interfaces:**
- Consumes: `buscarDisenos`, `fichaDiseno`, `contextoDisenos`.
- Produces: lista con buscador (texto; pastilla de extensión a 11 px; peso; «N variantes»; «Agregado esta semana» arriba para ADMIN), ficha con muestra (`muestra_url` = foto de pecho de la prenda donde nació, o un ícono por extensión), archivos con peso y botón Descargar (`/api/disenos/archivo/<id>`), prendas/pedidos donde se usó (enlazan a `/dashboard/historial?q=<pedido>`), y para ADMIN las últimas 20 descargas.

- [ ] **Step 1: Pruebas**: `menu.test.js` — un `DISEÑO` con áreas, un `VENDEDOR` y un `CORTE` ven «Biblioteca»; `api-disenos-blindada` incluye las rutas nuevas y comprueba que `GET /api/disenos/[id]` solo pide descargas si `usuario.ROL === 'ADMIN'`.
- [ ] **Step 2: `npm test`** → FAIL; implementar; `npm test` → PASS.
- [ ] **Step 3: Commit** `git add app/api/disenos/route.js "app/api/disenos/[id]/route.js" app/dashboard/biblioteca lib/menu.js app/dashboard/page.js tests/menu.test.js tests/api-disenos-blindada.test.js` → `feat(biblioteca): pantalla de biblioteca y ficha del diseño`.

### Task 9: Despliegue y prueba real de punta a punta

- [ ] **Step 1:** `git push` a `main`; esperar el despliegue de `mandarina-pro-sales`; confirmar con `git status -sb` y con el `?dpl=` del HTML de `crm.apps.mandarinaec.com` que el alias sirve TU commit.
- [ ] **Step 2:** Con el skill `auditar-sin-supuestos`, en producción y con un pedido de prueba: (a) el vendedor adjunta un `.pdf` al crear el pedido → la prenda llega a Producción en 🟢 y `detalle_pedido.archivo_diseno` = `/api/disenos/archivo/<id>`; (b) en una prenda ⚪ de BORDADO se sube un `.pes` desde el celular → 🟢, y «Descargar para USB» baja `P…​.PES`; (c) subir el mismo archivo en otra prenda → no se sube de nuevo (misma fila en `diseno_archivos`); (d) marcar Listo → `estado='aprobada'`; Deshacer → `sin_aprobar`; (e) la Biblioteca encuentra el diseño por el nombre del archivo; (f) `crm.descargas_diseno` registró cada descarga.
- [ ] **Step 3:** Revisar `crm.eventos_sistema` (fuente `disenos`, nivel ≠ `ok`) y `get_runtime_errors` de Vercel: cero errores nuevos. Borrar el pedido de prueba.
- [ ] **Step 4:** Actualizar `docs/ESTADO-CRM.md` (sección Biblioteca, fase 1 en producción) y la skill `crm-mandarina` (tablas nuevas y la regla del archivo fijado). Commit por nombre.
- [ ] **Step 5:** Avisar a Rodrigo qué probar él en su celular (subir un archivo real en una prenda de bordado y bajarlo a la USB) y preguntar al taller el modelo de la bordadora y su límite de nombre.
