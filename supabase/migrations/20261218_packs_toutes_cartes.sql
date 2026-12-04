-- Packs : le jeu s'ouvre à TOUTES les cartes publiques des membres (sport et hors sport), et plus seulement aux 2 % reliées à une checklist.
-- Un membre peut retirer ses photos (Paramètres). La mise à jour se fait seule chaque nuit, ou à la demande depuis l'admin.
-- Aucune carte de membre n'est modifiée. À lancer en une fois ; le jeu est rempli par la tâche planifiée dans les 5 minutes qui suivent.
set statement_timeout = 0;

-- 1. Refus d'un membre
alter table public.profiles add column if not exists packs_refus boolean not null default false;
grant select (packs_refus) on public.profiles to authenticated;

-- 2. Le pot accueille les cartes des membres (identifiant négatif, jamais en conflit avec les lignes de checklist)
alter table public.pack_pool add column if not exists card_id uuid;
alter table public.pack_pool add column if not exists hidden boolean not null default false;   -- retirée (supprimée, privée, refus) : plus tirée ni affichée
alter table public.pack_pool add column if not exists pos integer;         -- position parmi les cartes tirables de sa rareté (tirage direct, sans parcourir le pot)
alter table public.pack_pool add column if not exists pos_sport integer;   -- idem à l'intérieur d'un sport
create sequence if not exists public.pack_member_seq;
create unique index if not exists idx_pack_pool_card on public.pack_pool (card_id) where card_id is not null;
create index if not exists idx_pack_pool_pos on public.pack_pool (rarity, pos) where pos is not null;
create index if not exists idx_pack_pool_pos_sport on public.pack_pool (sport, rarity, pos_sport) where pos_sport is not null;
create index if not exists idx_pack_pool_joueur on public.pack_pool (player_name, rarity) where pos is not null;
create index if not exists idx_pack_pool_image on public.pack_pool (image_url);
create index if not exists idx_pack_pool_credit on public.pack_pool (credit_user);

create table if not exists public.pack_state (
  id           boolean primary key default true check (id),
  info         jsonb,
  requested_at timestamptz,
  tried_at     timestamptz,
  rebuilt_at   timestamptz,
  duration_ms  integer,
  last_error   text
);
alter table public.pack_state enable row level security;   -- serveur uniquement
grant select, insert, update on public.pack_state to service_role;
insert into public.pack_state (id, requested_at) values (true, now()) on conflict (id) do update set requested_at = now();

