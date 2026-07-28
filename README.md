# LaserUY — MVP

Plataforma web para cotizar y comprar piezas de corte láser: subir un archivo (SVG/DXF),
crear una pieza desde una plantilla (rectángulo, círculo, arandela) o hablar con una persona
por WhatsApp. Flujo completo: **Landing → Cotización → Carrito → Checkout → Confirmación**.

> **Nota sobre el diseño visual:** no recibí las referencias visuales mencionadas en el
> prompt (no llegaron adjuntas a la conversación), así que definí una identidad propia:
> estética técnica/industrial (fondo oscuro tipo taller, grilla de plano técnico, acento
> "láser" naranja, tipografía `Space Grotesk` para títulos e `IBM Plex Mono` para medidas
> y precios). Si tenés las referencias originales, decime y ajusto la paleta/tipografía
> para que coincida.

---

## 1. Cómo ejecutar el proyecto

```bash
npm install
npm run dev
```

Abrí `http://localhost:3000`. La base de datos SQLite se crea sola en `data/laseruy.db`
la primera vez que corre el servidor (no requiere configuración).

Variables de entorno opcionales (ver `.env.example`):

```bash
cp .env.example .env.local
# editá AUTH_SECRET con un valor propio para producción
```

Build de producción:

```bash
npm run build
npm run start
```

---

## 2. Tecnologías elegidas y por qué

- **Next.js 14 (App Router) + TypeScript**: un solo proyecto sirve tanto el frontend
  como los endpoints de API (`app/api/**/route.ts`), sin necesidad de levantar un backend
  separado. Es el stack más simple para un MVP que se puede desplegar gratis en Vercel
  con `git push`.
