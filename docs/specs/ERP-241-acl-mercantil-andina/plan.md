# Plan: ACL Mercantil Andina (ERP-241)

| | |
|---|---|
| **Spec** | [`spec.md`](spec.md) (aprobada 2026-11-30) |
| **US** | [ERP-241](https://garridomateosys.atlassian.net/browse/ERP-241) (subtasks 245–249). Tests: ERP-243 |
| **Estado** | En ejecución |
| **Autor** | Mateo Garrido con IA |
| **Revisor** | Yaco |
| **Rama** | `241-ACL_MERCAITIL_ANDINA` (desde `origin/main`) |

## TL;DR

- Base: `origin/main` con el hub ERP-242 ya mergeado. El ACL actual no cotiza de verdad.
- Extender `HttpClient` (GET, merge de headers, body string, `AppError.httpStatus`) y reescribir `ProvMercantilAndinaACL`.
- Ramo vigente: `automotor` \| `hogar` (no se revierte a `AU`).
- Tests Deno sin red (éxito, falla, cache, 60 s, CP, 401, env). ERP-244/300 fuera.
- Tras mergear el PR: el cuerpo lista las pruebas y se borra la rama.
- Riesgo nivel 3 (`supabase/functions/**`). El agente no mergea.

## 1. Resumen del enfoque

Primero el cliente HTTP (sin eso el ACL no puede GET ni Bearer). Después campos opcionales en el canónico. Después el mapper y sus tests. El handler no valida los opcionales en este corte.

## 2. Antes de empezar

- [x] Spec en estado `Aprobada`
- [x] Rama creada: `241-ACL_MERCAITIL_ANDINA`
- [x] Dependencias: ERP-242 mergeado en `main`

## 3. Rebanadas (PRs)

| # | Rama | Tareas | Verificación | Depende de | Crítica |
|---|---|---|---|---|---|
| 1 | `241-ACL_MERCAITIL_ANDINA` | T-1, T-2, T-3 | `deno check` + `deno test` del mapper y HttpClient | — | sí (secretos env, contrato HttpClient) |

## 4. Tareas

### Fase 1 – Infra HTTP

- [x] **T-1 – Extender HttpClient**
  - **Qué:** `get`, merge de headers, body `string` sin JSON.stringify, `AppError.httpStatus` en 4xx/5xx
  - **Archivos:** `supabase/functions/_shared/httpClient.ts`, `supabase/functions/_shared/types.ts` (`httpStatus`), `supabase/functions/_shared/httpClient_test.ts` (nuevo)
  - **Cubre:** CA-6, CA-11, CA-27 (infra)
  - **Verificación:** `deno check supabase/functions/_shared/httpClient.ts`; `deno test supabase/functions/_shared/httpClient_test.ts`

### Fase 2 – ACL Mercantil

- [x] **T-2 – Campos opcionales y mapper**
  - **Qué:** `codigoPostal`, `uso`, `gnc`, `ceroKm`, `sumaAsegurada` opcionales. Flujo token → localidad → vehículo → POST auto. Env dentro de `cotizar`. Catálogo de error. Cache + 401 retry.
  - **Archivos:** `supabase/functions/_shared/types.ts`, `supabase/functions/cotizar/acl/mappers/prov_mercantil_andina.ts`, `spec.md` (desvío ramo)
  - **Depende de:** T-1
  - **Cubre:** CA-1, CA-2, CA-5–12, CA-25–27
  - **Verificación:** `deno check` del mapper

- [x] **T-3 – Tests de contrato Deno**
  - **Qué:** Fake HttpClient; fail si hay `fetch` real. Éxito N planes (`premio`), falla, cache, 60 s, sin CP, 401, env faltante.
  - **Archivos:** `supabase/functions/cotizar/acl/mappers/prov_mercantil_andina_test.ts`
  - **Depende de:** T-2
  - **Cubre:** CA-3, CA-4, CA-7, CA-8, CA-9, CA-21, CA-22
  - **Verificación:** `deno test supabase/functions/cotizar/acl/mappers/prov_mercantil_andina_test.ts`

## 5. Trazabilidad con la spec

| Criterio | Tareas |
|---|---|
| CA-1, CA-2 | T-2 |
| CA-3, CA-4 | T-3 |
| CA-5 | T-2 |
| CA-6 | T-1, T-2 |
| CA-7, CA-8, CA-9 | T-2, T-3 |
| CA-10, CA-11, CA-12 | T-2, T-3 |
| CA-21, CA-22 | T-3 |
| CA-25 | T-2 (sin secretos en archivos tocados) |
| CA-26, CA-27 | T-2, T-3 |
| CA-13–20, CA-23–24, CA-28 | Fuera (ERP-242 cerrado / ERP-244 / CORS) |

## 6. Riesgos y puntos de atención

| Riesgo | Mitigación |
|---|---|
| `HttpClient` lo usan otros ACL | Solo APIs aditivas; tests de POST JSON existentes vía `deno check` de mappers hermanos |
| Credenciales en comentarios | No copiar ejemplos de usuario/password (CA-25) |
| Handler rechaza claves extra | `codigoPostal` llega al ACL en tests y cuando el handler las permita; no se cambia validación HTTP aquí |
| Endpoint sin JWT PAS | No desplegar expuesto (ERP-300) |

## 7. Validación final

- [x] `deno check` mapper + httpClient
- [x] `deno test` mapper (+ httpClient)
- [x] Spec actualizada (ramo `automotor`)
- [ ] PR abierto; merge humano; luego borrar rama

## 8. Bitácora de ejecución

| Fecha | Tarea | Nota |
|---|---|---|
| 2026-12-06 | rama | Creada desde `origin/main` (`ee82a841`), no desde main local atrasado |
| 2026-12-06 | T-1..T-3 | `deno check` ok; `deno test --allow-env` httpClient_test + mercantil_test: 17 passed; handler.test `--allow-env --allow-read`: 9 passed |
| 2026-12-06 | inconsistencias | Handler: vehiculo obligatorio en automotor + opcionales canónicos; orquestador catálogo ADR-010; sin default apidev. Mocks Zurich/Sancor no se borran (ERP-242 / ERP-308). SUP-4/14/15/17 y PA-8/12 siguen en ERP-301–304. |
