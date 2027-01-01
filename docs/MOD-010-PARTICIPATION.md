# MOD-010A — Participation minimale source

Statut : conception proposée, non implémentée.

Pour chaque association sourceRequired, toute ligne source doit posséder au moins une ligne liée à la validation de la transaction. Pour 1:N et 1:1, utiliser la FK de la cible ; pour N:N, la FK source de la jointure. Comparer toutes les composantes de clé, distinguer les rôles réflexifs.

Approche à prototyper : triggers de contrainte DEFERRABLE INITIALLY DEFERRED sur source et table porteuse de FK. Contrôler les clés anciennes et nouvelles lors des modifications. Ne pas confondre FK obligatoire côté cible et participation minimale côté source.

Concurrence : un simple SELECT EXISTS dans un trigger différé ne suffit pas. Concevoir une sérialisation des mutations affectant une même source, avec verrouillage avant mutation et stratégie explicite pour les niveaux d'isolation ; démontrer l'absence de write skew sur deux sessions. Refuser les opérations TRUNCATE susceptibles de contourner les triggers ligne. Fixer la résolution des objets SQL et prévenir collisions de noms. Ne pas annoncer une contrainte effective avant preuve PostgreSQL.

Recette : source orpheline refusée au COMMIT ; source et cible dans une transaction acceptées ; suppression du dernier lien refusée ; suppression d'un lien non dernier acceptée ; réaffectation contrôlée ; suppression de source selon FK existantes ; optionnel inchangé ; clé composite ; réflexif ; N:N ; concurrence deux sessions ; TRUNCATE ; rollback ; régression modèles v1.

Qualification : exécution PostgreSQL réelle, tests de concurrence reproductibles et revue Sentinelle indépendante sur SHA exact. Tant que ces preuves manquent, conserver l'avertissement de participation non appliquée.
