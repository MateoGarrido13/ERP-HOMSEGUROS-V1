# Spec: Cotizar: elegir ramo y seleccionar o crear cliente (ERP-87 y ERP-89)

| | |
|---|---|
| **US** | ERP-87 (CU-09 Elegir ramo) y ERP-89 (CU-10 Seleccionar o crear cliente) · Jira: https://garridomateosys.atlassian.net/browse/ERP-87 y https://garridomateosys.atlassian.net/browse/ERP-89 |
| **Épica** | Multicotizador (feature `F-multicotizador-auto`, ver `docs/specs/INDEX.md`) |
| **CU origen** | CU-09 `docs/casos-de-uso/PAS/multicotizador/CU-09-Multicotizador_Elegir_Ramo.md` · CU-10 `docs/casos-de-uso/PAS/multicotizador/CU-10-Multicotizador_Seleccionar_o_Crear_Cliente.md` |
| **Tipo** | Pantalla/UI · Datos/backend (lectura y chequeo de unicidad; no persiste nada) |
| **Estado** | Borrador |
| **Autor** | Carril FRONT con IA |
| **Revisor** | Pendiente (revisión independiente obligatoria: la decisión de la sección 4.3 toca datos y permisos) |
| **Fecha** | 2026-11-26 |

## 1. Contexto y objetivo

Hoy el PAS no tiene forma de empezar una cotización: no existe la pestaña "Cotizar" ni las pantallas de ramo y cliente. ERP-87 (CU-09) es la primera pantalla del flujo ("Elegí la cobertura") y ERP-89 (CU-10) es la segunda ("Datos del asegurado"): juntas dejan abierta una cotización con un ramo y un cliente, lista para cargar el riesgo (CU-17, fuera de esta spec). Se redactan en una sola spec porque comparten el estado de la cotización en curso, las mismas rutas y el mismo layout, y no tiene sentido implementar una sin la otra (el CU-10 precondiciona al CU-09).

**Objetivo:** que el PAS, desde la pestaña "Cotizar", elija un ramo habilitado y deje la cotización en curso con un cliente existente o nuevo, validado y sin duplicar documentos en la red, sin persistir nada y sin exponer datos de otro productor.

## 2. Alcance

**Dentro:**
- Pestaña "Cotizar" para el rol PAS (mobile y escritorio) y la pantalla "Elegí la cobertura" con los 8 ramos (SUP-1, SUP-2).
- "Datos del asegurado" con "¿A quién querés asegurar?": Nuevo cliente / Cliente existente.
- Formulario de nuevo cliente (persona física con DNI; variante CUIT con razón social), con validaciones por tipo de documento.
- Lista "Elegí el cliente" con su estado vacío y "Cambiar a cliente nuevo".
- Coincidencia del documento con un cliente del mismo PAS y aviso de documento asociado a otro productor (sin datos).
- Cliente preseleccionado (pantalla de confirmación, solo el contrato de entrada; los orígenes son otras US).
- Estado de la cotización en curso, solo de sesión (SUP-3).
- Diseño en Figma (wireframes y alta fidelidad, mobile y escritorio) y diseño de la verificación de unicidad (4.3, decisión a revisar).

**Fuera de alcance:**
- Carga del riesgo (CU-17 / CU-17b), comparativa (CU-18) y propuesta/envío (CU-13 / CU-14).
- Guardar y retomar la cotización (CU-12, diferido). Persistir el cliente nuevo (CU-14, `activa=false`) y mostrarlo en Cartera (CU-16).
- Entradas ya con ramo o cliente definidos (desde lead CU-08d, recotización CU-11 o ficha de cliente CU-23): se especifica solo el contrato de la pantalla de cliente preseleccionado; los orígenes son de sus US.
- Habilitación de ramos por broker (CU-49) y auditoría (CU-51; RN_6 y RN_7 de los CU: no se audita acá).
- Migraciones y cambios de esquema: esta spec solo los describe (4.3). No se escribe ninguna.
- Pestañas Cartera y Siniestros (no existen sus pantallas).

