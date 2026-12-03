-- Ménage : deux index identiques sur la date d'ajout des cartes (environ 7 Mo chacun, et chaque ajout de carte les met à jour tous les deux).
drop index if exists public.idx_cartes_manuelles_created_at;
