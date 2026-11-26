# Spec: ACL de Mercantil Andina y conexión de `POST /cotizar` (ERP-241)

| | |
|---|---|
| **US** | ERP-241 · https://garridomateosys.atlassian.net/browse/ERP-241 (ACL). Cubre además: ERP-242 · https://garridomateosys.atlassian.net/browse/ERP-242 (quitar el 501 y conectar handler → Servicio → Orquestador → ACLs), ERP-243 · https://garridomateosys.atlassian.net/browse/ERP-243 (tests de contrato Deno), ERP-244 · https://garridomateosys.atlassian.net/browse/ERP-244 (variables de entorno en el despliegue) |
| **Épica** | Sin épica asignada en Jira (las cuatro son Historia/Tarea sueltas, labels `acl`, `edge-functions`, `mercantil`) |
| **CU origen** | CU-17-AUT `docs/casos-de-uso/PAS/multicotizador/masivo/automotor/CU-17-AUT-Multicotizador_Cargar_Riesgo.md` · CU-18-AUT `docs/casos-de-uso/PAS/multicotizador/masivo/automotor/CU-18-AUT-Multicotizador_Comparar_Cotizaciones.md` |
| **Tipo** | Integración |
| **Estado** | Borrador |
| **Autor** | Agente BACKEND (IA), borrador de diseño para Mateo Garrido (asignado a ERP-241/242); puede aprovecharlo o descartarlo |
| **Revisor** | Pendiente (no es el autor del prompt) |
| **Fecha** | 2026-11-26 |

> Fuentes de este borrador: criterios de aceptación leídos de Jira (ERP-241, 242, 243, 244, vía conector Atlassian el 2026-11-26), ADR-002, 004, 005, 006, 007, 008, 009, 010, 011, 012, 014, 015, el código de `supabase/functions/` en `origin/main@585052d` y los materiales de `front/src/lib/mercantil/` y `APIS/MercantilAndina/`. Donde Jira, ADR y código discrepan se **frenó y se registró** como pregunta abierta; no se decidió.

## 1. Contexto y objetivo

El multicotizador de Automotor (CU-17, CU-18) necesita consultar en paralelo a las compañías y devolver una comparación parcial. Hoy `POST /cotizar` valida el body y responde `501 NOT_IMPLEMENTED` (`supabase/functions/cotizar/handler.ts:167-171`), y el ACL de Mercantil Andina existe pero no es consumible: no está cableado, no compila contra los contratos vigentes y mapea una respuesta que no coincide con el wire real (ver §4, «Brechas verificadas»). La lógica de Mercantil que sí funciona vive en el front (`front/src/lib/mercantil/`), duplicada de forma temporal según ADR-014.

Esta spec fija el diseño para que `POST /cotizar` devuelva cotizaciones reales de Mercantil Andina (ramo Automotor) junto con las de las demás compañías mockeadas, siguiendo ADR-002 (Aggregator + ACL), ADR-014 (Mercantil como ACL) y ADR-015 (múltiples planes por proveedor).

**Objetivo:** un `POST /cotizar` válido de ramo Automotor responde `200` con un `CotizacionCanonica[]` plano que incluye un elemento por plan real devuelto por Mercantil (`estimado: false`) más los elementos mock de Sancor, Zurich y Allianz (`estimado: true`), y cualquier falla de un proveedor degrada a un elemento con `error` sin romper la respuesta.

**Clasificación de riesgo: ALTO** (decidir revisión independiente del PR de implementación). Motivos: (a) maneja credenciales y secretos de un tercero (Mercantil) en variables de entorno y en un token JWT en memoria; (b) cambia contratos que consume el front (`IProveedorACL.cotizar` pasa a devolver array, `CotizacionCanonica.estimado` pasa a obligatorio, el endpoint deja de responder 501); (c) expone un endpoint que dispara llamadas con una credencial compartida de la compañía y recibe PII (DNI, fecha de nacimiento, patente), con la autenticación todavía sin implementar (ADR-006, PA-9); (d) toca variables de entorno de despliegue.

## 2. Alcance

**Dentro:**
- `ProvMercantilAndinaACL` real, solo ramo Automotor (`ramo: "AU"`), con el flujo token → (localidad) → vehículo → cotizar (ERP-241).
- Conexión de `POST /cotizar`: handler → `ServicioCotizacion` → `Orquestador` → lista de ACLs (Mercantil real + Sancor, Zurich y Allianz mockeadas con `estimado: true`), y eliminación del `501` del flujo normal (ERP-242).
- Ajustes mínimos a contratos compartidos necesarios para lo anterior: `IProveedorACL.cotizar` devuelve `Promise<CotizacionCanonica[]>`; `CotizacionCanonica.estimado: boolean` obligatorio (ADR-015); aplanado de arrays en el orquestador; correcciones de import/uso de `AppError` en `httpClient.ts` y `handler.ts` (ver «Brechas verificadas»).
- Tests de contrato Deno del ACL sin red real: éxito, falla y cache de token (ERP-243).
- Definición de las variables de entorno de Mercantil y cómo se cargan en el despliegue, sin valores en el repo (ERP-244).

**Fuera de alcance:**
- Ramos Hogar, Consorcio y Comercio (ADR-008, CU-17b); Mercantil solo cotiza Automotor en v1.
- Integración real de Sancor, Zurich, Allianz (siguen mock, ADR-015) y La Segunda (ADR-016: sin web services).
- Circuit Breaker real (ADR-003 diferido, ADR-009): v1 conserva `isOpen()` siempre `false` con logs estructurados.
- Persistencia de cotizaciones (`ICotizacionRepository` queda como stub, ADR-011) y trazabilidad técnica de cada consulta (CU-18 SUP_10).
- Consumo del hub desde `front/` y baja de `front/src/lib/mercantil/` (ADR-014 la deja como duplicado temporal).
- Reintento por compañía (CU-18 3a.3/3a.4): requiere definir el contrato de reintento; no está en los criterios de Jira.
- Implementación de la validación JWT de Supabase Auth en el handler (ADR-006): se decide en PA-9 si entra acá o es prerrequisito.
- Endpoints de emisión o cartera de Mercantil.

## 3. Componentes afectados

