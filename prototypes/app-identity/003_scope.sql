BEGIN;
-- Scope identifiers are provisioned only after CITADEL authorization.
CREATE TABLE app_identity.application_scope (
 app_id uuid NOT NULL REFERENCES app_identity.application(app_id),
 scope_id uuid NOT NULL,
 scope_kind text NOT NULL CHECK(scope_kind IN ('global','tenant')),
 PRIMARY KEY(app_id,scope_id)
);
CREATE UNIQUE INDEX one_global_scope_per_app ON app_identity.application_scope(app_id) WHERE scope_kind='global';
ALTER TABLE app_identity.branding_version ADD CONSTRAINT branding_scope_fk
 FOREIGN KEY(app_id,scope_id) REFERENCES app_identity.application_scope(app_id,scope_id);
ALTER TABLE app_identity.audit_event ADD CONSTRAINT audit_scope_fk
 FOREIGN KEY(app_id,scope_id) REFERENCES app_identity.application_scope(app_id,scope_id);
ALTER TABLE app_identity.application_scope ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_identity.application_scope FORCE ROW LEVEL SECURITY;
ALTER TABLE app_identity.branding_version ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_identity.branding_version FORCE ROW LEVEL SECURITY;
ALTER TABLE app_identity.active_branding ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_identity.active_branding FORCE ROW LEVEL SECURITY;
ALTER TABLE app_identity.audit_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_identity.audit_event FORCE ROW LEVEL SECURITY;
-- Intentionally no allow policies: default deny for non-bypass roles.
-- Do not use caller-controlled session variables as proof of tenant identity.
-- Trusted CITADEL authorization adapter, role provisioning, tenant FK mapping,
-- transaction-bound access and cross-tenant tests are required before enabling access.
REVOKE ALL ON ALL TABLES IN SCHEMA app_identity FROM PUBLIC;
COMMIT;
