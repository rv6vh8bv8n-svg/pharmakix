# Ajouter une planche au TP de pharmacognosie

1. Dépose la photo dans ce dossier, en `.jpg`, nommée d'après l'identifiant de la drogue
   (par exemple `ginkgo.jpg`, `sene-foliole.jpg`). Les identifiants sont les champs `id`
   de `TPP_DROGUES`, dans `app/tp-pharmaco.js`.
2. Dans `app/tp-pharmaco.js`, remplace `img: null` par `img: "ginkgo.jpg"` sur la drogue
   correspondante. C'est la seule ligne à changer : la drogue quitte la liste
   « photo à venir » et devient jouable.

Une drogue sans `img` reste affichée au programme mais n'entre pas dans l'entraînement,
et son lien renvoie à la liste. Rien d'autre n'est à toucher.

Cadrage : une drogue par photo, et garde la photo de l'étiquette à part — elle sert à
vérifier le nom latin, pas à être montrée à l'étudiant qui doit le retrouver.
