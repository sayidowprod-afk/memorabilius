-- SÉCURITÉ : l'e-mail des membres n'est plus lisible avec la clé publique (ni visiteur, ni membre connecté).
-- À LANCER SEULEMENT APRÈS la mise en ligne du code qui nomme les colonnes (src/lib/profileColumns.ts) :
-- avant, la galerie demande « toutes les colonnes » et serait refusée.
-- Toute NOUVELLE colonne de profiles devra être ajoutée ici (grant select) et dans profileColumns.ts.
begin;

revoke select on public.profiles from anon, authenticated;

grant select (
  id, display_name, avatar_url, lien_csv, couleur_bordure, lien_logo, created_at, updated_at, instagram, twitter, discord,
  stats_total, stats_rc, stats_auto, stats_num, stats_patch, stats_updated_at, last_seen, slug, bio, favorite_team, favorite_teams,
  wrap_opt_out, is_admin, gallery_order, is_donor, page_bg, page_name_color, page_frame_color, page_pattern, pcs, current_streak,
  longest_streak, last_activity_date, xp_badges_seen, last_winback_sent_at, notif_popularity_digest, notif_streak_warning,
  notif_winback, preferred_lang, notif_pref_messages, notif_pref_trades, notif_pref_wishlist, notif_pref_community, page_banner,
  is_demo, notif_followed_cards, galerie_theme, collection_focus, galerie_cadre, titre_special, galerie_fond_cartes
) on public.profiles to anon, authenticated;

-- La recherche de membres renvoyait la fiche ENTIÈRE (e-mail compris), et aurait été refusée une fois la colonne retirée :
-- elle ne renvoie plus que ce que le site affiche (voir api/recherche et api/search-suggest).
drop function if exists public.search_profiles_unaccent(text, integer);

create function public.search_profiles_unaccent(q text, max_rows integer default 10)
returns table (id uuid, display_name text, avatar_url text, couleur_bordure text)
language sql stable set search_path to 'public' as $$
  select p.id, p.display_name, p.avatar_url, p.couleur_bordure
  from public.profiles p
  where unaccent(p.display_name) ilike '%' || unaccent(q) || '%'
  limit max_rows;
$$;

grant execute on function public.search_profiles_unaccent(text, integer) to anon, authenticated, service_role;

commit;

-- vérification : email_visible doit être « false », nom_visible « true »
select has_column_privilege('anon', 'public.profiles', 'email', 'select') as email_visible,
       has_column_privilege('anon', 'public.profiles', 'display_name', 'select') as nom_visible;
