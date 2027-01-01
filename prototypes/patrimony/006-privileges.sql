-- Prototype for disposable DB, run as administrator after 005.
-- Roles deliberately NOLOGIN; no membership granted to application identities.
CREATE ROLE patrimony_executor NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
CREATE ROLE patrimony_auditor NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
REVOKE ALL ON SCHEMA patrimony FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA patrimony FROM PUBLIC;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA patrimony FROM PUBLIC;
GRANT USAGE ON SCHEMA patrimony TO patrimony_executor,patrimony_auditor;
GRANT SELECT ON patrimony.policy_decision TO patrimony_auditor;
-- No executor grants yet: SECURITY INVOKER functions require table rights.
-- Do not grant broad DML to work around this; dedicated definer boundary pending.
-- Auditor is scoped by RLS, but GUC is not authentication: no direct login/membership.
