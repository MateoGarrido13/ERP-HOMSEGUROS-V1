# Spec: Cotizar: elegir ramo y seleccionar o crear cliente (ERP-87 y ERP-89)

| | |
|---|---|
| **US** | ERP-87 (CU-09 Elegir ramo) y ERP-89 (CU-10 Seleccionar o crear cliente) · Jira: https://garridomateosys.atlassian.net/browse/ERP-87 y https://garridomateosys.atlassian.net/browse/ERP-89 |
| **Épica** | Multicotizador (feature `F-multicotizador-auto`, ver `docs/specs/INDEX.md`) |
| **CU origen** | CU-09 `docs/casos-de-uso/PAS/multicotizador/CU-09-Multicotizador_Elegir_Ramo.md` · CU-10 `docs/casos-de-uso/PAS/multicotizador/CU-10-Multicotizador_Seleccionar_o_Crear_Cliente.md` |
| **Tipo** | Pantalla/UI · Datos/backend (migración de `asegurado`, lectura y chequeo de unicidad del documento dentro del PAS; la cotización en curso no persiste nada) |
| **Estado** | Aprobada (2026-11-30, Yaco) |
| **Autor** | Carril FRONT con IA |
| **Revisor** | Revisión independiente de la migración el 2026-11-30 (revisor sin contexto previo): "apta con condiciones", condiciones C1 a C6 incorporadas en 4.3. Aprobada por Yaco el 2026-11-30; PA-11 confirmada con Mateo según informó Yaco. Se repite la revisión independiente sobre la migración escrita y antes de mergearla |
| **Fecha** | 2026-11-27 (creada 2026-11-26) |

## 1. Contexto y objetivo

Hoy el PAS no tiene forma de empezar una cotización: no existe la pestaña "Cotizar" ni las pantallas de ramo y cliente. ERP-87 (CU-09) es la primera pantalla del flujo ("Elegí la cobertura") y ERP-89 (CU-10) es la segunda ("Datos del asegurado"): juntas dejan abierta una cotización con un ramo y un cliente, lista para cargar el riesgo (CU-17, fuera de esta spec). Se redactan en una sola spec porque comparten el estado de la cotización en curso, las mismas rutas y el mismo layout, y no tiene sentido implementar una sin la otra (el CU-10 precondiciona al CU-09).

**Objetivo:** que el PAS, desde la pestaña "Cotizar", elija un ramo habilitado y deje la cotización en curso con un cliente existente o nuevo, validado y sin duplicar documentos dentro del PAS, sin persistir nada y sin leer clientes de otro productor.

## 2. Alcance

**Dentro:**
- Pestaña "Cotizar" para el rol PAS (mobile y escritorio) y la pantalla "Elegí la cobertura" con los 8 ramos (SUP-1, SUP-2).
- "Datos del asegurado" con "¿A quién querés asegurar?": Nuevo cliente / Cliente existente.
- Formulario de nuevo cliente (persona física con DNI; variante CUIT con razón social), con validaciones por tipo de documento.
- Lista "Elegí el cliente" con su estado vacío y "Cambiar a cliente nuevo".
- Coincidencia del documento con un cliente del mismo PAS. Otro productor puede tener cargado el mismo documento: son clientes distintos y no se ven entre sí (PA-11, resuelta).
- Cliente preseleccionado (pantalla de confirmación, solo el contrato de entrada; los orígenes son otras US).
- Estado de la cotización en curso, solo de sesión (SUP-3).
- Pantalla provisoria de "próximo paso" al terminar CU-10: un mensaje simple con el nombre del cliente elegido y la leyenda de que la carga del auto viene después (sin diseño propio en Figma; excepción decidida, ver 4.2).
- Migración de base dentro de ERP-89: columnas nuevas en `asegurado`, restricción de unicidad del documento por productor (4.3). Esta spec solo la diseña; se escribe después de aprobada, con revisión independiente.
- Diseño en Figma (wireframes y alta fidelidad, mobile y escritorio).

**Fuera de alcance:**
- Carga del riesgo (CU-17 / CU-17b), comparativa (CU-18) y propuesta/envío (CU-13 / CU-14). Hasta que exista CU-17, el flujo termina en la pantalla provisoria de "próximo paso".
- Guardar y retomar la cotización (CU-12, diferido). Persistir el cliente nuevo (CU-14, `activa=false`) y mostrarlo en Cartera (CU-16).
- Entradas ya con ramo o cliente definidos (desde lead CU-08d, recotización CU-11 o ficha de cliente CU-23): se especifica solo el contrato de la pantalla de cliente preseleccionado; los orígenes son de sus US.
- Habilitación de ramos por broker (CU-49) y auditoría (CU-51; RN_6 y RN_7 de los CU: no se audita acá).
- Escribir la migración en esta spec: solo se la diseña (4.3). Políticas de inserción para que el PAS persista clientes (CU-14): no cambian acá, porque este flujo no persiste.
- Pestañas Cartera y Siniestros (no existen sus pantallas).

## 3. Componentes afectados

| Qué | Dónde | Cambio |
|---|---|---|
| Menú | `front/src/components/layout/app-shell.tsx` (`MENU_PAS`) | modificado: ítem "Cotizar" (`/cotizar`) solo para el rol PAS; `MENU_RED` no cambia |
| Pantalla ramo | `front/src/app/(app)/cotizar/page.tsx` | nueva |
| Pantalla "Datos del asegurado" | `front/src/app/(app)/cotizar/asegurado/page.tsx` | nueva |
| Pantalla nuevo cliente | `front/src/app/(app)/cotizar/asegurado/nuevo/page.tsx` | nueva |
| Pantalla elegir cliente | `front/src/app/(app)/cotizar/asegurado/existente/page.tsx` | nueva |
| Pantalla provisoria "próximo paso" | `front/src/app/(app)/cotizar/proximo-paso/page.tsx` | nueva (se reemplaza por la carga del riesgo, CU-17) |
| Layout del flujo | `front/src/app/(app)/cotizar/layout.tsx` | nuevo: provee el estado de la cotización en curso y redirige al rol de red |
| Componentes de UI | `front/src/components/cotizar/` (`selector-ramo`, `opcion-asegurado`, `formulario-cliente`, `lista-clientes`, `aviso-documento`, `cliente-preseleccionado`, `proximo-paso`) | nuevos |
| Estado de la cotización en curso | `front/src/lib/cotizar/estado.ts` (contexto de cliente en memoria) | nuevo |
| Validaciones | `front/src/lib/cotizar/validaciones.ts` (documento por tipo, email, teléfono, razón social) | nuevo |
| Acceso a datos | `front/src/lib/cotizar/clientes.ts` (interfaz `ClientesRepo`), `clientes.supabase.ts` (implementación, solo servidor), `clientes.acciones.ts` (Server Actions con `verifySession` y rol PAS), `clientes.remoto.ts` (`ClientesRepo` para componentes de cliente, llama a las acciones), `clientes.mapeo.ts` (filas a tipos de la interfaz), `index.ts` (punto único) | nuevo; mismo patrón que `front/src/lib/pendientes/`, más las acciones porque las pantallas son componentes de cliente (decisión de Yaco, 2026-12-04: la consulta se arma en el servidor, sección 8) |
| Datos | Migración de `asegurado` (columnas, normalización del documento y unicidad por productor) | nueva, **riesgo alto (migración sobre una tabla con datos); diseñada en 4.3, sin escribir**; las migraciones son la fuente de verdad del esquema y `docs/sql/schema/schema.sql` no se actualiza (ver 11) |
| Diseño | Figma, archivo `dqM3vmFc3i8F3FyKIqiXvD` | wireframes y alta fidelidad ya creados (4.2) |

## 4. Diseño

El flujo vive bajo `/cotizar`. La cotización en curso (ramo y cliente) es un estado en memoria del navegador que guarda el layout de `/cotizar`: no se escribe en base ni en almacenamiento persistente (SUP-3). Las pantallas de este flujo no escriben nunca en la base; solo leen (lista de clientes del PAS) y consultan la existencia de un documento (4.3). El acceso a datos va solo por la interfaz `ClientesRepo` de `front/src/lib/cotizar/`; el SDK de Supabase se importa solo en su implementación (CLAUDE.md). Antes de escribir código de Next hay que leer la guía correspondiente en `front/node_modules/next/dist/docs/`.

