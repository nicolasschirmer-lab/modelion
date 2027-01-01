# MODELION — Modélisation des données

Candidat v0.1.0, sprint 0. MCD éditable → MLD → MPD PostgreSQL → dictionnaire et SQL initial.
Application locale Angular / TypeScript ; moteur TypeScript indépendant de l'interface.

## Démarrage (Node.js 24 LTS)
```sh
npm ci --ignore-scripts
npm test
cd apps/console
npm ci
npm run build
npm start
```
Ouvrir http://127.0.0.1:4200. Le modèle d'exemple est synthétique. Les exports JSON et SQL restent locaux. Le SQL crée un schéma initial ; ne pas l'exécuter sur une base de production.

- [Architecture](docs/ARCHITECTURE.md)
- [Conception technique](docs/DCT.md)
- [Spécifications](docs/SFG.md)
- [Décision technique](docs/ADR-001.md)
- [Backlog](backlog/modelion.json)
- [Qualification](docs/QUALIFICATION-2027-01-01.md)

Aucune fusion ni publication de version sans qualification indépendante Sentinelle. Licence de distribution à arbitrer par le propriétaire.

## Candidat de recette
Le workflow INT archive le build statique testé (archive, manifeste du commit et somme SHA-256). Vérifier l'intégrité avec `sha256sum -c SHA256SUMS` avant tout usage sur un environnement autorisé. Il ne déploie ni en REC, ni en production. Voir la [matrice de recette S0.2](docs/RECETTE-S0-2.md).

## Sprint 1 — diagramme
L'onglet **Diagramme** affiche les entités et associations et permet déplacement, zoom, édition de propriétés, création et passage au formulaire d'attributs. Positions en mémoire (export JSON v1 inchangé). Voir [recette MOD-009](docs/RECETTE-S1-MOD-009.md). Le verdict technique S0 demeure associé au commit précédent uniquement.
