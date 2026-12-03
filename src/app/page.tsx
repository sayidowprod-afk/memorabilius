import { cachedAsync } from '@/lib/ttlCache'
import HomeDaily from '@/components/HomeDaily'
import PronosHomePreview from '@/components/PronosHomePreview'
import { JoueurMystereBanner } from '@/components/JoueurMystere'
import { supabase } from '@/lib/supabase'
import { countCardsForSale } from '@/lib/fastCards'
import PepitesSection from '@/components/PepitesSection'
import SportOnly from '@/components/SportOnly'
import TcgHomeSection from '@/components/TcgHomeSection'
import HomeHero from '@/components/HomeHero'
import PodiumSection from '@/components/PodiumSection'
import PWAInstall from '@/components/PWAInstall'
import NativeHomeGate from '@/components/NativeHomeGate'

// ISR : rebuild en arrière-plan toutes les 15 min, instantané pour les visiteurs
// (etait 5 min -- contenu "derniers ajouts"/podium, pas besoin d'etre aussi frequent,
// coute en ecritures ISR facturees ; voir audit couts Vercel)
// force-dynamic (plutot que revalidate=900/ISR) : avec ISR, Next.js tente de
// PRE-generer cette page au moment du `next build` -- si Supabase est
// indisponible/trop lent a cet instant precis (incident en cours, observe le
// 2026-10-25), ca fait echouer le DEPLOIEMENT ENTIER, pas juste cette page
// (meme sous 11 workers de build en parallele qui saturent Supabase, le
// timeout de 15s sur chaque requete individuelle ne suffit pas a eviter le
// watchdog de 60s de Next.js). force-dynamic rend chaque visite a la demande
// (le timeout de 15s protege deja contre un hang cote utilisateur) : perd le
// cache CDN d'ISR, mais ne bloque plus jamais un deploiement. A reevaluer
// une fois Supabase stabilise.
export const dynamic = 'force-dynamic'

interface Card {
  img: string; name: string; variant: string; year: string
  brand: string; rc: boolean; auto: boolean; patch: boolean
  num: string; collector: string; userId: string; isHorizontal: boolean; thumb: string
}

interface FeaturedGallery {
  id: string; display_name: string; avatar_url: string | null
  stats_total: number; topCards: string[]
}

async function fetchPepitesRaw(): Promise<Card[]> {
  const { data: manuelles, error } = await supabase
    .from('cartes_manuelles')
    .select('image_recto, image_recto_thumb, nom, variation, annee, marque, rc, auto, patch, num, user_id, is_horizontal')
    .not('image_recto', 'is', null)
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) console.error('[fetchPepites] Supabase error:', error.message)
  if (!manuelles?.length) return []

  // Scope profiles to only the user_ids present in the 200 cards — évite de charger tous les profils
  const userIds = [...new Set(manuelles.map(m => m.user_id))]
  const { data: profiles } = await supabase
    .from('profiles').select('id, display_name, is_demo').in('id', userIds)

  // Le compte demo (salons, voir /admin/demo) ne doit jamais apparaitre dans
  // les pepites -- en le retirant du profileMap, ses cartes echouent le
  // `!profileMap.get(m.user_id)` du filtre juste en dessous et disparaissent.
  const profileMap = new Map((profiles || []).filter(p => !p.is_demo).map(p => [p.id, p.display_name]))

  // Dédupliquer par image et ne garder que les cartes avec un profil connu
  const seen = new Set<string>()
  const items = (manuelles || []).filter(m => {
    if (!m.image_recto || !profileMap.get(m.user_id)) return false
    if (seen.has(m.image_recto)) return false
    seen.add(m.image_recto)
    return true
  }).map(m => ({
    img: m.image_recto as string,
    thumb: (m.image_recto_thumb || m.image_recto) as string,
    name: m.nom || '',
    variant: m.variation || '',
    year: m.annee || '',
    brand: m.marque || '',
    rc: m.rc || false,
    auto: m.auto || false,
    patch: m.patch || false,
    num: m.num || '',
    collector: profileMap.get(m.user_id) as string,
    userId: m.user_id,
    isHorizontal: m.is_horizontal || false,
  }))

  // Toujours 18 cartes (tant qu'il y en a assez) — les plus récentes, sans
  // condition de diversité par utilisateur.
  const PEPITES_COUNT = 18
  return items.slice(0, PEPITES_COUNT)
}

