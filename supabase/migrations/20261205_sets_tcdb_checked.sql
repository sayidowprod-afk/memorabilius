-- Sets relus sur TCDB : date de la dernière lecture réussie de la liste des cartes du set.
-- Sert à l'audit « sets avec un trou » (admin) : un set déjà relu sur TCDB dont le numéro manque encore n'a pas un vrai trou
-- (TCDB n'a simplement pas ce numéro) ; il n'est plus remontré. Écrit par scripts/import-tcdb.js (relance d'un set).
-- Retour en arrière : alter table public.card_sets drop column tcdb_checked_at;
alter table public.card_sets add column if not exists tcdb_checked_at timestamptz;
