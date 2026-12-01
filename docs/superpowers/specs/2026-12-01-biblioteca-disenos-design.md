# Biblioteca de diseños y archivo de diseño por prenda

**Fecha:** 1-dic-2026 · **Estado:** borrador para aprobación de Rodrigo
**Maqueta aprobada:** https://claude.ai/artifact/7RAJ8V7P5WbXaqn2xAYxES (v3: «Diseño dentro de Producción»)
**Skills usados:** `superpowers:brainstorming`, `crm-mandarina`, `claude-api`, `impeccable` (crítica de la maqueta, ver §12)

---

## 1. Para qué y por qué

Mandarina hace **~1.000 prendas personalizadas al mes** (medido: 1.016 en los últimos 30 días en `crm.detalle_pedido`). Cada una necesita un archivo (.ai, .pdf, .psd, .pes, .dst, .emb) que hoy:

- **No queda enlazado al pedido.** `detalle_pedido.archivo_diseno` existe pero está **vacío en las 4.296 prendas**. Solo se guardan fotos de referencia (pecho, espalda, mangas), que sirven para *ver* pero no para *producir*.
- **Vive suelto** en computadoras y discos con nombres que no dicen nada ("edicion 7.pdf", "version 1.psd"). En el disco BACKMANDARINA había 6.225 archivos de diseño y 2.116 eran copias idénticas.
- **Se rehace o se busca a mano** cada vez que se repite un diseño (el Ugly Dr. Doom, el escudo del colegio, la chaqueta de Dragon Ball).

**Lo que Rodrigo quiere:** que un diseño hecho una vez se encuentre y se reutilice sin esfuerzo, que el taller baje el archivo correcto desde el mismo pedido, y que los diseños propios se puedan vender después en la tienda de vectores.

**Principio rector (palabras de Rodrigo):** *«el objetivo tampoco es cargar más de trabajo al diseñador»*. Todo lo que pida un paso extra al diseñador está mal diseñado.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
1. Una **biblioteca** dentro del CRM: buscar por lo que se ve (texto) y por foto, ver la muestra, bajar el archivo de cada área.
2. Que **cada prenda del pedido lleve su diseño** cuando ya existe: enlazado solo (producto del catálogo) o elegido por el vendedor al armar el pedido.
3. En **Producción**, la prenda muestra el diseño **habilitado para descargar**. Si es personalizado, subir el archivo final es **opcional y de un gesto**.
4. Todo archivo subido **entra solo a la biblioteca**: nombre, carpeta, muestra y etiquetas automáticas.
5. Desde la biblioteca, el admin puede **publicar** un diseño propio en la tienda de vectores (`Desktop\ind-vectores`).

**No-objetivos (por ahora)**
- Aprobación del cliente por WhatsApp desde el recuadro de diseño. Ya existe el subestado `ENVIADO_APROBACION` y se sigue usando como hoy. Se puede sumar después.
- Editar diseños dentro del CRM. Se diseña en Illustrator o Wilcom como siempre.
- Reordenar a mano las carpetas de Drive. La biblioteca encuentra por contenido, no por carpeta.

**Anti-objetivos (si pasa esto, fracasó aunque funcione)**
- Que el diseñador tenga que llenar formularios, nombrar archivos o etiquetar.
- Que producción **imprima o borde un archivo equivocado** (versión vieja, diseño base en vez del ajustado, otra talla).
- Que aparezcan pantallas nuevas obligatorias en el día a día. Rodrigo descartó «Esperando diseño» y «Subir diseño».
- Que un diseño de personaje o marca (Marvel, Disney, anime) termine **vendido** en la tienda de vectores.

## 3. Restricciones

