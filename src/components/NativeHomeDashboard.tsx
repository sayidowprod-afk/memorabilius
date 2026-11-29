'use client'
import StreakFlame from '@/components/StreakFlame'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { playerSlug } from '@/lib/playerSlug'
import type { ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import { cachedBadgeData } from '@/lib/badgeCache'
import { useAuth } from '@/lib/AuthContext'
import { useLang, type TranslationKey } from '@/lib/LangContext'
import { hapticTap } from '@/lib/haptics'
import { BADGE_CATEGORIES, type BadgeCategory, type BadgeTier } from '@/lib/badgeDefinitions'
import { levelFromXP, type LevelInfo } from '@/lib/leveling'
import { currentChallenge, startOfWeekISO, endOfWeekISO, type ChallengeTemplate } from '@/lib/weeklyChallenge'
import { recordJsError } from '@/lib/crashlytics'
import { ownGalleryHref } from '@/lib/ownGallery'

interface SiteStats { total: number; totalCartes: number; totalBinders: number; totalTrade: number }

interface DashboardData {
  displayName: string
  avatarUrl: string | null
  totalCards: number
  lastCard: { image: string; name: string } | null
  lastCards: { image: string; name: string }[]   // 3 dernieres cartes (eventail), la plus recente en premier
  nextBadge: { cat: BadgeCategory; tier: BadgeTier; value: number; pct: number } | null
  rc: number; patch: number; auto: number; num: number
  week: { rc: number; patch: number; auto: number; num: number }   // cartes ajoutees cette semaine, par type
  level: LevelInfo
  streak: number
  challenge: ChallengeTemplate
  challengeProgress: number
}

const ChevronIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18l6-6-6-6" />
  </svg>
)

// Sur toutes les catégories de badges, celle où l'utilisateur est le plus
// proche de débloquer le palier suivant (pas forcément la plus avancée en
// valeur absolue) — c'est ce qui donne le meilleur accroche "encore un peu".
function findNextBadge(stat: Record<string, number>): DashboardData['nextBadge'] {
  let best: DashboardData['nextBadge'] = null
  for (const cat of BADGE_CATEGORIES) {
    const value = stat[cat.id] ?? 0
    const tierIdx = cat.tiers.findIndex(t => value < t.threshold)
    if (tierIdx === -1) continue
    const tier = cat.tiers[tierIdx]
    const prevThreshold = tierIdx > 0 ? cat.tiers[tierIdx - 1].threshold : 0
    const pct = (value - prevThreshold) / (tier.threshold - prevThreshold)
    if (!best || pct > best.pct) best = { cat, tier, value, pct }
  }
  return best
}


// "3j 4h" / "5h" / "moins d'1h" — pas besoin de granularité seconde, le défi
// change une fois par semaine (voir currentChallenge dans weeklyChallenge.ts).
function formatCountdown(msLeft: number, t: (k: TranslationKey) => string): string {
  if (msLeft <= 0) return ''
  const totalHours = Math.floor(msLeft / 3_600_000)
  const days = Math.floor(totalHours / 24)
  const hours = totalHours % 24
  if (days > 0) return `${days}${t('dashboard_challenge_days_short')} ${hours}${t('dashboard_challenge_hours_short')}`
  if (totalHours > 0) return `${totalHours}${t('dashboard_challenge_hours_short')}`
  return t('dashboard_challenge_less_than_hour')
}

const sportIcon = (s?: string | null) => {
  const k = (s || '').toLowerCase()
  if (k === 'nfl') return '🏈'
  if (k === 'nhl' || k.includes('hockey')) return '🏒'
  if (k === 'mlb' || k.includes('baseball')) return '⚾'
  if (k.includes('soccer') || k === 'football') return '⚽'
  if (k === 'mma') return '🥊'
  if (k === 'racing') return '🏎️'
  return '🏀'
}

// N564 : salutation selon l'heure (matin, après-midi, soir, week-end) ; langue inconnue : texte habituel
function greeting(lang: string, fallback: string): string {
  const d = new Date(), h = d.getHours(), we = d.getDay() === 0 || d.getDay() === 6
  const slot = h >= 5 && h < 12 ? 0 : h >= 12 && h < 18 ? 1 : 2
  const T: Record<string, [string, string, string, string]> = {
    fr: ['Bonjour', 'Bon après-midi', 'Bonsoir', 'Bon week-end'],
    en: ['Good morning', 'Good afternoon', 'Good evening', 'Happy weekend'],
    de: ['Guten Morgen', 'Guten Tag', 'Guten Abend', 'Schönes Wochenende'],
    es: ['Buenos días', 'Buenas tardes', 'Buenas noches', 'Buen fin de semana'],
    it: ['Buongiorno', 'Buon pomeriggio', 'Buonasera', 'Buon weekend'],
  }
  const row = T[lang]
  if (!row) return fallback
  return we && slot !== 2 ? row[3] : row[slot]
}

// N7 : le champ de recherche « tape » des exemples tout seul tant qu'il est vide et sans focus (texte fixe si « reduire les animations »)
const TYPED: Record<string, { pre: string; words: string[] }> = {
  fr: { pre: 'Rechercher ', words: ['un joueur…', 'un set…', 'un collectionneur…', 'une carte…'] },
  en: { pre: 'Search ', words: ['a player…', 'a set…', 'a collector…', 'a card…'] },
  de: { pre: 'Suche ', words: ['einen Spieler…', 'ein Set…', 'einen Sammler…', 'eine Karte…'] },
  es: { pre: 'Buscar ', words: ['un jugador…', 'un set…', 'un coleccionista…', 'una carta…'] },
  it: { pre: 'Cerca ', words: ['un giocatore…', 'un set…', 'un collezionista…', 'una carta…'] },
}
function SearchField({ value, onChange, onFocus, onKeyDown, fallback, lang }: { value: string; onChange: (v: string) => void; onFocus: () => void; onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void; fallback: string; lang: string }) {
  const tp = TYPED[lang] || TYPED.en
  const [focus, setFocus] = useState(false)
  const [calm, setCalm] = useState(true)
  const [i, setI] = useState(0)
  const [n, setN] = useState(0)
  const [del, setDel] = useState(false)
  useEffect(() => { try { setCalm(window.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch { /* ignore */ } }, [])
  const active = !calm && !focus && !value
  useEffect(() => {
    if (!active) return
    const w = tp.words[i % tp.words.length]
    const t = setTimeout(() => {
      if (!del && n < w.length) setN(n + 1)
      else if (!del) setDel(true)
      else if (n > 0) setN(n - 1)
      else { setDel(false); setI(x => (x + 1) % tp.words.length) }
    }, del ? 35 : n === w.length ? 1200 : 75)
    return () => clearTimeout(t)
  }, [active, i, n, del, tp])
  const ph = active ? tp.pre + tp.words[i % tp.words.length].slice(0, n) + (n % 2 === 0 || del ? '' : '') : fallback
  return <input type="search" value={value} onChange={e => onChange(e.target.value)} onFocus={() => { setFocus(true); onFocus() }} onBlur={() => setFocus(false)} onKeyDown={onKeyDown} placeholder={ph} aria-label={fallback} enterKeyHint="search" />
}

// N8 : un bloc apparait en montant doucement quand il entre dans l'ecran (une seule fois)
function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') { setOn(true); return }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setOn(true); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`dd-rv${on ? ' on' : ''} ${className}`.trim()} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>{children}</div>
}

// N17 : squelette de l'accueil pendant le chargement
function HomeSkeleton() {
  return (
    <div className="dd" aria-busy="true">
      <style>{DD_CSS}</style>
      <div className="dd-head"><div className="dd-who"><div className="dd-sk" style={{ width: 56, height: 56, borderRadius: '50%' }} /><div><div className="dd-sk" style={{ width: 120, height: 12 }} /><div className="dd-sk" style={{ width: 220, height: 38, marginTop: 8 }} /></div></div></div>
      <div className="dd-sk dd-sk-hero" />
      <div className="dd-score">{[0, 1, 2, 3].map(i => <div key={i}><div className="dd-sk" style={{ width: '60%', height: 40, margin: '0 auto' }} /><div className="dd-sk" style={{ width: '40%', height: 10, margin: '8px auto 0' }} /></div>)}</div>
      <div className="dd-actions" style={{ ['--n' as string]: 3 }}>{[0, 1, 2].map(i => <div key={i} className="dd-sk" style={{ height: 52 }} />)}</div>
      <div className="dd-sk" style={{ height: 50, margin: '0 16px 14px' }} />
      <div className="dd-box" style={{ padding: '16px' }}>{[0, 1, 2].map(i => <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '10px 0' }}><div className="dd-sk" style={{ width: 46, height: 46 }} /><div style={{ flex: 1 }}><div className="dd-sk" style={{ width: '70%', height: 12 }} /><div className="dd-sk" style={{ height: 12, marginTop: 10 }} /></div></div>)}</div>
    </div>
  )
}

// true dès qu'on a constaté que la fonction SQL get_home_dashboard n'existe pas en base (on n'y retouche plus avant le prochain rechargement)
let homeRpcMissing = false

