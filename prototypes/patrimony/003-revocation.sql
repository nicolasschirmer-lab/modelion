-- Prototype: serialize revocation and preparation on tenant row.
-- No dispatch or external transfer is implemented.
CREATE TABLE patrimony.contribution_outbox (
 tenant_id uuid NOT NULL, candidate_id uuid NOT NULL, policy_version integer NOT NULL,
 status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','CANCELLED')),
 PRIMARY KEY(tenant_id,candidate_id),
 FOREIGN KEY(tenant_id,candidate_id) REFERENCES patrimony.contribution_candidate(tenant_id,id),
 FOREIGN KEY(tenant_id,policy_version) REFERENCES patrimony.contribution_policy(tenant_id,version));
ALTER TABLE patrimony.contribution_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE patrimony.contribution_outbox FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON patrimony.contribution_outbox USING (tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid) WITH CHECK (tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);
-- Both operations must use the same tenant lock and trusted service role.
CREATE FUNCTION patrimony.prepare_candidate(p_tenant uuid,p_candidate uuid) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER AS $$
BEGIN
 IF p_tenant IS DISTINCT FROM nullif(current_setting('app.tenant_id',true),'')::uuid THEN RETURN false; END IF;
 PERFORM 1 FROM patrimony.tenant WHERE id=p_tenant FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO patrimony.contribution_outbox(tenant_id,candidate_id,policy_version)
 SELECT c.tenant_id,c.id,c.policy_version FROM patrimony.contribution_candidate c JOIN patrimony.contribution_policy p ON p.tenant_id=c.tenant_id AND p.version=c.policy_version
 WHERE c.tenant_id=p_tenant AND c.id=p_candidate AND c.state='AUTHORIZED' AND p.authorized AND p.version=(SELECT max(version) FROM patrimony.contribution_policy WHERE tenant_id=p_tenant)
 ON CONFLICT DO NOTHING;
 RETURN FOUND;
END $$;
CREATE FUNCTION patrimony.revoke_contributions(p_tenant uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER AS $$
BEGIN
 IF p_tenant IS DISTINCT FROM nullif(current_setting('app.tenant_id',true),'')::uuid THEN RAISE EXCEPTION 'tenant mismatch'; END IF;
 PERFORM 1 FROM patrimony.tenant WHERE id=p_tenant FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'tenant absent'; END IF;
 UPDATE patrimony.contribution_policy SET authorized=false WHERE tenant_id=p_tenant;
 UPDATE patrimony.contribution_candidate SET state='REVOKED' WHERE tenant_id=p_tenant AND state='AUTHORIZED';
 UPDATE patrimony.contribution_outbox SET status='CANCELLED' WHERE tenant_id=p_tenant AND status='PENDING';
END $$;
REVOKE EXECUTE ON FUNCTION patrimony.prepare_candidate(uuid,uuid),patrimony.revoke_contributions(uuid) FROM PUBLIC;
