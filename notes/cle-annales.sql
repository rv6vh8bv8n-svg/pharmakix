-- À exécuter dans Supabase → SQL Editor.
--
-- Pourquoi : cle_annales() donne la clé de déchiffrement des annales Premium.
-- Sans ce garde-fou, un compte Premium dont l'année d'études n'est pas renseignée
-- peut encore obtenir la clé et déchiffrer n'importe quelle session, toutes années
-- confondues, même si l'interface ne la lui propose plus.
--
-- C'est la seule modification de ce chantier qui reste à appliquer : mon client a
-- refusé trois fois d'exécuter un « create or replace function » (annulation
-- automatique au bout de 0,4 s), aussi bien par apply_migration que par execute_sql.
--
-- Le comportement ne change pas de forme : la fonction reste en SQL, stable, et
-- renvoie NULL quand l'accès n'est pas accordé, exactement comme aujourd'hui pour
-- un compte non Premium. Aucune exception n'est levée, donc rien à adapter côté app.

create or replace function public.cle_annales()
returns text
language sql
stable
security definer
set search_path to 'public'
as $function$
  select case
    when est_premium()
     and coalesce((select nullif(btrim(annee_etudes), '') from profils where id = auth.uid()), '') <> ''
    then (select valeur from parametres_prives where cle = 'annales_cle')
  end;
$function$;
