# Qualification ID-03 / ID-05.9.3
NOT_RUN / NO_GO. Disposable PostgreSQL 17 only, authorized test administrator. Execute with psql -X -v ON_ERROR_STOP=1 -f FILE, stop on first failure, never on populated or production DB.
Order:
1. 001_identity.sql
2. 002_integrity.sql
3. 003_scope.sql
4. 004_activation.sql
5. 005_rollback.sql
6. 006_rollback_provenance.sql
7. 007_command_receipt.sql
8. 008_logo_asset.sql
9. 009_logo_integrity.sql
Then tests/001_identity_test.sql and tests/002_security_test.sql. Existing tests do not cover all new migrations. Capture exact commit, file hashes, PG version, exit codes, sanitized logs. Check legacy logo_ref UUID conversion and rollback on invalid references, FK scope, receipt uniqueness and immutability, revocation guard, concurrency, audit rollback, trusted RLS positive and negative policies, direct write prevention. Verify existing fixture compatibility with new constraints. Revocation and activation must share scope lock; serving must reject revoked logos. No automatic GO. No paid infrastructure or deployment without sponsor approval. This is a qualification plan, not execution evidence.
