-- Fond des cartes de la galerie (choisi par le membre dans « Personnaliser ma galerie »). Colonne texte nullable : null = fond d'origine.
alter table public.profiles add column if not exists galerie_fond_cartes text;
alter table public.profiles drop constraint if exists profiles_galerie_fond_cartes_check;
alter table public.profiles add constraint profiles_galerie_fond_cartes_check
  check (galerie_fond_cartes is null or galerie_fond_cartes in ('minuit', 'carbone', 'velours', 'accent', 'bois', 'cuir', 'holo', 'pain_epice'));