- **CRM:** Next.js 14, Supabase `piingkecjgoisnxccvaa` schema `crm`, Vercel `mandarina-pro-sales`. Todo lo de la skill `crm-mandarina` aplica: siempre `main`; nunca `git add -A`; el tope de 1000 filas de PostgREST; `cache: 'no-store'`; armar `select` con `array.join(',')`; el menú tiene DOS superficies (`app/dashboard/page.js` y `app/dashboard/layout.js`); `.eq()` sobre `area` no sirve (guarda combinaciones, se usa `ilike`).
- **Quién ve qué:** el taller entra con rol `DISEÑO` + `usuarios.areas`. Hoy son David (SUBLIMACION, ESTAMPADO) y Christian Garzon (BORDADO). Rodrigo decidió que **todos los empleados ven toda la biblioteca**, incluidos personajes, bordados comprados y pedidos de clientes.
- **Legibilidad** (detector de impeccable sobre la maqueta): las pastillas y formatos de archivo van a **11 px como mínimo** y todo texto con **contraste ≥ 4,5:1** en el tema oscuro del CRM.
- **Celular:** buena parte del taller usa el celular. Las descargas pesadas (PSD de 100+ MB) deben avisar el tamaño antes.
- **Vercel:** una función no recibe cuerpos de más de ~4,5 MB. Los archivos suben **directo del navegador al almacenamiento** con URL firmada; ya se hace así con Cloudinary (`lib/subirImagen.js`) y con R2 en `ind-vectores` (`lib/r2.js`).
- **Nada de cracks ni instaladores** en la biblioteca (Rodrigo, 1-dic). En la carga inicial se excluye cualquier ruta con crack, patch, keygen, instalador o setup.

## 4. Enfoques considerados

### 4.1 Dónde vive la biblioteca
| Opción | A favor | En contra | Decisión |
|---|---|---|---|
| **Dentro del CRM** | Los empleados ya tienen usuario y rol; conecta directo con pedidos y producción | Más código en el CRM | ✅ **Elegida por Rodrigo** |
| En la tienda de vectores (`ind-vectores`) | Ya tiene R2, buscador y login | Los empleados no tienen cuenta ahí; no conoce los pedidos | Descartada |
| Programa externo (Eagle, Adobe Bridge) | Nada que construir | Solo funciona en cada PC, sin control de acceso ni enlace a pedidos | Descartada |

### 4.2 Dónde se guardan los archivos
| Opción | A favor | En contra | Decisión |
|---|---|---|---|
| **R2 como bóveda + Drive como respaldo nocturno** | ~$0,015/GB al mes, **descargas sin costo**, URLs firmadas, ya probado en `ind-vectores` | Los diseñadores suben por el CRM (no por una carpeta) | ✅ **Elegida** (Rodrigo: «podrían trabajar así») |
| Drive como principal | Los diseñadores guardan desde Illustrator en una carpeta | Token OAuth de una cuenta personal que caduca en silencio; límites de descarga; nombres sin control | Descartada |
| Cloudinary (lo de hoy) | Ya integrado | Cobra por almacenamiento y transformación; límites de tamaño por archivo en planes bajos | Descartada para archivos de diseño. **Las fotos de referencia siguen en Cloudinary** |
| Supabase Storage | Mismo proveedor que la base | Cobra salida de datos; la base ya se cayó por carga (23-sep) | Descartada |

Crecimiento estimado: 15–20 GB/mes → ~$8/mes en R2 a los dos años. Los 400 GB de Drive alcanzan para el respaldo durante ~1,5–2 años; habrá que revisarlo.

### 4.3 Búsqueda por foto
| Opción | Cómo | A favor | En contra |
|---|---|---|---|
| **A. Embeddings multimodales (Voyage AI) + `pgvector`** | Cada muestra se convierte en un vector; la foto del cliente también; se buscan los más cercanos en Supabase | La única que encuentra «lo parecido» aunque no tenga nombre; texto e imagen en el mismo espacio | Un proveedor nuevo (cuenta Voyage, clave). Anthropic no ofrece embeddings y recomienda Voyage. **Precio por verificar** antes de decidir |
| B. Solo Claude | Claude describe la foto del cliente con palabras y se busca con esas palabras en las etiquetas | Sin proveedor nuevo | Menos preciso con fotos borrosas o capturas; cada búsqueda es una llamada a un modelo grande (más lenta) |

