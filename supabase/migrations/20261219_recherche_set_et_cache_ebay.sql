-- 1. Recherche d'un joueur dans un set : on part du set (quelques milliers de lignes) au lieu de chercher le nom dans les
--    15 millions de lignes. « player_name || '' » empêche la base de choisir l'index sur le nom.
create or replace function public.set_player_entries(p_set integer, p_name text)
returns setof public.card_set_entries
language sql stable as $$   -- sans « set search_path » : la base peut ainsi fondre la fonction dans la demande (limite et tri appliqués au plus tôt)
  select * from public.card_set_entries e
  where e.set_id = p_set and (e.player_name || '') ilike p_name
$$;
grant execute on function public.set_player_entries(integer, text) to anon, authenticated, service_role;

-- 2. Cache eBay : le site ignore déjà les lignes périmées. Elles sont supprimées (définitif, ce n'est qu'un cache), puis chaque nuit.
delete from public.ebay_cache where expires_at < now() - interval '1 day';

do $do$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('cache-ebay-menage', '30 3 * * *', $$delete from public.ebay_cache where expires_at < now() - interval '1 day'$$);
  else
    raise notice 'pg_cron indisponible : relancer la suppression à la main de temps en temps';
  end if;
end $do$;

notify pgrst, 'reload schema';