-- sport d'une carte de membre, d'après le nom de son équipe (liste du site)
create table if not exists public.pack_team_sport (team text primary key, sport text not null);
alter table public.pack_team_sport enable row level security;
insert into public.pack_team_sport (team, sport) values
  ('atlanta hawks','nba'), ('boston celtics','nba'), ('brooklyn nets','nba'), ('charlotte hornets','nba'),
  ('chicago bulls','nba'), ('cleveland cavaliers','nba'), ('dallas mavericks','nba'), ('denver nuggets','nba'),
  ('detroit pistons','nba'), ('golden state warriors','nba'), ('houston rockets','nba'), ('indiana pacers','nba'),
  ('la clippers','nba'), ('los angeles lakers','nba'), ('memphis grizzlies','nba'), ('miami heat','nba'),
  ('milwaukee bucks','nba'), ('minnesota timberwolves','nba'), ('new orleans pelicans','nba'), ('new york knicks','nba'),
  ('oklahoma city thunder','nba'), ('orlando magic','nba'), ('philadelphia 76ers','nba'), ('phoenix suns','nba'),
  ('portland trail blazers','nba'), ('sacramento kings','nba'), ('san antonio spurs','nba'), ('toronto raptors','nba'),
  ('utah jazz','nba'), ('washington wizards','nba'), ('atlanta dream','wnba'), ('chicago sky','wnba'),
  ('connecticut sun','wnba'), ('dallas wings','wnba'), ('golden state valkyries','wnba'), ('indiana fever','wnba'),
  ('las vegas aces','wnba'), ('los angeles sparks','wnba'), ('minnesota lynx','wnba'), ('new york liberty','wnba'),
  ('phoenix mercury','wnba'), ('seattle storm','wnba'), ('portland fire','wnba'), ('toronto tempo','wnba'),
  ('washington mystics','wnba'), ('arizona cardinals','nfl'), ('atlanta falcons','nfl'), ('baltimore ravens','nfl'),
  ('buffalo bills','nfl'), ('carolina panthers','nfl'), ('chicago bears','nfl'), ('cincinnati bengals','nfl'),
  ('cleveland browns','nfl'), ('dallas cowboys','nfl'), ('denver broncos','nfl'), ('detroit lions','nfl'),
  ('green bay packers','nfl'), ('houston texans','nfl'), ('indianapolis colts','nfl'), ('jacksonville jaguars','nfl'),
  ('kansas city chiefs','nfl'), ('los angeles chargers','nfl'), ('los angeles rams','nfl'), ('las vegas raiders','nfl'),
  ('miami dolphins','nfl'), ('minnesota vikings','nfl'), ('new england patriots','nfl'), ('new orleans saints','nfl'),
  ('new york giants','nfl'), ('new york jets','nfl'), ('philadelphia eagles','nfl'), ('pittsburgh steelers','nfl'),
  ('seattle seahawks','nfl'), ('san francisco 49ers','nfl'), ('tampa bay buccaneers','nfl'), ('tennessee titans','nfl'),
  ('washington commanders','nfl'), ('arizona diamondbacks','baseball'), ('atlanta braves','baseball'), ('baltimore orioles','baseball'),
  ('boston red sox','baseball'), ('chicago cubs','baseball'), ('chicago white sox','baseball'), ('cincinnati reds','baseball'),
  ('cleveland guardians','baseball'), ('colorado rockies','baseball'), ('detroit tigers','baseball'), ('houston astros','baseball'),
  ('kansas city royals','baseball'), ('los angeles angels','baseball'), ('los angeles dodgers','baseball'), ('miami marlins','baseball'),
  ('milwaukee brewers','baseball'), ('minnesota twins','baseball'), ('new york mets','baseball'), ('new york yankees','baseball'),
  ('athletics','baseball'), ('philadelphia phillies','baseball'), ('pittsburgh pirates','baseball'), ('san diego padres','baseball'),
  ('seattle mariners','baseball'), ('san francisco giants','baseball'), ('st. louis cardinals','baseball'), ('tampa bay rays','baseball'),
  ('texas rangers','baseball'), ('toronto blue jays','baseball'), ('washington nationals','baseball'), ('anaheim ducks','hockey'),
  ('boston bruins','hockey'), ('buffalo sabres','hockey'), ('calgary flames','hockey'), ('carolina hurricanes','hockey'),
  ('chicago blackhawks','hockey'), ('colorado avalanche','hockey'), ('columbus blue jackets','hockey'), ('dallas stars','hockey'),
  ('detroit red wings','hockey'), ('edmonton oilers','hockey'), ('florida panthers','hockey'), ('los angeles kings','hockey'),
  ('minnesota wild','hockey'), ('montréal canadiens','hockey'), ('nashville predators','hockey'), ('new jersey devils','hockey'),
  ('new york islanders','hockey'), ('new york rangers','hockey'), ('ottawa senators','hockey'), ('philadelphia flyers','hockey'),
  ('pittsburgh penguins','hockey'), ('san jose sharks','hockey'), ('seattle kraken','hockey'), ('st. louis blues','hockey'),
  ('tampa bay lightning','hockey'), ('toronto maple leafs','hockey'), ('utah hockey club','hockey'), ('vancouver canucks','hockey'),
  ('vegas golden knights','hockey'), ('washington capitals','hockey'), ('winnipeg jets','hockey'), ('arsenal','soccer-international'),
  ('chelsea','soccer-international'), ('liverpool','soccer-international'), ('manchester city','soccer-international'), ('manchester united','soccer-international'),
  ('tottenham hotspur','soccer-international'), ('newcastle united','soccer-international'), ('aston villa','soccer-international'), ('west ham united','soccer-international'),
  ('brighton','soccer-international'), ('brentford','soccer-international'), ('fulham','soccer-international'), ('crystal palace','soccer-international'),
  ('wolverhampton','soccer-international'), ('everton','soccer-international'), ('leicester city','soccer-international'), ('ipswich town','soccer-international'),
  ('southampton','soccer-international'), ('bournemouth','soccer-international'), ('nottingham forest','soccer-international'), ('bayern munich','soccer-international'),
  ('borussia dortmund','soccer-international'), ('bayer leverkusen','soccer-international'), ('rb leipzig','soccer-international'), ('eintracht frankfurt','soccer-international'),
  ('vfb stuttgart','soccer-international'), ('wolfsburg','soccer-international'), ('hoffenheim','soccer-international'), ('borussia m''gladbach','soccer-international'),
  ('augsburg','soccer-international'), ('werder bremen','soccer-international'), ('sc freiburg','soccer-international'), ('union berlin','soccer-international'),
  ('mainz 05','soccer-international'), ('heidenheim','soccer-international'), ('vfl bochum','soccer-international'), ('st. pauli','soccer-international'),
  ('holstein kiel','soccer-international'), ('inter milan','soccer-international'), ('ac milan','soccer-international'), ('juventus','soccer-international'),
  ('napoli','soccer-international'), ('as roma','soccer-international'), ('lazio','soccer-international'), ('atalanta','soccer-international'),
  ('fiorentina','soccer-international'), ('bologna','soccer-international'), ('torino','soccer-international'), ('udinese','soccer-international'),
  ('genoa','soccer-international'), ('monza','soccer-international'), ('lecce','soccer-international'), ('cagliari','soccer-international'),
  ('empoli','soccer-international'), ('hellas verona','soccer-international'), ('como','soccer-international'), ('venezia','soccer-international'),
  ('parma','soccer-international'), ('real madrid','soccer-international'), ('fc barcelona','soccer-international'), ('atlético madrid','soccer-international'),
  ('athletic bilbao','soccer-international'), ('real sociedad','soccer-international'), ('real betis','soccer-international'), ('villarreal','soccer-international'),
  ('valencia','soccer-international'), ('sevilla','soccer-international'), ('celta vigo','soccer-international'), ('getafe','soccer-international'),
  ('osasuna','soccer-international'), ('rayo vallecano','soccer-international'), ('espanyol','soccer-international'), ('mallorca','soccer-international'),
  ('las palmas','soccer-international'), ('alavés','soccer-international'), ('girona','soccer-international'), ('leganés','soccer-international'),
  ('real valladolid','soccer-international'), ('paris saint-germain','soccer-international'), ('monaco','soccer-international'), ('olympique lyon','soccer-international'),
  ('olympique marseille','soccer-international'), ('rc lens','soccer-international'), ('lille','soccer-international'), ('nice','soccer-international'),
  ('rennes','soccer-international'), ('strasbourg','soccer-international'), ('montpellier','soccer-international'), ('reims','soccer-international'),
  ('toulouse','soccer-international'), ('stade brest','soccer-international'), ('le havre','soccer-international'), ('saint-étienne','soccer-international'),
  ('nantes','soccer-international'), ('angers','soccer-international'), ('auxerre','soccer-international'), ('girondins de bordeaux','soccer-international'),
  -- anciens noms de franchises et autres écritures courantes
  ('seattle supersonics','nba'), ('los angeles clippers','nba'), ('new jersey nets','nba'), ('washington bullets','nba'), ('charlotte bobcats','nba'), ('vancouver grizzlies','nba'), ('new orleans hornets','nba'), ('cleveland indians','baseball'), ('arizona coyotes','hockey'), ('phoenix coyotes','hockey'), ('minnesota north stars','hockey'), ('hartford whalers','hockey'), ('montreal canadiens','hockey'), ('san antonio stars','wnba'), ('olympique lyonnais','soccer-international'), ('olympique de marseille','soccer-international'), ('wwe','wrestling')
