BEGIN;
-- Prototype migration: fail rather than silently discard incompatible legacy references.
ALTER TABLE app_identity.branding_version ALTER COLUMN logo_ref TYPE uuid USING logo_ref::uuid;
ALTER TABLE app_identity.branding_version ADD CONSTRAINT branding_logo_scope_fk
 FOREIGN KEY(app_id,scope_id,logo_ref) REFERENCES app_identity.approved_logo(app_id,scope_id,asset_id);
CREATE FUNCTION app_identity.guard_active_logo() RETURNS trigger
 LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE logo uuid;
BEGIN
 PERFORM 1 FROM app_identity.application_scope WHERE app_id=NEW.app_id AND scope_id=NEW.scope_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'scope denied' USING ERRCODE='42501'; END IF;
 SELECT logo_ref INTO STRICT logo FROM app_identity.branding_version WHERE app_id=NEW.app_id AND scope_id=NEW.scope_id AND version=NEW.version;
 IF logo IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM app_identity.approved_logo WHERE app_id=NEW.app_id AND scope_id=NEW.scope_id AND asset_id=logo)
   OR EXISTS(SELECT 1 FROM app_identity.logo_revocation WHERE app_id=NEW.app_id AND scope_id=NEW.scope_id AND asset_id=logo)
  THEN RAISE EXCEPTION 'logo unavailable' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER active_logo_guard BEFORE INSERT OR UPDATE ON app_identity.active_branding
 FOR EACH ROW EXECUTE FUNCTION app_identity.guard_active_logo();
REVOKE ALL ON FUNCTION app_identity.guard_active_logo() FROM PUBLIC;
COMMIT;
-- Requires trusted RLS policies exposing both approvals and revocations to writer.
-- Revocation writers must lock same scope; serving must independently reject revoked logos.
-- Existing incompatible references block migration; no automatic cleanup.
-- Not executed; partial draft preservation remains separate.
