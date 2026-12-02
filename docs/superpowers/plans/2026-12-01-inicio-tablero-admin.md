# INICIO de ADMIN: filtros, día, comparación y evolutivo del año — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el panel de ADMIN del INICIO responda «¿vamos bien o mal?». Tendrá una barra de filtros única que acota todo, tocar un día para ver pedidos, unidades y monto de ese día, tarjetas con ▲▼ contra otro período, el evolutivo del año mes a mes, el reparto por tienda y origen, las prendas que más se venden y los atrasados con su celular.

**Architecture:**
- **Solo ADMIN.** Va por una ruta nueva, `GET /api/inicio/tablero` (con `requireAdmin`), y una función SQL nueva, `crm.tablero_admin(...)`. `crm.resumen_inicio`, `/api/inicio` y los paneles de VENDEDOR, YAW, DESPACHO y DISEÑO **no se tocan**.
- **Las fechas las calcula JS, que tiene pruebas.** `lib/tablero.js` es puro: valida los filtros y calcula el período, el período de comparación y el tramo del gráfico diario. La base recibe fechas ya resueltas y solo agrega.
- **Todo se agrega en la base**, unidades incluidas (`detalle_pedido` pasa de 1000 filas: tope de PostgREST).

**Tech Stack:** Next.js 14 (app router, client pages), Supabase RPC (service role vía `lib/supabase.js`), Tailwind, `node --test`.

**Spec:** la propuesta aprobada en https://claude.ai/artifact/8cBeWFfffSvmwztq76kUr6 (secciones «Maqueta», «Filtros» y «Evolutivo del año»). Decisiones de Rodrigo del 1-dic-2026: **solo ADMIN, sin meta por ahora**.

## Global Constraints

- Siempre en `main`; **nunca `git add -A` ni `git add .`**: agregar por nombre.
- Español ecuatoriano con tuteo, en la UI, los commits y los comentarios.
- Las fechas son **días de Ecuador**: `(fecha_pedido at time zone 'America/Guayaquil')::date`. En JS, solo `lib/parseFecha` (`hoyEcuador`, `isoMasDias`); **nunca** `iso.slice(0,10)` sobre un timestamp ni `new Date('YYYY-MM-DD')`.
- Monto = `sum(monto_total)` **sin los `CANCELADO`** (hoy 8 pedidos, $502). Es distinto de `resumen_inicio`, que los suma; la nota del panel lo dice.
- Unidades = `sum(cantidad)` de `crm.detalle_pedido` con `eliminado = false`.
- Los `select` y las listas de columnas se arman con `array.join(',')`, nunca concatenando plantillas (ver la skill: el build se comió una coma).
- Cada lista de filtros sale de los DATOS, no de una lista escrita a mano: si nace una 4.ª tienda, aparece sola.
- Los filtros **NO se guardan** entre visitas (decisión vigente en `app/dashboard/page.js`). El aviso ámbar «No estás viendo todo» sigue siendo obligatorio cuando hay cualquier filtro distinto del de entrada.
- Toda tabla de clientes lleva el **celular completo**.
- `node --test` no entiende `@/`: los tests importan con ruta relativa.

## Review Focus

- **Período de un día de un mes pasado:** el gráfico diario sigue mostrando ese mes entero (es el MANDO) y solo resalta el día. Si se recortara al día, quedaría una barra sola y no habría cómo cambiar de día.
- **Comparación sin datos** (antes de junio de 2026, o el período anterior vale $0): la tarjeta dice «sin datos para comparar», nunca «▲ ∞ %» ni «▲ 100 %».
- **Mes en curso:** «Este mes» va del 1 a HOY. Se compara con el mismo tramo del mes anterior (1–N), y si el mes anterior es más corto, hasta su último día (31-mar → 28-feb).
- **Filtros que se cruzan:** la lista de tiendas obedece a todos los filtros menos el de tienda, y lo mismo vendedor, origen, pago y ciudad. Así lo elegido nunca desaparece de su propia lista.
- **`?desde=` con basura o un rango gigante:** cae al de entrada (mes en curso) y la pantalla pinta el período que la BASE confirma (`filtro` devuelto), no el que pidió.