| Qué | Dónde | Cambio |
|---|---|---|
| ACL Mercantil | `supabase/functions/cotizar/acl/mappers/prov_mercantil_andina.ts` | modificado (reescritura del existente) |
| ACL mock Sancor | `supabase/functions/cotizar/acl/mappers/prov_sancor_seguros.ts` | nuevo (no existe en el repo, ver PA-10) |
| ACL mock Zurich | `supabase/functions/cotizar/acl/mappers/prov_zurich.ts` | nuevo (no existe en el repo, ver PA-10) |
| ACL mock Allianz | `supabase/functions/cotizar/acl/mappers/prov_allianz.ts` | nuevo (no existe en el repo, ver PA-10) |
| Tests del ACL | `supabase/functions/cotizar/acl/mappers/prov_mercantil_andina.test.ts` | nuevo |
| Contratos canónicos | `supabase/functions/_shared/types.ts` | modificado (`IProveedorACL`, `estimado`) |
| Cliente HTTP | `supabase/functions/_shared/httpClient.ts` | modificado (import de `AppError` como valor; cabeceras; ver PA-11) |
| Orquestador | `supabase/functions/cotizar/orquestador.ts` | modificado (aplanado, timeout efectivo, errores seguros) |
| Servicio | `supabase/functions/cotizar/servicio.ts` | sin cambios previstos (ya cumple ADR-011) |
| Handler | `supabase/functions/cotizar/handler.ts` | modificado (quitar 501, componer y delegar, import de `AppError`) |
| Entry point | `supabase/functions/cotizar/index.ts` | sin cambios previstos; CORS se decide en PA-9 |
| Variables de entorno | Secrets de Edge Functions del proyecto Supabase y archivo local no versionado | configuración, no código (ERP-244) |

## 4. Diseño

El ACL traduce `SolicitudCotizacion` al wire de Mercantil y la respuesta al modelo canónico, aislando al orquestador de los detalles del proveedor (ADR-002). Las decisiones marcadas «propuesta» no están en ADR/Jira/código y figuran como SUP-n o PA-n.

### 4.1 Flujo

Flujo de `POST /cotizar` (ERP-242):

1. `index.ts` enruta `POST /cotizar` al handler (existente).
2. El handler lee el body con límite de 64 KB y valida la forma según ADR-007/ADR-008. Si falla: `400 SOLICITUD_INVALIDA` sin invocar nada más.
3. El handler arma la composición: `HttpClient` + `CircuitBreaker` por proveedor (`getOrCreateCB`, registry en memoria del isolate), las cuatro ACLs, el `Orquestador` y el `ServicioCotizacion` con `CotizacionRepositoryStub`. No se crea `SupabaseClient` (ADR-011). Propuesta (SUP-9): la composición se arma **por request** (barata) para poder leer la configuración en runtime; el registry de CB y la caché de token son de módulo y persisten mientras viva el isolate.
4. `ServicioCotizacion.cotizar(solicitud, orquestador.cotizarEnParalelo)` delega en el orquestador.
5. El orquestador lanza las cuatro ACL en paralelo con `Promise.allSettled` y un `AbortController` global de 4 s (ADR-009). Cada promesa se compite contra la señal de aborto para que una ACL que ignore la señal no extienda la respuesta más allá de 4 s (ADR-009: «las trata como rechazadas tras el timeout global»).
6. Cada resultado fulfilled aporta su `CotizacionCanonica[]`; cada rechazo o aborto aporta un único elemento `prima: 0`, `estimado: true`, `error` seguro (ADR-015). Se aplana todo en un array (ADR-015, paso 3).
7. El handler responde `200` con el array JSON. `200` también cuando todos los elementos traen `error` (CU-18 4a: la pantalla decide qué mostrar).

Flujo interno de `ProvMercantilAndinaACL.cotizar(solicitud, signal)` (ERP-241):

1. Si `solicitud.ramo !== "AU"` o falta `vehiculo`: un elemento de error (SUP-12).
2. Lee la configuración con `Deno.env.get` **dentro de `cotizar`** (no al importar el módulo); si falta una variable obligatoria: un elemento de error, sin lanzar (ERP-244: «no falla por variable faltante»).
3. Token: si hay JWT cacheado vigente, lo reutiliza; si no, `POST /credenciales/v2/` (§4.4).
4. Localidad: obtiene `localidad.id` y `localidad.codigo_postal` (PA-1).
5. Vehículo: `GET /vehiculos/v1/?q=<marca modelo>&anio=<anio>&tipo=AUTO` → `infoauto` (SUP-1).
6. `POST /cotizaciones/v2/auto` con `Authorization: Bearer <token>` y el body wire (§4.4).
7. Mapea cada `resultado[]` a un `CotizacionCanonica` (§4.4). Cualquier fallo en 1–7 devuelve un único elemento de error y nunca relanza.

### Brechas verificadas del código actual (`origin/main@585052d`)

Hallazgos que el diseño corrige; ninguno fue modificado en este borrador.

| # | Hallazgo | Evidencia |
|---|---|---|
| B-1 | `IProveedorACL.cotizar` devuelve `Promise<CotizacionCanonica>` (un elemento); ADR-015 y Jira exigen `Promise<CotizacionCanonica[]>`. | `_shared/types.ts:68-73`; `prov_mercantil_andina.ts:267-270` |
| B-2 | `estimado` es opcional (`estimado?`); ADR-015 lo define `estimado: boolean`. | `_shared/types.ts:61` |
| B-3 | El ACL usa `httpClient` (variable inexistente) en vez de `this.httpClient` al cotizar: no compila. | `prov_mercantil_andina.ts:312` |
| B-4 | El ACL importa `AppError` de `httpClient.ts`, que no lo exporta (vive en `_shared/types.ts`). | `prov_mercantil_andina.ts:35`; `_shared/httpClient.ts:15` |
| B-5 | `httpClient.ts` y `handler.ts` importan `AppError` con `import type` y luego hacen `new AppError(...)` / `instanceof AppError`: falla en compilación/ejecución. | `_shared/httpClient.ts:15,34`; `handler.ts:17,39,174` |
| B-6 | Toda la configuración se lee y valida **al importar el módulo** (`env(...)` a nivel de módulo): una variable faltante tira la Edge Function entera, incluidos los mocks. | `prov_mercantil_andina.ts:51-62` |
| B-7 | Hay valores por defecto en el código para el id de productor, la localidad y el código postal, y la base apunta por defecto al entorno de pruebas del proveedor; contradice «nada hardcodeado». | `prov_mercantil_andina.ts:51,57-59` |
| B-8 | El comentario de cabecera del ACL incluye un usuario y una contraseña de ejemplo del entorno de pruebas. | `prov_mercantil_andina.ts:19-20` |
| B-9 | El ACL mapea una respuesta `{ sumaAsegurada, planes }` (un solo valor); el wire real devuelve `resultado[]` con un elemento por plan y `desglose.total`. `prima` hoy sería la suma asegurada, no una prima. | `prov_mercantil_andina.ts:226-251` vs `APIS/MercantilAndina/cotizar-palio.json:34-84` |
| B-10 | El caché de token aplica el margen de 60 s dos veces (al guardar y al leer): renueva ~120 s antes del vencimiento, no 60 s. | `prov_mercantil_andina.ts:85,119` |
| B-11 | La ACL devuelve `err.message` crudo al usuario salvo dos códigos; `HttpClient` arma mensajes con URL base y path. Viola ADR-010 («sin URLs internas»). | `prov_mercantil_andina.ts:333-336`; `_shared/httpClient.ts:36,58,67` |
| B-12 | `HttpClient.post` con `headersOverride` **reemplaza** las cabeceras por defecto: la llamada a `/cotizaciones/v2/auto` no envía `content-type: application/json`. | `_shared/httpClient.ts:40-42`; `prov_mercantil_andina.ts:312-320` |
| B-13 | `HttpClient` no emite los logs HTTP de ADR-010 (`proveedorId`, status, latencia, tamaño); solo lo hace el CB con `proveedorId`. | `_shared/httpClient.ts`; `_shared/circuitBreaker.ts:37-59` |
| B-14 | El orquestador no aplana; ante rechazo usa `constructor.name` como `proveedorId`, `estimado: false` y el `message` de la excepción; y espera `allSettled` sin competir contra el timeout (una ACL que ignora la señal bloquea la respuesta). | `orquestador.ts:48-67` |
| B-15 | Los mocks Sancor, Zurich y Allianz no existen en `acl/mappers/` (Jira ERP-242 los da por «existentes»; ADR-005 nombra `sancor.ts`/`stub.ts`). | `ls supabase/functions/cotizar/acl/mappers` |
| B-16 | El handler solo mide `Content-Length` (un body chunked evade el límite de 64 KB) y exige `vehiculo` como opcional aun con `ramo: "AU"`; `BODY_INVALIDO` (ADR-005) nunca se emite. | `handler.ts:156-165,103` |
| B-17 | Para un `AppError` cualquiera el handler responde 400, incluso errores que no son de validación. | `handler.ts:174-179` |

