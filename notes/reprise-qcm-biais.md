# Reprise des QCM : le biais de longueur

## Le problème, mesuré le 10/12/2026
Sur les 21 584 QCM à une seule réponse, **la bonne réponse était la plus longue dans
78,6 % des cas** (hasard : 25 %) et faisait en moyenne **+72 %** de caractères de plus
que l'ensemble des propositions. Un étudiant qui coche systématiquement la réponse la
plus longue avait donc environ 79 % de bonnes réponses sans rien connaître. Des
étudiants l'avaient signalé : « on voit que c'est généré par IA ».

La position de la bonne réponse, elle, est équilibrée partout : il n'y a pas de second biais.

## La cause
Les questions ouvertes (« quels sont les effets de… ») appelaient une bonne réponse
recopiée du cours, face à des distracteurs de trois mots.

## La méthode de reprise
1. Une question = un point précis. Les questions à énumération sont resserrées.
2. La bonne réponse est ramenée à l'élément qui discrimine ; le détail passe dans
   l'explication par item.
3. Les distracteurs deviennent des notions réelles et voisines (toxicologie alimentaire,
   malabsorption, autre vitamine du même groupe), aussi précises et aussi longues que la
   bonne réponse.
4. Les mots-signaux disparaissent : « uniquement », « seuls », « toujours », « jamais »,
   « aucun » quand ils désignaient l'intrus à eux seuls.
5. Les explications par item sont réécrites en même temps, et chaque distracteur enseigne
   quelque chose (« c'est la toxicologie alimentaire », « c'est une malabsorption »).
6. La position de la bonne réponse est conservée, pour ne pas déséquilibrer le tirage.

## La mesure
Vue `mesure_biais` : pour chaque question, longueur moyenne des bonnes réponses sur
longueur moyenne des fausses. Objectif : **autour de 1,0**.

```sql
select round(avg(long_bonnes/nullif(long_fausses,0))::numeric,2) from mesure_biais where ue_id = 19;
```

Repères : S2 de 2e année (le lot bien écrit, non concerné) = 1,07 · UE 19 avant reprise = 2,59.

## Suivi
- `qcm_avant_reprise` : sauvegarde complète (énoncé, réponses, bonnes, explications) avant modification.
- `qcm_reprises` : les identifiants déjà repris, pour reprendre le chantier sans refaire deux fois la même question.

Pour lister ce qui reste dans une UE :
```sql
select q.id, q.enonce, q.reponses, q.bonnes
from questions_cours q join mesure_biais m on m.id = q.id
where q.ue_id = <UE> and m.long_bonnes > 1.35 * m.long_fausses
  and q.id not in (select question_id from qcm_reprises)
order by q.id limit 20;
```

## Avancement
- **UE 19 Maladies métaboliques (3e année, S1) : terminée.** 879 questions reprises,
  0 question biaisée restante sur les 1 150 publiées.
  Rapport de l'UE passé de 2,59 à **1,10** (repère du lot bien écrit : 1,07).
  Vérifié : 0 explication manquante, 0 désalignement explications/réponses,
  0 index de bonne réponse invalide, positions des bonnes réponses équilibrées
  (160 / 205 / 195 / 150 sur les questions à réponse unique).
- **UE 12 Douleur, inflammation, pathologies respiratoires et digestives (3e année, S1) : terminée.**
  1 033 questions reprises, 0 question biaisée restante sur les 1 377 publiées.
  Rapport de l'UE passé de 2,33 à **1,06** (repère du lot bien écrit : 1,07) ;
  rapport des seules questions reprises : 1,09.
  Vérifié : 0 explication manquante ou vide, 0 désalignement explications/réponses,
  0 index de bonne réponse invalide, positions des bonnes réponses équilibrées
  (236 / 242 / 239 / 274 sur les questions à réponse unique à 4 items).
