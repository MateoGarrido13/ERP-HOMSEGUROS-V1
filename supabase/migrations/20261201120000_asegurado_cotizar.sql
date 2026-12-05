-- ERP-89 (flujo Cotizar, spec ERP-87-89, seccion 4.3): cambios en `asegurado`
-- para listar y buscar clientes del PAS y garantizar un documento por productor.
--
-- ORDEN (una sola transaccion: si algo falla, no queda nada aplicado)
--   1. Columnas nuevas: telefono, comentarios, activa, localidad.
--   2. Normalizacion de numero_documento, solo en las filas que cambian
--      (DNI y CUIT: solo digitos; los demas tipos: btrim + mayusculas).
--   3. Auditoria de duplicados por (id_productor, tipo, numero normalizado):
--      si hay, aborta con la lista de ids. Nunca borra ni fusiona.
--   4. CHECK de formato (NOT VALID y luego VALIDATE) y UNIQUE por productor.
--   5. Politica de lectura para el rol authenticated (auth.uid()) y permisos,
--      y cierre de la vista `cliente` (security_invoker, sin acceso a anon).
--
-- ANTES DE APLICAR en cada entorno, correr (solo lectura) la misma auditoria:
--   SELECT id_productor, tipo_documento_sigla,
--          CASE WHEN tipo_documento_sigla IN ('DNI','CUIT')
--               THEN regexp_replace(numero_documento, '[^0-9]', '', 'g')
--               ELSE upper(btrim(numero_documento)) END AS doc,
--          array_agg(id ORDER BY id) AS ids
--   FROM asegurado GROUP BY 1, 2, 3 HAVING count(*) > 1;
-- y la de formato (filas que no cumplirian el CHECK una vez normalizadas):
--   SELECT id, tipo_documento_sigla, length(numero_documento) AS largo
--   FROM asegurado
--   WHERE NOT (CASE tipo_documento_sigla
--       WHEN 'DNI' THEN regexp_replace(numero_documento, '[^0-9]', '', 'g') ~ '^[0-9]{7,8}$'
--       WHEN 'CUIT' THEN regexp_replace(numero_documento, '[^0-9]', '', 'g') ~ '^[0-9]{11}$'
--       ELSE upper(btrim(numero_documento)) <> '' END);
--
-- REVERSIBILIDAD
--   ALTER TABLE asegurado DROP CONSTRAINT uk_asegurado_documento_productor;
--   ALTER TABLE asegurado DROP CONSTRAINT chk_asegurado_documento_formato;
--   DROP POLICY asegurado_select_propio ON asegurado;
--   ALTER TABLE asegurado DROP COLUMN telefono, DROP COLUMN comentarios,
--       DROP COLUMN activa, DROP COLUMN localidad;
--   (y restaurar los GRANT originales a anon/authenticated si hiciera falta).
--   LA NORMALIZACION NO ES REVERSIBLE: los DROP no devuelven el formato
--   original de numero_documento. No se hace respaldo (base de desarrollo, sin
--   datos que proteger, decision del 2026-12-01). Si alguna vez corre contra
--   una base con datos reales, hacer ANTES un volcado de `asegurado`
--   (por ejemplo: pg_dump --table=public.asegurado).
--   La vista cliente se revierte con ALTER VIEW public.cliente RESET
--   (security_invoker) y volviendo a conceder los permisos que tenia.
--
-- LOCKS
--   Al correr todo en una sola transaccion, cada ALTER TABLE retiene ACCESS
--   EXCLUSIVE sobre asegurado hasta el COMMIT: bloquea lecturas y escrituras,
--   incluidas las de la vista cliente y de avisos_del_productor(), durante
--   toda la migracion. NOT VALID + VALIDATE no reduce ese bloqueo aca (el
--   ahorro de ese truco solo existe con transacciones separadas). El UNIQUE
--   construye su indice sin CONCURRENTLY (no entra en una transaccion). Es
--   aceptable en desarrollo y con tabla chica; si corre con trafico, aplicarla
--   en una ventana de mantenimiento.
--
-- Esta migracion NO cambia ids ni toca aviso, lead ni poliza. Las politicas
-- asegurado_select y asegurado_escritura no se modifican.

-- Una sola transaccion: Supabase aplica cada archivo de migracion dentro de
-- una (por eso no lleva BEGIN/COMMIT propios, igual que las demas migraciones).

-- 1. Columnas nuevas. `activa` se agrega con DEFAULT TRUE (las filas
--    existentes ya estan en la cartera, PA-2) y luego el default pasa a FALSE
--    (un cliente nuevo nace inactivo, CU-14): ambos pasos son solo metadata,
--    sin UPDATE y sin disparar trg_asegurado_updated_at.
ALTER TABLE asegurado
    ADD COLUMN telefono VARCHAR(32) NULL,
    ADD COLUMN comentarios TEXT NULL,
    ADD COLUMN activa BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN localidad VARCHAR(255) NULL;

ALTER TABLE asegurado ALTER COLUMN activa SET DEFAULT FALSE;

-- 2. Normalizacion del documento (solo filas que cambian, para no alterar
--    updated_at de las demas). Irreversible y sin respaldo: ver arriba.
DO $$
DECLARE
    v_cambiadas INTEGER;
    v_raras INTEGER;
