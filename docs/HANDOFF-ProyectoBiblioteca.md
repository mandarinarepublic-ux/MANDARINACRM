# HANDOFF — ProyectoBiblioteca (Biblioteca de diseños del CRM)

> Última actualización: **5-dic-2026**. Este es el documento vivo del proyecto: actualízalo aquí, no abras
> uno nuevo por fecha. El detalle técnico de la app está en `docs/ESTADO-CRM.md` (sección «BIBLIOTECA de
> diseños»), en el spec y en el plan de la fase 1.

## Qué es

Todos los diseños de la fábrica (bordados, artes de sublimación y estampado) en un solo lugar dentro del
CRM: `crm.apps.mandarinaec.com/dashboard/biblioteca`. Sirve a las 3 tiendas. Cada diseño junta sus
formatos y tallas, tiene foto y se enlaza a las prendas de los pedidos.

| pieza | dónde |
|---|---|
| Spec (aprobado 1-dic) | `docs/superpowers/specs/2026-12-01-biblioteca-disenos-design.md` |
| Plan fase 1 | `docs/superpowers/plans/2026-12-02-biblioteca-disenos-fase1.md` |
| SQL | `docs/sql/2026-12-02-biblioteca-disenos.sql`, `docs/sql/2026-12-02-biblioteca-franquicias.sql` |
| Maqueta | https://claude.ai/artifact/7RAJ8V7P5WbXaqn2xAYxES |
| Archivos | Cloudflare R2, bucket `crm-disenos`: `disenos/<md5>.<ext>`, fotos `muestras/<md5>.webp`, manifiestos `cargas/*.jsonl` |
| Base | Supabase `piingkecjgoisnxccvaa`, schema `crm`: `disenos`, `diseno_archivos` (único por `md5`) |
| Scripts de carga desde discos | `Desktop\REVISION-DISCOS\biblioteca\` (fuera del repo) |

## Estado al 5-dic-2026 (medido en la base)

| colección | diseños | con foto | archivos | GB |
|---|---|---|---|---|
| Bordados propios | 41.798 | 41.718 | 50.616 | 5,4 |
| Anime y personajes (comprado a terceros: **uso interno, no revender**) | 2.482 | 2.481 | 27.099 | 3,8 |
| Mandarina | 1.028 | 978 | 1.153 | 20,4 |
| Otras carpetas | 960 | 957 | 1.055 | 25,5 |
| Subidos desde pedidos | 20 | 0 | 20 | 0 |

Ningún diseño vivo quedó sin archivos. Los bordados propios están ordenados por **categoría**: clientes,
colegios, empresas, diseños, otros.

### Qué ya está en producción
- Fase 1 (2-dic): biblioteca, ficha, enlace diseño ↔ prenda, archivo del vendedor que ya no se pierde,
  bajar por USB para bordado. Probada de punta a punta con `MAN-PRB-0001` (ya borrado).
- Vistas previas (2-dic, `10b9d2ff` + `f8172d48`): rejilla de fotos y visor grande. La foto se sirve por
  `GET /api/disenos/muestra/<md5>` (302 a URL firmada).
- Subir desde la pantalla (4-dic, `0acdca0c`): «⬆️ Subir diseños» y «➕ Agregar archivos», solo ADMIN y DISEÑO.
  Solo desde la computadora.
- Filtro «Tipo de archivo» (7-dic): las opciones salen de lo cargado (vista `crm.biblioteca_tipos`,
  `docs/sql/2026-12-07-biblioteca-tipos.sql`); un formato nuevo aparece solo. JPEG cuenta como JPG. Se combina
  con búsqueda, colección y franquicia.

## Discos: qué se cargó y si se pueden depurar

| disco | qué se cargó | ¿se puede depurar? |
|---|---|---|
| **J: BACKMANDARINA** | carga masiva: anime, mandarina, otras, `RESPALDOS\Bordados` | ⚠️ sin verificar archivo por archivo (no estaba conectado). Correr `verificar-disco.mjs J:\` antes |
| **F: RESPALDOS** (488 GB) | `WebMandarina\BORDADOS`, el resto de bordados, arte AI/PDF/EPS/PSD/SVG | ✅ **diseños sí**: 36.227 de 36.228 están en R2 por md5 (el que falta es `Bordados\RELIGIOSOS\divino.EMB`, de 0 bytes). ❌ **No borrar todavía**: 2.459 JPG/PNG (5,3 GB) que no se subieron, 68 MP4 + 17 Camtasia (~6 GB) y `F:\DriveCache` (33 GB, la caché de Google Drive de esta PC) |
| **G:** (flash de la bordadora) | `santi` (2.724 diseños) y el resto (8.101 diseños) | diseños sí. Lo que no subí: fotos de WhatsApp de clientes, archivos `.rd` del láser, manuales, Word |
| E: | nada (es la partición de sistema de una laptop vieja) | pendiente |
| I: (229 GB) y 3 discos de laptops viejas | nada | pendiente |

La verificación de F: está en `REVISION-DISCOS\biblioteca\verificacion-F.json` (lista exacta de lo que falta).

## Cómo cargar un disco nuevo (receta probada)

Todo en `Desktop\REVISION-DISCOS\biblioteca\`. Las llaves de R2 **nunca** van a un archivo: las inyectan
`lanzar.sh` / `con-llaves.sh`.

1. **Inventario con md5:** `node inventario-g.mjs 'X:\' <subcarpeta|''> inventario-X.json`
2. **Catálogo** (archivo → diseño, junta formatos y tallas): `TODO_PROPIOS=1 node catalogo-f.mjs inventario-X.json catalogo-X-todo.json`
3. **Ordenar y filtrar:** copiar `ordenar-g.mjs`. Quita lo que ya está (md5 en `registro-*.jsonl`) y lo que no
   es diseño, pone la categoría por carpeta y separa los archivos que solo tienen número.