---

### Task 1: `lib/tablero.js` — filtros, períodos y variaciones (puro)

**Files:**
- Create: `lib/tablero.js`
- Test: `tests/tablero-periodos.test.js`

**Interfaces:**
- Produces:
  - `atajos(hoyISO: string) -> { hoy, dias7, mes, mesAnterior, anio }`, cada uno `{desde, hasta}` en `YYYY-MM-DD`. `dias7` = hoy-6…hoy · `mes` = día 1…hoy · `mesAnterior` = mes anterior completo · `anio` = 1-ene…hoy.
  - `parsearFiltros(params: URLSearchParams, hoyISO: string) -> { desde, hasta, comparar, tienda, vendedor, origen, pago, ciudad, esDeEntrada: boolean }`. `comparar` ∈ `'anterior'|'anio'|'ninguno'` (por defecto `'anterior'`). Los textos se recortan a 120 caracteres y vacío = `null`. Las fechas tienen que ser `YYYY-MM-DD` válidas, con `desde ≤ hasta ≤ hoy` y un rango de 400 días como mucho; si no, caen a `atajos(hoy).mes`. `esDeEntrada` es `true` cuando el período es el mes en curso y no hay ningún otro filtro.
  - `rangoComparado(desde, hasta, modo) -> {desde, hasta} | null`.
    - `'ninguno'` → `null`.
    - `'anio'` → las mismas fechas un año antes (29-feb → 28-feb).
    - `'anterior'`, en este orden:
      1. si es un mes completo → el mes anterior completo;
      2. si `desde` es día 1 y `hasta` cae en el mismo mes → el mismo tramo del mes anterior, recortado a su último día;
      3. si no → una ventana de igual largo justo antes.
  - `tramoSerieDiaria(desde, hasta, hoyISO) -> {desde, hasta} | null`: del 1 del mes de `desde` hasta el último día del mes de `hasta` (sin pasar de hoy). Da `null` si el tramo pasa de 62 días; en ese caso no se pinta el gráfico diario.
  - `variacion(actual: number, anterior: number|null) -> { pct: number, sube: boolean } | null`: `null` si `anterior` es null o 0. `pct` se redondea a entero.

- [ ] **Step 1: Escribir las pruebas que fallan**

