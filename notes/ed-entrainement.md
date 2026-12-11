# ED d'entraînement (UE 24, biostatistiques L2)

Les ED du dossier `app/annales/ed-maths-l2` se répartissent en deux rubriques :

- **ED MATHS** (`ed-1`, `ed-2`, `ed-3`, `ed-khi2`, `ed-5`, `ed-6`) : les sujets de la fac, corrigés
  pas à pas. On n'y touche pas : ce sont les énoncés que l'étudiant a eus en séance.
- **ED types** (`edt-1` à `edt-6`) : les ED d'entraînement, écrits par PharmaKix. Énoncés nouveaux,
  même progression que les ED de la fac, pour s'entraîner avant ou après la séance.

## Refonte du 11/12/2026

Les six ED d'entraînement ne comptaient que **26 questions** au total (5, 3, 3, 2, 7, 6), contre 50
pour les six ED de la fac. Ils ont été entièrement réécrits : **73 questions**, énoncés et chiffres
neufs.

| Fichier | Entraînement | Calqué sur | Questions |
|---|---|---|---|
| `edt-1` | Estimation, Fisher et Student | ED 1 | 12 |
| `edt-2` | Régression linéaire et test apparié | ED 2 | 11 |
| `edt-3` | Moyennes appariées et analyse de variance | ED 3 | 11 |
| `edt-4` | Test du khi-deux | ED 4 | 14 |
| `edt-5` | Corrélation, régression et dosage | ED 5 | 11 |
| `edt-6` | Sujet type d'examen | ED 6 | 14 |

`edt-1` est gratuit (fichier en clair), les cinq autres sont chiffrés comme les annales Premium.

## Deux blocs ajoutés par rapport aux ED de la fac

Les corrections sont plus guidées que celles de la fac :

- `<div class="ann-methode"><b>Méthode</b><div>…</div></div>` : un rappel de méthode placé après
  l'énoncé, avant la première question de l'exercice.
- `<details class="ann-indice"><summary>Un indice</summary><div>…</div></details>` : un indice à
  révéler, placé dans l'article de la question, **avant** le bouton « Voir la correction ».
  C'est du HTML natif : aucun code JavaScript n'a été ajouté, seulement le style dans `theme.css`.

Le reste du balisage est inchangé (`ann-prof`, `ann-cas`, `ann-q`, `ann-voir`, `ann-rep`,
`ann-call ann-piege`, `ann-call ann-plus`, `table`).

## Comment les régénérer

Le générateur n'est **pas** dans le dépôt : il contient les corrections en clair, et le dépôt est
public. Il vit dans `/home/claude/edgen` (`lib.py` pour les calculs et le rendu, `ed1.py` à
`ed6.py` pour le contenu, `build.py` pour écrire les fichiers et l'index).

Tous les chiffres des corrections sont calculés par `lib.py` (scipy pour les tables de Student,
Fisher et khi-deux), avec les conventions du cours : `s² = (1/n)Σx² − m²` et `se² = n/(n−1) s²`.
Aucun résultat n'est écrit à la main : pour changer un jeu de données, on modifie les valeurs dans
le fichier de l'ED et on relance `build.py`, qui recalcule tout, met à jour `index.json` et
vérifie l'aller-retour du chiffrement.

## Note ajoutée dans l'ED 1 de la fac (décembre 2026)

La Q12 de `ed-1` (test de Student sur les deux contrôles de comprimés) porte désormais un
encadré « Piège » signalant que d'autres corrections en circulation calculent t avec les deux
variances séparées (t = 0,43) au lieu de la variance commune du formulaire (t = 0,41). Même
conclusion, mais ce n'est pas la formule du cours — et c'est justement l'égalité des variances
vérifiée par Fisher qui autorise la variance commune. Ajout demandé après comparaison avec une
correction tierce (Galéna) sur les six ED de la fac : conclusions identiques sur les neuf
exercices communs, seule cette convention différait.