### 4.4 Contratos

#### Contrato HTTP de `POST /cotizar` (ADR-005, ADR-007)

```
POST /cotizar
Content-Type: application/json
Authorization: Bearer <JWT de Supabase Auth>   (según PA-9)

Request (SolicitudCotizacion, ramo AU; datos sintéticos):
{
  "ramo": "AU",
  "conductor": { "dni": "00000000-TEST", "fechaNacimiento": "1990-01-01" },
  "coberturaDeseada": "terceros_completo",
  "vehiculo": { "marca": "MARCA-TEST", "modelo": "MODELO-TEST", "anio": 2020, "patente": "AA000TEST" }
}

200: CotizacionCanonica[]  (array plano; varios elementos por proveedor)
[
  { "proveedorId": "prov_mercantil_andina", "prima": 1000, "moneda": "ARS",
    "cobertura": "PLAN-TEST", "vigenciaDesde": "2026-01-01T00:00:00.000Z",
    "vigenciaHasta": "2026-02-01T00:00:00.000Z", "estimado": false },
  { "proveedorId": "prov_sancor_seguros", "prima": 0, "moneda": "ARS",
    "cobertura": "No disponible", "vigenciaDesde": "", "vigenciaHasta": "",
    "error": "No disponible", "estimado": true }
]
Errores:
  400 { "error": { "code": "SOLICITUD_INVALIDA" | "BODY_INVALIDO" } }
  401 { "error": { "code": ... } }   (solo si PA-9 lo incluye)
  404 RUTA_NO_ENCONTRADA · 405 METODO_NO_PERMITIDO (header Allow: POST)
  500 { "error": { "code": "ERROR_INTERNO" } }
  501 NOT_IMPLEMENTED: eliminado del flujo normal
```

Reglas del handler (ADR-007): body máximo 64 KB medido sobre los bytes realmente leídos (no solo `Content-Length`); propiedades extra rechazadas; `ramo ∈ {AU,HO,CO,CC}`; `conductor.dni` y `fechaNacimiento` strings no vacíos; `coberturaDeseada ∈ {terceros, terceros_completo, todo_riesgo}` (case-sensitive); si `ramo === "AU"`, `vehiculo` obligatorio con `marca`, `modelo`, `patente` y `anio` entero (ADR-008: validación condicional por ramo). Rangos y formatos de CU-17 (año 1980 a año siguiente, RN_5; patente argentina, RN_2) **no** están en ADR-007: PA-2. Los errores de validación se distinguen de los internos (B-17).

#### Modelo canónico (ajustes)

```ts
interface IProveedorACL {
  cotizar(solicitud: SolicitudCotizacion, signal: AbortSignal): Promise<CotizacionCanonica[]>;
}
interface CotizacionCanonica {  // sin otros cambios
  proveedorId: string; prima: number; moneda: "ARS" | "USD"; cobertura: string;
  vigenciaDesde: string; vigenciaHasta: string; urlDetalle?: string;
  error?: string; estimado: boolean;   // obligatorio (ADR-015)
}
```

`SolicitudCotizacion` hoy **no** trae código postal, uso, GNC, 0 km ni suma asegurada, que CU-17 captura (pasos 4–5, RN_6, RN_7). Ampliarlo cambia el contrato de entrada: PA-1 y PA-2.

#### Mapeo solicitud → wire (`POST /cotizaciones/v2/auto`)

Forma del request según `front/src/lib/mercantil/types.ts:40-61` y `README.md:49-61`; se valida contra `APIS/MercantilAndina/cotizar-palio.json:1-33`. `toProveedorRequest` es privado.

| Campo wire | Origen | Estado |
|---|---|---|
| `localidad.codigo_postal`, `localidad.id` | Canónico no los trae. Si hubiera CP, `GET /generales/v1/localidades?q=<q>` devuelve `{ id (inder), nombre, codigo_postal? }` (`front/src/lib/mercantil/types.ts:10-14`, `actions.ts:34-47`) | PA-1 |
| `vehiculo.infoauto` | `GET /vehiculos/v1/?q=<marca> <modelo>&anio=<anio>&tipo=AUTO` → primer elemento | SUP-1 |
| `vehiculo.anio` | `solicitud.vehiculo.anio` | directo |
| `vehiculo.uso` | Jira: fijo `1` (particular) hasta definirlo | PA-2 |
| `vehiculo.gnc`, `vehiculo.rastreo` | Código actual: `false` y `0` | PA-2 / SUP-3 |
| `comision`, `bonificacion` | Variables `MERCANTIL_COMISION`, `MERCANTIL_BONIFICACION`, default 10 (Jira ERP-244) | SUP-4 |
| `periodo`, `cuotas`, `pago.tipo_pago` | `1`, `1`, `"C"`. `APIS/MercantilAndina/SUBSCRIPCIONES.md:37` indica que en cotizar se usa `periodo 1`, `cuotas 1`, `"C"` y que 12 cuotas devuelve el error `MCA204` | SUP-3 |
| `ajuste_suma`, `iva`, `desglose` | `0`, `5`, `true` (README del front y fixture `cotizar-palio.json:21-23`) | SUP-3 |
| `productor.id` | Variable `MERCANTIL_PRODUCTOR_ID`, obligatoria, sin default | ERP-244 |
| `conductor.*`, `coberturaDeseada` | No viajan en este request | SUP-8, PA-5 |