## 3. Componentes afectados

| Qué | Dónde | Cambio |
|---|---|---|
| Menú | `front/src/components/layout/app-shell.tsx` (`MENU_PAS`) | modificado: ítem "Cotizar" (`/cotizar`) solo para el rol PAS; `MENU_RED` no cambia |
| Pantalla ramo | `front/src/app/(app)/cotizar/page.tsx` | nueva |
| Pantalla "Datos del asegurado" | `front/src/app/(app)/cotizar/asegurado/page.tsx` | nueva |
| Pantalla nuevo cliente | `front/src/app/(app)/cotizar/asegurado/nuevo/page.tsx` | nueva |
| Pantalla elegir cliente | `front/src/app/(app)/cotizar/asegurado/existente/page.tsx` | nueva |
| Layout del flujo | `front/src/app/(app)/cotizar/layout.tsx` | nuevo: provee el estado de la cotización en curso y redirige al rol de red |
| Componentes de UI | `front/src/components/cotizar/` (`selector-ramo`, `opcion-asegurado`, `formulario-cliente`, `lista-clientes`, `aviso-documento`, `cliente-preseleccionado`) | nuevos |
| Estado de la cotización en curso | `front/src/lib/cotizar/estado.ts` (contexto de cliente en memoria) | nuevo |
| Validaciones | `front/src/lib/cotizar/validaciones.ts` (documento por tipo, email, teléfono, razón social) | nuevo |
| Acceso a datos | `front/src/lib/cotizar/clientes.ts` (interfaz `ClientesRepo`), `clientes.supabase.ts` (implementación), `index.ts` (punto único) | nuevo; mismo patrón que `front/src/lib/pendientes/` |
| Datos | Función de base para chequear documento de otro productor | **solo descrita (4.3); migración fuera de esta spec** |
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
5. El sistema valida los campos y verifica que el documento no pertenezca a otro cliente (paso 5). Si todo está bien, la cotización queda con los datos del cliente, sin incorporarlo a la cartera (paso 6) y sigue con la carga del riesgo (paso 7, fuera de alcance; ver PA-3).

Alternativos:
- **Ramo no habilitado** (CU-09 2.1 a 2.4): el tap no abre ningún flujo y el PAS sigue en la pantalla (SUP-1: los no habilitados se ven con "Próximamente", deshabilitados).
- **Volver desde "Datos del asegurado"** (CU-10 1a): vuelve a "Elegí la cobertura" y descarta la cotización en curso, ramo incluido (CU-09 SUP_5 resuelto).
- **Cliente existente** (CU-10 2.1 a 2.4): lista "Elegí el cliente" con los clientes almacenados del PAS; al elegir uno, la cotización carga sus datos y sigue al riesgo. Sin clientes: estado vacío con acceso a "Nuevo cliente" (2.1a). "Cambiar a cliente nuevo" va al formulario (2.1b). Sin búsqueda en el primer corte (SUP-6).
- **Volver desde el formulario** (CU-10 alt 4): descarta lo escrito y vuelve a "Datos del asegurado".
- **Datos inválidos** (5a): marca cada campo inválido, conserva lo escrito y no avanza.
- **Documento ya existe en el mismo PAS** (5b): informa la coincidencia, muestra ese cliente y ofrece "Usar este cliente" o "Corregir documento". Al usarlo, se asocia ese cliente, no se crea otro registro y se descartan los datos tipeados (SUP-7). Tipo y número de documento quedan en la cotización.
- **Documento de otro productor** (5c): aviso "Este asegurado ya está asociado a otro productor", sin ficha, nombre ni datos de contacto; no se asocia ni se puede cotizar; el PAS corrige el documento o vuelve (4.3).
- **Cliente preseleccionado** (1b): la pantalla muestra los datos del cliente sin la pregunta inicial; "Confirmar cliente" lo asocia; "Elegir otro cliente" vuelve a la pregunta. Los orígenes (ficha, recotización, lead) no se implementan acá.
- **Lead sin cliente en cartera** (1c): abre el formulario con datos de contacto precargados; fuera de alcance salvo que el formulario acepte valores iniciales.

