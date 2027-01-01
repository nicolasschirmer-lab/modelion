BEGIN;
CREATE TABLE app_identity.approved_logo (
 app_id uuid NOT NULL,
 scope_id uuid NOT NULL,
 asset_id uuid NOT NULL DEFAULT gen_random_uuid(),
 sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
 media_type text NOT NULL CHECK (media_type IN ('image/png','image/webp')),
 byte_count integer NOT NULL CHECK (byte_count BETWEEN 1 AND 2097152),
 width integer NOT NULL CHECK (width BETWEEN 1 AND 2048),
 height integer NOT NULL CHECK (height BETWEEN 1 AND 2048),
 approved_at timestamptz NOT NULL DEFAULT now(),
 approved_by uuid NOT NULL,
 PRIMARY KEY(app_id,scope_id,asset_id),
 FOREIGN KEY(app_id,scope_id) REFERENCES app_identity.application_scope(app_id,scope_id)
);
ALTER TABLE app_identity.approved_logo ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_identity.approved_logo FORCE ROW LEVEL SECURITY;
CREATE TRIGGER approved_logo_immutable BEFORE UPDATE OR DELETE ON app_identity.approved_logo FOR EACH ROW EXECUTE FUNCTION app_identity.reject_mutation();
REVOKE ALL ON app_identity.approved_logo FROM PUBLIC;
CREATE TABLE app_identity.logo_revocation (
 app_id uuid NOT NULL, scope_id uuid NOT NULL, asset_id uuid NOT NULL,
 revoked_at timestamptz NOT NULL DEFAULT now(), revoked_by uuid NOT NULL,
 reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 PRIMARY KEY(app_id,scope_id,asset_id),
 FOREIGN KEY(app_id,scope_id,asset_id) REFERENCES app_identity.approved_logo(app_id,scope_id,asset_id)
);
ALTER TABLE app_identity.logo_revocation ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_identity.logo_revocation FORCE ROW LEVEL SECURITY;
CREATE TRIGGER logo_revocation_immutable BEFORE UPDATE OR DELETE ON app_identity.logo_revocation FOR EACH ROW EXECUTE FUNCTION app_identity.reject_mutation();
REVOKE ALL ON app_identity.logo_revocation FROM PUBLIC;
COMMIT;
-- Metadata registry only: trusted scanner/reencoder and immutable byte storage required.
-- No grants/policies yet. Approval and revocation writers must share scope lock with activation.
-- Existing text logo_ref not yet migrated to scoped FK; activation and serving must reject revoked assets.
-- Full theme validation and safe fallback on revocation pending.
