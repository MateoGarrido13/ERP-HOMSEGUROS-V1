## SUBSCRIPCIONES MercantilAndina

**api-cartera-v1** — subscription key/secret: `MERCANTIL_CARTERA_SUBSCRIPTION_KEY` / `MERCANTIL_CARTERA_SUBSCRIPTION_SECRET` in local `.env` (not committed).

**api-cotiza-auto-v2** (vehículos, cotizar auto, `generales/v1/localidades`; Login puede usar esta PK o la de cartera) — `MERCANTIL_SUBSCRIPTION_KEY` in `.env`.

Postman entorno **API-MERCANTIL-DEV**: `api.key` = variable de entorno Postman (no un literal). **`api.token`** = solo el JWT (sin `Bearer`), renovar con request **Login** cada ~1 h. Header Cotizar: `Authorization: Bearer {{api.token}}`. Si ves **401 TokenInvalido**: entorno activo, correr Login de nuevo, y que Authorization del request sea **No Auth** (no duplicar Bearer).

**Ambiente de prueba:** usuario y clave van en `MERCANTIL_USERNAME` / `MERCANTIL_PASSWORD` (`.env`). No versionar JWT ni refresh tokens.

**ACCESS TOKEN:** no se guarda en el repo. Obtenerlo con `POST /credenciales/v2/`.


**Cotización de prueba (productor OTAÑO MORENO 83645, credenciales en `.env`)**

Cliente: Mateo Garrido – IVA: CF → en API `iva: 5`
CP: 7000 – Localidad: TANDIL – Provincia: Buenos Aires – **`localidad.id`: 20512** (campo `inder` en `GET generales/v1/localidades?q=TANDIL`, PK cotiza-auto)
Vehículo: AUTO – Fiat Palio 1.4 3p Fire Elx (nafta) – Año: 2007 – GNC: no – Uso: PARTICULAR (`uso: 1`) – Rastreo: no (`rastreo: 0`)
**infoauto: 170499** (`GET vehiculos/v1/?q=PALIO 1.4 FIRE ELX&anio=2007&tipo=AUTO`)
Respuesta guardada: `cotizar-palio.json` (Mercantil id 598004327)

**Caso 2 – Volkswagen Gol GL 1.6 MI 5 PUERTAS (nafta) – Año 1998 – patente CIQ464**
Misma localidad TANDIL `20512` / CP 7000 – GNC no – uso particular – rastreo no
**infoauto: 460145** (`GET vehiculos/v1/?q=GOL GL 1.6 MI&anio=1998&tipo=AUTO`)
Respuesta guardada: `cotizar-gol.json` (Mercantil id 598004330, 5 planes, suma $5.027.000)
Comisión: 10 – Bonificación: 10 (válido en esquema UOP 02 del productor)
Cuotas deseadas: 12 – débito automático → en **cotizar** usar `periodo: 1`, `cuotas: 1`, `pago.tipo_pago: "C"` (con el usuario de `.env` + 83645, 12 cuotas devuelve **MCA204**). **DEBITO** + canal va en **emisión**, no en cotización.

Ejemplo body **POST** `/cotizaciones/v2/auto` (probado **201**, cotización id ej. 598004324):

```json
{
  "localidad": { "codigo_postal": 7000, "id": 20512 },
  "vehiculo": {
    "infoauto": 170499,
    "anio": 2007,
    "uso": 1,
    "gnc": false,
    "rastreo": 0
  },
  "comision": 10,
  "bonificacion": 10,
  "periodo": 1,
  "cuotas": 1,
  "pago": { "tipo_pago": "C" },
  "ajuste_suma": 0,
  "iva": 5,
  "desglose": true,
  "productor": { "id": 83645 }
}
```