#### Mapeo wire → canónico (`resultado[]`)

Un `CotizacionCanonica` por elemento de `resultado[]` (ADR-015; Jira ERP-241). `toCanonical` es privado. Estructura verificada en `APIS/MercantilAndina/cotizar-palio.json:34-84,471-476` (7 planes; `cantidad: 7`).

| Campo canónico | Origen en el wire | Estado |
|---|---|---|
| `proveedorId` | `"prov_mercantil_andina"` | ADR-014 |
| `prima` | Candidatos: `desglose.total.premio` (= `costo`, 32800.87 en el fixture) o `desglose.total.prima` (neta, 18682.11). El prompt `docs/PLAN_ESTILO_ARQUITECTONICO/06_acl_proveedor.md` cita `desglose.total.prema`, campo que **no existe** en el fixture. CU-18 RN_6 pide precio «mensual» con prima, recargos e impuestos | PA-3 |
| `moneda` | `"ARS"` fijo: el wire no trae moneda | SUP-2 |
| `cobertura` | `texto` (o `producto`) según el prompt 06; fixture trae `producto`, `titulo`, `texto`, `descripcion`. El nombre común de CU-18 RN_12 no está definido | PA-5 |
| `vigenciaDesde` | `fecha_cotizacion` del response (prompt 06; fixture línea 476) | PA-4 |
| `vigenciaHasta` | «calcular según `periodo` y `cuotas`» (Jira nota abierta); la unidad de `periodo` no está documentada | PA-4 |
| `urlDetalle` | sin valor | — |
| `error` | `undefined` en éxito. Si `resultado[i].error` viene no vacío: ver PA-6 | PA-6 |
| `estimado` | `false` en cada plan real (ADR-012, Jira) | ADR-012 |

Campos del wire que no se mapean: `franquicia`, `codigo_producto`, `adicional`, `inspeccion`, `cantidad_cuotas`, `advertencia` (SUP-11). Si `resultado` falta o viene vacío: un elemento de error (SUP-7).

#### Tabla de errores y degradación (ADR-015, ADR-010)

Cualquier falla de una etapa produce **un solo** elemento: `proveedorId: "prov_mercantil_andina"`, `prima: 0`, `moneda: "ARS"`, `estimado: true`, `error` con texto de un catálogo fijo, y **nunca** relanza. El texto no se arma con `err.message`, URLs, cuerpos del proveedor, token, claves ni PII (ADR-010). Los textos son una propuesta (SUP-6).

| Situación | Texto de `error` (propuesta) | Detección |
|---|---|---|
| Ramo distinto de AU o falta `vehiculo` | «ramo no soportado por el proveedor» | validación local (SUP-12) |
| Variable de entorno faltante o inválida | «proveedor no disponible» | lectura de config |
| Fallo de token (red, status no OK, sin `access_token`) | «proveedor no disponible» | etapa token |
| Localidad no encontrada o ambigua | «localidad no encontrada» | etapa localidad (PA-1) |
| Vehículo no encontrado | «vehículo no encontrado» | etapa vehículo |
| Timeout global o aborto | «sin respuesta del proveedor» | `ABORTED` / señal |
| `4xx/5xx` del proveedor en cotizar, JSON inválido, `resultado` vacío | «proveedor no disponible» | `HTTP_PROVEEDOR` |
| `resultado[i].error` no vacío | pendiente | PA-6 |
| `401` con token cacheado | pendiente | PA-11 |

El front no puede distinguir «No disponible», «Sin respuesta» y «No cotiza» (CU-18 RN_4, 3a/3b/3c) con solo `error?: string`: PA-6.

#### Caché de token

- Variable de módulo `{ token, expiraEn }` en el isolate. `expiraEn` guarda el vencimiento real (`ahora + expires_in*1000`); se reutiliza mientras queden más de 60 s; si quedan 60 s o menos, o no hay token, se pide uno nuevo (Jira: «renueva a 60 s del vencimiento»). Corrige B-10.
- `expires_in` por defecto 3600 s si la respuesta no lo trae (comportamiento del código actual; SUP-5). Respuesta de `/credenciales/v2/`: `{ access_token, expires_in, refresh_expires_in, refresh_token }` (`front/src/lib/mercantil/types.ts:33-38`). No se usa `refresh_token`.
- Propuesta (SUP-5): pedidos concurrentes en el mismo isolate comparten una única promesa de renovación (evita ráfagas de `/credenciales/v2/`); un fallo no se cachea.
- **Límite:** el caché es oportunista. Cada cold start o isolate nuevo pide su propio token, y no hay garantía de reutilización entre invocaciones (ADR-009: el estado en memoria «no sobrevive entre invocaciones»). Un token que muere a mitad del presupuesto de 4 s no se reintenta (PA-11, PA-14).
- El token nunca se loguea ni se devuelve.

#### Configuración y secretos (ERP-244)

Todas las variables se leen con `Deno.env.get` en runtime. **Esta spec no contiene valores.** Nombres según Jira ERP-244; donde Jira, ADR-014 y el código difieren, ver PA-7.

| Variable | Obligatoria | Default | Secreto | Uso |
|---|---|---|---|---|
| `MERCANTIL_API_BASE` | sí (propuesta: sin default, para no apuntar al entorno de pruebas por omisión) | — | no | base de la API |
| `MERCANTIL_SUBSCRIPTION_KEY` | sí | — | **sí** | cabecera `Ocp-Apim-Subscription-Key` |
| `MERCANTIL_USERNAME` | sí | — | **sí** | `/credenciales/v2/` |
| `MERCANTIL_PASSWORD` | sí | — | **sí** | `/credenciales/v2/` |
| `MERCANTIL_PRODUCTOR_ID` | sí | — | no | `productor.id` |
| `MERCANTIL_COMISION` | no | 10 | no | `comision` |
| `MERCANTIL_BONIFICACION` | no | 10 | no | `bonificacion` |
| `MERCANTIL_CLIENT_ID` | sí (el form de credenciales lo exige; Jira ERP-241 lo menciona, ERP-244 no lo lista) | — | no | `client_id` |
| `MERCANTIL_GRANT_TYPE` | no | `password` | no | `grant_type` |

