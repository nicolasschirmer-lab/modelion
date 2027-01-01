BEGIN;
CREATE FUNCTION app_identity.reject_mutation() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
 RAISE EXCEPTION 'Immutable identity history: % forbidden', TG_OP USING ERRCODE='23514';
END;
$$;
CREATE TRIGGER application_immutable BEFORE UPDATE OR DELETE ON app_identity.application
 FOR EACH ROW EXECUTE FUNCTION app_identity.reject_mutation();
CREATE TRIGGER branding_immutable BEFORE UPDATE OR DELETE ON app_identity.branding_version
 FOR EACH ROW EXECUTE FUNCTION app_identity.reject_mutation();
CREATE TRIGGER audit_immutable BEFORE UPDATE OR DELETE ON app_identity.audit_event
 FOR EACH ROW EXECUTE FUNCTION app_identity.reject_mutation();
CREATE FUNCTION app_identity.protect_alias() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Alias deletion forbidden' USING ERRCODE='23514'; END IF;
 IF NEW.namespace IS DISTINCT FROM OLD.namespace OR NEW.alias_key IS DISTINCT FROM OLD.alias_key
 OR NEW.app_id IS DISTINCT FROM OLD.app_id OR NEW.created_at IS DISTINCT FROM OLD.created_at
 OR OLD.retired_at IS NOT NULL OR NEW.retired_at IS NULL THEN
 RAISE EXCEPTION 'Only first alias retirement is permitted' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER alias_protected BEFORE UPDATE OR DELETE ON app_identity.alias
 FOR EACH ROW EXECUTE FUNCTION app_identity.protect_alias();
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_identity FROM PUBLIC;
COMMIT;
-- Prototype: privileged owners can bypass triggers; service role restrictions,
-- tenant authorization, RLS and transactional activation/audit remain required.
