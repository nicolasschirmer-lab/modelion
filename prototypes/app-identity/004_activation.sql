BEGIN;
CREATE FUNCTION app_identity.activate_branding(
 p_app uuid,p_scope uuid,p_expected bigint,p_target bigint,p_actor uuid
) RETURNS bigint LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE current_version bigint;
BEGIN
 IF p_actor IS NULL OR p_target IS NULL OR p_target <= 0 THEN
  RAISE EXCEPTION 'Invalid activation request' USING ERRCODE='22023';
 END IF;
 -- Serialize activation including the first publication.
 PERFORM 1 FROM app_identity.application_scope
 WHERE app_id=p_app AND scope_id=p_scope FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Scope unavailable' USING ERRCODE='42501'; END IF;
 SELECT version INTO current_version FROM app_identity.active_branding
 WHERE app_id=p_app AND scope_id=p_scope;
 IF current_version IS DISTINCT FROM p_expected THEN
  RAISE EXCEPTION 'Stale active version' USING ERRCODE='40001';
 END IF;
 IF current_version IS NOT NULL AND p_target <= current_version THEN
  RAISE EXCEPTION 'Target must be a newer version' USING ERRCODE='23514';
 END IF;
 PERFORM 1 FROM app_identity.branding_version
 WHERE app_id=p_app AND scope_id=p_scope AND version=p_target;
 IF NOT FOUND THEN RAISE EXCEPTION 'Version unavailable' USING ERRCODE='23503'; END IF;
 INSERT INTO app_identity.active_branding(app_id,scope_id,version)
 VALUES(p_app,p_scope,p_target)
 ON CONFLICT(app_id,scope_id) DO UPDATE SET version=EXCLUDED.version;
 INSERT INTO app_identity.audit_event(app_id,scope_id,actor_id,action,version)
 VALUES(p_app,p_scope,p_actor,'activate',p_target);
 RETURN p_target;
END;
$$;
REVOKE ALL ON FUNCTION app_identity.activate_branding(uuid,uuid,bigint,bigint,uuid) FROM PUBLIC;
COMMIT;
-- Default-deny RLS remains in force. No grants or policies added.
-- Trusted adapter must derive actor and scope from verified CITADEL context.
-- Direct table writes must be prevented in final role architecture; invoker
-- prototype alone cannot enforce that boundary. No production authorization.
