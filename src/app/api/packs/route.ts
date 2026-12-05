import { NextRequest, NextResponse } from 'next/server'
import { randomInt } from 'crypto'
import { createServerServiceClient } from '@/lib/supabaseServer'
import { rateLimited } from '@/lib/publicRateLimit'
import { TRADE_SPORTS, isWeekendBonus, PACK_EVERY_MIN_WEEKEND, PACK_EVERY_MIN, DUPES_PER_PACK, MIN_SPORT_POOL, PACK_MAX, PITY_LIMIT, type MemberInfo, type PackCard, type Rarity } from '@/lib/packs'
import { drawPack } from '@/lib/packDraw'

export const maxDuration = 30
const admin = createServerServiceClient()

type PoolRow = { entry_id: number; set_id: number; player_name: string; team: string | null; card_number: string | null; variation: string | null; is_rc: boolean; is_auto: boolean; image_url: string; set_name: string | null; set_year: number | null; set_brand: string | null; sport: string | null; credit_user: string | null; rarity: number; is_patch?: boolean; print_run?: number | null; meta?: Omit<MemberInfo, 'id'> | null }
type Info = { total: number; rarity: Record<string, number>; bySport?: Record<string, Record<string, number>> }
// tant que la migration à jour n'est pas lancée, pack_stock n'accepte pas la cadence : on retombe sur l'ancienne signature
async function stockRpc(user: string, use: boolean) {
  const r = await admin.rpc('pack_stock', { p_user: user, p_use: use, p_max: PACK_MAX, p_every: everyMin() })
  if (r.error) return admin.rpc('pack_stock', { p_user: user, p_use: use, p_max: PACK_MAX })
  return r
}
const everyMin = () => (isWeekendBonus() ? PACK_EVERY_MIN_WEEKEND : PACK_EVERY_MIN)

// Infos du pot mises en cache 1 min (le pot ne change que quand on relance rebuild_pack_pool) ; 5 s en développement local
let infoCache: { at: number; v: Info } | null = null
async function poolInfo(): Promise<Info> {
  if (infoCache && Date.now() - infoCache.at < (process.env.NODE_ENV !== 'production' ? 5_000 : 60_000)) return infoCache.v
  const { data, error } = await admin.rpc('pack_pool_info')
  if (error || !data) throw new Error(error?.message || 'pot indisponible')
  infoCache = { at: Date.now(), v: data as Info }
  return infoCache.v
}

// Nombre de cartes d'un joueur dans une rareté (pour limiter son poids au tirage), gardé 10 min
const joueurs = new Map<string, { at: number; n: number }>()
async function playerCount(rarity: number, player: string, sport: string): Promise<number> {
  const k = `${rarity}|${sport}|${player}`, c = joueurs.get(k)
  if (c && Date.now() - c.at < 600_000) return c.n
  const build = (positions: boolean) => {
    let q = admin.from('pack_pool').select('entry_id', { count: 'exact', head: true }).eq('rarity', rarity).eq('player_name', player)
    q = positions ? q.not('pos', 'is', null) : q.is('dup_of', null)
    return sport ? q.eq('sport', sport) : q
  }
  let res = await build(true)
  if (res.error) res = await build(false)   // migration 20261218 pas encore lancée
  const { count } = res
  if (joueurs.size >= 5000) joueurs.clear()
  joueurs.set(k, { at: Date.now(), n: count ?? 1 })
  return count ?? 1
}

// En développement local, on peut rouvrir des packs à volonté pour tester (jamais en production)
const DEV = process.env.NODE_ENV !== 'production'

async function auth(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user } } = await admin.auth.getUser(token)
  return user
}

async function creditNames(ids: (string | null)[]): Promise<Record<string, string>> {
  const uniq = [...new Set(ids.filter((x): x is string => !!x))]
  const out: Record<string, string> = {}
  if (!uniq.length) return out
  const { data } = await admin.from('profiles').select('id, display_name').in('id', uniq)
  for (const p of data || []) if (p.display_name) out[p.id as string] = p.display_name as string
  return out
}

