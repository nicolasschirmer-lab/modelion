-- Prototype append-only decision ledger, apply after 003.
CREATE TABLE patrimony.policy_decision (
 tenant_id uuid NOT NULL, id uuid NOT NULL, policy_version integer NOT NULL,
 decision text NOT NULL CHECK(decision IN ('GRANTED','REVOKED','REJECTED')),
 actor_ref text NOT NULL CHECK(length(trim(actor_ref))>0),
 evidence_digest text NOT NULL CHECK(evidence_digest ~ '^[0-9a-f]{64}$'),
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(tenant_id,id),
 FOREIGN KEY(tenant_id,policy_version) REFERENCES patrimony.contribution_policy(tenant_id,version));
ALTER TABLE patrimony.policy_decision ENABLE ROW LEVEL SECURITY;
ALTER TABLE patrimony.policy_decision FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON patrimony.policy_decision USING (tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid) WITH CHECK (tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);
CREATE FUNCTION patrimony.reject_ledger_mutation() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'append-only ledger' USING ERRCODE='55000'; END $$;
CREATE TRIGGER policy_decision_immutable BEFORE UPDATE OR DELETE ON patrimony.policy_decision FOR EACH ROW EXECUTE FUNCTION patrimony.reject_ledger_mutation();
CREATE TRIGGER policy_decision_no_truncate BEFORE TRUNCATE ON patrimony.policy_decision FOR EACH STATEMENT EXECUTE FUNCTION patrimony.reject_ledger_mutation();
REVOKE ALL ON patrimony.policy_decision FROM PUBLIC;
-- Owner/admin can bypass protections; external signed evidence required.
