-- Badges « vues de galerie » : les visites enregistrées sous le pseudo (/galerie/pseudo ou /galerie/pseudo-1a2b) n'étaient pas
-- comptées, seules celles sous l'identifiant l'étaient. Les nouvelles visites sont enregistrées sous l'identifiant (code) ; ici
-- les anciennes sont prises en compte. Aucune ligne n'est modifiée ni supprimée. Un pseudo court partagé par plusieurs membres
-- n'est attribué à personne.
create or replace function public.vues_galerie(p_user_id uuid)
 returns bigint
 language sql
 stable
 security definer
 set search_path = public
as $function$
  with p as (select slug, regexp_replace(slug, '-[0-9a-fA-F]{4}$', '') as court from profiles where id = p_user_id),
  noms as (
    select p_user_id::text as nom
    union
    select slug from p where slug is not null
    union
    select court from p
     where court is not null and court <> slug
       and not exists (select 1 from profiles o where o.slug = p.court)
       and (select count(*) from profiles o where o.slug ilike p.court || '-____') = 1
  )
  select count(*) from (
    select 1
      from noms
      cross join lateral (
        select 1 from page_views v where v.path = '/galerie/' || nom
        union all
        select 1 from page_views v where v.path ~>=~ ('/galerie/' || nom || '/') and v.path ~<~ ('/galerie/' || nom || '0')
      ) x
     limit 10001
  ) t;
$function$;
revoke all on function public.vues_galerie(uuid) from public, anon, authenticated;

create or replace function public.get_user_badge_data(p_user_id uuid)
 returns table(earned_badges text[], stat_total integer, stat_rc integer, stat_auto integer, stat_patch integer, stat_num integer, mois_count integer, views_count bigint, teams_count integer)
 language sql
 security definer
as $function$
  select
    array(select badge_id from user_badges where user_id = p_user_id),
    coalesce(p.stats_total,  0)::int,
    coalesce(p.stats_rc,     0)::int,
    coalesce(p.stats_auto,   0)::int,
    coalesce(p.stats_patch,  0)::int,
    coalesce(p.stats_num,    0)::int,
    (select count(*)::int from badges where user_id = p_user_id and type = 'collectionneur_du_mois'),
    public.vues_galerie(p_user_id),
    (select count(*)::int from team_members where user_id = p_user_id)
  from profiles p where p.id = p_user_id;
$function$;

-- compute_user_badges : seule la lecture des vues change, le reste de la fonction est repris tel quel.
do $do$
declare def text; nouveau text;
begin
  def := pg_get_functiondef('public.compute_user_badges(uuid)'::regprocedure);
  nouveau := regexp_replace(def, 'SELECT COUNT\(\*\) INTO v_views FROM page_views\s+WHERE path LIKE ''/galerie/'' \|\| p_user_id::text \|\| ''%'';', 'v_views := public.vues_galerie(p_user_id);');
  if nouveau = def and position('vues_galerie' in def) = 0 then
    raise exception 'compute_user_badges : ligne des vues introuvable';
  end if;
  execute nouveau;
end
$do$;
