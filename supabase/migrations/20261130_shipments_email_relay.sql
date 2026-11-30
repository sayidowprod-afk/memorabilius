-- Livraison : e-mail du destinataire (facultatif) et coordonnées du point relais choisi sur la carte (pour l'afficher au vendeur).
-- Mêmes règles que le reste de la table : écriture par les routes serveur, lecture acheteur/vendeur, effacement 30 jours après la livraison.
alter table public.shipments add column if not exists email text;
alter table public.shipments add column if not exists relay_lat double precision;
alter table public.shipments add column if not exists relay_lng double precision;
