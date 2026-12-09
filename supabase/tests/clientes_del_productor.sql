-- Prueba reproducible de supabase/migrations/20261204120000_clientes_del_productor.sql
-- (ERP-89, spec ERP-87-89 secciones 4.3 y 4.4). Requiere la migracion aplicada
-- (supabase migration up) y la de asegurado_cotizar. Todo corre en una transaccion
-- que termina en ROLLBACK: no deja nada.
--   docker exec -i supabase_db_ERP-HOMSEGUROS-V1 psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/clientes_del_productor.sql
-- Cada caso imprime su resultado esperado con \echo y falla (EXCEPTION) si no se cumple.
BEGIN;

INSERT INTO auth.users (instance_id,id,aud,role,email,is_sso_user,is_anonymous)
VALUES ('00000000-0000-0000-0000-000000000000','e8888888-8888-4888-8888-888888888888','authenticated','authenticated','pas.c@test.local',false,false),
       ('00000000-0000-0000-0000-000000000000','e9999999-9999-4999-8999-999999999999','authenticated','authenticated','pas.d@test.local',false,false),
       ('00000000-0000-0000-0000-000000000000','eaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','authenticated','authenticated','pas.e@test.local',false,false);
INSERT INTO public.usuario (id,email,nombre,apellido,dni,telefono,rol,organizacion,estado)
VALUES ('e8888888-8888-4888-8888-888888888888','pas.c@test.local','C','Pas',71,'111','pas','X','activo'),
       ('e9999999-9999-4999-8999-999999999999','pas.d@test.local','D','Pas',72,'222','pas','X','activo'),
       ('eaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','pas.e@test.local','E','Pas',73,'333','pas','X','activo');
INSERT INTO public.productor (id,matricula_ssn)
VALUES ('e8888888-8888-4888-8888-888888888888','99983'),
       ('e9999999-9999-4999-8999-999999999999','99984'),
       ('eaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','99985');
INSERT INTO public.aseguradora (id,codigo,nombre) OVERRIDING SYSTEM VALUE VALUES (910001,'TEST-CLI','Aseguradora de prueba');

-- C: sin polizas (con localidad), con una poliza HO (sin localidad) y con dos polizas.
-- D: un cliente con el MISMO documento que uno de C. E: sin clientes.
INSERT INTO public.asegurado (id,id_productor,nombre,apellido,email,tipo_documento_sigla,numero_documento,localidad)
OVERRIDING SYSTEM VALUE
VALUES (910001,'e8888888-8888-4888-8888-888888888888','Ana','Alvarez','c1@x.com','DNI','40111222','Rosario'),
       (910002,'e8888888-8888-4888-8888-888888888888','Beto','Benitez','c2@x.com','DNI','40111333',NULL),
       (910003,'e8888888-8888-4888-8888-888888888888','Carla','Cano','c3@x.com','CUIT','30712345678','Cordoba'),
       (910004,'e9999999-9999-4999-8999-999999999999','Dario','Duarte','d1@x.com','DNI','40111222','Salta');
INSERT INTO public.poliza (id,numero_poliza,id_aseguradora,id_asegurado,tipo,valor_poliza,fecha_inicio,fecha_fin,fecha_prox_pago,cuotas)
OVERRIDING SYSTEM VALUE
VALUES (910001,'POL-C-1',910001,910002,'HO',1000,current_date,current_date+365,current_date+30,1),
       (910002,'POL-C-2',910001,910003,'AU',1000,current_date,current_date+365,current_date+30,1),
       (910003,'POL-C-3',910001,910003,'HO',1000,current_date,current_date+365,current_date+30,1),
       (910004,'POL-D-1',910001,910004,'AU',1000,current_date,current_date+365,current_date+30,1);

SELECT set_config('request.jwt.claims', json_build_object('sub','e8888888-8888-4888-8888-888888888888','role','authenticated')::text, true);
SET LOCAL ROLE authenticated;

\echo '--- (a) PAS C ve exactamente sus 3 clientes y ninguno de D: esperado OK'
DO $$
DECLARE v_n INT; v_ids INT[];
BEGIN
  SELECT count(*), array_agg(id ORDER BY id) INTO v_n, v_ids FROM public.clientes_del_productor();
  IF v_n <> 3 OR v_ids <> ARRAY[910001,910002,910003] THEN
    RAISE EXCEPTION 'FALLA (a): ids % (esperado 910001,910002,910003)', v_ids;
  END IF;
  RAISE NOTICE 'OK (a)';
END $$;