- **UE 14 Maladies infectieuses et parasitaires (3e année, S1) : terminée.**
  951 questions reprises (923 par une seconde session en parallèle, les 28 dernières ici),
  0 question biaisée restante sur les 1 321 publiées.
  Rapport de l'UE : **1,07** ; rapport des seules questions reprises : 1,09.
  Vérifié : 0 explication manquante ou vide, 0 désalignement explications/réponses,
  0 index de bonne réponse invalide, 0 item en doublon, positions des bonnes réponses
  équilibrées (218 / 252 / 249 / 285 sur les questions à réponse unique à 4 items).
  À noter : le lot de 28 transmis par l'autre session gardait des bonnes réponses
  nettement plus longues que les distracteurs (jusqu'à 7×). Contenu et positions conservés,
  longueurs rééquilibrées avant application.
- **UE 13 Bases moléculaires et génétiques des maladies (3e année, S1) : terminée.**
  747 questions reprises, 0 question biaisée restante sur les 1 061 publiées.
  Rapport de l'UE passé de 2,16 à **1,00** (repère du lot bien écrit : 1,07) ;
  rapport des seules questions reprises : 1,03.
  Vérifié : 0 explication manquante ou vide, 0 désalignement explications/réponses,
  0 index de bonne réponse invalide, 0 item en doublon, positions des bonnes réponses
  équilibrées (214 / 175 / 212 / 209 sur les questions à réponse unique à 4 items).
- **UE 10 Pharmacie clinique et accompagnement du patient (3e année, S1) : terminée.**
  816 questions reprises, 0 question biaisée restante sur les 1 009 publiées.
  Rapport de l'UE passé de 2,57 à **1,03** ; rapport des seules questions reprises : 1,04.
  Vérifié : 0 explication manquante ou vide, 0 désalignement explications/réponses,
  0 index de bonne réponse invalide, 0 item en doublon, positions des bonnes réponses
  équilibrées (160 / 168 / 198 / 177 sur les questions à réponse unique à 4 items).
- **Le semestre 1 de 3e année est terminé** (UE 19, 12, 14, 13, 10) : 5 918 questions
  publiées, 4 426 reprises, **0 question biaisée restante** sur l'ensemble du semestre.
  Rapports par UE : 13 → 1,00 ; 10 → 1,03 ; 14 → 1,04 ; 12 → 1,05 ; 19 → 1,07.
  Positions des bonnes réponses, sur les 4 218 questions à réponse unique à 4 items :
  988 / 1 042 / 1 093 / 1 095.
  Vérifié sur tout le semestre : 0 explication manquante ou vide, 0 désalignement
  explications/réponses, 0 index de bonne réponse invalide, 0 item vide ou en doublon.

### Un angle mort de la méthode, corrigé

La boucle de travail écarte les identifiants déjà inscrits dans `qcm_reprises`. Une question
retouchée sans avoir été assez rééquilibrée ne revenait donc jamais, et les comptages
« 0 question biaisée restante » par UE ne portaient que sur les questions *jamais reprises*.
Une mesure de fin de semestre sans cette exclusion a trouvé **257 questions déjà reprises
qui dépassaient encore le seuil de 1,35** : UE 14 (110, pire cas 2,90), UE 19 (96, pire cas
2,65), UE 12 (44), UE 13 (6), UE 10 (1) — surtout les deux premières UE traitées, avant que
la méthode ne soit rodée, et le lot repris par une seconde session. Les 257 ont été reprises
une à une, par ordre de rapport décroissant.

**Requête de contrôle à utiliser désormais pour une UE, sans l'angle mort :**

```sql
select count(*) from questions_cours q join mesure_biais m on m.id = q.id
where q.ue_id = N and m.long_bonnes > 1.35 * m.long_fausses;
```

La boucle de travail peut d'ailleurs se passer de `qcm_reprises` : la mesure elle-même fait
sortir une question de la liste dès qu'elle est équilibrée, et la remet si elle ne l'est pas.

- **Priorité donnée aux S1** (11/12/2026) : les étudiants en ont besoin maintenant, les S2 passent
  en janvier. Reste donc, dans l'ordre : 2e année S1 (3 019 biaisées), 4e année S1 (3 860),
  5e année S1 (681).
- **4e année S1, en cours.** Sauvegarde faite pour les cinq UE (5 602 questions dans
  `qcm_avant_reprise`). Ordre de travail : Âges extrêmes (3,07), Infectiologie (2,29),
  Biothérapies (1,81), Toxicologie (1,81), Cardiologie (1,53).
  - **UE 5 Âges extrêmes : terminée.** 573 questions reprises sur 611 publiées, rapport
    **3,07 → 1,03**, 0 question biaisée. Vérification complète : aucune explication manquante
    ou vide, aucun désalignement explications/réponses, aucun index de bonne réponse invalide,
    aucun item vide ou en doublon. Équilibre des positions sur les QCM à réponse unique et
    4 items : 28 / 35 / 29 / 29.
  - Suivantes : Infectiologie (1 227 biaisées), Biothérapies (715), Toxicologie (793).
- **4e année S1, UE 7 Cardiologie : terminée (12 décembre 2026).** 552 questions biaisées
  reprises sur 945 publiées, rapport **1,72 en moyenne et 13,33 au pire → 1,035 en moyenne**,
  rapport maximal 1,35, 0 question biaisée. Les 945 questions étaient déjà sauvegardées dans
  `qcm_avant_reprise` avant le premier lot. Méthode inchangée : étoffer les distracteurs,
  déplacer le détail retiré d'un item dans son explication, ne jamais toucher aux index des
  bonnes réponses, et éviter les qualificatifs qui désignent la bonne réponse. Vérification
  complète : aucune explication manquante ou vide, aucun désalignement explications/réponses,
  aucun index invalide, aucun item vide ou en doublon, tous les QCM à 4 items et tous les QRM
  à 5. Équilibre des positions : 593 / 574 / 587 / 590 / 498.
- **4e année S1, UE 9 Toxicologie environnementale et addictologie : terminée (14 décembre 2026).**
  777 questions reprises sur 1 040 publiées, rapport **1,92 en moyenne et 7,50 au pire →
  1,014 en moyenne**, rapport maximal 1,35, 0 question biaisée. Les 1 040 questions étaient
  sauvegardées dans `qcm_avant_reprise` avant le premier lot. Une erreur d'alignement a été
  corrigée au passage : la question 1571 (parasites des eaux usées et des boues) portait
  `bonnes = {1,2,3,4}` alors que ses explications désignaient les items 0, 1, 2 et 4 ;
  même chose pour la question 2133 (cancer de l'ovaire), passée de `{1,2,3,4}` à `{0,1,3,4}`.
  Vérification complète : aucune explication manquante ou vide, aucun désalignement
  explications/réponses, aucun index invalide, aucun item vide ou en doublon, tous les QCM à
  4 items et tous les QRM à 5. Équilibre des positions : 796 / 778 / 781 / 789 / 774.
- **4e année S1, UE 6 Infectiologie : terminée (14 décembre 2026).** 1 227 questions reprises
  sur 1 645 publiées, rapport **1,97 en moyenne et 18,63 au pire → 0,882 en moyenne**, rapport
  maximal 1,35, 0 question biaisée. Les 1 645 questions étaient sauvegardées dans
  `qcm_avant_reprise` avant le premier lot. Trois défauts de contenu préexistants ont été
  corrigés au passage : la question 3831 (fièvre de Pontiac) avait ses explications décalées
  d'un rang, la question 4830 (paludisme congénital) portait un « Oui » sur un item faux, et la
  question 5072 (enfuvirtide) comportait une faute de frappe. Vérification complète : aucune
  explication manquante ou vide, aucun désalignement explications/réponses, aucun index
  invalide, aucun item vide ou en doublon. 294 QRM n'ont que 4 items et une question (4128) est
  un QCM à 5 items : ces écarts sont **préexistants** (`nb_items_change = 0` par rapport à
  `qcm_avant_reprise`), aucun item n'a été ajouté ni retiré. Équilibre des positions :
  928 / 942 / 926 / 925 / 558 (la position 5 est plus basse parce que seuls les QRM à 5 items
  en ont une).
- **4e année S1, UE 8 Biothérapies et vaccination : terminée (15 décembre 2026).** 715 questions
  reprises sur 1 361 publiées, rapport **1,96 en moyenne et 18,46 au pire → 0,854 en moyenne**,
  rapport maximal 1,35, 0 question biaisée. Les 1 361 questions étaient sauvegardées dans
  `qcm_avant_reprise` avant le premier lot. Vérification complète : aucune explication manquante
  ou vide, aucun désalignement explications/réponses, aucun index invalide, aucun item vide ou
  en doublon, tous les QCM à 4 items. 776 QRM n'ont que 4 items, écart **préexistant**
  (`nb_items_change = 0`, `nb_bonnes_changees = 0`). Équilibre des positions :
  841 / 795 / 820 / 835 / 49.
  - **Le S1 de 4e année est donc entièrement repris** : UE 6, 7, 8 et 9 à 0 question biaisée.
- **2e année S1, UE 23 Physique et formulation : terminée.** 622 questions reprises sur 742
  publiées, rapport **12,46 au pire → 1,07 en moyenne**, rapport maximal 1,34, 0 question
  biaisée. Le dernier lot a porté sur 46 questions déjà reprises une fois dont le rapport
  restait entre 1,36 et 1,50 : la correction a consisté à étoffer les distracteurs plutôt
  qu'à raccourcir la bonne réponse. Vérification complète : aucune explication manquante ou
  vide, aucun désalignement explications/réponses, aucun index de bonne réponse invalide,
  aucun item vide ou en doublon. Équilibre des positions sur les QCM à réponse unique et
  4 items : 140 / 162 / 165 / 165.
  - Restantes en 2e année S1 : Cycle de vie des produits de santé (749 biaisées),
    Hématologie-immunologie-microbiologie (615), Pharmacochimie (559),
    Sciences physicochimiques et analytiques (474).
- **Oubli repéré dans le plan : le S2 de 4e année.** Les UE 33 Droit, éthique et santé publique
  (310 biaisées, rapport moyen 3,07) et 34 Pharmacie clinique (1 097 biaisées, 3,27) ne
  figuraient dans aucune des listes de travail. À intégrer avec les autres S2.
- Cadence mesurée : environ 14 questions par lot, soit à peu près 170 questions par longue
  session de travail. Le S1 de 4e année représente donc plusieurs sessions.
- À faire après les S1 : les UE du semestre 2 de 3e année, puis le S2 de 2e année (déjà
  presque propre : 572 questions biaisées sur 4 475).

Les corrections sont immédiatement visibles par les étudiants : les QCM viennent de la base,
aucune mise en ligne n'est nécessaire.

## Reprise complète du S2 de 3e année (15 décembre 2026)

Travail demandé : reprendre les cinq UE du semestre 2 de 3e année en réévaluant le niveau de
chaque question, en insérant progressivement de plus en plus de QRM selon le niveau, et en
écrivant une explication par item pour les 6 543 questions publiées.

Règles appliquées, identiques pour les cinq UE :

- **Niveaux réévalués un par un** contre les définitions du site (`app/app.js:201`) : N1 les
  bases, N2 comprendre, N3 niveau examen.
- **Progression QRM par niveau** : environ 25 % de QRM en N1, 50 % en N2, 75 % en N3. Les QCM
  ont 4 items et une seule bonne réponse, les QRM 5 items et trois bonnes réponses.
- **Une explication par item**, vraie comme fausse, le détail de cours étant porté par
  l'explication d'un des items justes.
- **Biais de longueur** : rapport `long_bonnes / long_fausses` maintenu sous 1,35, calculé item
  par item avant écriture.
- **Positions mélangées** : les bonnes réponses étaient toutes rangées en tête (QRM) ou en
  dernier (QCM), ce qui était devinable sans lire, le moteur de série n'opérant aucun mélange
  (`app/app.js:780`). Une permutation aléatoire par question a été appliquée aux cinq UE, les
  explications suivant leur item. L'alignement est conservé.

Résultat au 15 décembre 2026, sur les 6 543 questions publiées :

| UE | Nom | Publiées | Biaisées | Rapport moyen | Rapport max |
|---|---|---|---|---|---|
| 11 | Pathologies et marqueurs en biologie clinique | 1 437 | 0 | 1,02 | 1,35 |
| 15 | Plaies et pansements | 1 138 | 0 | 0,99 | 1,34 |
| 16 | Pharmacocinétique et toxicologie | 1 063 | 0 | 1,01 | 1,34 |
| 17 | Neurologie et psychiatrie | 1 272 | 0 | 0,99 | 1,31 |
| 18 | Immunologie et cancérologie | 1 633 | 0 | 0,99 | 1,18 |

Répartition finale des niveaux : N1 1 777 questions dont 25,0 % de QRM, N2 3 079 dont 49,9 %,
N3 1 687 dont 75,0 %.

Vérification complète sur les 6 543 questions : aucune explication manquante, vide ou
désalignée, aucun index de bonne réponse invalide, aucun item vide ou en doublon, tous les QCM
à 4 items et une bonne réponse, tous les QRM à 5 items et trois bonnes réponses. Équilibre des
positions après mélange : QCM 814 / 829 / 827 / 827, QRM 1 961 / 1 928 / 1 945 / 1 991 / 1 913.

Comparaison avec la sauvegarde `qcm_avant_reprise` : 2 701 questions ont changé de type (QCM
devenu QRM ou l'inverse), 245 ont changé de niveau (106 montées, 139 descendues) et 249 ont vu
leur énoncé reformulé, le plus souvent pour qu'une question à réponse unique fonctionne en QRM.

Une question gardait une explication dépendante de l'ordre d'affichage après le mélange
(« les deux premiers », id 12000, UE 16) : elle a été réécrite.

- **Le S2 de 3e année est donc entièrement repris** : UE 11, 15, 16, 17 et 18 à 0 question
  biaisée.
- Restantes : 2e année S1 (UE 20 : 749, 28 : 615, 22 : 559, 24 : 474), 4e année S2 (UE 34 :
  1 097, 33 : 310), 5e année S1 (UE 39 : 378, 37 : 145, 38 : 79, 40 : 79), 2e année S2 (572).

---

## Reprise du S2 de 2e année — UE 25 Pharmacognosie (15 décembre 2026)

Nouveauté de ce semestre : **une explication par item** (`explications` jsonb), les
4 475 questions du S2 de 2e année n'en avaient aucune.

Règles appliquées, identiques aux UE précédentes :

- niveaux réévalués question par question (N1 « les bases », N2 « comprendre », N3 « niveau examen ») ;
- progression des QRM : **N1 ≈ 25 %, N2 ≈ 50 %, N3 ≈ 75 %** ;
- QCM = 4 items / 1 bonne, QRM = 5 items / 3 bonnes ;
- biais de longueur sous le seuil de 1,35 (vue `mesure_biais`) ;
- une explication par item, courte, dans le registre terse de la matière (items de 15 à 25 caractères) ;
- items sans dépendance de position, puis **mélange aléatoire des positions** en fin d'UE ;
- sauvegarde préalable des 540 lignes dans `qcm_avant_reprise`.

### Résultat

| Contrôle | Valeur |
|---|---|
| Questions publiées | 540 |
| Biaisées (> 1,35) | 0 |
| Ratio moyen bonnes/fausses | 0,99 |
| Ratio max | 1,17 |
| Sans explication par item | 0 |
| Explications désalignées | 0 |
| Explications vides | 0 |
| Sans bonne réponse | 0 |
| Index de bonne invalide | 0 |
| Items en doublon | 0 |
| Items vides | 0 |
| QCM non conformes (4/1) | 0 |
| QRM non conformes (5/3) | 0 |
| Non reprises | 0 |

### Répartition par niveau

| Niveau | Questions | dont QRM | % QRM |
|---|---|---|---|
| N1 | 132 | 33 | 25,0 % |
| N2 | 291 | 146 | 50,2 % |
| N3 | 117 | 88 | 75,2 % |

### Positions après mélange

- QCM (216) : A 69 · B 65 · C 72 · D 67
- QRM (324) : A 147 · B 154 · C 174 · D 160 · E 166

### Comparaison avec `qcm_avant_reprise`

- 212 changements de type (QCM ↔ QRM)
- 0 changement de niveau (les niveaux d'origine se sont tous révélés justes après réévaluation)
- 3 énoncés reformulés (32663, 32910, 33006)
- 540 questions sans explication par item avant la reprise, 0 après

### Points corrigés à la relecture

- 32798 : l'item `Aesculus hippocastanum` (marronnier) n'avait rien à faire dans une question sur
  le petit houx, remplacé par `Ilex aculeatus`.
- 33006 : 6 items dont 4 bonnes, ramené au format QRM 5/3, énoncé adapté.
- 32651 : explication « du premier » reformulée en « d'un autre composé », indépendante de l'ordre.
- 32910 : énoncé « Quel système le parasympathique met-il au repos ? » corrigé en
  « Quel organe le parasympathique ralentit-il ? ».

### Reste du S2 de 2e année

UE 27 Bases de physiologie (1 325), UE 29 Biodiversité (1 080), UE 21 Biochimie (855),
UE 26 Méthodes instrumentales (675) — 3 935 questions, toutes sans explication par item.

## UE 29 — Biodiversité et bioévolution (2e année, S2)

Reprise terminée le 16/12/2026. 1 080 questions publiées, toutes réécrites.

### Règles appliquées

- Sauvegarde intégrale dans `qcm_avant_reprise` avant toute écriture (1 080 lignes, insertion
  non destructive qui préserve les lignes de Pharmacognosie).
- Items réécrits à longueur quasi égale pour supprimer le biais de longueur (le moteur de séries
  rend `reponses` dans l'ordre de la base, sans mélange).
- Une explication par item, sur les 5 (QRM) ou 4 (QCM) propositions.
- Types réattribués : QCM 4 items / 1 bonne, QRM 5 items / 3 bonnes.
- Mélange des positions en fin d'UE, bonnes réponses et explications suivant leur item.
- Travail par lots de 16 questions dans l'ordre `cours_ordre, id`, 67 lots.

### Résultat des contrôles

| Contrôle | Valeur |
|---|---|
| Questions publiées | 1 080 |
| Questions biaisées (> 1,35) | 0 |
| Ratio moyen bonnes / fausses | 0,99 |
| Ratio maximal | 1,14 |
| Sans explication générale | 0 |
| Explications désalignées | 0 |
| Explications vides | 0 |
| Sans bonne réponse | 0 |
| Index de bonne réponse invalide | 0 |
| Items en doublon | 0 |
| Items vides | 0 |
| QCM hors format 4/1 | 0 |
| QRM hors format 5/3 | 0 |
| Questions non reprises | 0 |

### Répartition par niveau

| Niveau | Questions | QRM | Part de QRM |
|---|---|---|---|
| N1 | 316 | 79 | 25,0 % |
| N2 | 525 | 263 | 50,1 % |
| N3 | 239 | 178 | 74,5 % |

Total : 1 080 questions, 520 QRM.

### Positions des bonnes réponses après mélange

- QCM : A 154 · B 127 · C 134 · D 145
- QRM : A 306 · B 298 · C 321 · D 302 · E 333

### Comparaison avec `qcm_avant_reprise`

- 395 changements de type (393 QCM → QRM, 2 QRM → QCM)
- 17 changements de niveau après réévaluation (définitions simples descendues en N1,
  questions de raisonnement montées en N3)
- 0 énoncé reformulé
- 1 080 questions sans explication par item avant la reprise, 0 après

### Points corrigés à la relecture

- 31278 : « Quels sont les quatre modes de vie des champignons ? » comptait 4 bonnes réponses ;
  ramenée au format QRM 5/3 en gardant saprotrophe / parasite / symbiotique, le commensalisme
  étant nommé dans l'explication.
- Les 9 explications contenant un ordinal (« la deuxième », « la troisième paire ») ont été
  vérifiées une à une : toutes désignent un rang biologique ou une paire de ganglions, aucune ne
  dépend de la position de l'item.

### Reste du S2 de 2e année

UE 27 Bases de physiologie (1 325), UE 21 Biochimie (855), UE 26 Méthodes instrumentales (675)
— 2 855 questions, toutes sans explication par item.

## Campagne UE 27 — Bases de physiologie (2e année, S2)

1 325 questions publiées reprises une par une, dans l'ordre `cours_ordre, id`, par lots de
16 questions, du 17/12/2026. Mêmes règles que les campagnes Pharmacognosie et Biodiversité :

- QCM 4 items / 1 bonne réponse, QRM 5 items / 3 bonnes réponses ;
- longueur des items égalisée, ratio longueur moyenne des bonnes / longueur moyenne des fausses
  calculé avant chaque écriture et maintenu sous le seuil de biais de 1,35 ;
- une explication par item, jamais une explication globale ;
- énoncé conservé chaque fois que possible ;
- sauvegarde intégrale dans `qcm_avant_reprise` avant toute modification (1 325 lignes,
  insertion non destructive) ;
- mélange des positions à la fin de l'UE, le moteur de séries affichant `reponses` dans
  l'ordre de la base.

### Contrôles d'intégrité après mélange

| Contrôle | Résultat |
|---|---|
| Questions publiées | 1 325 |
| Questions biaisées (ratio > 1,35) | 0 |
| Ratio moyen bonnes / fausses | 1,014 |
| Ratio maximal | 1,33 |
| Sans explication par item | 0 |
| Explications désalignées | 0 |
| Explications vides | 0 |
| Sans bonne réponse | 0 |
| Index de bonne réponse invalide | 0 |
| Items en doublon | 0 |
| Items vides | 0 |
| QCM hors format 4/1 | 0 |
| QRM hors format 5/3 | 0 |
| Questions non reprises | 0 |
| Explication « oui » sur un item faux | 0 |
| Bonne réponse sans marqueur d'explication | 0 |

### Répartition par niveau

| Niveau | Questions | QRM | Part de QRM |
|---|---|---|---|
| N1 | 344 | 62 | 18,0 % |
| N2 | 619 | 159 | 25,7 % |
| N3 | 362 | 61 | 16,9 % |

Total : 1 325 questions, 282 QRM (21,3 %).

Les cibles habituelles (25 / 50 / 75 % de QRM selon le niveau) ne sont pas atteintes sur cette
UE : la physiologie se prête mal au format 5/3. Une très large part des questions porte sur une
valeur, un siège anatomique, une enzyme ou un transporteur uniques, pour lesquels il n'existe
qu'une seule bonne réponse vraie. Les niveaux ont été attribués d'après le contenu (définition,
mécanisme, raisonnement) et non d'après le format, plutôt que de gonfler artificiellement la
part de QRM en inventant de faux items corrects.

### Positions des bonnes réponses après mélange

- QCM : A 252 (24,2 %) · B 254 (24,4 %) · C 281 (26,9 %) · D 256 (24,5 %)
- QRM : A 166 · B 169 · C 163 · D 164 · E 184

### Comparaison avec `qcm_avant_reprise`

- 1 325 questions sauvegardées, 1 310 items réécrits (15 listes d'items déjà équilibrées
  conservées telles quelles, le mélange ayant redonné leur ordre d'origine)
- 78 changements de type (QRM à 2 ou 4 bonnes réponses ramenés au format, et inversement)
- 78 changements de niveau après réévaluation du contenu
- 29 énoncés reformulés, tous parce que leur formulation (« les deux », « les trois classes »,
  « dans quel ordre », « quelles hormones ») était incompatible avec le format 4/1 ou 5/3, ou
  dépendait de l'ordre d'affichage des items
- 1 325 questions sans explication par item avant la reprise, 0 après

### Points corrigés à la relecture

- 28633 : items réduits à des nombres nus (« 11 » contre « 3 »), ratio de longueur à 1,50 ;
  réécrits en « 11 familles », « 3 familles »…
- 29035 : bonne réponse « Une vasoconstriction périphérique » trop longue (ratio 1,38),
  raccourcie en « Une vasoconstriction ».
- 29390, 29594 : énoncés qui imposaient un ordre de citation (« de la lumière vers la chambre
  urinaire », « les deux missions ») reformulés, le mélange rendant l'ordre aléatoire.
- 29363, 29431, 29629, 29665, 29671, 29713, 29733, 29741, 29751, 29764, 29678 : questions dont
  le contenu ne comportait que deux faits vrais ou un seul, converties en QCM 4/1 avec énoncé au
  singulier plutôt que d'inventer un troisième item correct.
- Les 12 explications contenant un ordinal (« la première étape », « la 14e génération »,
  « après la première division ») ont été vérifiées une à une : toutes désignent un rang
  biologique, aucune ne dépend de la position de l'item.

### Reste du S2 de 2e année

UE 21 Biochimie (855), UE 26 Méthodes instrumentales (675) — 1 530 questions, toutes sans
explication par item.

## UE 21 Biochimie, biologie moléculaire et cellulaire — 2e année S2 (décembre 2026)

855 questions publiées, 855 reprises.

### Règles appliquées

Mêmes règles que pour les UE précédentes : QCM à 4 items et 1 réponse exacte, QRM à 5 items et
3 réponses exactes, une explication par item (« Oui : … » sur la bonne réponse, motif de
l'erreur sur chaque item faux), ratio de longueur moyen des bonnes réponses sur les fausses
maintenu sous 1,35, puis mélange aléatoire des positions sur toute l'UE.

### Contrôles d'intégrité après mélange

| Contrôle | Valeur |
|---|---|
| Questions publiées | 855 |
| Questions biaisées (ratio > 1,35) | 0 |
| Ratio de longueur moyen | 1,001 |
| Ratio maximal | 1,32 |
| Sans explications par item | 0 |
| Explications désalignées | 0 |
| Explications vides | 0 |
| Questions sans bonne réponse | 0 |
| Index de bonne réponse invalides | 0 |
| Items en doublon | 0 |
| Items vides | 0 |
| QCM hors format 4/1 | 0 |
| QRM hors format 5/3 | 0 |
| « Oui » sur un item faux | 0 |
| Bonne réponse sans « Oui » | 0 |
| Questions non reprises | 0 |

### Répartition

- Niveaux : N1 209, N2 464, N3 182
- QRM : 62 sur 855, soit 7,3 % (N1 5, N2 47, N3 10)
- Position de la bonne réponse (QCM) : 217 / 196 / 198 / 182

La part de QRM reste faible : la majorité des questions de biochimie du cours portent sur un
fait unique (une enzyme, un cofacteur, une localisation). Plutôt que d'inventer des items
corrects pour atteindre un quota, les questions à fait unique ont été laissées en QCM 4/1.

### Comparaison avec la sauvegarde

- 9 changements de type (QRM mal formés ramenés à QCM 4/1 faute de trois faits vrais)
- 0 changement de niveau : les niveaux d'origine ont été réévalués question par question et
  jugés corrects
- 46 énoncés reformulés, tous parce qu'ils appelaient une réponse par oui ou non, imposaient un
  ordre de citation ou disaient « les deux »/« les trois » de façon incompatible avec 4/1 ou 5/3
- 848 listes d'items réécrites
- 855 questions sans explication par item avant la reprise, 0 après

### Points corrigés à la relecture

- Les 5 explications contenant un ordinal (« la première oxydation », « la cinquième position
  de coordination », « elle vient en deuxième ») ont été vérifiées une à une : toutes désignent
  un rang biochimique ou une position de coordination, aucune ne dépend de la position de
  l'item.
- Plusieurs dizaines d'items numériques nus (« 3 NADH », « 2 ATP », « 70 eV ») ont été
  complétés (« 3 NADH produits », « 2 ATP consommés ») pour éviter qu'un chiffre isolé ne
  trahisse la bonne réponse par sa longueur.

## UE 26 Méthodes instrumentales, principes physiques — 2e année S2 (décembre 2026)

675 questions publiées, 675 reprises.

### Contrôles d'intégrité après mélange

| Contrôle | Valeur |
|---|---|
| Questions publiées | 675 |
| Questions biaisées (ratio > 1,35) | 0 |
| Ratio de longueur moyen | 0,996 |
| Ratio maximal | 1,32 |
| Sans explications par item | 0 |
| Explications désalignées | 0 |
| Explications vides | 0 |
| Questions sans bonne réponse | 0 |
| Index de bonne réponse invalides | 0 |
| Items en doublon | 0 |
| Items vides | 0 |
| QCM hors format 4/1 | 0 |
| QRM hors format 5/3 | 0 |
| « Oui » sur un item faux | 0 |
| Bonne réponse sans « Oui » | 0 |
| Questions non reprises | 0 |

### Répartition

- Niveaux : N1 179, N2 308, N3 188
- QRM : 117 sur 675, soit 17,3 % (N1 17, N2 86, N3 14)
- Position de la bonne réponse (QCM) : 123 / 138 / 163 / 134

### Comparaison avec la sauvegarde

- 1 changement de type (QRM à deux faits vrais ramené à QCM 4/1)
- 0 changement de niveau après réévaluation
- 6 énoncés reformulés (questions par oui ou non : loi de Beer-Lambert en IR, coexistence
  synthèse/bêta-oxydation, polarisation de la lumière naturelle, maximum d'émission, colonne
  capillaire pleine ou creuse, photoluminescence)
- 667 listes d'items réécrites
- 675 questions sans explication par item avant la reprise, 0 après

### Points corrigés à la relecture

- 30012 et 30069 : ratios de 1,348 et 1,338, à la limite du seuil ; items faux allongés pour
  revenir à 1,17 et 1,08.
- Les 2 explications contenant un ordinal (« le quatrième [nombre quantique] », « c'est la
  deuxième espèce ») désignent un rang conceptuel, pas une position d'item.
- Nombreux items courts à symboles (« E = hν », « 1/λ⁴ », « m/z de 69 », « A < 0,05 ») préfixés
  (« Le calcul… », « En… », « Un m/z de… », « A inférieure à… ») pour égaliser les longueurs.

### Reste à faire

Les UE de 3e, 4e et 5e année (3e année S1 et suivantes) ont déjà des explications par item et
pas de biais de longueur mesurable ; il n'y reste que la mise au format QRM 5/3 des questions
à 2 ou 4 réponses exactes.

## UE 34 Pharmacie clinique et UE 33 Droit, éthique et santé publique (4e année S2)

Reprise intégrale des deux UE du semestre 2 de 4e année, les seules UE de S2 encore biaisées.
Sauvegarde préalable dans `qcm_avant_reprise` : 1 348 questions pour l'UE 34 et 382 pour
l'UE 33, soit 1 730 lignes ajoutées (28 548 au total dans la table).

### Règles appliquées

- 4 items et 1 seule bonne réponse par QCM, items réécrits un par un.
- Bonne réponse jamais la plus longue : ratio longueur moyenne bonne / longueur moyenne fausses
  calculé pour chaque question et maintenu sous 1,35.
- Une explication par item : « Oui : … » sur la bonne réponse, motif de l'erreur sur chaque item
  faux, sans référence à une position.
- Niveau réévalué (N1 / N2 / N3) question par question.
- Énoncés par oui ou non reformulés en questions ouvertes.
- Mélange aléatoire des positions en fin d'UE, explications et index des bonnes réponses
  déplacés avec les items.

### Contrôles d'intégrité

| Contrôle | UE 34 | UE 33 |
|---|---|---|
| Questions publiées | 1 348 | 382 |
| Questions biaisées (ratio > 1,35) | 0 | 0 |
| Ratio moyen | 1,003 | 0,940 |
| Ratio maximum | 1,304 | 1,275 |
| Questions sans explication | 0 | 0 |
| Explications désalignées | 0 | 0 |
| Explications vides | 0 | 0 |
| Questions sans bonne réponse | 0 | 0 |
| Index de bonne réponse invalides | 0 | 0 |
| Items en doublon | 0 | 0 |
| Items vides | 0 | 0 |
| QCM hors format 4/1 | 0 | 0 |
| « Oui » sur un item faux | 0 | 0 |
| Bonne réponse sans « Oui » | 0 | 0 |
| Énoncés par oui ou non restants | 0 | 0 |
| Questions non reprises | 0 | 0 |

### Répartition

- UE 34 — niveaux : N1 338, N2 673, N3 337 ; positions après mélange : 330 / 375 / 308 / 335.
- UE 33 — niveaux : N1 97, N2 188, N3 97 ; positions après mélange : 95 / 101 / 102 / 84.
- Aucune QRM dans ces deux UE : les deux sont intégralement en QCM 4/1.

### Comparaison avec la sauvegarde

- UE 34 : 1 344 listes d'items réécrites sur 1 348, 24 énoncés reformulés, 1 changement de
  niveau, 0 changement de type. Les 4 questions dont la liste d'items est identique à l'avant
  sont des listes très courtes (nombres, sigles) retombées sur le même ordre après mélange.
- UE 33 : 381 listes d'items réécrites sur 382, 9 énoncés reformulés.

### Points corrigés à la relecture

- Biais initial extrême dans l'UE 34 : la bonne réponse était souvent une phrase complète face à
  des items faux de deux ou trois mots. Les items faux ont été allongés en restant plausibles
  (« Une constipation nette », « Environ 150 cm », « Les antibiotiques courants ») et les bonnes
  réponses raccourcies.
- Énoncés reformulés en questions ouvertes : substitution apixaban/rivaroxaban dans l'AOMI,
  AINS dans les MICI, chirurgie des MICI, anti-TNF et tuberculose active, csDMARDs face aux
  thérapies ciblées, bêtabloquants dans la BPCO, mélange au biberon, doublement de dose après
  oubli, prise en charge des franchises par la complémentaire, nature juridique d'AXA, acte sans
  nécessité thérapeutique, durée du statut de produit innovant, marge d'action de l'ARS, portée
  de l'avis de la HAS, périmètre de la T2A, lien cotisations/risques en système bismarckien.
- Fautes d'énoncé corrigées : « que envisage-t-on » (16028), « Pourquoi faut-il ne pas
  prescrire » (16042), antibiotique « sans facteur de risque » complété en « en l'absence de
  facteur de risque » (16131).
- Les occurrences de « première / deuxième / troisième » dans les explications sont médicales
  (première intention, deuxième trimestre, troisième bruit) et non des renvois de position ;
  aucune explication ne dépend de l'ordre des items.

### Reste à faire

Tous les semestres 2 de la 2e à la 5e année sont désormais repris. Restent les UE de semestre 1
de 3e, 4e et 5e année, qui ont déjà des explications par item et pas de biais de longueur
mesurable : il n'y subsiste que la mise au format QRM 5/3 des questions à 2 ou 4 réponses
exactes.

## 5e année, semestre 1 — UE 37, 38, 39, 40 (19/12/2026)

Reprise intégrale des quatre UE du semestre 1 de 5e année, soit 940 questions publiées :
UE 37 (205), UE 38 (107), UE 39 Exploiter et gérer une officine (494) et UE 40 (134).
Sauvegarde préalable dans `qcm_avant_reprise` : 940 lignes copiées, portant la table de
sauvegarde à 29 488 lignes.

### Règles appliquées
- QCM : 4 items, 1 seule réponse exacte. QRM : 5 items, 3 réponses exactes.
- Chaque item réécrit pour que la bonne réponse ne soit jamais la plus longue
  (ratio longueur bonne/fausses recalculé à la main, maintenu sous 1,35).
- Une explication par item : « Oui : … » sur la bonne, motif de l'erreur sur chaque fausse.
- Niveau réévalué (N1/N2/N3) sur l'ensemble des questions.
- Énoncés fermés (oui/non) reformulés en questions ouvertes.
- QRM à 2 ou 4 réponses exactes recoupés en 5/3, ou convertis en QCM 4/1 quand le cours
  ne fournit pas trois affirmations exactes (cas de la suspension temporaire, id 17387).
- Mélange aléatoire des positions des items une fois chaque UE terminée.

### Contrôles d'intégrité

| Contrôle | UE 37 | UE 38 | UE 39 | UE 40 |
|---|---|---|---|---|
| Questions publiées | 205 | 107 | 494 | 134 |
| Biaisées (ratio > 1,35) | 0 | 0 | 0 | 0 |
| Ratio moyen | 0,889 | 0,885 | 0,991 | 0,853 |
| Ratio maximal | 1,238 | 1,273 | 1,343 | 1,200 |
| Sans explication | 0 | 0 | 0 | 0 |
| Explications désalignées | 0 | 0 | 0 | 0 |
| Explications vides | 0 | 0 | 0 | 0 |
| Sans bonne réponse | 0 | 0 | 0 | 0 |
| Index invalides | 0 | 0 | 0 | 0 |
| Items en doublon | 0 | 0 | 0 | 0 |
| Items vides | 0 | 0 | 0 | 0 |
| Format QCM non conforme | 0 | 0 | 0 | 0 |
| Format QRM non conforme | 0 | 0 | 0 | 0 |
| Non enregistrées comme reprises | 0 | 0 | 0 | 0 |
| « Oui » sur un item faux | 0 | 0 | 0 | 0 |
| Bonne réponse sans « Oui » | 0 | 0 | 0 | 0 |
| Énoncés fermés restants | 0 | 0 | 0 | 0 |

### Répartition

| | UE 37 | UE 38 | UE 39 | UE 40 |
|---|---|---|---|---|
| N1 / N2 / N3 | 52 / 101 / 52 | 28 / 52 / 27 | 126 / 242 / 126 | 35 / 64 / 35 |
| QCM / QRM | 167 / 38 | 84 / 23 | 378 / 116 | 115 / 19 |
| Position de la bonne réponse (QCM) | 46 / 34 / 43 / 44 | 23 / 29 / 17 / 15 | 112 / 98 / 92 / 76 | 28 / 28 / 40 / 19 |

### Comparaison avec la sauvegarde

| | UE 37 | UE 38 | UE 39 | UE 40 |
|---|---|---|---|---|
| Questions comparées | 205 | 107 | 494 | 134 |
| Changements de type | 4 | 2 | 1 | 6 |
| Changements de niveau | 0 | 1 | 0 | 0 |
| Énoncés reformulés | 11 | 6 | 47 | 6 |
| Listes d'items réécrites | 204 | 107 | 494 | 133 |

### Points corrigés à la relecture
- UE 39 : 66 QRM étaient restés au format 5 items / 4 réponses exactes (ou 5/2) après la
  première passe. Tous recoupés en 5/3 en remplaçant un item vrai par un distracteur clair,
  sauf l'id 17387 converti en QCM 4/1.
- UE 39 : 38 questions dont la bonne réponse restait la plus longue après le mélange
  (ratio jusqu'à 2,77 pour l'id 17183). Items faux allongés jusqu'à repasser sous 1,35.
- UE 39, id 17029 : un item exact de trop (« Une finalité précise ») portant une explication
  « Oui : … » hors des bonnes réponses, remplacé par un distracteur.
- UE 39 : second mélange des positions après ces corrections.

### Reste à faire
Avec les quatre UE de 5e année, le chantier « biais de longueur » est terminé pour les UE
qui en souffraient. Restent les UE de semestre 1 de 2e, 3e et 4e année (UE 20, 22, 23, 24,
28 ; UE 10, 12, 13, 14, 19 ; UE 5, 6, 7, 8, 9), qui portent déjà des explications par item :
il y subsiste surtout la mise au format QRM 5/3 et, pour les UE de 2e année, la reprise des
biais de longueur mesurés en novembre.

## Semestre 1 de 2e année (UE 24, 22, 23, 28, 20)

Reprise intégrale des QCM du semestre 1 de 2e année : 3 658 questions publiées, toutes
sauvegardées dans `qcm_avant_reprise` avant modification et tracées dans `qcm_reprises`.

### Règles appliquées
- QCM : 4 items, 1 seule réponse exacte. QRM : 5 items, exactement 3 réponses exactes.
  Les QRM à 2, 4 ou 5 réponses exactes ont été recoupés en 5/3, en remplaçant les items
  vrais excédentaires par des distracteurs clairs ou en les écartant explicitement.
- Niveau (N1/N2/N3) réévalué question par question.
- Items réécrits pour que la bonne réponse ne soit jamais la plus longue : ratio
  longueur moyenne des bonnes / longueur moyenne des fausses maintenu sous 1,35.
- Une explication par item : « Oui : … » sur la bonne réponse, motif de l'erreur sur
  chaque item faux.
- Énoncés fermés (oui/non) reformulés en questions ouvertes.
- Mélange aléatoire des positions une fois l'UE terminée, puis nouvelle passe de
  correction des biais réapparus au mélange.

### Contrôles d'intégrité
| Contrôle | UE 24 | UE 22 | UE 23 | UE 28 | UE 20 |
|---|---|---|---|---|---|
| Questions publiées | 746 | 696 | 742 | 993 | 1103 |
| Questions biaisées | 0 | 0 | 0 | 0 | 0 |
| Ratio moyen | 1,041 | 1,063 | 1,064 | 1,023 | 1,030 |
| Ratio maximal | 1,350 | 1,350 | 1,344 | 1,348 | 1,350 |
| Explications désalignées | 0 | 0 | 0 | 0 | 0 |
| Explications vides | 0 | 0 | 0 | 0 | 0 |
| Questions sans bonne réponse | 0 | 0 | 0 | 0 | 0 |
| Index de réponse invalides | 0 | 0 | 0 | 0 | 0 |
| Items en doublon | 0 | 0 | 0 | 0 | 0 |
| QCM hors format 4/1 | 0 | 0 | 0 | 0 | 0 |
| QRM hors format 5/3 | 0 | 0 | 0 | 0 | 0 |
| « Oui » sur un item faux | 0 | 0 | 0 | 0 | 0 |
| Bonne réponse sans « Oui » | 0 | 0 | 0 | 0 | 0 |
| Énoncés fermés restants | 0 | 0 | 0 | 0 | 0 |
| Questions non reprises | 0 | 0 | 0 | 0 | 0 |

### Répartition
| | UE 24 | UE 22 | UE 23 | UE 28 | UE 20 |
|---|---|---|---|---|---|
| N1 | 188 | 173 | 180 | 247 | 299 |
| N2 | 362 | 342 | 370 | 492 | 504 |
| N3 | 196 | 181 | 192 | 254 | 300 |
| QCM | 632 | 620 | 632 | 834 | 917 |
| QRM | 114 | 76 | 110 | 159 | 186 |

Positions de la bonne réponse pour les 917 QCM de l'UE 20 : 216 / 261 / 238 / 202.

### Comparaison avec la sauvegarde
| | UE 24 | UE 22 | UE 23 | UE 28 | UE 20 |
|---|---|---|---|---|---|
| Questions comparées | 746 | 696 | 742 | 993 | 1103 |
| Changements de type | 1 | 0 | 0 | 0 | 0 |
| Changements de niveau | 0 | 0 | 1 | 1 | 0 |
| Énoncés reformulés | 12 | 137 | 35 | 182 | 174 |
| Listes d'items réécrites | 745 | 693 | 742 | 992 | 1102 |

### Points corrigés à la relecture
- UE 28, id 27503 : QRM resté à 5 items / 2 réponses exactes, recoupé en 5/3 (LMC et
  BCR-ABL, Vaquez et JAK2 V617F, thrombocytémie essentielle et JAK2).
- UE 28 : 4 énoncés fermés subsistant après le mélange, reformulés en questions ouvertes
  (ids 27608, 27657, 27528, 27665).
- UE 28 : 203 questions redevenues biaisées après le mélange (ratio jusqu'à 2,494),
  corrigées en six lots par allongement des seuls items faux.
- UE 28, id 28075 : l'énoncé situait l'action des cytokines pyrogènes sur le thalamus,
  corrigé en hypothalamus.
- UE 20 : de nombreux QRM étaient à 4 ou 5 réponses exactes, tous recoupés en 5/3.
- UE 20 : 203 questions redevenues biaisées après le mélange (ratio jusqu'à 2,221),
  corrigées en six lots.
- UE 20, id 26588 : énoncé fermé sur le QSAR reformulé en question ouverte.
- UE 20, id 26379 : un cinquième item exact (la HAS) portait une explication « Oui : … »
  hors des bonnes réponses, écarté explicitement de la série.

### Reste à faire
Le semestre 1 de 2e année est terminé. Restent les semestres 1 de 3e et 4e année
(UE 10, 12, 13, 14, 19 ; UE 5, 6, 7, 8, 9).

## Semestre 1 de 3e année (UE 10, 12, 13, 14, 19)

Reprise complète des QCM du semestre 1 de 3e année : UE 10 (Pharmacie clinique),
UE 12 (Pathologies et thérapeutiques générales), UE 13 (Génétique et biotechnologies
en santé), UE 14 (Infectiologie) et UE 19 (Maladies métaboliques), soit 5 918 questions
publiées.

### Règles appliquées
- QCM : 4 items, une seule réponse exacte ; QRM : 5 items, trois réponses exactes.
- Niveau (N1 / N2 / N3) réévalué question par question.
- Items réécrits pour que la bonne réponse ne soit jamais la plus longue (ratio de
  longueur moyenne bonnes / fausses maintenu sous 1,35).
- Une explication par item : « Oui : … » sur chaque réponse exacte, motif de l'erreur
  sur chaque item faux, « Exact(e) mais écarté(e) de cette série. » sur un item vrai
  rétrogradé pour tenir le format 5/3.
- Énoncés fermés (oui / non) et énoncés tronqués reformulés en questions ouvertes.
- Positions des items mélangées une fois toute l'UE réécrite, le moteur de séries
  affichant les réponses dans l'ordre de la base.

### Contrôles d'intégrité
| | UE 10 | UE 12 | UE 13 | UE 14 | UE 19 |
|---|---|---|---|---|---|
| Questions publiées | 1009 | 1377 | 1061 | 1321 | 1150 |
| Questions biaisées | 0 | 0 | 0 | 0 | 0 |
| Ratio moyen | 1,021 | 1,022 | 1,003 | 1,025 | 1,055 |
| Ratio maximal | 1,343 | 1,350 | 1,348 | 1,348 | 1,350 |
| Explications désalignées | 0 | 0 | 0 | 0 | 0 |
| Explications vides | 0 | 0 | 0 | 0 | 0 |
| Questions sans bonne réponse | 0 | 0 | 0 | 0 | 0 |
| Index invalides | 0 | 0 | 0 | 0 | 0 |
| Items en doublon | 0 | 0 | 0 | 0 | 0 |
| QCM hors format | 0 | 0 | 0 | 0 | 0 |
| QRM hors format | 0 | 0 | 0 | 0 | 0 |
| « Oui » sur un item faux | 0 | 0 | 0 | 0 | 0 |
| Bonne réponse sans « Oui » | 0 | 0 | 0 | 0 | 0 |
| Énoncés fermés | 0 | 0 | 0 | 0 | 0 |
| Questions non reprises | 0 | 0 | 0 | 0 | 0 |

### Répartition
| | UE 10 | UE 12 | UE 13 | UE 14 | UE 19 |
|---|---|---|---|---|---|
| N1 / N2 / N3 | 254 / 508 / 247 | 345 / 677 / 355 | 279 / 510 / 272 | 332 / 659 / 330 | 287 / 560 / 303 |
| QCM / QRM | 703 / 306 | 991 / 386 | 810 / 251 | 1004 / 317 | 710 / 440 |
| Positions de la bonne réponse (QCM) | 169 / 192 / 158 / 184 | 261 / 256 / 231 / 243 | 190 / 215 / 189 / 216 | 241 / 267 / 254 / 242 | 173 / 195 / 177 / 165 |

### Comparaison avec la sauvegarde
| | UE 10 | UE 12 | UE 13 | UE 14 | UE 19 |
|---|---|---|---|---|---|
| Questions comparées | 1009 | 1377 | 1061 | 1321 | 1150 |
| Changements de type | 0 | 0 | 0 | 0 | 0 |
| Changements de niveau | 0 | 1 | 1 | 2 | 1 |
| Énoncés reformulés | 44 | 71 | 48 | 243 | 147 |
| Listes d'items réécrites | 1009 | 1377 | 1061 | 1319 | 1150 |

### Points corrigés à la relecture
- UE 10, id 22214 : « Jamais de quadrithérapie » et « Toujours quadrithérapie » étaient
  toutes deux exactes, question recoupée pour ne garder que les trois items cohérents.
- UE 10, id 21502 : un item portant « Exact mais écarté de cette série. » figurait dans
  les bonnes réponses, retiré de la liste.
- UE 12, id 19427 : l'explication attribuait le retrait de la ranitidine à son noyau
  furane, corrigée en nitrosamines.
- UE 12, id 19202 : énoncé élargi aux anticorps ciblant la voie de l'interleukine 5,
  pour que le benralizumab (anti-IL-5R) compte comme réponse exacte.
- UE 13, id 20802 : énoncé tronqué (« Quelles cellules ne réplicant pas… ») reformulé.
- UE 13, id 21145 : l'Hb O-Arab, exacte, était comptée comme fausse ; elle est désormais
  écartée explicitement de la série.
- UE 14 : 582 questions issues d'une passe antérieure portaient des explications justes
  mais sans le préfixe « Oui : » sur les réponses exactes ; préfixe ajouté sans toucher
  au texte.
- UE 14 : 5 énoncés fermés subsistants reformulés (ids 18642, 18138, 18057, 18478, 18534).
- UE 14, id 17882 : QRM à 4 items, complété à 5 (un examen normal n'élimine pas le
  diagnostic).
- UE 19 : de nombreux QRM étaient à 2 ou 4 réponses exactes, tous recoupés en 5/3.
- UE 19, id 23226 : une explication surnuméraire violait la contrainte d'alignement,
  corrigée avant écriture.
- Après le mélange des positions, 8 questions biaisées en UE 13, 13 en UE 14 et 18 en
  UE 19 ont été reprises par allongement des seuls items faux.

### Reste à faire
Les semestres 1 de 2e et de 3e année sont terminés.

## Semestre 1 de 4e année (UE 5, 6, 7, 8, 9)

Reprise complète des QCM du semestre 1 de 4e année : UE 5 (Âges extrêmes de la vie),
UE 6 (Infectiologie), UE 7 (Cardiologie), UE 8 (Biothérapies et vaccination) et
UE 9 (Toxicologie environnementale et addictologie), soit 5 592 questions publiées.

### Règles appliquées
- QCM : 4 items, une seule réponse exacte ; QRM : 5 items, trois réponses exactes.
- Niveau (N1 / N2 / N3) réévalué question par question.
- Items réécrits pour que la bonne réponse ne soit jamais la plus longue (ratio de
  longueur moyenne bonnes / fausses maintenu sous 1,35).
- Une explication par item : « Oui : … » sur chaque réponse exacte, motif de l'erreur
  sur chaque item faux, « Vraie, mais écartée de cette série. » sur un item vrai
  rétrogradé pour tenir le format 5/3.
- Énoncés fermés (oui / non) et énoncés tronqués reformulés en questions ouvertes.
- Positions des items mélangées une fois toute l'UE réécrite, le moteur de séries
  affichant les réponses dans l'ordre de la base.

### Contrôles d'intégrité
| | UE 5 | UE 6 | UE 7 | UE 8 | UE 9 |
|---|---|---|---|---|---|
| Questions publiées | 611 | 1645 | 945 | 1361 | 1040 |
| Questions biaisées | 0 | 0 | 0 | 0 | 0 |
| Ratio moyen | 0,996 | 0,977 | 0,995 | 0,952 | 1,013 |
| Ratio maximal | 1,344 | 1,344 | 1,350 | 1,350 | 1,325 |
| Explications désalignées | 0 | 0 | 0 | 0 | 0 |
| Explications vides | 0 | 0 | 0 | 0 | 0 |
| Questions sans bonne réponse | 0 | 0 | 0 | 0 | 0 |
| Index invalides | 0 | 0 | 0 | 0 | 0 |
| Items en doublon | 0 | 0 | 0 | 0 | 0 |
| QCM hors format | 0 | 0 | 0 | 0 | 0 |
| QRM hors format | 0 | 0 | 0 | 0 | 0 |
| « Oui » sur un item faux | 0 | 0 | 0 | 0 | 0 |
| Bonne réponse sans « Oui » | 0 | 0 | 0 | 0 | 0 |
| Énoncés fermés | 0 | 0 | 0 | 0 | 0 |
| Questions non reprises | 0 | 0 | 0 | 0 | 0 |

### Répartition
| | UE 5 | UE 6 | UE 7 | UE 8 | UE 9 |
|---|---|---|---|---|---|
| N1 | 157 | 405 | 243 | 341 | 263 |
| N2 | 297 | 825 | 457 | 679 | 514 |
| N3 | 157 | 415 | 245 | 341 | 263 |
| QCM | 121 | 638 | 257 | 518 | 79 |
| QRM | 490 | 1007 | 688 | 843 | 961 |
| Position 1 | 32 | 139 | 52 | 141 | 24 |
| Position 2 | 31 | 169 | 62 | 112 | 12 |
| Position 3 | 30 | 159 | 72 | 130 | 24 |
| Position 4 | 28 | 171 | 71 | 135 | 19 |

### Points corrigés à la relecture
- UE 6, id 4062 : énoncé fermé reformulé en question ouverte.
- UE 7, id 71 : « Dans les artérioles, c'est surtout l'endothélium qui prédomine »
  était faux, item remplacé par une proposition portant sur les capillaires.
- UE 7, id 583 : l'hypokaliémie était comptée fausse pour les diurétiques de l'anse et
  thiazidiques, rendue exacte.
- UE 7, id 254 : « Diminution du retour veineux » dans l'insuffisance cardiaque droite,
  item reformulé en signes de stase veineuse.
- UE 7 : 172 questions d'une passe antérieure portaient des explications justes sans le
  préfixe « Oui : » sur les réponses exactes ; préfixe ajouté sans toucher au texte.
- UE 8, id 2834 : l'affirmation selon laquelle la transcriptase inverse n'existe que
  chez les virus a été retirée.
- UE 8, id 3209 : la granulomatose septique chronique était présentée comme un défaut
  de production des polynucléaires, corrigée en défaut fonctionnel de la bactéricidie.
- UE 8, ids 3401, 3407, 3470 : énoncés annonçant un nombre fixe d'items (« les quatre
  couches… ») reformulés, le format 5/3 n'en retenant que trois.
- UE 8, ids 3334 et 3503 : énoncés fermés reformulés en questions ouvertes.
- UE 9, id 1515 : énoncé fermé reformulé en question ouverte.
- UE 9, id 1108 : mention « (important ++) » retirée de l'énoncé.
- UE 9 : 695 QRM issus d'une passe antérieure étaient au format 5 items / 4 réponses
  exactes ; un item vrai par question a été rétrogradé avec la mention « Vraie, mais
  écartée de cette série. », puis 65 explications ont reçu le préfixe « Oui : ».
- Après le mélange des positions, 76 questions biaisées en UE 8 et 16 en UE 9 ont été
  reprises par allongement des seuls items faux.

### Reste à faire
Les semestres 1 et 2 de 2e année, le semestre 1 de 3e année, le semestre 1 de 4e année
et la 5e année sont terminés.
