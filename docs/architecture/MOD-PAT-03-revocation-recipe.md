# MOD-PAT-03 — Recette de révocation, rejouage et concurrence
Date : 2027-01-02. Référence : ticket Modélion #7, Architecte PR #12 (ENV-PG-10).
Base immuable : f11f0381a8fb8003b057d09d52c0819895db6234. Aucun nouveau PBI.
## Exigences et couverture
| Type | Critère | Preuve attendue |
|---|---|---|
| Métier | Une révocation doit empêcher toute préparation ultérieure de contribution du client concerné, sans affecter les autres clients. | États politique/candidat/outbox et décision concordants ; aucune sortie externe. |
| Fonctionnel | Appel autorisé, absence de contexte, rejet du doublon, atomicité et absence de résidus. | REV-01 à REV-05 dans test-revocation-positive.sql ; code retour psql, traces synthétiques. |
| Technique | Verrou commun par tenant ; isolation, privilèges minimaux, transactions bornées, aucune identité client directe. | REV-C01 à C04 ; preuve de blocage réel, résultats transactionnels et état final. |
Le script candidat ajoute cinq groupes d'assertions. Il n'a PAS été exécuté ni validé syntaxiquement par PostgreSQL. Il complète, ne remplace pas, test-isolation.sql et test-privileges.sql. Rejouer les trois après les 7 migrations sur une instance jetable PostgreSQL 17 approuvée. Le manifeste Architecte V10 doit être actualisé après sélection du commit candidat ; ne pas réutiliser son empreinte précédente.
## Concurrence : protocole de test à automatiser
Utiliser uniquement des fixtures synthétiques sur une base jetable, deux tenants A/B et deux sessions transactionnelles indépendantes, une troisième session d'observation autorisée. Enregistrer commit, image, isolation, pids, ordre des barrières, SQLSTATE et états finaux. Utiliser des délais bornés (lock_timeout, statement_timeout et timeout du superviseur) ; un dépassement ou un scénario sans blocage observable vaut échec/inconclusif, jamais succès. Pas de temporisation arbitraire comme seule preuve.
* REV-C01 (préparation avant révocation) : transaction A appelle la fonction interne prepare_candidate et conserve le verrou tenant ; B appelle api_revoke en tant que patrimony_executor. Vérifier via pg_blocking_pids que B attend réellement A ; valider A puis B. Attendu : décision REVOKED unique, politique interdite, candidat REVOKED, outbox CANCELLED.
* REV-C02 (révocation avant préparation) : A appelle api_revoke et garde la transaction ouverte ; B appelle prepare_candidate pour le même tenant ; observer l'attente, valider A, puis vérifier que B renvoie false et qu'aucune nouvelle outbox PENDING n'existe.
* REV-C03 (double révocation simultanée) : A/B utilisent le même identifiant de décision avec acteurs/digests distincts. A valide, B doit recevoir unique_violation (23505) et annuler sa transaction ; une décision immuable, aucune incohérence. Le contrat actuel ne garantit pas une réponse idempotente de succès ; une stratégie de rapprochement côté service reste à définir.
* REV-C04 (clients différents) : conserver le verrou du tenant A pendant la révocation de B ; B doit terminer avant libération de A avec ses propres effets uniquement, sans blocage par A. Vérifier séparément l'invariance de A jusqu'à sa propre validation.
Pour les scénarios C01/C02, prepare_candidate est interne et n'est pas exposée au rôle executor par 007. Une identité de recette administrateur peut seulement caractériser le verrouillage interne, sous contexte synthétique ; cela ne valide pas une frontière d'accès applicative. N'ajouter aucun droit DML ni membership pour faire passer les tests. Une API de préparation authentifiée et son contrôle d'accès restent à spécifier avant qualification de bout en bout.
## Limites et décision
- GUC app.tenant_id et actor_ref ne sont pas une authentification ; preuve du gateway de confiance et absence de connexion directe des clients exigées.
- Les scénarios concurrents sont spécifiés, non automatisés ni exécutés. Aucun transfert externe implémenté.
- Docker, psql, postgres indisponibles dans l'environnement de travail. Aucun runner distant lancé, aucune dépense. Qualification indépendante Sentinelle obligatoire.
- NO_GO fusion, promotion et production tant que les preuves réelles, les tests concurrents, le contrôle du manifeste et le visa indépendant ne sont pas disponibles.