**Recomendación: A.** **Decisión pendiente de Rodrigo** (abrir cuenta en Voyage). Si dice que no, B funciona como versión 1 y A se suma después sin rehacer nada.

## 5. Cómo funciona (lo decidido)

### 5.1 Los tres caminos de una prenda
1. **Producto del catálogo de Shopify** (hoy ~11 % de las prendas traen `shopify_variant_id`, p. ej. «CHAQUETA DRAGON BALL Z - CLASIC»). El admin enlaza **una vez** el producto con su diseño. Desde ahí cada pedido de ese producto llega con el diseño. Nadie hace nada.
2. **El vendedor elige el diseño** al armar el pedido. En la prenda hay un campo **Diseño** que busca en la biblioteca por texto o por foto. Si el cliente pide cambios (un nombre, otro color), marca **«lleva cambios»**.
3. **Personalizado sin diseño.** Llega a producción como hoy, con fotos y detalle. Subir el archivo final es **opcional**.

### 5.2 Lo que ve el taller en Producción
Se agrega **un solo bloque** dentro de la tarjeta de prenda que ya existe (`ItemCard` en `app/dashboard/produccion/page.js`). Lo demás no cambia (fotos, área, detalle, nota, subestados).

| Estado del bloque | Cuándo | Qué muestra |
|---|---|---|
| 🟢 **Diseño listo** | Diseño enlazado o elegido **sin** cambios | Muestra + nombre + **Descargar** (el formato de esa área: bordado baja .pes/.dst; estampado y sublimación, .pdf/.ai) |
| 🟡 **Diseño base · lleva cambios** | Elegido **con** cambios | Muestra + **Descargar base** + recuadro opcional «suelta aquí el archivo con los cambios». Cuando se sube, el bloque pasa a 🟢 con el archivo nuevo y la base queda solo en el historial |
| ⚪ **Sin diseño** | Personalizado sin elegir | Recuadro opcional «suelta aquí el archivo final» + «¿Ya lo tenemos?» (los parecidos a la foto de referencia, con **Usar este**) |

**Regla de seguridad:** el botón **Descargar** de producción siempre baja **el archivo fijado en esa prenda**: el último subido para esa prenda o, si no hay, el archivo exacto que se eligió al armar el pedido. Nunca baja «la última versión del diseño» ni una vieja. Ajustes de la crítica: §12 puntos 1, 2, 4, 5 y 11.

### 5.3 Qué pasa al soltar un archivo (cero trabajo extra)
Un gesto: arrastrar o tocar y elegir, también desde el celular. Sin formulario. El sistema:
1. Saca la **huella MD5**. Si ese archivo exacto ya existe, **no lo sube otra vez** y enlaza el existente.
2. Lo sube directo a R2 con URL firmada, con nombre automático: `PEDIDOS/AAAA-MM/<item_id> <producto> v<n>.<ext>`.
3. Lo enlaza a la prenda (`archivo_diseno` + tabla nueva, ver §6).
4. En segundo plano genera la **muestra** (.pdf y .ai con compatibilidad PDF; .psd; .pes/.dst dibujando las puntadas), las **etiquetas con IA** y el **vector** para buscar por foto.
5. El diseño queda en la biblioteca para la próxima vez.

Un `.emb` (Wilcom) **no se puede dibujar**: si llega solo, la muestra es la foto de referencia de la prenda. Si viene un .jpg al lado, se usa ese.

### 5.4 La biblioteca (pantalla de consulta)
Menú lateral → grupo **Diseño** → **Biblioteca**, y también en la rejilla de Inicio (las dos superficies).
- Buscador por texto (nombre, etiquetas, código de pedido, nombre de archivo) + **Buscar por foto**.
- Filtros: técnica (estampado DTF, vinil, sublimación, bordado), prenda, origen (propio, personaje, pedido de cliente, marca Mandarina).
- Ficha: muestra grande, **archivos por área** con tamaño, versiones, etiquetas (al tocarlas se busca), **pedidos donde se usó**, producto del catálogo enlazado.
- Solo admin: **Enlazar a un producto**, **Editar etiquetas/origen**, **Publicar en la tienda de vectores** (bloqueado si el origen es Personaje o Comprado a terceros).

