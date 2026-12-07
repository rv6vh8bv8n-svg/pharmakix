# Confidentialité : ce qu'il faut changer avant de mettre le suivi des annales en ligne

Le suivi demandé est **rattaché au compte** et **consultable étudiant par étudiant**
dans l'administration. La politique actuelle promet l'inverse :

> Ces informations ne sont utilisées que sous forme de statistiques globales, jamais pour te cibler.

Tant que cette phrase est en ligne, le suivi ne doit pas l'être. Trois modifications
à faire dans `confidentialite.html`.

## 1. Section « Les données que nous collectons » — nouvelle ligne de tableau

À ajouter après la ligne « Rapports d'erreur », avant « Copie de l'appli » :

```html
<tr><td>Consultation des annales : la matière, l'année universitaire, le semestre, la session (décembre, avril-mai ou juin), le document ouvert, la date et le temps passé</td><td>Savoir quelles annales servent vraiment, repérer celles qui manquent et t'aider si tu nous écris à propos d'une annale. Ces informations sont rattachées à ton compte et ne sont consultables que par le créateur de PharmaKix. Elles ne sont jamais visibles par les autres étudiants, ni utilisées pour te comparer ou te classer. Conservées 25 mois au plus ; effacées avec ton compte.</td></tr>
```

## 2. Section « Mesure d'audience » — remplacer le 2e paragraphe

Remplacer :

> Dans l'espace étudiant, quelques étapes sont aussi comptées pour améliorer le service :
> création du compte, première question, consultation de la page Premium, début de paiement.
> Ces informations ne sont utilisées que sous forme de statistiques globales, jamais pour te cibler.
> Elles sont conservées au plus 25 mois.

par :

> Dans l'espace étudiant, quelques étapes sont aussi comptées pour améliorer le service :
> création du compte, première question, consultation de la page Premium, début de paiement,
> et la consultation des annales décrite plus haut. Les étapes du parcours ne servent qu'à
> des statistiques globales. La consultation des annales, elle, est rattachée à ton compte :
> elle sert à repérer les annales manquantes et à te répondre si tu nous écris, et elle n'est
> consultable que par le créateur de PharmaKix. Aucune de ces informations ne sert à te cibler,
> te comparer ou te classer. Elles sont conservées au plus 25 mois.

## 3. Section « Sur quelle base légale » — compléter l'intérêt légitime

Dans la puce « Notre intérêt légitime », ajouter après « à corriger les erreurs signalées » :

> , à savoir quelles annales sont consultées pour compléter la bibliothèque

## Ce qui reste vrai sans changement

- Le refus de suivi du navigateur (GPC / Do Not Track) coupe aussi ces événements : le
  suivi des annales passe par `window.pkMesure.annales`, donc par le même garde-fou que
  le reste de la mesure d'audience (refus du suivi, robots, localhost, exclusion locale).
  Côté serveur, `noter_annales` applique en plus la liste d'exclusion `hors_stats` et les
  sessions exclues.
- Aucune adresse IP enregistrée.
- Suppression du compte : `evenements.user_id` est en `on delete set null`, donc les
  événements se détachent du compte au lieu de rester nominatifs.
