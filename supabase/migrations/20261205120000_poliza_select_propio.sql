-- ERP-321 (relacionada con ERP-89): el productor con sesion de Supabase Auth lee
-- las polizas de sus propios clientes, sin pasar por las variables app.*.
--
-- POR QUE: poliza_select depende de sesion_es_productor() y current_productor_id(),
-- que leen SET LOCAL app.* del sistema de acceso viejo. Con una sesion de Supabase
-- Auth devuelven falso/NULL y la tabla se lee vacia. asegurado ya tiene su
-- equivalente (asegurado_select_propio, 20261201120000_asegurado_cotizar.sql);
-- poliza no lo tenia. Por eso clientes_del_productor() (20261204120000) tuvo que ser
-- SECURITY DEFINER, con el filtro por auth.uid() escrito a mano como unico
-- aislamiento entre productores.
--
-- QUE HACE:
--  1. Agrega poliza_select_propio: SELECT para authenticated, solo las polizas cuyo
--     asegurado pertenece a auth.uid(). Es ADITIVA: las politicas existentes
--     (poliza_select, poliza_escritura) no se tocan y las politicas permisivas se
--     combinan con OR. No agrega acceso a escritura ni a anon.
--  2. Reemplaza clientes_del_productor() por la misma consulta con SECURITY
--     INVOKER: ahora la RLS de asegurado y de poliza es la proteccion, y el WHERE por
--     auth.uid() queda como segunda capa. Mismo contrato (columnas, orden, permisos).
--
-- Reversible con:
--   DROP POLICY poliza_select_propio ON poliza;
--   y volver a crear clientes_del_productor() como SECURITY DEFINER con
--   20261204120000_clientes_del_productor.sql (que ya no devolveria polizas sin
--   la politica, ver ese archivo).
CREATE POLICY poliza_select_propio ON poliza
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM asegurado a
            WHERE a.id = poliza.id_asegurado
              AND a.id_productor = (SELECT auth.uid())
        )
    );

CREATE OR REPLACE FUNCTION clientes_del_productor()
RETURNS TABLE (
    id INTEGER,
    nombre VARCHAR,
    apellido VARCHAR,
    tipo_documento_sigla VARCHAR,
    numero_documento VARCHAR,
    localidad VARCHAR,
    ramo TEXT,
    cantidad_polizas INTEGER
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT a.id,
           a.nombre::varchar,
           a.apellido::varchar,
           a.tipo_documento_sigla::varchar,
           a.numero_documento::varchar,
           a.localidad::varchar,
           CASE WHEN count(p.id) = 1 THEN max(p.tipo)::text END,
           count(p.id)::integer
    FROM public.asegurado a
    LEFT JOIN public.poliza p ON p.id_asegurado = a.id
    WHERE a.id_productor = (SELECT auth.uid())
    GROUP BY a.id
    ORDER BY a.apellido, a.nombre, a.id
$$;

REVOKE ALL ON FUNCTION clientes_del_productor() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION clientes_del_productor() TO authenticated;