4. **Subir a R2:** `CATALOGO=catalogo-X.json ETIQUETA=X timeout 580 ./lanzar.sh 'X:\' todas 6`, por tramos
   hasta `LISTO`. Retoma sola.
5. **Manifiesto:** `./con-llaves.sh manifiesto.mjs registro-X.jsonl registro-X`
6. **Fotos:** `PYTHONIOENCODING=utf-8 timeout 580 .venv-muestras/Scripts/python.exe muestras.py X:/ 4`, por
   tramos. Luego `./con-llaves.sh subir-muestras.mjs`.
7. **A la base:** en Chrome, con sesión ADMIN en `/dashboard/biblioteca`, hacer POST en bucle a
   `/api/admin/biblioteca-carga` con `{manifiesto:'cargas/registro-X.jsonl', desde, cuantos:400}`. Después, otro
   bucle a `/api/admin/biblioteca-muestras` con `{manifiesto:'cargas/muestras.jsonl', desde, cuantos:3000}`.
8. **Verificar** con SQL (diseños = líneas del registro, 0 vacíos) y, antes de depurar el disco,
   `node verificar-disco.mjs 'X:\'`.

## Trampas que ya costaron

- ☠️ **La subida en segundo plano se muere sola** a los ~2 min (`run_in_background` y `nohup`). Hay que correr
  en primer plano con `timeout 580` por tramos.
- ☠️ **`subir.mjs` lee cada archivo entero a RAM.** Con AI/PSD/PDF grandes, usar `POR_DISENO=1` y paralelo 2:
  la PC tiene 8 GB y la carga se cayó por memoria.
- ☠️ **El catálogo partía cada TALLA en un diseño aparte**: se juntaron 2.041 fichas. Respaldo:
  `crm.respaldo_disenos_tallas_20261202`.
- ☠️ **Las letras de los discos cambian al reiniciar.** Identifica el disco por su **etiqueta** (`Get-Volume`).
- ☠️ **Los heredocs de bash se comen las barras invertidas.** Escribe los scripts con la herramienta de
  archivos, no con `cat <<EOF`.
- **Fotos:**
  - El `.EMB` de Wilcom trae su miniatura en el flujo OLE `TRUEVIEW_ICON` / `DESIGN_ICON`.
  - El EPS de Illustrator trae un TIFF que Pillow no abre; se lee con `pymupdf.Pixmap`.
  - El arte claro sobre fondo transparente va sobre fondo oscuro.
- **Documentos que no son diseños** (cotizaciones, hoja de pedidos, CV, certificados, solicitud de crédito,
  manuales): 38 ocultos con `eliminado=true`. Respaldo: `crm.respaldo_biblioteca_documentos_20261202`. Siguen
  en R2. Las carpetas **PEDIDOS** son arte de prendas de clientes y **se quedan**.
- ⛔ **Nada de Wilcom crack ni instaladores** (`Bordados\Respaldo\CD1`). Se excluyen siempre.
- **Fotos de WhatsApp y del celular de clientes** (`wamid…`, `IMG_…`, nombres uuid) no se suben.

## Pendientes

1. **Decidir sobre las 2.459 imágenes de F:** subirlas a la Biblioteca o copiarlas a Drive. Hay que hacerlo
   antes de depurar F:.
2. **Verificar J: archivo por archivo** (`verificar-disco.mjs`) cuando se conecte. Ahí está el texto de los PDF
   que no se revisó.
3. **Ordenar «Otros» por tema** (~2.200 sueltos de santi y los de F:/G:), como se hizo con el anime.
4. **Etiquetas con IA para ~2.400 «Sin identificar».** Con Haiku: a esta escala, Opus cuesta $250-500 y Haiku
   ~$11. Se necesita una llave de la API de Claude.
5. **Discos I:, E: y los 3 de laptops viejas.**
6. **«005 RF»:** se ofreció emparejar DST + EMB del mismo nombre que están en carpetas de la misma fecha. Sin
   respuesta.
7. **Rotar la llave de R2** (se usó en la terminal durante la carga).
8. **Fase 2 del spec:** buscar por foto, versión aprobada, publicar en la tienda de vectores (bloqueado para
   personajes).