### 5.5 Publicar en la tienda de vectores (fase 3)
Copia el archivo de R2 del CRM al bucket privado de `ind-vectores` y crea el registro en `tienda.disenos` con su categoría y precio. Bloqueo duro por `origen`.

## 6. Datos (propuesta; el detalle es del constructor)

Schema `crm` (mismo proyecto Supabase):
- **`disenos`**: id, **diseno_base_id** (nullable: si tiene, es una *variante*), nombre, técnica, prenda, origen (`propio` | `personaje` | `cliente` | `marca` | `tercero`), **origen_confirmado_por/en** (sin esto no se publica), etiquetas (text[]), descripción IA, creado_por, creado_en, publicado_tienda (bool), producto_shopify_id (nullable).
- **`diseno_archivos`**: id, diseno_id, r2_key, nombre_original, extensión, bytes, **md5 (único)**, versión, área destino (estampado/sublimación/bordado), **estado** (`sin_aprobar` | `aprobada`), subido_por, subido_en, item_id de origen (nullable).
- **`diseno_muestras`**: diseno_id, r2_key de la imagen (y una versión liviana para el celular), **vector** (`pgvector`) si se elige la opción A.
- **`prenda_diseno`**: **(pedido_id, diseño, área)** con la lista de item_id que cubre (ver «Respuestas de Rodrigo» en §12-bis) → diseno_id + **archivo fijado** (diseno_archivos.id), `lleva_cambios` (calculado del detalle y editable por el taller), `origen_eleccion` (`catalogo` | `vendedor` | `sugerencia` | `taller`), quién y cuándo. Un pedido de N prendas iguales comparte el bloque. `detalle_pedido.archivo_diseno` sigue guardando la URL o clave vigente para que **impresión y las pantallas que ya leen esa columna** sigan funcionando.
- **`descargas_diseno`**: quién bajó qué y cuándo (lo pidió Rodrigo al inicio).

RLS igual que el resto de `crm` (solo `service_role`). Todo acceso pasa por rutas del CRM con la sesión firmada.

## 7. IA: etiquetas y búsqueda

- **Etiquetas y descripción:** una llamada a Claude con visión por muestra, que pide JSON (`output_config.format`) con: qué se ve, colores, técnica probable, posición, si parece un personaje con derechos (marca la sugerencia de `origen`), palabras de búsqueda en español.
  - El CRM ya usa la API de Claude. Aplica lo aprendido allí: tomar el bloque `type === 'text'` y no `content[0]`; revisar `stop_reason`; validar el **tipo** de cada campo devuelto.
  - **Modelo:** por defecto `claude-opus-5-5` (calidad) con el parámetro `fallbacks` para rechazos. Etiquetar es una tarea simple y de volumen alto; `claude-haiku-5-5` costaría ~40 veces menos. **Decisión de Rodrigo** (ver §10).
  - **Carga inicial** (miles de muestras) por **Message Batches**: 50 % más barato, sin apuro.
- **Costo estimado por muestra** (imagen ~1.000×1.000 ≈ 1.300 tokens + instrucciones ≈ 1.600 de entrada, ~350 de salida con pensamiento):
  - Opus 5.5: ~$0,013 por imagen → **~$65 por 5.000**, **~$33 con Batches**. Día a día (~1.000/mes): ~$13/mes.
  - Haiku 5.5: ~$0,0003 por imagen → **~$1,70 por 5.000**. Día a día: centavos.
  - ⚠️ Antes se le dijo a Rodrigo «$5–15» para la carga inicial. Con Opus es más; con Haiku, menos. Hay que corregirlo al presentar.
- **Búsqueda por foto:** ver §4.3.

## 8. Carga inicial desde los discos

