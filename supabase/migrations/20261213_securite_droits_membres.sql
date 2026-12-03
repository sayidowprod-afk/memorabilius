-- SÉCURITÉ (audit du 2026-12-03). Aucune donnée n'est effacée ; le site actuel continue de fonctionner sans mise en ligne.
begin;

-- 1. Devenir administrateur : un membre pouvait supprimer son profil puis le recréer avec is_admin = true (la protection ne couvrait que la modification).
create or replace function public.protect_profile_privileged()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.is_admin := false; new.is_donor := false; new.is_demo := false; new.titre_special := null;
    else
      new.is_admin := old.is_admin; new.is_donor := old.is_donor; new.is_demo := old.is_demo; new.stats_total := old.stats_total;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protect_profile_privileged on public.profiles;
create trigger protect_profile_privileged before insert or update on public.profiles for each row execute function public.protect_profile_privileged();
-- la suppression de compte passe par le serveur : plus de suppression directe du profil
drop policy if exists "Modifier son propre profil (delete)" on public.profiles;

-- 2. Teams : n'importe qui pouvait s'ajouter dans n'importe quelle team, y compris comme administrateur.
drop policy if exists "Rejoindre une team" on public.team_members;
create policy "Rejoindre une team" on public.team_members for insert to authenticated with check (
  (select auth.uid()) = (select t.created_by from public.teams t where t.id = team_members.team_id)
  or (team_members.role = 'member' and exists (select 1 from public.team_members tm
        where tm.team_id = team_members.team_id and tm.user_id = (select auth.uid()) and tm.role = 'admin'))
);

-- 3. Notifications : n'importe qui pouvait en envoyer à n'importe quel membre, avec le lien de son choix. Les envois entre membres passent par le serveur.
drop policy if exists "Créer notification" on public.notifications;
create policy "Créer notification" on public.notifications for insert to authenticated with check ((select auth.uid()) = user_id);

-- 4. Photos : n'importe qui, sans compte, pouvait ajouter ou REMPLACER n'importe quel fichier, et lister tous les fichiers.
-- L'affichage des photos (adresses publiques) ne dépend pas de ces règles.
create or replace function public.can_write_media(p_name text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select auth.uid() is not null and (
    split_part(p_name, '/', 1) = auth.uid()::text
    or (split_part(p_name, '/', 1) in ('cartes', 'binders', 'messages', 'chat', 'trades') and split_part(p_name, '/', 2) = auth.uid()::text)
    or split_part(p_name, '/', 1) = 'evenements'
    or (split_part(p_name, '/', 1) = 'teams' and (
          exists (select 1 from public.teams t where t.id::text = split_part(p_name, '/', 2) and t.created_by = auth.uid())
          or exists (select 1 from public.team_members m where m.team_id::text = split_part(p_name, '/', 2) and m.user_id = auth.uid() and m.role in ('admin', 'chef'))))
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  )
$$;
drop policy if exists "Upload team avatar" on storage.objects;
drop policy if exists "Update team avatar" on storage.objects;
drop policy if exists "Upload son avatar" on storage.objects;
drop policy if exists "Modifier son avatar" on storage.objects;
drop policy if exists "Supprimer son avatar" on storage.objects;
drop policy if exists "Avatar public" on storage.objects;
drop policy if exists "Public read iqdobt_0" on storage.objects;
create policy "medias : voir les siens" on storage.objects for select to authenticated using (bucket_id = 'avatars' and public.can_write_media(name));
create policy "medias : ajouter chez soi" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and public.can_write_media(name));
create policy "medias : remplacer chez soi" on storage.objects for update to authenticated using (bucket_id = 'avatars' and public.can_write_media(name)) with check (bucket_id = 'avatars' and public.can_write_media(name));
create policy "medias : supprimer chez soi" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and public.can_write_media(name));
update storage.buckets set file_size_limit = 20971520, allowed_mime_types = array['image/*'] where id = 'avatars';

