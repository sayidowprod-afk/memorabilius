-- Ménage des statistiques de visites. PARTIE 2 = SUPPRESSION DÉFINITIVE : à ne lancer qu'après l'accord du propriétaire.
-- Mesure du 3 décembre 2026 : 266 Mo au total ; seules les vues de galeries servent encore (badges, récapitulatif), l'admin ne regarde que 30 jours.

-- 1) Index jamais utilisé (37 Mo). Sans perte de données : il peut être recréé.
drop index if exists public.idx_page_views_country;

-- 2) Les anciennes vues hors galeries : résumées par mois, page et pays, puis supprimées. Les vues de galeries ne sont pas touchées.
create table if not exists public.page_views_resume (
  mois date not null,
  path text not null,
  country text not null default '',
  vues bigint not null,
  primary key (mois, path, country)
);
alter table public.page_views_resume enable row level security; -- aucune règle : lecture réservée au serveur
grant select, insert, update, delete on public.page_views_resume to service_role;

with anciennes as (
  delete from public.page_views
  where path not like '/galerie/%' and created_at < now() - interval '40 days'
  returning date_trunc('month', created_at)::date as mois, path, coalesce(country::text, '') as country
)
insert into public.page_views_resume (mois, path, country, vues)
select mois, path, country, count(*) from anciennes group by 1, 2, 3
on conflict (mois, path, country) do update set vues = page_views_resume.vues + excluded.vues;