### 4.2 Pantallas y estados

| Pantalla / componente | Estados | Comportamiento en mobile | Comportamiento en escritorio |
|---|---|---|---|
| Elegí la cobertura | por defecto (8 ramos; Automotor habilitado); no habilitado (deshabilitado con etiqueta "Próximamente") | Grilla de 2 columnas con tarjetas de ramo; barra inferior con "Cotizar" activo | Grilla de 4 columnas con anchos fijos; menú lateral con "Cotizar" resaltado |
| Datos del asegurado | por defecto | "‹ Volver", título, chip "Ramo: Automotor", pregunta y dos opciones de ancho completo | Misma pantalla en el contenido, opciones de ancho fijo |
| Nuevo cliente (DNI) | vacío; con foco; con error; enviando | Tipo y número de documento en una fila; nombre y apellido en una fila; email, teléfono y comentarios apilados; "Cotizar ahora" y "Volver" apilados | Mismo formulario con ancho fijo; botones en una fila |
| Nuevo cliente (CUIT) | igual; "Razón social" en lugar de nombre y apellido | igual | igual |
| Elegí el cliente | con lista (nombre y ramo/localidad o "N pólizas"); vacío ("No tenés clientes para elegir." con botón "Nuevo cliente"); cargando; error de carga | Tarjetas de ancho completo y enlace "Cambiar a cliente nuevo" | Tarjetas de ancho fijo |
| Documento ya cargado (mismo PAS) | aviso informativo + tarjeta del cliente + "Usar este cliente" / "Corregir documento" | Apilado | Botones en una fila |
| Documento de otro productor | campo con error, aviso de peligro, "Cotizar ahora" deshabilitado, "Volver" activo | Apilado | Botones en una fila |
| Cliente preseleccionado | datos (nombre y apellido, documento, email, teléfono) + "Confirmar cliente" / "Elegir otro cliente" | Apilado | Botones en una fila |
| Errores de validación | por campo, con borde y texto de error; lo escrito se conserva | Mensaje bajo cada campo | Igual |

- Navegación de entrada: pestaña/ítem "Cotizar" (solo rol PAS). Salida: hacia la carga del riesgo (fuera de alcance, PA-3). "Volver" según 4.1; el rol de red que entra por URL a `/cotizar` es redirigido a `/red` (como ERP-17 PA-3).
- Validaciones de formulario (campo → regla → mensaje; los mensajes son propuesta de UX, SUP-10):
  - Tipo de documento → obligatorio; opciones a definir (PA-1) → "Elegí el tipo de documento".
  - DNI → 7 u 8 números → "El DNI debe tener 7 u 8 números".
  - CUIT → 11 números → "El CUIT debe tener 11 números".
  - Nombre y apellido (documento distinto de CUIT) → obligatorios → "Campo obligatorio".
  - Razón social (documento CUIT) → obligatoria, al menos 2 caracteres → "Campo obligatorio" / "Mínimo 2 caracteres".
  - Email → obligatorio y válido → "Ingresá un email válido".
  - Teléfono → obligatorio, al menos 8 números → "Mínimo 8 números".
  - Comentarios → opcional.
  - Documento de otro productor → "Documento no disponible para cotizar" en el campo y el aviso "Este asegurado ya está asociado a otro productor" con "No se puede cotizar. Corregí el documento o volvé para abandonar." (mismo mensaje para cualquier documento ajeno).
