# Dossier de conception technique — MODELION
Candidat v0.1.0, 01/01/2027.

- `src/model.ts` : contrat ConceptualModel v1, validation d'entrées inconnues, compilation pure déterministe (ordre des entités et associations lexicographique), erreur structurée avec chemin et message.
- Clés conceptuelles : exactement une PK obligatoire par entité. Identifiants ASCII minuscules 1–63 caractères ; rejet des collisions de colonnes/table de jointure ou longueurs SQL générées. Limites 100 entités, 100 attributs/entité, 200 associations.
- Types : UUID, texte, entier, booléen, date, décimal NUMERIC(18,2). Relation 1:N : FK de la source dans la cible ; 1:1 : même règle avec UNIQUE. Optionalité = FK nullable côté cible, sans participation minimale imposée à la source. N:N : table associative et PK composite ; pas de relation réflexive dans cette version.
- DDL initial PostgreSQL : BEGIN, CREATE TABLE, ALTER TABLE ADD CONSTRAINT, COMMIT ; ON DELETE RESTRICT. Aucune instruction DROP, UPDATE, DELETE, ni calcul de delta. À appliquer uniquement dans un schéma vide contrôlé ; non idempotent par conception.
- `apps/console` : composant Angular standalone, signaux et résultats dérivés ; onglets MCD, MLD/MPD, dictionnaire et SQL ; JSON import/export, téléchargement SQL ; modèle en mémoire, pas d'autosauvegarde. 
- Contrôles : Node 24, Angular 22, locks npm, tests unitaires, intégration PostgreSQL jetable, tests navigateur Chromium ; audits des dépendances.
- Limites : pas de diagramme graphique, contraintes métier avancées, PK conceptuelles composites, associations réflexives, migration versionnée, authentification, stockage central ou déploiement.
