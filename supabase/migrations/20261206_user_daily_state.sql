-- Parties du jour synchronisées entre les appareils d'un même compte (joueur mystère, carte du jour grattée).
-- Avant : tout restait dans le navigateur de chaque appareil (jouer sur ordinateur laissait la partie à refaire sur téléphone).
-- Accès uniquement par le serveur (service_role, route /api/daily-state) : RLS activé, aucune policy publique.
-- Le site fonctionne comme avant (état gardé dans le navigateur) tant que cette table n'existe pas.
-- Retour en arrière : drop table public.user_daily_state;
create table if not exists public.user_daily_state (
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null,                       -- 'jj' (joueur mystère du jour), 'jj-stats' (statistiques), 'cdj' (carte du jour grattée)
  day        text not null,                       -- jour de la partie (AAAA-MM-JJ), ou 'all' pour les statistiques
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, day)
);
alter table public.user_daily_state enable row level security;
-- depuis le 30 octobre 2026, une nouvelle table n'a plus de droits automatiques sur l'API : on les donne explicitement
grant select, insert, update, delete on public.user_daily_state to service_role;
