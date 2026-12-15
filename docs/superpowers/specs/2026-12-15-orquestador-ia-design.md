# ORQUESTADOR IA: armar mesas de sublimación desde el CRM

Fecha: 15-dic-2026 · Estado: **aprobado por Rodrigo (15-dic)** · Tamaño: proyecto

## Para qué

Hoy las mesas de sublimación se arman con scripts de Python en la laptop de Rodrigo
(`illustrator-vectorizar/rollo-cercano.py`) y los artes viven en una carpeta de esa laptop.
Rodrigo quiere hacerlo desde el CRM: elegir o subir el arte, poner tallas y cantidades, dar
clic y bajar los PDF. Lo que pidió, en sus palabras:

- subir frente, espalda y mangas, seleccionar tallas y cantidad, y que arme la mesa;
- elegir de la Biblioteca o subir uno nuevo ahí mismo, «para que siempre queden en un solo lugar»;
- guardar por diseño qué es frente, espalda y mangas, como selección **opcional**: «a veces
  necesito solo frente o solo mangas»;
- por ahora a mano; después se automatiza con los pedidos.

## Metas, fuera de alcance y lo que sería un fracaso

**Metas:** pasar de artes + cantidades a PDF imprimibles sin la laptop de Rodrigo ni la terminal;
que cada arte se suba una sola vez.

**Fuera de alcance ahora:** leer los pedidos pendientes; descontar stock o piezas sueltas; generar
artes con ChatGPT; moldes entallados; mandar el PDF al proveedor. Nada cambia el estado de un pedido.

**Fracaso aunque funcione:** una pieza que no sale y nadie se entera; una talla impresa con una
medida inventada; un arte guardado fuera de la Biblioteca.

## Alternativas

| opción | a favor | en contra |
|---|---|---|
| **A mano primero (elegida por Rodrigo)** | se usa ya, sirve también para stock | se copian los datos del pedido |
| Desde los pedidos | evita errores al copiar | exige enlazar producto con diseño; más largo |

Dónde se arma el PDF (decisión de quien construye):

| opción | a favor | en contra |
|---|---|---|
| **En el navegador (elegida)** | sin costo ni servidor nuevo | pide computadora con buena memoria |
| En Vercel | nada en el equipo del usuario | PDF de ~110 MB y artes de 5400×8100: no caben en sus límites |
| En el VPS | reusa el Python tal cual | abre un servicio nuevo y deja al CRM dependiendo del VPS |

## La pantalla (`/dashboard/orquestador`)

Menú grupo `taller`, roles ADMIN y DISEÑO, solo computadora. El recorrido lo definió Rodrigo (15-dic):

1. **Proyecto de sublimación.** Se escribe el nombre; la fecha se agrega sola (hora de Ecuador).
2. **Productos.** «Agregar producto» tantas veces como haga falta (Dr. Doom, Bruja Escarlata...). Cada uno:
   - sus artes: frente, espalda, mangas, buscados en la Biblioteca o subidos ahí mismo. Los archivos
     sin marcar se marcan ahí y quedan guardados. Las piezas son opcionales: solo frente, solo mangas;
   - sus tallas: casillas de selección múltiple y, en cada talla marcada, una caja de cantidad;
   - pedido o nota, opcional, que sale en la etiqueta de cada pieza.
3. **Generar.** Muestra un resumen rápido, sin cargar los artes: cada mesa como una hoja de 158 × hasta
   500 cm con recuadros a escala que dicen «FRENTE · DR. DOOM · L», más los metros estimados, el número
   de mesas y el corte por talla. De aquí se puede volver a editar.
4. **Aceptar.** Se elige la carpeta donde guardar, aparece la barra de progreso («mesa 3 de 8») y los PDF
   se van guardando ahí. **Un PDF por mesa** (decisión de quien construye): todas juntas pasarían de 1 GB.
   El acomodo es exactamente el del resumen aceptado.

