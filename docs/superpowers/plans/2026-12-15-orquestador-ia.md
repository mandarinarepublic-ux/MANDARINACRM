# ORQUESTADOR IA Implementation Plan

**Goal:** armar mesas de sublimación (PDF de 158 cm × hasta 500) desde el CRM, con los artes en la Biblioteca.

**Architecture:** lógica pura y probada en `lib/orquestador.js` (piezas, acomodo, revisión) y `lib/mesaPdf.js`
(bytes del PDF). El navegador baja los artes de R2 con URL firmada, los reduce con canvas y guarda un PDF por
mesa. El servidor solo guarda datos y firma URLs.

**Tech Stack:** Next 14, Supabase (`crm`), R2, `node --test`. Sin dependencias nuevas.

**Spec:** `docs/superpowers/specs/2026-12-15-orquestador-ia-design.md`. **Ejecución:** nativa, Rodrigo dijo «PROCEDE».

## Global Constraints

- Ancho 158, largo máx. 500, separación 2, márgenes 2 (izq.), 1 (der.), 3 (arriba y abajo). 150 dpi, sRGB.
- Cada prenda en una mesa o en la siguiente. Etiqueta en espejo. El arte no se espeja.
- Roles ADMIN y DISEÑO; medidas las edita solo ADMIN. Solo computadora.
- `lib/` con prueba importa con ruta relativa. `select` con `array.join(',')`. Textos en español con tuteo.
- Se trabaja en un worktree desde `origin/main`: NO publicar `fb6d5fbf` (correo) ni los cambios sueltos de Biblioteca.

## Review Focus

1. Talla sin medida (niño 8, 10, 12, 3XL) → no arma y nombra la talla.
2. Pieza marcada sin arte → no arma y nombra producto y pieza.
3. Cantidad vacía, 0, negativa o decimal → no cuenta como prenda; nunca crea piezas de más.
4. Una medida más grande que la mesa → la rechaza al guardar y al armar, sin colgarse.
5. Se corta a la mitad → las mesas ya guardadas quedan anotadas y solo se hacen las que faltan.

## Tareas

### 1. Lógica pura: `lib/orquestador.js` + `tests/orquestador.test.js`
Produce:
- `PIEZAS = ['frente','espalda','manga_izq','manga_der']`, `MARCAS = ['frente','espalda','manga','manga_izq','manga_der']`
- `arteDe(producto, pieza) → arte|null` (`manga_*` cae en `manga`)
- `piezasDeProyecto(productos, medidas) → [{id, prenda, producto, pieza, talla, w, h, arteId, etiqueta}]`
- `revisarProyecto({nombre, productos}, medidas) → {errores:[], avisos:[]}`
- `acomodar(piezas, {intentos=400, ventana=2, semilla=7}) → {mesas:[{largo, piezas:[{id,x,y,ancho,alto,girada}]}], cm}`
- `verificarAcomodo(piezas, acomodo) → string[]`; `resumenCorte(productos)`; `validarMedida(m)`; `medidaImagen(bytes) → {ancho, alto}|null`

Pruebas: los cinco puntos de Review Focus 1 a 4; ninguna pieza se encima ni se sale; ninguna prenda salta más de una
mesa con 86 prendas; el caso JAC (5 prendas, 20 piezas) no usa más largo que Python (659 cm) + 5 %.

### 2. PDF: `lib/mesaPdf.js` + `tests/mesa-pdf.test.js`
- `armarPdfMesa({largo, imagenes, colocadas, etiquetas}) → Uint8Array[]` (trozos, sin juntar todo en memoria)
- Prueba: página de 158 cm × largo en puntos, una imagen por arte y orientación, `startxref` y offsets correctos.

### 3. Base y rutas
- `docs/sql/2026-12-15-orquestador.sql`: `diseno_archivos.piezas`, `medidas_sublimacion`, `orquestador_proyectos`.
- `lib/db/orquestador.js` y rutas `app/api/orquestador/{medidas,proyectos,proyectos/[id],arte/[id]}`, y
  `PATCH /api/disenos/archivo/[id]/piezas`. Prueba: todas exigen sesión y rol.

### 4. Pantalla
- `app/dashboard/orquestador/page.js`, `components/orquestador/*`, `lib/mesaNavegador.js` (canvas y carpeta), menú.
- Marca de pieza también en la ficha de la Biblioteca.

### 5. Publicar y cargar
- `npm test`, `npm run build`, push solo de estos commits, verificar el despliegue por commit.
- Cargar los artes de ARTES marcados, armar el proyecto JAC en producción y comparar con el PDF de Python.
- Actualizar `docs/ESTADO-CRM.md`.
