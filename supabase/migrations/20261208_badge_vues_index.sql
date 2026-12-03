-- Performance : le compteur de vues des badges relisait TOUTE la table page_views à chaque appel
-- (avec « like <préfixe variable> » la base ne peut pas se servir de l'index sur path). La plage ~>=~ / ~<~ l'utilise.
-- Même résultat : les chemins commençant par /galerie/<identifiant> (« ~ » suit tous les caractères d'une adresse).
CREATE OR REPLACE FUNCTION public.get_user_badge_data(p_user_id uuid)
 RETURNS TABLE(earned_badges text[], stat_total integer, stat_rc integer, stat_auto integer, stat_patch integer, stat_num integer, mois_count integer, views_count bigint, teams_count integer)
 LANGUAGE sql
 SECURITY DEFINER
AS $function$
  select
    array(select badge_id from user_badges where user_id = p_user_id),
    coalesce(p.stats_total,  0)::int,
    coalesce(p.stats_rc,     0)::int,
    coalesce(p.stats_auto,   0)::int,
    coalesce(p.stats_patch,  0)::int,
    coalesce(p.stats_num,    0)::int,
    (select count(*)::int from badges where user_id = p_user_id and type = 'collectionneur_du_mois'),
    (select count(*) from (select 1 from page_views where path ~>=~ ('/galerie/' || p_user_id::text) and path ~<~ ('/galerie/' || p_user_id::text || '~') limit 10001) v),
    (select count(*)::int from team_members where user_id = p_user_id)
  from profiles p where p.id = p_user_id;
$function$;
