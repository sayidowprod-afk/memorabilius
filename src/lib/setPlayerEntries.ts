import type { SupabaseClient } from '@supabase/supabase-js'

// Lignes d'un joueur dans UN set. La demande directe (set + nom) laissait la base chercher le nom dans les 15 millions de
// lignes avant de se limiter au set (souvent plusieurs centaines de ms) ; la fonction set_player_entries part du set
// (quelques ms). Pour plusieurs sets à la fois, la demande groupée directe reste la plus rapide (voir playerRowsBySet).
// Tant que la migration 20261219 n'est pas lancée, la demande directe est utilisée.
export async function setPlayerEntries<T>(client: SupabaseClient, setId: number, name: string, cols: string, limit: number, orderBy?: string): Promise<{ data: T[] | null; error: unknown }> {
  let q = client.rpc('set_player_entries', { p_set: setId, p_name: name }, { get: true }).select(cols)
  if (orderBy) q = q.order(orderBy)
  const viaFn = await q.limit(limit)
  if (!viaFn.error) return { data: viaFn.data as unknown as T[], error: null }
  let d = client.from('card_set_entries').select(cols).eq('set_id', setId).ilike('player_name', name)
  if (orderBy) d = d.order(orderBy)
  const direct = await d.limit(limit)
  return { data: direct.data as unknown as T[] | null, error: direct.error }
}
