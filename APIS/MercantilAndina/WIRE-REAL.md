# Contrato real de la API de Mercantil Andina (cotizar auto)

| | |
|---|---|
| **Ticket** | ERP-327 |
| **Medido** | 2026-12-08, contra `apidev.mercantilandina.com.ar` (entorno de desarrollo), con curl y con el script `e2e_mercantil.ts` (PR #65) |
| **Alcance** | Las cuatro llamadas que usa el ACL: token, localidad, vehículo y cotizar |

Este documento describe lo que la API devolvió de verdad, no lo que dice la spec. Las credenciales salen de variables de entorno y no se anotan acá. Los valores de ejemplo son de un auto de prueba (Palio 2007, Tandil), sin datos de personas.

## Headers comunes

- `Ocp-Apim-Subscription-Key: <MERCANTIL_SUBSCRIPTION_KEY>` en todas las llamadas.
- `Authorization: Bearer <access_token>` en todas menos el token.

## 1. Token

`POST /credenciales/v2/`, `Content-Type: application/x-www-form-urlencoded`, campos `client_id`, `username`, `password`, `grant_type=password`.

Respuesta `200`:

```json
{ "access_token": "<jwt>", "expires_in": 3600, "refresh_expires_in": 43200,
  "refresh_token": "<jwt>", "token_type": "Bearer", "scope": "profile email" }
```

El token dura 3600 s.

## 2. Localidad

`GET /generales/v1/localidades?q=<texto>`. Busca **por nombre**. `q=7000` devuelve vacío. `q=TANDIL` devuelve:

```json
{ "datos": [
    { "inder": 20512, "codigoPostal": 7000, "nombre": "TANDIL", "nombreCorto": "TANDIL",
      "provincia": "B A", "nombreProvincia": "BUENOS AIRES", "estado": "A", "separador": "-" },
    { "inder": 104198, "codigoPostal": 4198, "nombre": "EL TANDIL", "nombreProvincia": "SALTA", "estado": "A" } ],
  "cantidad": 2 }
```

La búsqueda es por coincidencia parcial: un nombre puede traer localidades de otras provincias. Para elegir hay que filtrar por `codigoPostal` (y, si hace falta, por provincia). El campo que se usa después es `inder`, que en el request de cotizar se llama `localidad.id`.

Comportamiento de la búsqueda, medido el 2026-12-08 (cantidad de resultados por `q`):

| `q` | Resultados | Qué muestra |
|---|---|---|
| `tandil` y `Tandil` | 2 y 2 | Ignora mayúsculas |
| `BAHIA BLANCA` | 3 | Dos localidades con el mismo nombre y CP 8000, y una con CP 3749 |
| `Bahía Blanca` | 0 | **No ignora tildes** |
| `CORDOBA` / `Córdoba` | 8 / 0 | Idem; con 8 resultados de CP distintos |
| `NUÑEZ` / `NUNEZ` | 6 / 0 | **La Ñ se conserva**: sin Ñ no encuentra |
| `VILLA MARIA` / `Villa María` | 11 / 0 | Idem; 11 localidades de distintas provincias |
| `rosario` | 44 | Coincidencia parcial: incluye «ROSARIO DE LERMA», «ROSARIO DE LA FRONTERA», etc. |

Consecuencias para quien consume la API:

- Hay que mandar el nombre en mayúsculas y **sin tildes** (la Ñ se mantiene).
- La lista casi nunca tiene un solo resultado: se filtra por `codigoPostal`.
- Aun filtrando por CP puede quedar más de una localidad con el mismo nombre y CP (`BAHIA BLANCA`, 8000, dos `inder` distintos). No se averiguó cuál corresponde; el ACL toma la primera y lo registra.
- La localidad cambia la prima. Mismo auto (Palio 2007), plan `A`: 34.440,92 en Tandil (7000) y 25.377,24 en Bahía Blanca (8000). El código postal solo no alcanza para cotizar.

## 3. Vehículo

`GET /vehiculos/v1/?q=<marca modelo>&anio=<año>&tipo=AUTO`. Con `q=FIAT PALIO 1.4 FIRE ELX&anio=2007`:

```json
{ "datos": [
    { "codigo": 386311, "nombre": "FIAT PALIO 1.4 5P FIRE ELX TOP II", "propulsion": 1, "infoauto": 170502 },
    { "codigo": 386711, "nombre": "FIAT PALIO 1.4 3P FIRE ELX", "propulsion": 1, "infoauto": 170499 } ],
  "cantidad": 2, "total": 2 }
```

Una búsqueda por marca y modelo devuelve **varias versiones** del mismo auto (3P y 5P). Sin otro dato, el ACL toma la primera (`infoauto` 170502, la 5P) y deja el registro, pero puede no ser la que tiene la persona. El camino sin ambigüedad es que quien llama ya conozca el `infoauto` (el ACL lo acepta en `vehiculo.infoauto` y no busca). Hoy el decodificador de patente del front no lo devuelve.

## 4. Cotizar

`POST /cotizaciones/v2/auto`, `Content-Type: application/json`. Request que funcionó:

```json
{ "localidad": { "codigo_postal": 7000, "id": 20512 },
  "vehiculo": { "infoauto": 170499, "anio": 2007, "uso": 1, "gnc": false, "rastreo": 0 },
  "comision": 10, "bonificacion": 10, "periodo": 1, "cuotas": 1,
  "pago": { "tipo_pago": "C" }, "ajuste_suma": 0, "iva": 5, "desglose": true,
  "productor": { "id": "<MERCANTIL_PRODUCTOR_ID>" } }
```

Respuesta `201`. Claves de primer nivel: `id`, `rama`, `localidad`, `vehiculo` (con `valor`), `suma_asegurada`, `iva`, `periodo`, `cuotas`, `comision`, `bonificacion`, `productor`, `cantidad`, `resultado`, `guardar`, `advertencia`, `fecha_cotizacion`, `pago`.

`resultado` trae un elemento por plan. Con este auto devolvió 7: `A`, `B`, `B0`, `B1`, `B3`, `M BASICA` y `M PLUS`, todos con `error: ""`. Un plan:

```json
{ "numero": 0, "producto": "A", "texto": "A - RESPONSABILIDAD CIVIL LIMITADA",
  "costo": 34440.92, "cantidad_cuotas": 1, "codigo_producto": 800, "franquicia": 0,
  "desglose": { "total": { "prima": 19616.21, "iva": 5818.66, "sellados": 332.49, "premio": 34440.92,
                           "gasto_produccion": 2942.43, "gasto_explotacion": 5149.26 },
                "cuotas": [ { "premio": 34440.92, "cuota": 1 } ] },
  "error": "", "adicional": { "granizo": false } }
```

(Se recortaron campos de impuestos que valen cero o no se usan.) El importe a mostrar está en `desglose.total.premio` y coincide con `costo`. La fecha viene en `fecha_cotizacion` (`2026-12-08T00:00Z`) y no hay vigencia hasta.

Dos cosas del response que importan:

- `guardar: true`: la API **registra cada cotización** en Mercantil (dos llamadas dieron los ids 598010048 y 598010049). Probar contra la API no es gratis ni neutro.
- `advertencia` viene vacía en este caso. No se probó qué devuelve cuando hay una póliza vigente de otro PAS.

## Productos y claves

La API se divide en productos, cada uno con su propia suscripción y `Ocp-Apim-Subscription-Key`. Para cotizar auto alcanza con `api-cotiza-auto-v2` (vehículos, localidades, cotizar). Cartera, clientes y pólizas son de `api-cartera-v1`. El login (`/credenciales/v2/`) acepta la key de cualquiera de los dos. Fuente: `SUBSCRIPCIONES.md` y la guía en PDF. La colección Postman (`mercantil_postman_collection`) lista el resto de los endpoints; no se probaron.

Rutas de vehículo que existen además de la búsqueda por texto (de la colección, sin probar): `GET /vehiculos/v1/marcas`, `/vehiculos/v1/marcas/{marca}/{anio}`, `/vehiculos/v1/marcas/{marca}/{anio}/{modelo}`, `/vehiculos/v1/infoauto/{codigo}` y `/vehiculos/v1/{codigo}/valores`. La búsqueda por texto acepta `offset` y `limit`.

## Tiempos medidos (mismo día, desde una conexión doméstica)

| Llamada | Tiempos |
|---|---|
| Token | 1,9 s y 7,9 s |
| Localidad | 0,4 s a 1,5 s |
| Vehículo | 0,5 s |
| Cotizar | 12,0 s y 11,1 s |

La cotización sola tarda unos 11 a 12 s. El total de la cadena en serie fue de 14 a 22 s. Con el ACL corregido (localidad y vehículo en paralelo, token pedido en frío en cada corrida) la cadena completa tardó 16,2 s (Tandil) y 14,8 s (Bahía Blanca), medido con `e2e_mercantil.ts` del PR #65. Con el timeout global de 4 s (ADR-009) el ACL no puede devolver planes con esta API. Esto es medido en una muestra chica (dos corridas), pero la diferencia con 4 s es de un factor tres o más.

## Diferencias con el ACL anterior (`prov_mercantil_andina.ts` en `main` hasta el PR #65)

Las filas describen el ACL **antes** de la corrección de ERP-327 (PR #65), que las resuelve.

| Tema | ACL actual | API real |
|---|---|---|
| Listas de localidad y vehículo | espera un array | `{ "datos": [...], "cantidad": n }` |
| Campos de localidad | `id`, `codigo_postal` | `inder`, `codigoPostal` |
| Búsqueda de localidad | `q=<CP>` | `q=<nombre>`; con CP devuelve vacío |
| Versión de vehículo | toma la primera | hay varias versiones por modelo |
| Timeout | 4 s para toda la cadena | solo cotizar tarda 11 a 12 s |
| Tipo `ResultadoPlan` | `desglose.total.prema` | el campo se llama `prima` (el mapper usa `premio`, que sí existe) |
| Vigencia | `fecha_cotizacion` + 1 mes | no hay vigencia en la respuesta; el mes es un supuesto |
| Nombre de localidad | no se mandaba | mayúsculas, sin tildes, Ñ conservada |
| Resultados de localidad | tomaba el primero | hay que filtrar por `codigoPostal`; puede haber duplicados con el mismo CP |

## Qué no se probó

- Errores de la API: token inválido, vehículo inexistente, plan con `error` distinto de vacío, respuesta con `advertencia`.
- Otros usos (comercial), GNC, 0 km o `periodo` distinto de 1.
- Qué localidad corresponde cuando hay duplicados con el mismo nombre y CP.
- Si el orden de los resultados de localidades o de vehículos es estable entre llamadas.
- Comportamiento bajo carga o con la API en horario pico.
- El entorno de producción.