- Carga: secrets de Edge Functions del proyecto Supabase (CLI `supabase secrets set` o panel), y para desarrollo local un archivo de entorno **no versionado** (el `.gitignore` raíz ya ignora `.env`; `supabase/.gitignore` ignora `.env.local`). Verificación sin exponer valores: listar los **nombres** configurados.
- Los valores numéricos (`PRODUCTOR_ID`, `COMISION`, `BONIFICACION`) se validan como números finitos; si no, se trata como configuración inválida (elemento de error, sin lanzar).
- Entornos y titularidad de la credencial: PA-12.
- Hallazgo (no es parte del diseño): el repo ya contiene credenciales y tokens del entorno de pruebas de Mercantil en texto plano en `front/src/lib/mercantil/README.md:23-28`, `APIS/MercantilAndina/SUBSCRIPCIONES.md:18` (un JWT completo) y en comentarios de `prov_mercantil_andina.ts:19-20`. Contradice el criterio de ERP-244 «ninguna credencial hardcodeada en el repositorio» y la regla 8 de la guía: PA-8.

#### Seguridad

- **Quién invoca `POST /cotizar`:** ADR-006 decide que el handler valide el JWT de Supabase Auth (`Authorization: Bearer`) y responda `401`, pero el código lo deja sin implementar y comentado (`handler.ts:139-153`) y ADR-006 advierte que el skeleton «no debe desplegarse a producción sin ella». Con este cambio el endpoint pasa a disparar llamadas reales con la credencial compartida de la compañía (CU-17 «Riesgo registrado»). Qué rol puede invocarlo (PAS; directivo/administrativo no tienen cotizador en CU-17/18) y cómo se autentica el PAS desde el front (token de sesión detrás de `front/src/lib/`, ADR-004) no está definido en el código ni en Jira: PA-9.
- **CORS:** `index.ts:25` responde `access-control-allow-origin: *` con un TODO; ADR-005/ADR-007 piden origen desde variable de entorno y sin `*` en producción: PA-9.
- **PII (ADR-010):** DNI, fecha de nacimiento y patente no se envían a Mercantil en este request (SUP-8), no se loguean y no aparecen en `error`. Los logs de ACL/HttpClient registran solo `proveedorId`, status, latencia y tamaño (hoy no implementado: B-13). Nunca se loguean cuerpos de request/response, token, clave de suscripción ni credenciales.
- **Errores:** el catálogo fijo de la tabla de degradación evita fugas por `err.message` (B-11). `AppError.code` no expone rutas ni stack.
- **Credencial compartida:** todos los PAS salen con una única credencial (CU-17 «Riesgo registrado»); el ACL no discrimina por PAS. Los flujos 6.a/6.b de CU-17 (póliza vigente de otro PAS) no tienen señal conocida en el wire: PA-13.

#### Estrategia de pruebas (ERP-243)

- Archivo `supabase/functions/cotizar/acl/mappers/prov_mercantil_andina.test.ts` (nombre sugerido por Jira; Deno lo descubre igual que `_test.ts` del prompt 10, SUP-10), con `Deno.test` y asserts de la std ya usada en el repo.
- **Sin red real:** `HttpClient` falso inyectado por constructor (objeto con `get`/`post`) y `globalThis.fetch` reemplazado por una función que hace fallar el test si se invoca. Fixture wire de respuesta con `resultado[]` de varios planes, derivado de la estructura de `APIS/MercantilAndina/cotizar-palio.json` pero con **valores sintéticos** (ADR-010: `DNI "00000000-TEST"`, `patente "AA000TEST"`); no se copian datos reales del productor ni del vehículo del fixture.
- Casos mínimos (Jira): (1) éxito: un elemento por plan, `estimado: false`, `proveedorId` correcto; (2) falla: un cliente que lanza en cada etapa produce un único elemento `prima: 0`, `estimado: true`, con `error` y sin relanzar; (3) cache de token: dos `cotizar` seguidos con token vigente hacen un solo `POST /credenciales/v2/`; token vencido o a ≤60 s pide uno nuevo.
- Casos adicionales derivados de la spec: el body enviado a `/cotizaciones/v2/auto` (capturado en el fake) coincide con el mapeo; `error` nunca contiene la URL base, el token, la clave ni el DNI/patente; variable faltante degrada sin lanzar; variables válidas leídas en runtime (los tests fijan y limpian `Deno.env`).
- Orquestador y handler (adicionales a Jira, SUP-10): con ACLs falsas, un rechazo no rompe a las demás, una ACL que ignora la señal no extiende la respuesta más allá de ~4 s (temporizadores falsos), el array queda aplanado, `400` para body inválido y ya no existe el `501`. Para ello `handleCotizar` acepta dependencias inyectables opcionales con composición real por defecto.
- Verificación estática: `deno check` de `prov_mercantil_andina.ts` y de `handler.ts` (Jira ERP-241 y subtarea ERP-254). No hay `deno.json` en `supabase/functions/` ni en el repo; el alcance de `deno check`/`deno test` y la resolución de imports quedan para el plan.

## 5. Reglas de negocio

| # | Regla | Origen |
|---|---|---|
| RN-1 | Mercantil Andina se integra como ACL por proveedor; las demás compañías de Automotor siguen mock hasta integrarlas. | ADR-014, ADR-015 |
| RN-2 | Cotización de aseguradora real: `estimado: false`. Stub, mock o degradación: `estimado: true`. | ADR-012, ADR-015 |
| RN-3 | Un proveedor puede devolver varios planes; el hub devuelve un array plano y el front agrupa por `proveedorId`. | ADR-015, CU-18 SUP_4 |
| RN-4 | La consulta es en paralelo, el timeout es global (4 s) y una comparación parcial es válida; una compañía lenta no congela al PAS. | ADR-004, ADR-009, CU-18 RN_2, RN_3 |
| RN-5 | DNI, fecha de nacimiento y patente nunca se loguean ni aparecen en `error`; los fixtures son sintéticos. | ADR-010 |
| RN-6 | Una respuesta con moneda distinta de ARS degrada con `error`, sin conversión. | ADR-010 |
| RN-7 | Cero código compartido entre ACLs; `toProveedorRequest` y `toCanonical` privados. | ADR-014, Jira ERP-241 |
| RN-8 | El servicio de dominio no conoce `SupabaseClient` ni SQL. | ADR-011, ADR-001 |
| RN-9 | Las consultas a las compañías ocurren recién tras validar los campos obligatorios. | CU-17 RN_8 |
| RN-10 | Consultar y comparar cotizaciones no se audita como acción del PAS. | CU-17 RN_10, CU-18 RN_13 |

