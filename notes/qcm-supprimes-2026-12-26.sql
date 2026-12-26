-- 3 QCM supprimés le 26/12/2026 à la demande de Sacha.
-- Elles étaient non publiées (aucun étudiant ne les a vues), sans explications par item,
-- et deux d'entre elles sont factuellement douteuses (voir les commentaires).
-- Pour les restaurer : exécuter ce fichier.

-- UE 40 · Santé publique et prévention · Politiques sociales et populations vulnérables : addictions
-- Douteuse : 2004 est l'année de la loi de santé publique ; le pictogramme n'est devenu
-- obligatoire sur les contenants qu'avec l'arrêté du 2 octobre 2006, appliqué en 2007.
insert into questions_cours
  (id, ue_id, cours, cours_ordre, categorie, type, enonce, reponses, bonnes, explication,
   difficulte, annee_univ, premium, publie, cle, partie, partie_ordre, explications)
values
  (16543, 40, 'Politiques sociales et populations vulnérables : addictions', 1, 'cours', 'qcm',
   'Depuis quand le pictogramme « femme enceinte » est-il présent sur les bouteilles d''alcool ?',
   '["2004","2019","1991, avec la loi Évin","2016"]'::jsonb, '{0}',
   'Le pictogramme est en place depuis 2004, à l''initiative d''une sénatrice réunionnaise, malgré l''opposition de certaines régions viticoles.',
   2, '2025-2026', false, false, 'spp-01-020', 'Santé publique et prévention', 1, null),

-- Douteuse : les consultations jeunes consommateurs en CSAPA sont gratuites et anonymes,
-- et accessibles au mineur sans accord parental.
  (16561, 40, 'Politiques sociales et populations vulnérables : addictions', 1, 'cours', 'qcm',
   'Pour un mineur, que faut-il pour consulter en consultation jeunes consommateurs au CSAPA ?',
   '["Rien de particulier","Une ordonnance du médecin traitant","L''accord des parents","Un signalement au juge"]'::jsonb, '{2}',
   'Les mineurs y ont accès avec l''accord des parents. Le CAARUD, lui, intervient en prévention sans autorisation parentale.',
   2, '2025-2026', false, false, 'spp-01-038', 'Santé publique et prévention', 1, null),

-- UE 39 · Exploiter et gérer une officine
  (17219, 39, 'Les bases de l''environnement juridique de l''officine', 9, 'cours', 'qcm',
   'Un adjoint a travaillé plus de 6 mois chez un confrère. Que lui interdit la déontologie ?',
   '["De s''installer dans la même zone de chalandise pendant 2 ans, sauf si le confrère l''en décharge","De travailler à nouveau comme adjoint","De s''installer dans la même région pendant 10 ans","Rien"]'::jsonb, '{0}',
   'Le choix des officines où l''on travaille aura donc un impact sur ses possibilités d''installation.',
   2, '2025-2026', true, false, 'off-09-003', 'Exploiter et gérer une officine', 9, null);