const toCard = (r: PoolRow, credits: Record<string, string>): PackCard => ({
  id: r.entry_id, setId: r.set_id, rarity: r.rarity as Rarity, player: r.player_name, team: r.team, number: r.card_number, variation: r.variation, rc: r.is_rc, auto: r.is_auto, patch: !!r.is_patch, run: r.print_run ?? null,
  img: r.image_url, set: r.set_name, year: r.set_year, brand: r.set_brand, sport: r.sport, credit: r.credit_user ? credits[r.credit_user] || null : null,
  member: r.sport === 'collectionneur' && r.meta && r.credit_user ? { ...r.meta, id: r.credit_user } : null,
})

export async function GET(req: NextRequest) {
  const user = await auth(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (rateLimited(req, 'packs-get', 120, 60_000)) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  const view = req.nextUrl.searchParams.get('view') || 'state'
  if (view === 'inventory') {
    // Supabase plafonne chaque réponse à 1000 lignes : on lit l'inventaire par pages de 1000
    const rows: { credit: string | null }[] = []
    for (let from = 0; from < 20000; from += 1000) {
      const { data, error } = await admin.rpc('pack_inventory', { p_user: user.id }).range(from, from + 999)
      if (error) return NextResponse.json({ error: error.message }, { status: 503 })
      const page = (data || []) as { credit: string | null }[]
      rows.push(...page)
      if (page.length < 1000) break
    }
    const credits = await creditNames(rows.map(r => r.credit))
    return NextResponse.json({ cards: rows.map(r => ({ ...r, credit: r.credit ? credits[r.credit] || null : null })) })
  }
  try {
    const [info, stock, st, bon, dup] = await Promise.all([
      poolInfo(),
      stockRpc(user.id, false),
      admin.from('user_packs').select('pity, opened').eq('user_id', user.id).maybeSingle(),
      admin.from('user_bonus_packs').select('sport, qty').eq('user_id', user.id).gt('qty', 0),
      admin.rpc('pack_dupes', { p_user: user.id }),
    ])
    if (stock.error) throw new Error(stock.error.message)
    const k = stock.data as { stock: number; next: string | null }
    const row = st.data as { pity: number; opened: number } | null
    return NextResponse.json({ stock: k.stock, next: k.next, max: PACK_MAX, canFree: DEV || k.stock >= 1, pity: row?.pity ?? 0, opened: row?.opened ?? 0, info, dev: DEV,
      bonus: Object.fromEntries((bon.data || []).map(b => [b.sport as string, b.qty as number])), dupes: typeof dup.data === 'number' ? dup.data : 0, dupesPerPack: DUPES_PER_PACK,
      sports: TRADE_SPORTS.map(sp => [sp, Object.values(info.bySport?.[sp] || {}).reduce((x, y) => x + y, 0)] as [string, number]),
      weekend: isWeekendBonus(), everyMin: everyMin() })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  const user = await auth(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (rateLimited(req, 'packs-open', 30, 60_000)) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const body = await req.json().catch(() => ({})) as { action?: string; sport?: string; bonus?: string }
  // échange de doublons contre un pack bonus (par thème)
  if (body.action === 'trade') {
    const sp = String(body.sport || 'any')
    if (sp !== 'any') { try { const inf = await poolInfo(); const n = Object.values(inf.bySport?.[sp] || {}).reduce((x, y) => x + y, 0); if (n < MIN_SPORT_POOL) return NextResponse.json({ error: 'Ce thème n’est pas encore disponible.' }, { status: 400 }) } catch { return NextResponse.json({ error: 'Indisponible' }, { status: 503 }) } }
    const { data } = await admin.rpc('pack_trade_dupes', { p_user: user.id, p_sport: sp, p_cost: DUPES_PER_PACK })
    if (!(data as { ok?: boolean } | null)?.ok) return NextResponse.json({ error: `Il te faut ${DUPES_PER_PACK} doublons.` }, { status: 409 })
    return NextResponse.json({ ok: true })
  }
  const bonusSport = body.bonus ? String(body.bonus) : ''

  let info: Info
  try { info = await poolInfo() } catch { return NextResponse.json({ error: 'Le jeu n’est pas encore prêt (le pot de cartes est vide).' }, { status: 503 }) }

  const { data: st } = await admin.from('user_packs').select('pity').eq('user_id', user.id).maybeSingle()
  const before = st as { pity: number } | null
  const pity = before?.pity ?? 0

  // 1) on prend un pack : un pack bonus (doublons) si demandé, sinon dans la réserve, de façon atomique (impossible de dépenser deux fois le même, même avec deux onglets)
  const sportFilter = bonusSport && bonusSport !== 'any' ? bonusSport : ''
  if (bonusSport) {
    const { data: okb } = await admin.rpc('pack_bonus_use', { p_user: user.id, p_sport: bonusSport, p_delta: -1 })
    if (!okb) return NextResponse.json({ error: 'Plus de pack bonus de ce thème.' }, { status: 409 })
  } else if (!DEV) {
    const { data: got } = await stockRpc(user.id, true)
    const k = got as { ok: boolean; next: string | null } | null
    if (!k?.ok) return NextResponse.json({ error: 'Plus de pack en réserve : le prochain arrive bientôt.', next: k?.next ?? null }, { status: 409 })
  }
  const refund = async () => { if (bonusSport) await admin.rpc('pack_bonus_use', { p_user: user.id, p_sport: bonusSport, p_delta: 1 }); else if (!DEV) await admin.rpc('pack_refund', { p_user: user.id, p_max: PACK_MAX }) }
  const rcount: Record<string, number> = sportFilter ? (info.bySport?.[sportFilter] || {}) : info.rarity

  try {
    // 2) tirage (règles dans lib/packDraw.ts) : position aléatoire exacte dans la rareté choisie
    // cartes déjà possédées : on les évite le plus souvent (il peut y en avoir, mais moins)
    const ownedSet = new Set<number>()
    for (let from = 0; from < 20000; from += 1000) {   // pages de 1000 (plafond Supabase)
      const { data: own } = await admin.from('user_pack_cards').select('entry_id').eq('user_id', user.id).order('entry_id').range(from, from + 999)
      for (const o of own || []) ownedSet.add(o.entry_id as number)
      if ((own?.length || 0) < 1000) break
    }
    const rows = await drawPack<PoolRow>({
      rcount, owned: ownedSet, rand: max => randomInt(0, Math.max(1, max)),
      card: async (r, k) => {
        // le pot compte des dizaines de milliers de cartes : on vise directement la position (calculée à chaque mise à jour)
        let q = admin.from('pack_pool').select('*').eq('rarity', r).eq(sportFilter ? 'pos_sport' : 'pos', k + 1)
        if (sportFilter) q = q.eq('sport', sportFilter)
        let res = await q.limit(1)
        if (res.error) {   // migration 20261218 pas encore lancée
          let old = admin.from('pack_pool').select('*').eq('rarity', r).is('dup_of', null)
          if (sportFilter) old = old.eq('sport', sportFilter)
          res = await old.order('rid', { ascending: true }).range(k, k)
        }
        return (res.data?.[0] || null) as PoolRow | null
      },
      playerCount: (r, player) => playerCount(r, player, sportFilter),
      members: sportFilter ? 0 : info.bySport?.collectionneur?.['4'] || 0,
      member: async k => {
        const { data } = await admin.from('pack_pool').select('*').eq('sport', 'collectionneur').eq('rarity', 4).eq('pos_sport', k + 1).limit(1)
        return (data?.[0] || null) as PoolRow | null
      },
    }, pity)
    if (rows.length < 3) throw new Error('pas assez de cartes dans le pot')
    rows.sort((a, b) => a.rarity - b.rarity)   // la meilleure carte sort en dernier

    const best = Math.max(...rows.map(r => r.rarity))
    const newPity = best >= 4 ? 0 : pity + 1
    await admin.rpc('pack_finish', { p_user: user.id, p_pity: newPity })
    const { data: had } = await admin.from('user_pack_cards').select('entry_id, qty').eq('user_id', user.id).in('entry_id', rows.map(r => r.entry_id))
    const hadMap = new Map((had || []).map(h => [h.entry_id as number, h.qty as number]))
    const rec = await admin.rpc('pack_record', { p_user: user.id, p_ids: rows.map(r => r.entry_id) })
    if (rec.error) console.error('[packs] enregistrement du tirage impossible (relancer 20261203_packs.sql) :', rec.error.message)
    const credits = await creditNames(rows.map(r => r.credit_user))
    return NextResponse.json({ cards: rows.map(r => ({ ...toCard(r, credits), isNew: !hadMap.has(r.entry_id), owned: hadMap.get(r.entry_id) || 0 })), pity: newPity, pityHit: pity >= PITY_LIMIT - 1 && best >= 4 })
  } catch (e) {
    await refund()
    return NextResponse.json({ error: 'Le tirage a échoué, ton pack t’est rendu. ' + (e as Error).message }, { status: 500 })
  }
}
