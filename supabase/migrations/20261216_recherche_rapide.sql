-- VITESSE. Pour un visiteur ou un membre, la règle d'accès appelait « cette carte est-elle privée ? » sur CHACUNE des ~166 000 cartes
-- à chaque recherche (2 s au lieu de 0,05 s). Or seuls quelques membres ont des cartes privées : la vérification carte par carte ne se
-- fait plus que pour eux. Les cartes visibles sont exactement les mêmes qu'avant.
begin;

create or replace function public.owners_with_private_cards()
returns uuid[] language sql stable security definer set search_path to 'public' as $$
  select coalesce(array_agg(distinct user_id), '{}'::uuid[]) from public.cartes_privees
$$;
revoke execute on function public.owners_with_private_cards() from public;
grant execute on function public.owners_with_private_cards() to anon, authenticated, service_role;

alter policy "Voir les cartes non privées ou les siennes" on public.cartes_manuelles using (
  (select auth.uid()) = user_id
  or not (user_id = any ((select public.owners_with_private_cards())::uuid[]) and public.is_card_private(user_id, image_recto))
);

commit;