on conflict (team) do update set sport = excluded.sport;

-- 3. Reconstruction du pot
create or replace function public.rebuild_pack_pool() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; t0 timestamptz := clock_timestamp();
begin
  drop table if exists _exclus, _prives, _ok, _m, _canon, _pos;
  create temp table _exclus on commit drop as select id from public.profiles where packs_refus or coalesce(is_demo, false);
  create temp table _prives on commit drop as select distinct card_key from public.cartes_privees where card_key is not null;
  create index on _prives (card_key);

  -- 3a. lignes de checklist qui ont une photo hébergée chez nous
  create temp table _ok on commit drop as
  with src as (
    select e.id as entry_id, e.set_id, e.card_number, e.player_name, e.team, e.variation,
           coalesce(e.is_rc, false) as is_rc, coalesce(e.is_auto, false) as is_auto, e.image_url
    from public.card_set_entries e where e.image_url is not null
    union
    select e.id, e.set_id, e.card_number, e.player_name, e.team, e.variation,
           coalesce(e.is_rc, false), coalesce(e.is_auto, false), ei.image_url
    from (select distinct on (entry_id) entry_id, image_url from public.entry_images order by entry_id, created_at desc) ei
    join public.card_set_entries e on e.id = ei.entry_id
    where e.image_url is null
  ), s as (
    select src.*, nullif(substring(src.image_url from '/cartes/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/'), '')::uuid as credit
    from src
    where src.image_url like '%/storage/v1/object/public/%' and src.player_name is not null
  )
  select s.* from s
  where not exists (select 1 from _prives x where x.card_key = s.image_url)
    and not exists (select 1 from _exclus x where x.id = s.credit);

  with sz as (
    select e.set_id, e.variation, count(*)::integer as n from public.card_set_entries e
    where e.set_id in (select distinct set_id from _ok) group by e.set_id, e.variation
  ), runs as (
    select e.set_id, e.variation, min((substring(c.num from '/\s*(\d{1,3})\s*$'))::integer) as run
    from public.cartes_manuelles c join public.card_set_entries e on e.id = c.set_entry_id
    where c.set_entry_id is not null and c.num ~ '/\s*\d{1,3}\s*$' and e.variation is not null and e.set_id in (select distinct set_id from _ok)
    group by e.set_id, e.variation
  ), imgruns as (
    select c.image_recto,
           min((substring(c.num from '/\s*(\d{1,3})\s*$'))::integer) filter (where c.num ~ '/\s*\d{1,3}\s*$') as run,
           bool_or(coalesce(c.patch, false)) as patch, bool_or(coalesce(c.auto, false)) as auto, bool_or(coalesce(c.rc, false)) as rc
    from public.cartes_manuelles c where c.image_recto in (select image_url from _ok) group by c.image_recto
  ), f as (
    select o.entry_id, o.set_id, o.card_number, o.player_name, o.team, o.variation, o.image_url, o.credit, z.n as series_size,
           (o.is_rc or coalesce(ir.rc, false)) as is_rc,
           case when ir.run is not null then ir.run when o.variation is not null then r.run end as run,
           (coalesce(o.variation ~* '(patch|jersey|relic|memorabilia|swatch|fabric|remnant|woven|logoman)', false) or coalesce(ir.patch, false)) as is_patch,
           (o.is_auto or coalesce(ir.auto, false) or coalesce(o.variation ~* '(auto|signature|signed|\mink\M)', false)) as auto_eff
    from _ok o
    left join sz z on z.set_id = o.set_id and z.variation is not distinct from o.variation
    left join runs r on r.set_id = o.set_id and r.variation is not distinct from o.variation
    left join imgruns ir on ir.image_recto = o.image_url
  )
  insert into public.pack_pool as p (entry_id, set_id, card_number, player_name, team, variation, is_rc, is_auto, image_url,
                                     set_name, set_year, set_brand, sport, credit_user, series_size, print_run, is_patch, score, rarity)
  select f.entry_id, f.set_id, f.card_number, f.player_name, f.team, f.variation, f.is_rc, f.auto_eff, f.image_url,
         cs.name, cs.year, cs.brand, cs.sport, f.credit, f.series_size, f.run, f.is_patch,
         f.auto_eff::int + f.is_patch::int + (f.run is not null)::int,
         (case when f.run <= 15 then 5
               when f.auto_eff or (f.is_patch::int + (f.run is not null)::int + f.is_rc::int) >= 2 then 4
               when f.run is not null or f.is_patch or (f.is_rc and f.variation is not null) then 3
               when f.is_rc or f.variation is not null then 2
               else 1 end)::smallint
  from f join public.card_sets cs on cs.id = f.set_id
  on conflict (entry_id) do update set
    image_url = excluded.image_url, team = excluded.team, variation = excluded.variation, is_rc = excluded.is_rc, is_auto = excluded.is_auto,
    set_name = excluded.set_name, set_year = excluded.set_year, set_brand = excluded.set_brand, sport = excluded.sport,
    credit_user = excluded.credit_user, series_size = excluded.series_size, print_run = excluded.print_run, is_patch = excluded.is_patch,
    score = excluded.score, rarity = excluded.rarity, hidden = false
  where (p.image_url, p.team, p.variation, p.is_rc, p.is_auto, p.set_name, p.set_year, p.set_brand, p.sport, p.credit_user, p.series_size, p.print_run, p.is_patch, p.rarity, p.hidden)
        is distinct from
        (excluded.image_url, excluded.team, excluded.variation, excluded.is_rc, excluded.is_auto, excluded.set_name, excluded.set_year, excluded.set_brand, excluded.sport, excluded.credit_user, excluded.series_size, excluded.print_run, excluded.is_patch, excluded.rarity, false);
  update public.pack_pool p set hidden = true where p.card_id is null and not p.hidden and not exists (select 1 from _ok o where o.entry_id = p.entry_id);

  -- 3b. cartes des membres (les objets « memorabilia » ne sont pas des cartes)
  create temp table _m on commit drop as
  with b as (
    select c.id as card_id, c.user_id, trim(c.nom) as player_name,
           nullif(trim(coalesce(nullif(trim(c.equipe), ''), c.team, '')), '') as team,
           nullif(trim(c.card_number), '') as card_number,
           case when coalesce(trim(c.variation), '') ~* '^(base)?$' then null else trim(c.variation) end as variation,
           coalesce(c.rc, false) as is_rc,
           (coalesce(c.auto, false) or coalesce(c.variation ~* '(auto|signature|signed|\mink\M)', false)) as is_auto,
           (coalesce(c.patch, false) or coalesce(c.variation ~* '(patch|jersey|relic|memorabilia|swatch|fabric|remnant|woven|logoman)', false)) as is_patch,
           c.image_recto as image_url,
           nullif(trim(c.collection), '') as set_name,
           (substring(c.annee from '((?:19|20)\d{2})'))::integer as set_year,
           nullif(trim(c.marque), '') as set_brand,
           case when c.num ~ '/\s*\d{1,6}\s*$' then (substring(c.num from '/\s*(\d{1,6})\s*$'))::integer end as run,
           nullif(nullif(c.jeu, ''), 'sport') as jeu, c.set_entry_id
    from public.cartes_manuelles c
    where c.image_recto like '%/storage/v1/object/public/%'
      and char_length(trim(coalesce(c.nom, ''))) between 1 and 80
      and coalesce(c.item_type, 'card') = 'card'
      and not exists (select 1 from _exclus x where x.id = c.user_id)
      and not exists (select 1 from _prives x where x.card_key = c.image_recto)
  )
  select b.card_id, b.user_id, b.player_name, b.team, b.card_number, b.variation, b.is_rc, b.is_auto, b.is_patch, b.image_url, b.set_name, b.set_year, b.set_brand, b.run,
         coalesce(b.jeu, cs.sport, ts.sport) as sport,
         (b.is_auto::int + b.is_patch::int + (b.run is not null)::int) as score,
         (case when b.run between 1 and 15 then 5
               when b.is_auto or (b.is_patch::int + (b.run is not null)::int + b.is_rc::int) >= 2 then 4
               when b.run is not null or b.is_patch or (b.is_rc and b.variation is not null) then 3
               when b.is_rc or b.variation is not null then 2
               else 1 end)::smallint as rarity
  from b
  left join public.card_set_entries e on e.id = b.set_entry_id
  left join public.card_sets cs on cs.id = e.set_id
  left join public.pack_team_sport ts on ts.team = lower(b.team);
  create unique index on _m (card_id);
  analyze _m;

  update public.pack_pool p set
    player_name = m.player_name, team = m.team, card_number = m.card_number, variation = m.variation, is_rc = m.is_rc, is_auto = m.is_auto, is_patch = m.is_patch,
    image_url = m.image_url, set_name = m.set_name, set_year = m.set_year, set_brand = m.set_brand, print_run = m.run, sport = m.sport, score = m.score, rarity = m.rarity,
    credit_user = m.user_id, hidden = false
  from _m m
  where p.card_id = m.card_id
    and (p.player_name, p.team, p.card_number, p.variation, p.is_rc, p.is_auto, p.is_patch, p.image_url, p.set_name, p.set_year, p.set_brand, p.print_run, p.sport, p.rarity, p.hidden)
        is distinct from
        (m.player_name, m.team, m.card_number, m.variation, m.is_rc, m.is_auto, m.is_patch, m.image_url, m.set_name, m.set_year, m.set_brand, m.run, m.sport, m.rarity, false);
  insert into public.pack_pool (entry_id, card_id, set_id, card_number, player_name, team, variation, is_rc, is_auto, is_patch, image_url,
                                set_name, set_year, set_brand, print_run, sport, credit_user, score, rarity)
  select -nextval('public.pack_member_seq'), m.card_id, 0, m.card_number, m.player_name, m.team, m.variation, m.is_rc, m.is_auto, m.is_patch, m.image_url,
         m.set_name, m.set_year, m.set_brand, m.run, m.sport, m.user_id, m.score, m.rarity
  from _m m where not exists (select 1 from public.pack_pool p where p.card_id = m.card_id);
  update public.pack_pool p set hidden = true where p.card_id is not null and not p.hidden and not exists (select 1 from _m m where m.card_id = p.card_id);

  -- 3c. une même photo n'est tirable qu'une fois : la ligne de checklist d'abord
  create temp table _canon on commit drop as
    select entry_id, first_value(entry_id) over (partition by image_url order by (card_id is not null), (variation is not null), rarity, entry_id) as canon
    from public.pack_pool where not hidden;
  create unique index on _canon (entry_id);
  analyze _canon;
  update public.pack_pool p set dup_of = nullif(k.canon, p.entry_id) from _canon k where k.entry_id = p.entry_id and p.dup_of is distinct from nullif(k.canon, p.entry_id);
  -- les cartes déjà tirées sur une ligne en double sont rattachées à la ligne tirable (et comptées comme doublons)
  with parti as (
    delete from public.user_pack_cards c using public.pack_pool p
    where p.entry_id = c.entry_id and not p.hidden and p.dup_of is not null
    returning c.user_id, p.dup_of as canon, c.qty, c.first_at, c.last_at
  )
  insert into public.user_pack_cards (user_id, entry_id, qty, first_at, last_at)
  select user_id, canon, sum(qty)::integer, min(first_at), max(last_at) from parti group by user_id, canon
  on conflict (user_id, entry_id) do update set qty = public.user_pack_cards.qty + excluded.qty,
    first_at = least(public.user_pack_cards.first_at, excluded.first_at), last_at = greatest(public.user_pack_cards.last_at, excluded.last_at);

  -- 3d. positions de tirage
  create temp table _pos on commit drop as
    select entry_id,
           (row_number() over (partition by rarity order by rid))::integer as pos,
           case when sport is not null then (row_number() over (partition by sport, rarity order by rid))::integer end as pos_sport
    from public.pack_pool where not hidden and dup_of is null;
  create unique index on _pos (entry_id);
  analyze _pos;
  update public.pack_pool p set pos = null, pos_sport = null
    where (p.pos is not null or p.pos_sport is not null) and not exists (select 1 from _pos k where k.entry_id = p.entry_id);
  update public.pack_pool p set pos = k.pos, pos_sport = k.pos_sport from _pos k
    where k.entry_id = p.entry_id and (p.pos, p.pos_sport) is distinct from (k.pos, k.pos_sport);

  select count(*) into n from _pos;
  update public.pack_state set rebuilt_at = t0, tried_at = t0, last_error = null,
    duration_ms = (extract(epoch from clock_timestamp() - t0) * 1000)::integer,
    info = jsonb_build_object(
      'total', n,
      'rarity', (select coalesce(jsonb_object_agg(rarity::text, c), '{}'::jsonb) from (select rarity, count(*) c from public.pack_pool where pos is not null group by rarity) r),
      'bySport', (select coalesce(jsonb_object_agg(sport, rr), '{}'::jsonb) from (
          select sport, jsonb_object_agg(rarity::text, c) as rr from (select sport, rarity, count(*) c from public.pack_pool where pos_sport is not null group by sport, rarity) x group by sport) y))
  where id;
  return n;
