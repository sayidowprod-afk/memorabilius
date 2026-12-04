import { supabase } from '@/lib/supabase'
import { setPlayerEntries } from '@/lib/setPlayerEntries'

// Lignes d'un joueur dans plusieurs sets, en UNE demande. Avant : une demande par set (jusqu'à 25 à la suite), et chacune coûtait à la base
// presque autant que la demande groupée (la recherche du nom est refaite à chaque fois).
// Si la réponse groupée est pleine (1 000 lignes, plafond de la base), on revient à la demande set par set pour ne rien perdre.
type Row = { set_id: number }
export async function playerRowsBySet(setIds: number[], name: string, cols: string): Promise<Map<number, Row[]>> {
  const out = new Map<number, Row[]>()
  if (!setIds.length) return out
  const add = (rows: Row[]) => { for (const r of rows) { const l = out.get(r.set_id); if (l) l.push(r); else out.set(r.set_id, [r]) } }
  if (setIds.length > 1) {
    const { data, error } = await supabase.from('card_set_entries').select(cols).in('set_id', setIds).ilike('player_name', name).limit(1000)
    if (!error && data && data.length < 1000) { add(data as unknown as Row[]); return out }
  }
  const each = await Promise.all(setIds.map(id => setPlayerEntries<Row>(supabase, id, name, cols, 400)))
  for (const r of each) add(r.data || [])
  return out
}