- Accesibilidad: cada campo con su `label` y el error asociado (`aria-describedby`); el ramo no habilitado se marca `aria-disabled` y no es operable; ítem activo del menú con `aria-current="page"` (comportamiento de `AppNav`).
- Referencia de diseño (Figma, archivo `dqM3vmFc3i8F3FyKIqiXvD`; base `https://www.figma.com/design/dqM3vmFc3i8F3FyKIqiXvD/`, se agrega `?node-id=<id con guion>`). Primero los wireframes y después la alta fidelidad sobre ellos:
  - **Wireframes mobile**, sección "PAS · Cotizar (390×844)" `120:2` (página "Wireframes · PAS"): Elegí la cobertura `120:3`; Datos del asegurado `120:58`; Nuevo cliente (DNI) `120:83`; Nuevo cliente (CUIT = razón social) `120:137`; Elegí el cliente `120:186`; Elegí el cliente (vacío) `120:216`; Documento ya cargado (mismo PAS) `120:234`; Documento de otro productor `120:273`; Cliente preseleccionado `120:310`; Errores de validación `120:342`.
  - **Wireframes escritorio**, sección "PAS · PC · Cotizar (1440×900)" `121:2`: Elegí la cobertura `121:3`; Datos del asegurado `121:69`; Nuevo cliente (DNI) `121:107`; Nuevo cliente (CUIT) `121:174`; Elegí el cliente `121:236`; Elegí el cliente (vacío) `121:279`; Documento ya cargado `121:310`; Documento de otro productor `121:362`; Cliente preseleccionado `121:412`; Errores de validación `121:457`.
  - **Alta fidelidad mobile**, sección "PAS · Cotizar (390×844) · Alta fidelidad" `123:322` (página "Alta fidelidad"): `123:323`, `123:408`, `123:457`, `123:542`, `123:621`, `123:674`, `123:715`, `123:780`, `123:842`, `123:897` (mismo orden que los wireframes).
  - **Alta fidelidad escritorio**, sección "PAS · PC · Cotizar (1440×900) · Alta fidelidad" `123:982`: `123:983`, `123:1070`, `123:1123`, `123:1212`, `123:1295`, `123:1352`, `123:1397`, `123:1466`, `123:1532`, `123:1591` (mismo orden).
  - Diferencias respecto del diseño: el diseño muestra el menú completo (Cotizar, Cartera, Siniestros, Pendientes, Perfil); se implementa solo "Cotizar" además de lo ya existente (misma decisión que la spec de layout). Los frames de lista usan datos de ejemplo ("Rosario", "Córdoba"): la localidad no existe en el esquema actual (PA-4).

### 4.3 Modelo de datos

Esta spec no persiste nada. Lo que sí necesita es leer clientes del PAS y chequear unicidad del documento en la red. Estado actual del esquema (`supabase/migrations/20261113023206_schema_actual.sql`):

| Entidad | Campos relevantes | Notas |
|---|---|---|
| `asegurado` | `id`, `id_productor` (NOT NULL), `nombre`, `apellido` (el comentario del esquema dice "o Razon social"), `email`, `tipo_documento_sigla`, `numero_documento`, timestamps | No hay columna de teléfono, comentarios, `activa` ni localidad. No hay restricción de unicidad sobre (`tipo_documento_sigla`, `numero_documento`): solo índice por `id_productor`. |
| `tipos_documento` | `sigla`, código AFIP, descripción | Catálogo (DNI, CUIT, LE, pasaporte, etc.). |
| `poliza` | `id_asegurado`, `tipo` (HO, AU, CO, CC), `vigente`, vigencia | Sirve para "ramo de su póliza" y la cantidad de pólizas; no tiene localidad. |
| Cotización en curso | ramo, cliente (existente por `id` o datos del nuevo), tipo y número de documento | Solo en memoria del navegador (SUP-3). No es una entidad de base. |

Permisos actuales (RLS): `asegurado_select` deja a un productor leer solo sus asegurados (`id_productor = current_productor_id()`) y al administrador todo; `asegurado_escritura` es solo del administrador. Consecuencias:
- La lista "Elegí el cliente" y el chequeo "mismo PAS" funcionan con la lectura actual, sin cambios de permisos.
- El chequeo "documento de otro productor" **no se puede resolver con la RLS actual** (el productor no ve filas ajenas) y **no debe resolverse abriendo la lectura**.

