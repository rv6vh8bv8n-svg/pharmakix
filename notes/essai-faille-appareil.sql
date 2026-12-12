-- Essai gratuit : faille de l'appareil corrigée (appliqué le 2026-12-12)
--
-- Problème : l'empreinte « appareil » n'était enregistrée que par un compte qui démarrait
--   un essai après le 09/12. Un compte plus ancien rendait son essai tout de suite (retour
--   anticipé) sans jamais empreinter son téléphone. Un nouveau compte créé sur ce téléphone
--   avec une autre adresse recevait donc un nouvel essai (5 cas du 10 au 12/12).
-- Correction :
--   1. les empreintes sont enregistrées AVANT le retour anticipé, à chaque appel ;
--   2. un appareil déjà vu (appareils_vus) sur un autre compte ayant eu un essai bloque aussi ;
--   3. rattrapage : chaque appareil déjà vu sur un compte ayant eu un essai reçoit son empreinte.

create or replace function public.demarrer_essai(p_appareil text default null)
returns timestamptz
language plpgsql
security definer
set search_path to 'public', 'auth'
as $function$
declare v_fin timestamptz; v_mail text; v_app text; v_servie boolean;
begin
  if auth.uid() is null then return null; end if;

  select empreinte_email(u.email) into v_mail from auth.users u where u.id = auth.uid();
  -- l'identifiant d'appareil vient du navigateur : on ne garde que des caractères inoffensifs
  v_app := nullif(left(regexp_replace(coalesce(p_appareil, ''), '[^a-zA-Z0-9_-]', '', 'g'), 64), '');
  if v_app is not null then
    insert into appareils_vus (appareil, user_id) values (v_app, auth.uid())
    on conflict (appareil, user_id) do nothing;
  end if;

  -- Essai déjà accordé à ce compte : on retient son appareil puis on le rend tel quel.
  select fin into v_fin from essais where user_id = auth.uid();
  if v_fin is not null then
    if v_app is not null then
      insert into essais_empreintes (genre, empreinte, user_id)
      values ('appareil', v_app, auth.uid()) on conflict (genre, empreinte) do nothing;
    end if;
    return v_fin;
  end if;

  select exists (
    select 1 from essais_empreintes e
    where (v_mail is not null and e.genre = 'email'    and e.empreinte = v_mail)
       or (v_app  is not null and e.genre = 'appareil' and e.empreinte = v_app)
  ) or (v_app is not null and exists (
    select 1 from appareils_vus a join essais s on s.user_id = a.user_id
    where a.appareil = v_app and a.user_id <> auth.uid()
  )) into v_servie;

  -- Empreintes de ce compte retenues dans tous les cas, pour la fois suivante.
  if v_mail is not null then
    insert into essais_empreintes (genre, empreinte, user_id)
    values ('email', v_mail, auth.uid()) on conflict (genre, empreinte) do nothing;
  end if;
  if v_app is not null then
    insert into essais_empreintes (genre, empreinte, user_id)
    values ('appareil', v_app, auth.uid()) on conflict (genre, empreinte) do nothing;
  end if;

  -- Un essai a déjà été servi à cette adresse ou à cet appareil : le compte reste, sans jours offerts.
  if v_servie then return null; end if;

  insert into essais (user_id, fin) values (auth.uid(), now() + duree_essai())
  on conflict (user_id) do nothing;
  select fin into v_fin from essais where user_id = auth.uid();
  return v_fin;
end $function$;

-- Rattrapage : appareils déjà vus sur un compte qui a eu un essai.
insert into essais_empreintes (genre, empreinte, user_id, le)
select distinct on (a.appareil) 'appareil', a.appareil, a.user_id, a.le
from appareils_vus a join essais s on s.user_id = a.user_id
order by a.appareil, a.le
on conflict (genre, empreinte) do nothing;
