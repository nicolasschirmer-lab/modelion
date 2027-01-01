BEGIN;
CREATE SCHEMA app_identity;
CREATE TABLE app_identity.application (
 app_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 technical_key text NOT NULL UNIQUE CHECK (technical_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE app_identity.branding_version (
 app_id uuid NOT NULL REFERENCES app_identity.application(app_id),
 scope_id uuid NOT NULL,
 version bigint NOT NULL CHECK (version > 0),
 display_name text NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 120),
 description text NOT NULL DEFAULT '',
 logo_ref text,
 theme_tokens jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(theme_tokens)='object'),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(app_id,scope_id,version)
);
CREATE TABLE app_identity.active_branding (
 app_id uuid NOT NULL,
 scope_id uuid NOT NULL,
 version bigint NOT NULL,
 PRIMARY KEY(app_id,scope_id),
 FOREIGN KEY(app_id,scope_id,version) REFERENCES app_identity.branding_version(app_id,scope_id,version)
);
CREATE TABLE app_identity.alias (
 namespace text NOT NULL,
 alias_key text NOT NULL,
 app_id uuid NOT NULL REFERENCES app_identity.application(app_id),
 created_at timestamptz NOT NULL DEFAULT now(),
 retired_at timestamptz,
 PRIMARY KEY(namespace,alias_key),
 CHECK(retired_at IS NULL OR retired_at >= created_at)
);
CREATE TABLE app_identity.audit_event (
 event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 app_id uuid NOT NULL REFERENCES app_identity.application(app_id),
 scope_id uuid NOT NULL,
 actor_id uuid NOT NULL,
 action text NOT NULL CHECK(action IN ('create','activate','rollback','retire_alias')),
 version bigint,
 occurred_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON SCHEMA app_identity FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA app_identity FROM PUBLIC;
COMMIT;
-- Prototype only: tenant FK/RLS, immutable rows, activation transaction,
-- audit enforcement and service roles required before production.
