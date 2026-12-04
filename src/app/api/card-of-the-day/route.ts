import { NextResponse } from 'next/server'
import { createServerServiceClient } from '@/lib/supabaseServer'
import { printRunOf, specialNum } from '@/lib/cardTags'

// CARTE DU JOUR : une carte de la communaute, la meme pour tout le monde toute la journee (fuseau de Paris), qui change a minuit.
// Choix : parmi toutes les cartes de la communaute (sans limite d'anciennete) qui ont une vraie photo et au moins un atout (RC, AUTO, PATCH ou numerotee),
// jamais une carte privee (table cartes_privees), jamais le compte de demonstration. La carte du jour est tiree de facon
// deterministe avec la date comme graine : tout le monde voit la meme.
// Le calcul lit jusqu'a 20 000 cartes (~20 requetes, 6 a 8 s) : il n'est donc fait QU'UNE FOIS PAR JOUR puis le resultat est range dans la table
// carte_du_jour (voir supabase/migrations/20261115_carte_du_jour.sql) ; les appels suivants lisent une seule ligne. Si la table n'existe pas encore,
// on recalcule comme avant (aucune panne). Avant chaque reutilisation on verifie que la carte existe toujours et n'est pas devenue privee.
// Reponse mise en cache au CDN au plus 6 h, et jamais au-dela de minuit (Paris).
export const dynamic = 'force-dynamic'

const supabase = createServerServiceClient()

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

// la carte rangee pour aujourd'hui, si elle existe encore et n'est pas privee
async function readStored(day: string): Promise<any | null> {
  try {
    const { data, error } = await supabase.from('carte_du_jour').select('card_id, payload').eq('day', day).maybeSingle()
    if (error || !data?.payload?.card) return null
    const card = data.payload.card
    const [{ data: row }, { data: priv }] = await Promise.all([
      supabase.from('cartes_manuelles').select('id, image_recto_thumb').eq('id', data.card_id).eq('user_id', card.owner?.id).eq('image_recto', card.image).maybeSingle(),
      supabase.from('cartes_privees').select('card_key').eq('user_id', card.owner?.id).eq('card_key', card.image).limit(1),
    ])
    if (!row || (priv && priv.length > 0)) return null
    return { ...data.payload, card: { ...card, thumb: (row as { image_recto_thumb?: string | null }).image_recto_thumb || undefined } }
  } catch { return null }
}

