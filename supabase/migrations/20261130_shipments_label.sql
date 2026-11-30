-- Bordereau automatique Boxtal : identifiant de la commande chez Boxtal (le PDF et le suivi sont relus à la demande, l'adresse de téléchargement expire).
alter table public.shipments add column if not exists boxtal_order_id text;
