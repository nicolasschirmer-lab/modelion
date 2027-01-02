-- MOD-PAT-03 / ENV-PG-10 follow-up; PostgreSQL 17 disposable database only.
-- Run as recipe administrator AFTER migrations 001–007 with psql -X -v ON_ERROR_STOP=1.
-- This is a proposed test, not a record of successful PostgreSQL execution.
BEGIN;
SET LOCAL statement_timeout = '10s';
SET LOCAL lock_timeout = '3s';

-- Synthetic fixtures: previous/current policy, authorised/private candidates, outbox,
-- and a second tenant whose state must remain unchanged.
INSERT INTO patrimony.tenant(id) VALUES
 ('20000000-0000-0000-0000-000000000001'),
 ('20000000-0000-0000-0000-000000000002');
INSERT INTO patrimony.incident(tenant_id,id,summary) VALUES
 ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000010','synthetic'),
 ('20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000010','synthetic');
INSERT INTO patrimony.contribution_policy(tenant_id,version,authorized,contract_ref) VALUES
 ('20000000-0000-0000-0000-000000000001',1,true,'synthetic-v1'),
 ('20000000-0000-0000-0000-000000000001',2,true,'synthetic-v2'),
 ('20000000-0000-0000-0000-000000000002',1,true,'synthetic-v1');
INSERT INTO patrimony.contribution_candidate(tenant_id,id,incident_id,policy_version,state,sanitized_digest,review_ref) VALUES
 ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000020','20000000-0000-0000-0000-000000000010',1,'AUTHORIZED',repeat('a',64),'synthetic-review'),
 ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000010',2,'AUTHORIZED',repeat('b',64),'synthetic-review'),
 ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000022','20000000-0000-0000-0000-000000000010',2,'PRIVATE',NULL,NULL),
 ('20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000020','20000000-0000-0000-0000-000000000010',1,'AUTHORIZED',repeat('c',64),'synthetic-review');
INSERT INTO patrimony.contribution_outbox(tenant_id,candidate_id,policy_version,status) VALUES
 ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000020',1,'PENDING'),
 ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000021',2,'PENDING'),
 ('20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000020',1,'PENDING');

-- REV-01: no tenant context must fail closed.
SET LOCAL ROLE patrimony_executor;
SELECT set_config('app.tenant_id','',true);
DO $$ BEGIN
 BEGIN
  PERFORM patrimony.api_revoke('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000031','synthetic',repeat('d',64));
  RAISE EXCEPTION 'missing context accepted';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM <> 'tenant mismatch' THEN RAISE; END IF;
 END;
END $$;

-- REV-02: dedicated executor invokes the definer boundary, not internal functions.
SELECT set_config('app.tenant_id','20000000-0000-0000-0000-000000000001',true);
SELECT patrimony.api_revoke('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000030','synthetic-actor',repeat('e',64));
RESET ROLE;

-- Postconditions observed by the recipe administrator, not granted to the executor.
DO $$ DECLARE a constant uuid := '20000000-0000-0000-0000-000000000001';
 b constant uuid := '20000000-0000-0000-0000-000000000002';
BEGIN
 IF (SELECT count(*) FROM patrimony.contribution_policy WHERE tenant_id=a AND NOT authorized) <> 2 THEN RAISE EXCEPTION 'REV-02 policies'; END IF;
 IF (SELECT count(*) FROM patrimony.contribution_candidate WHERE tenant_id=a AND state='REVOKED') <> 2 THEN RAISE EXCEPTION 'REV-02 candidates'; END IF;
 IF NOT EXISTS(SELECT 1 FROM patrimony.contribution_candidate WHERE tenant_id=a AND id='20000000-0000-0000-0000-000000000022' AND state='PRIVATE') THEN RAISE EXCEPTION 'REV-02 private candidate changed'; END IF;
 IF (SELECT count(*) FROM patrimony.contribution_outbox WHERE tenant_id=a AND status='CANCELLED') <> 2 THEN RAISE EXCEPTION 'REV-02 outbox'; END IF;
 IF (SELECT count(*) FROM patrimony.policy_decision WHERE tenant_id=a) <> 1 OR NOT EXISTS(
  SELECT 1 FROM patrimony.policy_decision WHERE tenant_id=a AND id='20000000-0000-0000-0000-000000000030' AND policy_version=2
  AND decision='REVOKED' AND actor_ref='synthetic-actor' AND evidence_digest=repeat('e',64)
 ) THEN RAISE EXCEPTION 'REV-02 ledger'; END IF;
 IF NOT EXISTS(SELECT 1 FROM patrimony.contribution_policy WHERE tenant_id=b AND version=1 AND authorized)
 OR NOT EXISTS(SELECT 1 FROM patrimony.contribution_candidate WHERE tenant_id=b AND state='AUTHORIZED')
 OR NOT EXISTS(SELECT 1 FROM patrimony.contribution_outbox WHERE tenant_id=b AND status='PENDING')
 OR EXISTS(SELECT 1 FROM patrimony.policy_decision WHERE tenant_id=b) THEN RAISE EXCEPTION 'REV-03 other tenant changed'; END IF;
END $$;

-- REV-04: current contract rejects duplicate event ID; it does not claim idempotent success.
-- Deliberately change actor/digest so an overwrite would be detectable.
SET LOCAL ROLE patrimony_executor;
DO $$ BEGIN
 BEGIN
  PERFORM patrimony.api_revoke('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000030','different-actor',repeat('f',64));
  RAISE EXCEPTION 'duplicate accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF (SELECT count(*) FROM patrimony.policy_decision WHERE tenant_id='20000000-0000-0000-0000-000000000001') <> 1
 OR NOT EXISTS(SELECT 1 FROM patrimony.policy_decision WHERE tenant_id='20000000-0000-0000-0000-000000000001'
 AND id='20000000-0000-0000-0000-000000000030' AND actor_ref='synthetic-actor' AND evidence_digest=repeat('e',64))
 THEN RAISE EXCEPTION 'REV-04 replay modified ledger'; END IF;
END $$;
ROLLBACK;

-- REV-05: synthetic fixture cleanup must be observable.
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM patrimony.tenant WHERE id IN ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002'))
 THEN RAISE EXCEPTION 'REV-05 residual fixtures'; END IF;
END $$;