> **DECISIÓN DE DISEÑO A REVISAR (riesgo alto: datos y permisos). Requiere revisión independiente antes de aprobar esta spec y antes de cualquier migración.**
>
> **Opción propuesta:** una función de base `SECURITY DEFINER` (nombre tentativo `documento_pertenece_a_otro_productor(p_tipo text, p_numero text) returns boolean`) con `search_path` fijado, que devuelve **solo** `true` o `false`: `true` si existe un `asegurado` con ese tipo y número y su `id_productor` es distinto del productor de la sesión. Nunca devuelve filas, ids, nombres ni conteos. Se ejecuta solo para sesiones con `sesion_es_productor()`; se revoca `EXECUTE` a `PUBLIC` y se concede solo al rol autenticado. Se llama desde el servidor (acción de servidor vía `ClientesRepo`), no desde el navegador con el SDK. La `asegurado_select` no se toca.
>
> **Riesgos a evaluar en la revisión:**
> 1. Enumeración: aun con un booleano, un PAS puede sondear documentos y saber cuáles están asociados a otro productor. El CU lo acepta en cuanto al mensaje ("ya está asociado a otro productor"), pero se pide limitar la tasa por sesión y registrar los intentos (si la auditoría CU-51 lo permite; hoy RN_7 del CU-10 dice que elegir o cargar cliente no se audita, por lo que registrar sondeos es una excepción a decidir, PA-5).
> 2. Normalización: comparar números de documento normalizados (solo dígitos) para que el formato no evada el chequeo.
> 3. Carrera: el chequeo no reemplaza la unicidad real. Cuando se persista (CU-14) hace falta una restricción única en base sobre (`tipo_documento_sigla`, `numero_documento`) que hoy no existe; podría chocar con datos existentes y es un cambio de datos de riesgo alto que va en su propia spec/migración, con revisión independiente.
> 4. Mismo mensaje y mismo tiempo de respuesta ante cualquier documento ajeno.
> 5. Cobertura de pruebas: tests de RLS con dos productores (el productor B no obtiene filas del A y la función no devuelve más que un booleano).
>
> **Alternativas evaluadas:** ver sección 8.

- Migraciones / datos iniciales: ninguna en esta spec. La función, el índice único y las columnas faltantes (teléfono, comentarios, `activa`, localidad si corresponde) se definen en una spec de datos aparte o en el plan, con revisión independiente.
- Datos mock vs. datos reales: hasta que exista la función de base, `ClientesRepo` puede tener una implementación de ejemplo con datos sintéticos para desarrollo (como `pendientes` antes de su migración). El prototipo no se importa.

### 4.4 Contratos

Interfaz de acceso a datos (no hay API HTTP nueva):

```
ClientesRepo
  listarClientesDelProductor(): ClienteResumen[]
    ClienteResumen: { id, nombre, ramo?: "HO"|"AU"|"CO"|"CC", localidad?: string, cantidadPolizas: number }
  obtenerCliente(id): ClienteDetalle   // email, teléfono y documento (SUP-8)
  buscarPorDocumentoEnMiCartera(tipo, numero): ClienteResumen | null
  documentoPerteneceAOtroProductor(tipo, numero): boolean   // solo existe/no existe
```