Ya hecho (carpeta `Desktop\REVISION-DISCOS`): inventario y huellas MD5 del disco BACKMANDARINA (`inventario-F2.json`), copia sin repetidos a Drive (`DISEÑOS MANDARINA\F - BACKMANDARINA`), lista de copias para Excel. Pendientes: `E:\Users\Familia Armas Molina` (permisos), 2 discos más y lo que ya hay en Drive.

La carga a la biblioteca **no es copiar todo**:
1. Un programa propone qué entra: diseños para producir. Fuera quedan mockups, plantillas, logos viejos y respaldos de laptops.
2. Agrupa en una ficha las **tallas** del mismo diseño (743 archivos con talla en el nombre solo en ese disco) y los formatos .ai/.pdf del mismo nombre.
3. Propone el `origen` (personaje, comprado a terceros como `anime aplicacion`, propio).
4. **Rodrigo aprueba la lista** antes de cargar.
5. Se suben a R2, se generan las muestras y se etiquetan por Batches.

## 9. Fases

1. **Bóveda + subida en la prenda + biblioteca básica.** R2, tablas, bloque de diseño en Producción (los tres estados), subida de un gesto con huella, búsqueda por texto sobre nombre y nombre de archivo, ficha y descarga con registro. *Arreglar antes* el campo de archivo del vendedor (§11).
2. **Elegir diseño en Nuevo pedido** + enlace producto↔diseño + muestras + **etiquetas IA** + carga inicial aprobada.
3. **Búsqueda por foto** («¿Ya lo tenemos?») + **publicar en tienda de vectores**.

Cada fase se puede usar sola.

## 10. Decisiones que le tocan a Rodrigo

1. **Modelo para etiquetar:** Opus 5.5 (~$33 la carga inicial con Batches, ~$13/mes) o Haiku 5.5 (~$2 y centavos al mes). Recomendación técnica: probar los dos con 50 muestras reales y elegir por calidad de búsqueda.
2. **Buscar por foto con Voyage AI** (cuenta y clave nuevas) o solo con Claude (§4.3).
3. ~~Respaldo a Drive~~ → decidido en §12-bis.6 (sin proceso nocturno en la fase 1).
4. ~~Sublimación por talla~~ → respondido: no.
5. ~~Bordado~~ → respondido: USB. Falta solo el modelo de máquina (lo confirma el constructor con el taller).

## 11. Hallazgo: el campo de archivo del vendedor descarta lo que se sube (por confirmar)

`components/pedido/BuscadorProductos.js` (`ArchivoCloudinary`, desde el 15-jun-2026, `f8780f23`) sube el archivo **directo a Cloudinary** y guarda en la prenda la **URL** (`https://…`). Pero `app/api/pedidos/route.js:269` vuelve a pasar ese valor a `uploadFileToCloudinary()`, que espera **base64**: arma `data:application/octet-stream;base64,https://…`, Cloudinary lo rechaza, el error lo atrapa el `catch` de fotos (`console.error('Photo upload error')`) y `archivo_diseno` se guarda **vacío**. A diferencia de las fotos, el archivo no tiene el atajo `if (data.startsWith('http')) return data`.

Coincide con lo medido: **0 de 4.296 prendas** con `archivo_diseno`. **Confirmar con un pedido de prueba** (skill `auditar-sin-supuestos`) antes de darlo por cierto. Si se confirma: los archivos que subieron los vendedores pueden seguir en Cloudinary (carpeta del pedido) y valdría la pena rescatarlos para la carga inicial.

## 12. Crítica de la maqueta (impeccable) y cambios que produjo

Revisión independiente con la rúbrica de impeccable: **21/40** en las heurísticas de Nielsen. Lo más bajo fue *prevención de errores* (1/4) y *recuperarse de errores* (1/4). Lo más alto: hablar como el taller, reconocer en vez de recordar y lo justo en pantalla (3/4). Fortalezas: no hay pantallas nuevas para el taller, los tres estados se leen de un vistazo y cada área baja su formato.

**Cambios que entran al diseño por esta crítica:**