El punto de corte mobile/escritorio es 1024 px (`lg`), el mismo de la spec de layout de escritorio (`docs/specs/ERP-sin-clave-layout-escritorio/spec.md`, SUP-1): por debajo, columna única con barra de navegación inferior; por encima, menú lateral de 240 px y contenido con anchos fijos de diseño. No hay rutas distintas para escritorio.

### 4.1 Flujo

Principal (ramo, cliente nuevo):
1. El PAS toca "Cotizar". Ve "Elegí la cobertura" con los 8 ramos (CU-09 paso 2).
2. Elige un ramo habilitado (hoy solo Automotor, SUP-2). Queda abierta la cotización en ese ramo; no se consulta ninguna compañía ni se crea nada (CU-09 postcondiciones 2 y 3).
3. Ve "Datos del asegurado" con "¿A quién querés asegurar?": "Nuevo cliente" y "Cliente existente" (CU-10 paso 1).
4. "Nuevo cliente": completa el formulario y toca "Cotizar ahora" (pasos 2 a 4).
5. El sistema valida los campos y verifica que el documento no pertenezca a otro cliente (paso 5). Si todo está bien, la cotización queda con los datos del cliente, sin incorporarlo a la cartera (paso 6) y sigue con la carga del riesgo (paso 7, fuera de alcance): mientras no exista CU-17 se muestra la pantalla provisoria de "próximo paso" (4.2).

Alternativos:
- **Ramo no habilitado** (CU-09 2.1 a 2.4): el tap no abre ningún flujo y el PAS sigue en la pantalla (SUP-1: los no habilitados se ven con "Próximamente", deshabilitados).
- **Volver desde "Datos del asegurado"** (CU-10 1a): vuelve a "Elegí la cobertura" y descarta la cotización en curso, ramo incluido (CU-09 SUP_5 resuelto).
- **Cliente existente** (CU-10 2.1 a 2.4): lista "Elegí el cliente" con los clientes almacenados del PAS; al elegir uno, la cotización carga sus datos y sigue al paso siguiente (pantalla provisoria mientras no exista CU-17). Sin clientes: estado vacío con acceso a "Nuevo cliente" (2.1a). "Cambiar a cliente nuevo" va al formulario (2.1b). Sin buscador en este corte (SUP-6 confirmado).
- **Volver desde el formulario** (CU-10 alt 4): descarta lo escrito y vuelve a "Datos del asegurado".
- **Datos inválidos** (5a): marca cada campo inválido, conserva lo escrito y no avanza.
- **Documento ya existe en el mismo PAS** (5b): informa la coincidencia, muestra ese cliente y ofrece "Usar este cliente" o "Corregir documento". Al usarlo, se asocia ese cliente, no se crea otro registro y se descartan los datos tipeados (SUP-7). Tipo y número de documento quedan en la cotización.
- **Documento cargado en otro productor:** sin pantalla ni aviso; cada PAS tiene su propio cliente (PA-11, resuelta). Las pantallas de Figma con "Documento no disponible para cotizar" quedan obsoletas y se retiran de wireframes y alta fidelidad (pendiente).
- **Cliente preseleccionado** (1b): la pantalla muestra los datos del cliente sin la pregunta inicial; "Confirmar cliente" lo asocia; "Elegir otro cliente" vuelve a la pregunta. Los orígenes (ficha, recotización, lead) no se implementan acá.
- **Lead sin cliente en cartera** (1c): abre el formulario con datos de contacto precargados; fuera de alcance en este corte (PA-8, resuelta: queda para la US del lead).

### 4.2 Pantallas y estados

| Pantalla / componente | Estados | Comportamiento en mobile | Comportamiento en escritorio |
|---|---|---|---|
| Elegí la cobertura | por defecto (8 ramos; Automotor habilitado); no habilitado (deshabilitado con etiqueta "Próximamente") | Grilla de 2 columnas con tarjetas de ramo; barra inferior con "Cotizar" activo | Grilla de 4 columnas con anchos fijos; menú lateral con "Cotizar" resaltado |
| Datos del asegurado | por defecto | "‹ Volver", título, chip "Ramo: Automotor", pregunta y dos opciones de ancho completo | Misma pantalla en el contenido, opciones de ancho fijo |
| Nuevo cliente (DNI) | vacío; con foco; con error; enviando | Tipo y número de documento en una fila; nombre y apellido en una fila; email, teléfono y comentarios apilados; "Cotizar ahora" y "Volver" apilados | Mismo formulario con ancho fijo; botones en una fila |
| Nuevo cliente (CUIT) | igual; "Razón social" en lugar de nombre y apellido | igual | igual |
| Elegí el cliente | con lista (nombre y ramo/localidad o "N pólizas"); vacío ("No tenés clientes para elegir." con botón "Nuevo cliente"); cargando ("Cargando clientes…"); error de carga ("No pudimos cargar tus clientes." con "Reintentar"), textos en 4.2 | Tarjetas de ancho completo y enlace "Cambiar a cliente nuevo" | Tarjetas de ancho fijo |
| Documento ya cargado (mismo PAS) | aviso informativo + tarjeta del cliente + "Usar este cliente" / "Corregir documento" | Apilado | Botones en una fila |
| Cliente preseleccionado | datos (nombre y apellido, documento, email, teléfono) + "Confirmar cliente" / "Elegir otro cliente" | Apilado | Botones en una fila |
| Próximo paso (provisoria) | mensaje simple: aviso mínimo con el nombre del cliente elegido y la leyenda de que la carga del auto viene después, con "Volver" a "Datos del asegurado"; sin diseño propio en Figma | Columna única | Contenido de ancho fijo |
| Errores de validación | por campo, con borde y texto de error; lo escrito se conserva | Mensaje bajo cada campo | Igual |

- Navegación de entrada: pestaña/ítem "Cotizar" (solo rol PAS). Salida: pantalla provisoria de "próximo paso"; cuando exista CU-17, la carga del riesgo. "Volver" según 4.1; el rol de red que entra por URL a `/cotizar` es redirigido a `/red` (como ERP-17 PA-3).
- Validaciones de formulario (campo → regla → mensaje; mensajes **finales**, confirmados por Yaco 2026-11-27, SUP-10):
  - Tipo de documento → obligatorio; opciones DNI y CUIT (PA-1, confirmado por Yaco 2026-11-27) → "Elegí el tipo de documento".
  - DNI → 7 u 8 números → "El DNI debe tener 7 u 8 números".
  - CUIT → 11 números → "El CUIT debe tener 11 números".
  - Nombre y apellido (documento distinto de CUIT) → obligatorios → "Campo obligatorio".
  - Razón social (documento CUIT) → obligatoria, al menos 2 caracteres → "Campo obligatorio" / "Mínimo 2 caracteres".
  - Email → obligatorio y válido → "Ingresá un email válido".
  - Teléfono → obligatorio, al menos 8 números → "Mínimo 8 números".
  - Comentarios → opcional.
- Textos finales de pantalla (SUP-9 y SUP-10, confirmados por Yaco 2026-11-27). La columna "Origen" indica si el texto está en Figma o lo redactó esta spec porque el diseño no lo tiene:

