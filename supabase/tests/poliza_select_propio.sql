-- Prueba reproducible de supabase/migrations/20261205120000_poliza_select_propio.sql
-- (ERP-321). Requiere la migracion aplicada (supabase migration up). Corre en una
-- transaccion que termina en ROLLBACK: no deja nada.
--   docker exec -i supabase_db_ERP-HOMSEGUROS-V1 psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/poliza_select_propio.sql
BEGIN;

INSERT INTO auth.users (instance_id,id,aud,role,email,is_sso_user,is_anonymous)
VALUES ('00000000-0000-0000-0000-000000000000','f1111111-1111-4111-8111-111111111111','authenticated','authenticated','pol.c@test.local',false,false),
       ('00000000-0000-0000-0000-000000000000','f2222222-2222-4222-8222-222222222222','authenticated','authenticated','pol.d@test.local',false,false);
INSERT INTO public.usuario (id,email,nombre,apellido,dni,telefono,rol,organizacion,estado)
VALUES ('f1111111-1111-4111-8111-111111111111','pol.c@test.local','C','Pas',81,'111','pas','X','activo'),
       ('f2222222-2222-4222-8222-222222222222','pol.d@test.local','D','Pas',82,'222','pas','X','activo');
INSERT INTO public.productor (id,matricula_ssn)
VALUES ('f1111111-1111-4111-8111-111111111111','99971'),
       ('f2222222-2222-4222-8222-222222222222','99972');
INSERT INTO public.aseguradora (id,codigo,nombre) OVERRIDING SYSTEM VALUE VALUES (920001,'TEST-POL','Aseguradora de prueba');
INSERT INTO public.asegurado (id,id_productor,nombre,apellido,email,tipo_documento_sigla,numero_documento)
OVERRIDING SYSTEM VALUE
VALUES (920001,'f1111111-1111-4111-8111-111111111111','Ana','Alvarez','p1@x.com','DNI','40222111'),
       (920002,'f2222222-2222-4222-8222-222222222222','Dario','Duarte','p2@x.com','DNI','40222111');
INSERT INTO public.poliza (id,numero_poliza,id_aseguradora,id_asegurado,tipo,valor_poliza,fecha_inicio,fecha_fin,fecha_prox_pago,cuotas)
OVERRIDING SYSTEM VALUE
VALUES (920001,'POL-C-1',920001,920001,'AU',1000,current_date,current_date+365,current_date+30,1),
       (920002,'POL-C-2',920001,920001,'HO',1000,current_date,current_date+365,current_date+30,1),
       (920003,'POL-D-1',920001,920002,'AU',1000,current_date,current_date+365,current_date+30,1);

\echo '--- (a) PAS C lee exactamente sus 2 polizas y ninguna de D: esperado OK'
SELECT set_config('request.jwt.claims', json_build_object('sub','f1111111-1111-4111-8111-111111111111','role','authenticated')::text, true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_ids INT[];
BEGIN
  SELECT array_agg(id ORDER BY id) INTO v_ids FROM public.poliza WHERE id IN (920001,920002,920003);
  IF v_ids IS DISTINCT FROM ARRAY[920001,920002] THEN RAISE EXCEPTION 'FALLA (a): ids %', v_ids; END IF;
  RAISE NOTICE 'OK (a)';
END $$;
RESET ROLE;

\echo '--- (b) PAS D lee solo la suya (920003), no las de C'
SELECT set_config('request.jwt.claims', json_build_object('sub','f2222222-2222-4222-8222-222222222222','role','authenticated')::text, true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_ids INT[];
BEGIN
  SELECT array_agg(id ORDER BY id) INTO v_ids FROM public.poliza WHERE id IN (920001,920002,920003);
  IF v_ids IS DISTINCT FROM ARRAY[920003] THEN RAISE EXCEPTION 'FALLA (b): ids %', v_ids; END IF;
  RAISE NOTICE 'OK (b)';
END $$;
RESET ROLE;

\echo '--- (c) authenticated sin sub en el JWT: esperado 0 polizas'
SELECT set_config('request.jwt.claims', json_build_object('role','authenticated')::text, true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_n INT;
BEGIN
  SELECT count(*) INTO v_n FROM public.poliza WHERE id IN (920001,920002,920003);
  IF v_n <> 0 THEN RAISE EXCEPTION 'FALLA (c): % filas', v_n; END IF;
  RAISE NOTICE 'OK (c)';
END $$;
RESET ROLE;

\echo '--- (d) anon: no lee ninguna poliza (0 filas, o permission denied por poliza_select, que ya existia)'
SELECT set_config('request.jwt.claims', json_build_object('role','anon')::text, true);
SET LOCAL ROLE anon;
DO $$
DECLARE v_n INT;
BEGIN
  SELECT count(*) INTO v_n FROM public.poliza WHERE id IN (920001,920002,920003);
  IF v_n <> 0 THEN RAISE EXCEPTION 'FALLA (d): % filas', v_n; END IF;
  RAISE NOTICE 'OK (d)';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'OK (d): permission denied';
END $$;
RESET ROLE;

\echo '--- (e) la politica no da escritura: PAS C no puede modificar ni borrar su poliza'
SELECT set_config('request.jwt.claims', json_build_object('sub','f1111111-1111-4111-8111-111111111111','role','authenticated')::text, true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_n INT;
BEGIN
  UPDATE public.poliza SET cuotas = 99 WHERE id = 920001;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n <> 0 THEN RAISE EXCEPTION 'FALLA (e): UPDATE afecto % filas', v_n; END IF;
  DELETE FROM public.poliza WHERE id = 920001;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n <> 0 THEN RAISE EXCEPTION 'FALLA (e): DELETE afecto % filas', v_n; END IF;
  RAISE NOTICE 'OK (e)';
END $$;
RESET ROLE;

\echo '--- (f) la politica existe, es SELECT y solo para authenticated; poliza_select y poliza_escritura siguen'
DO $$
DECLARE r RECORD;
BEGIN
  SELECT cmd, roles INTO r FROM pg_policies WHERE tablename = 'poliza' AND policyname = 'poliza_select_propio';
  IF r.cmd <> 'SELECT' OR r.roles <> ARRAY['authenticated']::name[] THEN RAISE EXCEPTION 'FALLA (f): % %', r.cmd, r.roles; END IF;
  IF (SELECT count(*) FROM pg_policies WHERE tablename = 'poliza' AND policyname IN ('poliza_select','poliza_escritura')) <> 2 THEN
    RAISE EXCEPTION 'FALLA (f): faltan politicas existentes';
  END IF;
  RAISE NOTICE 'OK (f)';
END $$;

ROLLBACK;
