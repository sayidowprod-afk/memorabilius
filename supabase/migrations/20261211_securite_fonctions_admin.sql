-- SÉCURITÉ, URGENT. Des fonctions réservées à l'administration pouvaient être appelées par n'importe qui avec la clé publique
-- (lecture des e-mails de tous les comptes, création de comptes, compteurs modifiables). La migration 20261025 retirait le droit à
-- « anon » et « authenticated » mais pas à PUBLIC, dont ils héritent : elle était sans effet.
-- Le site n'appelle ces fonctions que depuis le serveur (clé service) : aucun changement de code n'est nécessaire.
begin;

do $$
declare f text;
begin
  foreach f in array array[
    'public.admin_get_recent_users(integer)',
    'public.admin_stats()',
    'public.get_users_by_country(text, integer)',
    'public.get_users_country_breakdown()',
    'public.get_users_country_breakdown(integer)',
    'public.get_users_without_cards()',
    'public.get_signins_by_day()',
    'public.match_donor_by_email(text)',
    'public.create_user_with_profile(text, text, text, text, text, text, text)',
    'public.increment_monthly_additions(uuid, text, integer)',
    'public.increment_stats(uuid, integer)',
    'public.increment_stats(uuid, integer, integer, integer, integer, integer)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- la série de jours d'activité est demandée par le membre connecté : retirée aux visiteurs seulement
revoke execute on function public.bump_streak(uuid) from public, anon;
grant execute on function public.bump_streak(uuid) to authenticated, service_role;

commit;

-- vérification : les deux colonnes doivent afficher « false » partout (sauf bump_streak, ouverte aux membres connectés)
select p.oid::regprocedure as fonction,
       has_function_privilege('anon', p.oid, 'execute') as visiteurs,
       has_function_privilege('authenticated', p.oid, 'execute') as membres
from pg_proc p
where p.pronamespace = 'public'::regnamespace
  and p.proname in ('admin_get_recent_users', 'admin_stats', 'get_users_by_country', 'get_users_country_breakdown', 'get_users_without_cards',
    'get_signins_by_day', 'match_donor_by_email', 'create_user_with_profile', 'increment_monthly_additions', 'increment_stats', 'bump_streak')
order by 1;