| Pantalla / situación | Texto | Origen |
|---|---|---|
| Elegí la cobertura | Título "Elegí la cobertura"; ramo no habilitado: etiqueta "Próximamente" | Figma |
| Datos del asegurado | "‹ Volver", título "Datos del asegurado", "Ramo" + chip "Automotor", "¿A quién querés asegurar?", opciones "Nuevo cliente" y "Cliente existente" | Figma |
| Nuevo cliente: campos | Título "Nuevo cliente"; etiquetas "Tipo de documento", "Número de documento", "Nombre", "Apellido", "Razón social" (con CUIT), "Email", "Teléfono", "Comentarios"; botones "Cotizar ahora" y "Volver" | Figma |
| Nuevo cliente: placeholders | Número "7 u 8 números" (DNI) o "11 números" (CUIT); "Razón social"; email "nombre@correo.com"; teléfono "Mínimo 8 números"; comentarios "Opcional" | Figma |
| Error de DNI | "El DNI debe tener 7 u 8 números" | Figma |
| Error de CUIT | "El CUIT debe tener 11 números" | Spec (Figma solo muestra el de DNI) |
| Nombre o apellido vacío | "Campo obligatorio" bajo el campo vacío | Figma |
| Razón social | "Campo obligatorio" (vacía) / "Mínimo 2 caracteres" | Spec |
| Email inválido o vacío | "Ingresá un email válido" | Figma |
| Teléfono corto o vacío | "Mínimo 8 números" | Figma |
| Tipo de documento sin elegir | "Elegí el tipo de documento" | Spec |
| Documento ya cargado (mismo PAS) | Aviso "Ya tenés un cliente con este documento" / "Podés usar ese cliente para esta cotización."; tarjeta con nombre y "DNI 30123456 · Automotor · Rosario" (documento, ramo y localidad si hay); botones "Usar este cliente" y "Corregir documento" | Figma |
| Elegí el cliente | "‹ Datos del asegurado", título "Elegí el cliente"; cada fila "Nombre" + "Ramo · Localidad" (o solo "Ramo") o "N pólizas"; enlace "Cambiar a cliente nuevo" | Figma |
| Elegí el cliente: vacío | "No tenés clientes para elegir." con botón "Nuevo cliente" | Figma |
| Elegí el cliente: cargando | "Cargando clientes…" | Spec |
| Elegí el cliente: error de carga | "No pudimos cargar tus clientes. Probá de nuevo." con botón "Reintentar" | Spec |
| Cliente preseleccionado / datos del cliente elegido | Título "Datos del asegurado"; etiquetas "Nombre y apellido", "Documento", "Email", "Teléfono"; si falta email o teléfono, "No cargado"; botones "Confirmar cliente" y "Elegir otro cliente" | Figma ("No cargado": spec) |
| Enviando "Cotizar ahora" | Botón deshabilitado con "Verificando…" | Spec |
| Falla la verificación del documento | "No pudimos verificar el documento. Probá de nuevo." con botón "Reintentar"; no se avanza | Spec |
| Sin conexión | "Sin conexión. Revisá tu internet y probá de nuevo." con botón "Reintentar" | Spec |
| Próximo paso (provisoria) | Título "Cliente elegido"; "{nombre del cliente}"; leyenda "La carga de los datos del auto viene en el próximo paso, que todavía no está disponible."; botón "Volver" | Spec (sin frame, PA-9) |
- Accesibilidad: cada campo con su `label` y el error asociado (`aria-describedby`); el ramo no habilitado se marca `aria-disabled` y no es operable; ítem activo del menú con `aria-current="page"` (comportamiento de `AppNav`).
- Referencia de diseño (Figma, archivo `dqM3vmFc3i8F3FyKIqiXvD`; base `https://www.figma.com/design/dqM3vmFc3i8F3FyKIqiXvD/`, se agrega `?node-id=<id con guion>`). Primero los wireframes y después la alta fidelidad sobre ellos:
  - **Wireframes mobile**, sección "PAS · Cotizar (390×844)" `120:2` (página "Wireframes · PAS"): Elegí la cobertura `120:3`; Datos del asegurado `120:58`; Nuevo cliente (DNI) `120:83`; Nuevo cliente (CUIT = razón social) `120:137`; Elegí el cliente `120:186`; Elegí el cliente (vacío) `120:216`; Documento ya cargado (mismo PAS) `120:234`; Documento de otro productor `120:273` (obsoleto, PA-11); Cliente preseleccionado `120:310`; Errores de validación `120:342`.
  - **Wireframes escritorio**, sección "PAS · PC · Cotizar (1440×900)" `121:2`: Elegí la cobertura `121:3`; Datos del asegurado `121:69`; Nuevo cliente (DNI) `121:107`; Nuevo cliente (CUIT) `121:174`; Elegí el cliente `121:236`; Elegí el cliente (vacío) `121:279`; Documento ya cargado `121:310`; Documento de otro productor `121:362` (obsoleto, PA-11); Cliente preseleccionado `121:412`; Errores de validación `121:457`.
  - **Alta fidelidad mobile**, sección "PAS · Cotizar (390×844) · Alta fidelidad" `123:322` (página "Alta fidelidad"): `123:323`, `123:408`, `123:457`, `123:542`, `123:621`, `123:674`, `123:715`, `123:780`, `123:842`, `123:897` (mismo orden que los wireframes).
  - **Alta fidelidad escritorio**, sección "PAS · PC · Cotizar (1440×900) · Alta fidelidad" `123:982`: `123:983`, `123:1070`, `123:1123`, `123:1212`, `123:1295`, `123:1352`, `123:1397`, `123:1466`, `123:1532`, `123:1591` (mismo orden).
  - **Excepción explícita a la regla "Figma primero" (decidida por Yaco, 2026-11-26):** la pantalla provisoria de "próximo paso" usa un mensaje simple y **no tiene frame en Figma** (ni wireframe ni alta fidelidad). No se crean frames nuevos. Se rediseña en Figma cuando exista CU-17 (carga del riesgo), que la reemplaza.
  - Diferencias respecto del diseño: el diseño muestra el menú completo (Cotizar, Cartera, Siniestros, Pendientes, Perfil); se implementa solo "Cotizar" además de lo ya existente (misma decisión que la spec de layout). Los frames de lista usan datos de ejemplo ("Automotor · Rosario"); la localidad es una columna del cliente (`asegurado`, 4.3) y, si el cliente no la tiene cargada, la lista muestra solo el ramo. El formulario de "Nuevo cliente" no cambia: no pide localidad. Los frames no tienen buscador en "Cliente existente", coherente con SUP-6.

### 4.3 Modelo de datos

La cotización en curso no persiste nada. Lo que sí hace falta es leer clientes del PAS y garantizar la unicidad del documento por productor, y para eso ERP-89 incluye una **migración de `asegurado`** (decisión del 2026-11-26). Estado actual del esquema (`supabase/migrations/20261113023206_schema_actual.sql`):

| Entidad | Campos relevantes hoy | Notas |
|---|---|---|
| `asegurado` | `id`, `id_productor` (NOT NULL), `nombre`, `apellido` (el comentario del esquema dice "o Razon social"), `email`, `tipo_documento_sigla`, `numero_documento`, timestamps | Sin teléfono, comentarios, `activa` ni localidad. Sin unicidad del documento: solo índice por `id_productor`. |
| `tipos_documento` | `sigla`, código AFIP, descripción | Catálogo (DNI, CUIT, LE, pasaporte, etc.). |
| `poliza` | `id_asegurado`, `tipo` (HO, AU, CO, CC), `vigente`, vigencia | Da el ramo y la cantidad de pólizas del cliente. |
| Cotización en curso | ramo, cliente (existente por `id` o datos del nuevo), tipo y número de documento | Solo en memoria del navegador (SUP-3). No es una entidad de base. |

Permisos actuales (RLS): `asegurado_select` usa `sesion_es_productor() AND id_productor = current_productor_id()`, que leen las variables `app.acceso` y `app.productor_id` (`SET LOCAL app.*`), **no** `auth.uid()`; `asegurado_escritura` es solo del administrador. Con una sesión de Supabase Auth (la que usa el front) esa política no devuelve filas, igual que ya se documenta para `aviso_lead` (`20261125120000_aviso_lead.sql`). Por eso la lista "Elegí el cliente" y el chequeo "mismo PAS" **necesitan una política de lectura nueva** (4.3.c). La unicidad por productor se resuelve con esa misma lectura acotada: no hace falta leer clientes de otro productor ni una función con permisos elevados para el chequeo del documento. La función de 4.3.e existe solo para el ramo y la cantidad de pólizas.

