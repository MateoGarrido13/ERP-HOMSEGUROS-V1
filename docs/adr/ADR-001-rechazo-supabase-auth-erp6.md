# ADR-001: Rechazo de Supabase Auth nativo para recuperación de contraseña en ERP-6

**Estado:** Aceptado  
**Fecha:** 2026-11-13  
**Autor:** Yaco10 con IA  
**Ámbito:** ERP-6 — Recuperar o cambiar contraseña

## Contexto

ERP-6 requiere implementar dos caminos de cambio de contraseña:
1. **Recuperar** (sin sesión): envío de enlace de un solo uso con vencimiento por correo.
2. **Cambiar** (con sesión): validación de contraseña actual y sustitución.

El plan original de ERP-6 contemplaba un `provider.dev.ts` (proveedor de desarrollo) con tokens en memoria y enlace por consola, temporal hasta que ERP-9 defina el proveedor de auth/correo real (PA-1).

Durante la implementación de T-2 se evaluó usar **Supabase Auth nativo** (la implementación ya desplegada en ERP-5 mediante `AuthProviderSupabase`) para los métodos `requestPasswordReset`, `checkResetToken` y `resetPassword`, en lugar de crear un proveedor de desarrollo separado.

## Decisión

Se **rechaza** usar Supabase Auth nativo para la recuperación de contraseña en ERP-6 y se adopta **`provider.dev.ts`** (tokens en memoria, enlace por consola) como proveedor de desarrollo, tal como establecía el plan original.

`AuthProviderDev` delega en `AuthProviderSupabase` solo para `signIn`, `validateSession`, `destroySession` y `porId`; la lógica de recuperación (tokens, validación, restablecimiento) vive en `TokenResetStore` dentro de `provider.dev.ts`.

## Alternativas consideradas

| Opción | Descripción | Veredicto |
|--------|-------------|-----------|
| **A: `provider.dev.ts` (memoria, consola)** | Proveedor de desarrollo separado con `TokenResetStore`, TTL 24h, enlace por consola, temporal hasta ERP-9. | **Elegida** |
| **B: `provider.supabase.ts` con tabla `reset_tokens` en BD** | `resetPasswordForEmail` de Supabase para enviar; tabla propia para verificar/consumir token sin email. | Rechazada: requiere migración de BD, tabla nueva y service_role key; sobreingeniería para desarrollo. |
| **C: Supabase Auth nativo (`verifyOtp` type `recovery`)** | `resetPasswordForEmail` para enviar enlace; `verifyOtp` + `updateUser` para verificar y restablecer. | **Rechazada** (ver justificaciones abajo). |

## Justificaciones para rechazar Supabase Auth nativo (Opción C)

1. **`verifyOtp` requiere `email` además de `token`.**  
   La versión instalada de `@supabase/supabase-js` (`^2.109.0`) obliga a pasar `email` junto con `token` al verificar un token de recuperación (`type: "recovery"`). Como `checkResetToken(token)` y `resetPassword(token, nueva)` reciben solo el token (extraído de la URL `/recuperar/nueva?token=…`), no es posible verificar sin exponer el email en la URL del enlace.

2. **`verifyOtp` consume el token.**  
   Verificar un token con `verifyOtp` lo invalida. No existe un método de solo-verificación (sin consumo) en esta versión de Supabase Auth, por lo que `checkResetToken` no podría usarse como validación previa sin consumir el enlace.

3. **No hay control sobre el formato ni vencimiento del token.**  
   Supabase Auth genera y gestiona el token internamente; la app no puede definir TTL propio ni invalidar tokens previos del mismo usuario de forma controlada (SUP-3 requiere invalidad el enlace previo al generar uno nuevo).

4. **Dependencia de servicio de correo real.**  
   `resetPasswordForEmail` envía el correo mediante el proveedor configurado en Supabase Auth. En desarrollo no hay servicio de correo real; el plan original preveía que el enlace saliera por consola del servidor.

## Por qué se optó por `provider.dev.ts` (Opción A)

- **Cumple el plan original** de ERP-6 (sección 2, T-2 y T-3).
- **Tokens en memoria con TTL de 24h** (PA-2, CU-02 SUP_2).
- **Invalidación de token previo** del mismo email al generar uno nuevo (SUP-3).
- **Enlace por consola** en desarrollo, sin servicio de correo real.
- **Testable sin Supabase:** `TokenResetStore` es exportable y se prueba con reloj inyectable (6 tests en `provider.dev.test.ts`).
- **Temporal por diseño:** claramente marcado como proveedor de desarrollo hasta que ERP-9 defina el proveedor real (PA-1).
- **Interfaz común preservada:** `AuthProviderDev` implementa `AuthProvider`, por lo que las acciones (T-4, T-5) no dependen de qué proveedor subyacente se use.

## Consecuencias

**Positivas:**
- Implementación rápida y testeable sin infraestructura de correo.
- No requiere migraciones de BD ni service_role key.
- Las acciones de T-4/T-5 se escriben contra la interfaz `AuthProvider`, lista para cambiar a Supabase Auth nativo cuando ERP-9 defina el proveedor.

**Negativas / riesgos:**
- Los tokens viven en memoria: se pierden al reiniciar el servidor (aceptable en desarrollo, no en producción).
- Las contraseñas restablecidas se guardan en `passwordsDev` (Map en memoria), solo para desarrollo.
- `signIn` con contraseña restablecida en desarrollo delega a Supabase Auth, que aún tiene la contraseña antigua hasta que se implemente `changePassword` (T-3) o se migre al proveedor real.

**Mitigación del riesgo:** `provider.dev.ts` está explícitamente acotado a desarrollo; al llegar ERP-9/PA-1, se reemplaza por la implementación real sin tocar las acciones ni las pantallas.