async function fetchFeaturedGalleriesRaw(): Promise<FeaturedGallery[]> {
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, stats_total')
    .not('display_name', 'is', null)
    .neq('display_name', '')
    .gt('stats_total', 0)
    .eq('is_demo', false)
    .order('stats_total', { ascending: false })
    .limit(3)

  if (!profiles || profiles.length === 0) return []

  const withCards = await Promise.all(profiles.map(async p => {
    const { data } = await supabase
      .from('cartes_manuelles')
      .select('image_recto, image_recto_thumb')
      .eq('user_id', p.id)
      .not('image_recto', 'is', null)
      .eq('is_horizontal', false)
      .limit(3)
    const topCards = (data || []).map((r: any) => r.image_recto_thumb || r.image_recto).filter(Boolean)
    return { ...p, topCards }
  }))

  return withCards.filter(g => g.topCards.length > 0)
}

// Le serveur (Vercel) tourne en UTC -- calculer "debut du jour/semaine/mois"
// avec des Date() locales donnait des bornes UTC, decalees d'1h/2h (selon
// heure ete/hiver) par rapport a minuit reel a Paris. Decale par cet offset
// pour obtenir l'instant UTC qui correspond a minuit heure de Paris.
function parisOffsetMinutes(date: Date): number {
  const utc = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }))
  const paris = new Date(date.toLocaleString('en-US', { timeZone: 'Europe/Paris' }))
  return (paris.getTime() - utc.getTime()) / 60000
}
function startOfParisDay(date: Date): Date {
  const offset = parisOffsetMinutes(date)
  const parisNow = new Date(date.getTime() + offset * 60000)
  const midnightShifted = Date.UTC(parisNow.getUTCFullYear(), parisNow.getUTCMonth(), parisNow.getUTCDate())
  return new Date(midnightShifted - offset * 60000)
}
function startOfParisWeek(date: Date): Date {
  const offset = parisOffsetMinutes(date)
  const parisNow = new Date(date.getTime() + offset * 60000)
  const dow = parisNow.getUTCDay() // 0 = dimanche
  const diffToMonday = dow === 0 ? 6 : dow - 1
  const mondayShifted = Date.UTC(parisNow.getUTCFullYear(), parisNow.getUTCMonth(), parisNow.getUTCDate() - diffToMonday)
  return new Date(mondayShifted - offset * 60000)
}
function startOfParisMonth(date: Date): Date {
  const offset = parisOffsetMinutes(date)
  const parisNow = new Date(date.getTime() + offset * 60000)
  const firstShifted = Date.UTC(parisNow.getUTCFullYear(), parisNow.getUTCMonth(), 1)
  return new Date(firstShifted - offset * 60000)
}

