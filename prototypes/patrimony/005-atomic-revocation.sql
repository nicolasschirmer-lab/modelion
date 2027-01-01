-- Apply after 004. Trusted service only; no direct client SQL.
CREATE FUNCTION patrimony.record_revocation(p_tenant uuid,p_id uuid,p_actor text,p_digest text) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE v integer;
BEGIN
 IF p_tenant IS DISTINCT FROM nullif(current_setting('app.tenant_id',true),'')::uuid THEN RAISE EXCEPTION 'tenant mismatch'; END IF;
 PERFORM 1 FROM patrimony.tenant WHERE id=p_tenant FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'tenant absent'; END IF;
 SELECT max(version) INTO v FROM patrimony.contribution_policy WHERE tenant_id=p_tenant;
 IF v IS NULL THEN RAISE EXCEPTION 'policy absent'; END IF;
 INSERT INTO patrimony.policy_decision(tenant_id,id,policy_version,decision,actor_ref,evidence_digest)
 VALUES(p_tenant,p_id,v,'REVOKED',p_actor,p_digest);
 PERFORM patrimony.revoke_contributions(p_tenant);
END $$;
REVOKE EXECUTE ON FUNCTION patrimony.record_revocation(uuid,uuid,text,text) FROM PUBLIC;
-- Caller must be a dedicated trusted role; grants intentionally absent.
-- Duplicate event ID fails atomically; retry reconciliation remains pending.