## 6. Casos borde y manejo de errores

| Situación | Comportamiento esperado |
|---|---|
| Datos vacíos | Body vacío o JSON inválido → `400`; `resultado` vacío o ausente → un elemento de error (SUP-7). |
| Datos inválidos | Forma inválida → `400 SOLICITUD_INVALIDA` sin consultar a ningún proveedor (CU-17 6a.2). Ramo ≠ AU o sin `vehiculo` → elemento de error de Mercantil. |
| Usuario sin permiso | Según PA-9 (`401` sin token válido). Hoy no hay control. |
| Falla de servicio externo | Un elemento `prima: 0`, `estimado: true`, `error` seguro por proveedor; el resto de la respuesta se conserva (ADR-002, ADR-004). |
| Timeout global | Los proveedores que no respondieron en 4 s aportan un elemento «sin respuesta del proveedor»; los que ya respondieron se conservan. |
| Token vencido o `401` | Renovación por vencimiento (≤60 s); ante `401` inesperado, PA-11. |
| Variable de entorno faltante | Mercantil degrada a «proveedor no disponible»; los mocks y el resto de la respuesta siguen funcionando; el arranque no falla. |
| Vehículo o localidad inexistente en Mercantil | Elemento de error específico, sin relanzar. |
| Moneda distinta de ARS | Elemento de error (RN-6); hoy el wire no trae moneda (SUP-2). |
| Doble envío / acción repetida | Cada `POST /cotizar` es independiente y sin efectos persistentes en v1; repetirlo vuelve a consultar y reutiliza el token cacheado. |
| Body mayor a 64 KB | `400`, medido sobre los bytes leídos. |

## 7. Criterios de aceptación verificables

ERP-241 (ACL):
- [ ] CA-1: `deno check supabase/functions/cotizar/acl/mappers/prov_mercantil_andina.ts` compila sin errores.
- [ ] CA-2: `ProvMercantilAndinaACL implements IProveedorACL` y `cotizar(solicitud, signal)` devuelve `Promise<CotizacionCanonica[]>`.
- [ ] CA-3: con token vigente, dos llamadas consecutivas a `cotizar` hacen un único `POST /credenciales/v2/` (test con `HttpClient` falso).
- [ ] CA-4: el token se renueva cuando está vencido o faltan 60 s o menos para su vencimiento (test con reloj controlado), y no antes.
- [ ] CA-5: las credenciales y la configuración se leen con `Deno.env.get` dentro de `cotizar`; importar el módulo sin variables definidas no lanza; con una variable obligatoria faltante `cotizar` devuelve un elemento de error sin lanzar.
- [ ] CA-6: el ACL recibe `HttpClient` por constructor y no invoca `fetch` ni crea clientes propios.
- [ ] CA-7: dado un `resultado[]` de N planes, `cotizar` devuelve exactamente N elementos, cada uno con `proveedorId: "prov_mercantil_andina"` y `estimado: false`.
- [ ] CA-8: si falla cualquier etapa (token, localidad, vehículo, cotizar, mapeo), `cotizar` devuelve un único elemento con `prima: 0`, `estimado: true` y `error` definido, y no relanza.
- [ ] CA-9: `error` nunca contiene la URL base, un path del proveedor, el token, la clave de suscripción, usuario/contraseña ni DNI/patente/fecha de nacimiento (ADR-010).
- [ ] CA-10: `toProveedorRequest` y `toCanonical` no están exportados y el archivo no importa ningún otro archivo de `acl/mappers/`.
- [ ] CA-11: el body enviado a `POST /cotizaciones/v2/auto` incluye los campos de la tabla de mapeo (sujeto a PA-1, PA-2) y se envía con `Authorization: Bearer` y `content-type: application/json`.
- [ ] CA-12: `prima`, `cobertura`, `vigenciaDesde` y `vigenciaHasta` se mapean según lo resuelto en PA-3, PA-4 y PA-5 (criterio a completar al resolver las preguntas).

ERP-242 (handler y cableado):
- [ ] CA-13: `POST /cotizar` con body válido devuelve `200` y un array JSON de `CotizacionCanonica[]` plano.
- [ ] CA-14: el `501 NOT_IMPLEMENTED` no existe en el flujo normal (el código `NOT_IMPLEMENTED` desaparece de `handler.ts`).
- [ ] CA-15: el orquestador recibe el ACL real de Mercantil y los ACL mock de Sancor, Zurich y Allianz; la respuesta incluye elementos de `prov_sancor_seguros`, `prov_zurich` y `prov_allianz` con `estimado: true`.
- [ ] CA-16: si un proveedor rechaza, la respuesta conserva los elementos de los demás y agrega un único elemento de error con el `proveedorId` correcto, `estimado: true` y mensaje seguro (`Promise.allSettled`, nunca `Promise.all`).
- [ ] CA-17: una ACL que ignora la `AbortSignal` no hace que la respuesta supere ~4 s (`AbortController` global); los que respondieron antes se conservan.
- [ ] CA-18: body inválido responde `400` con `{ "error": { "code": "SOLICITUD_INVALIDA" } }` sin invocar al servicio ni al orquestador.
- [ ] CA-19: ni `handler.ts` ni `servicio.ts` importan ni instancian `SupabaseClient`; `ServicioCotizacion` se construye solo con un repository (stub).
- [ ] CA-20: `deno check supabase/functions/cotizar/handler.ts` compila sin errores (subtarea ERP-254).

ERP-243 (tests):
- [ ] CA-21: existe `prov_mercantil_andina.test.ts` bajo `supabase/functions/cotizar/acl/mappers/` con los casos de éxito, falla y cache de token.
- [ ] CA-22: `deno test` del archivo pasa sin errores y sin ninguna llamada de red real (un `fetch` real hace fallar el test).

ERP-244 (variables):
- [ ] CA-23: las variables obligatorias de §4.4 figuran configuradas por nombre en el despliegue de Edge Functions (verificación por nombres, sin exponer valores).
- [ ] CA-24: con las variables configuradas, el ACL las lee en runtime y no devuelve el error de configuración.
- [ ] CA-25: ningún archivo versionado contiene credenciales, claves de suscripción ni tokens reales (depende de PA-8).

### Trazabilidad

