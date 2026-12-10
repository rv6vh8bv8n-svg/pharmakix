# Explications par item dans les QCM — chantier ouvert le 9 décembre 2026

## Décidé
- Une phrase sous **chaque** item au moment de la correction, vrai comme faux.
- L'explication globale de la question **reste**, affichée dessous comme avant.
- On commence par **une seule UE**, Sacha relit, on étend ensuite.
- UE pilote : **UE 19, Maladies métaboliques (3e année)** — la plus travaillée
  (1 799 lignes de suivi), 1 150 questions, 5 040 items.

## En place
- Colonne `questions_cours.explications` (jsonb) : tableau de chaînes, même longueur
  et même ordre que `reponses`. Null = rien affiché. Une contrainte vérifie l'alignement.
- `COLONNES_Q` dans app.js charge la colonne ; le rendu pose la phrase sous l'item,
  avec un filet vert ou rouge selon que l'item est vrai ou faux.
- Styles `.choix-bloc` et `.item-expl` dans app.css.
- Échantillon écrit : questions 22300, 22302, 22303, 22304 (Introduction à la nutrition).

## Volume total si on étend à tout
29 488 questions publiées, **123 884 items**, 31 UE.

## Points à surveiller
- **Doublon avec l'explication globale.** Sur l'échantillon, « Exemple : le marasme »
  se retrouve à la fois dans la phrase de l'item B et dans l'explication générale.
  Les phrases par item doivent être écrites pour ne pas répéter la globale.
- **Poids des données.** 5 040 phrases d'environ 90 caractères ajoutent ~450 Ko au
  téléchargement de l'UE, qui sert aussi au mode hors ligne.
- **Fiabilité.** À ce volume, chaque phrase ne peut pas être vérifiée une par une
  comme une correction d'annale. Une justification fausse est pire qu'une absence :
  d'où la relecture d'une UE avant d'étendre.

## Avancement au 10 décembre 2026
- **4e année : terminée.** Les 7 332 questions publiées des 7 UE (5, 6, 7, 8, 9,
  33, 34) portent une phrase sous chaque item. 0 désalignement.
- **2e année, S1 : terminé.** 4 280 questions des 5 UE (24 Sciences
  physicochimiques et analytiques appliquées, 22 Pharmacochimie, 23 Physique et
  formulation, 28 Hématologie-immunologie-microbiologie, 20 Cycle de vie des
  produits de santé). 0 désalignement.
- **5e année : terminée.** Les 940 questions des 4 UE (37 Conseil à l'officine et
  maintien à domicile, 38 Pharmacie clinique et exercice coordonné, 39 Gestion et
  exercice de l'officine, 40 Politiques sociales de santé). 0 désalignement.
- 3e année : 5 918 / 12 461 (UE 19, 14, 12, 13, 10).
- Les corrections d'items fautifs trouvées en route sont dans
  `notes/erreurs-qcm-ue<N>.md`, une note par UE.