BEGIN
    -- Solo conteo (sin documentos): DNI/CUIT con algo mas que digitos, '.', '-' y espacio.
    SELECT count(*) INTO v_raras
    FROM asegurado
    WHERE tipo_documento_sigla IN ('DNI', 'CUIT') AND numero_documento ~ '[^0-9. -]';

    UPDATE asegurado
    SET numero_documento = CASE WHEN tipo_documento_sigla IN ('DNI', 'CUIT')
                                THEN regexp_replace(numero_documento, '[^0-9]', '', 'g')
                                ELSE upper(btrim(numero_documento)) END
    WHERE numero_documento IS DISTINCT FROM
          CASE WHEN tipo_documento_sigla IN ('DNI', 'CUIT')
               THEN regexp_replace(numero_documento, '[^0-9]', '', 'g')
               ELSE upper(btrim(numero_documento)) END;
    GET DIAGNOSTICS v_cambiadas = ROW_COUNT;
    RAISE NOTICE 'asegurado: % filas con numero_documento normalizado (% de DNI/CUIT con caracteres distintos de digitos, punto, guion y espacio)',
        v_cambiadas, v_raras;
END $$;

-- 3. Auditoria de duplicados (ya con el documento normalizado). Si hay,
--    aborta: resolverlos es manual (poliza y aviso apuntan a asegurado.id).
DO $$
DECLARE
    v_detalle TEXT;
BEGIN
    SELECT string_agg(
        format('productor %s, %s %s: ids %s', id_productor, tipo_documento_sigla,
               numero_documento, ids), E'\n' ORDER BY id_productor, tipo_documento_sigla, numero_documento)
    INTO v_detalle
    FROM (
        SELECT id_productor, tipo_documento_sigla, numero_documento,
               string_agg(id::text, ', ' ORDER BY id) AS ids
        FROM asegurado
        GROUP BY id_productor, tipo_documento_sigla, numero_documento
        HAVING count(*) > 1
    ) d;

    IF v_detalle IS NOT NULL THEN
        RAISE EXCEPTION E'asegurado: documentos duplicados dentro del mismo productor; resolver a mano antes de migrar:\n%', v_detalle;
    END IF;
END $$;

-- 4a. Auditoria de formato (ya normalizado): si alguna fila no cumpliria el
--     CHECK, aborta listando ids, tipo y largo (sin imprimir documentos).
DO $$
DECLARE
    v_detalle TEXT;
BEGIN
    SELECT string_agg(format('id %s (%s, largo %s)', id, tipo_documento_sigla, length(numero_documento)),
                      E'\n' ORDER BY id)
    INTO v_detalle
    FROM asegurado
    WHERE NOT (CASE tipo_documento_sigla
                   WHEN 'DNI' THEN numero_documento ~ '^[0-9]{7,8}$'
                   WHEN 'CUIT' THEN numero_documento ~ '^[0-9]{11}$'
                   ELSE numero_documento <> '' AND numero_documento = upper(btrim(numero_documento))
               END);

    IF v_detalle IS NOT NULL THEN
        RAISE EXCEPTION E'asegurado: filas que no cumplen el formato del documento; corregir a mano antes de migrar:\n%', v_detalle;
    END IF;
END $$;

-- 4b. Formato del documento y unicidad por productor. El CHECK se crea
--    NOT VALID y se valida despues de normalizar. Los tipos distintos de DNI
--    y CUIT no llevan formato de digitos (el pasaporte es alfanumerico), pero
--    deben ser no vacios, recortados y en mayusculas.
ALTER TABLE asegurado
    ADD CONSTRAINT chk_asegurado_documento_formato CHECK (
        CASE tipo_documento_sigla
            WHEN 'DNI' THEN numero_documento ~ '^[0-9]{7,8}$'
            WHEN 'CUIT' THEN numero_documento ~ '^[0-9]{11}$'
            ELSE numero_documento <> '' AND numero_documento = upper(btrim(numero_documento))
        END
    ) NOT VALID;

ALTER TABLE asegurado VALIDATE CONSTRAINT chk_asegurado_documento_formato;

ALTER TABLE asegurado
    ADD CONSTRAINT uk_asegurado_documento_productor
    UNIQUE (id_productor, tipo_documento_sigla, numero_documento);

-- 5. Lectura para el PAS con sesion de Supabase Auth (productor.id =
--    auth.uid()), igual que aviso_select_propio. asegurado_select sigue
--    atada a SET LOCAL app.* y no se toca. Solo lectura: se quitan los
--    privilegios de escritura y todo acceso a anon. La tabla conserva FORCE
--    ROW LEVEL SECURITY.
CREATE POLICY asegurado_select_propio ON asegurado
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = id_productor);

REVOKE ALL ON asegurado FROM anon, authenticated;
GRANT SELECT ON asegurado TO authenticated;

-- La vista `cliente` (de postgres, sin security_invoker) ignoraba el RLS de
-- asegurado y mostraba todos los clientes a anon y authenticated. Con
-- security_invoker aplica la politica de quien consulta; anon no accede y
-- authenticated solo lee (ve unicamente lo suyo por asegurado_select_propio).
ALTER VIEW public.cliente SET (security_invoker = true);
REVOKE ALL ON public.cliente FROM anon, authenticated;
GRANT SELECT ON public.cliente TO authenticated;