```js
import { atajos, parsearFiltros, rangoComparado, tramoSerieDiaria, variacion } from '../lib/tablero.js'
const qs = (o) => new URLSearchParams(o)

test('atajos desde un hoy fijo', () => {
  assert.deepStrictEqual(atajos('2026-12-01').mes, { desde: '2026-12-01', hasta: '2026-12-01' })
  assert.deepStrictEqual(atajos('2026-12-01').mesAnterior, { desde: '2026-11-01', hasta: '2026-11-30' })
  assert.deepStrictEqual(atajos('2026-12-01').dias7, { desde: '2026-11-25', hasta: '2026-12-01' })
})
test('sin parámetros = mes en curso, comparar con el anterior, de entrada', () => {
  const f = parsearFiltros(qs({}), '2026-12-15')
  assert.deepStrictEqual([f.desde, f.hasta, f.comparar, f.esDeEntrada], ['2026-12-01', '2026-12-15', 'anterior', true])
})
test('basura, futuro, al revés o más de 400 días caen al mes en curso', () => {
  for (const o of [{ desde: 'x', hasta: '2026-12-01' }, { desde: '2026-12-01', hasta: '2027-01-01' },
                   { desde: '2026-11-10', hasta: '2026-11-01' }, { desde: '2025-01-01', hasta: '2026-12-01' }])
    assert.strictEqual(parsearFiltros(qs(o), '2026-12-15').desde, '2026-12-01')
})
test('un día elegido ya no es de entrada', () => {
  const f = parsearFiltros(qs({ desde: '2026-11-29', hasta: '2026-11-29' }), '2026-12-01')
  assert.strictEqual(f.esDeEntrada, false)
})
test('comparar: mismo tramo del mes anterior, recortado al último día', () => {
  assert.deepStrictEqual(rangoComparado('2026-11-01', '2026-11-30', 'anterior'), { desde: '2026-10-01', hasta: '2026-10-31' })
  assert.deepStrictEqual(rangoComparado('2026-12-01', '2026-12-15', 'anterior'), { desde: '2026-11-01', hasta: '2026-11-15' })
  assert.deepStrictEqual(rangoComparado('2026-03-01', '2026-03-31', 'anterior'), { desde: '2026-02-01', hasta: '2026-02-28' })
  assert.deepStrictEqual(rangoComparado('2026-02-01', '2026-02-28', 'anterior'), { desde: '2026-01-01', hasta: '2026-01-31' })
  assert.deepStrictEqual(rangoComparado('2026-03-01', '2026-03-30', 'anterior'), { desde: '2026-02-01', hasta: '2026-02-28' })
  assert.deepStrictEqual(rangoComparado('2026-11-29', '2026-11-29', 'anterior'), { desde: '2026-11-28', hasta: '2026-11-28' })
  assert.deepStrictEqual(rangoComparado('2026-11-10', '2026-11-19', 'anterior'), { desde: '2026-10-31', hasta: '2026-11-09' })
  assert.deepStrictEqual(rangoComparado('2026-11-01', '2026-11-30', 'anio'), { desde: '2025-11-01', hasta: '2025-11-30' })
  assert.strictEqual(rangoComparado('2026-11-01', '2026-11-30', 'ninguno'), null)
})
test('serie diaria: el mes entero aunque se elija un día; null si pasa de 62 días', () => {
  assert.deepStrictEqual(tramoSerieDiaria('2026-11-29', '2026-11-29', '2026-12-01'), { desde: '2026-11-01', hasta: '2026-11-30' })
  assert.deepStrictEqual(tramoSerieDiaria('2026-12-01', '2026-12-01', '2026-12-01'), { desde: '2026-12-01', hasta: '2026-12-01' })
  assert.strictEqual(tramoSerieDiaria('2026-01-01', '2026-12-01', '2026-12-01'), null)
})
test('variación: sin base no hay porcentaje', () => {
  assert.deepStrictEqual(variacion(28298, 24000), { pct: 18, sube: true })
  assert.deepStrictEqual(variacion(90, 100), { pct: -10, sube: false })
  assert.strictEqual(variacion(500, 0), null)
  assert.strictEqual(variacion(500, null), null)
})
```

- [ ] **Step 2: Correr y ver que fallan.** `node --test tests/tablero-periodos.test.js`. Esperado: FAIL, `Cannot find module '../lib/tablero.js'`.
- [ ] **Step 3: Implementar `lib/tablero.js`.** Usar `isoMasDias` de `./parseFecha.js`. Las fechas se manejan como cadenas y `Date.UTC`, nunca con `new Date(iso)` local.
- [ ] **Step 4: Correr de nuevo.** `node --test tests/tablero-periodos.test.js`. Esperado: PASS. Después `npm test`, todo en verde.
- [ ] **Step 5: Commit**

```bash
git add lib/tablero.js tests/tablero-periodos.test.js
git commit -m "Tablero de ADMIN: filtros, períodos y comparación en lib/tablero.js"
```

---

### Task 2: función `crm.tablero_admin` en la base

**Files:**
- Create: `docs/sql/2026-12-01-tablero-admin.sql`. Se aplica con `apply_migration`, nombre `tablero_admin`.

