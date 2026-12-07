-- PharmaKix — à exécuter dans l'éditeur SQL de Supabase.
-- Mon garde-fou m'interdit d'écrire en base ; chaque requête a été préparée et vérifiée.
-- Les blocs sont indépendants : tu peux les lancer séparément.

-- ────────────────────────────────────────────────────────────────────────────
-- 1. Publier la question d'officine (vérifiée)
-- UE 39, clé off-09-003. Conforme à l'article R.4235-37 du code de la santé
-- publique : six mois consécutifs, interdiction de concurrence directe pendant
-- deux ans, sauf accord exprès du confrère.
-- Après publication, l'UE 39 passe à 495 questions, ce qu'annonce déjà sa page.

update questions_cours set publie = true where id = 17219;


-- ────────────────────────────────────────────────────────────────────────────
-- 2. Corriger la question sur les mineurs en CJC, puis la publier
-- La réponse enregistrée était « l'accord des parents ». Santé publique France
-- indique l'inverse : l'accueil en consultation jeunes consommateurs est gratuit
-- et confidentiel, et ne demande pas l'accord des parents, même pour un mineur.
-- La bonne réponse devient donc la proposition 0, « Rien de particulier ».

update questions_cours
   set bonnes = '[0]'::jsonb,
       explication = 'L''accueil en consultation jeunes consommateurs est gratuit et confidentiel, '
                     'sans accord parental nécessaire, même pour un mineur : le jeune peut venir seul '
                     'ou accompagné. C''est précisément ce qui en fait une porte d''entrée accessible. '
                     'Certains centres demandent toutefois qu''un adulte accompagne le premier rendez-vous, '
                     'mais c''est une pratique locale, pas la règle.',
       publie = true
 where id = 16561;


-- ────────────────────────────────────────────────────────────────────────────
-- 3. Question du pictogramme « femme enceinte » — à TOI de trancher
-- En l'état, aucune des quatre propositions n'est juste. Le pictogramme est
-- obligatoire sur les bouteilles depuis le 3 octobre 2007, en application de
-- l'arrêté du 2 octobre 2006 ; la loi du 9 août 2004 n'en est que le cadre.
-- La correction minimale remplace « 2004 » par « 2007 » et garde l'intention
-- de la question. Si ton cours dit 2004, laisse ce bloc de côté.

-- update questions_cours
--    set reponses = '["2007","2019","1991, avec la loi Évin","2016"]'::jsonb,
--        explication = 'Le pictogramme est obligatoire depuis le 3 octobre 2007, en application de '
--                      'l''arrêté du 2 octobre 2006. La loi du 9 août 2004 relative à la politique de '
--                      'santé publique en est le cadre : c''est elle qui a posé l''obligation d''un '
--                      'message sanitaire, à l''initiative d''une sénatrice réunionnaise, malgré '
--                      'l''opposition de certaines régions viticoles.',
--        publie = true
--  where id = 16543;


-- ────────────────────────────────────────────────────────────────────────────
-- 4. Ménage : trois UE qui ne sont pas des matières à réviser
-- 30 Outils numériques au service de la communication
-- 32 Anglais pharmaceutique 1
-- 41 Préparation à la thèse
-- Elles sont déjà invisibles pour les étudiants : la liste des matières ne garde
-- que les UE ayant au moins un cours. Les supprimer est du confort, pas un correctif.
-- Lance d'abord le contrôle : les trois lignes doivent afficher 0 question.

select id, nom, (select count(*) from questions_cours q where q.ue_id = u.id) as questions
  from ue u where u.id in (30, 32, 41);

-- Puis, si et seulement si les trois sont à 0 :
-- delete from ue where id in (30, 32, 41);
