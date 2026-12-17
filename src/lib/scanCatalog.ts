// Rattache la lecture de l'IA au catalogue réel : noms de sets (card_sets, TCDB) et variations / inserts connus de chaque set (card_set_entries),
// plus la variation la plus fréquente pour un tirage donné (/25, /99...) d'après les cartes des membres.
// Sert à scanHaiku : au lieu d'inventer un nom en texte libre, l'IA choisit dans la liste. Tout est mis en cache mémoire (6 h) ; en cas de
// lenteur ou d'erreur on renvoie simplement « rien de plus » et la lecture de l'IA reste telle quelle.
import { createClient } from '@supabase/supabase-js'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()

const TTL = 6 * 3600_000
const cache = new Map<string, { at: number; v: unknown }>()
async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.v as T
  const v = await fn()
  if (cache.size > 400) cache.clear()
  cache.set(key, { at: Date.now(), v })
  return v
}

export type CatalogSet = { id: number; short: string; sport: string }

// première année d'une saison ("2023-24" -> 2023)
export const startYear = (annee: string): number | null => { const m = annee.match(/(?:19|20)\d{2}/); return m ? Number(m[0]) : null }

// sets de cette marque et de cette année, avec le nom court (sans année ni marque) tel que les membres l'écrivent (« Prizm », « Select »...)
export async function setsFor(annee: string, brand: string): Promise<CatalogSet[]> {
  const y = startYear(annee); const b = brand.replace(/[%_,()]/g, ' ').trim()
  if (!y || b.length < 2) return []
  // année seule (« 2024 ») : peut être la saison 2023-24 ou 2024-25 -> les deux années
  const years = /^\s*(?:19|20)\d{2}\s*$/.test(annee) ? [y, y - 1] : [y]
  return cached(`sets|${years.join(',')}|${norm(b)}`, async () => {
    const { data } = await db.from('card_sets').select('id,name,sport').in('year', years).ilike('brand', b).limit(250).abortSignal(AbortSignal.timeout(1200))
    const brandRe = new RegExp('^' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+', 'i')
    return (data || []).map(r => ({ id: r.id as number, sport: String(r.sport || ''), short: String(r.name || '').replace(/^\d{4}(?:-\d{2,4})?\s+/, '').replace(brandRe, '').trim() })).filter(s => s.short)
  })
}

// variations / inserts / parallèles connus d'un set
export async function variationsFor(setId: number): Promise<string[]> {
  return cached(`vars|${setId}`, async () => {
    const seen = new Map<string, string>()
    for (let from = 0; from < 8000; from += 1000) {
      const { data } = await db.from('card_set_entries').select('variation').eq('set_id', setId).not('variation', 'is', null).range(from, from + 999).abortSignal(AbortSignal.timeout(1200))
      for (const r of data || []) { const v = String(r.variation || '').trim(); if (v && !seen.has(norm(v))) seen.set(norm(v), v) }
      if (!data || data.length < 1000) break
    }
    return [...seen.values()]
  })
}

// pour un tirage « /25 », la variation que les membres ont le plus souvent saisie (si assez d'observations et nettement majoritaire)
export async function runHint(brand: string, annee: string, collection: string, run: number): Promise<{ variation: string; n: number } | null> {
  const b = brand.replace(/[%_,()]/g, ' ').trim(); const c = collection.replace(/[%_,()]/g, ' ').trim()
  if (!b || !annee || !c || !run) return null
  const map = await cached(`run|${norm(b)}|${annee}|${norm(c)}`, async () => {
    const { data } = await db.from('cartes_manuelles').select('variation,num').ilike('marque', b).eq('annee', annee).ilike('collection', c).not('num', 'is', null).not('variation', 'is', null).limit(600).abortSignal(AbortSignal.timeout(1200))
    const m = new Map<number, Map<string, number>>()
    for (const r of data || []) {
      const mm = String(r.num || '').match(/\/\s*(\d{1,4})\b/); const v = String(r.variation || '').trim()
      if (!mm || !v) continue
      const k = Number(mm[1]); const inner = m.get(k) || new Map<string, number>(); inner.set(v, (inner.get(v) || 0) + 1); m.set(k, inner)
    }
    return m
  })
  const inner = map.get(run); if (!inner) return null
  let tot = 0, best = '', bn = 0
  for (const [v, n] of inner) { tot += n; if (n > bn) { best = v; bn = n } }
  return tot >= 3 && bn / tot >= 0.7 ? { variation: best, n: bn } : null
}

// remplace une écriture libre par l'écriture du catalogue quand elle correspond sans ambiguïté (« silver prizm » -> « Silver Prizm »)
export function snap(value: string, known: string[]): string | null {
  const n = norm(value); if (!n) return null
  const exact = known.find(k => norm(k) === n); if (exact) return exact
  const w = (x: string) => norm(x).split(' ').sort().join(' ') // mêmes mots dans un autre ordre
  return known.find(k => w(k) === w(value)) ?? null
}

export function matchSet(collection: string, sets: CatalogSet[]): CatalogSet[] {
  const n = norm(collection); if (!n) return []
  const exact = sets.filter(s => norm(s.short) === n); if (exact.length) return exact
  return sets.filter(s => { const k = norm(s.short); return k.length > 2 && (k.includes(n) || n.includes(k)) }).slice(0, 3)
}

// cartes de CE joueur dans ces sets (index sur player_name) : set, numéro et variation / insert de chaque carte qui existe vraiment
export type PlayerEntry = { set_id: number; card_number: string; variation: string }
export async function playerEntries(setIds: number[], nom: string): Promise<PlayerEntry[]> {
  const n = nom.split('/')[0].replace(/[%_,()]/g, ' ').trim()
  if (!setIds.length || n.length < 3) return []
  return cached(`pe|${setIds.join(',')}|${norm(n)}`, async () => {
    const { data } = await db.from('card_set_entries').select('set_id,card_number,variation').in('set_id', setIds).ilike('player_name', n).limit(600).abortSignal(AbortSignal.timeout(1200))
    return (data || []).map(r => ({ set_id: r.set_id as number, card_number: String(r.card_number || ''), variation: String(r.variation || '').trim() }))
  })
}

// « Prizm multicolore (rouge, blanc, bleu) » -> « Prizm multicolore » ; « aucune » -> vide
export function cleanVariation(v: string): string {
  const s = v.replace(/\s*[(\[].*?[)\]]\s*/g, ' ').replace(/\s+/g, ' ').trim()
  // « aucune », niveaux de Select (pas une variation), phrases parasites : rien
  if (/^(aucune?|none|n\/a|-|—|base|vide)$/i.test(s)) return ''
  if (/^(gold |silver |bronze )?(concourse|premier( level)?|field( level)?|club( level)?|courtside|terrace)$/i.test(s)) return ''
  if (/\b(round \d+|pick \d+|illisible|non visible|inconnu)\b/i.test(s)) return ''
  return s
}