1. **«Lleva cambios» no depende de una casilla.** Si la prenda tiene **detalle escrito** distinto del producto, el bloque nace en 🟡 aunque el vendedor no marque nada. El taller puede pasar de 🟢 a 🟡 con un toque («este pedido lleva cambios»). Así un «con VALE en la espalda» nunca llega como «Diseño listo».
2. **Cada prenda fija su versión.** Al elegir un diseño, la prenda guarda **el archivo exacto** (no «la última versión del diseño»). Lo que se suelta en el taller queda como **versión de esta prenda, sin aprobar**. Pasa a ser **la aprobada** del diseño cuando la prenda llega a **Listo** (el subestado que el taller ya marca), sin trabajo extra.
3. **Variantes, no diseños nuevos.** Lo que sale de un diseño base («Doom + VALE», «Escudo 2027») se guarda como **variante debajo de ese diseño**. La biblioteca muestra por defecto los diseños base, con «N variantes». Así no se llena de casi duplicados a 1.000 prendas por mes.
4. **Un diseño por prenda Y por área.** Una chaqueta `ESTAMPADO + BORDADO` puede llevar escudo bordado y nombre estampado. Cada área ve **solo su bloque** y su estado. (`detalle_pedido.area` guarda combinaciones: se separa por `+`, como ya hace `parseSubestadoP`.)
5. **«Usar este» (sugerencia por parecido) deja la prenda en 🟡 «base sugerida, revisar»**, nunca en 🟢. Registra quién lo eligió y se puede **Quitar**.
6. **Celular:** el texto dice **«Toca para subir»** (en el celular no hay arrastrar). Antes de bajar se ve **el peso**. Hay una **vista previa liviana** para confirmar sin bajar 140 MB. Las subidas y descargas tienen estados de **error y reintento** visibles en el bloque.
7. **Formato según el área, sin preguntar:** Bordado baja el formato de su máquina (.dst Tajima / .pes Brother, ver §10). Estampado y sublimación bajan el .pdf para imprimir; el .ai queda como «editable».
8. **El origen «personaje» lo confirma una persona.** La IA solo *sugiere*. **Publicar en la tienda** exige que el admin haya confirmado el origen como «propio». Lo que no está confirmado cuenta como bloqueado.
9. **Para el admin:** una lista **«Agregado esta semana»** en la biblioteca, para unir duplicados y confirmar orígenes, y el **registro de descargas** visible en la ficha.
10. **Vendedor:** desde Buscar por foto y desde la ficha hay un botón **«Usar en este pedido»** que vuelve al pedido sin perderlo. La foto se puede tomar **del chat del cliente** en el inbox (está en la misma Supabase) en vez de subirla otra vez. El campo Diseño sugiere los últimos usados con ese producto.
11. **Pedidos grandes** (38 chaquetas con el mismo escudo): un solo bloque de diseño **por pedido y diseño** con «aplica a 38 prendas». No son 38 descargas.

**Preguntas que la crítica dejó abiertas** (van a §10):
- En sublimación de prenda completa, ¿el archivo cambia por talla (molde S/M/L)? Si es así, «Diseño listo» debe ser por talla.
- ¿A dónde llega el archivo de bordado: la PC conectada a la máquina, un USB, una carpeta compartida? Bajarlo al celular casi no sirve.

## 12-bis. Decisiones tomadas tras la revisión del constructor (marcadas: *decisión técnica de Claude*, Rodrigo puede cambiarlas)

