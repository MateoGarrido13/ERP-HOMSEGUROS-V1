# Vista de módulos — Recuperar / cambiar contraseña (ERP-6)

La recuperación y el cambio de contraseña **no son un módulo de negocio aparte**: son un recorte del módulo **Acceso**. Lo que cambia es *quién* puede escribir la clave y *con qué prueba* (enlace de un solo uso vs. sesión + contraseña actual). El resto del ERP no debería importar tokens, service role ni `@supabase/supabase-js`.

Referencias: [spec](spec.md), [plan](plan.md), [épica Acceso](../EPICA-acceso/spec.md), [ADR-001](../../adr/ADR-001-rechazo-supabase-auth-erp6.md), [ADR-004](../../ADRs/ADR-004.md).

## Quick path

1. Leé el grafo **usa** (abajo): las flechas son dependencias de código, no llamadas en runtime.
2. Contrastá **diseño** vs **código hoy** (T-1 y T-2 cerrados; T-3…T-8 abiertos).
3. Verificá las reglas de dependencia: si una pantalla o una Server Action importa Supabase o `TokenResetStore`, la vista se rompió.

## Recorte

| Entra | No entra |
| --- | --- |
| Política de contraseña nueva | Login (`signIn`) salvo como *uso* de Acceso ya existente |
| Pedir enlace, validar token, restablecer | Alta de usuarios (CU-46 / ERP-255) |
| Cambiar con sesión | Correo de producción (ERP-9) |
| Auditoría `cambio-contrasena` | Cerrar otras sesiones (PA-4 de ERP-6) |

## Descomposición

```
Acceso
├── Presentación pública          (sin menú)
│   ├── RecuperarForm             /recuperar
│   └── RestablecerForm           /recuperar/nueva
├── Presentación con sesión       (con menú)
│   └── CambiarContrasenaForm     /perfil/contrasena
├── Acciones (Server Actions)
│   ├── pedirRecuperacion
│   ├── restablecer
│   └── cambiarContrasena
├── Validación                    front/src/lib/auth/validation.ts
├── Contrato                      AuthProvider / UsuarioRepo
├── Proveedor de desarrollo       AuthProviderDev + TokenResetStore
├── Proveedor de sesión           AuthProviderSupabase (ERP-5)
├── DAL de sesión                 dal.verifySession
└── Auditoría                     registrarAuditoria → AuditoriaRepo
```

| Módulo | Archivo canónico | Responsabilidad | Estado |
| --- | --- | --- | --- |
| Contrato `AuthProvider` | `front/src/lib/auth/provider.ts` | Puerto: `requestPasswordReset`, `checkResetToken`, `resetPassword`, `changePassword` | Existe (ERP-5); métodos de ERP-6 en el contrato |
| Validación | `front/src/lib/auth/validation.ts` | Email, política 8+May+min+número, distinta de la anterior | T-1 hecho (`passwordPolicyError`) |
| `TokenResetStore` | `front/src/lib/auth/provider.dev.ts` | Token en memoria, TTL 24 h, un solo enlace vigente por email | T-2 hecho |
| `AuthProviderDev` | `front/src/lib/auth/provider.dev.ts` | Recuperación: lookup `usuario` + persistir clave en Auth. `changePassword` aún no | T-2 hecho; T-3 pendiente |
| `AuthProviderSupabase` | `front/src/lib/auth/provider.supabase.ts` | Sesión (`signIn` / `validateSession` / `destroySession`). **No** recovery nativo (ADR-001) | ERP-5 |
| Cliente admin | `adminClient()` en `provider.dev.ts` | Service role: leer `usuario` sin sesión y `auth.admin.updateUserById` | T-2 hecho |
| DAL | `front/src/lib/auth/dal.ts` | Barrera de `/perfil/contrasena` | ERP-5; la página aún no existe |
| Auditoría | `front/src/lib/audit/index.ts` | `cambio-contrasena` en la misma acción que el cambio | Helper existe; acciones ERP-6 no |
| Acciones recuperar | `front/src/app/(publico)/recuperar/actions.ts` | Aviso uniforme; no enumerar cuentas | T-4 pendiente |
| Acciones cambiar | `front/src/app/(app)/perfil/contrasena/actions.ts` | Exige sesión; `usuarioId` sale de la DAL, no del form | T-5 pendiente |
| UI | `front/src/components/auth/{recover,reset-password,change-password}-form.tsx` + páginas | Tres pantallas de la spec 4.2 | T-6…T-8 pendientes |

Externo (no es módulo nuestro): **Supabase Auth** (`auth.users`) y la tabla **`usuario`**. La contraseña no vive en `usuario`.

## Grafo *usa* (diseño)

Una flecha `A → B` significa: el código de A **importa o instancia** B. No es un diagrama de secuencia.

