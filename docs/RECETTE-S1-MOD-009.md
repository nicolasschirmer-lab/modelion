# Recette MOD-009 — candidat sprint 1
Le sprint 0 a obtenu [PASS_TECHNIQUE_S0](https://github.com/nicolasschirmer-lab/sentinelle/blob/3f07e5c11b36730b0604850086badba7a952e54a/docs/MODELION-S0-VERDICT.md) sur son head exact. La qualification ne vaut pas pour le code S1.
| Critère | Preuve attendue |
|---|---|
| Modèle graphique synchronisé et cardinalités | tests diagram.test.ts et Playwright diagram.spec.ts |
| Drag clavier/souris, positions préservées, liens recalculés | tests purs et parcours desktop |
| Renommage impactant DDL, modification cardinalité, ajout entité/association | parcours desktop/mobile |
| Mobile, zoom, réorganisation, captures | Playwright et artefact visuel distinct |
| Non-régression S0 et PostgreSQL | tests existants et pipeline |
| Artefact et qualification indépendante | manifeste, empreinte, candidat exact puis nouveau profil Sentinelle |
Le tactile repose sur Pointer Events, à qualifier sur appareil réel. Aucun verdict indépendant S1 prononcé. Aucun merge ni déploiement.

Observation initiale : run 53079671841, 6/7 parcours Chromium ; après création d'une association graphique la cible affichée dans le formulaire était incorrecte. Les options des sélecteurs sont maintenant explicitement synchronisées à l'état courant (type, source, cible, cardinalité) ; rejeu requis sur le correctif.
