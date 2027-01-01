# Spécifications fonctionnelles initiales
Le BA modélise des entités et attributs, définit les identifiants et relations, reçoit les anomalies immédiatement, consulte les tables dérivées et le dictionnaire, puis exporte un modèle JSON et un script SQL. Un modèle incorrect ne doit jamais produire de SQL. Un exemple client/contrat fictif permet la prise en main.

Critères S0 : modifier un nom répercute la transformation sans casser les associations ; vérifier les cardinalités 1:N, 1:1, N:N et les types ; refuser les identifiants invalides, clés manquantes et collisions ; générer des FK et une jointure réelles ; conserver la portabilité des fichiers ; afficher une interface utilisable sur mobile. Les fonctionnalités non couvertes sont inscrites au backlog, pas présentées comme livrées.

## Compléments de recette S0
- Refuser un renommage vers une entité existante, sans réaffecter les associations ; permettre une correction ultérieure sans perte de références.
- Refuser les noms de colonnes système PostgreSQL et les identifiants contenant des fins de ligne.
- Afficher la provenance de chaque colonne et les contraintes UNIQUE.
- Importer un JSON v1 valide ; restituer un JSON équivalent à l'export ; refuser un fichier invalide, incompatible ou supérieur à 1 Mio sans écraser le modèle.
- Conserver les liens non concernés lors de la suppression d'une entité et annoncer les associations supprimées.
- Vérifier le candidat de build identifiable avant future promotion en REC, sans qualifier ni déployer automatiquement.