end $$;

create or replace function public.pack_pool_info() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select info from public.pack_state where id),
    jsonb_build_object(
      'total', (select count(*) from public.pack_pool where dup_of is null and not hidden),
      'rarity', (select coalesce(jsonb_object_agg(rarity::text, n), '{}'::jsonb) from (select rarity, count(*) n from public.pack_pool where dup_of is null and not hidden group by rarity) r),
      'bySport', (select coalesce(jsonb_object_agg(sport, rr), '{}'::jsonb) from (
          select sport, jsonb_object_agg(rarity::text, n) as rr from (select sport, rarity, count(*) n from public.pack_pool where sport is not null and dup_of is null and not hidden group by sport, rarity) x group by sport) y)))
$$;

-- une carte retirée n'apparaît plus dans les collections
create or replace function public.pack_inventory(p_user uuid) returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', p.entry_id, 'setId', p.set_id, 'qty', c.qty, 'first', c.first_at, 'last', c.last_at, 'rarity', p.rarity, 'player', p.player_name,
           'team', p.team, 'number', p.card_number, 'variation', p.variation, 'rc', p.is_rc, 'auto', p.is_auto, 'patch', p.is_patch, 'run', p.print_run, 'img', p.image_url,
           'set', p.set_name, 'year', p.set_year, 'brand', p.set_brand, 'sport', p.sport, 'credit', p.credit_user)
  from public.user_pack_cards c join public.pack_pool p on p.entry_id = c.entry_id
  where c.user_id = p_user and not p.hidden
  order by c.last_at desc
  limit 5000