**Interfaces:**
- Consumes: las fechas que resuelve la Task 1.
- Produces: `crm.tablero_admin(p_desde date, p_hasta date, p_cmp_desde date, p_cmp_hasta date, p_serie_desde date, p_serie_hasta date, p_tienda text, p_vendedor text, p_origen text, p_pago text, p_ciudad text) returns jsonb`, `LANGUAGE sql STABLE`. Devuelve:
  - `kpis` y `kpisComparado`: `{ monto, pedidos, unidades, cobrado, porCobrar }`. `kpisComparado` es `null` si `p_cmp_desde` es null.
  - `porDia`: `[{ dia, monto, pedidos, unidades }]`, del tramo `p_serie_*`, con días en cero incluidos (`generate_series`). Es `[]` si `p_serie_desde` es null.
  - `porDiaComparado`: `[{ dia, monto }]`, del mismo largo que `porDia`, alineado día a día desde `p_cmp_desde`. Es `[]` si no hay comparación o si `p_serie_desde` es null.
  - `evolutivo`: 12 filas `{ mes:'YYYY-MM', monto, pedidos, unidades, porTienda:{TIENDA:{monto,pedidos,unidades}} }`, del año de `p_hasta`. **Ignora el período** y obedece a todos los demás filtros: es el mando.
  - `porTienda`, `porVendedor`, `porOrigen`, `porPago`, `porCiudad`: `{ clave: { monto, pedidos } }`, del período. Cada uno ignora **su propio** filtro y obedece a los demás. Sin valor = `'(sin tienda)'`, `'(sin vendedor)'`, `'sin_rastro'`, etc.
  - `topPrendas`: `[{ producto, unidades, monto }]`, las 8 primeras del período por unidades (`sum(subtotal)` para el monto).
  - `atrasados`: `[{ PEDIDO_ID, FECHA_ENTREGA_PROMETIDA, MONTO_TOTAL, ESTADO_PEDIDO, CLIENTE, CELULAR }]`. **No obedece al período** (son de hoy) pero sí a los demás filtros. Usa la misma regla que `resumen_inicio`: entrega vencida y estado fuera de `ENTREGADO, CANCELADO, COMPLETADO, DESPACHO`. Va con `left join crm.clientes` por `cliente_id`.
  - `porEstado`: el mismo objeto que hoy, del período.
  - `primerPedido`, `hoyEcuador` y `filtro` (eco de todo lo aplicado).
- Base de todos los conjuntos: `crm.pedidos` sin `CANCELADO`. Los filtros de texto comparan con `coalesce(nullif(col,''), '(sin …)') = p_x`, igual que hoy.

- [ ] **Step 1: Escribir la consulta de control ANTES de la función** (va comentada al final del `.sql`), con los totales crudos de noviembre de 2026 sin cancelados. Correrla con `execute_sql` y anotar pedidos, unidades y monto. Referencia del 1-dic con cancelados: 475 pedidos, 1.683 unidades, $28.298.
- [ ] **Step 2: Escribir la función en el `.sql` y aplicarla** con `apply_migration` (name `tablero_admin`).
- [ ] **Step 3: Verificar contra la consulta de control.**
  - `select crm.tablero_admin('2026-11-01','2026-11-30','2026-10-01','2026-10-31','2026-11-01','2026-11-30',null,null,null,null,null)->'kpis'` tiene que dar EXACTAMENTE los números del Step 1.
  - `jsonb_array_length(...->'porDia') = 30`.
  - La suma de `porDia[].unidades` es igual a `kpis.unidades`.
  - `evolutivo` tiene 12 filas y de enero a mayo todo en 0.
- [ ] **Step 4: Verificar los cruces de filtros.**
  - Con `p_tienda='YAW'`: `porTienda` sigue trayendo las 3 tiendas y `kpis.pedidos` es igual a `porTienda.YAW.pedidos`.
  - Con `p_tienda='NO-EXISTE'`: todo en 0 y sin error.
  - Con un día (`'2026-11-29'` a `'2026-11-29'`): `porDia` sigue teniendo 30 filas y `kpis` es igual a la fila del día 29.
- [ ] **Step 5: Revisar el `EXPLAIN ANALYZE`** de la llamada de noviembre: tiene que tardar menos de 300 ms.
- [ ] **Step 6: Commit**

