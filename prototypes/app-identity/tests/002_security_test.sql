-- Disposable PostgreSQL only; execute as superuser after 001–005.
\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE identity_test_reader NOLOGIN NOSUPERUSER NOBYPASSRLS;
GRANT USAGE ON SCHEMA app_identity TO identity_test_reader;
GRANT SELECT ON app_identity.branding_version, app_identity.active_branding, app_identity.application_scope, app_identity.audit_event TO identity_test_reader;
INSERT INTO app_identity.application(app_id,technical_key) VALUES('10000000-0000-4000-8000-000000000001','security_fixture');
INSERT INTO app_identity.application_scope VALUES('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','tenant');
INSERT INTO app_identity.branding_version(app_id,scope_id,version,display_name) VALUES('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',1,'Private');
INSERT INTO app_identity.alias(namespace,alias_key,app_id) VALUES('test','old-name','10000000-0000-4000-8000-000000000001');
DO $$ BEGIN
 BEGIN
 UPDATE app_identity.alias SET alias_key='new-name' WHERE namespace='test' AND alias_key='old-name';
 RAISE EXCEPTION 'FAIL alias mutation';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
 DELETE FROM app_identity.alias WHERE namespace='test' AND alias_key='old-name';
 RAISE EXCEPTION 'FAIL alias deletion';
 EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
SELECT app_identity.activate_branding('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',NULL,1,'30000000-0000-4000-8000-000000000001');
DO $ BEGIN
 IF NOT EXISTS(SELECT 1 FROM app_identity.active_branding) OR NOT EXISTS(SELECT 1 FROM app_identity.audit_event) THEN RAISE EXCEPTION 'FAIL fixture population'; END IF;
END $;
SET LOCAL ROLE identity_test_reader;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM app_identity.branding_version) THEN RAISE EXCEPTION 'FAIL branding default deny'; END IF;
 IF EXISTS(SELECT 1 FROM app_identity.application_scope) THEN RAISE EXCEPTION 'FAIL scope default deny'; END IF;
 IF EXISTS(SELECT 1 FROM app_identity.active_branding) THEN RAISE EXCEPTION 'FAIL active default deny'; END IF;
 IF EXISTS(SELECT 1 FROM app_identity.audit_event) THEN RAISE EXCEPTION 'FAIL audit default deny'; END IF;
 BEGIN
 INSERT INTO app_identity.branding_version(app_id,scope_id,version,display_name) VALUES('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',2,'Unauthorized');
 RAISE EXCEPTION 'FAIL unauthorized write';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 IF has_function_privilege(current_user,'app_identity.activate_branding(uuid,uuid,bigint,bigint,uuid)','EXECUTE') THEN RAISE EXCEPTION 'FAIL activation privilege'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
-- Active branding and audit fixtures populated before role switch. Positive tenant access, concurrency, audit failure,
-- unpublished rollback and trusted adapter remain pending.