> **MIGRACIÓN: DISEÑO REVISADO. Riesgo alto (datos: cambio de esquema sobre una tabla con datos y nueva restricción única; permisos: una política nueva de solo lectura para el rol autenticado). Revisión independiente hecha el 2026-11-30 ("apta con condiciones", incorporadas abajo); se repite sobre la migración escrita y antes de mergearla. Esta spec no escribe la migración.**
>
> **a) Columnas nuevas en `asegurado`** (tipos y defaults confirmados por Yaco 2026-11-27; revisión independiente hecha el 2026-11-30):
>
> | Columna | Tipo | Nulabilidad / default | Backfill de filas existentes |
> |---|---|---|---|
> | `telefono` | `VARCHAR(32)` | NULL, opcional (CU-10 RN_6: a un cliente existente puede faltarle; PA-6, confirmado por Yaco 2026-11-27) | queda NULL: los clientes viejos quedan sin teléfono |
> | `comentarios` | `TEXT` | NULL, opcional (PA-6, confirmado por Yaco 2026-11-27) | queda NULL |
> | `activa` | `BOOLEAN` | NOT NULL, default `FALSE` (un cliente nuevo se persiste con `activa=false`, CU-14; pasa a `true` al registrar la póliza, CU-16) | `TRUE` para las filas existentes, que ya están en la cartera (PA-2, confirmado por Yaco 2026-11-27) |
> | `localidad` | `VARCHAR(255)` | NULL; localidad **del cliente**, no de la póliza (decisión 2026-11-26) | queda NULL. Un cliente nuevo queda sin localidad; se completa en otra instancia (por ejemplo al cargar el riesgo con el código postal) |
>
> Se agregan con `ALTER TABLE ... ADD COLUMN`. `activa` se agrega con `ADD COLUMN activa BOOLEAN NOT NULL DEFAULT TRUE` y después `ALTER COLUMN activa SET DEFAULT FALSE`: ambos pasos son solo metadata (PostgreSQL 11 o posterior; a confirmar con la versión del proyecto), no reescriben filas y no hace falta un `UPDATE` que cambie `updated_at` de todas las filas por el trigger `trg_asegurado_updated_at`. `docs/sql/schema/schema.sql` no se actualiza: las migraciones son la fuente de verdad del esquema (decisión de Yaco, 2026-12-01; ver sección 11).
>
> **b) Unicidad del documento por productor** (decisión de Yaco, 2026-11-30, PA-11). `UNIQUE (id_productor, tipo_documento_sigla, numero_documento)` en base, **más** el chequeo en pantalla contra los clientes del propio PAS (la restricción sola no avisa antes de cotizar). Dos productores pueden tener cargado el mismo documento: son filas distintas y no se ven. Puntos a revisar:
> 1. **Datos existentes que podrían violarla.** Antes de crear la restricción, correr en cada entorno una auditoría de duplicados (`GROUP BY id_productor, tipo_documento_sigla, numero_documento HAVING count(*) > 1`). Si hay duplicados, la migración aborta y se resuelven a mano; nunca se borran ni se fusionan automáticamente. Revisar `supabase/seed.sql` y cualquier dato de ejemplo o de prueba (a la fecha `seed.sql` no inserta asegurados, pero otros entornos o fixtures pueden tenerlos).
> 2. **Normalización (solo DNI y CUIT).** Decisión de Yaco, 2026-11-30. `DNI` y `CUIT` se guardan y comparan solo con dígitos (sin puntos, guiones ni espacios). Los demás tipos del catálogo (`PASAPORTE`, `CI`, `LE`, `LC`, `CUIL`, `CDI`) no se pasan a dígitos, porque el pasaporte es alfanumérico: solo se recortan (`btrim`) y pasan a mayúsculas. Un `CHECK` de formato en base lo hace cumplir también para altas por otro camino: DNI `^\d{7,8}$`, CUIT `^\d{11}$` y, para los demás tipos, que el número no sea vacío y ya esté recortado y en mayúsculas (`numero_documento <> '' AND numero_documento = upper(btrim(numero_documento))`); se crea `NOT VALID` y se valida después de normalizar. El `UPDATE` de normalización toca solo las filas que cambian (`WHERE numero_documento <> normalizado`) para no alterar `updated_at` de las demás. Límite conocido: dentro de un productor, un DNI y un CUIT son filas distintas aunque pertenezcan a la misma persona, y los tipos distintos de DNI/CUIT no se deduplican entre sí. La normalización de filas existentes es **irreversible** (los `DROP` no restauran el formato original). Decisión del 2026-12-01 (Yaco): **no se hace respaldo en tabla temporal** ni se imprimen documentos en el log, porque la base es de desarrollo y no hay datos que proteger; la migración solo informa la cantidad de filas normalizadas y lleva un comentario: si alguna vez corre contra una base con datos reales, hacer antes un volcado de `asegurado`. A la fecha `asegurado` no tenía filas al reconciliar con Auth (`20261113023300`), por lo que el riesgo puede ser teórico en entornos nuevos y real en los que tengan datos cargados después.
> 3. **Orden:** columnas nuevas, normalización de las filas que cambian, auditoría de duplicados por (`id_productor`, tipo, número normalizado) con un `DO $$ ... RAISE EXCEPTION` que lista los ids en conflicto (la misma consulta se corre antes, solo lectura, en cada entorno), `CHECK` de formato, restricción única y política de lectura (c). Una sola transacción; reversible con `DROP CONSTRAINT`, `DROP POLICY` y `DROP COLUMN` (salvo la normalización, ver punto 2); probar sobre una copia con datos antes de aplicar. Resolver duplicados es siempre manual: `poliza.id_asegurado` y `aviso.id_asegurado` apuntan a `asegurado(id)`, así que fusionar implica reapuntar claves. Locks: en una sola transacción cada `ALTER TABLE` retiene `ACCESS EXCLUSIVE` hasta el commit (bloquea también lecturas de `cliente` y de `avisos_del_productor()`), `NOT VALID` + `VALIDATE` no lo reduce y el índice único sin `CONCURRENTLY` no puede ir fuera de la transacción; es aceptable en desarrollo y con tabla chica, y si corre con tráfico se aplica en una ventana.
> 4. **Otras tablas:** `aviso`, `lead` y `poliza` referencian `asegurado(id)`; la migración no cambia ids.
>
> **c) RLS (cambio de permisos, acotado).** `asegurado_select` y `asegurado_escritura` no se modifican. Se **agrega** una política de lectura para el rol autenticado de Supabase Auth, con el mismo patrón que `aviso_select_propio`: `asegurado_select_propio ON asegurado FOR SELECT TO authenticated USING ((SELECT auth.uid()) = id_productor)` (decisión de Yaco, 2026-11-30). Se hace `REVOKE ALL ON asegurado FROM anon, authenticated` y `GRANT SELECT ON asegurado TO authenticated`, de modo que el PAS lee solo sus filas y no escribe, y `anon` no lee nada. `asegurado` tiene `FORCE ROW LEVEL SECURITY`, así que `avisos_del_productor()` no abre cruce entre productores. **La vista `cliente`, en cambio, sí lo abría** (es de `postgres`, sin `security_invoker`, con permisos para `anon` y `authenticated`: ignoraba la RLS y mostraba todos los clientes); la migración la cierra con `ALTER VIEW public.cliente SET (security_invoker = true)`, `REVOKE ALL ON public.cliente FROM anon, authenticated` y `GRANT SELECT ON public.cliente TO authenticated`, de modo que el PAS ve por ella solo sus clientes y `anon` nada. Cambio de permisos acotado a esa vista. Tras el `REVOKE`, `authenticated` solo tiene `SELECT` sobre `asegurado`: el backend futuro no debe escribir `asegurado` como `authenticated` (CU-14 es un cambio de permisos aparte). `ALTER VIEW ... SET (security_invoker = true)` requiere PostgreSQL 15 o posterior (SUP-13). El permiso para que el PAS inserte clientes al enviar la propuesta (CU-14) es otro cambio de permisos y va en su propia spec.
>
> **d) Sin función de chequeo de otro productor.** Al ser la unicidad por productor no se necesita una función `SECURITY DEFINER` ni consultar filas de otros productores: alcanza la RLS actual (ver sección 8). El documento se guarda normalizado (solo dígitos), de modo que si más adelante hace falta reconocer a la misma persona entre productores (por ejemplo con una tabla `persona`) se puede agrupar por documento sin rehacer los datos.
>
> **e) Función de resumen de la cartera (agregada en la rebanada 4b, 2026-12-04).** La lectura de `asegurado` (c) alcanza para el documento, pero la lista necesita el ramo y la cantidad de pólizas, y `poliza_select` sigue atada a `app.*` (`sesion_es_productor()`): con una sesión de Supabase Auth devuelve 0 filas. En vez de ampliar el acceso a `poliza`, se agrega `clientes_del_productor()`, `SECURITY DEFINER` con `search_path` vacío, que filtra siempre por `auth.uid()` y devuelve por cliente solo `id`, nombre, apellido, tipo y número de documento, localidad, `ramo` (el tipo de su póliza si tiene exactamente una; si no, `NULL`) y `cantidad_polizas` (todas sus pólizas, vigentes o no: supuesto, la spec no pide filtrar). Mismo patrón que `avisos_del_productor()`; `EXECUTE` solo para `authenticated`, no para `anon`. No expone valores, fechas ni cuotas de ninguna póliza y no cruza productores. Migración `20261204120000_clientes_del_productor.sql`, pruebas en `supabase/tests/clientes_del_productor.sql`. No cambia tablas, políticas ni permisos existentes. Es un cambio de permisos acotado a esa función y va en su propio PR con revisión previa.
>
> **Actualización (ERP-321, 2026-12-05).** Se agrega la política `poliza_select_propio` (`SELECT` para `authenticated`, solo pólizas de asegurados cuyo `id_productor` es `auth.uid()`; aditiva, sin escritura ni acceso de `anon`) y `clientes_del_productor()` pasa a `SECURITY INVOKER`: la RLS de `asegurado` y de `poliza` es la protección y el filtro por `auth.uid()` queda como segunda capa. Mismo contrato (columnas, orden, permisos). Migración `20261205120000_poliza_select_propio.sql`, pruebas en `supabase/tests/poliza_select_propio.sql`.
>
> **Riesgos a evaluar en la revisión:**
> 1. Aislamiento: dos productores pueden cargar el mismo documento y la RLS no debe dejar que uno lea la fila del otro.
> 2. Carrera dentro del mismo productor: dos altas simultáneas del mismo documento; el segundo recibe un error de unicidad que se trata como "Ya tenés un cliente con este documento" (CA-15).
> 3. Pruebas en `supabase/tests/` (patrón de `perfil_rls.sql`): con la política nueva, el productor A lee sus clientes y no los de B; `anon` no lee nada; dos productores pueden cargar el mismo documento sin conflicto y un segundo alta del mismo documento en el mismo productor falla; el `CHECK` rechaza "30.123.456" y los DNI y CUIT de longitud incorrecta; un `PASAPORTE` alfanumérico no se convierte a dígitos y se normaliza a mayúsculas sin espacios de borde; el PAS B ve por `avisos_del_productor()` solo su aviso; y la vista `cliente` no cruza productores y `anon` no la lee. La migración también audita antes del `CHECK` las filas que no cumplirían el formato y aborta con ids, tipo y largo (sin documentos). **Limitaciones documentadas:** los dobles espacios internos en tipos no numéricos no se deduplican, y LE/LC con puntos no se normalizan.
>
> **Alternativas evaluadas:** ver sección 8.

