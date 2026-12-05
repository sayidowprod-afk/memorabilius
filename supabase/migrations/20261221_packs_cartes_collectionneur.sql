-- Packs : chaque membre devient une carte « Collectionneur » épique (photo, pseudo, chiffres de sa galerie).
-- Mise à jour avec le reste du jeu (chaque nuit ou depuis l'admin). Le réglage « Mes cartes dans les packs » désactivé la retire aussi.
-- À lancer après 20261220. Le jeu est complété par la tâche planifiée dans les 5 minutes.
alter table public.pack_pool add column if not exists member_id uuid;
alter table public.pack_pool add column if not exists meta jsonb;
create unique index if not exists idx_pack_pool_member on public.pack_pool (member_id) where member_id is not null;

create or replace function public.rebuild_pack_pool() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; t0 timestamptz := clock_timestamp();
begin
  drop table if exists _exclus, _prives, _ok, _m, _canon, _pos, _el, _g, _gs, _libres, _places, _libres_s, _places_s, _neuf, _neuf_s, _s, _mb;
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
  update public.pack_pool p set hidden = true where p.card_id is null and p.member_id is null and not p.hidden and not exists (select 1 from _ok o where o.entry_id = p.entry_id);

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

  -- 3b bis. une carte « Collectionneur » par membre (épique), avec ses chiffres du jour ; les cartes privées ne sont pas comptées
  create temp table _s on commit drop as
    select c.user_id, count(*) as cartes, count(*) filter (where c.rc) as rc, count(*) filter (where c.auto) as autos,
           count(*) filter (where c.num ~ '/\s*\d') as num
    from public.cartes_manuelles c
    where coalesce(c.item_type, 'card') = 'card' and not exists (select 1 from _prives x where x.card_key = c.image_recto)
    group by c.user_id;
  create temp table _mb on commit drop as
    select p.id, left(trim(p.display_name), 40) as nom,
           case when p.avatar_url ~ '^https://' then p.avatar_url else '' end as img,
           jsonb_build_object('cards', coalesce(s.cartes, 0), 'rc', coalesce(s.rc, 0), 'auto', coalesce(s.autos, 0), 'num', coalesce(s.num, 0),
             'since', extract(year from p.created_at)::integer, 'team', p.favorite_teams[1]) as meta
    from public.profiles p left join _s s on s.user_id = p.id
    where trim(coalesce(p.display_name, '')) <> '' and not exists (select 1 from _exclus x where x.id = p.id);
  create unique index on _mb (id);
  analyze _mb;
  update public.pack_pool p set player_name = m.nom, image_url = m.img, meta = m.meta, hidden = false
  from _mb m
  where p.member_id = m.id and (p.player_name, p.image_url, p.meta, p.hidden) is distinct from (m.nom, m.img, m.meta, false);
  insert into public.pack_pool (entry_id, set_id, member_id, meta, player_name, image_url, sport, credit_user, rarity)
  select -nextval('public.pack_member_seq'), 0, m.id, m.meta, m.nom, m.img, 'collectionneur', m.id, 4
  from _mb m where not exists (select 1 from public.pack_pool p where p.member_id = m.id);
  update public.pack_pool p set hidden = true where p.member_id is not null and not p.hidden and not exists (select 1 from _mb m where m.id = p.member_id);

  -- 3c. une même photo n'est tirable qu'une fois : la ligne de checklist d'abord
  create temp table _canon on commit drop as
    select entry_id, first_value(entry_id) over (partition by image_url order by (card_id is not null), (variation is not null), rarity, entry_id) as canon
    from public.pack_pool where not hidden and member_id is null;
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

  -- 3d. positions de tirage : chaque carte garde son numéro ; seuls les trous (retraits) sont rebouchés, les nouvelles vont à la suite
  create temp table _el on commit drop as
    select entry_id, rarity, sport, rid, pos, pos_sport, member_id is not null as membre from public.pack_pool where not hidden and dup_of is null;
  create unique index on _el (entry_id);
  analyze _el;
  -- numéros conservés : compris entre 1 et le nombre de cartes du groupe, une seule carte par numéro
  create temp table _g on commit drop as
    select distinct on (e.rarity, e.pos) e.entry_id, e.rarity, e.pos
    from _el e join (select rarity, count(*) as n from _el where not membre group by rarity) t on t.rarity = e.rarity
    where not e.membre and e.pos between 1 and t.n
    order by e.rarity, e.pos, e.rid;
  create unique index on _g (entry_id);
  create unique index on _g (rarity, pos);
  analyze _g;
  create temp table _gs on commit drop as
    select distinct on (e.sport, e.rarity, e.pos_sport) e.entry_id, e.sport, e.rarity, e.pos_sport
    from _el e join (select sport, rarity, count(*) as n from _el where sport is not null group by sport, rarity) t on t.sport = e.sport and t.rarity = e.rarity
    where e.pos_sport between 1 and t.n
    order by e.sport, e.rarity, e.pos_sport, e.rid;
  create unique index on _gs (entry_id);
  create unique index on _gs (sport, rarity, pos_sport);
  analyze _gs;
  -- numéros libres et cartes à placer, appariés dans l'ordre
  create temp table _libres on commit drop as
    select t.rarity, g.p, row_number() over (partition by t.rarity order by g.p) as k
    from (select rarity, count(*)::integer as n from _el where not membre group by rarity) t cross join lateral generate_series(1, t.n) g(p)
    where not exists (select 1 from _g x where x.rarity = t.rarity and x.pos = g.p);
  create temp table _places on commit drop as
    select e.entry_id, e.rarity, row_number() over (partition by e.rarity order by e.rid) as k
    from _el e where not e.membre and not exists (select 1 from _g x where x.entry_id = e.entry_id);
  create temp table _libres_s on commit drop as
    select t.sport, t.rarity, g.p, row_number() over (partition by t.sport, t.rarity order by g.p) as k
    from (select sport, rarity, count(*)::integer as n from _el where sport is not null group by sport, rarity) t cross join lateral generate_series(1, t.n) g(p)
    where not exists (select 1 from _gs x where x.sport = t.sport and x.rarity = t.rarity and x.pos_sport = g.p);
  create temp table _places_s on commit drop as
    select e.entry_id, e.sport, e.rarity, row_number() over (partition by e.sport, e.rarity order by e.rid) as k
    from _el e where e.sport is not null and not exists (select 1 from _gs x where x.entry_id = e.entry_id);
  analyze _libres; analyze _places; analyze _libres_s; analyze _places_s;
  create temp table _neuf on commit drop as
    select p.entry_id, l.p from _places p join _libres l on l.rarity = p.rarity and l.k = p.k;
  create temp table _neuf_s on commit drop as
    select p.entry_id, l.p from _places_s p join _libres_s l on l.sport = p.sport and l.rarity = p.rarity and l.k = p.k;
  analyze _neuf; analyze _neuf_s;
  create temp table _pos on commit drop as
    select e.entry_id, coalesce(g.pos, n.p::integer) as pos, coalesce(gs.pos_sport, ns.p::integer) as pos_sport
    from _el e
    left join _g g on g.entry_id = e.entry_id
    left join _neuf n on n.entry_id = e.entry_id
    left join _gs gs on gs.entry_id = e.entry_id
    left join _neuf_s ns on ns.entry_id = e.entry_id;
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

-- l'inventaire transmet les informations de la carte de membre
create or replace function public.pack_inventory(p_user uuid) returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', p.entry_id, 'setId', p.set_id, 'qty', c.qty, 'first', c.first_at, 'last', c.last_at, 'rarity', p.rarity, 'player', p.player_name,
           'team', p.team, 'number', p.card_number, 'variation', p.variation, 'rc', p.is_rc, 'auto', p.is_auto, 'patch', p.is_patch, 'run', p.print_run, 'img', p.image_url,
           'set', p.set_name, 'year', p.set_year, 'brand', p.set_brand, 'sport', p.sport, 'credit', p.credit_user,
           'member', case when p.member_id is not null then p.meta || jsonb_build_object('id', p.member_id) end)
  from public.user_pack_cards c join public.pack_pool p on p.entry_id = c.entry_id
  where c.user_id = p_user and not p.hidden
  order by c.last_at desc
  limit 5000
$$;

-- un compte supprimé disparaît du jeu tout de suite
create or replace function public.pack_on_member_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.pack_pool set hidden = true, pos = null, pos_sport = null, player_name = '—', image_url = '', meta = null where member_id = old.id;
  return old;
end $$;
revoke all on function public.pack_on_member_delete() from public, anon, authenticated;
drop trigger if exists pack_member_delete on public.profiles;
create trigger pack_member_delete after delete on public.profiles for each row execute function public.pack_on_member_delete();

select public.pack_request_rebuild();
