-- Fermer la lecture du contenu payant aux visiteurs non autorises.
--
-- Avant : les politiques de lecture de fiches_pratiques et cas_pratiques
-- autorisaient `anon` avec `using (true)` et le site recuperait `select *`.
-- Le filtre premium etait fait cote navigateur, donc le contenu complet
-- (243 cas pratiques et 78 fiches payants) partait a tout appelant de l'API.
--
-- Apres : les metadonnees restent lisibles par tous, pour que les listes et
-- les ecrans de paywall continuent de s'afficher ; la colonne `contenu`
-- n'est plus lisible directement et passe par des fonctions qui verifient
-- le droit d'acces.

-- 1. Retirer la lecture de la table entiere, re-accorder les seules metadonnees
revoke select on public.fiches_pratiques from anon, authenticated;
revoke select on public.cas_pratiques   from anon, authenticated;

grant select (id, type, categorie, titre, sous_titre, ordre, gratuit)
  on public.fiches_pratiques to anon, authenticated;
grant select (id, type, theme, titre, ordre, gratuit, niveau)
  on public.cas_pratiques to anon, authenticated;

-- 2. Acces au contenu, une fiche ou un cas a la fois, avec verification
create or replace function public.fiche_contenu(p_id text)
returns jsonb language sql stable security definer set search_path to 'public' as $fn$
  select f.contenu from public.fiches_pratiques f
   where f.id = p_id and (f.gratuit or public.a_premium(auth.uid()))
$fn$;

create or replace function public.cas_contenu(p_id text)
returns jsonb language sql stable security definer set search_path to 'public' as $fn$
  select c.contenu from public.cas_pratiques c
   where c.id = p_id and (c.gratuit or public.a_premium(auth.uid()))
$fn$;

-- 3. Mode Phytotherapie de l'officine : il construit ses questions a partir du
--    contenu de toutes les fiches plantes accessibles a l'appelant.
create or replace function public.fiches_phyto()
returns table (id text, type text, titre text, sous_titre text, categorie text, contenu jsonb)
language sql stable security definer set search_path to 'public' as $fn$
  select f.id, f.type, f.titre, f.sous_titre, f.categorie, f.contenu
    from public.fiches_pratiques f
   where f.type = 'plante' and (f.gratuit or public.a_premium(auth.uid()))
   order by f.ordre
$fn$;

revoke all on function public.fiche_contenu(text)  from public;
revoke all on function public.cas_contenu(text)    from public;
revoke all on function public.fiches_phyto()       from public;
grant execute on function public.fiche_contenu(text) to anon, authenticated;
grant execute on function public.cas_contenu(text)   to anon, authenticated;
grant execute on function public.fiches_phyto()      to anon, authenticated;
