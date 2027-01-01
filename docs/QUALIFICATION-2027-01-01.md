# Registre de qualification Sentinelle — candidat S0
Date : 01/01/2027. Statut : **non qualifié ; fusion interdite**.
Contrôles préliminaires locaux : six tests unitaires moteur réussis ; compilation Angular réussie. Contrôles reproductibles déclarés en CI : tests moteur, audit npm, test d'intégration PostgreSQL 17 en instance jetable, build Angular, trois scénarios Playwright (parcours, anomalie, viewport mobile). Les résultats de CI devront être associés au SHA réel, sans confondre définition et exécution.
Gate : revue indépendante Sentinelle, contrôle des preuves CI, anomalies résiduelles et décision explicite avant fusion. Pas de base ni de données réelles ; aucun déploiement de production.

## Incrément S0.2
Candidat suivant : voir [matrice de recette](RECETTE-S0-2.md). 11 tests unitaires locaux et build Angular ; la CI doit reproduire les contrôles, exécuter PostgreSQL et cinq scénarios Chromium, puis publier le build candidat et son manifeste. Ne pas confondre résultats du premier candidat avec ceux du nouveau. Qualification indépendante et fusion restent bloquées.
