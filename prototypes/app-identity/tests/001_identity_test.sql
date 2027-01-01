-- Run only in disposable PostgreSQL after 001–005 as a privileged test fixture role.
-- Does not establish tenant security. All fixture changes rolled back.
BEGIN;
DO $$
DECLARE a uuid; s uuid:=gen_random_uuid(); t uuid:=gen_random_uuid(); actor uuid:=gen_random_uuid(); v bigint;
BEGIN
 INSERT INTO app_identity.application(technical_key) VALUES('test_'||replace(gen_random_uuid()::text,'-','')) RETURNING app_id INTO a;
 INSERT INTO app_identity.application_scope VALUES(a,s,'global'),(a,t,'tenant');
 INSERT INTO app_identity.branding_version(app_id,scope_id,version,display_name) VALUES(a,s,1,'Original'),(a,s,2,'Renamed'),(a,t,1,'Tenant brand');
 BEGIN
 UPDATE app_identity.application SET technical_key='changed' WHERE app_id=a;
 RAISE EXCEPTION 'FAIL immutable key';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
 UPDATE app_identity.branding_version SET display_name='changed' WHERE app_id=a AND scope_id=s;
 RAISE EXCEPTION 'FAIL immutable branding';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
 INSERT INTO app_identity.branding_version(app_id,scope_id,version,display_name) VALUES(a,gen_random_uuid(),1,'Unknown scope');
 RAISE EXCEPTION 'FAIL unknown scope';
 EXCEPTION WHEN foreign_key_violation THEN NULL; END;
 v:=app_identity.activate_branding(a,s,NULL,1,actor);
 IF v IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'FAIL initial activation'; END IF;
 v:=app_identity.activate_branding(a,s,1,2,actor);
 IF v IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'FAIL rename'; END IF;
 BEGIN
 PERFORM app_identity.activate_branding(a,s,1,2,actor);
 RAISE EXCEPTION 'FAIL stale activation';
 EXCEPTION WHEN serialization_failure THEN NULL; END;
 v:=app_identity.rollback_branding(a,s,2,1,actor);
 IF v IS DISTINCT FROM 3 THEN RAISE EXCEPTION 'FAIL rollback version'; END IF;
 IF (SELECT display_name FROM app_identity.branding_version WHERE app_id=a AND scope_id=s AND version=3) IS DISTINCT FROM 'Original' THEN RAISE EXCEPTION 'FAIL rollback content'; END IF;
 IF (SELECT display_name FROM app_identity.branding_version WHERE app_id=a AND scope_id=t AND version=1) IS DISTINCT FROM 'Tenant brand' THEN RAISE EXCEPTION 'FAIL other scope changed'; END IF;
 IF (SELECT count(*) FROM app_identity.audit_event WHERE app_id=a AND scope_id=s) <> 4 THEN RAISE EXCEPTION 'FAIL audit count'; END IF;
END $$;
ROLLBACK;
-- Pending: actual non-bypass role tests, concurrent sessions, audit failure,
-- previously published source enforcement, direct write prevention, Citadel adapter.