- **Tailwind CSS**: estilos utilitarios rápidos de mantener, sin CSS-in-JS ni build extra.
- **SQLite / Turso (`@libsql/client`)**: un único cliente que funciona en los dos
  modos sin cambiar código. En local, sin configurar nada, escribe a un archivo
  SQLite normal (`data/laseruy.db`). Si se definen `TURSO_DATABASE_URL` y
  `TURSO_AUTH_TOKEN` (gratis en [turso.tech](https://turso.tech), mismo dialecto
  SQL), usa esa base remota en su lugar — necesario para desplegar en Vercel u
  otro entorno serverless, donde el disco no persiste entre invocaciones. Los
  pedidos, ítems y **archivos (subidos y DXF generados) se guardan como base64
  directamente en la base de datos**, así no hay que administrar un bucket de
  almacenamiento aparte para el MVP.
- **`dxf-parser` / `dxf-writer`**: lectura y escritura de DXF sin depender de AutoCAD ni
  librerías nativas pesadas.
- **`svg-path-properties` + `fast-xml-parser`**: para medir longitud de trazo de forma
  exacta (incluye curvas Bézier y arcos), no solo aproximaciones por bounding box.
- **`opentype.js` + fuente stencil real (Allerta Stencil, open source)**: convierte el
  texto opcional de las plantillas en geometría de corte cuyas letras con "islas"
  (A, B, O, P...) no se desprenden.
- **`jose` + `bcryptjs`**: sesión por cookie firmada (JWT) y contraseñas hasheadas.
  Es la solución más simple y suficientemente segura para un MVP sin funcionalidades
  avanzadas de cuenta.
- **Zustand**: estado del carrito en el cliente, persistido en `localStorage` para que
  sobreviva a recargas de página.

---

## 3. Cómo funciona el cálculo de precios

Fórmula única (`lib/materials.ts` → `calculatePrice`):

```
precio = longitud total de corte (mm) × precio por mm (según material y espesor) × cantidad
```

- La longitud total de corte suma **todos** los contornos: exteriores, interiores,
  agujeros, líneas, curvas y el texto convertido a geometría.
- Si un archivo tiene varias piezas, se tratan como un único trabajo: la cantidad
  multiplica el archivo completo (no cada pieza por separado).
- Los precios por mm y por material/espesor están en `lib/materials.ts`, en un único
  array `MATERIALS`, fácil de editar a mano.
- La función `calculatePrice` es el único punto donde se calcula el precio final; ya
  tiene un lugar marcado (`discount`) para agregar descuentos por volumen en el futuro
  sin tocar el resto del sistema.
- El precio final siempre se **recalcula en el servidor** al confirmar el pedido
  (`app/api/orders/route.ts`), nunca se confía en el precio que manda el navegador.

---

## 4. Cómo se procesan los SVG y DXF subidos

**SVG** (`lib/geometry/svg.ts`):
1. Se parsea el XML preservando la estructura (grupos anidados, `transform`).
2. Cada forma (`path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`) se
   convierte a un `d` de `<path>` equivalente, para medir todo con una única rutina.
3. Se aplican las matrices de transformación acumuladas de los `<g>` padres.
4. Se detectan las unidades: si el archivo declara `width`/`height` con unidad física
   (mm, cm, in, pt, pc) se usa esa escala exacta contra el `viewBox`; si no hay unidad
   física explícita, se asume 1 unidad = 1 mm (convención habitual en exportaciones de
   software CAD/láser) y se le avisa al usuario en pantalla (`unitsAssumed`).
5. Si el ancho/alto resultante supera 1000×1000 mm, se rechaza.

**DXF** (`lib/geometry/dxf.ts`):
1. Se parsea con `dxf-parser` (entidades `LINE`, `LWPOLYLINE`/`POLYLINE` —incluyendo
   arcos por *bulge*—, `CIRCLE`, `ARC`, `ELLIPSE`, `SPLINE`).
2. La unidad se toma de la variable de sistema `$INSUNITS` del header; si no está
   presente, se asume que las coordenadas ya están en milímetros.
3. Como el navegador no puede previsualizar un DXF de forma nativa, se genera una
   vista previa en SVG a partir de las entidades ya parseadas.

En ambos casos, si el archivo no puede interpretarse (geometría inválida, XML/DXF
corrupto), la API devuelve un error claro y el archivo se rechaza.

---

## 5. Cómo se generan los DXF desde las plantillas

`lib/geometry/templates.ts` arma el contorno de cada forma como un `d` de SVG:
- **Rectángulo**: esquinas rectas o redondeadas (el radio se ajusta automáticamente si
  el valor ingresado es geométricamente imposible para el ancho/alto).
- **Círculo**: un único contorno.
- **Arandela**: dos círculos concéntricos (exterior e interior), validando que el
  diámetro interior sea siempre menor al exterior.
- **Texto** (opcional): se convierte a contornos vectoriales reales con `opentype.js`
  usando una tipografía *stencil*, se centra automáticamente y se escala para ocupar
  como máximo el 70% del espacio disponible.

Esos contornos se pasan a `lib/geometry/dxf-writer.ts`, que:
1. Separa cada subcamino (cada letra, cada agujero) para no unirlos con líneas rectas.
2. Muestrea cada subcamino como una polilínea.
3. Genera un DXF 2D estándar en milímetros con `dxf-writer`.

---

## 6. Dónde se guardan los pedidos y los archivos

Todo vive en **una sola base SQL** (ver `lib/db.ts`):

- `orders`: datos del pedido (cliente, total, estado, entrega).
- `order_items`: cada producto del carrito (material, espesor, cantidad, precios,
  longitud de corte, medidas).
- `files`: el archivo original subido por el usuario **y** el DXF generado (de subida
  o de plantilla), guardados como base64 y asociados a su `order_item`. Se pueden
  descargar vía `GET /api/files/[fileId]`.

**En local** no hace falta configurar nada: se usa un archivo SQLite en
`data/laseruy.db`.

**Para desplegar en Vercel** (o cualquier entorno serverless, donde el disco no
persiste entre invocaciones) hay que crear una base gratis en
[turso.tech](https://turso.tech) y definir dos variables de entorno en el proyecto
de Vercel:

```
TURSO_DATABASE_URL=libsql://tu-base.turso.io
TURSO_AUTH_TOKEN=el-token-que-te-da-turso
```

El código es exactamente el mismo en los dos casos (`@libsql/client` habla el mismo
protocolo SQLite tanto en local como contra Turso), así que no hay nada más que
migrar.

---

## 7. Qué queda preparado para el futuro (sin implementado en este MVP)

- **Pago online / Mercado Pago**: el pedido ya se guarda con estado (`status`) y total
  antes de cobrar; agregar Mercado Pago implica sumar un paso entre "Confirmar pedido"
  y la pantalla de confirmación, sin rehacer el checkout.
- **Descuentos por volumen**: hay un punto único (`calculatePrice` en
  `lib/materials.ts`) listo para sumar la lógica de descuento.
- **Panel de administración**: los pedidos ya están relacionalmente completos en SQL
  (`orders` + `order_items` + `files`), listos para leer desde un panel futuro.
- **Cuentas de usuario**: el sistema de auth es mínimo a propósito (login/registro por
  email y contraseña); los pedidos quedan asociados a `user_id` cuando hay sesión
  iniciada, o `null` como invitado.
- **Grabado láser / más formatos / más formas**: el motor de geometría separa
  claramente "parseo de origen" (SVG/DXF) de "plantillas", por lo que sumar una forma
  nueva o una capa de grabado no afecta al resto del sistema.

---

## 8. Estructura del proyecto

```
app/                    páginas (App Router) + endpoints de API
  page.tsx               landing
  subir-archivo/         flujo 1
  crear-pieza/           flujo 2
  carrito/  checkout/  confirmacion/[id]/
  cuenta/                 login / registro
  api/quote/upload        parseo de SVG/DXF subido
  api/quote/template      generación de plantillas + DXF
  api/orders               creación y consulta de pedidos
  api/auth/*                login/registro/sesión
  api/files/[fileId]       descarga de archivos guardados
components/             UI compartida (header, selectors, logo)
lib/
  geometry/              svg.ts, dxf.ts, templates.ts, dxf-writer.ts, matrix.ts
  materials.ts            catálogo de materiales y cálculo de precio
  db.ts / orders.ts       persistencia
  auth.ts                 sesión
  cart-store.ts           carrito (Zustand + localStorage)
assets/fonts/            tipografía stencil usada para el texto en piezas
```
