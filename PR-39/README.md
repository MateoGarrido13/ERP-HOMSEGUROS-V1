# Evidencia del PR #39 (ERP-89, rebanada 4b-2)

Test: `front/e2e/cotizar-cliente-existente.spec.ts` en la rama `erp-89-clientes-supabase`.
Comando: `cd front && npm run e2e` (Supabase local levantado y `front/.env.local`).
Resultado: 12 pasaron (6 en escritorio, 6 en mobile). Datos de prueba `e2e.*`, borrados al terminar.

| Carpeta | Test | Criterio |
|---|---|---|
| `4dec4-n-ramo-localidad-y-cantidad` | cada PAS ve solo sus clientes, con ramo, localidad y cantidad | CA-11, CA-25 |
| `14d10--lo-suyo-y-nada-del-primero` | el otro PAS ve lo suyo y nada del primero | CA-25 |
| `27c98--marca-el-teléfono-faltante` | elegir un cliente carga sus datos y marca el teléfono faltante | CA-14 |
| `c9771-a-y-ofrece-usar-ese-cliente` | un documento que ya tiene el PAS avisa y ofrece usar ese cliente | CA-15 |
| `64dff--otro-PAS-no-avisa-y-avanza` | un documento que solo tiene otro PAS no avisa y avanza | CA-25 |
| `ea8bc-o-es-PAS-no-entra-a-cotizar` | un rol que no es PAS no entra a cotizar | CA-25 |

Cada carpeta tiene `video.webm`, `trace.zip` (`npx playwright show-trace trace.zip`) y la captura final.
Los trace incluyen la contraseña de los usuarios de prueba locales, ya borrados.