```bash
git add docs/sql/2026-12-01-tablero-admin.sql
git commit -m "Base: crm.tablero_admin para el INICIO de ADMIN (sin cancelados, unidades en la base)"
```

---

### Task 3: ruta `GET /api/inicio/tablero`

**Files:**
- Create: `app/api/inicio/tablero/route.js`
- Test: `tests/inicio-tablero-api.test.js` (lee el fuente, como `tests/inicio-filtros.test.js`)

**Interfaces:**
- Consumes: `parsearFiltros`, `rangoComparado` y `tramoSerieDiaria` (Task 1); `crm.tablero_admin` (Task 2); `requireAdmin` de `lib/auth.js`; `hoyEcuador` de `lib/parseFecha.js`; `registrarEvento` y `contextoDeError`, como en `app/api/inicio/route.js`.
- Produces: `GET /api/inicio/tablero?desde&hasta&comparar&tienda&vendedor&origen&pago&ciudad` → `{ tablero: <jsonb de la Task 2>, periodo: {desde,hasta}, comparado: {desde,hasta}|null, esDeEntrada }`. 401/403 con `{error}` si no es ADMIN. 500 con `{error, detalle}` y un evento registrado con `await`.

- [ ] **Step 1: Escribir las pruebas que fallan**

```js
const api = readFileSync(new URL('../app/api/inicio/tablero/route.js', import.meta.url), 'utf8')
test('solo ADMIN y la identidad por cookie', () => {
  assert.match(api, /await requireAdmin\(/)
  assert.doesNotMatch(api, /searchParams\.get\('rol'\)/)
})
test('las fechas salen de lib/tablero, no se arman en la ruta', () => {
  assert.match(api, /parsearFiltros\(/); assert.match(api, /rangoComparado\(/); assert.match(api, /tramoSerieDiaria\(/)
  assert.match(api, /rpc\('tablero_admin'/)
})
test('el error se registra con await', () => { assert.match(api, /await registrarEvento\(/) })
test('dynamic: nunca se cachea', () => { assert.match(api, /export const dynamic = 'force-dynamic'/) })
```

- [ ] **Step 2: Correr y ver que fallan.** `node --test tests/inicio-tablero-api.test.js`. Esperado: FAIL (no existe el archivo).
- [ ] **Step 3: Implementar la ruta.** Se arma como `app/api/inicio/route.js`. Las fechas de comparación y serie salen de la Task 1, nunca del navegador.
- [ ] **Step 4: Correr de nuevo.** `npm test`. Esperado: todo en verde.
- [ ] **Step 5: Commit**

```bash
git add app/api/inicio/tablero/route.js tests/inicio-tablero-api.test.js
git commit -m "API: /api/inicio/tablero solo para ADMIN"
```

---

### Task 4: barra de filtros del INICIO y paso de ADMIN al tablero nuevo

**Files:**
- Create: `components/inicio/BarraFiltrosInicio.js`
- Modify: `app/dashboard/page.js`. `DashboardPage` carga `/api/inicio/tablero` cuando `user.rol === 'ADMIN'` y `/api/inicio` para el resto. `DashboardAdmin` lee del tablero nuevo.
- Test: `tests/inicio-tablero-pantalla.test.js`

**Interfaces:**
- Consumes: `atajos` (Task 1); la respuesta de la Task 3.
- Produces: `<BarraFiltrosInicio filtro={f} opciones={tablero} hoy={hoyISO} onCambiar={(f) => void} />`. `f = { desde, hasta, comparar, tienda, vendedor, origen, pago, ciudad }`.
  - **Atajos:** Hoy · 7 días · Este mes · Mes anterior · Este año.
  - **Fechas libres:** dos `<input type="date" class="input">`.
  - **Comparar con:** Mes anterior, Año pasado o Nada.
  - **Desplegables** de tienda, vendedor, origen, pago y ciudad. Cada uno se llena con las claves del `por*` correspondiente, ordenadas por monto.
  - **Chips con ×** para cada filtro distinto del de entrada, y un botón «Limpiar».
  - La barra queda fija arriba al bajar (`sticky top-0`).