Elegir carpeta funciona en Chrome y Edge; en otro navegador los PDF bajan a Descargas. Si se corta a la
mitad, el proyecto sigue guardado y se retoma desde la mesa que faltó.

## Datos (SQL aditivo)

- `crm.diseno_archivos.piezas text[]`, null por defecto. Valores: `frente`, `espalda`, `manga`,
  `manga_izq`, `manga_der`. Es **lista** porque `md5` es único y un mismo archivo a veces sirve de
  espalda y de manga (Batman Gold, Marvel Spider). Null = sin marcar; la Biblioteca sigue igual.
- `crm.medidas_sublimacion` (talla, ancho y alto del cuerpo, ancho y alto de la manga). Arranca con
  las tallas en uso; un ADMIN agrega o corrige desde la pantalla:

| talla | cuerpo | manga | | talla | cuerpo | manga |
|---|---|---|---|---|---|---|
| XS | 56×63 | 48×56 | | 2XL | 72×80 | 62×70 |
| S | 58×65 | 52×57 | | 3 años | 39×42 | 33×35 |
| M | 62×68 | 53×62 | | 4 años | 42×45 | 36×37 |
| L | 64×72 | 56×63 | | 6 años | 45×51 | 41×43 |
| XL | 70×76 | 60×68 | | | | |

- `crm.orquestador_proyectos`: nombre, fecha, productos, medidas usadas, acomodo, metros, quién y cuándo. Los PDF
  no se guardan: se vuelven a armar iguales desde ahí.

Niño 8, 10, 12 y 3XL no tienen medida confirmada: salen deshabilitadas hasta que un ADMIN la ponga.

## Reglas del acomodo (las de `rollo-cercano.py`)

Ancho 158 cm, largo máximo 500, separación 2, margen izquierdo 2, derecho 1, arriba y abajo 3. Las
piezas se pueden girar 90°. Cada prenda queda en la misma mesa o en la siguiente. Etiqueta en espejo
junto a cada pieza: pedido o nota, talla, pieza y diseño. El arte no se espeja. Imagen a 150 dpi, sRGB.

Antes de mostrar el resumen se comprueba que las piezas puestas sean exactamente las pedidas, sin
encimarse ni salirse. Si algo no cuadra, no deja aceptar y se dice qué pieza falla.

Avisos antes de armar:
- **Falta una pieza marcada:** no arma; se sube, se desmarca o, si falta la manga, se elige usar la espalda.
- **Arte chico** (menos de 60 px por pulgada al tamaño final): avisa, deja seguir.
- **Arte que se deforma** más de 50 % al estirarlo a la talla: avisa, deja seguir (los artes en uso, de proporción 2:3, ya cambian entre 30 y 46 %).

## Carga inicial

Los artes de impresión de `PROYECTO UGLY 6-DIC/ARTES` (61 entradas, 6,5 GB con originales y versiones
viejas) entran a la colección `mandarina` con su pieza marcada. Solo el archivo que usan hoy las mesas,
no los borradores. Si un diseño ya está en la Biblioteca, se le agregan los archivos, no se duplica.

## Restricciones y pendientes al construir

- Los archivos van directo entre navegador y R2 con URL firmada. **Por comprobar:** que R2 permita al
  navegador leer el archivo (CORS de GET), no solo subirlo.
- La ruta de descarga actual registra cada bajada en `descargas_diseno`; leer un arte para armar no
  debe contarse como descarga.
- El repo tiene cambios de Biblioteca sin confirmar y un commit de correo (`fb6d5fbf`) sin subir.
  Hay que resolverlos antes del despliegue para no publicarlos por accidente.
- Doctor Doom se imprime hoy con un ajuste propio en el alto del frente. Aquí se estiraría como los
  demás; su ajuste queda para después.

## Cómo se sabe que quedó bien

Armar en la pantalla un proyecto conocido (las 5 prendas JAC de hoy) y comparar con el PDF de Python:
mismas 20 piezas, mismas medidas, largo total parecido. Además, pruebas del acomodo en `tests/`.
