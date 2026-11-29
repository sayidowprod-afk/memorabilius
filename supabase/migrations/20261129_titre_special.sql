-- Titre spécial affiché à côté du pseudo (attribué à la main). 'premier' = premier membre de Memorabilius.
-- Colonne texte nullable : null = aucun titre. La table profiles existe déjà : lecture publique, modification par le propriétaire
-- (le membre pourrait donc se l'attribuer : on le verrouille ci-dessous par un déclencheur).
alter table public.profiles add column if not exists titre_special text;
alter table public.profiles drop constraint if exists profiles_titre_special_check;
alter table public.profiles add constraint profiles_titre_special_check check (titre_special is null or titre_special in ('premier'));

create or replace function public.protect_titre_special() returns trigger language plpgsql as $$
begin
  -- seul le rôle de service (ou l'éditeur SQL) peut changer ce champ
  if new.titre_special is distinct from old.titre_special and coalesce(auth.role(), 'service_role') not in ('service_role') then
    new.titre_special := old.titre_special;
  end if;
  return new;
end $$;
drop trigger if exists trg_protect_titre_special on public.profiles;
create trigger trg_protect_titre_special before update on public.profiles for each row execute function public.protect_titre_special();

update public.profiles set titre_special = 'premier' where id = '71be956d-d983-4119-a7c1-c5cb7e4eed22';