- [ ] **Step 1: Escribir las pruebas que fallan** (sobre el fuente)

```js
test('ADMIN usa el tablero nuevo; los demás roles siguen con /api/inicio', () => {
  assert.match(inicio, /\/api\/inicio\/tablero/); assert.match(inicio, /\/api\/inicio\$\{|\/api\/inicio\?|'\/api\/inicio'/)
})
test('el aviso ámbar sigue ahí y se pinta con cualquier filtro', () => {
  assert.match(inicio, /No estás viendo todo/); assert.match(inicio, /esDeEntrada/)
})
test('los filtros no se guardan entre visitas', () => {
  assert.doesNotMatch(barra + inicio, /localStorage\.setItem\([^)]*filtro/i)
})
test('las opciones salen de los datos, no de una lista escrita', () => {
  assert.match(barra, /Object\.keys\(opciones\.porTienda/)
})
```

- [ ] **Step 2: Correr y ver que fallan.** `node --test tests/inicio-tablero-pantalla.test.js`.
- [ ] **Step 3: Implementar.** Mantener sin tocar el patrón actual de `loadData`: una sola puerta, `cache: 'no-store'`, atenuar en vez de esqueleto al refrescar. El aviso ámbar se pinta cuando `!esDeEntrada` y nombra los filtros activos.
- [ ] **Step 4: Correr.** `npm test`, en verde, incluidos `inicio-filtros`, `inicio-graficos` y `hooks-orden`, que ya existían. Si `inicio-filtros` pide `p_filtro_mes` o `qs.set('tienda'…)` del panel viejo, esa prueba se ajusta para que apunte al panel de VENDEDOR, que sigue con `/api/inicio`. **No se borra.**
- [ ] **Step 5: Commit**

```bash
git add components/inicio/BarraFiltrosInicio.js app/dashboard/page.js tests/inicio-tablero-pantalla.test.js tests/inicio-filtros.test.js
git commit -m "INICIO de ADMIN: barra de filtros única que acota todo el panel"
```

---

### Task 5: tarjetas con comparación y tocar un día

**Files:**
- Create: `components/inicio/TarjetasKpi.js`
- Modify: `app/dashboard/page.js` (`DashboardAdmin`): el gráfico diario usa `GraficoBarras` con `onSeleccionar` y `seleccionada`.
- Test: `tests/inicio-tablero-pantalla.test.js` (añadir casos)

**Interfaces:**
- Consumes: `variacion` (Task 1), `formatoUSD` (`lib/dinero.js`), `GraficoBarras` (props existentes `onSeleccionar` y `seleccionada`).
- Produces: `<TarjetasKpi kpis comparado modoDia promedioDia etiquetaComparado />`, con seis tarjetas:
  - Monto, Pedidos, Unidades, Ticket promedio (monto/pedidos), Cobrado y Por cobrar.
  - Cada una lleva su ▲/▼ y el %.
  - En **modo día** (`desde === hasta`) se compara contra `promedioDia`, que es el promedio de `porDia` sobre los días con fecha ≤ hoy, y la etiqueta es «vs. día promedio del mes».
  - Si `variacion` da `null`, el texto es «sin datos para comparar».

- [ ] **Step 1: Escribir las pruebas que fallan**

```js
test('tocar un día pone desde = hasta = ese día y no recorta la serie', () => {
  assert.match(inicio, /onSeleccionar=\{[^}]*desde: dia, hasta: dia/)
})
test('sin base de comparación lo dice en palabras', () => { assert.match(tarjetas, /sin datos para comparar/) })
test('en modo día compara contra el día promedio', () => { assert.match(tarjetas, /día promedio del mes/) })
```

- [ ] **Step 2: Correr y ver que fallan.**
- [ ] **Step 3: Implementar.**
  - Al tocar el día ya elegido se vuelve al período anterior. Guardar el período previo en el estado (`periodoAntesDelDia`); si no hay, volver al mes de ese día.
  - Debajo del gráfico va la línea «sábado, 29 nov · 32 pedidos · 115 unidades · $2.129».
  - La línea punteada de comparación sale de `porDiaComparado`.
