# Dossier d'architecture — MODELION
Périmètre candidat S0, 01/01/2027.

## Architecture actuelle
Navigateur → console Angular/TypeScript → moteur pur TypeScript → modèle relationnel, dictionnaire et DDL → export manuel JSON/SQL. Aucun réseau ni serveur requis à l'exécution, aucun stockage central ni exécution SQL depuis la console. L'entrée JSON est validée au runtime ; identifiants stricts, types fermés et échappement SQL par identifiants délimités ; aucune concaténation de données métier. Modèles synthétiques uniquement pour les démonstrations.
CI : tests moteur, base PostgreSQL 17 éphémère, build et tests Chromium. Ces contrôles ne remplacent pas la qualification indépendante.
## Cible progressive
MODELION est une brique autonome du portefeuille BA Banking Assistant. BA suit exigences, PBI, anomalies et preuves ; Sentinelle qualifie les versions, Maestro pourra orchestrer les tâches, Argos tracer la provenance, CITADEL fournir identité et isolation lorsque le stockage partagé sera nécessaire. Aucun de ces raccordements n'est implémenté dans S0. API et persistance à concevoir avec ADR, contrats, sécurité et tests d'isolation ; pas de duplication des socles communs.

## Trajectoire des environnements (incrément S0.2)
DEV et INT opérationnels pour le candidat observé. INT construit, teste et archive une console statique traçable (SHA du commit, somme SHA-256), réutilisable en future REC conformément au [livret transverse BA](https://github.com/nicolasschirmer-lab/BaBanking/blob/e31e7ff92f1f216da9b1ce43dad345a7ecc9409e/docs/architecture/LIVRET-ENVIRONNEMENTS-DEPLOIEMENT.md). REC, PREPROD et PROD ne sont pas provisionnés. Promotion et qualification indépendantes restent distinctes du succès du workflow. Aucun hébergement souscrit.

## Sprint 1 — MOD-009 (candidat)
Vue diagramme Angular standalone au-dessus du même modèle conceptuel JSON v1 ; calcul pur de la disposition et des relations dans `src/diagram.ts`. Les positions sont un état de présentation séparé, jamais une entrée de compilation SQL. Le formulaire et l'inspecteur graphique utilisent les mêmes mutations/validations S0 ; pas de deuxième moteur ni nouvelle dépendance. Le candidat S1 est une branche empilée sur le head S0 techniquement qualifié 8477fd29b5befb71570ec8be00a70b65af1a64ee (préservé). Le verdict S0 n'est pas transférable au candidat S1.

## MOD-010 — évolution du moteur conceptuel
Le compilateur TypeScript reste pur et indépendant de la console Angular. Le contrat v1 accepte plusieurs attributs PK et la propriété facultative sourceRequired. Les FK composites sont groupées dans le DDL PostgreSQL (MATCH FULL), les associations réflexives sont représentées par des boucles SVG. La participation minimale source reste une exigence non imposée par le DDL initial ; avertissement explicite. Aucun changement de topologie ni déploiement. Qualification indépendante et fusion restent interdites tant que les critères ne sont pas satisfaits.
