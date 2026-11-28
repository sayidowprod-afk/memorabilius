-- Ordre personnalisé de la galerie : désormais porté par cartes_manuelles.position (une valeur par carte) au lieu d'une liste de
-- toutes les cartes stockée dans profiles.gallery_order (jusqu'à 400 Ko, relue à chaque visite de la galerie, deux fois).
-- Convention : les cartes classées à la main ont une position NÉGATIVE (la première = -N, la dernière = -1) ; les cartes non classées
-- (ajoutées depuis) gardent 0 et passent donc après, comme avant. profiles.gallery_order ne garde plus qu'un marqueur (['_pos']).
-- Reprise des ordres existants : node scripts/migrer-ordre-galerie.js (sauvegarde l'ancien ordre dans un fichier avant d'écrire).
-- Accès uniquement par le serveur (route /api/gallery-order, service_role).
-- Retour en arrière : drop function public.set_gallery_order(uuid, uuid[]);
create or replace function public.set_gallery_order(p_user uuid, p_ids uuid[])
returns integer
language plpgsql
security invoker
as $$
declare
  n integer := coalesce(array_length(p_ids, 1), 0);
  c integer;
begin
  update public.cartes_manuelles m
     set position = o.ord::integer - n - 1
    from unnest(p_ids) with ordinality as o(id, ord)
   where m.id = o.id and m.user_id = p_user and m.position is distinct from (o.ord::integer - n - 1);
  get diagnostics c = row_count;
  -- les cartes qui ne sont pas dans la liste repartent en fin de galerie
  update public.cartes_manuelles m
     set position = 0
   where m.user_id = p_user and m.position <> 0 and not (m.id = any (coalesce(p_ids, '{}'::uuid[])));
  return c;
end;
$$;
revoke all on function public.set_gallery_order(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.set_gallery_order(uuid, uuid[]) to service_role;
