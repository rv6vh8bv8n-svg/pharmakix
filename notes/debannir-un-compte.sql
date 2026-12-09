-- DÉBANNIR UN COMPTE
--
-- Une fois le site déployé : Administration → Corbeille → bouton « Restaurer ».
-- Rien d'autre à faire.
--
-- Avant le déploiement, depuis l'éditeur SQL de Supabase : les fonctions
-- admin_* refusent, car dans l'éditeur auth.uid() est nul, donc ni est_admin()
-- ni est_proprietaire() ne répondent vrai. Il faut passer par les deux tables
-- directement. Remplace l'adresse.

with sorti as (
  delete from public.comptes_corbeille
  where lower(email) = lower(btrim('adresse@exemple.com'))
  returning user_id
)
update auth.users u set banned_until = null
from sorti s where u.id = s.user_id
returning u.email;
-- Aucune ligne renvoyée = ce compte n'était pas à la corbeille.

-- La personne doit se reconnecter : ses sessions ont été coupées lors du gel.
-- La restauration ne rend pas l'essai gratuit. Pour le réaccorder :
--
-- insert into public.essais (user_id, fin)
-- select id, now() + public.duree_essai() from auth.users
-- where lower(email) = lower(btrim('adresse@exemple.com'))
-- on conflict (user_id) do update set fin = now() + public.duree_essai();
--
-- Passé les 30 jours, la purge a eu lieu et le compte est perdu : plus rien à débannir.