- Autenticación y permisos: solo sesión con rol PAS (productor). El rol de red no ve la pestaña y es redirigido (RN-1). Toda lectura queda acotada al productor de la sesión por RLS; el único cruce entre productores es el booleano de 4.3.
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
| RN-7 | Un asegurado está asociado a un solo PAS; el documento es único en la red (DNI persona física, CUIT persona jurídica). Si existe en este PAS se reutiliza (también con `activa=false`); si existe en otro, se avisa sin mostrar datos y no se cotiza | CU-10 RN_2 |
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
| Cambio de tipo de documento con datos escritos | DNI ↔ CUIT cambia entre nombre y apellido y razón social; se conserva el resto (los campos que desaparecen se descartan) y se revalida el número según el nuevo tipo |
| Documento ya cargado en el mismo PAS (también `activa=false`) | Aviso con el cliente coincidente; "Usar este cliente" o "Corregir documento"; no se crea otro registro (CU-10 5b) |
| Documento de otro productor | Aviso sin ficha ni datos de contacto, "Cotizar ahora" deshabilitado, mismo mensaje para cualquier documento ajeno (CU-10 5c) |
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
- [ ] CA-3: Solo Automotor está habilitado; los otros 7 se ven deshabilitados con la etiqueta "Próximamente" y al tocarlos no se abre ningún flujo ni cambia la pantalla. *(CU-09 2.1 a 2.4, RN_3; SUP-1, SUP-2)*
- [ ] CA-4: Al elegir Automotor se abre "Datos del asegurado" con el ramo indicado y la pregunta "¿A quién querés asegurar?" con las opciones "Nuevo cliente" y "Cliente existente"; no se consultó ninguna compañía ni se creó nada. *(CU-09 paso 4, postcondiciones 2 y 3; CU-10 paso 1)*
- [ ] CA-5: "Volver" desde "Datos del asegurado" lleva a "Elegí la cobertura" y la cotización en curso (ramo incluido) queda descartada; al elegir un ramo se empieza de cero. *(CU-10 1a; CU-09 SUP_5)*
- [ ] CA-6: "Nuevo cliente" muestra tipo y número de documento, nombre y apellido, email, teléfono y comentarios; con tipo de documento CUIT, nombre y apellido se reemplazan por un único campo "Razón social". *(CU-10 pasos 2 y 3, RN_3)*
- [ ] CA-7: Con documento DNI, un número que no tiene 7 u 8 números marca el campo como inválido; con CUIT, uno que no tiene 11 números también; la razón social de menos de 2 caracteres es inválida. *(CU-10 5a, RN_3)*
- [ ] CA-8: Falta de un dato obligatorio, email inválido o teléfono de menos de 8 números marcan cada campo inválido, conservan lo escrito y no avanzan. *(CU-10 5a, RN_3)*
- [ ] CA-9: Con todos los datos válidos y el documento libre en la red, "Cotizar ahora" deja la cotización asociada a los datos del cliente nuevo sin escribir nada en base y sin incorporarlo a Cartera. *(CU-10 paso 6, postcondición 2)*
- [ ] CA-10: "Volver" desde el formulario descarta lo escrito y lleva a "Datos del asegurado". *(CU-10 alt 4)*
- [ ] CA-11: "Cliente existente" muestra "Elegí el cliente" con los clientes almacenados del PAS (incluidos los que no están en Cartera ni en Leads), cada uno con su nombre y el ramo de su póliza, o la cantidad de pólizas si tiene más de una; nunca muestra clientes de otro PAS. *(CU-10 2.1, RN_4; SUP-8, PA-4)*
- [ ] CA-12: Si el PAS no tiene clientes almacenados, "Elegí el cliente" muestra el estado vacío con un acceso a "Nuevo cliente" que abre el formulario. *(CU-10 2.1a)*
- [ ] CA-13: "Cambiar a cliente nuevo" abre el formulario de "Nuevo cliente". *(CU-10 2.1b)*
- [ ] CA-14: Al elegir un cliente existente la cotización carga su nombre, email, teléfono y documento sin modificar al cliente, aunque le falte el email o el teléfono. *(CU-10 2.3, RN_6; SUP-8 de esta spec)*
- [ ] CA-15: Si el documento ingresado corresponde a un cliente del mismo PAS (también con `activa=false`), se informa la coincidencia, se muestra ese cliente y se ofrece "Usar este cliente" o "Corregir documento". Al usarlo se asocia ese cliente, no se crea otro registro y se descartan los datos tipeados. *(CU-10 5b, RN_2, RN_6; SUP-7)*
- [ ] CA-16: Si el documento pertenece a un cliente de otro PAS, se muestra "Este asegurado ya está asociado a otro productor" sin ficha, nombre ni datos de contacto, "Cotizar ahora" queda deshabilitado y no se asocia el cliente. El mensaje es idéntico para cualquier documento ajeno. *(CU-10 5c, RN_2)*
- [ ] CA-17: La verificación del documento de otro productor no devuelve ni expone ningún dato del cliente ajeno: la respuesta de la capa de datos es solo existe/no existe, y un test con dos productores demuestra que el PAS B no obtiene filas del PAS A. *(CU-10 RN_2; sección 4.3)*
- [ ] CA-18: Si falla la consulta de unicidad, no se avanza y no se asume que el documento está libre; se informa el error y se puede reintentar. *(CU-10 5; sección 6)*
- [ ] CA-19: Entrar a `/cotizar/asegurado...` sin ramo elegido, o recargar a mitad del flujo, lleva a "Elegí la cobertura" con la cotización vacía. *(CU-09 postcondición 4; SUP-3)*
- [ ] CA-20: Mientras dura el flujo no se escribe nada en base ni en almacenamiento persistente del navegador. *(CU-09 postcondición 4, CU-10 postcondición 2; SUP-3)*
- [ ] CA-21: A 390 px las pantallas se ven en columna única con la barra inferior, y desde 1024 px con el menú lateral, como los frames mobile y de escritorio de la sección 4.2; ninguna pantalla scrollea en horizontal a 390, 768, 1024 y 1440 px. *(Spec de layout de escritorio; regla de mobile y escritorio)*
- [ ] CA-22: El cliente preseleccionado muestra nombre y apellido, documento, email y teléfono, sin la pregunta inicial; "Confirmar cliente" lo asocia a la cotización y "Elegir otro cliente" muestra la pregunta. *(CU-10 1b)*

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
| CA-16, CA-17 | CU-10 5c, RN_2, SUP_3 · ERP-89 |
| CA-18, CA-19, CA-20 | CU-09 postcondición 4, CU-10 postcondiciones 1 a 4 · ERP-87 / ERP-89 |
| CA-21 | Spec de layout de escritorio · ERP-87 / ERP-89 |
| CA-22 | CU-10 1b · ERP-89 |