| CA | Criterio de Jira | ADR / CU |
|---|---|---|
| CA-1 | ERP-241: «compila con `deno check`» | ADR-014 |
| CA-2 | ERP-241: «Implementa `IProveedorACL.cotizar(...): Promise<CotizacionCanonica[]>`» | ADR-015 |
| CA-3, CA-4 | ERP-241: «cachea en memoria del isolate (~1 hora)»; «renueva solo cuando vence o faltan 60 s»; ERP-243: test de cache | ADR-009 (estado volátil) |
| CA-5 | ERP-241: credenciales por `Deno.env.get`; ERP-244: «lee los valores en runtime (no falla por variable faltante)» | ADR-014 |
| CA-6 | ERP-241: «Usa `HttpClient` inyectado por constructor (Circuit Breaker por proveedor)» | ADR-002, ADR-014 |
| CA-7 | ERP-241: «Mapea cada elemento de `resultado[]`… `estimado: false`»; ERP-243: test de éxito | ADR-012, ADR-015 |
| CA-8 | ERP-241: «Si un paso falla, devuelve un solo elemento… no relanza»; ERP-243: test de falla | ADR-015 |
| CA-9 | (no está en Jira) | ADR-010 |
| CA-10 | ERP-241: «No importa ni comparte código con otros ACLs»; «`toProveedorRequest` y `toCanonical` privados» | ADR-014 |
| CA-11, CA-12 | ERP-241: notas abiertas (CP, `uso`, `vigenciaHasta`) | CU-17 RN_5-RN_7; CU-18 RN_6, RN_12 |
| CA-13 | ERP-242: «`POST /cotizar` con body canónico válido devuelve `200`…» | ADR-005 |
| CA-14 | ERP-242: «El `501` queda eliminado del flujo normal» | ADR-005 |
| CA-15 | ERP-242: «El `Orquestador` recibe al menos un ACL real… y los ACLs mockeados» | ADR-015 |
| CA-16 | ERP-242: «Respuesta parcial… `Promise.allSettled`» | ADR-002, ADR-004, ADR-015 |
| CA-17 | ERP-242: «Timeout global de 4 s (`AbortController`)» | ADR-009 |
| CA-18 | ERP-242: «valida la entrada según ADR-007… 400 `SOLICITUD_INVALIDA`» | ADR-007 |
| CA-19 | ERP-242: «No se instancia `SupabaseClient`… (ADR-011)» | ADR-011 |
| CA-20 | ERP-242, subtarea ERP-254 | — |
| CA-21, CA-22 | ERP-243: archivo de tests, los tres casos, «Pasa `deno test`» | — |
| CA-23, CA-24 | ERP-244: «Están configuradas en el despliegue…»; «El ACL lee los valores en runtime» | — |
| CA-25 | ERP-244: «Ninguna credencial está hardcodeada en el repositorio» | guía spec-driven, regla 8 |

## 8. Decisiones descartadas

| Alternativa | Por qué no |
|---|---|
| Dejar Mercantil en `front/src/lib/mercantil/` | Viola ADR-002/ADR-004; el front no habla con APIs de compañías (ADR-014, opción 1). |
| Mega-adaptador compartido entre aseguradoras | Acopla y viola «cero código compartido entre ACLs» (ADR-002 opción 3; ADR-014 opción 3). |
| Un único `CotizacionCanonica` por proveedor | No permite mostrar varios planes (ADR-015 opción 1). |
| Que el front reciba todos los planes y filtre | El canónico es la fuente de verdad (ADR-015 opción 3). |
| Inyectar `SupabaseClient` en el servicio | Rompe ADR-001/ADR-011. |
| Persistir el token en base de datos o KV | No está en ADR/Jira; ADR-009 deja el estado en memoria del isolate. |
| Convertir USD a ARS automáticamente | Sin fuente de tipo de cambio autorizada (ADR-010). |
| Leer la configuración al importar el módulo (código actual) | Un faltante tira toda la función, incluidos los mocks (B-6). |

## 9. Supuestos

- [ ] SUP-1: Si `GET /vehiculos/v1/` devuelve varios resultados, se usa el primero (comportamiento del código actual, `prov_mercantil_andina.ts:148`); `q` se arma como «marca modelo». → *confirmado por: ___*
- [ ] SUP-2: El wire de Mercantil no informa moneda y se asume ARS (no hay campo en `cotizar-palio.json`). → *confirmado por: ___*
- [ ] SUP-3: Las constantes `periodo 1`, `cuotas 1`, `pago.tipo_pago "C"`, `ajuste_suma 0`, `iva 5`, `desglose true`, `rastreo 0`, `gnc false` salen del README del front, del fixture y de `SUBSCRIPCIONES.md:37`; el significado de `iva: 5` no está documentado en el repo. → *confirmado por: ___*
- [ ] SUP-4: Los defaults de comisión y bonificación (10) de Jira ERP-244 son los valores de negocio vigentes. Es una regla de comisión de seguros: validar con quien conoce el dominio (CU-19, CU-20). → *confirmado por: ___*
- [ ] SUP-5: `expires_in` por defecto 3600 s si falta; renovación con una única promesa compartida por isolate y sin cachear fallos (propuesta de diseño, no está en Jira). → *confirmado por: ___*
- [ ] SUP-6: El catálogo de textos de `error` de §4.4 es adecuado para mostrar al PAS (UX copy; CU-18 SUP_5 sobre cuánto del motivo se muestra). → *confirmado por: ___*
- [ ] SUP-7: `resultado` ausente o vacío se trata como falla del proveedor (un elemento de error). → *confirmado por: ___*
- [ ] SUP-8: Los datos del conductor no se envían a Mercantil en `POST /cotizaciones/v2/auto` porque el request documentado no tiene campos para ellos (CU-17 RN_1 habla de propagar el documento a las consultas; no hay campo en el wire visto). → *confirmado por: ___*
- [ ] SUP-9: Composición por request en el handler, con registry de CB y caché de token a nivel de módulo; el orquestador recibe pares `{ proveedorId, acl }` (o el ACL expone `proveedorId`) para poder identificar al proveedor que rechazó, en vez de `constructor.name`. Esto agrega un dato a la interfaz o al constructor del orquestador, que ADR-015 no menciona. → *confirmado por: ___*
- [ ] SUP-10: Los tests adicionales de orquestador y handler (con dependencias inyectables) y el nombre `.test.ts` son parte del alcance aunque Jira solo exige los tests del ACL. → *confirmado por: ___*
- [ ] SUP-11: El campo `advertencia` y los demás campos no mapeados del wire se ignoran en v1. → *confirmado por: ___*
- [ ] SUP-12: Un request de ramo distinto de AU o sin `vehiculo` genera un elemento de error de Mercantil con `estimado: true` (hoy el código usa `estimado: false`; ADR-015 pide `true` en degradación). → *confirmado por: ___*
- [ ] SUP-13: Con el CB en esqueleto (`isOpen()` siempre `false`, ADR-003/ADR-009) «Circuit Breaker por proveedor» en v1 significa solo registry por proveedor y logs estructurados, sin corte de tráfico. → *confirmado por: ___*

