-- Apply after schema.sql on disposable database.
CREATE TABLE patrimony.incident_event(
 tenant_id uuid NOT NULL, id uuid NOT NULL, incident_id uuid NOT NULL,
 state text NOT NULL CHECK(state IN ('OPEN','REPRODUCED','DIAGNOSED','FIXED','QUALIFIED','CLOSED','REOPENED')),
 occurred_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,id), FOREIGN KEY(tenant_id,incident_id) REFERENCES patrimony.incident(tenant_id,id));
CREATE TABLE patrimony.qualification(
 tenant_id uuid NOT NULL,id uuid NOT NULL, resolution_id uuid NOT NULL,
 artifact_digest text NOT NULL CHECK(artifact_digest ~ '^[0-9a-f]{64}$'),
 pv_digest text NOT NULL CHECK(pv_digest ~ '^[0-9a-f]{64}$'),
 verdict text NOT NULL CHECK(verdict IN ('GO','NO_GO')),
 PRIMARY KEY(tenant_id,id), FOREIGN KEY(tenant_id,resolution_id) REFERENCES patrimony.resolution(tenant_id,id));
CREATE TABLE patrimony.contribution_candidate(
 tenant_id uuid NOT NULL,id uuid NOT NULL,incident_id uuid NOT NULL,policy_version integer NOT NULL,
 state text NOT NULL DEFAULT 'PRIVATE' CHECK(state IN ('PRIVATE','CANDIDATE','REJECTED','AUTHORIZED','REVOKED')),
 sanitized_digest text CHECK(sanitized_digest ~ '^[0-9a-f]{64}$'),
 review_ref text,
 PRIMARY KEY(tenant_id,id), FOREIGN KEY(tenant_id,incident_id) REFERENCES patrimony.incident(tenant_id,id),
 FOREIGN KEY(tenant_id,policy_version) REFERENCES patrimony.contribution_policy(tenant_id,version),
 CHECK(state <> 'AUTHORIZED' OR (sanitized_digest IS NOT NULL AND review_ref IS NOT NULL)));
DO $$ DECLARE t text; BEGIN
FOREACH t IN ARRAY ARRAY['incident_event','qualification','contribution_candidate'] LOOP
EXECUTE format('ALTER TABLE patrimony.%I ENABLE ROW LEVEL SECURITY',t);
EXECUTE format('ALTER TABLE patrimony.%I FORCE ROW LEVEL SECURITY',t);
EXECUTE format('CREATE POLICY tenant_scope ON patrimony.%I USING (tenant_id = nullif(current_setting(''app.tenant_id'',true),'''')::uuid) WITH CHECK (tenant_id = nullif(current_setting(''app.tenant_id'',true),'''')::uuid)',t);
END LOOP; END $$;
-- No transfer mechanism or publisher schema. State constraints are not authorization.
