-- Outils numériques au service de la communication (UE 30) et Anglais pharmaceutique 1 (UE 32)
-- ont été retirés de la bibliothèque de la page d'accueil : ce ne sont pas des matières à réviser.
--
-- Les lignes restent en base. Elles sont déjà invisibles pour les étudiants : la liste des matières
-- de l'application ne garde que les UE ayant au moins un cours (app.js, filtre « avecCours »).
-- Les supprimer n'est donc pas nécessaire ; c'est seulement du ménage.
--
-- À n'exécuter qu'après avoir vérifié que le compte est bien à zéro, ce que fait la première requête.

select id, nom, (select count(*) from questions_cours q where q.ue_id = u.id) as questions
from ue u where u.id in (30, 32);

-- Si et seulement si les deux lignes affichent 0 question :
-- delete from ue where id in (30, 32);