$$;

-- 4. Mise à jour : demandée par l'admin, ou une fois par nuit (3 h UTC)
create or replace function public.pack_request_rebuild() returns void
language sql security definer set search_path = public as $$
  update public.pack_state set requested_at = now() where id
$$;

create or replace function public.pack_rebuild_tick() returns text
language plpgsql security definer set search_path = public as $$
declare s public.pack_state%rowtype; nuit timestamptz := (date_trunc('day', now() at time zone 'utc') + interval '3 hours') at time zone 'utc';
begin
  if not pg_try_advisory_xact_lock(hashtext('pack_rebuild')) then return 'déjà en cours'; end if;
  select * into s from public.pack_state where id;
  if not (s.requested_at > coalesce(s.tried_at, '-infinity') or (now() >= nuit and coalesce(s.tried_at, '-infinity') < nuit)) then return 'rien à faire'; end if;
  begin
    perform public.rebuild_pack_pool();
  exception when others then
    update public.pack_state set tried_at = now(), last_error = sqlerrm where id;
    return 'erreur : ' || sqlerrm;
  end;
  return 'fait';
end $$;

-- 5. Retraits immédiats : refus d'un membre, carte rendue privée, carte supprimée
create or replace function public.pack_on_refus() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- retrait immédiat ; un retour dans le jeu attend la mise à jour de la nuit (basculer le réglage en boucle ne coûte rien à la base)
  if new.packs_refus then update public.pack_pool set hidden = true, pos = null, pos_sport = null where credit_user = new.id and not hidden; end if;
  return new;
