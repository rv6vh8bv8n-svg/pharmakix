-- Question 17219 (UE 39, « Les bases de l'environnement juridique de l'officine », clé off-09-003).
-- Écrite le 28 novembre, jamais publiée. Contenu vérifié : conforme à l'article R.4235-37 du code
-- de la santé publique (six mois consécutifs, interdiction de concurrence directe pendant deux ans,
-- sauf accord exprès du confrère).
-- Une fois publiée, l'UE 39 passe à 495 questions, ce qu'annonce déjà la page publique.

update questions_cours set publie = true where id = 17219;

-- Les deux autres questions non publiées NE DOIVENT PAS être publiées en l'état :
--   16543 — « Depuis quand le pictogramme femme enceinte est-il présent sur les bouteilles ? »
--           La bonne réponse serait 2007 (arrêté du 2 octobre 2006, applicable au 3 octobre 2007).
--           Aucune des quatre propositions ne convient ; 2004 est l'année de la loi-cadre.
--   16561 — « Pour un mineur, que faut-il pour consulter en CJC au CSAPA ? »
--           La réponse enregistrée est « l'accord des parents ». Santé publique France indique
--           l'inverse : accueil confidentiel, sans accord parental nécessaire, même mineur.
--           La bonne réponse serait « rien de particulier ».
