# HANDOFF 4-5 dic-2026 · Sublimación, Despacho, Biblioteca y pedidos duplicados

Lo vivo está en `docs/ESTADO-CRM.md` (secciones del 4-dic y pendientes #20-23). Esto cuenta la sesión.

## Qué se pidió y qué quedó

| pedido de Rodrigo | resultado | dónde |
|---|---|---|
| Ugly Sweater pendientes en «PRODUCTO SIN DISEÑO» → SUBLIMACIÓN (+ el Grinch) | 48 prendas movidas, respaldo `crm.respaldo_ugly_sin_diseno_20261204` | base |
| Que los Ugly nuevos entren solos a sublimación | `lib/areaAutomatica.js` en `createItem`. **Verificado en prod**: `MAN-AND-7137` (4 Ugly) y `MAN-WEB-7149` (web) nacieron en SUBLIMACION | código |
| PDF de lo pendiente en sublimación por diseño, tallas y n.º de pedido | `Desktop\Pendientes-Sublimacion-4dic.pdf`: 93 prendas, 143 u., 49 pedidos, 33 diseños Ugly | a mano |
| Filtro por TIENDA en Despacho | en prod, `93bfee56` | código |
| Bloquear descargas de la BIBLIOTECA desde el celular | en prod, `3b4c5400`; también bloquea Producción (misma ruta) | código |
| ¿Hay pedidos pendientes duplicados? | 5 cancelados (6584, 6772, 6839, 6840, 6841), pagos → RECHAZADO, respaldo `crm.respaldo_duplicados_20261204` | base |
| ¿Por qué se duplican? → arreglarlo | `clave_envio` + candado en el formulario, en prod `2d80509e`; migración `crm_2026_12_04_pedidos_clave_envio` | código + base |
| Barrido de otros escenarios (productos/pagos duplicados) solo en lo pendiente | limpio; ver ESTADO-CRM | — |

## Cómo se probó que eran duplicados (y no compras repetidas)

- Mismo cliente, misma prenda, misma descripción, segundos de diferencia (2 s a 23 s): alguien que aprieta,
  espera y vuelve a apretar. No es doble clic (serían milisegundos).
- **El hash md5 de la foto del comprobante era idéntico** en 6583/6584 y en 6771/6772: es la misma foto subida
  dos veces. Esa es la prueba que zanjó la duda.
- Cero errores en `crm.eventos_sistema` en esos minutos: cada POST salió bien, no fue error + reintento.
- Dátil devolvió el **mismo número de factura** (001-002-000001894) las 4 veces de Segundo. Meta sí recibió 4 Purchase.

## Trampas que dejó la sesión

- **Una pestaña abierta conserva el código viejo.** Los pedidos de Xavier de esa noche salieron sin clave.
  Para que el arreglo cubra a alguien, tiene que recargar la página.
- `esNumeroOcupado` trataba **cualquier** 23505 como «número ocupado». Con un índice único nuevo en `pedidos`,
  eso habría reintentado con otro número y creado justo el duplicado. Ahora excluye `clave_envio`. **Cualquier
  índice único nuevo en `crm.pedidos` tiene que revisarse contra esa función.**
- `YAW1` es un cliente genérico (96 pedidos abiertos): no sirve para buscar duplicados por cliente.
- El celular `0984159804` lo comparten muchos pedidos de IND-XAV de clientes distintos: tampoco es una señal.
