# Matrice de recette et anomalies — S0.2
01/01/2027 — qualification indépendante à réaliser. Le candidat sera identifié par le commit et le run CI, puis le manifeste de l'artefact.
| Référence | Critère | Preuve attendue |
|---|---|---|
| MOD-002 / MOD-ANO-001 | Renommage en collision atomique, références préservées, avertissement suppression | tests/editor.test.ts + Chromium |
| MOD-003/005 / MOD-ANO-002 | Identifiants PostgreSQL stricts, colonnes système refusées, noms SQL quotés compatibles | tests/model.test.ts + PostgreSQL 17 |
| MOD-004 | 1:N, 1:1, N:N, nullable, UNIQUE, PK composite de jointure, restriction FK | moteur + PostgreSQL |
| MOD-006 / MOD-ANO-003 | Provenance, type, référence, nullabilité, PK/UQ | tests/model.test.ts + Chromium |
| MOD-007 / MOD-ANO-004 | Aller-retour JSON, refus sans écrasement (JSON invalide, modèle invalide, >1 Mio), export SQL et parcours mobile | Chromium |
| MOD-008 | Build contrôlé, tests, audit, archive exacte et manifeste du commit, SHA-256 | GitHub Actions + contrôle Sentinelle |
Les quatre anomalies sont corrigées en code, à vérifier sur le candidat ; aucune clôture indépendante prononcée. Limites : modèle en mémoire, pas d'éditeur graphique ni migrations delta, import concurrent protégé par séquence de mutation, pas de stockage ni déploiement. Le dépôt Sentinelle doit apporter le verdict indépendant ; statut NO-GO pour fusion jusqu'à ce verdict.

Rejeu : le premier run S0.2 (53077339868) a confirmé 11/11 moteur, PostgreSQL et 4/5 Chromium. Le cinquième scénario a révélé un nom accessible ambigu sur la cardinalité : libellés accessibles explicites pour les champs d’association, puis nouvelle CI sur le candidat suivant. Artefact non produit en cas d'échec.
