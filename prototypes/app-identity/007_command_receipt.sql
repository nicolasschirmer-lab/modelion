BEGIN;
CREATE TABLE app_identity.command_receipt (
 app_id uuid NOT NULL,
 scope_id uuid NOT NULL,
 request_id uuid NOT NULL,
 actor_id uuid NOT NULL,
 digest text NOT NULL CHECK (digest ~ '^[0-9a-f]{64}$'),
 version bigint NOT NULL CHECK (version > 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (app_id, scope_id, request_id),
 FOREIGN KEY (app_id, scope_id) REFERENCES app_identity.application_scope(app_id, scope_id),
 FOREIGN KEY (app_id, scope_id, version) REFERENCES app_identity.branding_version(app_id, scope_id, version)
);
ALTER TABLE app_identity.command_receipt ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_identity.command_receipt FORCE ROW LEVEL SECURITY;
CREATE TRIGGER command_receipt_immutable BEFORE UPDATE OR DELETE ON app_identity.command_receipt
 FOR EACH ROW EXECUTE FUNCTION app_identity.reject_mutation();
REVOKE ALL ON app_identity.command_receipt FROM PUBLIC;
COMMIT;
-- Default deny: no permissive RLS policy or application grants yet.
-- Receipt insertion and mutation must share a transaction and scope lock.
-- Trusted adapter binds digest to actor/action/payload; table alone cannot verify it.
-- Owner/superuser/TRUNCATE protections require role design; retention policy pending.