- [ ] **Step 4: Correr.** `npm test` en verde.
- [ ] **Step 5: Commit**

```bash
git add components/inicio/TarjetasKpi.js app/dashboard/page.js tests/inicio-tablero-pantalla.test.js
git commit -m "INICIO de ADMIN: tarjetas con ▲▼ y tocar un día filtra pedidos, unidades y monto"
```

---

### Task 6: evolutivo del año

**Files:**
- Create: `components/inicio/GraficoEvolutivo.js`
- Modify: `app/dashboard/page.js`, que reemplaza el «Ventas por mes» del panel de ADMIN. El de VENDEDOR, dentro de `GraficosVentas`, no se toca.
- Test: `tests/inicio-evolutivo.test.js`

**Interfaces:**
- Consumes: `tablero.evolutivo` (Task 2).
- Produces: `<GraficoEvolutivo evolutivo hoy medida onMes={(ym) => void} mesSeleccionado />`, con `medida` ∈ `'monto'|'pedidos'|'unidades'|'ticket'`. La forma:
  - Las 12 barras del año, apiladas por tienda (colores de `TIENDAS` en `page.js`; gris para una tienda desconocida). Con `medida='ticket'` va una sola barra por mes (monto/pedidos), porque el ticket no se suma entre tiendas.
  - El mes en curso se marca «en curso» y los meses antes de `primerPedido`, con rayado y el texto «sin datos en el CRM».
  - Tocar un mes → `onMes('2026-11')`, y la página pone `desde=2026-11-01, hasta=2026-11-30` (o hasta hoy si es el mes en curso).
  - Debajo va una tabla plegable: mes · monto · pedidos · unidades · ticket · variación contra el mes anterior.
- Lógica pura nueva en `lib/tablero.js`: `serieEvolutivo(evolutivo, medida, hoyISO, primerPedidoISO) -> [{ mes, total, partes:{TIENDA:n}, estado:'sin_datos'|'en_curso'|'cerrado' }]`.

- [ ] **Step 1: Escribir las pruebas que fallan**

```js
test('meses antes del primer pedido salen como sin_datos, no como cero', () => {
  const s = serieEvolutivo(EVOLUTIVO_2026, 'pedidos', '2026-12-01', '2026-06-18')
  assert.strictEqual(s[4].estado, 'sin_datos'); assert.strictEqual(s[11].estado, 'en_curso'); assert.strictEqual(s[10].estado, 'cerrado')
})
test('ticket = monto / pedidos del mes, y null con cero pedidos', () => {
  const s = serieEvolutivo(EVOLUTIVO_2026, 'ticket', '2026-12-01', '2026-06-18')
  assert.strictEqual(s[0].total, null)
})
test('las partes por tienda suman el total', () => {
  for (const f of serieEvolutivo(EVOLUTIVO_2026, 'pedidos', '2026-12-01', '2026-06-18'))
    if (f.estado !== 'sin_datos') assert.strictEqual(Object.values(f.partes).reduce((a, b) => a + b, 0), f.total)
})
```

`EVOLUTIVO_2026` es un fixture con los conteos reales del 1-dic por tienda:
- jun 60/46/16 · jul 187/116/63 · ago 150/141/52 · sep 169/124/50
- oct 158/149/53 · nov 232/167/64 · dic 11/19/8
- Orden de cada terna: INDSTORE/MANDARINA/YAW.

- [ ] **Step 2: Correr y ver que fallan.**
- [ ] **Step 3: Implementar `serieEvolutivo` y el componente.**
- [ ] **Step 4: Correr.** `npm test` en verde.
- [ ] **Step 5: Commit**

```bash
git add lib/tablero.js components/inicio/GraficoEvolutivo.js app/dashboard/page.js tests/inicio-evolutivo.test.js
git commit -m "INICIO de ADMIN: evolutivo del año mes a mes, apilado por tienda"
```