- Migraciones / datos iniciales: la migración descrita arriba, a escribir tras aprobar la spec; sin datos iniciales nuevos.
- Datos mock vs. datos reales: hasta que se aplique la migración, `ClientesRepo` puede tener una implementación de ejemplo con datos sintéticos para desarrollo. El prototipo no se importa.

### 4.4 Contratos

Interfaz de acceso a datos (no hay API HTTP nueva):

```
ClientesRepo
  listarClientesDelProductor(): ClienteResumen[]
    ClienteResumen: { id, nombre, ramo?: "HO"|"AU"|"CO"|"CC", localidad?: string /* de asegurado.localidad */, cantidadPolizas: number }
  obtenerCliente(id): ClienteDetalle   // email, teléfono y documento (SUP-8)
  buscarPorDocumentoEnMiCartera(tipo, numero): ClienteResumen | null
```

- Autenticación y permisos: solo sesión con rol PAS (productor). El rol de red no ve la pestaña y es redirigido (RN-1). Toda lectura queda acotada al productor de la sesión por RLS con `auth.uid()` (4.3.c); no hay cruce entre productores. La restricción única solo falla dentro del mismo productor.
- Errores: si falla la consulta de unicidad no se asume "no existe": no se avanza y se informa el error con opción de reintentar (sección 6). No se expone el detalle técnico al usuario (ADR-010).
- Sin servicios externos: este flujo no consulta a ninguna compañía (CU-09 postcondición 2).

## 5. Reglas de negocio

| # | Regla | Origen |
|---|---|---|
| RN-1 | Solo un PAS autenticado cotiza. El rol de red no tiene la pestaña Cotizar | CU-09 RN_1 |
| RN-2 | La pantalla de ramos muestra todos los ramos del broker, también los no habilitados; solo los habilitados abren flujo | CU-09 RN_2 |
| RN-3 | Cada cotización es de un solo ramo; para otro ramo se empieza otra cotización desde Cotizar | CU-09 RN_4 |
| RN-4 | Elegir el ramo no consulta compañías, no crea cotización ni cliente y no se audita | CU-09 RN_6 |
| RN-5 | Volver al selector de ramo descarta la cotización en curso no enviada (ramo, cliente y riesgo) | CU-09 SUP_5, CU-10 1a.3 |
| RN-6 | Toda cotización tiene un cliente asegurado antes de consultar a las compañías | CU-10 RN_1 |
| RN-7 | Cada cliente pertenece a un PAS; el documento (DNI persona física, CUIT persona jurídica) es único por productor. Si existe en este PAS se reutiliza (también con `activa=false`). Otro PAS puede tener cargado el mismo documento: son clientes distintos y no se ven entre sí | CU-10 RN_2 (modificada, PA-11) |
| RN-8 | El cliente puede ser persona física o jurídica. Con CUIT el formulario pide "Razón social" (mínimo 2 caracteres) en lugar de nombre y apellido. Obligatorios: tipo y número de documento, nombre y apellido (o razón social), email válido y teléfono de al menos 8 números. DNI: 7 u 8 números; CUIT: 11. Comentarios opcionales | CU-10 RN_3 |
| RN-9 | La lista "Elegí el cliente" incluye los clientes almacenados del PAS, estén en Cartera, solo en Leads o en ninguna vista | CU-10 RN_4 |
| RN-10 | Este caso no modifica los datos de un cliente existente; si le faltan email o teléfono se cotiza igual | CU-10 RN_6 |
| RN-11 | Elegir o cargar un cliente en la cotización no se audita | CU-10 RN_7 |
| RN-12 | El flujo es el mismo para todos los ramos habilitados; el siguiente paso es la carga del riesgo (CU-17 / CU-17b) | CU-10 RN_8 |
| RN-13 | Tipo y número de documento se propagan en la cotización (cliente, riesgo y consultas a compañías) | CU-10 RN_2 |

## 6. Casos borde y manejo de errores

| Situación | Comportamiento esperado |
|---|---|
| Lista de clientes vacía | Estado vacío con botón "Nuevo cliente" que lleva al formulario (CU-10 2.1a) |
| Datos inválidos | Se marca cada campo, se conserva lo escrito y no se avanza (CU-10 5a) |
| Tipo de documento sin elegir al tocar "Cotizar ahora" | Se marca "Tipo de documento" con "Elegí el tipo de documento" y no se avanza. Mientras no haya tipo elegido no se muestran nombre y apellido ni razón social (dependen del tipo); aparecen al elegirlo. Frames de Figma: ver plan 3.1 (decisión de Yaco, 2026-12-01) |
| Cambio de tipo de documento con datos escritos | DNI ↔ CUIT cambia entre nombre y apellido y razón social; se conserva el resto (los campos que desaparecen se descartan) y se revalida el número según el nuevo tipo |
| Documento ya cargado en el mismo PAS (también `activa=false`) | Aviso con el cliente coincidente; "Usar este cliente" o "Corregir documento"; no se crea otro registro (CU-10 5b) |
| Falla de la consulta de unicidad o de la lista | No se avanza; mensaje de error genérico con opción de reintentar; nunca se asume que el documento está libre |
| Sin conexión | El flujo requiere conexión (precondición de los CU): se informa y se puede reintentar |
| Usuario sin permiso (rol de red) | Sin pestaña; si entra por URL a `/cotizar`, se redirige a `/red` |
| Ramo no habilitado | No abre flujo; el PAS sigue en la pantalla y puede elegir otro |
| Doble envío de "Cotizar ahora" | El botón se deshabilita mientras se valida; un segundo envío no repite la verificación ni asocia dos veces |
| Recarga del navegador a mitad del flujo | Se pierde la cotización en curso y se vuelve a "Elegí la cobertura" (sin CU-12) |
| Acceso directo a `/cotizar/asegurado...` sin ramo elegido | Se redirige a `/cotizar` |
| Cruzar el punto de corte de 1024 px a mitad del formulario | El layout cambia sin recargar y sin perder lo escrito |

## 7. Criterios de aceptación verificables

