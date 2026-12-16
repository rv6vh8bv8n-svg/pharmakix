-- Volet « Comptes Premium » de la page de statistiques (appliqué le 2026-12-16)
-- Fonction premium_comptes() : la liste des comptes actuellement Premium, avec la
-- formule souscrite. Réservée aux administrateurs (même garde que inscrits_recents).
--
-- Un compte peut être Premium par plusieurs voies à la fois ; la fonction n'en garde
-- qu'une par compte, dans cet ordre de priorité :
--   0. achats_web      → « Année » ou « Semestre » (colonne formule), montant 0 = « Offert »
--   1. abonnements     → abonnement de l'appli iOS, libellé déduit du produit
--   2. bonus_premium   → bonus de parrainage, libellé pris dans la colonne raison
--   3. essais          → essai gratuit de 3 jours
-- À formule égale, c'est l'échéance la plus lointaine qui l'emporte (fin desc, null = sans limite).
-- Les administrateurs et les comptes à la corbeille sont exclus, comme dans inscrits_recents.

create or replace function public.premium_comptes()
returns table(email text, prenom text, nom text, annee_etudes text, faculte text,
              formule text, origine text, montant integer,
              debut timestamp with time zone, fin timestamp with time zone)
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if not est_admin() then raise exception 'accès refusé'; end if;
  return query
  with sources as (
    select w.user_id,
           case w.formule when 'annee' then 'Année' when 'semestre' then 'Semestre'
                          else coalesce(w.formule, 'Achat') end as formule,
           case when w.montant = 0 then 'Offert' else 'Achat sur le site' end as origine,
           w.montant, w.debut, w.fin, 0 as rang
      from achats_web w
     where not w.rembourse and w.fin > now()
    union all
    select a.user_id,
           case when a.produit ilike '%annuel%' then 'Année'
                when a.produit ilike '%semestre%' then 'Semestre'
                when a.produit ilike '%mensuel%' then 'Mois'
                else coalesce(a.produit, 'Abonnement') end,
           'Abonnement appli', null::integer, a.updated_at, a.expiration, 1
      from abonnements a
     where a.actif and (a.expiration is null or a.expiration > now())
    union all
    select b.user_id, 'Bonus', coalesce(nullif(b.raison, ''), 'Bonus'), null::integer, b.debut, b.fin, 2
      from bonus_premium b
     where b.debut <= now() and b.fin > now()
    union all
    select e.user_id, 'Essai', coalesce(nullif(e.origine, ''), 'Essai gratuit'), null::integer, e.debut, e.fin, 3
      from essais e
     where e.fin > now()
  ), meilleur as (
    select distinct on (s.user_id) s.*
      from sources s
     order by s.user_id, s.rang, s.fin desc nulls first
  )
  select u.email::text, p.prenom::text, p.nom::text, p.annee_etudes::text, p.faculte::text,
         m.formule, m.origine, m.montant, m.debut, m.fin
    from meilleur m
    join auth.users u on u.id = m.user_id
    left join public.profils p on p.id = u.id
   where not exists (select 1 from public.admins a where a.user_id = u.id)
     and not exists (select 1 from public.comptes_corbeille c where c.user_id = u.id)
   order by m.fin asc nulls last, u.email;
end $function$;

revoke all on function public.premium_comptes() from public, anon;
grant execute on function public.premium_comptes() to authenticated;