1. **`detalle_pedido.archivo_diseno` guarda una ruta del CRM**, por ejemplo `/api/disenos/archivo/<id>`, que pide la sesión y firma la descarga de R2 en el momento. Nunca guarda una URL firmada (caduca) ni la clave de R2 (no se abre). La hoja impresa muestra el **nombre del archivo y la versión**; un QR a esa ruta queda para después. *Decisión técnica.*
2. **El campo «Subir archivo de diseño» del vendedor se reemplaza**: en la fase 1 sube a R2 por el mismo flujo del §5.3 (huella, nombre automático, enlace a la prenda). En la fase 2 se suma «Elegir de la biblioteca» en el mismo lugar. Cloudinary queda solo para fotos. Antes de la fase 1 se revisa si hay archivos de diseño en la carpeta de Cloudinary de los pedidos desde el 15-jun para rescatarlos. *Decisión técnica.*
3. **«Lleva cambios» con datos reales.** Medido el 1-dic: en **446** prendas del catálogo, el **82 %** trae detalle escrito y casi siempre solo repite el producto («DRAGON BALL», «HOODIE SPIDERMAN», «Pedido Shopify #1111»). La regla «detalle no vacío ⇒ 🟡» volvería ámbar casi todo. Por eso: **cuando el vendedor elige un diseño, debe tocar una de dos opciones, «Igual al diseño» o «Lleva cambios», sin ninguna marcada por defecto** (un toque; no se puede seguir sin elegir). Los pedidos que entran solos desde la tienda web nacen 🟢. El taller puede pasar 🟢→🟡 con un toque. *Decisión técnica*, reemplaza §12.1.
4. **Qué significa «aprobada».** Al marcar **Listo**, el archivo fijado en la prenda pasa a `aprobada` y se vuelve **el archivo por defecto** cuando otro vendedor elige ese diseño (o esa variante). El enlace producto↔diseño del catálogo **no cambia solo**: lo cambia el admin. **Deshacer Listo** (`MS_DESHACER_LISTO`) lo regresa a `sin_aprobar` si no se aprobó en otra prenda. Un archivo subido en una prenda ⚪ crea un **diseño nuevo** con origen `cliente` sin confirmar. Uno subido en una 🟡 crea una **variante** del base, aunque solo cambie un nombre. *Decisión técnica.*
5. **Quién ve y quién sube.** Ven la biblioteca **todos los usuarios con sesión**, como pidió Rodrigo. Suben o cambian el diseño de una prenda: **DISEÑO** (con sus áreas), **ADMIN** y el **vendedor** dueño del pedido mientras lo arma. CORTE y DESPACHO solo consultan y descargan. *Decisión técnica.*
6. **Respaldo a Drive:** en la fase 1 **no** hay proceso nocturno. R2 se configura con **versionado de objetos** y nada se borra de verdad (borrar = marcar). El archivo histórico ya está en Drive. Se revisa en la fase 3. *Decisión técnica.*

### Respuestas de Rodrigo (1-dic, tras la revisión del constructor)
- **Pedidos con nombres distintos** (chaquetas de colegio): el diseñador arma **un solo archivo con todos los nombres**. Por eso el bloque de diseño es **por pedido + diseño + área**, no por fila. Todas las filas de `detalle_pedido` de ese pedido que comparten diseño y área apuntan al mismo archivo fijado. Al soltar un archivo en el bloque, se fija en todas esas filas. Reemplaza la clave `(item_id, área)` del §6.
- **Sublimación por talla: no.** Un archivo sirve para todas las tallas. «Diseño listo» es por diseño.
- **Bordado llega por USB.** El taller baja el archivo en una PC y lo pasa a la máquina en memoria USB. Para Bordado, el botón es **«Descargar para USB»**: baja el formato de la máquina con un **nombre corto y sin espacios ni tildes** (las bordadoras suelen cortar o rechazar nombres largos), por ejemplo `A7310B.DST`. El nombre completo queda en la biblioteca. El constructor confirma con el taller el modelo de la máquina y su límite de nombre.
- **Una sola biblioteca** para MANDARINA, INDSTORE y YAW.

## 13. Lo que queda al constructor

- Esquema exacto de tablas e índices, nombres de rutas API, librería para dibujar .pes/.dst, cómo convertir .ai/.psd en imagen dentro de Vercel o en un proceso aparte.
- Dónde corre lo pesado (muestras, IA, vectores): cola en Supabase (`pg_cron`) + ruta de Vercel, o un worker aparte. Debe reintentar y dejar registro en `crm.eventos_sistema`.
- Pruebas (`node --test`) del armado de nombres, la elección del «archivo vigente», el bloqueo de publicación por origen y la deduplicación por MD5.
