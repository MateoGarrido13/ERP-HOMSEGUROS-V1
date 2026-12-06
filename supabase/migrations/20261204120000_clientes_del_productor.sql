-- ERP-89 (flujo Cotizar, spec ERP-87-89, secciones 4.3 y 4.4): resumen de la
-- cartera del PAS para "Elegí el cliente" y para el chequeo de documento.
--
-- POR QUE UNA FUNCION: la lista muestra ramo y cantidad de polizas, y la politica
-- poliza_select sigue atada a SET LOCAL app.* (sesion_es_productor()), no a
-- auth.uid(): con una sesion de Supabase Auth devuelve 0 filas. Mismo caso y
-- mismo remedio que avisos_del_productor() (20261125120000_aviso_lead.sql): en
-- vez de ampliar el acceso a poliza, la funcion hace el JOIN con los privilegios
-- del owner y filtra SIEMPRE por auth.uid(). El PAS solo obtiene el resumen de
-- sus clientes: no ve valores, fechas ni cuotas de ninguna poliza.
--
-- Cada fila: un cliente del productor de la sesion. `ramo` es el tipo de su
-- poliza solo si tiene exactamente una; con varias queda NULL y la lista muestra
-- la cantidad (CA-11). Cuenta todas las polizas del cliente, vigentes o no.
--
-- Esta migracion NO cambia tablas, politicas ni permisos existentes: solo agrega
-- una funcion. Reversible con: DROP FUNCTION public.clientes_del_productor();
CREATE FUNCTION clientes_del_productor()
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
SECURITY DEFINER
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
