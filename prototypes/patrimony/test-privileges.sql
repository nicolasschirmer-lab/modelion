-- Run as admin in disposable DB after 001 (schema.sql) through 007.
BEGIN;
INSERT INTO patrimony.tenant(id) VALUES ('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002');
INSERT INTO patrimony.contribution_policy(tenant_id,version,authorized,contract_ref) VALUES ('10000000-0000-0000-0000-000000000001',1,true,'synthetic');
SET LOCAL ROLE patrimony_executor;
SELECT set_config('app.tenant_id','10000000-0000-0000-0000-000000000001',true);
DO $$ BEGIN
 BEGIN PERFORM 1 FROM patrimony.tenant; RAISE EXCEPTION 'direct read allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE patrimony.contribution_policy SET authorized=false; RAISE EXCEPTION 'direct write allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM patrimony.revoke_contributions('10000000-0000-0000-0000-000000000001'); RAISE EXCEPTION 'internal call allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM patrimony.api_revoke('10000000-0000-0000-0000-000000000002',gen_random_uuid(),'synthetic',repeat('a',64)); RAISE EXCEPTION 'cross tenant allowed'; EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'tenant mismatch' THEN RAISE; END IF; END;
 BEGIN PERFORM patrimony.api_revoke('10000000-0000-0000-0000-000000000001',gen_random_uuid(),'synthetic','invalid'); RAISE EXCEPTION 'invalid digest allowed'; EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
RESET ROLE;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM patrimony.contribution_policy WHERE tenant_id='10000000-0000-0000-0000-000000000001' AND authorized) THEN RAISE EXCEPTION 'rollback failed'; END IF; END $$;
ROLLBACK;
