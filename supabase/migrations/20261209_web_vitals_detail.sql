-- Détail des réactions lentes (INP > 0,2 s) : élément touché (balise et classes CSS, jamais de texte), répartition du temps, puissance de l'appareil.
-- À appliquer dans le SQL editor de Supabase. Sans elle, le site continue de fonctionner (les mesures partent sans le détail).

alter table public.web_vitals add column if not exists detail jsonb;
alter table public.web_vitals drop constraint if exists web_vitals_detail_taille;
alter table public.web_vitals add constraint web_vitals_detail_taille check (detail is null or pg_column_size(detail) < 1500);

-- Page admin « Vitesse réelle » : les appuis lents regroupés par page, appareil et élément touché.
create or replace function public.web_vitals_slow(p_days integer default 7)
returns table (page text, device text, el text, ev text, n bigint, p75 double precision, attente double precision, calcul double precision, affichage double precision, memoire double precision)
language plpgsql security definer set search_path = public as $$
begin
  if not coalesce((select is_admin from public.profiles where id = auth.uid()), false) then
    raise exception 'réservé aux administrateurs';
  end if;
  return query
    select v.page, v.device, v.detail->>'el', v.detail->>'ev', count(*)::bigint,
           percentile_cont(0.75) within group (order by v.value),
           percentile_cont(0.5) within group (order by case when jsonb_typeof(v.detail->'wait') = 'number' then (v.detail->>'wait')::double precision end),
           percentile_cont(0.5) within group (order by case when jsonb_typeof(v.detail->'run') = 'number' then (v.detail->>'run')::double precision end),
           percentile_cont(0.5) within group (order by case when jsonb_typeof(v.detail->'paint') = 'number' then (v.detail->>'paint')::double precision end),
           percentile_cont(0.5) within group (order by case when jsonb_typeof(v.detail->'mem') = 'number' then (v.detail->>'mem')::double precision end)
    from public.web_vitals v
    where v.metric = 'INP' and v.value > 200 and v.detail is not null
      and v.created_at >= now() - make_interval(days => greatest(1, least(p_days, 30)))
    group by v.page, v.device, v.detail->>'el', v.detail->>'ev'
    order by count(*) desc, 6 desc
    limit 100;
end $$;
revoke all on function public.web_vitals_slow(integer) from public, anon;
grant execute on function public.web_vitals_slow(integer) to authenticated;