- [ ] CA-1: El PAS ve la pestaña "Cotizar" en la barra inferior (mobile) y en el menú lateral (escritorio); el rol de red no la ve y, si entra a `/cotizar` por URL, es redirigido a `/red`. *(CU-09 RN_1; Jira ERP-87)*
- [ ] CA-2: Al tocar "Cotizar" el PAS ve "Elegí la cobertura" con los 8 ramos: Automotor, Hogar, Consorcio, Comercio, Accidentes Personales, ART, Responsabilidad Civil y Vida. *(CU-09 paso 2, RN_2)*
- [ ] CA-3: Solo Automotor está habilitado; los otros 7 se ven grisados y deshabilitados con la etiqueta "Próximamente" y al tocarlos no se abre ningún flujo ni cambia la pantalla. *(CU-09 2.1 a 2.4, RN_3; SUP-1, SUP-2)*
- [ ] CA-4: Al elegir Automotor se abre "Datos del asegurado" con el ramo indicado y la pregunta "¿A quién querés asegurar?" con las opciones "Nuevo cliente" y "Cliente existente"; no se consultó ninguna compañía ni se creó nada. *(CU-09 paso 4, postcondiciones 2 y 3; CU-10 paso 1)*
- [ ] CA-5: "Volver" desde "Datos del asegurado" lleva a "Elegí la cobertura" y la cotización en curso (ramo incluido) queda descartada; al elegir un ramo se empieza de cero. *(CU-10 1a; CU-09 SUP_5)*
- [ ] CA-6: "Nuevo cliente" muestra tipo y número de documento, nombre y apellido, email, teléfono y comentarios; con tipo de documento CUIT, nombre y apellido se reemplazan por un único campo "Razón social". *(CU-10 pasos 2 y 3, RN_3)*
- [ ] CA-7: Con documento DNI, un número que no tiene 7 u 8 números marca el campo como inválido; con CUIT, uno que no tiene 11 números también; la razón social de menos de 2 caracteres es inválida. *(CU-10 5a, RN_3)*
- [ ] CA-8: Falta de un dato obligatorio, email inválido o teléfono de menos de 8 números marcan cada campo inválido, conservan lo escrito y no avanzan. *(CU-10 5a, RN_3)*
- [ ] CA-9: Con todos los datos válidos y el documento libre en este PAS, "Cotizar ahora" deja la cotización asociada a los datos del cliente nuevo sin escribir nada en base y sin incorporarlo a Cartera. *(CU-10 paso 6, postcondición 2)*
- [ ] CA-10: "Volver" desde el formulario descarta lo escrito y lleva a "Datos del asegurado". *(CU-10 alt 4)*
- [ ] CA-11: "Cliente existente" muestra "Elegí el cliente" con los clientes almacenados del PAS (incluidos los que no están en Cartera ni en Leads), cada uno con su nombre y el ramo de su póliza, o la cantidad de pólizas si tiene más de una, y la localidad del cliente si la tiene cargada (si no, solo el ramo); nunca muestra clientes de otro PAS. No hay buscador. *(CU-10 2.1, que pasa a decir "el ramo de su póliza y la localidad del cliente, o la cantidad de pólizas si tiene más de una"; RN_4; SUP-6)*
- [ ] CA-12: Si el PAS no tiene clientes almacenados, "Elegí el cliente" muestra el estado vacío con un acceso a "Nuevo cliente" que abre el formulario. *(CU-10 2.1a)*
- [ ] CA-13: "Cambiar a cliente nuevo" abre el formulario de "Nuevo cliente". *(CU-10 2.1b)*
- [ ] CA-14: Al elegir un cliente existente la cotización carga su nombre, email, teléfono y documento sin modificar al cliente, aunque le falte el email o el teléfono. *(CU-10 2.3, RN_6; SUP-8 de esta spec)*
- [ ] CA-15: Si el documento ingresado corresponde a un cliente del mismo PAS (también con `activa=false`), se informa la coincidencia, se muestra ese cliente y se ofrece "Usar este cliente" o "Corregir documento". Al usarlo se asocia ese cliente, no se crea otro registro y se descartan los datos tipeados. *(CU-10 5b, RN_2, RN_6; SUP-7)*
- CA-16 y CA-17: retirados (PA-11 resuelta: la unicidad es por productor y no existe el aviso de documento de otro productor). Se conservan los números para no renumerar.
- [ ] CA-18: Si falla la consulta de unicidad, no se avanza y no se asume que el documento está libre; se informa el error y se puede reintentar. *(CU-10 5; sección 6)*
- [ ] CA-19: Entrar a `/cotizar/asegurado...` sin ramo elegido, o recargar a mitad del flujo, lleva a "Elegí la cobertura" con la cotización vacía. *(CU-09 postcondición 4; SUP-3)*
- [ ] CA-20: Mientras dura el flujo no se escribe nada en base ni en almacenamiento persistente del navegador. *(CU-09 postcondición 4, CU-10 postcondición 2; SUP-3)*
- [ ] CA-21: A 390 px las pantallas se ven en columna única con la barra inferior, y desde 1024 px con el menú lateral, como los frames mobile y de escritorio de la sección 4.2; ninguna pantalla scrollea en horizontal a 390, 768, 1024 y 1440 px. *(Spec de layout de escritorio; regla de mobile y escritorio)*
- [ ] CA-22: El cliente preseleccionado muestra nombre y apellido, documento, email y teléfono, sin la pregunta inicial; "Confirmar cliente" lo asocia a la cotización y "Elegir otro cliente" muestra la pregunta. *(CU-10 1b)*
- [ ] CA-23: Al terminar CU-10 (cliente nuevo válido, cliente existente elegido o cliente preseleccionado confirmado) el PAS ve la pantalla provisoria de "próximo paso" con el cliente elegido y el aviso de que la carga del auto viene después; "Volver" regresa a "Datos del asegurado" sin crear nada. *(CU-10 pasos 6 y 7, postcondiciones 1 y 5; decisión 2026-11-26)*
- [ ] CA-24: Tras la migración, `asegurado` tiene `telefono`, `comentarios`, `activa` y `localidad`, y la base rechaza un segundo `asegurado` con el mismo (`tipo_documento_sigla`, `numero_documento`) dentro del mismo productor (otro productor sí puede cargar el mismo documento); un `CHECK` de formato rechaza un DNI o CUIT con puntos, guiones o longitud incorrecta; las filas existentes se leen con la política nueva y ninguna se perdió. *(CU-10 RN_2; sección 4.3)*
- [ ] CA-25: Con una sesión de Supabase Auth, un PAS lee los clientes de su propio productor y ninguno de otro productor, y una sesión anónima no lee nada. *(CU-10 RN_2, RN_4; sección 4.3.c)*

### Trazabilidad

| CA | CU / Jira |
|---|---|
| CA-1 | CU-09 RN_1 · ERP-87 |
| CA-2 | CU-09 pasos 1 a 2, RN_2 · ERP-87 |
| CA-3 | CU-09 2.1 a 2.4, RN_3, SUP_1 a SUP_3 · ERP-87 |
| CA-4 | CU-09 paso 4, postcondiciones 1 a 3 · CU-10 paso 1 · ERP-87 / ERP-89 |
| CA-5 | CU-10 1a, CU-09 SUP_5 · ERP-89 |
| CA-6 | CU-10 pasos 2 y 3, RN_3 · ERP-89 |
| CA-7, CA-8 | CU-10 5a, RN_3 · ERP-89 |
| CA-9 | CU-10 paso 6, postcondiciones 1 y 2, RN_7 · ERP-89 |
| CA-10 | CU-10 alt 4 · ERP-89 |
| CA-11 a CA-14 | CU-10 2.1, 2.1a, 2.1b, 2.3, RN_4, RN_6, SUP_2 · ERP-89 |
| CA-15 | CU-10 5b, RN_2, RN_6, SUP_8 · ERP-89 |
| CA-16, CA-17 | retirados (PA-11) |
| CA-18, CA-19, CA-20 | CU-09 postcondición 4, CU-10 postcondiciones 1 a 4 · ERP-87 / ERP-89 |
| CA-21 | Spec de layout de escritorio · ERP-87 / ERP-89 |
| CA-22 | CU-10 1b · ERP-89 |
| CA-23 | CU-10 pasos 6 y 7, postcondiciones 1 y 5 · ERP-89 |
| CA-24 | CU-10 RN_2, RN_3 · ERP-89 |
| CA-25 | CU-10 RN_2, RN_4 · ERP-89 |