```mermaid
flowchart TB
  subgraph presentacion["Presentación"]
    RF[RecuperarForm]
    RSF[RestablecerForm]
    CF[CambiarContrasenaForm]
  end

  subgraph acciones["Server Actions"]
    PR[pedirRecuperacion]
    RST[restablecer]
    CC[cambiarContrasena]
  end

  VAL[validation]
  AP["AuthProvider (interfaz)"]
  DAL[dal.verifySession]
  AUD[registrarAuditoria]

  subgraph impl["Implementación — no importar desde Presentación ni Acciones"]
    DEV[AuthProviderDev]
    STORE[TokenResetStore]
    SB[AuthProviderSupabase]
    ADMIN[adminClient service role]
  end

  subgraph datos["Fuera de front/"]
    USU[(usuario)]
    AUTH[(auth.users)]
    AUDT[(auditoria)]
  end

  RF --> PR
  RSF --> RST
  CF --> CC

  PR --> VAL
  RST --> VAL
  CC --> VAL
  PR --> AP
  RST --> AP
  CC --> AP
  CC --> DAL
  RST --> AUD
  CC --> AUD

  DEV -.->|implements| AP
  DEV --> STORE
  DEV --> SB
  DEV --> ADMIN
  ADMIN --> USU
  ADMIN --> AUTH
  AUD --> AUDT
  SB --> AUTH
  DAL --> SB
```

## Reglas de dependencia

Estas reglas son el criterio de revisión de la vista. Si se violan, el recambio de proveedor (CA-5 de la épica) deja de ser barato.

1. **Presentación y Server Actions solo conocen `AuthProvider` y `validation`.** No importan `TokenResetStore`, `adminClient` ni `@supabase/supabase-js`.
2. **Un solo escritor de la clave:** `auth.users` vía el proveedor. No hay `Map` de contraseñas ni columna `usuario.password`.
3. **El token no cruza el contrato.** `checkResetToken` / `resetPassword` reciben el token; el email asociado vive dentro de `TokenResetStore`.
4. **`changePassword` no recibe un `usuarioId` del cliente.** Lo pone `verifySession()`.
5. **Auditoría es parte del módulo Acceso, no de Presentación.** Se llama desde la acción, en el mismo cambio.
6. **`AuthProviderSupabase` no implementa recovery** en ERP-6 (ADR-001). `AuthProviderDev` **delega** sesión en él y **posee** recuperación.

## Código hoy (T-1 / T-2)

El grafo de diseño de arriba **incluye módulos que todavía no existen**. Lo que hay en el árbol:

```mermaid
flowchart LR
  VAL[validation.passwordPolicyError]
  DEV[AuthProviderDev]
  STORE[TokenResetStore]
  ADMIN[adminClient]
  USU[(usuario)]
  AUTH[(auth.users)]
  SB[AuthProviderSupabase]
  LOGIN["(publico)/actions.ts"]

  DEV --> STORE
  DEV --> ADMIN
  DEV --> SB
  ADMIN --> USU
  ADMIN --> AUTH
  LOGIN --> SB
  VAL -.->|aún no llamado por acciones ERP-6| DEV
```

Huecos respecto del diseño:

| Hueco | Efecto |
| --- | --- |
| Nadie instancia `AuthProviderDev` (login y logout siguen con `new AuthProviderSupabase()`) | T-2 no es observable en la UI |
| No hay páginas `/recuperar`, `/recuperar/nueva`, `/perfil/contrasena` | T-6…T-8 |
| `changePassword` lanza "No implementado" | T-3 |
| `resetPassword` no compara con la clave anterior | CA de "igual a la anterior" en el camino por enlace queda a medias |
| `console.log` del enlace incluye el token | tensiona T-9 / CA-4 de no filtrar secretos en logs |

## Relación con las tareas

| Tarea | Módulo que agrega o cierra |
| --- | --- |
| T-1 | Validación |
| T-2 | `TokenResetStore` + `AuthProviderDev.request/check/reset` |
| T-3 | `AuthProviderDev.changePassword` |
| T-4 / T-5 | Acciones + cableado del proveedor + auditoría |
| T-6 / T-7 / T-8 | Presentación |
| T-9 | Restricciones transversales (logs, foco, botón deshabilitado) |

## Checklist de revisión

- [ ] Ninguna página o `actions.ts` importa `@supabase/supabase-js`.
- [ ] `TokenResetStore` no se usa fuera de `provider.dev.ts` y sus tests.
- [ ] La clave nueva se persiste solo con `auth.admin.updateUserById` (o el puerto equivalente post ERP-9).
- [ ] `/perfil/contrasena` pasa por `verifySession`.
- [ ] Recuperar y cambiar reutilizan `passwordPolicyError`; no hay una segunda política en el formulario.

## Next step

Cerrar T-3 en `AuthProviderDev` y, en T-4, **instanciar ese proveedor** desde las acciones de recuperar. Sin ese cableado, la vista de módulos describe un diseño que el runtime todavía no recorre.
