-- Prototype after 006, disposable DB, admin migration.
CREATE ROLE patrimony_api_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
GRANT USAGE ON SCHEMA patrimony TO patrimony_api_owner;
GRANT SELECT,UPDATE ON patrimony.tenant TO patrimony_api_owner;
GRANT SELECT,UPDATE ON patrimony.contribution_policy,patrimony.contribution_candidate,patrimony.contribution_outbox TO patrimony_api_owner;
GRANT INSERT ON patrimony.policy_decision TO patrimony_api_owner;
GRANT EXECUTE ON FUNCTION patrimony.record_revocation(uuid,uuid,text,text),patrimony.revoke_contributions(uuid) TO patrimony_api_owner;
CREATE FUNCTION patrimony.api_revoke(p_tenant uuid,p_id uuid,p_actor text,p_digest text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
 IF p_tenant IS NULL OR p_tenant IS DISTINCT FROM nullif(current_setting('app.tenant_id',true),'')::uuid THEN RAISE EXCEPTION 'tenant mismatch'; END IF;
 PERFORM patrimony.record_revocation(p_tenant,p_id,p_actor,p_digest);
END $$;
ALTER FUNCTION patrimony.api_revoke(uuid,uuid,text,text) OWNER TO patrimony_api_owner;
REVOKE ALL ON FUNCTION patrimony.api_revoke(uuid,uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION patrimony.api_revoke(uuid,uuid,text,text) TO patrimony_executor;
-- No login membership: GUC and actor are not authenticated by database.
-- Owner is not table owner; FORCE RLS remains active.
