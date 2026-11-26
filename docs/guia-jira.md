# Guía de Jira – ERP HOM Seguros

Cómo definimos y organizamos el trabajo en Jira.

## Proyecto

| Dato | Valor |
|---|---|
| Sitio | https://garridomateosys.atlassian.net |
| Proyecto | **ERP Aseguradora** |
| Clave | **ERP** (los issues son `ERP-1`, `ERP-2`, …) |
| Tipo | Software, simplificado (team-managed) |

## Jerarquía

```
Épica                    (agrupa historias de un mismo módulo)
 └── Historia (US)       (una por caso de uso)
      └── Subtarea       (un paso concreto de la historia)
```

- Una subtarea **no puede tener subtareas**: Jira solo permite un nivel.
- Para agrupar subtareas por área usamos **prefijo en el nombre** (ver abajo), no un nivel extra.

## Historias (US)

- **Una historia por caso de uso** de `docs/casos-de-uso/`.
- Tipo de issue: **Historia**.
- Resumen: acción en infinitivo o sustantivo corto, sin prefijo. Ej.: `Iniciar sesión en el ERP`, `Cerrar sesión`.
- Etiquetas: ver la sección [Etiquetas](#etiquetas).
- Descripción con esta estructura:

```
**Como** <rol>
**quiero** <acción>
**para** <beneficio>.

**Caso de uso origen:** CU-XX <nombre> (`ruta/al/archivo.md`)

## Criterios de aceptación
* ...

## Supuestos a confirmar
* ...
```

- Los criterios de aceptación salen del flujo principal, alternativos y reglas de negocio del CU.
- Lo que el CU deja abierto va en **Supuestos a confirmar**, y se mueve a `docs/cuestiones-a-resolver.md` si requiere decisión.

### Ejemplos existentes

| Clave | Historia | Etiquetas |
|---|---|---|
| ERP-5 | Iniciar sesión en el ERP | `CU-01`, `acceso` |
| ERP-8 | Cerrar sesión | `CU-04`, `acceso` |

## Etiquetas

Se escriben en minúscula y con guiones (salvo el código de CU, que va `CU-XX`). Una tarea suele llevar 1 de cada tipo que aplique.

| Tipo | Qué indica | Ejemplos | Se usa en |
|---|---|---|---|
| Caso de uso | CU del repo que origina la historia | `CU-01`, `CU-04` | Historias |
| Módulo / área | Sección del ERP a la que pertenece | `acceso`, `pendientes`, `multicotizador`, `cartera-cliente`, `productores` | Historias y tareas |
| Naturaleza del trabajo | Qué clase de trabajo es | `spike`, `investigacion`, `arquitectura` | Tareas técnicas |
| Tema técnico | Tecnología o componente involucrado | `base-de-datos` | Tareas técnicas |

Ejemplos en uso:

| Clave | Etiquetas |
|---|---|
| ERP-5 Iniciar sesión en el ERP | `CU-01`, `acceso` |
| ERP-8 Cerrar sesión | `CU-04`, `acceso` |
| ERP-9 [Spike] Investigar y definir la base de datos | **Cerrado** → [ADR-004](ADRs/ADR-004.md). `arquitectura`, `base-de-datos` |

Reglas:
- Las subtareas no llevan etiquetas: el tipo de trabajo va en el prefijo del nombre (`[Diseño]`, `[Dev]`, `[QA]`, ver [Subtareas](#subtareas)).
- Antes de crear una etiqueta nueva, revisar si ya existe una equivalente.
- Los módulos nuevos se agregan a esta tabla cuando aparecen.

## Subtareas

Se crean bajo la historia, con el prefijo del área entre corchetes:

| Prefijo | Para qué | Ejemplos |
|---|---|---|
| `[Diseño]` | Análisis y diseño previo al desarrollo | `[Diseño] Definir caso de uso`, `[Diseño] Wireframe`, `[Diseño] Vista en Figma`, `[Diseño] Spec`, `[Diseño] Revisión de diseño y spec` |
| `[Dev]` | Construcción | `[Dev] Implementar` |
| `[QA]` | Verificación | `[QA] Validar criterios de aceptación` |

El prefijo cumple el rol de etiqueta en las subtareas: indica el tipo de trabajo y permite filtrar (`summary ~ "[Dev]"`). Se escribe siempre igual: corchetes, primera letra en mayúscula (`[Diseño]`, `[Dev]`, `[QA]`).

### Subtareas estándar (por historia)

Cada historia lleva ocho subtareas, en este orden:

| # | Subtarea | Qué es | Se cierra cuando |
|---|---|---|---|
| 1 | `[Diseño] Definir caso de uso` | Confirmar que el CU de `docs/casos-de-uso/` está completo y sin dudas abiertas. | El CU queda cerrado. |
| 2 | `[Diseño] Wireframe` | Boceto de baja fidelidad de las pantallas, en Figma. | Los wireframes están hechos en Figma. |
| 3 | `[Diseño] Vista en Figma` | Diseño de alta fidelidad de las mismas pantallas, en Figma. | La vista de alta fidelidad está hecha en Figma. |
| 4 | `[Diseño] Spec` | Redactar `spec.md` (el cómo: componentes, datos, errores). | `spec.md` está mergeada con estado `Aprobada`. |
| 5 | `[Diseño] Revisión de diseño y spec` | Que otra persona revise el diseño de Figma y la spec. No puede ser quien las generó. | La otra persona aprueba el PR de la spec y da el visto bueno al Figma. |
| 6 | `[Diseño] Plan` | Redactar `plan.md` desde la spec aprobada: tareas chicas, con archivos y cómo se verifica cada una. | `plan.md` está aprobado. |
| 7 | `[Dev] Implementar` | Construir lo que dice el plan. | Todas las tareas de `plan.md` están hechas. |
| 8 | `[QA] Validar criterios de aceptación` | Recorrer los criterios de aceptación de la spec uno por uno, con prueba manual cuando hay pantallas. | Cada criterio quedó cumplido o con una nota de por qué no. |

Orden de trabajo: CU → Wireframe → Figma → Spec → Revisión → Plan → Dev → QA. Cada una puede bloquear a la siguiente (enlace "bloquea a").

El avance fino de `[Dev] Implementar` está en las tareas de `plan.md`, no en Jira. La subtarea enlaza al plan en un comentario.

No todas las historias necesitan las ocho. Cuando la guía spec-driven no exige spec ni plan (cambio acotado o trivial), se omiten las que no apliquen.

Tipo de issue en Jira: **Subtask** (así figura en el proyecto).

Ejemplo: las subtareas de ERP-5 son ERP-10 a ERP-14 (diseño) y ERP-259 a ERP-261 (plan, dev y QA).

## Estados

El flujo del proyecto es: **Por hacer → En curso → En revisión → Finalizado**.

- Una historia pasa a **Finalizado** cuando todas sus subtareas están en Finalizado y se cumplen los criterios de aceptación.

## Enlaces entre issues

Para relacionar issues sin jerarquía se usan enlaces, no subtareas:

- `bloquea a` / `es bloqueado por`: dependencia de orden (Figma bloquea a Spec).
- `relacionado con`: contexto compartido entre historias.

## Buenas prácticas

- Una historia, un caso de uso. Si un CU es muy grande, se parte en varias historias y se comparte la etiqueta `CU-XX`.
- Las etiquetas se escriben siempre igual (`CU-04`, no `cu04`) para poder filtrar.
- Si cambia el CU en el repo, se actualizan los criterios de aceptación de la historia en el mismo momento.
- Ante dudas de alcance, se comenta en la historia en lugar de cambiar los criterios en silencio.

## Filtros útiles (JQL)

```
project = ERP AND labels = acceso
project = ERP AND issuetype = Historia AND status = "Por hacer"
project = ERP AND parent = ERP-5
```