\echo '--- (b) ramo y cantidad: sin polizas -> NULL/0, una -> su tipo/1, dos -> NULL/2'
DO $$
DECLARE r RECORD;
BEGIN
  SELECT * INTO r FROM public.clientes_del_productor() WHERE id = 910001;
  IF r.ramo IS NOT NULL OR r.cantidad_polizas <> 0 THEN RAISE EXCEPTION 'FALLA (b) sin polizas: % %', r.ramo, r.cantidad_polizas; END IF;
  SELECT * INTO r FROM public.clientes_del_productor() WHERE id = 910002;
  IF r.ramo <> 'HO' OR r.cantidad_polizas <> 1 THEN RAISE EXCEPTION 'FALLA (b) una poliza: % %', r.ramo, r.cantidad_polizas; END IF;
  SELECT * INTO r FROM public.clientes_del_productor() WHERE id = 910003;
  IF r.ramo IS NOT NULL OR r.cantidad_polizas <> 2 THEN RAISE EXCEPTION 'FALLA (b) dos polizas: % %', r.ramo, r.cantidad_polizas; END IF;
  RAISE NOTICE 'OK (b)';
END $$;

\echo '--- (c) localidad y documento: Rosario/DNI 40111222 para 910001, NULL para 910002'
DO $$
DECLARE r RECORD;
BEGIN
  SELECT * INTO r FROM public.clientes_del_productor() WHERE id = 910001;
  IF r.localidad <> 'Rosario' OR r.tipo_documento_sigla <> 'DNI' OR r.numero_documento <> '40111222' THEN
    RAISE EXCEPTION 'FALLA (c): % % %', r.localidad, r.tipo_documento_sigla, r.numero_documento;
  END IF;
  IF (SELECT localidad FROM public.clientes_del_productor() WHERE id = 910002) IS NOT NULL THEN
    RAISE EXCEPTION 'FALLA (c): 910002 deberia no tener localidad';
  END IF;
  RAISE NOTICE 'OK (c)';
END $$;

\echo '--- (d) orden por apellido: 910001, 910002, 910003'
DO $$
DECLARE v_ids INT[];
BEGIN
  SELECT array_agg(id) INTO v_ids FROM public.clientes_del_productor();
  IF v_ids <> ARRAY[910001,910002,910003] THEN RAISE EXCEPTION 'FALLA (d): orden %', v_ids; END IF;
  RAISE NOTICE 'OK (d)';
END $$;
RESET ROLE;

\echo '--- (e) PAS D ve solo su cliente (mismo documento que uno de C, sin cruce): esperado 1 fila, 910004, Salta'
SELECT set_config('request.jwt.claims', json_build_object('sub','e9999999-9999-4999-8999-999999999999','role','authenticated')::text, true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_n INT; v_id INT; v_loc TEXT;
BEGIN
  SELECT count(*), max(id), max(localidad) INTO v_n, v_id, v_loc FROM public.clientes_del_productor();
  IF v_n <> 1 OR v_id <> 910004 OR v_loc <> 'Salta' THEN RAISE EXCEPTION 'FALLA (e): % % %', v_n, v_id, v_loc; END IF;
  RAISE NOTICE 'OK (e)';
END $$;
RESET ROLE;

\echo '--- (f) PAS E sin clientes: esperado 0 filas'
SELECT set_config('request.jwt.claims', json_build_object('sub','eaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','role','authenticated')::text, true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_n INT;
BEGIN
  SELECT count(*) INTO v_n FROM public.clientes_del_productor();
  IF v_n <> 0 THEN RAISE EXCEPTION 'FALLA (f): % filas', v_n; END IF;
  RAISE NOTICE 'OK (f)';
END $$;
RESET ROLE;

\echo '--- (g) rol authenticated sin sub en el JWT (sin usuario): esperado 0 filas'
SELECT set_config('request.jwt.claims', json_build_object('role','authenticated')::text, true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_n INT;
BEGIN
  SELECT count(*) INTO v_n FROM public.clientes_del_productor();
  IF v_n <> 0 THEN RAISE EXCEPTION 'FALLA (g): % filas', v_n; END IF;
  RAISE NOTICE 'OK (g)';
END $$;
RESET ROLE;

\echo '--- (h) anon no puede ejecutar la funcion: esperado permission denied'
SELECT set_config('request.jwt.claims', json_build_object('role','anon')::text, true);
SET LOCAL ROLE anon;
DO $$
BEGIN
  PERFORM * FROM public.clientes_del_productor();
  RAISE EXCEPTION 'FALLA (h): anon pudo ejecutar la funcion';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'OK (h)';
END $$;
RESET ROLE;

\echo '--- (i) la funcion es SECURITY INVOKER (la RLS protege) con search_path vacio y solo authenticated la ejecuta'
DO $$
DECLARE v_def BOOLEAN; v_cfg TEXT[];
BEGIN
  SELECT prosecdef, proconfig INTO v_def, v_cfg FROM pg_proc WHERE proname = 'clientes_del_productor';
  IF v_def OR NOT ('search_path=""' = ANY(v_cfg)) THEN RAISE EXCEPTION 'FALLA (i): secdef=% config=%', v_def, v_cfg; END IF;
  IF has_function_privilege('anon', 'public.clientes_del_productor()', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.clientes_del_productor()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALLA (i): permisos de ejecucion incorrectos';
  END IF;
  RAISE NOTICE 'OK (i)';
END $$;

ROLLBACK;