---

### Task 7: reparto, top prendas y atrasados con celular

**Files:**
- Create: `components/inicio/RepartoBarra.js`
- Modify: `app/dashboard/page.js` (`DashboardAdmin`)
- Test: `tests/inicio-tablero-pantalla.test.js` (añadir casos)

**Interfaces:**
- Consumes: `porTienda`, `porOrigen`, `topPrendas` y `atrasados` (Task 2).
- Produces: `<RepartoBarra titulo mapa colores onElegir seleccionada />`, una barra apilada con su leyenda y el %. Tocar un segmento aplica ese filtro (tienda u origen). En `DashboardAdmin` van:
  - el reparto por tienda y el reparto por origen;
  - las «Prendas que más se venden» (unidades y monto);
  - los «Atrasados», con pedido, cliente, **celular completo**, días de atraso y monto.
- `sin_rastro` se pinta en gris y se llama «Sin rastro (no se registró)»: no se esconde.

- [ ] **Step 1: Escribir las pruebas que fallan**

```js
test('los atrasados muestran el celular', () => { assert.match(inicio, /CELULAR/) })
test('sin_rastro se nombra, no se esconde', () => { assert.match(inicio + reparto, /Sin rastro/) })
```

- [ ] **Step 2: Correr y ver que fallan.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Correr.** `npm test` en verde.
- [ ] **Step 5: Commit**

```bash
git add components/inicio/RepartoBarra.js app/dashboard/page.js tests/inicio-tablero-pantalla.test.js
git commit -m "INICIO de ADMIN: reparto por tienda y origen, top prendas y atrasados con celular"
```

---

### Task 8: build, despliegue y verificación en producción

**Files:**
- Modify: `docs/ESTADO-CRM.md`: una entrada «INICIO de ADMIN (dic-2026)» con lo hecho y lo pendiente (meta, enlace del número a la lista del Historial, importar la historia de antes de junio, reducir `sin_rastro`).

- [ ] **Step 1: `npm test` y `npm run build`.** Esperado: todo en verde y el build sin errores.
- [ ] **Step 2: Revisar el BUNDLE, no el fuente.** `grep -o "tablero_admin" .next/server/app/api/inicio/tablero/route.js` tiene que encontrarlo. Correr `tests/select-no-se-rompe-en-el-build.test.js`.
- [ ] **Step 3: Commit de docs y push a `main`.** `git add docs/ESTADO-CRM.md` y, después, `git push origin main`.
- [ ] **Step 4: Confirmar el despliegue.** El de producción de `mandarina-pro-sales` tiene que ser del commit pusheado, y `crm.apps.mandarinaec.com` tiene que servirlo (`?dpl=` en los assets del HTML).
- [ ] **Step 5: Probar con la sesión de ADMIN** (Chrome, si la extensión está conectada; si no, pedírselo a Rodrigo en el celular):
  - noviembre completo tiene que mostrar los mismos números del Step 3 de la Task 2;
  - tocar el 29 → 32 pedidos (o el número sin cancelados);
  - filtrar YAW → aparece el aviso ámbar;
  - Limpiar → vuelve el mes en curso;
  - con un VENDEDOR, el INICIO tiene que verse igual que antes.
- [ ] **Step 6: Revisar los errores.** `crm.eventos_sistema` no tiene eventos nuevos de `/api/inicio/tablero` (filtrando `nivel <> 'ok'`).

## Fuera de este plan (ya decidido o para después)

- **Meta mensual y proyección:** Rodrigo dijo «sin meta por ahora».
- **Tocar un número y abrir la lista de pedidos en el Historial:** hoy el Historial solo acepta `?estado=`. Es un plan aparte.
- **Comparar contra 2025:** el CRM empieza en junio de 2026; hace falta importar la historia vieja.
- **Arreglar `origen = sin_rastro`** (32 % de los pedidos): es un plan aparte. Aquí solo se muestra.