> Los criterios de Jira de ERP-87 y ERP-89 están alineados con los CU (que mandan). No se consultó Jira en esta redacción: si el revisor encuentra un criterio de Jira sin CA acá, se agrega.

## 8. Decisiones descartadas

| Alternativa | Por qué no |
|---|---|
| Abrir la lectura de `asegurado` a todos los productores para chequear el documento | Expone nombre, email y documento de clientes ajenos; viola CU-10 RN_2 y 5c |
| Chequeo del documento desde el navegador con el SDK de Supabase | Rompe la regla de acceso a datos de `front/` y deja la consulta sondeable sin control del servidor |
| Función `SECURITY DEFINER` que devuelve la fila o el nombre del otro productor | Expone datos; la función solo debe devolver existe/no existe |
| Confiar solo en una restricción única en base para detectar el duplicado al guardar | No sirve para avisar antes de cotizar y, sin la restricción actual, el duplicado no se detecta; además persistir es de CU-14 |
| Persistir la cotización en curso (borrador) en base o en el navegador | Es CU-12, diferido; el CU-09 postcondición 4 y el CU-10 piden que no quede nada guardado |
| Una pantalla única con todo el flujo en un solo componente | Cada pantalla tiene su estado, su "Volver" y su frame; rutas separadas permiten probarlas y enlazarlas |
| Dos specs, una por US | Comparten el estado de la cotización, el layout y las rutas; separarlas duplicaría decisiones |

## 9. Supuestos

Todos son propuestas a confirmar, no hechos.