> Los criterios de Jira de ERP-87 y ERP-89 están alineados con los CU (que mandan). No se consultó Jira en esta redacción: si el revisor encuentra un criterio de Jira sin CA acá, se agrega.

## 8. Decisiones descartadas

| Alternativa | Por qué no |
|---|---|
| Abrir la lectura de `asegurado` a todos los productores para chequear el documento | Expone nombre, email y documento de clientes ajenos; viola CU-10 RN_2 y 5c |
| Chequeo del documento desde el navegador con el SDK de Supabase | Rompe la regla de acceso a datos de `front/` y deja la consulta sondeable sin control del servidor |
| Función `SECURITY DEFINER` que devuelve la fila o el nombre del otro productor | Expone datos; la función solo debe devolver existe/no existe |
| Documento único en toda la red (CU-10 RN_7 original) con función `SECURITY DEFINER` de chequeo | Bloquea cotizaciones legítimas (la misma persona puede ser cliente de dos productores), exige una función con permisos elevados y abre un riesgo de enumeración. Descartada por Yaco el 2026-11-30 (PA-11) |
| Tabla `persona` con una relación por productor | Rediseño grande (`aviso`, `lead` y `poliza` apuntan a `asegurado(id)`) y vuelve a pedir un chequeo entre productores. Se puede agregar después con `persona_id`, porque el documento queda normalizado |
| Confiar solo en la restricción única en base | No avisa antes de cotizar; por eso se combina con el chequeo en pantalla (4.3) |
| Solo el chequeo en pantalla, sin restricción en base | No cierra la carrera entre dos altas simultáneas del mismo productor ni protege a futuros caminos de carga; se decide tener ambos |
| Persistir la cotización en curso (borrador) en base o en el navegador | Es CU-12, diferido; el CU-09 postcondición 4 y el CU-10 piden que no quede nada guardado |
| Una pantalla única con todo el flujo en un solo componente | Cada pantalla tiene su estado, su "Volver" y su frame; rutas separadas permiten probarlas y enlazarlas |
| Dos specs, una por US | Comparten el estado de la cotización, el layout y las rutas; separarlas duplicaría decisiones |

## 9. Supuestos

Los marcados con [x] fueron confirmados; el resto son propuestas a confirmar, no hechos.

- [x] SUP-1: Los ramos no habilitados se ven grisados y deshabilitados con la etiqueta "Próximamente" (no se ocultan) → *confirmado por: Yaco, 2026-11-26*
- [x] SUP-2: En esta etapa solo Automotor está habilitado, porque el hub cotiza solo Automotor vía Mercantil. Restringe CU-09 RN_3, que habilita Automotor, Hogar, Consorcio y Comercio → *confirmado por: Yaco, 2026-11-26*
- [x] SUP-3: La cotización en curso vive solo en la sesión: estado en memoria del navegador, sin persistir nada hasta CU-14; recargar la pierde (CU-12 diferido) → *confirmado por: Yaco, 2026-11-27*
- [x] SUP-4: Quién habilita los ramos: fijo en código en la iteración 1; la configuración por broker llega con CU-49 → *confirmado por: Yaco, 2026-11-27* (CU-09 SUP_4)
- [x] SUP-5: En la iteración 1 el asegurado es el tomador (CU-10 SUP_4) → *confirmado por: Yaco, 2026-11-26*
- [x] SUP-6: Sin buscador por nombre o documento en "Cliente existente" en este corte (coincide con el Figma; CU-10 SUP_6) → *confirmado por: Yaco, 2026-11-26*
- [x] SUP-7: Con documento duplicado en el mismo PAS, los datos tipeados se descartan y no se modifica al cliente existente → *confirmado por: Yaco, 2026-11-27* (CU-10 RN_6 y SUP_8)
- [x] SUP-8: Al elegir un cliente existente se traen email, teléfono y documento (el envío de la propuesta los necesita, CU-14); si falta alguno igual se puede seguir → *confirmado por: Yaco, 2026-11-27* (CU-10 SUP_2)
- [x] SUP-9: El texto del estado vacío de "Elegí el cliente" ("No tenés clientes para elegir.") y los demás textos de pantalla de 4.2 (documento duplicado, cargando, errores de carga y de red, próximo paso) son finales → *confirmado por: Yaco, 2026-11-27, textos finales*
- [x] SUP-10: Los mensajes de error de validación de la sección 4.2 son finales → *confirmado por: Yaco, 2026-11-27, textos finales*
- [x] SUP-11: El motor de base es PostgreSQL 11 o posterior, de modo que `ADD COLUMN ... NOT NULL DEFAULT <constante>` es solo metadata y no reescribe la tabla → *verificado en `supabase/config.toml` (`major_version = 17`) para el entorno local; la versión de los entornos alojados se confirma al escribir el plan*
- [x] SUP-12: El identificador del productor en `asegurado.id_productor` es el mismo `uuid` que `auth.uid()` de la sesión de Supabase Auth, por lo que la política `asegurado_select_propio` puede compararlos directamente → *verificado en `20261113023300_reconciliar_usuario_con_auth.sql` (`productor.id` y `asegurado.id_productor` pasan a `uuid` para compartirlo con Auth) y en el mismo patrón de `aviso_select_propio`*
- [ ] SUP-13: `ALTER VIEW ... SET (security_invoker = true)` (4.3.c) requiere PostgreSQL 15 o posterior → *verificado en local (`major_version = 17`); la versión de los entornos alojados NO está confirmada y debe confirmarse antes de aplicar la migración allí*.

## 10. Preguntas abiertas

- [x] PA-1 (resuelta): el selector ofrece solo DNI y CUIT en la iteración 1 (el catálogo `tipos_documento` trae más, pero el CU define validación solo para esos dos) → *decidió: Yaco, 2026-11-27 (confirmado por Yaco 2026-11-27)*
- [x] PA-2 (resuelta): las filas existentes de `asegurado` quedan `activa=TRUE`; las nuevas nacen `FALSE` → *decidió: Yaco, 2026-11-27 (confirmado por Yaco 2026-11-27)*
- [x] PA-3 (resuelta): al terminar CU-10 sin carga del riesgo se muestra una pantalla provisoria de "próximo paso" con el cliente elegido y el aviso de que la carga del auto viene después → *decidió: Yaco, 2026-11-26.* Sin diseño propio en Figma (PA-9)
- [x] PA-4 (resuelta): la localidad es una columna del cliente (`asegurado`); un cliente nuevo queda con localidad vacía y se completa en otra instancia (por ejemplo al cargar el riesgo con el código postal); la lista muestra solo el ramo si no hay localidad; el formulario de "Nuevo cliente" no cambia → *decidió: Yaco, 2026-11-26.* Queda como nota para CU-17: definir cómo y cuándo se completa la localidad
- [x] PA-5 (resuelta, ya no aplica): sin chequeo de documento de otro productor no hay sondeos que registrar ni límite de tasa que fijar (PA-11) → *decidió: Yaco, 2026-11-30*
- [x] PA-6 (resuelta): `telefono VARCHAR(32) NULL` y `comentarios TEXT NULL`, opcionales; los clientes viejos quedan sin teléfono → *decidió: Yaco, 2026-11-27 (confirmado por Yaco 2026-11-27)*
- [x] PA-7 (resuelta): la unicidad va en base por productor (PA-11), con normalización solo de DNI y CUIT, `CHECK` de formato, auditoría de duplicados que aborta, orden y reversibilidad descritos en 4.3, y revisión independiente hecha el 2026-11-30 ("apta con condiciones", incorporadas) → *decidió: Yaco, 2026-11-30 (normalización y política de lectura)*. La revisión se repite sobre la migración escrita
- [x] PA-8 (resuelta): el formulario con datos precargados del lead (CU-10 1c) no se implementa en este corte; queda para la US del lead; el caso 1c sigue fuera de alcance, como ya dice 4.2 → *decidió: Yaco, 2026-11-30*
- [x] PA-9 (resuelta): la pantalla provisoria de "próximo paso" es un mensaje simple (nombre del cliente elegido y leyenda de que la carga del auto viene después), sin diseño propio en Figma; excepción explícita a "Figma primero"; se rediseña cuando exista CU-17 → *decidió: Yaco, 2026-11-26*
- [x] PA-10 (resuelta): la localidad va en el cliente, no en la póliza. CU-10 2.1 pasa a decir "el ramo de su póliza y la localidad del cliente, o la cantidad de pólizas si tiene más de una"; ese ajuste del CU lo hace otra rama, no esta spec → *decidió: Yaco, 2026-11-26*
- [x] PA-11 (resuelta): el documento (DNI o CUIT) es único por productor; dos productores pueden tener cargado el mismo documento como clientes distintos que no se ven entre sí. Se modifica CU-10 RN_2 (antes: único en la red) y desaparecen la función `SECURITY DEFINER`, el chequeo de otro productor y su pantalla → *decidió: Yaco, 2026-11-30; confirmado con Mateo, según informó Yaco el 2026-11-30*