export default function NativeHomeDashboard({ siteStats, cardOfTheDay, extras }: { siteStats: SiteStats; cardOfTheDay?: ReactNode; extras?: Record<string, ReactNode> }) {
  const router = useRouter()
  const [gq, setGq] = useState('')
  const [sugg, setSugg] = useState<{ users: { id: string; display_name: string; avatar_url: string | null }[]; players: { name: string; photo: string | null; sport?: string | null }[] }>({ users: [], players: [] })
  const [suggOpen, setSuggOpen] = useState(false)
  // Suggestions en direct : aucune attente avant l'appel, cache par saisie, et affichage immediat en filtrant les resultats precedents pendant que la reponse arrive
  const suggCache = useRef(new Map<string, typeof sugg>())
  const suggPrev = useRef<{ q: string; v: typeof sugg }>({ q: '', v: { users: [], players: [] } })
  useEffect(() => {
    const q = gq.trim()
    if (q.length < 2) { setSugg({ users: [], players: [] }); return }
    const key = q.toLowerCase()
    const cached = suggCache.current.get(key)
    if (cached) { setSugg(cached); suggPrev.current = { q: key, v: cached }; return }
    const prev = suggPrev.current
    if (prev.q && key.startsWith(prev.q)) {
      setSugg({
        users: prev.v.users.filter(u => (u.display_name || '').toLowerCase().includes(key)),
        players: prev.v.players.filter(p => p.name.toLowerCase().includes(key)),
      })
    }
    // Debounce 250ms : sans ca, chaque frappe declenchait un fetch immediat vers
    // /api/suggest (recherche sur card_set_entries, 14M+ lignes) -- un typiste
    // rapide pouvait envoyer plusieurs requetes par seconde. Le cache/prefixe
    // ci-dessus reste affiche instantanement pendant le delai, aucune perte de
    // reactivite percue.
    const ctl = new AbortController()
    const t = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: ctl.signal })
        .then(r => r.json())
        .then(d => {
          const v = { users: (d.users || []).slice(0, 3), players: (d.players || []).slice(0, 5) }
          suggCache.current.set(key, v)
          suggPrev.current = { q: key, v }
          setSugg(v)
        })
        .catch(() => { /* abandon / reseau : on garde ce qui est affiche */ })
    }, 250)
    return () => { clearTimeout(t); ctl.abort() }
  }, [gq])
  // orientation reelle de chaque carte de l'eventail (lue sur l'image chargee)
  const [heroLandscape, setHeroLandscape] = useState<Record<number, boolean>>({})
  const { user } = useAuth()
  const { t, lang } = useLang()
  const [data, setData] = useState<DashboardData | null>(null)
  const [failed, setFailed] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const [showXpInfo, setShowXpInfo] = useState(false)

  // Personnalisation de l'accueil (raccourcis choisis, ordre et visibilite des blocs) : stockee sur l'appareil, sans base de donnees
  const [editMode, setEditMode] = useState(false)
  const [shortcuts, setShortcuts] = useState<string[]>(DEFAULT_SHORTCUTS)
  const [layout, setLayout] = useState<{ order: BlockId[]; hidden: BlockId[] }>({ order: DEFAULT_BLOCKS, hidden: [] })
  useEffect(() => {
    try {
      const sc = JSON.parse(localStorage.getItem('dd-shortcuts') || 'null')
      if (Array.isArray(sc) && sc.length) setShortcuts(sc.filter((k: string) => k in SHORTCUT_DEFS).slice(0, 4))
      const ly = JSON.parse(localStorage.getItem('dd-layout') || 'null')
      if (ly && Array.isArray(ly.order)) {
        const order = mergeOrder(ly.order as BlockId[])
        setLayout({ order, hidden: (ly.hidden || []).filter((b: BlockId) => DEFAULT_BLOCKS.includes(b)) })
      }
    } catch { /* stockage indisponible : valeurs par defaut */ }
  }, [])
  const saveShortcuts = (next: string[]) => { setShortcuts(next); try { localStorage.setItem('dd-shortcuts', JSON.stringify(next)) } catch {} }
  const saveLayout = (next: { order: BlockId[]; hidden: BlockId[] }) => { setLayout(next); try { localStorage.setItem('dd-layout', JSON.stringify(next)) } catch {} }
  const moveBlock = (id: BlockId, dir: -1 | 1) => {
    const o = [...layout.order]; const i = o.indexOf(id); const j = i + dir
    if (j < 0 || j >= o.length) return
    ;[o[i], o[j]] = [o[j], o[i]]
    saveLayout({ ...layout, order: o })
  }
  const toggleBlock = (id: BlockId) => saveLayout({ ...layout, hidden: layout.hidden.includes(id) ? layout.hidden.filter(b => b !== id) : [...layout.hidden, id] })
  const toggleShortcut = (k: string) => {
    if (shortcuts.includes(k)) { if (shortcuts.length > 1) saveShortcuts(shortcuts.filter(x => x !== k)) }
    else if (shortcuts.length < 4) saveShortcuts([...shortcuts, k])
  }

  // Encart echanges (offres en attente + matches wishlist) : requete SEPAREE
  // et non bloquante -- ne doit jamais retarder ni faire echouer le
  // chargement principal du dashboard (voir l'historique du "F5" plus haut).
  const [tradeSummary, setTradeSummary] = useState<{ pendingReceived: number; inProgress: number; matches: number; perfectMatches: number } | null>(null)
  useEffect(() => {
    if (!user) return
    let cancelled = false
    ;(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) return
        const res = await fetch('/api/trades/summary', { headers: { Authorization: `Bearer ${session.access_token}` } })
        if (!res.ok) return
        const json = await res.json()
        if (!cancelled) setTradeSummary(json)
      } catch { /* encart optionnel */ }
    })()
    return () => { cancelled = true }
  }, [user?.id])

  // "Depuis ta derniere visite" : notifications non lues par type. Requete
  // separee et non bloquante (meme principe que l'encart echanges ci-dessus).
  const [activity, setActivity] = useState<{ like: number; comment: number; wishlist_match: number; other: number } | null>(null)
  useEffect(() => {
    if (!user) return
    let cancelled = false
    supabase.from('notifications').select('type').eq('user_id', user.id).eq('lu', false).limit(200)
      .then(({ data: rows }) => {
        if (cancelled || !rows) return
        const acc = { like: 0, comment: 0, wishlist_match: 0, other: 0 }
        for (const r of rows as { type: string }[]) {
          if (r.type === 'like') acc.like++
          else if (r.type === 'comment') acc.comment++
          else if (r.type === 'wishlist_match') acc.wishlist_match++
          else acc.other++
        }
        setActivity(acc)
      }, () => {})
    return () => { cancelled = true }
  }, [user?.id])

  // Depend sur user?.id (primitif stable), PAS sur l'objet `user` entier --
  // AuthContext peut fournir plusieurs references differentes pour le meme
  // utilisateur (lecture localStorage initiale, puis confirmation Supabase
  // async, puis chaque rafraichissement de token) : avec `user` dans les
  // deps, cet effet redemarrait tout le chargement a chaque fois, abandonnant
  // la requete en cours pile au moment ou la page s'affichait -- symptome
  // exact du dashboard bloque en chargement jusqu'a un F5 manuel.
  useEffect(() => {
    if (!user) return
    let cancelled = false
    setFailed(false)

    // Juste après un cold start Android, le WebView peut redémarrer avant que le
    // réseau (DNS/TLS) ne soit vraiment prêt : ces requêtes peuvent alors échouer
    // ou rester bloquées en attente. Sans filet, setData() n'est jamais appelé et
    // le dashboard reste vide indéfiniment (jusqu'à un F5 manuel). On retente donc
    // automatiquement, avec un timeout pour ne pas dépendre d'un rejet explicite.
    // Timeout court (4s) et peu de tentatives (2) : un F5 manuel réussit vite car
    // c'est une requête toute neuve, pas parce qu'elle a besoin de longtemps pour
    // aboutir — un cycle d'auto-retry trop long (8s x4 + backoff, ~40s) fait juste
    // paraître la page cassée plus longtemps qu'un simple F5, pour le même résultat.
    let currentAbort: AbortController | null = null
    const load = async (attempt: number) => {
      // Le timeout ci-dessous abandonne juste l'ATTENTE côté JS -- sans abort
      // explicite, les requetes de la tentative precedente continuaient de
      // tourner en arriere-plan (Supabase/le navigateur ne les annule pas
      // tout seul). Sur une connexion lente/limitee, chaque nouvelle tentative
      // s'ajoutait donc aux precedentes encore en vol au lieu de repartir
      // propre, saturant le nombre de requetes simultanees par domaine que le
      // navigateur autorise -- chaque tentative devenait alors plus lente que
      // la precedente jusqu'a l'echec garanti au bout des 5 essais (~40s).
      currentAbort?.abort()
      const abort = new AbortController()
      currentAbort = abort
      try {
        const challenge = currentChallenge()
        const pending = new Set<string>()
        const timeout = new Promise<never>((_, reject) => setTimeout(() => {
          // console.warn (visible au niveau "Default levels" de DevTools,
          // contrairement a console.debug masque par defaut) : liste des
          // requetes qui n'ont toujours pas repondu au moment du timeout.
          console.warn(`[dashboard] tentative ${attempt} timeout apres 4s -- en attente: ${[...pending].join(', ') || 'aucune (tout a repondu ?)'}`)
          reject(new Error('timeout'))
        }, 4000))
        // Diagnostic temporaire (signalement "timeout" recurrent malgre des
        // requetes individuellement rapides cote serveur) : chaque requete
        // logue sa propre duree des qu'elle repond, meme si l'ensemble finit
        // par timeout -- pour voir dans la console laquelle ne repond jamais,
        // au lieu de deviner. A retirer une fois la cause confirmee.
        const timed = <T,>(label: string, p: PromiseLike<T>) => {
          const t0 = performance.now()
          pending.add(label)
          return Promise.resolve(p).then(r => {
            pending.delete(label)
            console.warn(`[dashboard] ${label}: ${Math.round(performance.now() - t0)}ms`)
            return r
          }, e => {
            pending.delete(label)
            console.warn(`[dashboard] ${label}: FAILED after ${Math.round(performance.now() - t0)}ms`, e)
            throw e
          })
        }
        // stats_total/rc/patch/num/auto viennent tous de profiles (recalculés chaque
        // nuit par /api/recalcul-stats, CSV inclus) — `auto` faisait avant l'objet
        // d'une requête live séparée sur cartes_manuelles uniquement, ratant les
        // cartes auto importées par CSV (incohérent avec rc/patch/num, en plus d'une
        // requête réseau de plus qui contribue au cold start).
        // Le cœur des données (profil, dernières cartes, cartes de la semaine, XP, décompte) vient d'UNE seule requête (fonction SQL get_home_dashboard) :
        // 5 allers-retours réseau en moins au chargement. Si la fonction n'existe pas encore en base, on retombe sur les 5 requêtes séparées.
        type Core = { profile: any; lastCards: any[]; weekCards: any[]; xpTotal: number | null; liveCount: number | null }
        const fetchCore = async (): Promise<Core> => {
          if (!homeRpcMissing) {
            const r = await timed('home', supabase.rpc('get_home_dashboard', { p_user_id: user.id, p_week_start: startOfWeekISO() }).abortSignal(abort.signal))
            if (!r.error && r.data) {
              const d = r.data as any
              return { profile: d.profile ?? null, lastCards: d.lastCards || [], weekCards: d.weekCards || [], xpTotal: d.xpTotal ?? 0, liveCount: typeof d.liveCount === 'number' ? d.liveCount : null }
            }
            const code = (r.error as { code?: string } | null)?.code
            if (code === 'PGRST202' || code === '42883') homeRpcMissing = true
          }
          const [{ data: profile }, { data: lastCards }, { data: weekCards }, { data: xpTotal }, { count: liveCount }] = await Promise.all([
            timed('profile', supabase.from('profiles').select('display_name, avatar_url, stats_total, stats_auto, lien_csv').eq('id', user.id).abortSignal(abort.signal).single()),
            timed('lastCard', supabase.from('cartes_manuelles').select('image_recto, nom').eq('user_id', user.id).not('image_recto', 'is', null).order('created_at', { ascending: false }).abortSignal(abort.signal).limit(24)),
            timed('weekCards', supabase.from('cartes_manuelles').select('rc, auto, patch, num').eq('user_id', user.id).gte('created_at', startOfWeekISO()).abortSignal(abort.signal)),
            timed('xpTotal', supabase.rpc('get_user_xp_total', { p_user_id: user.id }).abortSignal(abort.signal)),
            // vrai nombre de cartes à l'instant (décompte en base, sans télécharger les lignes) : l'accueil ne dépend plus d'un total enregistré qui peut dériver
            timed('liveCount', supabase.from('cartes_manuelles').select('id', { count: 'exact', head: true }).eq('user_id', user.id).abortSignal(abort.signal)),
          ])
          return { profile, lastCards: (lastCards || []) as any[], weekCards: (weekCards || []) as any[], xpTotal: (xpTotal as number | null) ?? 0, liveCount: typeof liveCount === 'number' ? liveCount : null }
        }
        const [core, { data: badgeRows }, { data: streakRows }] = await Promise.race([
          Promise.all([
            fetchCore(),
            timed('badgeData', cachedBadgeData<any>(supabase, user.id).then(row => ({ data: (row ? [row] : []) as any[], error: null }))),
            timed('bumpStreak', supabase.rpc('bump_streak', { p_user_id: user.id }).abortSignal(abort.signal)),
          ]),
          timeout,
        ])
        const { profile, lastCards, weekCards, xpTotal, liveCount } = core
        if (cancelled) return

        const b = badgeRows?.[0]
        const nextBadge = b ? findNextBadge({
          cartes: b.stat_total, rc: b.stat_rc, patch: b.stat_patch, num: b.stat_num,
          mois: b.mois_count, views: Number(b.views_count), teams: b.teams_count,
        }) : null

        const level = levelFromXP(xpTotal ?? 0)

        const challengeProgress = (weekCards || []).filter(c => challenge.match({ rc: c.rc, auto: c.auto, patch: c.patch, num: c.num })).length

        setData({
          displayName: profile?.display_name || t('gallery_default_collector'),
          avatarUrl: profile?.avatar_url || null,
          // sans CSV lié, le décompte en direct est exact ; avec un CSV, le total enregistré (qui inclut ses cartes) fait foi
          // sans CSV lié : décompte en direct (exact). Avec un CSV lié : le plus grand entre le décompte en direct, le nombre compté par la galerie sur cet appareil et le total enregistré
          totalCards: (() => {
            const live = typeof liveCount === 'number' ? liveCount : 0
            if (!profile?.lien_csv && typeof liveCount === 'number') return live
            let seen = 0
            try { seen = Number(localStorage.getItem(`gallery-count-${user.id}`)) || 0 } catch { /* rien */ }
            return Math.max(live, seen, profile?.stats_total || 0)
          })(),
          lastCard: lastCards?.[0] ? { image: lastCards[0].image_recto, name: lastCards[0].nom || '' } : null,
          lastCards: (lastCards || []).map((c: any) => ({ image: c.image_recto, name: c.nom || '' })),
          nextBadge,
          rc: b?.stat_rc ?? 0, patch: b?.stat_patch ?? 0, num: b?.stat_num ?? 0, auto: profile?.stats_auto ?? 0,
          week: {
            rc: (weekCards || []).filter(c => c.rc).length, patch: (weekCards || []).filter(c => c.patch).length,
            auto: (weekCards || []).filter(c => c.auto).length, num: (weekCards || []).filter(c => c.num).length,
          },
          level,
          streak: streakRows?.[0]?.current_streak ?? 0,
          challenge,
          challengeProgress,
        })
        // Réparation du total enregistré (utilisé par l'annuaire, le classement, les badges) : dès que le décompte en direct s'écarte de lui, on le recompte
        // (au plus une fois par minute et par appareil, pour ne pas boucler si le recomptage échoue).
        try {
          if (!profile?.lien_csv && typeof liveCount === 'number' && liveCount !== (profile?.stats_total || 0)) {
            const key = `stats-heal-${user.id}`
            if (Date.now() - Number(localStorage.getItem(key) || 0) > 60 * 1000) {
              localStorage.setItem(key, String(Date.now()))
              void supabase.auth.getSession().then(({ data: { session } }) => {
                if (!session) return
                return fetch('/api/recalc-user', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ userId: user.id }) })
                .then(r => (r.ok ? r.json() : null))
                .then(j => {
                  const st = j?.stats
                  if (st && typeof st.total === 'number' && !cancelled) setData(prev => (prev ? { ...prev, totalCards: st.total, rc: st.rc ?? prev.rc, patch: st.patch ?? prev.patch, num: st.num ?? prev.num, auto: st.auto ?? prev.auto } : prev))
                })
              }).catch(() => {})
            }
          }
        } catch { /* stockage indisponible : pas de réparation automatique */ }
      } catch (e) {
        if (cancelled) return
        // 5 tentatives avec delai croissant (~15s) au lieu de 2x1s (~2s) --
        // meme raison que GalerieClient.tsx : sur un vrai cold start, 2s peut
        // ne pas suffire a ce que la session/reseau soit prete, et on
        // abandonnait trop tot (panel absent de l'accueil jusqu'a un F5).
        if (attempt < 5) {
          setTimeout(() => { if (!cancelled) load(attempt + 1) }, 1000 * (attempt + 1))
        } else {
          console.error('[NativeHomeDashboard] load failed after retries', e)
          // Diagnostic F5 a distance (voir AuthContext.tsx) -- les 5
          // tentatives ont toutes echoue, le panneau reste bloque avec un
          // bouton "reessayer" au lieu de charger normalement.
          recordJsError(e, '[F5-diag] NativeHomeDashboard load failed after 5 retries')
          setFailed(true)
        }
      }
    }
    load(1)
    return () => { cancelled = true; currentAbort?.abort() }
  }, [user?.id, retryKey])

  // Verse la récompense XP du défi hebdomadaire dès qu'il est complété. La
  // route recalcule elle-même la progression côté serveur (voir
  // /api/challenge-complete) et est idempotente — l'appeler ici à chaque fois
  // que challengeDone passe à true (montage, ou dernière carte qui complète le
  // défi) est donc sans risque de double versement.
  useEffect(() => {
    if (!data || !user) return
    if (data.challengeProgress < data.challenge.target) return
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return
      fetch('/api/challenge-complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      }).catch(() => {})
    })
  }, [user, data?.challenge.id, data && data.challengeProgress >= data.challenge.target])

  // N12 : le carre du niveau « saute » quand le niveau a augmente depuis la derniere visite
  const [lvlPop, setLvlPop] = useState(false)
  const lvlNow = data?.level.level
  useEffect(() => {
    if (!user || lvlNow == null) return
    const key = `dd-level-${user.id}`
    try {
      const prev = Number(localStorage.getItem(key) || 0)
      if (prev && lvlNow > prev) setLvlPop(true)
      localStorage.setItem(key, String(lvlNow))
    } catch { /* ignore */ }
  }, [user, lvlNow])

  if (!data) {
    // Sans filet visible ici, un échec réseau réel (pas juste un cold start)
    // laissait l'utilisateur bloqué sur une boîte vide indéfiniment, sans
    // indication ni moyen de réessayer autrement qu'un F5 manuel.
    if (failed) {
      return (
        <div style={{ background: 'var(--bg, #f8f9fa)', minHeight: 420, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text2, #777)' }}>{t('dashboard_load_error')}</div>
          <button onClick={() => setRetryKey(k => k + 1)}
            style={{ padding: '10px 22px', borderRadius: 8, border: 'none', background: '#003DA6', color: 'white', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            {t('dashboard_retry')}
          </button>
        </div>
      )
    }
    return <HomeSkeleton />
  }

  // chaque tuile ouvre la galerie deja filtree (le champ de recherche comprend "rc", "auto", "patch", "num")
  const galleryStats = [
    { label: 'RC', val: data.rc, week: data.week.rc, q: 'rc' },
    { label: 'AUTO', val: data.auto, week: data.week.auto, q: 'auto' },
    { label: 'PATCH', val: data.patch, week: data.week.patch, q: 'patch' },
    { label: 'NUM', val: data.num, week: data.week.num, q: 'num' },
  ]

  const siteStatsList = [
    { label: t('home_collectors'), val: siteStats.total },
    { label: t('dashboard_stat_cards'), val: siteStats.totalCartes },
    { label: t('dashboard_stat_binders'), val: siteStats.totalBinders },
    { label: t('dashboard_stat_trades'), val: siteStats.totalTrade },
  ]

  const challengeDone = data.challengeProgress >= data.challenge.target
  const challengeMsLeft = new Date(endOfWeekISO()).getTime() - Date.now()
  const L = { ...(DD_TEXT[lang] || DD_TEXT.en), ...(DD_TEXT2[lang as keyof typeof DD_TEXT2] || DD_TEXT2.en) }

  // "Depuis ta derniere visite" : notifications non lues + echanges en attente.
  const activityItems: { n: number; label: string; href: string }[] = []
  if (activity) {
    if (activity.like > 0) activityItems.push({ n: activity.like, label: L.likes, href: '/notifications' })
    if (activity.comment > 0) activityItems.push({ n: activity.comment, label: L.comments, href: '/notifications' })
    if (activity.wishlist_match > 0) activityItems.push({ n: activity.wishlist_match, label: L.wishlist, href: '/notifications' })
    if (activity.other > 0) activityItems.push({ n: activity.other, label: L.other, href: '/notifications' })
  }
  if (tradeSummary && tradeSummary.pendingReceived > 0) activityItems.push({ n: tradeSummary.pendingReceived, label: t('home_trades_pending'), href: '/trades?tab=echanges' })
  if (tradeSummary && tradeSummary.matches > 0) activityItems.push({ n: tradeSummary.matches, label: t('home_trades_matches'), href: '/trades?tab=matches' })

  const galleryHref = ownGalleryHref(user?.id)

  const renderActivity = () => activityItems.length === 0 ? <p className="dd-sub" style={{ margin: 0 }}>{L.since} : 0</p> : (
        <section className="dd-box">
          <h2 className="dd-h">{L.since}</h2>
          <div className="dd-act-list">
            {activityItems.map((a, i) => (
              <Link key={i} href={a.href} onClick={hapticTap} className="dd-act-item">
                <b className="da-num">{a.n}</b><span>{a.label}</span><ChevronIcon />
              </Link>
            ))}
          </div>
        </section>
  )
  // N556 : niveau, prochain badge et défi de la semaine = trois anneaux avec leurs vrais chiffres (430/500…)
  const ring = (pct: number, color: string) => ({ background: `conic-gradient(${color} ${Math.min(100, Math.max(0, Math.round(pct * 100)))}%, var(--bg3, #17214a) 0)` })
  const renderProgress = () => (
      <section className="dd-box">
        <div className="dd-rings">
          <button type="button" className="dd-ringc" onClick={() => setShowXpInfo(v => !v)} aria-label="XP">
            <span className={'dd-ring' + (lvlPop ? ' dd-lvl-pop' : '')} style={ring(data.level.pct, '#2f6bff')}><span><b className="da-num">{data.level.level}</b></span></span>
            <span className="dd-ring-n">{data.level.xpIntoLevel}/{data.level.xpForNextLevel}</span>
            <span className="dd-ring-l">{t('word_level')} {data.level.level} · XP</span>
          </button>
          {data.nextBadge ? (
            <Link href={`${galleryHref}?tab=badges`} onClick={hapticTap} className="dd-ringc" title={`${data.nextBadge.tier.label} ${data.nextBadge.cat.unit}`}>
              <span className={'dd-ring' + (data.nextBadge.pct >= 0.9 ? ' dd-hop' : '')} style={ring(data.nextBadge.pct, '#e0a526')}><span>{data.nextBadge.cat.emoji}</span></span>
              <span className="dd-ring-n">{data.nextBadge.value}/{data.nextBadge.tier.threshold}</span>
              <span className="dd-ring-l">{data.nextBadge.cat.unit}</span>
            </Link>
          ) : <span />}
          <Link href={galleryHref} onClick={hapticTap} className="dd-ringc" title={`+${data.challenge.rewardXp} XP · ${t('dashboard_challenge_ends_in')} ${formatCountdown(challengeMsLeft, t)}`}>
            <span className="dd-ring" style={ring(data.challengeProgress / data.challenge.target, '#1e9e57')}><span>{challengeDone ? '✓' : data.challenge.emoji}</span></span>
            <span className="dd-ring-n">{challengeDone ? t('dashboard_challenge_done') : `${data.challengeProgress}/${data.challenge.target}`}</span>
            <span className="dd-ring-l">{t(data.challenge.labelKey)}</span>
          </Link>
        </div>
        <div className="dd-sub" style={{ textAlign: 'center' }}>{Math.max(0, data.level.xpForNextLevel - data.level.xpIntoLevel)} {L.toNext} · {t('dashboard_challenge_prefix')} +{data.challenge.rewardXp} XP · {t('dashboard_challenge_ends_in')} {formatCountdown(challengeMsLeft, t)}</div>
        {showXpInfo && <p className="dd-info">{t('xp_info_explanation')}</p>}
      </section>
  )
  const renderSite = () => (
    <>
      <h2 className="dd-h dd-h--site">{t('dashboard_site_stats_title')}</h2>
      <div className="dd-site">
        {siteStatsList.map(s => (
          <div key={s.label}>
            <b className="da-num">{s.val.toLocaleString()}</b>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </>
  )

  const renderHero = () => (
    <>
      <Link href={galleryHref} onClick={hapticTap} className="dd-hero da-grain">
        <div className="dd-hero-l">
          <div className="dd-hero-k">{t('dashboard_my_gallery')}</div>
          <div className="dd-hero-n da-num">{data.totalCards}</div>
          <div className="dd-hero-u">{t(data.totalCards === 1 ? 'dashboard_card_one' : 'dashboard_card_other')}</div>
          {data.lastCard?.name && (
            <div className="dd-hero-last">{t('dashboard_last_added')} <strong>{data.lastCard.name}</strong></div>
          )}
        </div>
        {/* fond : mosaique de tes dernieres cartes (vignettes optimisees, fixe, fondue vers la gauche). Même taille (440) que l'éventail : une carte = une seule transformation facturée au lieu de deux */}
        {(data.lastCards || []).length > 5 && (
          <div className="dd-hero-mos" aria-hidden>
            {data.lastCards.slice(0, 24).map((c, i) => <img key={i} src={heroThumb(c.image, 440)} alt="" loading="lazy" decoding="async" />)}
          </div>
        )}
        <div className="dd-hero-r">
          {(data.lastCards || []).length
            // pile des 5 dernieres cartes ajoutees : de l'arriere (la plus ancienne) vers l'avant (la plus recente)
            ? [...(data.lastCards || [])].slice(0, 5).map((c, i) => ({ c, i })).reverse().map(({ c, i }) => (
                // toutes les cartes de l'eventail ont la MEME case portrait (espacement regulier) ; une carte horizontale y est tournee de 90 degres, comme dans la galerie
                <span key={i} className={`dd-hero-card dd-pile-${i}`}>
                  <img src={heroThumb(c.image, 440)} alt="" className={heroLandscape[i] ? 'h' : undefined}
                    onLoad={e => { const land = e.currentTarget.naturalWidth > e.currentTarget.naturalHeight; setHeroLandscape(p => p[i] === land ? p : { ...p, [i]: land }) }} />
                </span>
              ))
            : <div className="dd-hero-card dd-hero-card--empty" />}
          <span className="dd-hero-go"><ChevronIcon /></span>
        </div>
      </Link>
    </>
  )
  const renderScore = () => (
    <>
      <div className="dd-score">
        {galleryStats.map((s, si) => (
          <Link key={s.label} href={`${galleryHref}?q=${s.q}`} onClick={hapticTap} className="dd-score-tile" style={{ ['--i' as string]: si, ['--c' as string]: ({ RC: '#F97316', AUTO: '#3B82F6', PATCH: '#EF4444', NUM: '#A855F7' } as Record<string, string>)[s.label] } as React.CSSProperties}>
            <b className="da-num">{s.val}</b>
            <span>{s.label}</span>
            <i title={L.thisWeek}>{s.week > 0 ? `+${s.week}` : ''}</i>
          </Link>
        ))}
      </div>
    </>
  )
  const renderActions = () => (
    <>
      <div className="dd-actions" style={{ ['--n' as string]: shortcuts.length }}>
        {shortcuts.map(k => {
          const d = SHORTCUT_DEFS[k]; if (!d) return null
          const href = d.href.replace('{g}', galleryHref)
          return <Link key={k} href={href} onClick={hapticTap} className="dd-act">{d.label(t, L)}</Link>
        })}
      </div>
      {editMode && (
        <div className="dd-edit">
          <div className="dd-edit-h">{L.shortcutsHelp}</div>
          <div className="dd-edit-chips">
            {Object.keys(SHORTCUT_DEFS).map(k => (
              <button key={k} type="button" className={'dd-chip' + (shortcuts.includes(k) ? ' on' : '')} onClick={() => toggleShortcut(k)}>{SHORTCUT_DEFS[k].label(t, L)}</button>
            ))}
          </div>
        </div>
      )}
    </>
  )
  const renderSearch = () => (
    <>
      <div className="dd-search-wrap" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSuggOpen(false) }}>
      <form className="dd-search" role="search" onSubmit={e => { e.preventDefault(); const q = gq.trim(); if (q) { hapticTap(); router.push(`/recherche?q=${encodeURIComponent(q)}`) } }}>
        <SearchField value={gq} onChange={v => { setGq(v); setSuggOpen(true) }} onFocus={() => setSuggOpen(true)} onKeyDown={e => { if (e.key === 'Escape') setSuggOpen(false) }} fallback={L.globalSearch} lang={lang} />
        <button type="submit" aria-label={L.globalSearch}>⌕</button>
      </form>
      {suggOpen && gq.trim().length >= 2 && (
        <div className="dd-sugg">
          {sugg.players.map(p => (
            <Link key={'p' + p.name} href={`/joueur/${playerSlug(p.name)}`} onClick={hapticTap} className="dd-sg">
              {p.photo ? <img src={p.photo} alt="" loading="lazy" /> : <i>{sportIcon(p.sport)}</i>}<span>{p.name}</span><em>{L.sgPlayer}</em>
            </Link>
          ))}
          {sugg.users.map(u => (
            <Link key={'u' + u.id} href={`/galerie/${u.id}`} onClick={hapticTap} className="dd-sg">
              <img src={u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.display_name || 'U')}&background=003DA6&color=fff&size=64`} alt="" loading="lazy" /><span>{u.display_name}</span><em>{L.sgUser}</em>
            </Link>
          ))}
          <Link href={`/recherche?q=${encodeURIComponent(gq.trim())}`} onClick={hapticTap} className="dd-sg dd-sg--all"><span>{L.sgAll} « {gq.trim()} »</span><em>→</em></Link>
        </div>
      )}
      </div>
    </>
  )

  return (
    <div className="dd">
      <style>{DD_CSS}</style>

      <header className="dd-head">
        <div className="dd-who">
          <span className="dd-av-wrap">
            {data.avatarUrl
              ? <img src={data.avatarUrl} alt="" className="dd-avatar" />
              : <div className="dd-avatar dd-avatar--ph">{data.displayName[0]?.toUpperCase()}</div>}
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="dd-kicker">{greeting(lang, t('dashboard_greeting'))}</div>
            <div className="dd-name-row">
              <h1 className="dd-name" aria-label={data.displayName} style={{ ['--n' as string]: Math.max(4, Array.from(data.displayName).length) } as React.CSSProperties}>{Array.from(data.displayName).map((ch, ci) => <span key={ci} aria-hidden="true" className="dd-ch" style={{ ['--i' as string]: Math.min(ci, 16) } as React.CSSProperties}>{ch === ' ' ? '\u00A0' : ch}</span>)}</h1>
              <button type="button" className={'dd-edit-btn' + (editMode ? ' on' : '')} onClick={() => setEditMode(v => !v)} aria-label={L.customize} title={L.customize}>
                {editMode
                  ? L.done
                  : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" /></svg>}
              </button>
            </div>
          </div>
        </div>
        <div className="dd-side">
          {data.streak > 0 && (
            <div className="dd-streak" title={`${data.streak} ${t(data.streak === 1 ? 'dashboard_streak_one' : 'dashboard_streak_other').replace('{n}', '').trim()}`}>
              <StreakFlame streak={data.streak} />
              <span><b className="da-num">{data.streak}</b><i className="dd-streak-lbl">{t(data.streak === 1 ? 'dashboard_streak_one' : 'dashboard_streak_other').replace('{n}', '').trim()}</i></span>
            </div>
          )}
          <button type="button" className="dd-news dd-tourbtn" onClick={() => window.dispatchEvent(new Event('start-tour'))}>{({ fr: 'Visite guidée', en: 'Guided tour', de: 'Geführte Tour', es: 'Visita guiada', it: 'Tour guidato' } as Record<string, string>)[lang] || 'Guided tour'}</button>
          <Link href="/nouveautes" onClick={hapticTap} className="dd-news">{({ fr: 'Quoi de nouveau ?', en: 'What’s new?', de: 'Was ist neu?', es: '¿Qué hay de nuevo?', it: 'Novità?' } as Record<string, string>)[lang] || 'What’s new?'}</Link>
        </div>
      </header>

      {layout.order.map(id => {
        const hidden = layout.hidden.includes(id)
        if (hidden && !editMode) return null
        if (id === 'activity' && activityItems.length === 0 && !editMode) return null
        if (id === 'cotd' && !cardOfTheDay && !editMode) return null
        if (EXTRA_IDS.includes(id) && !extras?.[id] && !editMode) return null
        const body = id === 'hero' ? renderHero() : id === 'score' ? renderScore() : id === 'actions' ? renderActions() : id === 'search' ? renderSearch()
          : id === 'activity' ? renderActivity() : id === 'progress' ? renderProgress() : id === 'cotd' ? cardOfTheDay : id === 'site' ? renderSite() : extras?.[id]
        const label = id === 'activity' ? L.blkActivity : id === 'progress' ? L.blkProgress : id === 'site' ? L.blkSite : (BLOCK_NAMES[id]?.[lang] || BLOCK_NAMES[id]?.en || id)
        return (
          <Reveal key={id} className={'dd-blk' + (hidden ? ' dd-blk--off' : '')}>
            {editMode && (
              <div className="dd-blk-bar">
                <span>{label}</span>
                <button type="button" onClick={() => moveBlock(id, -1)} aria-label={L.up}>↑</button>
                <button type="button" onClick={() => moveBlock(id, 1)} aria-label={L.down}>↓</button>
                <button type="button" onClick={() => toggleBlock(id)}>{hidden ? L.show : L.hide}</button>
              </div>
            )}
            {body}
          </Reveal>
        )
      })}
    </div>
  )
}

const DD_TEXT: Record<string, { add: string; since: string; likes: string; comments: string; wishlist: string; other: string; levelShort: string; toNext: string }> = {
  fr: { add: 'Ajouter une carte', since: 'Depuis ta dernière visite', likes: 'j’aime reçus', comments: 'commentaires', wishlist: 'cartes de ta wishlist trouvées', other: 'autres notifications', levelShort: 'Niv.', toNext: 'XP avant le niveau suivant' },
  en: { add: 'Add a card', since: 'Since your last visit', likes: 'likes received', comments: 'comments', wishlist: 'wishlist matches', other: 'other notifications', levelShort: 'Lvl', toNext: 'XP to next level' },
  de: { add: 'Karte hinzufügen', since: 'Seit deinem letzten Besuch', likes: 'Likes erhalten', comments: 'Kommentare', wishlist: 'Wunschlisten-Treffer', other: 'weitere Benachrichtigungen', levelShort: 'Lvl', toNext: 'XP bis zum nächsten Level' },
  es: { add: 'Añadir carta', since: 'Desde tu última visita', likes: 'me gusta recibidos', comments: 'comentarios', wishlist: 'coincidencias de tu lista de deseos', other: 'otras notificaciones', levelShort: 'Nv.', toNext: 'XP para el siguiente nivel' },
  it: { add: 'Aggiungi carta', since: 'Dalla tua ultima visita', likes: 'mi piace ricevuti', comments: 'commenti', wishlist: 'corrispondenze della wishlist', other: 'altre notifiche', levelShort: 'Liv.', toNext: 'XP al prossimo livello' },
}

// Vignette optimisee (meme optimiseur que la galerie, mise en cache 1 an) pour les images Supabase ; autres sources : image d'origine
const heroThumb = (url: string, w: number) => (url.includes('.supabase.co') ? `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75` : url)

type BlockId = 'hero' | 'score' | 'actions' | 'search' | 'activity' | 'progress' | 'cotd' | 'joueur' | 'site' | 'tcg' | 'pronos' | 'pepites' | 'podium'
// tous les blocs de l'accueil, dans l'ordre par défaut : chacun peut être déplacé ou masqué
const DEFAULT_BLOCKS: BlockId[] = ['hero', 'score', 'actions', 'search', 'activity', 'progress', 'cotd', 'joueur', 'site', 'tcg', 'pronos', 'pepites', 'podium']
const EXTRA_IDS: string[] = ['joueur', 'tcg', 'pronos', 'pepites', 'podium']
const BLOCK_NAMES: Record<string, Record<string, string>> = {
  hero: { fr: 'Ma galerie (compteur et dernières cartes)', en: 'My gallery', de: 'Meine Galerie', es: 'Mi galería', it: 'La mia galleria' },
  score: { fr: 'RC · Auto · Patch · Num', en: 'RC · Auto · Patch · Num', de: 'RC · Auto · Patch · Num', es: 'RC · Auto · Patch · Num', it: 'RC · Auto · Patch · Num' },
  actions: { fr: 'Raccourcis', en: 'Shortcuts', de: 'Shortcuts', es: 'Atajos', it: 'Scorciatoie' },
  search: { fr: 'Recherche', en: 'Search', de: 'Suche', es: 'Búsqueda', it: 'Ricerca' },
  cotd: { fr: 'Carte du jour et packs', en: 'Daily card and packs', de: 'Tageskarte und Packs', es: 'Carta del día y sobres', it: 'Carta del giorno e pacchetti' },
  tcg: { fr: 'Cartes à jouer (TCG)', en: 'Trading card games', de: 'Sammelkartenspiele (TCG)', es: 'Juegos de cartas (TCG)', it: 'Giochi di carte (TCG)' },
  joueur: { fr: 'Joueur mystère', en: 'Mystery player', de: 'Mystery-Spieler', es: 'Jugador misterioso', it: 'Giocatore misterioso' },
  pronos: { fr: 'Pronos', en: 'Predictions', de: 'Tipps', es: 'Pronósticos', it: 'Pronostici' },
  pepites: { fr: 'Dernières pépites', en: 'Latest finds', de: 'Neueste Schätze', es: 'Últimas joyas', it: 'Ultime perle' },
  podium: { fr: 'Podium du mois', en: 'Monthly podium', de: 'Podium des Monats', es: 'Podio del mes', it: 'Podio del mese' },
}
// ajoute à un ancien réglage les blocs qu'il ne connaît pas, à leur place habituelle
function mergeOrder(saved: BlockId[]): BlockId[] {
  const order = saved.filter(b => DEFAULT_BLOCKS.includes(b))
  DEFAULT_BLOCKS.forEach((b, i) => {
    if (order.includes(b)) return
    const prev = i > 0 ? order.indexOf(DEFAULT_BLOCKS[i - 1]) : -1
    order.splice(prev + 1, 0, b)
  })
  return order
}
const DEFAULT_SHORTCUTS = ['scanner', 'add', 'trades']
type DDL = typeof DD_TEXT2['en']
const SHORTCUT_DEFS: Record<string, { href: string; label: (t: (k: TranslationKey) => string, L: DDL & { add: string }) => string }> = {
  scanner: { href: '/scanner', label: t => t('nav_scanner') },
  add: { href: '{g}/ajouter', label: (_t, L) => L.add },
  trades: { href: '/trades', label: t => t('nav_trades') },
  setlist: { href: '/setlist', label: t => t('nav_setlist') },
  wishlist: { href: '/wishlist', label: (_t, L) => L.wishlist2 },
  messages: { href: '/messages', label: t => t('nav_messages') },
  expo: { href: '{g}/expo', label: (_t, L) => L.expo },
}
const DD_TEXT2 = {
  fr: { sgPlayer: 'Joueur', sgUser: 'Collectionneur', sgAll: 'Voir tous les résultats pour', globalSearch: 'Rechercher une carte, un joueur, un set, un collectionneur…', thisWeek: 'ajoutées cette semaine', customize: 'Personnaliser', done: 'OK', shortcutsHelp: 'Choisis jusqu’à 4 raccourcis', wishlist2: 'Wishlist', expo: 'Mode expo', blkActivity: 'Activité', blkProgress: 'Niveau, badge, défi', blkSite: 'Le site en chiffres', up: 'Monter', down: 'Descendre', show: 'Afficher', hide: 'Masquer' },
  en: { sgPlayer: 'Player', sgUser: 'Collector', sgAll: 'See all results for', globalSearch: 'Search cards, players, sets, collectors…', thisWeek: 'added this week', customize: 'Customize', done: 'Done', shortcutsHelp: 'Pick up to 4 shortcuts', wishlist2: 'Wishlist', expo: 'Expo mode', blkActivity: 'Activity', blkProgress: 'Level, badge, challenge', blkSite: 'Site in numbers', up: 'Move up', down: 'Move down', show: 'Show', hide: 'Hide' },
  de: { sgPlayer: 'Spieler', sgUser: 'Sammler', sgAll: 'Alle Ergebnisse für', globalSearch: 'Karten, Spieler, Sets, Sammler suchen…', thisWeek: 'diese Woche hinzugefügt', customize: 'Anpassen', done: 'OK', shortcutsHelp: 'Wähle bis zu 4 Kürzel', wishlist2: 'Wunschliste', expo: 'Expo-Modus', blkActivity: 'Aktivität', blkProgress: 'Level, Badge, Challenge', blkSite: 'Die Seite in Zahlen', up: 'Nach oben', down: 'Nach unten', show: 'Anzeigen', hide: 'Ausblenden' },
  es: { sgPlayer: 'Jugador', sgUser: 'Coleccionista', sgAll: 'Ver todos los resultados de', globalSearch: 'Buscar cartas, jugadores, sets, coleccionistas…', thisWeek: 'añadidas esta semana', customize: 'Personalizar', done: 'OK', shortcutsHelp: 'Elige hasta 4 atajos', wishlist2: 'Lista de deseos', expo: 'Modo expo', blkActivity: 'Actividad', blkProgress: 'Nivel, insignia, reto', blkSite: 'El sitio en cifras', up: 'Subir', down: 'Bajar', show: 'Mostrar', hide: 'Ocultar' },
  it: { sgPlayer: 'Giocatore', sgUser: 'Collezionista', sgAll: 'Vedi tutti i risultati per', globalSearch: 'Cerca carte, giocatori, set, collezionisti…', thisWeek: 'aggiunte questa settimana', customize: 'Personalizza', done: 'OK', shortcutsHelp: 'Scegli fino a 4 scorciatoie', wishlist2: 'Wishlist', expo: 'Modalità expo', blkActivity: 'Attività', blkProgress: 'Livello, badge, sfida', blkSite: 'Il sito in numeri', up: 'Su', down: 'Giù', show: 'Mostra', hide: 'Nascondi' },
}

// Style du tableau de bord (nouvelle DA) : pose directement sur le fond de la
// page, cadres epais a angles droits, Surfquest pour les gros chiffres. Les
// cartes (image) restent a coins nets.
export const DD_CSS = `
.dd { max-width: 1180px; margin: 0 auto; padding: 4px 0 28px; color: var(--text); }
/* les blocs ont deja 16px de marge : on elargit le conteneur de 16px de chaque cote pour qu'ils aient la meme largeur que la carte du jour (placee hors du tableau de bord) */
.dd { width: calc(100% + 32px); max-width: none; margin-left: -16px; margin-right: -16px; }
.dd a { text-decoration: none; color: inherit; }
.dd-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 16px 14px; flex-wrap: wrap; }
.dd-who { display: flex; align-items: center; gap: 14px; min-width: 0; }
.dd-av-wrap { position: relative; display: inline-flex; flex-shrink: 0; }
.dd-avatar { width: 56px; height: 56px; border-radius: 50%; object-fit: cover; flex-shrink: 0; border: 3px solid var(--text); }
.dd-avatar--ph { display: grid; place-items: center; background: var(--accent, #003da6); color: #fff; font-weight: 900; font-size: 22px; }
.dd-kicker { font: 800 12px system-ui, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: var(--text2); }
.dd-name { font-size: clamp(34px, 5vw, 56px); line-height: .95; margin: 2px 0 0; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dd-streak { display: inline-flex; align-items: center; gap: 6px; font: 800 12px system-ui, sans-serif; letter-spacing: .1em; text-transform: uppercase; padding: 0; border: 0; }
.dd-streak span { display: inline-flex; align-items: baseline; gap: 6px; line-height: 1; }
.dd-side { display: inline-flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.dd .dd-news { background: #1f9d55; color: #fff; border: 3px solid #1f9d55; padding: 9px 14px; font: 800 12px system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; border-radius: 0; line-height: 1; white-space: nowrap; transition: background-color .15s ease; }
.dd .dd-news:hover { background: #17824a; border-color: #17824a; }
.dd .dd-news:focus-visible { outline: 3px solid #5b8def; outline-offset: 2px; }
.dd-streak b { font-size: 24px; line-height: 1; letter-spacing: 0; }
.flame-ic { filter: drop-shadow(0 0 10px rgba(255,140,0,.7)); animation: flameFlick 1.4s ease-in-out infinite; transform-origin: 50% 100%; flex-shrink: 0; }
@keyframes flameFlick { 0%,100% { transform: scale(1,1) rotate(0); filter: drop-shadow(0 0 8px rgba(255,140,0,.55)); } 25% { transform: scale(1.06,.96) rotate(-3deg); } 50% { transform: scale(.95,1.12) rotate(2.5deg); filter: drop-shadow(0 0 16px rgba(255,150,0,.95)); } 78% { transform: scale(1.03,1.04) rotate(-2deg); } }
@media (prefers-reduced-motion: reduce) { .flame-ic { animation: none; } }
.dd-score-tile { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; text-decoration: none; color: inherit; }
.dd-score-tile i { font-style: normal; font: 800 12px system-ui, sans-serif; color: #3ddc97; min-height: 16px; margin-top: 2px; }
.dd-score-tile:hover { background: rgba(255,255,255,.08); }
/* bouton de personnalisation : discret, a droite du pseudo */
.dd-name-row { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dd-name-row .dd-name { min-width: 0; }
/* le pseudo n'est jamais coupé : il passe à la ligne et rapetisse un peu sur téléphone */
.dd-name { white-space: nowrap; overflow: visible; text-overflow: clip; }
/* jamais à la ligne : sur téléphone la taille s'adapte au nombre de lettres du pseudo */
.dd-name-row .dd-name { flex: 0 0 auto; }
@media (max-width: 560px) { .dd-name { font-size: clamp(16px, calc(97vw / var(--n, 8)), 40px); line-height: 1; } }
.dd-edit-btn { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 30px; padding: 0 6px; background: transparent; border: 0; color: var(--text2); opacity: .55; cursor: pointer; font: 800 11px system-ui, sans-serif; letter-spacing: .1em; text-transform: uppercase; border-radius: 0; }
.dd-edit-btn:hover { opacity: 1; }
.dd-edit-btn.on { opacity: 1; color: var(--text); border-bottom: 2px solid var(--text); }
.dd-edit { margin: -6px 16px 14px; padding: 12px 14px; border: 2px dashed var(--text2, rgba(128,128,128,.6)); }
.dd-edit-h { font: 800 11px system-ui, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: var(--text2); margin-bottom: 8px; }
.dd-edit-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.dd-chip { padding: 7px 12px; border: 2px solid var(--text); background: transparent; color: var(--text); font: 800 12px system-ui, sans-serif; letter-spacing: .06em; text-transform: uppercase; cursor: pointer; border-radius: 0; }
.dd-chip.on { background: var(--text); color: var(--bg, #000); }
.dd-blk--off { opacity: .45; }
.dd-blk-bar { display: flex; align-items: center; gap: 6px; margin: 0 16px 6px; font: 800 11px system-ui, sans-serif; letter-spacing: .1em; text-transform: uppercase; color: var(--text2); }
.dd-blk-bar span { flex: 1; }
.dd-blk-bar button { padding: 4px 10px; border: 2px solid var(--text2, #888); background: transparent; color: var(--text); font: 800 11px system-ui, sans-serif; cursor: pointer; border-radius: 0; }
.dd-hero { display: flex; align-items: stretch; margin: 0 16px 14px; border: 3px solid rgba(255,255,255,.28);
  background: linear-gradient(135deg, #050912 0%, #08153b 48%, var(--accent, #003da6) 100%); color: #fff; overflow: hidden; }
.dd-hero-l { flex: 1; padding: clamp(18px, 3vw, 36px); display: flex; flex-direction: column; justify-content: center; min-width: 0; }
.dd-hero-k { font: 800 12px system-ui, sans-serif; letter-spacing: .16em; text-transform: uppercase; color: #9fbdf5; }
.dd-hero-n { font-size: clamp(76px, 13vw, 160px); line-height: .9; margin: 6px 0 2px; color: #fff; }
.dd-hero-u { font: 800 14px system-ui, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: #cddcff; }
.dd-hero-last { font-size: 13px; color: #9fbdf5; margin-top: 14px; }
.dd-hero-last strong { color: #fff; }
.dd-hero-r { position: relative; width: clamp(130px, 24vw, 280px); flex-shrink: 0; }
.dd-hero-card { position: absolute; right: clamp(14px, 3vw, 40px); bottom: clamp(14px, 3vw, 30px); width: clamp(84px, 14vw, 170px); aspect-ratio: 2.5/3.5;
  display: block; overflow: hidden; transform: rotate(5deg); box-shadow: 0 24px 50px rgba(0,0,0,.55); border: 0; border-radius: 0; }
.dd-hero-card > img { display: block; width: 100%; height: 100%; object-fit: cover; background: none; }
/* carte horizontale : tournee de 90 degres dans la case portrait (meme rendu que les vignettes de la galerie) */
.dd-hero-card > img.h { position: absolute; width: 140%; height: 71.43%; left: -20%; top: 14.286%; transform: rotate(90deg); }
/* eventail des 3 dernieres cartes : la plus recente devant (a droite), les autres decalees vers la gauche */
.dd-hero-card { transform-origin: 50% 100%; }
/* pile des 5 dernieres cartes : la plus recente devant, les autres decalees et inclinees, qui debordent du cadre par le bas */
.dd-hero-card { bottom: clamp(-30px, -2vw, -14px); }
.dd-hero-card { --tx: 0%; --rot: 7deg; --ty: 0px; --sp: 0deg; transform: translateX(var(--tx)) translateY(var(--ty)) rotate(calc(var(--rot) + var(--sp))); transition: transform .45s cubic-bezier(.2,.8,.2,1), box-shadow .3s; }
.dd-pile-0 { --tx: 0%; --rot: 7deg; z-index: 5; }
.dd-pile-1 { --tx: -42%; --rot: -3deg; z-index: 4; }
.dd-pile-2 { --tx: -84%; --rot: -12deg; z-index: 3; }
.dd-pile-3 { --tx: -126%; --rot: -20deg; z-index: 2; }
.dd-pile-4 { --tx: -168%; --rot: -28deg; z-index: 1; }
@media (max-width: 560px) { .dd-pile-1 { --tx: -30%; } .dd-pile-2 { --tx: -60%; } .dd-pile-3, .dd-pile-4 { display: none; } }
/* survol : chaque carte reagit seule (l'eventail s'ouvre un peu, la carte survolee se souleve), plus de bloc qui bouge d'un coup */
@media (hover: hover) {
  .dd-hero:hover .dd-pile-0 { --sp: 3deg; } .dd-hero:hover .dd-pile-1 { --sp: -2deg; } .dd-hero:hover .dd-pile-2 { --sp: -3deg; } .dd-hero:hover .dd-pile-3 { --sp: -4deg; } .dd-hero:hover .dd-pile-4 { --sp: -5deg; }
  .dd-hero .dd-hero-card:hover { --ty: -16px; --sp: 0deg; box-shadow: 0 34px 60px rgba(0,0,0,.65); }
}
/* mosaique de fond : fixe (aucune animation), fondue vers la gauche pour garder le chiffre lisible */
.dd-hero { position: relative; }
.dd-hero:before { content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none; background: linear-gradient(90deg, #050912 0%, rgba(5,9,18,.92) 30%, rgba(5,9,18,.45) 60%, rgba(5,9,18,.2) 100%); }
.dd-hero-l { position: relative; z-index: 2; }
.dd-hero-r { z-index: 3; }
.dd-hero-mos { position: absolute; right: 0; top: 0; bottom: 0; width: 66%; display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; padding: 6px; overflow: hidden; z-index: 0; opacity: .6; }
.dd-hero-mos img { width: 100%; aspect-ratio: 2.5/3.5; object-fit: cover; display: block; border-radius: 0; background: none; }
.dd-hero-mos img:nth-child(6n+2) { margin-top: -34px; } .dd-hero-mos img:nth-child(6n+4) { margin-top: -62px; } .dd-hero-mos img:nth-child(6n+3) { margin-top: -12px; } .dd-hero-mos img:nth-child(6n+5) { margin-top: -48px; }
@media (max-width: 767px) { .dd-hero-mos { width: 100%; grid-template-columns: repeat(4, 1fr); } .dd-hero-mos img:nth-child(n+13) { display: none; } .dd-hero:before { background: linear-gradient(90deg, rgba(5,9,18,.95) 0%, rgba(5,9,18,.7) 55%, rgba(5,9,18,.35) 100%); } }
.dd-hero-card--empty { background: rgba(255,255,255,.1); border: 2px dashed rgba(255,255,255,.35); }
.dd-hero-go { position: absolute; top: 14px; right: 14px; color: rgba(255,255,255,.85); }
.dd-score { display: grid; grid-template-columns: repeat(4, 1fr); margin: 0 16px 14px; border: 3px solid var(--text); background: var(--card-bg); }
.dd-score > div, .dd-score > a { text-align: center; padding: 14px 6px 10px; border-right: 2px solid var(--border); }
.dd-score > div:last-child, .dd-score > a:last-child { border-right: 0; }
.dd-score b, .dd-site b { display: block; font-size: clamp(36px, 6vw, 72px); line-height: 1; color: var(--text); font-weight: 400; }
.dd-score span, .dd-site span { display: block; margin-top: 4px; font: 800 12px system-ui, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: var(--text2); }
.dd-actions { display: grid; grid-template-columns: repeat(var(--n, 3), minmax(0, 1fr)); gap: 10px; margin: 0 16px 14px; }
.dd-act { display: grid; place-items: center; text-align: center; padding: 16px 8px; background: #fff; color: #06122e !important; border: 3px solid #fff;
  font: 800 14px system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; transition: transform .15s; }
:root:not([data-theme="dark"]) .dd-act { background: var(--accent, #003da6); border-color: var(--accent, #003da6); color: #fff !important; }
.dd-act:hover { transform: translateY(-3px); }
.dd-search-wrap { position: relative; margin: 0 16px 14px; }
.dd-search-wrap .dd-search { margin: 0; }
.dd-sugg { position: absolute; left: 0; right: 0; top: 100%; z-index: 30; background: var(--card-bg); border: 3px solid var(--text); border-top: 0; box-shadow: 0 14px 30px rgba(0,0,0,.35); }
.dd-sg { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-top: 1px solid var(--border); color: var(--text) !important; text-decoration: none; font: 700 14px system-ui, sans-serif; }
.dd-sg:first-child { border-top: 0; }
.dd-sg:hover, .dd-sg:focus-visible { background: var(--bg3); outline: 0; }
.dd-sg img, .dd-sg i { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; object-position: top; flex-shrink: 0; display: grid; place-items: center; font-style: normal; background: var(--bg3); }
.dd-sg span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dd-sg em { font: 700 10px system-ui, sans-serif; letter-spacing: .12em; text-transform: uppercase; color: var(--text2); font-style: normal; }
.dd-sg--all span { font-weight: 600; color: var(--text2); }
.dd-search { display: flex; margin: 0 16px 14px; border: 3px solid var(--text); background: var(--card-bg); }
.dd-search input { flex: 1; min-width: 0; padding: 13px 14px; background: transparent; border: 0; outline: 0; color: var(--text); font: 600 15px system-ui, sans-serif; }
.dd-search input::placeholder { color: var(--text2); font-weight: 500; }
.dd-search button { padding: 0 18px; border: 0; border-left: 3px solid var(--text); background: var(--text); color: var(--bg, #06122e); font-size: 22px; line-height: 1; cursor: pointer; }
.dd-box { margin: 0 16px 14px; border: 3px solid var(--text); background: var(--card-bg); padding: 4px 16px 6px; }
.dd-h { font: 800 13px system-ui, sans-serif; letter-spacing: .16em; text-transform: uppercase; color: var(--text2); margin: 14px 0 6px; }
.dd-h--site { margin: 26px 16px 10px; text-align: center; }
.dd-act-list { display: grid; }
.dd-act-item { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 2px solid var(--border); }
.dd-act-item:first-child { border-top: 0; }
.dd-act-item b { font-size: 34px; line-height: 1; min-width: 44px; font-weight: 400; color: var(--text); }
.dd-act-item span { flex: 1; font: 700 14px system-ui, sans-serif; }
.dd-lvl-row { display: flex; justify-content: space-between; gap: 10px; font: 800 12px system-ui, sans-serif; letter-spacing: .06em; text-transform: uppercase; margin-bottom: 7px; }
.dd-lvl-row span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dd-bar { height: 12px; background: var(--bg3); }
.dd-bar i { display: block; height: 100%; background: var(--accent, #2f6bff); }
.dd-bar--gold i { background: #e0a526; }
.dd-bar--ok i { background: #2fd072; }
/* ---- petites animations de l'accueil ---- */
/* N2 : barres qui se remplissent avec un reflet */
.dd-bar i { position: relative; overflow: hidden; animation: ddFill 1.4s cubic-bezier(.2,.8,.2,1) both; }
.dd-bar i::after { content: ''; position: absolute; top: 0; bottom: 0; width: 36px; left: -60px; background: linear-gradient(90deg, transparent, rgba(255,255,255,.65), transparent); animation: ddShine 3.2s 1.2s ease-in-out infinite; }
@keyframes ddFill { from { width: 0; } }
@keyframes ddShine { 0% { left: -60px; } 45%, 100% { left: 120%; } }
/* N11 : badge presque debloque */
.dd-hop { animation: ddHop 2.4s ease-in-out infinite; }
@keyframes ddHop { 0%, 55%, 100% { transform: translateY(0); } 65% { transform: translateY(-8px); } 75% { transform: translateY(0); } 83% { transform: translateY(-3px); } 90% { transform: translateY(0); } }
/* repere reste DANS la barre (overflow:hidden conserve) -- une lueur qui depassait du cadre, trop visible/large */
.dd-bar--near i::before { content: ''; position: absolute; right: 0; top: 0; bottom: 0; width: 5px; background: #fff; box-shadow: 0 0 5px #ffd54a; animation: ddBlink 1.2s ease-in-out infinite; }
@keyframes ddBlink { 50% { opacity: .3; } }
/* N12 : gain de niveau */
.dd-lvl-ico { position: relative; }
.dd-lvl-pop { animation: ddPop .7s cubic-bezier(.2,.9,.3,1.3) .4s both; }
.dd-lvl-ring { position: absolute; inset: -3px; border: 3px solid #ffd54a; pointer-events: none; animation: ddRing .9s ease-out .4s both; }
@keyframes ddPop { 0% { transform: scale(1); } 40% { transform: scale(1.25) rotate(-4deg); } 100% { transform: scale(1); } }
@keyframes ddRing { from { opacity: .9; transform: scale(1); } to { opacity: 0; transform: scale(2.1); } }
/* N13 : pseudo lettre par lettre */
.dd-ch { display: inline-block; animation: ddLetter .5s cubic-bezier(.2,.9,.3,1.2) both; animation-delay: calc(var(--i) * 45ms + 100ms); }
@keyframes ddLetter { from { opacity: 0; transform: translateY(-26px) rotate(-8deg); } }
/* N6 : tuiles en cascade, trait de couleur qui se dessine, +1 qui pulse */
.dd-score-tile { animation: ddUp .6s cubic-bezier(.2,.8,.2,1) both; animation-delay: calc(var(--i) * 110ms); }
.dd-score-tile::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: var(--c, transparent); transform-origin: left; animation: ddDraw .6s ease both; animation-delay: calc(var(--i) * 110ms + 350ms); }
.dd-score-tile i:not(:empty) { display: inline-block; animation: ddPulse 1.5s 1.2s ease-in-out infinite; }
@keyframes ddUp { from { opacity: 0; transform: translateY(18px); } }
@keyframes ddDraw { from { transform: scaleX(0); } }
@keyframes ddPulse { 50% { transform: scale(1.35); } }
/* N5 : boutons blancs, reflet au survol */
.dd-act { position: relative; overflow: hidden; }
.dd-act::after { content: ''; position: absolute; top: -20%; bottom: -20%; width: 40%; left: -60%; transform: skewX(-20deg); pointer-events: none; background: linear-gradient(90deg, transparent, rgba(0,61,166,.28), transparent); }
:root:not([data-theme="dark"]) .dd-act::after { background: linear-gradient(90deg, transparent, rgba(255,255,255,.4), transparent); }
.dd-act:active { transform: translateY(0) scale(.97); }
@media (hover: hover) { .dd-act:hover::after { animation: ddSweep .7s ease; } }
@keyframes ddSweep { to { left: 130%; } }
/* N7 : loupe */
.dd-search button { animation: ddLoupe 3s ease-in-out infinite; }
@keyframes ddLoupe { 0%, 70%, 100% { transform: scale(1); } 80% { transform: scale(1.18) rotate(-8deg); } }
/* N4 : l'eventail se deploie puis flotte */
.dd-pile-0 { --i: 0; } .dd-pile-1 { --i: 1; } .dd-pile-2 { --i: 2; } .dd-pile-3 { --i: 3; } .dd-pile-4 { --i: 4; }
.dd-hero-card { animation: ddFan .9s cubic-bezier(.2,.9,.3,1.1) backwards, ddFloat 4.5s ease-in-out infinite alternate; animation-delay: calc(var(--i) * 90ms), calc(1.2s + var(--i) * 200ms); }
@keyframes ddFan { from { transform: translateX(0) translateY(0) rotate(7deg); } }
@keyframes ddFloat { from { translate: 0 0; } to { translate: 0 -7px; } }
.dd-hero-card--empty { animation: none; }
/* N8 : blocs qui montent en fondu */
.dd-rv { opacity: 0; transform: translateY(24px); transition: opacity .6s ease, transform .6s cubic-bezier(.2,.8,.2,1); }
.dd-rv.on { opacity: 1; transform: none; }
/* N17 : squelette */
.dd-sk { background: linear-gradient(90deg, rgba(128,128,128,.14) 25%, rgba(128,128,128,.3) 50%, rgba(128,128,128,.14) 75%); background-size: 200% 100%; animation: ddSk 1.3s linear infinite; }
.dd-sk-hero { height: 190px; margin: 0 16px 14px; }
@keyframes ddSk { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) {
  .dd-bar i, .dd-bar i::after, .dd-bar i::before, .dd-hop, .dd-lvl-pop, .dd-lvl-ring, .dd-ch, .dd-score-tile, .dd-score-tile::before, .dd-score-tile i, .dd-act::after, .dd-search button, .dd-hero-card, .dd-sk { animation: none !important; }
  .dd-rv { opacity: 1; transform: none; transition: none; }
}
.dd-info { font-size: 12px; color: var(--text2); line-height: 1.6; padding-bottom: 10px; }
.dd-prog { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-top: 2px solid var(--border); }
.dd-lvl-ico { background: transparent; color: var(--text); cursor: pointer; padding: 0; }
.dd-lvl-ico b { font-size: 36px; line-height: .8; font-weight: 400; display: block; transform: translateY(-2px); }
.dd-prog--first { border-top: 0; }
.dd-rings { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 6px 0 2px; }
.dd-ringc { display: flex; flex-direction: column; align-items: center; gap: 6px; background: none; border: 0; padding: 0; color: inherit; text-decoration: none; cursor: pointer; min-width: 0; }
.dd-ring { width: 74px; height: 74px; border-radius: 50%; display: grid; place-items: center; }
.dd-ring > span { width: 58px; height: 58px; border-radius: 50%; background: var(--card-bg, var(--bg2, #0e1530)); display: grid; place-items: center; font-size: 24px; }
.dd-ring b { font-size: 30px; line-height: .8; font-weight: 400; display: block; }
.dd-ring-n { font: 800 15px system-ui, sans-serif; color: var(--text); font-variant-numeric: tabular-nums; }
.dd-ring-l { font: 700 10.5px system-ui, sans-serif; color: var(--text2); text-transform: uppercase; letter-spacing: .05em; text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dd-prog-ico { width: 46px; height: 46px; display: grid; place-items: center; font-size: 22px; border: 3px solid var(--text); flex-shrink: 0; }
.dd-prog-b { flex: 1; min-width: 0; }
.dd-sub { font: 700 11px system-ui, sans-serif; color: var(--text2); margin-top: 7px; letter-spacing: .04em; }
.dd-site { display: grid; grid-template-columns: repeat(4, 1fr); margin: 0 16px; border: 3px solid var(--text); background: var(--card-bg); }
.dd-site > div { text-align: center; padding: 16px 6px 12px; border-right: 2px solid var(--border); }
.dd-site > div:last-child { border-right: 0; }
@media (max-width: 700px) {
  .dd-site { grid-template-columns: repeat(2, 1fr); }
  .dd-site > div:nth-child(2) { border-right: 0; }
  .dd-site > div:nth-child(-n+2) { border-bottom: 2px solid var(--border); }
  .dd-actions { gap: 6px; }
  .dd-act { padding: 14px 4px; font-size: 11px; letter-spacing: .04em; }
  .dd-score span { font-size: 10px; letter-spacing: .08em; }
}
`
