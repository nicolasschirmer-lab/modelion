-- Prototype PostgreSQL, disposable database only.
CREATE SCHEMA patrimony;
CREATE TABLE patrimony.tenant(id uuid PRIMARY KEY);
CREATE TABLE patrimony.incident(tenant_id uuid NOT NULL REFERENCES patrimony.tenant(id), id uuid NOT NULL, summary text NOT NULL, PRIMARY KEY(tenant_id,id));
CREATE TABLE patrimony.evidence(tenant_id uuid NOT NULL, id uuid NOT NULL, incident_id uuid NOT NULL, digest text NOT NULL CHECK(digest ~ '^[0-9a-f]{64}$'), PRIMARY KEY(tenant_id,id), FOREIGN KEY(tenant_id,incident_id) REFERENCES patrimony.incident(tenant_id,id));
CREATE TABLE patrimony.resolution(tenant_id uuid NOT NULL, id uuid NOT NULL, incident_id uuid NOT NULL, diagnosis text NOT NULL, fix_ref text NOT NULL, PRIMARY KEY(tenant_id,id), FOREIGN KEY(tenant_id,incident_id) REFERENCES patrimony.incident(tenant_id,id));
CREATE TABLE patrimony.contribution_policy(tenant_id uuid NOT NULL REFERENCES patrimony.tenant(id), version integer NOT NULL CHECK(version>0), authorized boolean NOT NULL DEFAULT false, contract_ref text, PRIMARY KEY(tenant_id,version), CHECK(NOT authorized OR contract_ref IS NOT NULL));
-- Prototype context: trusted gateway must set tenant per transaction.
-- Never grant direct SQL access to untrusted clients. GUC alone is not authentication.
DO $$ DECLARE t text; BEGIN
FOREACH t IN ARRAY ARRAY['tenant','incident','evidence','resolution','contribution_policy'] LOOP
EXECUTE format('ALTER TABLE patrimony.%I ENABLE ROW LEVEL SECURITY',t);
EXECUTE format('ALTER TABLE patrimony.%I FORCE ROW LEVEL SECURITY',t);
EXECUTE format('CREATE POLICY tenant_scope ON patrimony.%I USING (%I = nullif(current_setting(''app.tenant_id'',true),'''')::uuid) WITH CHECK (%I = nullif(current_setting(''app.tenant_id'',true),'''')::uuid)',t,CASE WHEN t='tenant' THEN 'id' ELSE 'tenant_id' END,CASE WHEN t='tenant' THEN 'id' ELSE 'tenant_id' END);
END LOOP; END $$;