## 11. Historial de cambios

| Fecha | Cambio | Motivo | PR |
|---|---|---|---|
| 2026-11-26 | Versión inicial (borrador). Wireframes y alta fidelidad en Figma (mobile y escritorio) | ERP-87 y ERP-89; arranque del multicotizador | |
| 2026-11-26 | Decisiones del usuario: solo Automotor habilitado (SUP-2); no habilitados grisados con "Próximamente" (SUP-1); asegurado = tomador (SUP-5); sin buscador en "Cliente existente" (SUP-6); pantalla provisoria de "próximo paso" (CA-23, antes PA-3); migración dentro de ERP-89 con columnas nuevas y unicidad en base más chequeo en pantalla (4.3, CA-24). PA-2, PA-3, PA-4, PA-6 y PA-7 resueltos o reducidos. Se agregan PA-9 y PA-10 | Resolución de supuestos por Yaco | |
| 2026-11-26 | Corrección: la localidad de la lista pasa de "localidad de su póliza" (CU-10 2.1) a `asegurado.localidad`; se anota como discrepancia con el CU (PA-10). Se retira "no persiste nada" del tipo de spec: la migración sí cambia el esquema, la cotización sigue sin persistir | Decisión 6 | |
| 2026-11-26 | Resueltos PA-4, PA-9 y PA-10: localidad del cliente (no de la póliza), vacía en clientes nuevos y sin cambios en el formulario; la lista muestra solo el ramo si no hay localidad; la pantalla provisoria de "próximo paso" es un mensaje simple sin frame en Figma (excepción explícita a "Figma primero", a rediseñar con CU-17). Se corrige 4.2, 4.3, CA-11 y la fila de PA-4 | Decisiones de Yaco; la corrección de CU-10 2.1 se hace en otra rama | |
| 2026-11-27 | Decisiones confirmadas por Yaco: PA-1 (solo DNI y CUIT), PA-2 (`activa` TRUE en filas existentes, FALSE en nuevas), PA-6 (`telefono` VARCHAR(32) NULL y `comentarios` TEXT NULL), SUP-3, SUP-4, SUP-7 y SUP-8. SUP-9 y SUP-10: textos finales completados contra Figma (tabla de textos en 4.2, con errores de carga, red, cargando, documento duplicado y próximo paso). Siguen abiertos PA-5, PA-7 y PA-8 como propuesta para el revisor,. La redacción del error del campo de documento ajeno queda como la de la spec ("Documento no disponible para cotizar") y se ajusta la alta fidelidad de Figma | Resolución de supuestos por Yaco y revisión de textos contra Figma | |
| 2026-11-30 | Se agrega PA-11: confirmar si el documento debe ser único en toda la red (CU-10 RN_7) o solo por productor, porque de eso depende la función `SECURITY DEFINER` de 4.3. Sin cambios en el diseño vigente | Pregunta de Yaco durante la lectura de la migración | |
| 2026-11-30 | Resueltos PA-8 (sin precarga desde lead en este corte) y el límite de tasa de PA-5 (10 chequeos por minuto por sesión). PA-5 (registro de chequeos) queda atado a PA-11; PA-11 sigue abierta | Cuestionario de preguntas abiertas con Yaco | |
| 2026-11-30 | Resuelta PA-11: unicidad del documento por productor. Se retiran la función `SECURITY DEFINER`, el chequeo de otro productor, la pantalla de documento ajeno, CA-16 y CA-17; PA-5 deja de aplicar; se ajustan RN-7, CA-24, 4.3 y la sección 8. CU-10 RN_2, 5c y SUP_3 se ajustan en la misma rama. Figma pendiente | Decisión de Yaco tras revisar el modelo de datos | |
| 2026-11-30 | Revisión independiente de la migración ("apta con condiciones"): se incorpora una política de lectura nueva con `auth.uid()` (la RLS actual usa `app.*` y no lee con Supabase Auth; 4.3.c y CA-25), normalización solo de DNI y CUIT con `CHECK` de formato, orden de `activa` sin `UPDATE`, auditoría de duplicados y pruebas ampliadas; se quita `documentoPerteneceAOtroProductor` del contrato. PA-7 resuelta | Revisor independiente y decisiones de Yaco | |
| 2026-11-30 | **Aprobada por Yaco.** PA-11 confirmada con Mateo (según Yaco). Se agregan SUP-11 (PostgreSQL 11 o posterior) y SUP-12 (`id_productor` = `auth.uid()`), verificados en el repo. La revisión independiente de la migración se repite sobre la migración escrita y antes de mergearla | Cierre de la spec tras la revisión independiente | Yaco |
| 2026-12-01 | Se quita la actualización de `docs/sql/schema/schema.sql` de la migración: las migraciones son la fuente de verdad del esquema y ese archivo ya estaba desfasado (`id_productor` INTEGER, sin `aviso` ni `lead`). Sin cambios en el diseño de la migración | Decisión de Yaco al revisar la rebanada 1 | |
| 2026-12-01 | Se quita el respaldo en tabla temporal de la normalización (4.3.b.2) y los `NOTICE` con documentos; queda un `NOTICE` con la cantidad de filas y un comentario de volcado previo para bases con datos reales | Base de desarrollo, sin datos que proteger (decisión de Yaco) | |
| 2026-12-01 | `CHECK` de formato endurecido: los tipos distintos de DNI y CUIT exigen número no vacío, recortado y en mayúsculas (4.3.b.2) | Revisión de la migración: `ELSE TRUE` dejaba pasar vacío, espacios y minúsculas | |
| 2026-12-01 | Corrección de 4.3.c: la vista `cliente` sí abría cruce entre productores (era de `postgres` sin `security_invoker`, con permisos para `anon` y `authenticated`). La migración la pasa a `security_invoker` y le quita los permisos a `anon` | Hallazgo al probar la migración; aprobado por Yaco | |
| 2026-12-01 | Revisión independiente de la migración escrita: auditoría previa del formato antes del `CHECK`; locks corregidos (una sola transacción retiene `ACCESS EXCLUSIVE` hasta el commit); `NOTICE` con el conteo de DNI/CUIT con caracteres raros; pruebas con `\i` y aborto verificado; se agrega SUP-13 (`security_invoker` requiere PostgreSQL 15 o posterior; sin confirmar en lo alojado); se corrige la frase de PASAPORTE y se anotan limitaciones (4.3.b.3) | Revisión independiente | |
| 2026-12-01 | Se agrega a la sección 6 el caso "Tipo de documento sin elegir al tocar Cotizar ahora": se marca el campo y no se muestran nombre y apellido ni razón social hasta elegir el tipo. Sin cambios en los CA ni en el diseño de datos | Decisión de Yaco al revisar los frames de Figma nuevos | |
| 2026-12-04 | Se agrega 4.3.e: función `clientes_del_productor()` (`SECURITY DEFINER`, filtra por `auth.uid()`) para el ramo y la cantidad de pólizas de la lista, porque `poliza_select` sigue atada a `app.*` y no lee con Supabase Auth; 4.3.d queda acotada al chequeo del documento. Supuesto: la cantidad cuenta todas las pólizas del cliente, vigentes o no | Hallazgo al implementar T-10 (rebanada 4b): la spec daba por suficiente la lectura de `asegurado` | |
| 2026-12-05 | Se agrega la política `poliza_select_propio` y `clientes_del_productor()` pasa a `SECURITY INVOKER` (ERP-321); la nota de 4.3.e se actualiza | Observación en la revisión del PR #38: el único aislamiento era un `WHERE` escrito a mano, sin RLS | |