## 10. Preguntas abiertas

- [ ] PA-1: **Localidad.** `SolicitudCotizacion` no trae código postal y Mercantil exige `localidad.codigo_postal` e `id`. CU-17 captura el CP (RN_6, 4 dígitos). ¿Se agrega `codigoPostal` al canónico y el ACL resuelve `id` con `GET /generales/v1/localidades?q=<CP>`? ¿Qué hacer si el CP devuelve varias localidades? ¿Cómo se valida? (Hoy el código usa una localidad por defecto desde variables, que Jira no contempla.) → *respuesta / quién decide: ___*
- [ ] PA-2: **Datos del riesgo.** CU-17 captura uso, GNC, 0 km y suma asegurada; el canónico no los trae y Jira deja `uso` fijo en 1. ¿Se amplía `SolicitudCotizacion` (contrato que consume el front, ADR-007/008) y con qué mapeo (`particular`→1, `comercial`→2 según prompt 06)? ¿Qué rangos y formatos de CU-17 (RN_2, RN_5, RN_7) valida el handler? → *respuesta / quién decide: ___*
- [ ] PA-3: **Qué es `prima` y su periodicidad.** `desglose.total.premio` (con impuestos, igual a `costo`) o `desglose.total.prima` (neta); el prompt 06 cita `prema`, inexistente. CU-18 RN_6 pide precio «por mes» con prima, recargos e impuestos; con `cuotas: 1` y `periodo: 1` no se sabe qué período cubre el premio. → *respuesta / quién decide: ___*
- [ ] PA-4: **Vigencias.** ¿`vigenciaDesde/Hasta` representan la vigencia de la póliza o de la oferta (caducidad, CU-18 SUP_6)? ¿Cuál es la unidad de `periodo` para calcular `vigenciaHasta`? ¿`fecha_cotizacion` es la fuente de `vigenciaDesde`? → *respuesta / quién decide: ___*
- [ ] PA-5: **Cobertura.** El wire no recibe `coberturaDeseada` y devuelve todos los planes (A, B, B0, B1, B3, M BASICA, M PLUS en el fixture). ¿Se filtran por `coberturaDeseada` o se devuelven todos (ADR-015)? ¿Cómo se normaliza el nombre común de CU-18 RN_12 (qué `cobertura` va en el canónico)? → *respuesta / quién decide: ___*
- [ ] PA-6: **Estados de tarjeta y errores del proveedor.** CU-18 distingue «No disponible», «Sin respuesta» y «No cotiza» (con motivo); `CotizacionCanonica` solo tiene `error?: string`. ¿Se agrega un código de estado al canónico (cambia un contrato estable, ADR-008)? ¿Cómo se trata `resultado[i].error` no vacío (¿`estimado`?, ¿se muestra su texto, CU-18 SUP_5?)? → *respuesta / quién decide: ___*
- [ ] PA-7: **Nombres de variables.** Jira ERP-244 usa `MERCANTIL_SUBSCRIPTION_KEY` y no lista `client_id` ni `grant_type`; ADR-014 y el código usan `MERCANTIL_API_KEY` y `MERCANTIL_CLIENT_ID` (más `MERCANTIL_GRANT_TYPE`). ¿Se adopta el nombre de Jira y se agregan `MERCANTIL_CLIENT_ID`/`MERCANTIL_GRANT_TYPE` a ERP-244, y se actualiza ADR-014? → *respuesta / quién decide: ___*
- [ ] PA-8: **Credenciales ya versionadas.** El repo contiene credenciales, clave de suscripción y JWT del entorno de pruebas (ver §4.4). ¿Se rotan, se purgan los archivos y quién lo hace antes de mergear? ¿Entra en ERP-244 o es tarea aparte? → *respuesta / quién decide: ___*
- [ ] PA-9: **Autenticación y CORS.** ¿La validación JWT de ADR-006 entra en ERP-242 o es prerrequisito para desplegar? ¿Solo rol PAS? ¿Cómo obtiene y envía el token el front? ¿Desde dónde se permite el origen (variable de entorno, ADR-005)? Sin esto, el endpoint no debería exponerse fuera de desarrollo. → *respuesta / quién decide: ___*
- [ ] PA-10: **Mocks de las demás compañías.** No existen en el repo (Jira dice «existentes»; ADR-005 nombra `sancor.ts`/`stub.ts`, el prompt 06 `prov_*.ts`). ¿Los crea ERP-242 (con los nombres `prov_sancor_seguros`, `prov_zurich`, `prov_allianz`) o hay otra rama en curso? ¿Se incluye La Segunda en la lista (CU-18 RN_1 la nombra; ERP-242 no)? → *respuesta / quién decide: ___*
- [ ] PA-11: **Token rechazado a mitad de camino.** El cliente del front invalida el caché y reintenta una vez ante `401` (`client.ts:217-241`); `HttpClient` del hub no expone el status del error. ¿Se reintenta una vez en el ACL (y se agrega `status` al error de `HttpClient`)? → *respuesta / quién decide: ___*
- [ ] PA-12: **Entornos y titularidad.** ¿Qué entorno de Mercantil usa cada ambiente (local, staging, producción)? ¿A nombre de quién está la credencial y quién la rota? CU-17 registra que es una credencial única asociada a un PAS o administrativo. → *respuesta / quién decide: ___*
- [ ] PA-13: **Póliza vigente (CU-17 6.a/6.b).** ¿Cómo informa Mercantil que no cotiza porque el vehículo tiene póliza vigente de otro PAS (código de error en `resultado[].error`, status HTTP)? Hace falta para el mensaje «El vehículo posee pólizas vigentes». → *respuesta / quién decide: ___*
- [ ] PA-14: **Presupuesto de 4 s.** Token, vehículo (y localidad) y cotizar son llamadas secuenciales dentro del timeout global; en un cold start el token suma una llamada más. ADR-004 dice «4 s por aseguradora» y ADR-009 «global al fan-out»: ¿se acepta el global y se mide antes de ajustar? → *respuesta / quién decide: ___*

## 11. Historial de cambios

| Fecha | Cambio | Motivo | PR |
|---|---|---|---|
| 2026-11-26 | Versión inicial (borrador) | Diseño para ERP-241, 242, 243 y 244 | |
