# Spécifications fonctionnelles initiales
Le BA modélise des entités et attributs, définit les identifiants et relations, reçoit les anomalies immédiatement, consulte les tables dérivées et le dictionnaire, puis exporte un modèle JSON et un script SQL. Un modèle incorrect ne doit jamais produire de SQL. Un exemple client/contrat fictif permet la prise en main.

Critères S0 : modifier un nom répercute la transformation sans casser les associations ; vérifier les cardinalités 1:N, 1:1, N:N et les types ; refuser les identifiants invalides, clés manquantes et collisions ; générer des FK et une jointure réelles ; conserver la portabilité des fichiers ; afficher une interface utilisable sur mobile. Les fonctionnalités non couvertes sont inscrites au backlog, pas présentées comme livrées.