end $$;
drop trigger if exists pack_refus on public.profiles;
create trigger pack_refus after update of packs_refus on public.profiles for each row when (old.packs_refus is distinct from new.packs_refus) execute function public.pack_on_refus();

create or replace function public.pack_on_private() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.pack_pool set hidden = true, pos = null, pos_sport = null where image_url = new.card_key and not hidden;
  return new;
end $$;
drop trigger if exists pack_private on public.cartes_privees;
create trigger pack_private after insert on public.cartes_privees for each row execute function public.pack_on_private();

create or replace function public.pack_on_card_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.pack_pool set hidden = true, pos = null, pos_sport = null where card_id = old.id;
  return old;
end $$;
drop trigger if exists pack_card_delete on public.cartes_manuelles;
create trigger pack_card_delete after delete on public.cartes_manuelles for each row execute function public.pack_on_card_delete();

revoke all on function public.rebuild_pack_pool() from public, anon, authenticated;
revoke all on function public.pack_pool_info() from public, anon, authenticated;
revoke all on function public.pack_inventory(uuid) from public, anon, authenticated;
revoke all on function public.pack_request_rebuild() from public, anon, authenticated;
revoke all on function public.pack_rebuild_tick() from public, anon, authenticated;
revoke all on function public.pack_on_refus() from public, anon, authenticated;
revoke all on function public.pack_on_private() from public, anon, authenticated;
revoke all on function public.pack_on_card_delete() from public, anon, authenticated;
grant execute on function public.rebuild_pack_pool() to service_role;
grant execute on function public.pack_pool_info() to service_role;
grant execute on function public.pack_inventory(uuid) to service_role;
grant execute on function public.pack_request_rebuild() to service_role;

-- 6. Tâche planifiée (gratuite, dans la base) : toutes les 5 minutes, ne travaille que s'il y a une demande ou une fois par nuit
do $do$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('packs-mise-a-jour', '*/5 * * * *', 'set statement_timeout = 0; select public.pack_rebuild_tick();');
  else
    raise notice 'pg_cron indisponible : lancer select public.pack_rebuild_tick(); à la main';
  end if;
end $do$;