export async function GET() {
  const day = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date()) // AAAA-MM-JJ
  // minuit (Europe/Paris) du jour courant, en UTC
  const parisNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }))
  const offsetMs = parisNow.getTime() - new Date().getTime() + new Date().getMilliseconds() * 0
  const startParis = new Date(Date.now() + offsetMs); startParis.setHours(0, 0, 0, 0)
  const startOfDayParis = new Date(startParis.getTime() - offsetMs).toISOString()
  // le cache CDN ne depasse jamais minuit (Paris) ; le client ajoute ?d=AAAA-MM-JJ, donc une nouvelle journee = une nouvelle entree de cache
  const secondsToMidnight = Math.max(60, Math.min(21600, Math.round((86400000 - (parisNow.getHours() * 3600000 + parisNow.getMinutes() * 60000 + parisNow.getSeconds() * 1000)) / 1000)))
  // 6 h au plus (avant : 1 h) ; stale-while-revalidate : apres expiration, le visiteur recoit tout de suite l'ancienne reponse pendant que la nouvelle se prepare
  const headers = { 'Cache-Control': `public, s-maxage=${secondsToMidnight}, stale-while-revalidate=3600` }

  const stored = await readStored(day)
  if (stored) return NextResponse.json(stored, { headers })

  // toutes les cartes de la communaute avec au moins un atout, quelle que soit leur anciennete (lecture par pages de 1000)
  const recent: any[] = []
  for (let from = 0; from < 20000; from += 1000) {
    const { data: page } = await supabase
      .from('cartes_manuelles')
      .select('id, user_id, nom, annee, marque, collection, variation, num, rc, auto, patch, image_recto, is_horizontal, created_at')
      .not('image_recto', 'is', null)
      .or('rc.eq.true,auto.eq.true,patch.eq.true,num.not.is.null')
      .lt('created_at', startOfDayParis)   // jamais les cartes ajoutees AUJOURD'HUI : le lot de candidats ne bouge plus de la journee
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + 999)
    if (!page?.length) break
    recent.push(...page)
    if (page.length < 1000) break
  }

  let cands = recent.filter((c: any) =>
    /^https?:\/\//.test(c.image_recto || '') && !c.is_horizontal && c.nom && (c.rc || c.auto || c.patch || c.num))
  if (!cands.length) return NextResponse.json({ card: null })

  const userIds = [...new Set(cands.map((c: any) => c.user_id))]
  const [{ data: profiles }, { data: priv }] = await Promise.all([
    supabase.from('profiles').select('id, display_name, slug, is_demo, avatar_url, stats_total').in('id', userIds),
    supabase.from('cartes_privees').select('user_id, card_key').in('user_id', userIds),
  ])
  const demo = new Set((profiles || []).filter((p: any) => p.is_demo).map((p: any) => p.id))
  const hidden = new Set((priv || []).map((p: any) => `${p.user_id}|${p.card_key}`))
  cands = cands.filter((c: any) => !demo.has(c.user_id) && !hidden.has(`${c.user_id}|${c.image_recto}`))
  if (!cands.length) return NextResponse.json({ card: null })

  // tirage "au plus grand score" (hash date + id) : ajouter/retirer d'autres cartes ne change PAS la carte du jour, seule la
  // suppression de la carte elle-meme la change (avant : index modulo la taille du lot, qui changeait quand le lot bougeait)
  // on privilegie les belles cartes : auto, patch, numerotation basse (/25 et moins, SP/SSP). Repli sur le reste s'il n'y en a pas.
  const beauty = (c: any) => {
    const run = printRunOf(c.num), sp = specialNum(c.num)
    let b = (c.auto ? 3 : 0) + (c.patch ? 3 : 0) + (c.rc ? 1 : 0)
    if (sp === 'SSP' || (run !== null && run <= 10)) b += 4
    else if (sp === 'SP' || (run !== null && run <= 25)) b += 3
    else if (run !== null && run <= 99) b += 2
    else if (c.num) b += 1
    return b
  }
  const nice = (cands as any[]).filter(c => beauty(c) >= 3)
  const pool = nice.length ? nice : (cands as any[])
  // Variete : on tire d'abord un COLLECTIONNEUR, puis un JOUEUR de sa collection, puis une carte (avant : une carte parmi toutes,
  // donc un collectionneur qui possede beaucoup de belles cartes du meme joueur revenait presque chaque jour).
  // On ecarte les collectionneurs et les joueurs deja mis en avant ces 7 derniers jours (lus dans la table carte_du_jour) ; si tout est ecarte, on les reprend.
  const pastOwners = new Set<string>(), pastNames = new Set<string>()
  const lastSeen = new Map<string, string>()   // collectionneur -> dernier jour mis en avant
  const weekAgo = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)) - 7)).toISOString().slice(0, 10)
  try {
    // jamais le meme collectionneur (ni le meme joueur) deux fois dans la meme semaine : on exclut les 7 jours precedents
    const { data: past } = await supabase.from('carte_du_jour').select('day, payload').lt('day', day).order('day', { ascending: false }).limit(60)
    for (const r of past || []) {
      const c = (r as any).payload?.card
      const d = (r as any).day as string
      if (c?.owner?.id && !lastSeen.has(c.owner.id)) lastSeen.set(c.owner.id, d)
      if (d >= weekAgo) {
        if (c?.owner?.id) pastOwners.add(c.owner.id)
        if (c?.nom) pastNames.add(String(c.nom).trim().toLowerCase())
      }
    }
  } catch { /* table absente : pas d'historique */ }
  const best = <T,>(items: T[], key: (x: T) => string): T => {
    let top = -1, win = items[0]
    for (const x of items) { const sc = hash(`${day}|${key(x)}`); if (sc > top) { top = sc; win = x } }
    return win
  }
  const owners = [...new Set(pool.map((c: any) => c.user_id as string))]
  const freshOwners = owners.filter(o => !pastOwners.has(o))
  // (si tous les collectionneurs ont deja eu leur tour cette semaine, on prend celui dont le dernier passage est le plus ancien)
  const owner = freshOwners.length ? best(freshOwners, o => o) : [...owners].sort((a, b) => (lastSeen.get(a) || '').localeCompare(lastSeen.get(b) || ''))[0]
  const mine = pool.filter((c: any) => c.user_id === owner)
  const names = [...new Set(mine.map((c: any) => String(c.nom).trim().toLowerCase()))]
  const freshNames = names.filter(n => !pastNames.has(n))
  const name = best(freshNames.length ? freshNames : names, n => `${owner}|${n}`)
  const pick: any = best(mine.filter((c: any) => String(c.nom).trim().toLowerCase() === name), (c: any) => c.id)
  const prof: any = (profiles || []).find((p: any) => p.id === pick.user_id)
  const [y, m, d] = day.split('-').map(Number)
  const payload = {
    day: { y, m, d },
    card: {
      image: pick.image_recto, nom: pick.nom, annee: pick.annee, marque: pick.marque, collection: pick.collection, variation: pick.variation,
      num: pick.num, rc: !!pick.rc, auto: !!pick.auto, patch: !!pick.patch,
      owner: { id: pick.user_id, slug: prof?.slug || null, name: prof?.display_name || null, avatar: prof?.avatar_url || null, total: prof?.stats_total || 0 },
    },
  }
  // miniature pour les petits affichages de l'accueil (la photo entière reste la clé de la carte et sert au grattage en grand)
  const { data: mini } = await supabase.from('cartes_manuelles').select('image_recto_thumb').eq('id', pick.id).maybeSingle()
  if (mini?.image_recto_thumb) (payload.card as { thumb?: string }).thumb = mini.image_recto_thumb
  // on range le resultat du jour : les prochains appels (autres regions du CDN, cache expire) ne refont pas le calcul. Sans importance si ca echoue.
  try { await supabase.from('carte_du_jour').upsert({ day, card_id: pick.id, payload }) } catch { /* table absente : on recalculera */ }
  return NextResponse.json(payload, { headers })
}
