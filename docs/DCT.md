# Dossier de conception technique — MODELION
Candidat v0.1.0, 01/01/2027.

- `src/model.ts` : contrat ConceptualModel v1, validation d'entrées inconnues, compilation pure déterministe (ordre des entités et associations lexicographique), erreur structurée avec chemin et message.
- Clés conceptuelles : exactement une PK obligatoire par entité. Identifiants ASCII minuscules 1–63 caractères ; rejet des collisions de colonnes/table de jointure ou longueurs SQL générées. Limites 100 entités, 100 attributs/entité, 200 associations.
- Types : UUID, texte, entier, booléen, date, décimal NUMERIC(18,2). Relation 1:N : FK de la source dans la cible ; 1:1 : même règle avec UNIQUE. Optionalité = FK nullable côté cible, sans participation minimale imposée à la source. N:N : table associative et PK composite ; pas de relation réflexive dans cette version.
- DDL initial PostgreSQL : BEGIN, CREATE TABLE, ALTER TABLE ADD CONSTRAINT, COMMIT ; ON DELETE RESTRICT. Aucune instruction DROP, UPDATE, DELETE, ni calcul de delta. À appliquer uniquement dans un schéma vide contrôlé ; non idempotent par conception.
- `apps/console` : composant Angular standalone, signaux et résultats dérivés ; onglets MCD, MLD/MPD, dictionnaire et SQL ; JSON import/export, téléchargement SQL ; modèle en mémoire, pas d'autosauvegarde. 
- Contrôles : Node 24, Angular 22, locks npm, tests unitaires, intégration PostgreSQL jetable, tests navigateur Chromium ; audits des dépendances.
- Limites : pas de diagramme graphique, contraintes métier avancées, PK conceptuelles composites, associations réflexives, migration versionnée, authentification, stockage central ou déploiement.

## Durcissement S0 — incrément 2
- Édition : fonctions pures d'édition `src/editor.ts` ; renommage concurrent à un nom déjà pris refusé sans changer modèle ni références. Un identifiant temporairement invalide bloque la compilation et les exports jusqu'à correction. Suppression d'une entité : décompte explicite des associations supprimées.
- PostgreSQL : interdire les six noms de colonnes système (ctid, tableoid, xmin, cmin, xmax, cmax), y compris lorsqu'ils sont cités ; validation de fin de chaîne stricte pour les identifiants. Les autres mots clés SQL restent quotés.
- Dictionnaire : provenance MCD ou association, clé primaire et contrainte UNIQUE, référence et nullabilité.
- Import : limite 1 Mio, validation puis compilation avant remplacement, erreur contextualisée et conservation du modèle courant ; une lecture asynchrone obsolète ne remplace jamais une édition plus récente.
- CI : archiver la console statique exacte après succès moteur/PostgreSQL/Chromium, tar.gz, SHA256SUMS et manifest du commit testé. Artefact INT candidat, sans déploiement ; future promotion REC soumise aux contrôles et autorisations. Rétention CI proposée : 30 jours.

## MOD-009 — diagramme graphique
`DiagramComponent` (Angular standalone) : canevas défilable, cartes HTML accessibles, liens SVG calculés à partir des positions, sélection/inspecteur, zoom 60–140 %, déplacement par Pointer Events (capture, coordonnée corrigée du zoom/défilement), flèches clavier et réorganisation. Les libellés de cardinalité indiquent les occurrences à chaque extrémité : 1:N source 1..1 ou 0..1, cible 0..N ; 1:1 cible 0..1 ; N:N 0..N aux deux extrémités, dans les limites des règles S0. Afficher max. trois attributs par carte, tous éditables via le formulaire.
`reconcileLayout` conserve les positions lors des mutations et des renommages, supprime les positions orphelines et place les nouvelles entités sans recouvrir une carte existante lors du placement automatique. `moveNode` borne les coordonnées ; `diagramEdges` recalcule les liens et décale les relations parallèles. Un déplacement manuel peut superposer des entités : réorganisation disponible, pas d'algorithme d'évitement de tous les liens. Les liens sans extrémité valide ne sont pas tracés mais les anomalies du modèle restent visibles. Positions conservées en mémoire entre les onglets, réinitialisées lors de l'import ; pas d'extension du contrat JSON v1, pas de persistance. MOD-010 (PK conceptuelles composites, réflexivité et participation avancée) reste à réaliser.
