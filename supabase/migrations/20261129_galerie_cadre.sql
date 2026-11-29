-- Cadre du Grail Wall (choisi par le membre dans « Personnaliser ma galerie »). Colonne texte nullable : null = cadre doré d'origine.
-- La table profiles existe déjà : ses droits (lecture publique, modification par le propriétaire) s'appliquent à la nouvelle colonne.
alter table public.profiles add column if not exists galerie_cadre text;
alter table public.profiles drop constraint if exists profiles_galerie_cadre_check;
alter table public.profiles add constraint profiles_galerie_cadre_check
  check (galerie_cadre is null or galerie_cadre in ('bois', 'noir', 'neon', 'chrome', 'musee', 'boitier'));
