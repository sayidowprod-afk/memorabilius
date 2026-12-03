-- SÉCURITÉ. Les notes privées des cartes (notes_perso sans « visible sur la fiche ») étaient lisibles sans compte, la table des cartes
-- étant publique. Elles passent dans une table que seul le propriétaire peut lire. AUCUNE NOTE N'EST PERDUE : elles sont déplacées.
-- À APPLIQUER SEULEMENT APRÈS la mise en ligne du code (la page « modifier une carte » doit savoir relire la nouvelle table).
begin;

create table if not exists public.cartes_notes_privees (
  card_id uuid primary key references public.cartes_manuelles(id) on delete cascade deferrable initially deferred,
  user_id uuid not null,
  note text not null,
  updated_at timestamptz not null default now()
);
alter table public.cartes_notes_privees enable row level security;
revoke all on public.cartes_notes_privees from anon;
drop policy if exists "notes privees : proprietaire" on public.cartes_notes_privees;
create policy "notes privees : proprietaire" on public.cartes_notes_privees for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (select 1 from public.cartes_manuelles c where c.id = card_id and c.user_id = (select auth.uid())));

-- Le site continue d'écrire la note sur la carte : la base la range au bon endroit. Une note vide n'efface rien (l'effacement
-- est demandé explicitement par la page de modification).
create or replace function public.ranger_note_privee()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(btrim(new.notes_perso), '') = '' then return new; end if;
  if coalesce(new.notes_perso_public, false) then
    delete from public.cartes_notes_privees where card_id = new.id;
    return new;
  end if;
  insert into public.cartes_notes_privees (card_id, user_id, note) values (new.id, new.user_id, new.notes_perso)
  on conflict (card_id) do update set user_id = excluded.user_id, note = excluded.note, updated_at = now();
  new.notes_perso := null;
  return new;
end $$;
revoke execute on function public.ranger_note_privee() from public, anon, authenticated;
drop trigger if exists ranger_note_privee on public.cartes_manuelles;
create trigger ranger_note_privee before insert or update of notes_perso, notes_perso_public on public.cartes_manuelles
  for each row execute function public.ranger_note_privee();

-- déplacement des notes existantes : la mise à jour déclenche le rangement ci-dessus
update public.cartes_manuelles set notes_perso = notes_perso
 where not coalesce(notes_perso_public, false) and coalesce(btrim(notes_perso), '') <> '';

-- sécurité : on annule tout s'il reste une note privée sur une carte
do $$
declare reste int;
begin
  select count(*) into reste from public.cartes_manuelles where not coalesce(notes_perso_public, false) and coalesce(btrim(notes_perso), '') <> '';
  if reste > 0 then raise exception 'Notes non déplacées : %', reste; end if;
end $$;

commit;

select count(*) as notes_privees_rangees from public.cartes_notes_privees;