async function fetchPodiumRaw() {
  const now = new Date()
  const month = now.toISOString().slice(0, 7)
  const startOfMonth = startOfParisMonth(now).toISOString()

  const counts = new Map<string, { displayName: string; avatarUrl: string | null; count: number }>()

  // Source 1 : monthly_additions — tenu à jour en temps réel (synchro CSV + ajouts manuels via /api/card-added)
  try {
    const { data } = await supabase
      .from('monthly_additions')
      .select('user_id, count, profiles(display_name, avatar_url, is_demo)')
      .eq('month', month)
    for (const row of (data || []) as any[]) {
      if (!row.profiles?.display_name || row.profiles.is_demo) continue
      counts.set(row.user_id, { displayName: row.profiles.display_name, avatarUrl: row.profiles.avatar_url || null, count: row.count })
    }
  } catch {}

  // Source 2 : cartes_manuelles agrégées côté DB en une seule requête (remplace la boucle while paginée)
  const { data: fallback } = await supabase
    .rpc('get_monthly_card_counts', { p_start: startOfMonth })
  for (const row of (fallback || []) as any[]) {
    if (!row.display_name) continue
    const existing = counts.get(row.user_id)
    if (!existing) counts.set(row.user_id, { displayName: row.display_name, avatarUrl: row.avatar_url || null, count: Number(row.count) })
    else if (Number(row.count) > existing.count) existing.count = Number(row.count)
  }

  return [...counts.entries()]
    .map(([userId, v]) => ({ userId, ...v }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
}

async function fetchPodiumPeriodRaw(pStart: string) {
  // Agrégation côté DB en une seule requête (même RPC que le podium mensuel) —
  // remplace l'ancienne pagination manuelle par page de 1000, devenue trop
  // lente au fil de la croissance de cartes_manuelles (faisait dépasser le
  // budget de build de la page d'accueil).
  const { data } = await supabase.rpc('get_monthly_card_counts', { p_start: pStart })
  return ((data || []) as any[])
    .filter(row => row.display_name)
    .map(row => ({ userId: row.user_id, displayName: row.display_name, avatarUrl: row.avatar_url || null, count: Number(row.count) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
}

async function fetchPodiumDayRaw() {
  // Jour calendaire (minuit à minuit, heure de Paris) -- pas une fenêtre
  // glissante des dernières 24h, qui faisait paraître le classement
  // redescendre en cours de journée au fil des cartes qui "sortaient" de la
  // fenêtre plutôt que de repartir vraiment à zéro à minuit.
  const start = startOfParisDay(new Date()).toISOString()
  return fetchPodiumPeriod(start)
}

async function fetchPodiumWeekRaw() {
  // Semaine calendaire (lundi 00:00 à dimanche 23:59, heure de Paris).
  const start = startOfParisWeek(new Date()).toISOString()
  return fetchPodiumPeriod(start)
}

// Données de l'accueil gardées 5 minutes en mémoire du serveur : la page est rendue à chaque visite (force-dynamic) et relançait toutes ces requêtes à chaque fois (get_monthly_card_counts : ~37 000 appels).
const fetchPepites = () => cachedAsync('home:pepites', 300_000, fetchPepitesRaw)
const fetchFeaturedGalleries = () => cachedAsync('home:featured', 300_000, fetchFeaturedGalleriesRaw)
const fetchPodium = () => cachedAsync('home:podium', 300_000, fetchPodiumRaw)
const fetchPodiumDay = () => cachedAsync('home:podiumDay', 300_000, fetchPodiumDayRaw)
const fetchPodiumWeek = () => cachedAsync('home:podiumWeek', 300_000, fetchPodiumWeekRaw)
const fetchPodiumPeriod = (pStart: string) => cachedAsync(`home:podiumPeriod:${pStart}`, 300_000, () => fetchPodiumPeriodRaw(pStart))

export default async function Home() {
  const [
    [profilesRes, totalCartesRes, bindersRes, tradeRes],
    cards,
    podium,
    podiumDay,
    podiumWeek,
    featuredGalleries,
  ] = await Promise.all([
    // décomptes du site gardés 2 minutes (le polling de l'accueil les rafraîchit de toute façon)
    cachedAsync('home:counts', 120_000, () => Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('is_demo', false),
      supabase.rpc('get_total_cards'),
      supabase.from('binders').select('*', { count: 'exact', head: true }).neq('is_public', false).gte('page_count', 1),
      countCardsForSale(supabase),
    ])),
    fetchPepites(),
    fetchPodium(),
    fetchPodiumDay(),
    fetchPodiumWeek(),
    fetchFeaturedGalleries(),
  ])

  // Historique : cette page etait en ISR (revalidate=900) et un hoquet
  // Supabase pendant la REGENERATION la faisait planter expres, pour que
  // Next.js garde la derniere version mise en cache plutot que d'y figer des
  // "0" visibles par tous les visiteurs jusqu'a 15 minutes. Mais Supabase
  // etant aussi parfois indisponible PENDANT la fenetre de `next build`
  // (incident du 2026-10-25), planter ici bloquait alors le DEPLOIEMENT
  // ENTIER (aucune "derniere version" n'existe encore au tout premier
  // build) -- ca a empeche de livrer le fix critique de /galerie/[userId].
  //
  // La page est passee en force-dynamic (voir plus haut) pour ne plus
  // jamais dependre de Supabase au moment du build. Consequence : il n'y a
  // plus de cache ISR du tout, donc plus de risque de "0" fige pendant 15
  // minutes -- chaque visite relance un fetch frais, et le polling cote
  // client (HomeHero.tsx, toutes les ~20s via /api/site-stats) corrige tout
  // seul en quelques secondes si une requete a echoue. Planter resterait
  // donc strictement pire qu'avant : ca casserait la page pour CHAQUE
  // visiteur au moindre hoquet, alors qu'avant seule la regeneration en
  // arriere-plan etait invisible-aux-visiteurs. D'ou le retour a `?? 0`.
  const { count } = profilesRes
  const { data: totalCartesData } = totalCartesRes
  const { count: bindersCount } = bindersRes
  const { count: tradeCount } = tradeRes

  // equipe favorite (1ere) de chaque joueur du podium : liseré de couleur + logo
  const podiumIds = [...new Set([...podium, ...podiumDay, ...podiumWeek].map((e: any) => e.userId))]
  const favTeam = new Map<string, string>()
  if (podiumIds.length) {
    const favs = await cachedAsync(`home:favTeam:${[...podiumIds].sort().join(',')}`, 300_000, async () => {
      const { data } = await supabase.from('profiles').select('id, favorite_teams').in('id', podiumIds)
      return (data || []) as any[]
    })
    for (const f of favs) { const t = (f.favorite_teams || [])[0]; if (t) favTeam.set(f.id, t) }
  }
  const withTeam = (list: any[]) => list.map(e => ({ ...e, favoriteTeam: favTeam.get(e.userId) || null }))

  const total = count ?? 0
  const totalCartes = totalCartesData ?? 0
  const totalBinders = bindersCount ?? 0
  const totalTrade = tradeCount ?? 0

  const navJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: [
      { '@type': 'SiteNavigationElement', position: 1, name: 'Annuaire des collectionneurs', url: 'https://www.memorabilius.fr/annuaire' },
      { '@type': 'SiteNavigationElement', position: 2, name: 'Recherche de cartes', url: 'https://www.memorabilius.fr/recherche' },
      { '@type': 'SiteNavigationElement', position: 3, name: 'Scanner de prix', url: 'https://www.memorabilius.fr/scanner' },
      { '@type': 'SiteNavigationElement', position: 4, name: 'Équipes de collectionneurs', url: 'https://www.memorabilius.fr/teams' },
      { '@type': 'SiteNavigationElement', position: 5, name: 'Échanges', url: 'https://www.memorabilius.fr/echanges' },
    ],
  }

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(navJsonLd) }} />
      <NativeHomeGate
        hero={<HomeHero total={total} totalCartes={totalCartes} totalBinders={totalBinders} totalTrade={totalTrade} featuredGalleries={featuredGalleries} />}
        siteStats={{ total, totalCartes, totalBinders, totalTrade }}
        cardOfTheDay={<HomeDaily />}
        extras={{
          joueur: <JoueurMystereBanner />,
          tcg: <TcgHomeSection />,
          pronos: <PronosHomePreview />,
          pepites: <SportOnly><PepitesSection cards={cards} /></SportOnly>,
          podium: <SportOnly><PodiumSection month={withTeam(podium)} week={withTeam(podiumWeek)} day={withTeam(podiumDay)} /></SportOnly>,
        }}
      />
      <PWAInstall />
    </div>
  )
}
