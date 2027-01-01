# Dossier d'architecture — MODELION
Périmètre candidat S0, 01/01/2027.

## Architecture actuelle
Navigateur → console Angular/TypeScript → moteur pur TypeScript → modèle relationnel, dictionnaire et DDL → export manuel JSON/SQL. Aucun réseau ni serveur requis à l'exécution, aucun stockage central ni exécution SQL depuis la console. L'entrée JSON est validée au runtime ; identifiants stricts, types fermés et échappement SQL par identifiants délimités ; aucune concaténation de données métier. Modèles synthétiques uniquement pour les démonstrations.
CI : tests moteur, base PostgreSQL 17 éphémère, build et tests Chromium. Ces contrôles ne remplacent pas la qualification indépendante.
## Cible progressive
MODELION est une brique autonome du portefeuille BA Banking Assistant. BA suit exigences, PBI, anomalies et preuves ; Sentinelle qualifie les versions, Maestro pourra orchestrer les tâches, Argos tracer la provenance, CITADEL fournir identité et isolation lorsque le stockage partagé sera nécessaire. Aucun de ces raccordements n'est implémenté dans S0. API et persistance à concevoir avec ADR, contrats, sécurité et tests d'isolation ; pas de duplication des socles communs.
