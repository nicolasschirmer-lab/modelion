BEGIN;
ALTER TABLE app_identity.audit_event ADD COLUMN source_version bigint;
ALTER TABLE app_identity.audit_event ADD CONSTRAINT rollback_source_fk FOREIGN KEY(app_id,scope_id,source_version) REFERENCES app_identity.branding_version(app_id,scope_id,version);
CREATE OR REPLACE FUNCTION app_identity.rollback_branding(p_app uuid,p_scope uuid,p_expected bigint,p_source bigint,p_actor uuid)
RETURNS bigint LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE v_current bigint; v_next bigint; v_source app_identity.branding_version%ROWTYPE;
BEGIN
 IF p_actor IS NULL OR p_expected IS NULL OR p_source IS NULL THEN RAISE EXCEPTION 'Invalid rollback request' USING ERRCODE='22023'; END IF;
 PERFORM 1 FROM app_identity.application_scope WHERE app_id=p_app AND scope_id=p_scope FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Scope unavailable' USING ERRCODE='42501'; END IF;
 SELECT version INTO v_current FROM app_identity.active_branding WHERE app_id=p_app AND scope_id=p_scope;
 IF v_current IS DISTINCT FROM p_expected THEN RAISE EXCEPTION 'Stale active version' USING ERRCODE='40001'; END IF;
 IF p_source >= v_current THEN RAISE EXCEPTION 'Source must precede active version' USING ERRCODE='23514'; END IF;
 IF NOT EXISTS(SELECT 1 FROM app_identity.audit_event WHERE app_id=p_app AND scope_id=p_scope AND version=p_source AND action='activate') THEN RAISE EXCEPTION 'Source was not published' USING ERRCODE='23514'; END IF;
 SELECT * INTO STRICT v_source FROM app_identity.branding_version WHERE app_id=p_app AND scope_id=p_scope AND version=p_source;
 SELECT max(version)+1 INTO v_next FROM app_identity.branding_version WHERE app_id=p_app AND scope_id=p_scope;
 INSERT INTO app_identity.branding_version(app_id,scope_id,version,display_name,description,logo_ref,theme_tokens) VALUES(p_app,p_scope,v_next,v_source.display_name,v_source.description,v_source.logo_ref,v_source.theme_tokens);
 PERFORM app_identity.activate_branding(p_app,p_scope,p_expected,v_next,p_actor);
 INSERT INTO app_identity.audit_event(app_id,scope_id,actor_id,action,version,source_version) VALUES(p_app,p_scope,p_actor,'rollback',v_next,p_source);
 RETURN v_next;
END; $$;
REVOKE ALL ON FUNCTION app_identity.rollback_branding(uuid,uuid,bigint,bigint,uuid) FROM PUBLIC;
COMMIT;
-- Publication evidence relies on trusted audit writes; direct-write prevention
-- and CITADEL authorization remain blockers. No grants added.