-- 5. Cartes privées : la liste (et donc l'adresse des photos) était lisible par tous. La base masque déjà les cartes elles-mêmes.
drop policy if exists "Voir cartes privées" on public.cartes_privees;
create policy "Voir cartes privées" on public.cartes_privees for select using ((select auth.uid()) = user_id);

-- 6. Trois fonctions publiques renvoyaient aussi les cartes privées.
CREATE OR REPLACE FUNCTION public.get_cards_for_players(p_player_names text[])
 RETURNS TABLE(nom text, annee text, marque text, collection text, collection_tag text, variation text, card_number text, image_recto text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
AS $function$
  SELECT nom, annee, marque, collection, collection_tag, variation, card_number, image_recto
  FROM cartes_manuelles
  WHERE lower(nom) = ANY(ARRAY(SELECT lower(x) FROM unnest(p_player_names) AS x))
    AND image_recto IS NOT NULL AND image_recto <> '' AND image_recto NOT LIKE '%placehold%'
    AND NOT public.is_card_private(user_id, image_recto)
  LIMIT 5000;
$function$;

CREATE OR REPLACE FUNCTION public.get_following_activity(p_user_id uuid, p_limit integer DEFAULT 30)
 RETURNS TABLE(id_manuelle uuid, user_id uuid, display_name text, avatar_url text, slug text, nom text, equipe text, annee text, image_recto text, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
AS $function$
  SELECT cm.id, cm.user_id, p.display_name, p.avatar_url, p.slug,
         cm.nom, cm.equipe, cm.annee, cm.image_recto, cm.created_at
  FROM cartes_manuelles cm
  JOIN follows f ON f.followed_id = cm.user_id
  JOIN profiles p ON p.id = cm.user_id
  WHERE f.follower_id = p_user_id
    AND NOT public.is_card_private(cm.user_id, cm.image_recto)
    AND p.display_name IS NOT NULL
    AND p.display_name <> ''
  ORDER BY cm.created_at DESC
  LIMIT p_limit
$function$;

CREATE OR REPLACE FUNCTION public.get_player_images_for_entries(p_entry_ids integer[])
 RETURNS TABLE(entry_id integer, image_url text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
AS $function$
  SELECT DISTINCT ON (cse.id)
    cse.id        AS entry_id,
    cm.image_recto AS image_url
  FROM card_set_entries cse
  INNER JOIN card_sets cs ON cs.id = cse.set_id
  INNER JOIN cartes_manuelles cm
    ON lower(trim(cm.nom)) = lower(trim(cse.player_name))
    AND cm.image_recto IS NOT NULL
    AND cm.image_recto <> ''
    AND cm.image_recto NOT LIKE '%placehold%'
    AND (
      COALESCE(trim(cm.annee), '') = ''
      OR cm.annee = cs.year::text
      OR cm.annee = (cs.year::text || '-' || right((cs.year + 1)::text, 2))
      OR cm.annee = (cs.year + 1)::text
      OR cm.annee = (cs.year::text || '-' || (cs.year + 1)::text)
    )
    AND (
      (cse.variation IS NULL AND COALESCE(trim(cm.variation), '') = '')
      OR (
        cse.variation IS NOT NULL
        AND COALESCE(trim(cm.variation), '') <> ''
        AND lower(cse.variation) LIKE '%' || lower(trim(cm.variation)) || '%'
      )
    )
    AND (
      COALESCE(trim(cm.collection), '') = ''
      OR lower(cs.name) LIKE '%' || lower(trim(cm.collection)) || '%'
      OR lower(trim(cm.collection)) LIKE '%' || lower(cs.name) || '%'
    )
  WHERE cse.id = ANY(p_entry_ids)
    AND NOT public.is_card_private(cm.user_id, cm.image_recto)
  ORDER BY cse.id, cm.created_at ASC;
$function$;

commit;
