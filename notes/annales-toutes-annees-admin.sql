-- Annales : toutes les années d'un coup pour les administrateurs (appliqué le 2026-12-16)
-- Avant, annales_autorisees() ne renvoyait que les UE de l'année inscrite au profil, ce qui
-- obligeait à changer d'année dans le profil pour consulter les annales d'une autre promo.
-- La fonction renvoie désormais un drapeau toutes_annees : vrai pour les comptes
-- administrateurs (est_admin()), qui reçoivent alors la totalité des UE.
-- Côté site, annaleAutorisee() dans app/annales.js sort tout de suite si toutes_annees est
-- vrai, et l'écran « choisis ton année » n'est plus affiché à un administrateur sans année.
-- Rien ne change pour les étudiants : même année, mêmes UE qu'avant.
-- La clé de déchiffrement (cle_annales) est inchangée : elle dépend de Premium et d'une
-- année renseignée, et un administrateur est Premium via la table admins.

create or replace function public.annales_autorisees()
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with moi as (
    select coalesce(nullif(btrim(annee_etudes), ''), '') a from profils where id = auth.uid()
  ), n as (
    select case when (select a from moi) ~ '[1-6]' then substring((select a from moi) from '[1-6]')::int else 0 end annee
  ), tout as (
    select est_admin() ok
  )
  select jsonb_build_object(
    'annee', (select annee from n),
    'toutes_annees', (select ok from tout),
    'ues', coalesce((select jsonb_agg(u.id order by u.annee, u.semestre, u.ordre)
                     from ue u
                     where (select ok from tout)
                        or ((select annee from n) > 0 and u.annee = (select annee from n))), '[]'::jsonb)
  );
$function$;