- [ ] SUP-1: Los ramos no habilitados se ven deshabilitados con la etiqueta "Próximamente" (en lugar de ocultarse) → *confirmado por: ___* (CU-09 SUP_3 lo deja abierto)
- [ ] SUP-2: En esta etapa solo Automotor está habilitado, porque el hub cotiza solo Automotor vía Mercantil. Restringe CU-09 RN_3, que habilita Automotor, Hogar, Consorcio y Comercio → *confirmado por: ___*
- [ ] SUP-3: La cotización en curso vive solo en la sesión: estado en memoria del navegador, sin persistir nada hasta CU-14; recargar la pierde (CU-12 diferido) → *confirmado por: ___*
- [ ] SUP-4: Quién habilita los ramos: fijo en código en la iteración 1; la configuración por broker llega con CU-49 → *confirmado por: ___* (CU-09 SUP_4)
- [ ] SUP-5: En la iteración 1 el asegurado es el tomador → *confirmado por: negocio, ___* (CU-10 SUP_4)
- [ ] SUP-6: Sin búsqueda por nombre o documento en "Cliente existente" en el primer corte → *confirmado por: ___* (CU-10 SUP_6)
- [ ] SUP-7: Con documento duplicado en el mismo PAS, los datos tipeados se descartan y no se modifica al cliente existente → *confirmado por: ___* (CU-10 RN_6 y SUP_8)
- [ ] SUP-8: Al elegir un cliente existente se traen email, teléfono y documento (el envío de la propuesta los necesita, CU-14) → *confirmado por: ___* (CU-10 SUP_2)
- [ ] SUP-9: El texto del estado vacío de "Elegí el cliente" ("No tenés clientes para elegir.") es propuesta → *confirmado por: ___*
- [ ] SUP-10: Los mensajes de error de validación de la sección 4.2 son propuesta de UX → *confirmado por: ___*

## 10. Preguntas abiertas

- [ ] PA-1: ¿Qué tipos de documento ofrece el selector? El CU define validación solo para DNI y CUIT, mientras que el catálogo `tipos_documento` trae más (LE, pasaporte, etc.). Propuesta: solo DNI y CUIT en la iteración 1 → *respuesta / quién decide: ___*
- [ ] PA-2: ¿Cómo se identifica a un cliente como "mismo PAS" si no existe la columna `activa` en `asegurado` (el CU habla de `activa=false`)? Hoy el esquema no distingue → *respuesta / quién decide: ___*
- [ ] PA-3: ¿Qué ve el PAS al terminar CU-10 mientras no exista la carga del riesgo (CU-17)? ¿Una pantalla provisoria "Próximamente" o se corta ahí? → *respuesta / quién decide: ___*
- [ ] PA-4: La lista "Elegí el cliente" pide el ramo y la **localidad** de la póliza: la localidad no existe en el esquema (`poliza` tiene `tipo` pero no localidad). ¿De dónde sale (inmueble, dato de riesgo) o se muestra solo el ramo? → *respuesta / quién decide: ___*
- [ ] PA-5: ¿Se registran (auditoría o log) los chequeos de documento de otro productor para detectar sondeos, siendo que CU-10 RN_7 dice que cargar un cliente no se audita? ¿Y qué límite de tasa se aplica? → *respuesta / quién decide: ___*
- [ ] PA-6: El esquema actual no tiene columnas de teléfono ni comentarios en `asegurado`. ¿Quién y cuándo las agrega? (hoy no hace falta para esta spec porque no se persiste; sí para SUP-8 con un cliente existente) → *respuesta / quién decide: ___*
- [ ] PA-7: ¿Dónde y cuándo se agrega la restricción de unicidad del documento en la red (spec de datos aparte, con revisión independiente)? → *respuesta / quién decide: ___*
- [ ] PA-8: ¿Se implementa en este corte el formulario con datos precargados del lead (CU-10 1c) o queda para la US del lead? → *respuesta / quién decide: ___*

## 11. Historial de cambios

| Fecha | Cambio | Motivo | PR |
|---|---|---|---|
| 2026-11-26 | Versión inicial (borrador). Wireframes y alta fidelidad en Figma (mobile y escritorio) | ERP-87 y ERP-89; arranque del multicotizador | |
