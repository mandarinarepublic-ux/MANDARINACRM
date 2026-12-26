# HANDOFF · 25-dic-2026 · IMPRIME ETIQUETAS (Zebra)

**Estado:** EN PRODUCCIÓN en `/dashboard/etiquetas`. Falta la primera impresión en papel.

## Qué pidió Rodrigo
1. Usar su Zebra para etiquetas adhesivas que van en las fundas de despacho.
2. Diseño en blanco y negro con logo y textos Cédula, Celular, Ciudad y Dirección.
3. La etiqueta GRANDE para las dos tiendas, con medidas editables.
4. Sección IMPRIME ETIQUETAS para elegir pedidos, solo los creados desde el 25-dic-2026.
5. Pestañas PENDIENTES y YA IMPRESOS, y que imprimir quede en la BITÁCORA.

Diseño: https://claude.ai/artifact/Mz2N8v1NVYRbu87maUogXe (la compacta 100 x 75 quedó descartada).

## Cómo quedó
| Pieza | Archivo |
|---|---|
| Diseño, medidas, QR, estado de impresión (puro) | `lib/etiqueta.js` |
| Consulta y registro en bitácora | `lib/db/etiquetas.js` |
| API GET / POST, solo ADMIN y DESPACHO | `app/api/etiquetas/route.js` |
| Pantalla | `app/dashboard/etiquetas/page.js` |
| Texto en la bitácora del pedido | `app/dashboard/pedido/[id]/page.js` (campo `ETIQUETA`) |
| Menú e Inicio | `lib/menu.js`, `components/inicio/TableroAdmin.js` |
| Logos en negro puro y fuente | `public/logos/etiqueta_*.png`, `public/fonts/archivo-etiqueta.woff2` |
| Pruebas | `tests/etiqueta.test.js` |

- Entran MANDARINA e INDSTORE, sin cancelados. La fecha de corte es `ETIQUETAS_DESDE` en `lib/etiqueta.js`.
- PENDIENTE o IMPRESO sale de `crm.logs_pedidos`, campo `ETIQUETA`. No hubo migración.
  «No salieron» anota `NO_SALIO`, que anula solo la última impresión.
- Chrome no avisa si se canceló el cuadro de impresión: se registra igual y la persona corrige con «No salieron».
- Si falla el registro, la pantalla avisa y permite registrar otra vez sin reimprimir.
- La medida (100 x 150 mm por defecto, ancho máximo 104) se guarda en el `localStorage` de cada computadora.
- Si algo no entra, `ajustarEtiquetas` achica la letra; nunca se corta.
- El courier solo sale si el pedido ya tiene guía.
- El logo negro de IND viene del favicon de indlovers.com, no del neón de `logo_indstore.png`.
- Dependencia nueva: `qrcode-generator`. El QR abre el pedido en el CRM y pide sesión.

## Qué está probado y qué no
- ✅ Con datos inventados en navegador: imprimir, pestañas, No salieron, fallo de registro, celular.
- ✅ PDF a la medida exacta en 100x150, 100x75 y 80x100 con direcciones largas.
- ✅ En producción: la lista carga el pedido real y su vista previa.
- ❌ Sin probar: papel en la Zebra y el registro en la bitácora de producción (no se imprimió un pedido real para no dejar un registro falso).
- `npm test`: 1505 pasan, 2 fallan desde ANTES de este trabajo (comprobado en el commit anterior):
  `tests/pedido-no-duplicado.test.js` y `tests/shopify-pedido-pendiente-inbox.test.js`.

## Qué sigue
1. Conectar la Zebra ZD230 por USB. El driver ZDesigner ya está en la laptop; no hace falta ZebraDesigner ni el VPS.
2. En Preferencias de impresión poner la medida del rollo (la misma que en el CRM) y calibrar el rollo.
3. En Chrome: ZDesigner ZD230, márgenes Ninguno, escala 100. Imprimir un pedido y ver que pase a YA IMPRESOS.
4. Preguntar a Rodrigo: medida real del rollo y en qué computadora se queda la Zebra.
5. Después, si la quiere sin el cuadro de Chrome: cola de etiquetas + programita en la compu de la Zebra. Sugerido: que salga sola al pasar a DESPACHO, no al vender.
