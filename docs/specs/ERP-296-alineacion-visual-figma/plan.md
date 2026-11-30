# Plan: Alineación visual de las pantallas del PAS con el Figma (ERP-296)

| | |
|---|---|
| **Spec** | [`spec.md`](spec.md) (`Aprobada` y mergeada en `main` con el PR #20, 2026-11-28) |
| **US** | ERP-296 (Tarea) |
| **Estado** | Aprobado |
| **Autor** | Yaco10 con IA |
| **Revisor** | Yaco10 (excepción: la revisión del segundo integrante se hace después del merge) |

## TL;DR

- **Qué:** llevar Acceso, Perfil y Pendientes al Figma de alta fidelidad, solo estilos y estructura visual. Sin tocar lógica, rutas, mensajes ni acciones del servidor.
- **Cómo:** 21 tareas en 6 fases, cada una en su commit y un PR por fase (1 y 2; 3 y 4; 5 y 6). Primero tokens y componentes compartidos, después navegación y al final cada pantalla.
- **Decisiones (spec, PA-1 a PA-9):** campos de 40 px y botones de 48 px, escala estándar de Tailwind sin medidas arbitrarias, y se conservan las excepciones de negocio de 4.4 (se corrige el Figma, no el código).
- **Supuestos:** ninguno abierto. Lo que no tiene frame (cambiar contraseña, Red) se revisa y, si algo se ve mal, se pregunta antes de decidir (SUP-3).
- **Riesgos principales:** el botón compartido cambia en todas las pantallas (T-3); la barra fija mobile puede tapar contenido con el teclado abierto (T-9, T-10); el login con error muestra solo el banner por ERP-5 RN-1.
- **Preguntas abiertas:** ninguna. Pendiente solo la revisión de la spec por el segundo integrante, después del merge.
- **Avance:** T-1 (tokens) y T-2 (íconos) hechas; siguiente, T-3.

## 1. Resumen del enfoque

Se construye de lo común a lo particular, para que cada tarea cambie pocas cosas y se pueda revisar por separado: primero los tokens, los íconos y los componentes compartidos (botón, campo, tarjeta de datos, badge, banner, checkbox), que son el origen de la mayoría de las diferencias; después el contenedor y la navegación (barra superior e inferior, menú lateral); y por último cada pantalla, de a una (acceso, perfil, pendientes). Cada tarea cambia solo estilos y estructura visual: ninguna toca lógica, rutas, acciones del servidor ni mensajes. Todo usa la escala estándar de Tailwind de la sección 4.0 de la spec, sin valores arbitrarios.

## 2. Antes de empezar

- [x] Spec en estado `Aprobada`, sin supuestos ni preguntas abiertas (mergeada en `main` con el PR #20; la aprobó Yaco10 como excepción y el segundo integrante la revisa después del merge).
- [x] Rama creada: `erp-296-alineacion-visual-figma`, a partir de `main`. Una rama por fase si se prefiere un PR por fase (ver 6); las ramas sucesivas van directo a `main`.
- [x] ERP-296 en **En curso** en Jira al arrancar (pedir confirmación; ver `docs/politica-jira.md`).
- [ ] Leer las guías de Next y de Tailwind v4 en `front/node_modules/next/dist/docs/` antes de tocar layouts y componentes de cliente.
- [ ] Figma accesible por MCP (archivo `dqM3vmFc3i8F3FyKIqiXvD`) con sesión creada, para leer cada frame con `get_design_context` antes de su tarea.
- [ ] Línea base: `npm run test`, `npx tsc --noEmit` y `npm run lint` en `front/` pasan antes del primer cambio (si algo ya falla, se anota en la bitácora y no se atribuye a este trabajo).

## 3. Tareas

> Orden = orden de ejecución. Marcar `[x]` al terminar cada una. Cada tarea termina en un commit propio. Viewports de verificación visual: 390, 768, 1024 y 1440 px. En cada tarea, antes de escribir, se lee el frame de Figma que la spec cita para esa pantalla y se anota en la bitácora cualquier diferencia con la spec.

### Fase 1 – Base común

- [x] **T-1 – Agregar los tokens de diseño**
  - **Qué:** definir en `globals.css`, y exponer en `@theme`, los tokens que faltan según la tabla de 4.2: `text-disabled`, `border-subtle`, `bg-brand-subtle` y los colores de los estados warning, info y neutral (fondo, borde y texto). Los que ya existen se reutilizan sin renombrar.
  - **Archivos:** `front/src/app/globals.css`
  - **Depende de:** —
  - **Cubre:** CA-1
  - **Verificación:** `npm run build` pasa; cada color nuevo coincide con la tabla de 4.2 (comparar contra los valores de Figma); ningún token existente cambia de valor.

- [x] **T-2 – Exportar los íconos de Figma**
  - **Qué:** crear los íconos como componentes SVG (`aria-hidden`, `currentColor`): Pendientes, Perfil, Red (personas, mismo trazo), chevron, volver y alerta. Se leen con `get_design_context` desde el menú inferior (`46:174`) y los frames que los usan; no quedan URLs temporales de Figma en el código.
  - **Archivos:** `front/src/components/ui/icons/` (nuevo; un archivo por ícono y un `index.ts`)
  - **Depende de:** —
  - **Cubre:** CA-7, CA-13 (parcial; PA-7)
  - **Verificación:** `grep -r "figma.com/api" front/src` no devuelve nada; cada ícono se renderiza a 20 y 24 px con el color del texto; `tsc` y `lint` pasan.

- [x] **T-3 – Botón: 48 px y variantes secundario y fantasma**
  - **Qué:** `BrandButton` pasa a `h-12 text-sm font-medium`; la variante `outline` se renombra `secondary` (texto `text-primary`, borde `border-strong`); se agrega `ghost` (sin fondo, texto `primary-deep`); `danger` conserva su color. Se actualizan los usos de `variant="outline"` y los que dependen del alto de 40 px.
  - **Archivos:** `front/src/components/ui/brand-button.tsx`, `front/src/components/pendientes/pager.tsx`, `front/src/components/auth/logout-button.tsx`, `front/src/components/auth/profile-screen.tsx`
  - **Depende de:** T-1
  - **Cubre:** CA-3
  - **Verificación:** `grep -rn 'variant="outline"' front/src` no devuelve nada; en el navegador, los botones de login, perfil, diálogo y paginador miden 48 px; los estados deshabilitado y cargando se siguen viendo; `tsc` y `lint` pasan.

- [x] **T-4 – Campo de texto, teléfono y checkbox**
  - **Qué:** `TextField` pasa a `h-10 rounded-md`, label `text-sm font-medium text-title`, placeholder `text-hint`, ayuda y error de `text-xs`, y estado deshabilitado (fondo `disabled`, borde `field`, texto `text-disabled`). `PhoneField` usa el mismo estilo con prefijo `w-24` y área `w-20`, conservando la bandera. Se crea `Checkbox` (`size-4 rounded`, borde `field`, foco visible, mismo `name`/`checked` que el nativo) y se usa en el login.
  - **Archivos:** `front/src/components/ui/text-field.tsx`, `front/src/components/auth/phone-field.tsx`, `front/src/components/ui/checkbox.tsx` (nuevo), `front/src/components/auth/login-form.tsx`
  - **Depende de:** T-1
  - **Cubre:** CA-4
  - **Verificación:** inspeccionar los campos: 40 px de alto, radio de 6 px, placeholder `#566170`; el deshabilitado se ve como en Figma; el foco al primer campo con error sigue funcionando; "Recordarme" se envía igual que antes (`name="recordar"`); `tsc` y `lint` pasan.

- [x] **T-5 – Tarjeta de datos**
  - **Qué:** crear `DataCard` (`rounded-lg border`, filas `px-4 py-3` con `divide-y` en `border-subtle`; etiqueta `text-xs text-hint`, valor `text-sm` regular) y exponerlo para el perfil y el detalle expandido de las tarjetas de Pendientes. `SurfaceCard` queda para las tarjetas de lista, con `rounded-lg`.
  - **Archivos:** `front/src/components/ui/data-card.tsx` (nuevo), `front/src/components/ui/surface-card.tsx`
  - **Depende de:** T-1
  - **Cubre:** CA-5 (el uso en las pantallas va en T-14 y T-17)
  - **Verificación:** montar el componente con cinco filas: divisores `#eef0f3`, etiquetas en minúsculas de 12 px, valores de 14 px regular; `tsc` y `lint` pasan.

- [x] **T-6 – Badge de estado**
  - **Qué:** crear `StatusBadge` con los estados danger, warning, info y neutral (`rounded-full border px-2 py-0.5 text-xs font-medium`, punto `size-1.5`) y la tabla de color por tipo de aviso y origen de lead de 4.2.
  - **Archivos:** `front/src/components/ui/status-badge.tsx` (nuevo)
  - **Depende de:** T-1
  - **Cubre:** CA-6 (el uso en las pantallas va en T-17)
  - **Verificación:** los cuatro estados coinciden en fondo, borde, texto y punto con el componente `6:82` de Figma; un tipo sin estado definido se muestra neutral; `tsc` y `lint` pasan.

- [x] **T-7 – Banner de aviso y de error**
  - **Qué:** crear `NoticeBanner` (variantes error y aviso, `rounded-lg`, ícono de alerta en error, `role` y `tabIndex` configurables para conservar el foco) y reemplazar los párrafos con estilo repetido de login, recuperar, restablecer, cambiar contraseña, perfil y Pendientes.
  - **Archivos:** `front/src/components/ui/notice-banner.tsx` (nuevo), `front/src/components/auth/login-form.tsx`, `recover-form.tsx`, `reset-password-form.tsx`, `change-password-form.tsx`, `profile-screen.tsx`, `front/src/app/(app)/pendientes/page.tsx`
  - **Depende de:** T-1, T-2
  - **Cubre:** CA-8 (parcial)
  - **Verificación:** forzar un error en cada pantalla: el banner se ve con ícono, el foco sigue yendo al aviso (`role="alert"`) y los mensajes son los mismos de antes; `grep -rn "rounded-xl border border-danger-border" front/src` no devuelve nada; `tsc` y `lint` pasan.

- [x] **T-8 – Título de pantalla y valores arbitrarios**
  - **Qué:** `ScreenTitle` pasa a `text-2xl font-semibold tracking-tight` y se reemplazan los valores arbitrarios que quedan en los componentes que se tocan (`text-[26px]`, `text-[13px]`, `text-[11px]`, etc.) por la escala de 4.0. Los de pantallas que se tocan más adelante se resuelven en sus tareas.
  - **Archivos:** `front/src/components/ui/screen-title.tsx`, `front/src/app/(app)/pendientes/page.tsx`
  - **Depende de:** T-3 a T-7
  - **Cubre:** CA-2 (parcial)
  - **Verificación:** los títulos de las pantallas se ven en 24 px; `tsc` y `lint` pasan.

### Fase 2 – Contenedor y navegación

- [x] **T-9 – Barra superior**
  - **Qué:** crear `TopBar` (`h-14`, logo `h-9` o "‹ Volver" / "‹ Perfil" con ícono, según la pantalla) y montarla en mobile en `AppShell` para las pantallas con menú; en escritorio no se muestra (lo cubre el texto superior de T-10).
  - **Archivos:** `front/src/components/layout/top-bar.tsx` (nuevo), `front/src/components/layout/app-shell.tsx`
  - **Depende de:** T-2
  - **Cubre:** CA-7
  - **Verificación:** a 390 px, las pantallas con sesión muestran la barra superior con el logo y el contenido no queda tapado; a 1024 px y más no aparece; `tsc` y `lint` pasan.

- [x] **T-10 – Barra inferior con íconos y menú lateral con íconos**
  - **Qué:** `AppNav` muestra, en la barra inferior, ícono de 24 px y texto `text-xs` (activo en `primary` medium, inactivo `text-hint`, borde superior `border-subtle`) y, en el menú lateral, el ícono de cada ítem con el estilo de Figma. En escritorio se agrega el texto superior de sección de 14 px muted ("Mi perfil", "Pendientes"). Los ítems siguen siendo solo los que tienen pantalla (RN-3).
  - **Archivos:** `front/src/components/layout/app-nav.tsx`, `front/src/components/layout/app-shell.tsx`
  - **Depende de:** T-2, T-9
  - **Cubre:** CA-7, CA-14 (parte del menú)
  - **Verificación:** con un PAS y con un directivo: cada ítem muestra su ícono (el de Red es el de personas); el activo se resalta y lleva `aria-current="page"`; a 390 px la barra queda fija abajo y no tapa contenido; `tsc` y `lint` pasan.

### Fase 3 – Acceso

- [x] **T-11 – Contenedor de acceso**
  - **Qué:** `AuthShell` pasa a logo `h-16`, formulario `max-w-sm` en escritorio, separaciones `gap-4` entre campos y `gap-6` entre bloques, barra superior con "‹ Volver" también en mobile (reemplaza el enlace que hoy es solo de escritorio), y el pie sin cambios. El centrado vertical del login en mobile se mantiene (CA-14 de la spec de escritorio).
  - **Archivos:** `front/src/components/layout/auth-shell.tsx`
  - **Depende de:** T-2, T-9
  - **Cubre:** CA-9 (parcial)
  - **Verificación:** a 390 y 1440 px, login y recuperar se ven con las medidas de la spec; el bloque sigue centrado en mobile; `tsc` y `lint` pasan.

- [x] **T-12 – Login y login con error**
  - **Qué:** adaptar el formulario al frame: `Checkbox` y enlace en una fila, botón `h-12`, banner con ícono. En el error de credenciales solo se muestra el banner (sin borde rojo ni mensaje bajo la contraseña, ERP-5 RN-1); los errores de campo vacío o inválido que ya devuelve la acción conservan borde rojo y su mensaje. Se conservan los textos de las specs (PA-4).
  - **Archivos:** `front/src/components/auth/login-form.tsx`, `front/src/app/(publico)/page.tsx`
  - **Depende de:** T-4, T-7, T-11
  - **Cubre:** CA-8
  - **Verificación:** comparar con `24:24`, `24:54`, `80:795` y `80:821` a 390 y 1440 px (salvo la diferencia ya registrada en 4.4); un login con credenciales incorrectas muestra solo el banner "Email o contraseña incorrectos."; un campo vacío muestra su mensaje con borde rojo; el valor del email se conserva y el de la contraseña se borra; los tests de `actions` y `validation` pasan.

- [x] **T-13 – Recuperar 1 a 3 y cambiar contraseña**
  - **Qué:** "Volver a iniciar sesión" y "Cancelar" pasan a botón fantasma; los campos y botones usan los componentes nuevos; la ayuda de contraseña muestra el texto de política con el estilo de caption. Cambiar contraseña recibe los mismos componentes (SUP-3).
  - **Archivos:** `front/src/components/auth/recover-form.tsx`, `front/src/components/auth/reset-password-form.tsx`, `front/src/components/auth/change-password-form.tsx`, `front/src/app/(publico)/recuperar/page.tsx`, `front/src/app/(publico)/recuperar/nueva/page.tsx`, `front/src/app/(app)/perfil/contrasena/page.tsx`
  - **Depende de:** T-3, T-4, T-7, T-11
  - **Cubre:** CA-9
  - **Verificación:** recorrer los tres pasos y el cambio de contraseña a 390 y 1440 px contra `24:89`, `24:115` (solo estilos del aviso, PA ya resuelta), `24:140` y `80:852` a `80:910`; el flujo de punta a punta sigue funcionando; `tsc`, `lint` y tests pasan.

### Fase 4 – Perfil

- [x] **T-14 – Perfil · ver**
  - **Qué:** título "Perfil", avatar de `size-18` también en mobile (fondo `bg-brand-subtle`, iniciales `text-lg` semibold `primary-deep`), `DataCard` con la fila Nombre además de Rol, Matrícula (si hay), Organización y Teléfono (PA-3), y botones apilados `h-12` en mobile (Editar, Cambiar contraseña secundario, Cerrar sesión fantasma); en escritorio, `max-w-xl` y los botones en una fila. El texto del rol no cambia (PA-2).
  - **Archivos:** `front/src/components/auth/profile-screen.tsx`, `front/src/components/auth/logout-button.tsx` (solo el disparador)
  - **Depende de:** T-3, T-5, T-9, T-10
  - **Cubre:** CA-5, CA-10, CA-14
  - **Verificación:** con un PAS (con matrícula) y un directivo (sin matrícula): comparar con `47:42` y `80:939`; la fila Matrícula se omite sin matrícula; el aviso "Contraseña actualizada" se sigue viendo; `tsc`, `lint` y tests pasan.

- [x] **T-15 – Perfil · editar y editar con error**
  - **Qué:** barra superior con "‹ Perfil" en mobile, título "Editar perfil", Nombre y Teléfono editables, Rol, Matrícula (si hay) y Organización como campos deshabilitados sin `name` (no se envían), texto de ayuda "Rol, matrícula y organización los asigna tu organización.", botones `h-12` Guardar y Cancelar secundario; en escritorio, dos columnas dentro de `max-w-xl`.
  - **Archivos:** `front/src/components/auth/profile-screen.tsx`, `front/src/components/auth/phone-field.tsx`
  - **Depende de:** T-4, T-14
  - **Cubre:** CA-11
  - **Verificación:** comparar con `47:108`, `47:149`, `80:1039` y `80:1143`; guardar y cancelar funcionan igual; abrir las herramientas de red: el envío del formulario no incluye rol, matrícula ni organización; los tests de `perfil/actions` pasan sin modificarse.

- [x] **T-16 – Diálogo de cerrar sesión**
  - **Qué:** fondo blanco, `rounded-xl`, `shadow-xl`, `p-6`, título "¿Querés cerrar la sesión?" con `text-lg` semibold (texto de ERP-8, PA-4) y botones `h-12` apilados con Cerrar sesión arriba y Cancelar abajo; el foco inicial va en Cancelar y se conservan el atrapado de foco, Escape y la restauración del foco; `max-w-sm` en mobile y `max-w-md` en escritorio.
  - **Archivos:** `front/src/components/auth/logout-button.tsx`
  - **Depende de:** T-3, T-14
  - **Cubre:** CA-12
  - **Verificación:** comparar con `47:190` y `80:1247`; al abrirlo el foco está en Cancelar; Tab y Shift+Tab no salen del diálogo; Escape lo cierra sin cerrar sesión; los tests de `logout-action` pasan.

### Fase 5 – Pendientes

- [x] **T-17 – Tarjetas, cabeceras y estados de Pendientes**
  - **Qué:** `NoticeCard` y `LeadCard` con nombre y `StatusBadge` en la misma fila, cobertura o ramo en `text-sm`, fecha en `text-xs` muted, y chevron `size-5` que gira al expandir; el detalle expandido usa `DataCard`. Cabeceras con título `text-lg` semibold y contador `text-xs` muted a la derecha; el estado vacío y el esqueleto de carga con el estilo de tarjeta. Los datos que se muestran siguen siendo los de ERP-17 (PA-8).
  - **Archivos:** `front/src/components/pendientes/notice-card.tsx`, `lead-card.tsx`, `pending-board.tsx`, `lead-board.tsx`, `pager.tsx`, `section-skeleton.tsx`
  - **Depende de:** T-2, T-3, T-5, T-6
  - **Cubre:** CA-5, CA-6, CA-13
  - **Verificación:** comparar con `48:152`, `48:250` y `80:1356`, `80:1478`; tarjeta con texto largo y badge largo no desborda; expandir y colapsar funciona con teclado (`aria-expanded`); la paginación sigue en 5 y 10; `format.test` y `repo.test` pasan.

- [x] **T-18 – Página de Pendientes**
  - **Qué:** sin título visible en mobile (H1 `sr-only`); en escritorio, el texto superior de sección de T-10; separación `gap-6` entre secciones y las dos columnas de escritorio.
  - **Archivos:** `front/src/app/(app)/pendientes/page.tsx`
  - **Depende de:** T-10, T-17
  - **Cubre:** CA-13, CA-14
  - **Verificación:** comparar la pantalla completa con `48:151` y `80:1355`; un lector de pantalla encuentra el H1; `tsc` y `lint` pasan.

### Fase 6 – Cierre

- [x] **T-19 – Barrido de valores arbitrarios y de desbordes**
  - **Qué:** buscar y reemplazar los valores arbitrarios que queden en las pantallas de 4.2 y revisar que ninguna scrollee en horizontal.
  - **Archivos:** los componentes y páginas listados en las tareas anteriores
  - **Depende de:** T-1 a T-18
  - **Cubre:** CA-2, CA-15
  - **Verificación:** `grep -rnE "\[[0-9.]+(px|rem)\]" front/src/components front/src/app` no devuelve valores de tamaño, ancho, radio ni sombra en las pantallas de 4.2 (se justifica en la bitácora cualquier excepción); sin scroll horizontal a 390, 768, 1024 y 1440 px.

- [x] **T-20 – Revisión visual lado a lado y cierre**
  - **Qué:** recorrer cada frame de 4.2 contra la pantalla implementada a 390 y 1440 px (capturas del frame por `get_screenshot` y de la app), anotar las diferencias que queden y confirmar que están en 4.4. Actualizar la spec si el diseño cambió durante la implementación.
  - **Archivos:** `docs/specs/ERP-296-alineacion-visual-figma/spec.md` (historial), este plan (bitácora)
  - **Depende de:** T-19
  - **Cubre:** CA-16, CA-17, CA-18
  - **Verificación:** `npm run test`, `npx tsc --noEmit`, `npm run lint` y `npm run build` pasan sin tests modificados; la lista de frames de 4.2 está recorrida, los estados de CA-18 (hover, presionado, foco, indeterminado) se miran de nuevo contra los componentes de Figma, y cada diferencia remanente figura en 4.4.

- [x] **T-21 – Actualizar el Figma con las diferencias de 4.4**
  - **Qué:** dejar en el Figma lo decidido (alto de campo de 40 px, textos de las specs, texto del rol, datos de las tarjetas de Pendientes, escala estándar, ícono de Red, **Recuperar sin el botón «Volver a iniciar sesión»** y **«Cerrar sesión» en rojo**), como acordó PA-2 de la spec de escritorio. Se pide confirmación explícita antes de escribir en el archivo de diseño, porque es un archivo compartido.
  - **Archivos:** Figma (`dqM3vmFc3i8F3FyKIqiXvD`); sin cambios en el repo
  - **Depende de:** T-20
  - **Cubre:** —
  - **Verificación:** los frames actualizados coinciden con la pantalla implementada; la lista de cambios se anota en la bitácora.

### Tareas derivadas

Salieron de la revisión de T-3 y T-4 y de la comparación con Figma; suman el criterio CA-18 a la spec y actualizan sus tablas de 4.2 (historial del 2026-11-28). Se hicieron en esta misma rama, cada una en su commit.

- [x] **ERP-297 – Test del `Checkbox`** (`9de8b78`): `front/src/components/ui/checkbox.test.tsx`. Cubre CA-4 y el contrato de «Recordarme».
- [x] **ERP-298 – Estilo del enlace «Cambiar contraseña» desde `brand-button.tsx`** (`39aaea4`): `linkAsSecondaryButtonClass` y `brand-button.test.ts`. Cubre CA-3. **Retirado en T-14**: el Figma muestra «Cambiar contraseña» como botón también en mobile.
- [x] **ERP-299 – Estados de Figma** (`d9f7fb3`): botón presionado y hover del secundario, hover y halo de foco de los campos, checkbox indeterminado y deshabilitado marcado, token `primary-pressed`. Cubre CA-3, CA-4 y CA-18.

## 4. Trazabilidad con la spec

| Criterio de la spec | Tareas |
|---|---|
| CA-1 | T-1 |
| CA-2 | T-8, T-19 |
| CA-3 | T-3 |
| CA-4 | T-4 |
| CA-5 | T-5, T-14, T-17 |
| CA-6 | T-6, T-17 |
| CA-7 | T-2, T-9, T-10 |
| CA-8 | T-7, T-12 |
| CA-9 | T-11, T-13 |
| CA-10 | T-14 |
| CA-11 | T-15 |
| CA-12 | T-16 |
| CA-13 | T-17, T-18 |
| CA-14 | T-10, T-14, T-18 |
| CA-15 | T-19 |
| CA-16 | T-20 |
| CA-17 | T-20 |
| CA-18 | ERP-299, T-20 |

## 5. Riesgos y puntos de atención

| Riesgo | Mitigación / cómo detectarlo |
|---|---|
| El botón pasa de 40 a 48 px y de `outline` a `secondary`: lo usan login, recuperar, perfil, diálogo y paginador | T-3 actualiza todos los usos y verifica con `grep`; revisar cada pantalla a 390 px |
| `TextField` y `SurfaceCard` son compartidos con pantallas sin frame (cambiar contraseña, Red de directivo) | Se revisan en T-13 y T-18; si algo se ve mal en una pantalla sin frame, se anota en la bitácora y se pregunta antes de decidir (SUP-3) |
| El frame "Login · error" muestra "Contraseña incorrecta" bajo la contraseña, y ERP-5 RN-1 lo prohíbe (no revelar cuál campo falló) | Ya resuelto en la spec (4.2, CA-8 y 4.4): solo se muestra el banner. T-12 verifica que un login con credenciales incorrectas no deje borde rojo ni texto bajo el campo |
| Los campos deshabilitados de "Editar perfil" no deben enviarse ni permitir editar rol, matrícula ni organización | T-15 los deja sin `name` y se verifica en el panel de red; los tests de `perfil/actions` siguen pasando sin modificarse |
| El diálogo de cerrar sesión cambia de orden de botones y de foco inicial | T-16 conserva el atrapado de foco, Escape y la restauración del foco; se prueba con teclado |
| La barra inferior fija y la barra superior nueva en mobile pueden tapar contenido o campos con el teclado abierto | T-9 y T-10 verifican con el teclado abierto en 390 px y en un dispositivo con safe-area (iPhone), que ya figura en ERP-258 |
| Los íconos de Figma pueden venir con tamaño o trazo distinto | T-2 los normaliza a 20 y 24 px con `currentColor` y sin tamaños fijos en el SVG |
| Los frames de PC de login con error, recuperar, editar con error, cerrar sesión y pendientes vacío no se revisaron a fondo al redactar la spec | Se leen en su tarea (T-12, T-13, T-15, T-16, T-17); cualquier diferencia con la spec se anota en la bitácora y se vuelve a la spec si afecta una decisión |
| Un PR muy grande es difícil de revisar | Un PR por fase (ver 6), con commits por tarea |

## 6. Validación final

- [x] `npm run lint` sin errores (en `front/`)
- [x] `npx tsc --noEmit` sin errores
- [x] `npm run test` pasa, con los tests existentes sin modificarse (solo se agregaron casos a `data-card.test.tsx`; ver T-20)
- [x] `npm run build` pasa
- [x] Todos los criterios de aceptación de la spec recorridos y marcados
- [x] Spec actualizada si el diseño cambió durante la implementación
- [x] PR abierto: un solo PR con todo (#24, decisión de Yaco10 el 2026-11-30, en lugar de uno por fase), nombrando `ERP-296`. Falta la revisión y el criterio de merge de `docs/politica-de-merges.md` (provisoria)
- [x] Jira: ERP-296 en **En revisión** (2026-11-30, con comentario de lo verificado); falta **Finalizado** al cumplirse su criterio de cierre, con los criterios verificados anotados en la descripción

## 7. Bitácora de ejecución

| Fecha | Tarea | Nota |
|---|---|---|
| 2026-11-27 | — | Plan en borrador; espera la aprobación de la spec |
| 2026-11-27 | Inicio | Arranque por pedido de Yaco10 con la spec aún `En revisión` (la aprobación del segundo integrante queda pendiente). Rama `erp-296-alineacion-visual-figma` en el worktree `.claude/worktrees/erp-296-alineacion-visual`, a partir de `origin/main` (`dd81d6b`). ERP-296 pasó a En curso. Línea base: 104 tests, `tsc` y lint sin errores |
| 2026-11-27 | T-1 | 12 tokens agregados (27 líneas, 0 borradas). Verificado: `npm run build`, tests (104), `tsc` y lint. Nombres: `disabled-fg`, `line-subtle`, `brand-subtle`, `warning-*`, `info-*`, `neutral-*` (el `text-disabled` del Figma se llama `disabled-fg` para no chocar con `bg-disabled`) |
| 2026-11-27 | T-2 | 6 íconos en `front/src/components/ui/icons/` (Pendientes, Perfil, Red, chevron, volver, alerta) más `icon-base.tsx` e `index.ts`. Los SVG se descargaron de Figma (nodos `46:165`, `46:170`, `48:169`, `47:152`, `24:67`); solo se cambió el color a `currentColor` y se quitó el tamaño fijo. El de Red no existe en Figma: se dibujó con el mismo trazo (PA-7). En Figma la pestaña activa usa trazo de 2.25 y la inactiva 1.75: los íconos aceptan `strokeWidth` para eso en T-10. El de alerta (18 px en Figma) usa `size-5` (20 px, paso de la escala). Verificado: prueba temporal de render (aria-hidden, currentColor, sin width/height ni colores fijos, tamaño reemplazable; borrada después), sin URLs de Figma en `front/src`, 104 tests, `tsc` y lint limpios |
| 2026-11-27 | Spec y plan | En `main` ya existe la versión anterior de la spec en `docs/specs/ERP-sin-clave-alineacion-visual-figma/`; la carpeta renombrada `ERP-296-alineacion-visual-figma` (con spec corregida y este plan) está sin commitear en el checkout principal. Va en un PR de docs aparte (regla 7 de la guía) |
| 2026-11-28 | Spec y plan | La spec se mergeó `Aprobada` (PR #20). Este plan va en su propio PR de docs para revisión; la rama de implementación se rebasa sobre `main` antes de seguir con T-3 |
| 2026-11-28 | Plan | Estado a Aprobado. Lo revisó y mergeó Yaco10 (PR #21) como excepción puntual, igual que la spec: el segundo integrante revisa después del merge. La implementación sigue desde T-3 |
| 2026-11-28 | T-3 | `BrandButton` a `h-12`, `outline` renombrado `secondary` y variante `ghost` nueva; usos actualizados en paginador, cerrar sesión y perfil (incluido el enlace de «Cambiar contraseña» en escritorio, que imitaba el botón de 40 px y pasa a `lg:h-12`). Secundario con texto `#0b0f14` (el `text-primary` del Figma es el `text-title` del código; no hay diferencia entre plan y spec) y borde `#9aa3af` (`border-field`). El texto deshabilitado pasa a `text-disabled-fg` (`#9aa3af`). Verificado: `grep variant="outline"` vacío, `tsc`, lint, 104 tests y build. **Verificación visual (2026-11-28, Chromium headless con Supabase local):** botones de Acceso (Ingresar, Enviar enlace) 48 px a 390 y 1440 px, primary `#0f7f86`; con sesión, 48 px en Editar, Guardar, Cancelar, Anterior y Siguiente (paginador) y los dos del diálogo de cerrar sesión; secundario con borde `#9aa3af` y texto `#0b0f14`; deshabilitado con texto `#9aa3af` y borde transparente; «Cambiar contraseña» mide 48 px en escritorio y queda como enlace de 20 px en mobile. Contraste con el componente de Figma (`6:66`): colores normal, hover y deshabilitado de las 4 variantes coinciden. **Diferencia anotada:** Figma define además un estado presionado (más oscuro) para cada variante, que ni la spec ni el plan piden; no se implementó |
| 2026-11-28 | T-4 | `TextField` y `PhoneField` a `rounded-md`, placeholder `text-hint` (`#566170`), label `text-sm font-medium text-title` (antes `text-[13px] text-slate`), deshabilitado con fondo `disabled` y texto `disabled-fg`; teléfono con prefijo `w-24` y área `w-20` (antes `w-[104px]` y `w-[72px]`). `Checkbox` nuevo (`ui/checkbox.tsx`): sigue siendo un `<input type="checkbox">` real con caja de 16 px, radio 4, borde `#9aa3af`, marcado en `#0f7f86` con tilde SVG; se usa en el login. Plan/spec: el Figma llama `text-primary` a `#0b0f14` (`text-title` en el código) y `text-muted` a `#566170` (`text-hint`). Verificado en el navegador a 390 y 1440 px: campos de 40 px, radio 6 px, borde `#9aa3af`, placeholder `#566170`, label 14 px peso 500; teléfono 96/80 px; checkbox 16 px con radio 4, marcado con clic en el texto y con Espacio, foco visible, `recordar=on` se envía solo si está marcado; enviar vacío enfoca el email y los mensajes son de 12 px; deshabilitado `#eef0f3` con texto `#9aa3af`. `tsc`, lint y 104 tests. **No cubierto:** Figma muestra un halo turquesa al enfocar un campo y el estado indeterminado del checkbox; ni la spec ni el plan los piden |
| 2026-11-28 | ERP-297, ERP-298, ERP-299 | Tareas enlazadas a ERP-296 creadas a partir de los hallazgos de la revisión de T-3 y T-4, y hechas en esta misma rama. **ERP-297:** `checkbox.test.tsx` (4 tests; falla si se quita `{...props}`); el test mostró que `{...props}` podía pisar el `type`, y ahora `type="checkbox"` va después. No hay prueba a nivel DOM del envío de `recordar` (haría falta agregar `jsdom`, una dependencia nueva): lo cubre el contrato del marcado y la prueba manual de T-4. **ERP-298:** `linkAsSecondaryButtonClass` en `brand-button.tsx` y `brand-button.test.ts`, que compara sus clases `lg:` con las de la variante `secondary`; a 390 px sigue siendo un enlace (20 px) y a 1440 px mide 48 px con borde `#9aa3af`. **ERP-299:** estados de Figma leídos de los píxeles de los componentes `6:66`, `6:108` y `7:55`: presionado primario `#0a4e58` (token nuevo `primary-pressed`), secundario `#e1e5ea`, fantasma con fondo `#e8f8f6` y borde `#1fc1c1`, peligro `#9e1f1f`; campos con borde `#566170` al pasar el mouse y halo de 4 px al 35 % al enfocar (rojo si hay error; Figma usa 3 px, se redondeó a la escala); checkbox indeterminado y deshabilitado marcado e indeterminado. **Corrección a la nota de T-3:** el hover del botón secundario en Figma es `#eef0f3` y el código tenía `#f5f5f5` (`bg-stage`); se corrigió a `bg-line-subtle`, y no era cierto que los hover coincidieran. Verificado en el navegador (mouse encima, presionado, foco) y con `tsc`, lint y 117 tests |
| 2026-11-28 | T-5 | `DataCard` nuevo (`ui/data-card.tsx`): `<dl>` con `filas` de `{ etiqueta, valor }` (el valor puede ser un enlace), `rounded-lg border border-line`, filas `px-4 py-3`, divisores `divide-y divide-line-subtle`, etiqueta `text-xs text-hint` tal cual se recibe y valor `text-sm text-title` regular. `SurfaceCard` pasa de `rounded-xl` a `rounded-lg` (afecta a las tarjetas de lista de Pendientes y, hasta T-14, al perfil). `data-card.test.tsx` (4 tests). Verificado en el navegador a 390 px con cinco filas: radio 8 px, borde `#e1e5ea`, filas de 64 px con divisor de 1 px `#eef0f3` (el último pixel de la captura), etiqueta 12 px peso 400 `#566170` sin transformar, valor 14 px peso 400 `#0b0f14`; se ve como la tarjeta del perfil de Figma (`47:41`). `tsc`, lint y 121 tests. El uso en las pantallas va en T-14 (perfil) y T-17 (Pendientes) |
| 2026-11-29 | T-6 | `StatusBadge` nuevo (`ui/status-badge.tsx`): `rounded-full border px-2 py-0.5 text-xs font-medium` con punto `size-1.5`, estados danger, warning, info y neutral, `shrink-0 whitespace-nowrap` para que ceda el nombre y no el badge. Incluye `estadoDeTipoAviso` y `estadoDeOrigenLead` (PA-9); lo no definido es neutral, y usa `Object.hasOwn` porque un test con `"constructor"` mostró que el objeto literal heredaba propiedades. Tokens nuevos del punto en `globals.css`: `warning-dot` `#b7791f`, `info-dot` `#0f77b8`, `neutral-dot` `#6f7a88` (leídos de la captura de `6:82`; danger usa `danger-strong`). `status-badge.test.tsx` (9 tests). Verificado en el navegador: fondo, borde, texto y punto de los cuatro estados iguales a Figma, 12 px peso 500, punto de 6 px, 22 px de alto. **Nota:** Figma muestra además un estado verde (success, fondo `#ecf8f1`) que la spec no define; no se agregó. `tsc`, lint y 130 tests. El uso en Pendientes va en T-17 |
| 2026-11-29 | T-7 | `NoticeBanner` nuevo (`ui/notice-banner.tsx`): variantes `error` (ícono de alerta, colores danger) y `aviso` (neutro, sin ícono), `rounded-lg`, `role`, `tabIndex` y `ref` pasan al contenedor (`<div>` con `<span>`; los refs de los formularios pasan de `HTMLParagraphElement` a `HTMLDivElement`). Reemplaza los 9 párrafos de login (error y aviso de contraseña actualizada), recuperar (error y aviso), restablecer (error y enlace inválido), cambiar contraseña, perfil (error y aviso) y Pendientes. Ícono del color del texto (`#9e1f1f`, igual al ícono de Figma `24:67`). El diálogo de cerrar sesión no se toca (es un diálogo, no un banner). Mensajes sin cambios. Verificado en el navegador a 390 y 1440 px: login con error (banner `#fdecec`/`#f4a6a6`, radio 8 px, 14 px, ícono de 20 px, foco en el banner), enlace inválido, aviso de recuperar (foco en el banner) y aviso de contraseña actualizada; los banners de error de perfil, restablecer y cambiar contraseña son el mismo componente pero no se forzaron (hace falta una falla del servidor). El banner de Pendientes pasa de `p-4` a `px-3 py-2.5` como los demás. `grep "rounded-xl border border-danger-border" front/src` solo queda en el diálogo de cerrar sesión. `tsc`, lint y 134 tests (`notice-banner.test.tsx`, 4 tests) |
| 2026-11-29 | T-8 | `ScreenTitle` pasa a `text-2xl font-semibold tracking-tight` y el `<h1>` de Pendientes (`page.tsx` y también `loading.tsx`, que repetía el mismo estilo) toma las mismas clases. De los valores arbitrarios, en los archivos de T-8 no quedaba ninguno más; los de `lead-card`, `notice-card`, `profile-screen`, `auth-shell`, `logout-button` y `perfil/contrasena` se resuelven en las tareas de cada pantalla. **Agregado fuera de los archivos del plan:** el estilo de campo que `TextField` y `PhoneField` duplicaban pasa a `ui/field-style.ts` (`claseCampo(conError, ...extra)`), por la sugerencia repetida de las revisiones; el campo de teléfono hereda también los estados deshabilitados (no cambia nada visible). `field-style.test.ts` (3 tests). Verificado en el navegador a 390 px: títulos de login, recuperar y Pendientes en 24 px / interlineado 32 px / peso 600 / `tracking-tight`; campos de edición de perfil sin cambios (40 px, radio 6 px, borde `#9aa3af`, foco con halo de 4 px en texto y prefijo). El título del perfil sigue en 22 px porque `profile-screen.tsx` lo fija con una clase propia; se resuelve en T-14. `tsc`, lint y 137 tests |
| 2026-11-29 | T-9 | `TopBar` nuevo (`layout/top-bar.tsx`): `sticky h-14`, borde inferior `border-line-subtle`, logo `h-9` o «‹ etiqueta» (prop `volver`, que usarán T-11 y T-15). `AppShell` la monta con `lg:hidden`. `top-bar.test.tsx` (3 tests). Verificado a 390 px (PAS y directivo): 56 px de alto, logo de 36 px, borde `#eef0f3`; a 1440 px no aparece |
| 2026-11-29 | T-10 | `AppNav` con ícono por ítem. El ícono viaja como clave (`pendientes`, `perfil`, `red`) porque `AppShell` es de servidor y no puede pasar componentes a un componente de cliente. Barra inferior: borde superior `border-line-subtle`, ícono `size-6`, texto `text-xs`, activo `text-primary` medium, inactivo `text-hint`. Menú lateral: ícono `size-5`, activo con `bg-brand-subtle` (reemplaza `nav-active`). Nuevo `SeccionActual` (texto superior de escritorio: «Mi perfil», «Pendientes», «Red», o «‹ Perfil» en `/perfil/contrasena`). `app-nav.test.tsx` (6 tests). Verificado con PAS y directivo (`laura.rios`, seed local) a 390 y 1440 px: íconos de 24 y 20 px, `aria-current="page"` solo en el activo, activo `#0f7f86` y inactivo `#566170`, barra fija de 64 px, sin scroll horizontal. `tsc`, lint y 146 tests. **Pendiente de verificar:** teclado abierto y safe-area en un dispositivo real (ERP-258) |
| 2026-11-29 | T-11 | `AuthShell`: el formulario de escritorio pasa de `max-w-[360px]` a `max-w-sm` (384) y la tarjeta de `sm` de `max-w-[390px]` a `max-w-sm`; la separación entre el bloque de título y el formulario pasa a `gap-6`. En las pantallas con `volver` se monta la `TopBar` con «‹ Volver» en mobile (`lg:hidden`) y se conserva el enlace de escritorio. El padding salió del contenedor para que la barra ocupe todo el ancho. El logo ya era `h-16`. Las separaciones `gap-4` entre campos son de los formularios y van en T-12 y T-13. Verificado a 390, 768 y 1440 px en login y recuperar: formulario de 342, 336 y 384 px de ancho, barra de 56 px solo en mobile y tablet (en `recuperar`), enlace «‹ Volver» solo en escritorio, bloque del login centrado, sin scroll horizontal. `tsc` y lint. Quedan `flex-[2]` y `flex-[3]` (proporciones del centrado, no medidas): se revisan en T-19 |
| 2026-11-29 | T-12 | El formulario de login ya tenía casi todo de T-4, T-7 y T-3: `Checkbox` y enlace en una fila, botón `h-12`, banner con ícono y el error de credenciales solo como banner. Lo único que faltaba es la separación entre campos: `gap-5` → `gap-4`. `page.tsx` no cambia. Verificado a 390 y 1440 px: credenciales incorrectas → solo el banner «Email o contraseña incorrectos.» (con foco), bordes de ambos campos `#9aa3af` (sin rojo) y ningún mensaje bajo el campo, el email se conserva y la contraseña se borra; envío vacío → «Completá el email.» y «Completá la contraseña.» con borde `#c62828` y foco en el email; botón de 48 px; fila de checkbox y enlace alineada. No se comparó pixel a pixel con `24:24`/`24:54`/`80:795`/`80:821`: el texto del enlace («Olvidé mi contraseña») y el placeholder son los de las specs (PA-4). Tests de `actions` y `validation` sin cambios, 146 en total |
| 2026-11-29 | T-13 | «Volver a iniciar sesión» (recuperar 1 y 2) y «Volver al perfil» (cambiar contraseña, el «Cancelar» de esa pantalla) pasan a botón fantasma con `brandButtonClass({ variant: "ghost" })` aplicado al `Link` (48 px, texto `#0c6570`, sin subrayado). Los formularios de recuperar, restablecer y cambiar contraseña pasan de `gap-5` a `gap-4`; la página de cambiar contraseña, de `gap-5` a `gap-6` y de `lg:max-w-[424px]` a `lg:max-w-md`. La ayuda de contraseña ya usaba el estilo de caption de `TextField` (`text-xs text-hint`), y los campos y botones ya eran los nuevos. «Pedir un enlace nuevo» (enlace inválido) queda como enlace de texto: no figura en la tarea. Verificado a 390 y 1440 px: ghost de 48 px de alto y de 342 / 384 px de ancho, texto `#0c6570`; el paso 2 de recuperar mantiene el aviso con el foco en él; cambiar contraseña con el formulario de 384 px a 1440. **No verificado:** el estado hover del ghost en este enlace (medido antes de la transición; ya se midió en T-3) y no se recorrió el restablecer con un token real ni se compararon pixel a pixel `24:89`, `24:115`, `24:140`, `80:852`–`80:910`. `tsc`, lint y 146 tests |
| 2026-11-29 | T-14 | Perfil · ver: título «Perfil» (el nombre pasa a la fila Nombre de la tarjeta), avatar `size-18` también en mobile, centrado (`lg:self-start` en escritorio), fondo `bg-brand-subtle`, iniciales `text-lg` semibold `text-primary-deep`; `DataCard` con Nombre, Rol, Matrícula (si hay), Organización y Teléfono; botones apilados de 48 px en mobile (Editar, Cambiar contraseña secundario, Cerrar sesión fantasma) y en una fila por contenido en escritorio. La tarjeta de la edición también pasó a `DataCard` (provisorio hasta T-15). `LogoutButton`: el disparador pasa de enlace rojo a `BrandButton variant="ghost"`. **Cambio de la spec:** «Cambiar contraseña» es un botón `secondary` también en mobile, así que se retiran `linkAsSecondaryButtonClass` y `brand-button.test.ts` (ERP-298), que lo trataban como texto en mobile; se anota en el historial de la spec. Se adelantó el título «Editar perfil» (T-15). Verificado con PAS (matrícula 42108) y directivo (sin fila Matrícula) a 390 y 1440 px: avatar de 72 px `#e8f8f6` con iniciales `#0c6570` peso 600, tarjeta de 342 / 576 px, botones de 342×48 apilados en mobile, y en escritorio de 87, 185 y 138 px en una fila; sin scroll horizontal; visualmente igual a `47:41`. **Diferencia a anotar en T-20:** el fondo de la app es `bg-stage` (`#f5f5f5`) y el Figma usa blanco. El aviso «Contraseña actualizada» no se volvió a mirar. `tsc`, lint y 137 tests (9 menos por el test retirado) |
| 2026-11-29 | T-15 | Perfil · editar: título «Editar perfil»; Nombre y Teléfono editables; Rol, Matrícula (si hay) y Organización como `TextField` deshabilitados **sin `name`**; ayuda «Rol, matrícula y organización los asigna tu organización.» (`text-xs text-hint`); Guardar y Cancelar de 48 px apilados (mobile) o por contenido en fila (escritorio), con la grilla de dos columnas dentro de `max-w-xl`. «‹ Perfil»: como la barra superior es del contenedor y la edición es un estado interno (no cambia la ruta), se agregó `layout/top-bar-context.tsx` (`TopBarProvider`, `ShellTopBar`, hook `useTopBarVolver`): mientras se edita, la barra de mobile reemplaza el logo por «‹ Perfil» y el texto superior de escritorio muestra el mismo botón; ambos cancelan la edición. `TopBar` acepta `volver.onClick` (botón) además de `href`. En `PhoneField` el `fieldset` pasa a `min-w-0` (en la grilla de dos columnas se salía de su columna) y el área a `lg:w-16` (en la columna de 276 px el número quedaba en 84 px, y con 8 dígitos se cortaba; con 64 px de área queda en 100 px). Verificado a 390 y 1440 px: campos de 40 px, los tres deshabilitados con fondo `#eef0f3` y texto `#9aa3af`; **el envío del formulario lleva solo `nombre`, `telefonoPrefijo`, `telefonoArea` y `telefonoNumero`** (revisado con `FormData`; no el panel de red); «‹ Perfil» cancela y vuelve al logo; Guardar sin cambios guarda y vuelve a la vista; con nombre vacío y teléfono corto salen «Completá el nombre.» y «El teléfono tiene que tener 10 dígitos.» con borde `#c62828` y foco en el nombre. Tests de `perfil/actions` sin modificar. **No verificado:** comparación pixel a pixel con `47:108`, `47:149`, `80:1039`, `80:1143`. `tsc`, lint y 137 tests |
| 2026-11-30 | T-16 | Diálogo de cerrar sesión: fondo blanco, `rounded-xl`, `shadow-xl`, `p-6`, `max-w-sm` en mobile y `lg:max-w-md` en escritorio, título «¿Querés cerrar la sesión?» en `text-lg` semibold, botones de 48 px apilados con «Cerrar sesión» (danger) arriba y «Cancelar» (secundario) abajo. El foco inicial pasa a Cancelar (`data-foco-inicial`; antes iba al primer botón). Se conservan el atrapado de foco, Escape y la restauración del foco. No se agregó el texto explicativo que muestra el Figma («Vas a salir del ERP…»): no está en las specs. Verificado a 390 y 1440 px: diálogo de 342 / 448 px, radio 12 px, relleno 24 px, título 18 px peso 600, botones de 294 / 400 × 48 px (`#c62828` y blanco); foco inicial en Cancelar; Tab y Shift+Tab circulan entre los dos botones sin salir; Escape lo cierra, sigue en `/perfil` y el foco vuelve al disparador; «Cerrar sesión» cierra la sesión y lleva a `/` (y `/perfil` ya redirige a `/`). Tests de `logout-action` sin cambios; `tsc`, lint y 137 tests |
| 2026-11-30 | T-17 | `NoticeCard` y `LeadCard`: nombre (`text-sm` medium) y `StatusBadge` en la misma fila, cobertura o ramo en `text-sm`, fecha en `text-xs text-hint` y chevron `size-5` que gira (`rotate-90`) al expandir; el detalle es un `DataCard` (con `aria-controls`; `DataCard` recibe `id`). Color del badge por tipo y por origen (PA-9). Los datos son los de ERP-17: «Cliente: Apellido, Nombre», «N póliza» y cobertura; en leads, cliente, ramo y «Últ. modificación: fecha · N días transcurridos». Las etiquetas pasan de MAYÚSCULAS a minúsculas («N póliza», «Fecha de importancia», «Últ. modificación»), como pide el diseño; la descripción sigue siendo solo texto. Cabeceras: «Avisos» / «Leads» `text-lg` semibold y el contador (`avisoCountLabel`, `leadCountLabel`) `text-xs text-hint` a la derecha; antes el contador era el título. Estado vacío y esqueleto con `rounded-lg`. **Corrige la observación de la revisión:** `DataCard` usaba la etiqueta como clave de React; ahora usa índice + etiqueta (test que lo cubre). `cards.test.tsx` (6 tests) y 2 tests nuevos de `DataCard`. Verificado con datos reales a 390 y 1440 px: tarjetas de 358 / 556 px con radio 8 px, `gap` de 12 px, badge en la misma fila y dentro de la tarjeta, chevron de 20 px, contador `#566170` de 12 px; expandir y colapsar con Enter (`aria-expanded` true/false) y detalle con las cinco filas; paginación en 5 (mobile) y 10 (escritorio); sin scroll horizontal. **No verificado:** texto largo con badge largo (solo por estructura: nombre con `min-w-0`, badge `shrink-0`), el estado vacío con datos reales, ni la comparación pixel a pixel con `48:152`, `48:250`, `80:1356`, `80:1478`. `format.test` y `repo.test` sin cambios; `tsc`, lint y 145 tests |
| 2026-11-30 | T-18 | Página de Pendientes (y `loading.tsx`, que repite el mismo contenedor): el `<h1>` pasa a `sr-only` (en mobile lo reemplaza la barra superior y en escritorio el texto de sección de T-10), separación entre secciones `gap-6` (antes `gap-8`) y dos columnas en escritorio con `gap-6`. Verificado con datos reales a 390, 768 y 1440 px: el H1 «Pendientes» existe pero no se ve (lector de pantalla), las secciones de 358 / 720 / 556 px de ancho, a dos columnas solo en 1440 px (x 272 y 852), el texto superior «Pendientes» solo en escritorio y sin scroll horizontal. **No verificado:** comparación pixel a pixel con `48:151` y `80:1355`, ni con un lector de pantalla real. `tsc`, lint y 145 tests |
| 2026-11-30 | T-19 | Barrido: `grep -rnE "\[[0-9.]+(px|rem|%)\]|\[#|\[calc|\[[0-9]+\]" front/src/components front/src/app` (sin tests) dejaba `flex-[2]` y `flex-[3]` del centrado del login, que pasan a `flex-2` y `flex-3` de la escala, y `pb-[calc(4rem+env(safe-area-inset-bottom))]` de `app-shell.tsx`. **Excepción justificada:** esa clase reserva el alto de la barra inferior más el `safe-area-inset-bottom` del dispositivo, y no existe equivalente en la escala porque `env()` no lo tiene; la barra misma es `h-16`. Después del barrido no queda ningún valor de tamaño, ancho, radio ni sombra arbitrario. Sin scroll horizontal en login, recuperar, restablecer (con token inválido), Pendientes, Perfil, Perfil editar y Cambiar contraseña a 390, 768, 1024 y 1440 px (medido con `scrollWidth > innerWidth`). El login sigue centrado a 390 px. `tsc`, lint y 145 tests |
| 2026-11-30 | T-20 (parcial) | **Verificado:** `npm run lint`, `npx tsc --noEmit`, `npm run test` (145 tests; ninguna aserción existente se modificó: los archivos de test de la rama son nuevos, salvo `data-card.test.tsx`, al que se le agregaron dos casos en T-17, y `brand-button.test.ts`, que creó ERP-298 y se retiró en T-14) y `npm run build` pasan; `front/src/lib` y las Server Actions (`actions.ts`, `logout-action.ts`) no tienen cambios respecto de `main`; no hay colores escritos a mano en `src/components` ni `src/app`. Criterios CA-1 a CA-16 marcados en la spec. **Revisión visual lado a lado hecha:** Acceso mobile (`24:24`) y PC (`80:795`) contra la app, Perfil ver mobile y PC, Perfil editar PC, Pendientes mobile y PC. Diferencias vistas, todas ya registradas o agregadas a 4.4: placeholder y texto del enlace del login (PA-4), panel de marca sin imagen, fondo gris de la app contra blanco del Figma, badge verde que no se implementó, menús sin Cotizar, Cartera y Siniestros. **Sin hacer, por eso T-20 queda sin tildar y CA-17 y CA-18 sin marcar:** la comparación de los frames de Recuperar 1 a 3 (`24:89`, `24:115`, `24:140`, `80:852` a `80:910`), Editar con error (`47:149`, `80:1143`), Cerrar sesión (`47:190`, `80:1247`), Pendientes vacío (`48:250`, `80:1478`) y el detalle de Aviso y Lead; y volver a mirar los estados hover, presionado, foco e indeterminado de CA-18 contra los componentes de Figma (se midieron en ERP-299 y esos componentes no cambiaron, salvo el refactor de `field-style`, cuyo foco se midió en T-8). Quedan abiertas dos decisiones: si el fondo de la app pasa a blanco y si se agrega el estado verde del badge |
| 2026-11-30 | Revisión T-9 a T-20 | Revisión nativa (legibilidad y fiabilidad): aprobada, con tres observaciones que no bloquean y se corrigieron: «‹ Perfil» de la barra superior ya no cancela la edición mientras se guarda (como el botón Cancelar del formulario); `estadoDeTipoAviso` se calcula una sola vez en `NoticeCard`; y la bitácora de T-20 decía que no se había modificado ningún test existente cuando se agregaron casos a `data-card.test.tsx`. **Sin cubrir:** no hay test de la integración de `top-bar-context` (marcar «volver» al editar y limpiarlo al cancelar): haría falta `jsdom`, igual que el test de `recordar` de ERP-297 |
| 2026-11-30 | Ajustes tras ver la rama | Por observación de Yaco10: (1) en Recuperar 1 y 2 se quita el botón fantasma «Volver a iniciar sesión», porque ya está «‹ Volver» (barra superior en mobile, enlace en escritorio) y ambos llevaban a `/`; (2) el disparador «Cerrar sesión» del perfil pasa a la nueva variante `dangerGhost` de `BrandButton` (texto `#9e1f1f`, fondo `#fdecec` al pasar el mouse, borde `#f4a6a6` al presionar), con `brand-button.test.ts` (3 tests). Verificado a 390 y 1440 px: en Recuperar 1 y 2 hay una sola vuelta; «Cerrar sesión» mide 48 px con texto `#9e1f1f` y fondo `#fdecec` al pasar el mouse. Ambas diferencias con el Figma van a 4.4 y a T-21. Queda igual la duplicación de escritorio en Cambiar contraseña («‹ Perfil» arriba y «Volver al perfil» abajo): pendiente de decidir. `tsc`, lint y 148 tests |
| 2026-11-30 | Cambiar contraseña sin botón de vuelta | Por pedido de Yaco10 se quita el botón fantasma «Volver al perfil» (a 1440 px duplicaba el «‹ Perfil» de arriba). Para no dejar a mobile sin vuelta, `ChangePasswordForm` usa `useTopBarVolver`: la barra superior muestra «‹ Perfil» en vez del logo y lleva a `/perfil` (en escritorio es el texto de sección). Verificado a 390 y 1440 px: una sola vuelta y el clic lleva a `/perfil`. `tsc`, lint y 148 tests |
| 2026-11-30 | T-21 | Con el pedido explícito de Yaco10 («cambialo en el figma, que todo sea consistente»), se editó el archivo `dqM3vmFc3i8F3FyKIqiXvD`, página «Alta fidelidad», solo en las secciones `24:171`, `47:41`, `48:151`, `80:794`, `80:938` y `80:1355` (mobile y PC). Los frames de Cotizar (`123:322`, `123:982`), de otro trabajo, no se tocaron. **Cambios:** (1) se quitaron los botones «Volver a iniciar sesión» (`24:113`, `24:135`, `80:869`, `80:897`) y «Cancelar» (`24:169`, `80:928`) de Recuperar; (2) «Cerrar sesión» del perfil y del fondo del diálogo con texto `#9e1f1f` (instancias fantasma en `47:42`, `80:939`, `47:190`, `80:1247`); (3) textos: «Olvidé mi contraseña», subtítulo de Recuperar 1, «Contraseña nueva» (título y campo), «Confirmación», rol «Productor asesor de seguros», «Completá el nombre.», «El teléfono tiene que tener 10 dígitos.», «¿Querés cerrar la sesión?» (26 textos); se eliminó el subtítulo de Recuperar 3 y la descripción del diálogo; (4) login con error (`24:54`, `80:821`): la contraseña vuelve a la variante `State=Default` y se oculta «Contraseña incorrecta»; (5) 30 campos `Field` y 12 partes del teléfono de 36 a 40 px; (6) tarjetas de Pendientes (aviso y lead, mobile y PC): «Cliente: Apellido, Nombre», línea «N póliza: …» (con números de ejemplo) y cobertura en su propia línea; el ramo sin prefijo; (7) tipografía: 22 textos de 26→24 px (interlineado 32, espaciado −0,6), 14 de 17→18 y 129 de 13→14. Verificado con capturas de login, Recuperar 2 y 3, Perfil ver, Editar con error (PC), diálogo y Pendientes lista. **No hecho (sigue distinto, anotado bajo 4.4):** Recuperar 2 («Revisá tu correo», con ícono y «Reenviar enlace»), frames de detalle de Aviso y Lead, panel de marca, menú con Cotizar, Cartera y Siniestros, fondo blanco, select con bandera del teléfono, texto de relleno del campo vacío, ícono de Red. **Efectos a tener en cuenta:** los cambios están hechos en las instancias de los frames, no en los componentes `Input`, `Botón` ni `Etiqueta` (para no mover los frames de Cotizar), así que un frame nuevo creado desde esos componentes seguirá saliendo con 36 px y 13 px; el cambio es reversible desde el historial de versiones del archivo |
| 2026-11-30 | T-20 (cierre) | Se completó la revisión visual que faltaba, con los frames de Figma (`get_screenshot`) junto a capturas de la app a 390 y 1440 px: Recuperar 1, 2 y 3 (`24:89`, `24:115`, `24:140`, `80:852`), Editar con error (`47:149`, `80:1143`), Cerrar sesión (`47:190`, `80:1247`) y Pendientes vacío (`48:250`, `80:1478`; este último con `juan.perez`, un PAS sin pendientes). Única corrección: el estado vacío de Pendientes en mobile lleva el borde punteado del Figma (`border-dashed border-line`). Diferencias que quedan, todas en 4.4 (se agregaron Recuperar 3, la alineación vertical de Recuperar y el texto de relleno de Editar): textos de las specs, estados de Recuperar 2 y 3 distintos del Figma, descripción del diálogo, fondo gris de la app, ícono de Red, menú sin Cotizar, Cartera y Siniestros, select con bandera en el teléfono. **Estados de CA-18 vueltos a medir** con una página temporal (borrada) contra los valores de Figma: primary hover `#0c6570` y presionado `#0a4e58`; secondary hover `#eef0f3` y presionado `#e1e5ea`; ghost hover `#e8f8f6` y presionado con borde `#1fc1c1`; danger hover y presionado `#9e1f1f`; campo con hover `#566170`, foco `#1fc1c1` con halo de 4 px (rojo con error) y deshabilitado `#eef0f3`; checkbox marcado e indeterminado `#0f7f86` con tilde blanca y deshabilitado `#eef0f3` con tilde `#9aa3af`. **No comparado:** los frames de PC de Recuperar 2 y 3 (`80:8xx` restantes), el estado «Perfil · ver» con directivo contra el Figma (no hay frame), y la pantalla de restablecer con un token válido (se vio solo el enlace inválido). `npm run lint`, `tsc`, 148 tests y `npm run build` pasan |
| 2026-11-30 | Revisión de los ajustes | Revisión nativa de `532256c`: aprobada, con observaciones que no bloquean. Se corrigió la fila de Perfil · ver de 4.2 de la spec, que seguía llamando «fantasma» al disparador de Cerrar sesión (ahora «fantasma rojo»). Sobre la fila de Recuperar: la columna «Figma» sigue diciendo lo que dice el Figma y la implementada ya está ajustada, así que no se tocó. **Sin cubrir:** los tests de `dangerGhost` miran clases y no prueban que los tokens existan ni el color final (eso se midió en el navegador: `#9e1f1f` y `#fdecec`), y no hay test de la pantalla de éxito de Recuperar (el enlace «‹ Volver» de escritorio se vio en el navegador) |
