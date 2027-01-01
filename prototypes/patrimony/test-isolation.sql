-- Run with psql -v ON_ERROR_STOP=1 in disposable DB after schema.sql, as admin.
BEGIN;
CREATE ROLE patrimony_test NOLOGIN NOBYPASSRLS;
GRANT USAGE ON SCHEMA patrimony TO patrimony_test;
GRANT SELECT,INSERT ON ALL TABLES IN SCHEMA patrimony TO patrimony_test;
INSERT INTO patrimony.tenant VALUES ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
INSERT INTO patrimony.incident VALUES ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','synthetic');
SET LOCAL ROLE patrimony_test;
SELECT set_config('app.tenant_id','00000000-0000-0000-0000-000000000001',true);
DO $$ BEGIN
IF EXISTS(SELECT 1 FROM patrimony.incident) THEN RAISE EXCEPTION 'cross tenant read'; END IF;
BEGIN
INSERT INTO patrimony.incident VALUES ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004','forbidden');
RAISE EXCEPTION 'cross tenant write accepted';
EXCEPTION WHEN insufficient_privilege THEN NULL; END;
BEGIN
INSERT INTO patrimony.resolution VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000003','synthetic','ref');
RAISE EXCEPTION 'cross tenant reference accepted';
EXCEPTION WHEN foreign_key_violation THEN NULL; END;
END $$;
SELECT set_config('app.tenant_id','',true);
DO $$ BEGIN IF EXISTS(SELECT 1 FROM patrimony.tenant) THEN RAISE EXCEPTION 'missing context allowed'; END IF; END $$;
ROLLBACK;
