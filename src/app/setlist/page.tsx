'use client'
import SetlistRequest from '@/components/SetlistRequest'
import DraftTop from './DraftTop'
import TcdbImportPanel from '@/components/TcdbImportPanel'
import { useEffect, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useLang } from '@/lib/LangContext'
import { useTheme } from '@/lib/ThemeContext'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  seeSet: ['Voir le set →', 'View set →', 'Set ansehen →', 'Ver el set →', 'Vedi il set →'],
  confirm: ['Confirmer', 'Confirm', 'Bestätigen', 'Confirmar', 'Conferma'],
  toConfirm: ['À confirmer', 'To confirm', 'Zu bestätigen', 'Por confirmar', 'Da confermare'],
  view: ['Voir →', 'View →', 'Ansehen →', 'Ver →', 'Vedi →'],
  soon: ['Bientôt disponible', 'Coming soon', 'Demnächst verfügbar', 'Próximamente', 'Prossimamente'],
  soonSub: ['Les collections de cette catégorie arrivent bientôt.', 'Collections for this category are coming soon.', 'Die Sammlungen dieser Kategorie kommen bald.', 'Las colecciones de esta categoría llegarán pronto.', 'Le collezioni di questa categoria arriveranno presto.'],
  searchSet: ['Rechercher un set...', 'Search a set...', 'Set suchen...', 'Buscar un set...', 'Cerca un set...'],
  close: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  importTcdb: ['Importer TCDB (PDF)', 'Import TCDB (PDF)', 'TCDB importieren (PDF)', 'Importar TCDB (PDF)', 'Importa TCDB (PDF)'],
})
import { candidatesForCard, pickEntry, matchesEntryExact, setCouldMatchCard, nameKey as mNorm, nameVariants, type MSet, type MEntry } from '@/lib/setMatcher'

interface CardSet {
  id: number
  tcdb_id: number | null
  name: string
  year: number | null
  brand: string | null
  sport: string
  total_cards: number
  owned?: number
  pct?: number
  baseOwned?: number   // cartes de BASE (sans variation) que je possède dans ce set
}

interface GalleryCard {
  nom: string; annee: string; marque: string; collection: string; collection_tag: string; variation: string; card_number?: string
}

interface SetCandidate {
  setId: number; setName: string; setYear: number | null; entryId: number
}

interface Suggested extends SetCandidate { ligne: string }
interface UnmatchedCard extends GalleryCard {
  candidates: SetCandidate[]
  suggested?: Suggested   // ligne proposée par la règle souple : à confirmer d'un clic
}

function CompletionBar({ pct, dark = false }: { pct: number; dark?: boolean }) {
  const color = pct >= 80 ? '#2ecc71' : pct >= 40 ? '#f39c12' : pct > 0 ? '#3498db' : '#e0e0e0'
  return (
    <div style={{ height: 5, borderRadius: 3, background: dark ? '#333' : '#f0f0f0', overflow: 'hidden', marginTop: 6 }}>
      <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width 0.3s' }} />
    </div>
  )
}

function seasonLabel(year: number, sport = 'nba') {
  return ['nfl', 'baseball', 'wnba', 'pokemon', 'mtg', 'soccer-international', 'racing', 'tennis', 'wrestling', 'mma', 'non-sport'].includes(sport)
    ? String(year)
    : `${year}-${String(year + 1).slice(2)}`
}

export default function SetlistPage() {
  const { t } = useLang()
  const T = useT()
  const { dark } = useTheme()
  const [sets, setSets] = useState<CardSet[]>([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [activeSport, setActiveSport] = useState<'nba' | 'euro-basketball' | 'wnba' | 'nfl' | 'baseball' | 'hockey' | 'pokemon' | 'mtg' | 'soccer-international' | 'racing' | 'tennis' | 'wrestling' | 'mma' | 'non-sport'>('nba')
  const [activeSeason, setActiveSeason] = useState<number | null>(null)
  const [activeDecade, setActiveDecade] = useState<number | null>(null)
  const [searchSet, setSearchSet] = useState('')
  const [baseTotals, setBaseTotals] = useState<Record<number, number>>({})   // nombre de cartes de BASE de chaque set (lu à la demande pour la saison affichée)
  const [showOnlyOwned, setShowOnlyOwned] = useState(false)
  const [sortSets, setSortSets] = useState<'az' | 'pct_desc' | 'pct_asc'>('az')
  const [syncing, setSyncing] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [syncProgress, setSyncProgress] = useState(0)
  const [syncDone, setSyncDone] = useState(false)
  const [newMatchCount, setNewMatchCount] = useState(0)
  const [totalSynced, setTotalSynced] = useState<number | null>(null)
  // detail des cartes inscrites en setlist (sport actif) : validees par la synchro / cochees a la main
  const [completionSplit, setCompletionSplit] = useState<{ auto: number; manual: number } | null>(null)
  const [unmatchedCards, setUnmatchedCards] = useState<UnmatchedCard[]>([])
  const [showMissing, setShowMissing] = useState(false)
  const [showAddManual, setShowAddManual] = useState(false)
  const [manualForm, setManualForm] = useState({ nom: '', annee: '', marque: '', collection: '', variation: '' })
  const [placingIdx, setPlacingIdx] = useState<number | null>(null)
  const [pendingPlace, setPendingPlace] = useState<{ cardIdx: number; entryId: number; setName: string; setId: number; setYear: number | null } | null>(null)
  const [gotoPickerIdx, setGotoPickerIdx] = useState<number | null>(null)
  const [gotoSetId, setGotoSetId] = useState<string>('')
  const [gotoAllSets, setGotoAllSets] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null)
      setAuthReady(true)
    })
  }, [])

  // Restaurer la liste des cartes non placées + total synced depuis le stockage local
  useEffect(() => {
    if (!userId) return
    setSyncDone(false); setUnmatchedCards([]); setTotalSynced(null); setNewMatchCount(0)
    try {
      const raw = localStorage.getItem(`setlist_unmatched_${activeSport}_${userId}`)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed?.cards)) {
          setUnmatchedCards(parsed.cards)
          setSyncDone(true)
        }
      }
    } catch {}
    try {
      const stored = localStorage.getItem(`setlist_synced_total_${activeSport}_${userId}`)
      if (stored) setTotalSynced(Number(stored))
    } catch {}
  }, [userId, activeSport])

  const saveUnmatched = useCallback((cards: UnmatchedCard[]) => {
    if (!userId) return
    try {
      localStorage.setItem(`setlist_unmatched_${activeSport}_${userId}`, JSON.stringify({ cards, syncedAt: Date.now() }))
    } catch {}
  }, [userId, activeSport])

  const cardFingerprint = (c: Pick<UnmatchedCard, 'nom' | 'annee' | 'collection' | 'variation'>) =>
    `${c.nom}|${c.annee}|${c.collection}|${c.variation || ''}`

  const getDismissed = useCallback((): Set<string> => {
    if (!userId) return new Set()
    try { return new Set(JSON.parse(localStorage.getItem(`setlist_dismissed_${activeSport}_${userId}`) || '[]')) } catch { return new Set() }
  }, [userId, activeSport])

  const saveDismissed = useCallback((s: Set<string>) => {
    if (!userId) return
    try { localStorage.setItem(`setlist_dismissed_${activeSport}_${userId}`, JSON.stringify([...s])) } catch {}
  }, [userId, activeSport])

  const dismissCard = useCallback(async (idx: number) => {
    const card = unmatchedCards[idx]
    const dismissed = getDismissed()
    dismissed.add(cardFingerprint(card))
    saveDismissed(dismissed)
    const updated = unmatchedCards.filter((_, i) => i !== idx)
    setUnmatchedCards(updated)
    saveUnmatched(updated)
    await fetchAndCacheSets(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unmatchedCards, getDismissed, saveDismissed, saveUnmatched])

  const SETS_CACHE_KEY = userId ? `setlist_sets_v2_${activeSport}_${userId}` : null

  // Charge les sets depuis Supabase et met à jour le cache
  const fetchAndCacheSets = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)

    const allRaw: any[] = []
    for (let from = 0; ; from += 1000) {
      const { data: page } = await supabase
        .from('card_sets')
        .select('id, tcdb_id, name, year, brand, sport, total_cards')
        .eq('sport', activeSport)
        .order('year', { ascending: false })
        .range(from, from + 999)
      if (!page?.length) break
      allRaw.push(...page)
      if (page.length < 1000) break
    }
    const setsData = allRaw.length ? allRaw : null
    if (!setsData) { if (!silent) setLoading(false); return }

    if (!userId) {
      const result = setsData.map(s => ({ ...s, owned: 0, pct: 0 }))
      setSets(result)
      const mostRecent = setsData[0]?.year
      if (mostRecent) setActiveSeason(prev => prev ?? mostRecent)
      if (!silent) setLoading(false)
      return
    }

    const allCompletions: { entry_id: number; manually_checked: boolean; card_set_entries: { set_id: number; variation: string | null } | null }[] = []
    for (let from = 0; ; from += 1000) {
      const { data: page } = await supabase
        .from('user_set_completion')
        .select('entry_id, manually_checked, card_set_entries(set_id, variation)')
        .eq('user_id', userId)
        .range(from, from + 999)
      if (!page?.length) break
      allCompletions.push(...(page as any))
      if (page.length < 1000) break
    }

    // Compter par set pour les barres de progression (toutes les coches)
    const countBySet = new Map<number, number>()
    const baseBySet = new Map<number, number>()   // idem, seulement les cartes de base (variation vide)
    allCompletions.forEach((c: any) => {
      const setId = c.card_set_entries?.set_id
      if (setId) {
        countBySet.set(setId, (countBySet.get(setId) || 0) + 1)
        if (!c.card_set_entries?.variation) baseBySet.set(setId, (baseBySet.get(setId) || 0) + 1)
      }
    })


    const enriched = setsData.map(s => {
      const owned = countBySet.get(s.id) || 0
      const pct = s.total_cards > 0 ? Math.round((owned / s.total_cards) * 100) : 0
      return { ...s, owned, pct, baseOwned: baseBySet.get(s.id) || 0 }
    })

    let autoN = 0, manualN = 0
    const sportSets = new Set(setsData.map((s: any) => s.id))
    allCompletions.forEach((c: any) => {
      const sid = c.card_set_entries?.set_id
      if (!sid || !sportSets.has(sid)) return
      if (c.manually_checked) manualN++; else autoN++
    })
    setCompletionSplit({ auto: autoN, manual: manualN })

    setSets(enriched)
    const mostRecent = setsData[0]?.year
    if (mostRecent) setActiveSeason(prev => prev ?? mostRecent)
    if (!silent) setLoading(false)

    // Mettre en cache pour la prochaine visite
    if (SETS_CACHE_KEY) {
      try { localStorage.setItem(SETS_CACHE_KEY, JSON.stringify({ sets: enriched, ts: Date.now() })) } catch {}
    }
  }, [userId, SETS_CACHE_KEY, activeSport])

  const loadSets = useCallback(async () => {
    // 1. Charger le cache instantanément si disponible
    if (SETS_CACHE_KEY) {
      try {
        const raw = localStorage.getItem(SETS_CACHE_KEY)
        if (raw) {
          const { sets: cached } = JSON.parse(raw)
          if (Array.isArray(cached) && cached.length) {
            setSets(cached)
            const mostRecent = cached.find((s: CardSet) => s.year)?.year
            if (mostRecent) setActiveSeason(prev => prev ?? mostRecent)
            setLoading(false)
            // Toujours rafraîchir silencieusement en arrière-plan : le cache sert juste
            // à afficher quelque chose instantanément, jamais à retarder la fraîcheur des
            // données (ex: une carte placée depuis Viewer3D doit se refléter immédiatement
            // au prochain passage sur /setlist, pas seulement après 5 minutes).
            fetchAndCacheSets(true)
            return
          }
        }
      } catch {}
    }
    // 2. Pas de cache → chargement normal
    await fetchAndCacheSets(false)
  }, [SETS_CACHE_KEY, fetchAndCacheSets])

  // Recharge quand l'auth est prête ou quand le sport change
  useEffect(() => { if (authReady) loadSets() }, [loadSets, authReady, activeSport])

  const syncAll = async () => {
    if (!userId) return
    setSyncing(true); setSyncProgress(0); setSyncDone(false)
    // Normalise les diacritiques avant suppression : Jokić→Jokic, Dončić→Doncic, Šarić→Saric…
    const stripD = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '')
    const norm = (s: string) => s ? stripD(s).toLowerCase().replace(/[^a-z0-9]/g, '') : ''
    const words = (s: string) => s ? stripD(s).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2) : []

    // Sous-marques Panini/Topps : "Panini" doit matcher un set dont brand="Hoops", "Prizm", etc.
    const BRAND_PARENT: Record<string, string> = {
      hoops: 'panini', prizm: 'panini', select: 'panini', donruss: 'panini',
      optic: 'panini', mosaic: 'panini', chronicles: 'panini', contenders: 'panini',
      spectra: 'panini', noir: 'panini', obsidian: 'panini', immaculate: 'panini',
      revolution: 'panini', eminence: 'panini', illusions: 'panini', nbahoops: 'panini',
      flagship: 'topps', finest: 'topps', bowman: 'topps',
    }
    const normBrand = (b: string) => { const n = norm(b); return BRAND_PARENT[n] ?? n }

    // Alias de noms de collection : "Flagship" ↔ "Topps Flagship" ↔ "Topps", "NBA Hoops" ↔ "Hoops",
    // "Optic" ↔ "Donruss Optic" (nom colloquial tres repandu du produit phare Donruss).
    // Valeurs avec espaces (pas de forme compactee) : necessaire pour que
    // collWords() puisse les redecomposer mot par mot via words() plus bas.
    const COLL_ALIASES: Record<string, string[]> = {
      topps:        ['topps flagship', 'flagship'],
      toppsflagship: ['topps', 'flagship'],
      flagship:     ['topps', 'topps flagship'],
      nbahoops:     ['hoops'],
      hoops:        ['nba hoops'],
      optic:        ['donruss optic'],
      donrussoptic: ['optic'],
    }
    const collWords = (coll: string) => {
      const base = words(coll)
      const aliasPhrases = COLL_ALIASES[norm(coll)] || []
      const aliasCompact = aliasPhrases.map(norm)       // forme compactee (sans espaces) -- test de sous-chaine existant
      const aliasWords = aliasPhrases.flatMap(words)    // mots separes -- verification "pas de mot en trop" plus bas
      return [...new Set([...base, ...aliasCompact, ...aliasWords])]
    }

    // Mots trop génériques pour, seuls, désigner un produit précis (ex: "Panini" matche
    // aussi bien Prizm que Mosaic que Donruss…). Si après filtrage il ne reste aucun mot
    // spécifique, la carte est laissée non-matchée plutôt que placée au hasard dans l'un
    // des sets candidats — c'était la cause principale des placements "random".
    const GENERIC_WORDS = new Set([
      'panini', 'topps', 'upperdeck', 'upper', 'deck', 'nba', 'nfl', 'mlb', 'nhl',
      'basketball', 'football', 'baseball', 'hockey', 'cards', 'card', 'the', 'and',
    ])
    const specificWords = (uw: string[]) => uw.filter(w => !GENERIC_WORDS.has(w))

    // 1. Galerie (manuelles + CSV)
    const { data: gc } = await supabase.from('cartes_manuelles')
      .select('nom, annee, marque, collection, collection_tag, variation, card_number').eq('user_id', userId)
    let galleryCards: GalleryCard[] = (gc || []) as GalleryCard[]

    const { data: prof } = await supabase.from('profiles').select('lien_csv').eq('id', userId).single()
    if (prof?.lien_csv) {
      try {
        const r = await fetch(prof.lien_csv + '&t=' + Date.now(), { signal: AbortSignal.timeout(8000) })
        const txt = await r.text()
        const csvCards = txt.split(/\r?\n/).slice(4).map(row => {
          const c = row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
          if (!c[0]?.includes('http')) return null
          return { nom: c[2]?.trim() || '', annee: c[4]?.trim() || '', marque: c[5]?.trim() || '', collection: c[6]?.trim() || '', collection_tag: '', variation: c[7]?.trim() || '', card_number: c[13]?.trim() || '' } as GalleryCard
        }).filter(Boolean) as GalleryCard[]
        galleryCards = [...galleryCards, ...csvCards]
      } catch {}
    }
    if (!galleryCards.length) { setSyncing(false); return }

    // Déduplication galerie : même joueur+année+collection+variation = même carte
    const gallerySeen = new Set<string>()
    galleryCards = galleryCards.filter(c => {
      const key = `${norm(c.nom)}|${c.annee}|${norm(c.collection || c.collection_tag || '')}|${norm(c.variation || '')}`
      if (gallerySeen.has(key)) return false
      gallerySeen.add(key)
      return true
    })

    // Charger uniquement les entrées MANUELLEMENT cochées (manually_checked = true)
    // → on respecte les choix explicites de l'utilisateur, les auto-matches seront recalculés
    const manualEntryIds = new Set<number>()
    for (let from = 0; ; from += 1000) {
      const { data: page } = await supabase.from('user_set_completion')
        .select('entry_id').eq('user_id', userId).eq('manually_checked', true).range(from, from + 999)
      if (!page?.length) break
      page.forEach((r: any) => manualEntryIds.add(r.entry_id))
      if (page.length < 1000) break
    }
    setSyncProgress(10)

    // 2. Tous les sets (métadonnées) — paginé pour dépasser la limite max_rows=1000
    const allSetsData: { id: number; name: string; year: number | null; brand: string | null }[] = []
    for (let from = 0; ; from += 1000) {
      const { data: page } = await supabase.from('card_sets').select('id, name, year, brand').eq('sport', activeSport).range(from, from + 999)
      if (!page?.length) break
      allSetsData.push(...page)
      if (page.length < 1000) break
    }
    const setsMap = new Map(allSetsData.map(s => [s.id, s]))
    setSyncProgress(15)

    // 3. Entrees : on ne charge QUE les entrees utiles -- pour chaque carte, les sets qui peuvent correspondre (annee, marque, produit :
    //    test au niveau du set, sans entrees), et seulement pour les joueurs concernes. Avant, on chargeait toutes les entrees de tous les
    //    sets de chaque joueur (des centaines de milliers de lignes) : synchro tres lente qui semblait bloquee a 15/25/33 %.
    const wantedBySet = new Map<number, Set<string>>()
    const addWanted = (sid: number, name: string) => { (wantedBySet.get(sid) || wantedBySet.set(sid, new Set()).get(sid)!).add(name) }
    for (const card of galleryCards) {
      if (!card.nom) continue
      for (const st of allSetsData) {
        // test strict (sync) ; test large pour les sets proposes en placement manuel
        if (setCouldMatchCard(card, st as MSet, true)) for (const v of nameVariants(card.nom)) addWanted(st.id, v)
      }
    }
    const allEntries: { id: number; player_name: string; variation: string | null; set_id: number; card_number: string | null }[] = []
    const setJobs = [...wantedBySet.entries()]
    let doneJobs = 0
    const runJob = async ([sid, names]: [number, Set<string>]) => {
      const list = [...names]
      for (let i = 0; i < list.length; i += 25) {
        const batch = list.slice(i, i + 25)
        for (let from = 0; ; from += 1000) {
          const { data: page } = await supabase.from('card_set_entries')
            .select('id, player_name, variation, set_id, card_number').eq('set_id', sid).in('player_name', batch).range(from, from + 999)
          if (!page?.length) break
          allEntries.push(...page)
          if (page.length < 1000) break
        }
      }
      doneJobs++
      setSyncProgress(15 + Math.round((doneJobs / Math.max(1, setJobs.length)) * 50))
    }
    // 6 requetes en parallele
    let cursor = 0
    await Promise.all(Array.from({ length: Math.min(6, setJobs.length) }, async () => {
      while (cursor < setJobs.length) { const j = setJobs[cursor++]; await runJob(j) }
    }))
    setSyncProgress(65)

    setSyncProgress(75)

    // 5. Matching : UNE carte galerie → AU PLUS UNE entrée setlist (la plus précise)
    const matchedGalleryIdx = new Set<number>()
    const newRows: { user_id: string; entry_id: number; manually_checked: boolean }[] = []

    const rootEntries = allEntries.filter(e => setsMap.has(e.set_id))   // filtre sport
    const entriesByPlayer = new Map<string, MEntry[]>()
    for (const e of rootEntries) {
      const key = mNorm(e.player_name)
      if (!entriesByPlayer.has(key)) entriesByPlayer.set(key, [])
      entriesByPlayer.get(key)!.push(e)
    }
    const metaSets = new Map<number, MSet>(allSetsData.map(x => [x.id, x]))

    // Une carte de galerie ne valide qu'UNE entree (moteur commun lib/setMatcher.ts, memes regles que la page d'un set).
    // Les entrees deja cochees a la main sont laissees telles quelles.
    const claimed = new Set<number>()
    const suggestedByIdx = new Map<number, Suggested>()
    for (let gi = 0; gi < galleryCards.length; gi++) {
      const card = galleryCards[gi]
      const pool = (entriesByPlayer.get(mNorm(card.nom)) || []).filter(e => !manualEntryIds.has(e.id))
      if (!pool.length) {
        if ((entriesByPlayer.get(mNorm(card.nom)) || []).length) matchedGalleryIdx.add(gi)   // deja coche a la main
        continue
      }
      const best = pickEntry(candidatesForCard(card, pool, metaSets))
      if (!best) continue
      // règle souple seulement : on ne coche pas, la carte reste dans « non placées » avec une proposition à confirmer
      const bestSet = metaSets.get(best.set_id)
      if (bestSet && !matchesEntryExact(card, best, bestSet)) { suggestedByIdx.set(gi, { setId: best.set_id, setName: bestSet.name, setYear: bestSet.year, entryId: best.id, ligne: [best.variation || 'Base', best.card_number ? `#${best.card_number}` : ''].filter(Boolean).join(' ') }); continue }
      matchedGalleryIdx.add(gi)                // une carte en double compte aussi comme synchronisee
      if (claimed.has(best.id)) continue
      claimed.add(best.id)
      newRows.push({ user_id: userId, entry_id: best.id, manually_checked: false })
    }
    // Formats d'annee acceptes pour une annee de set Y (liste "non placees")
    const yearOk = (cy: string, y: number) => {
      if (!cy) return false
      const ys = String(y)
      return cy === ys || cy === `${y}-${String(y + 1).slice(2)}` || cy === `${y}-${y + 1}` || cy === `${ys.slice(2)}-${String(y + 1).slice(2)}`
    }
    setSyncProgress(88)

    // 6. Cartes galerie NON placées
    const yearMatchesSet = (cardYear: string, setYear: number | null) =>
      setYear ? yearOk((cardYear || '').trim(), setYear) : false

    const unmatched: UnmatchedCard[] = []
    for (let gi = 0; gi < galleryCards.length; gi++) {
      if (matchedGalleryIdx.has(gi)) continue
      const card = galleryCards[gi]
      const playerEntries = entriesByPlayer.get(mNorm(card.nom)) || []
      const coll = (card.collection || card.collection_tag || '').trim()
      const uw = collWords(coll)

      const bySet = new Map<number, { entryId: number; varMatch: boolean }>()
      for (const e of playerEntries) {
        const set = setsMap.get(e.set_id)
        if (!set) continue
        if (!yearMatchesSet(card.annee, set.year)) continue
        const cv = (card.variation || '').trim(), ev = (e.variation || '').trim()
        const varMatch = !cv ? !ev : !!ev && (norm(cv).includes(norm(ev)) || norm(ev).includes(norm(cv)) || words(cv).some(w => norm(ev).includes(w)))
        const prev = bySet.get(e.set_id)
        if (!prev || (varMatch && !prev.varMatch) || (!ev && !prev.varMatch)) {
          bySet.set(e.set_id, { entryId: e.id, varMatch })
        }
      }

      const candidates: SetCandidate[] = [...bySet.entries()].map(([setId, v]) => {
        const set = setsMap.get(setId)!
        return { setId, setName: set.name, setYear: set.year, entryId: v.entryId }
      })

      candidates.sort((a, b) => {
        const am = uw.some(w => norm(a.setName).includes(w)) ? 0 : 1
        const bm = uw.some(w => norm(b.setName).includes(w)) ? 0 : 1
        if (am !== bm) return am - bm
        return a.setName.localeCompare(b.setName)
      })

      unmatched.push({ ...card, candidates, suggested: suggestedByIdx.get(gi) })
    }
    unmatched.sort((a, b) => (a.suggested ? 0 : 1) - (b.suggested ? 0 : 1))   // les propositions « à confirmer » d'abord
    const dismissed = getDismissed()
    const filteredUnmatched = unmatched.filter(c => !dismissed.has(cardFingerprint(c)))
    setUnmatchedCards(filteredUnmatched)
    saveUnmatched(filteredUnmatched)

    // 7. Nettoyage des anciens auto-matches pour ce sport (évite l'accumulation)
    // On supprime tous les auto-matches (manually_checked=false) pour les entrées du sport actif
    // afin de repartir d'un état propre et éviter que plusieurs syncs s'accumulent.
    // (les entrees ne sont plus toutes chargees : on relit les validations automatiques existantes du sport, avec leur set)
    const staleIds: string[] = []
    for (let from = 0; ; from += 1000) {
      const { data: page } = await supabase.from('user_set_completion')
        .select('id, manually_checked, matched_card_key, card_set_entries(set_id)')
        .eq('user_id', userId).eq('manually_checked', false).range(from, from + 999)
      if (!page?.length) break
      for (const r of page as any[]) {
        const sid = r.card_set_entries?.set_id
        if (sid && setsMap.has(sid) && !r.matched_card_key) staleIds.push(r.id)
      }
      if (page.length < 1000) break
    }
    for (let i = 0; i < staleIds.length; i += 500) {
      await supabase.from('user_set_completion').delete().eq('user_id', userId).in('id', staleIds.slice(i, i + 500))
    }

    // 8. Insertion des nouveaux matches
    for (let i = 0; i < newRows.length; i += 500)
      await supabase.from('user_set_completion').upsert(newRows.slice(i, i + 500), { onConflict: 'user_id,entry_id', ignoreDuplicates: true })

    const syncedTotal = matchedGalleryIdx.size
    setTotalSynced(syncedTotal)
    if (userId) {
      try { localStorage.setItem(`setlist_synced_total_${activeSport}_${userId}`, String(syncedTotal)) } catch {}
    }

    setSyncProgress(100)
    setNewMatchCount(newRows.length)
    setSyncDone(true)
    setSyncing(false)
    await fetchAndCacheSets(false)
  }

  // Placer manuellement une carte non placée dans un setlist choisi
  const placeCard = async (cardIdx: number, entryId: number) => {
    if (!userId) return
    setPlacingIdx(cardIdx)
    const { error } = await supabase.from('user_set_completion')
      .upsert({ user_id: userId, entry_id: entryId, manually_checked: true }, { onConflict: 'user_id,entry_id' })
    if (!error) {
      const updated = unmatchedCards.filter((_, i) => i !== cardIdx)
      setUnmatchedCards(updated)
      saveUnmatched(updated)
      await fetchAndCacheSets(false)
    }
    setPlacingIdx(null)
  }


  // Saisons disponibles (triées desc)
  const seasons = Array.from(new Set(sets.map(s => s.year).filter(Boolean) as number[])).sort((a, b) => b - a)
  const seasonSets = sets.filter(s => s.year === activeSeason).sort((a, b) => a.name.localeCompare(b.name))

  // Navigation par décennie
  const decades = Array.from(new Set(seasons.map(y => Math.floor(y / 10) * 10))).sort((a, b) => b - a)
  const resolvedDecade = activeDecade ?? (seasons.length ? Math.floor(seasons[0] / 10) * 10 : null)
  const decadeSeasons = resolvedDecade !== null ? seasons.filter(y => Math.floor(y / 10) * 10 === resolvedDecade) : []

  const totalOwned = seasonSets.reduce((acc, s) => acc + (s.owned || 0), 0)
  const totalCards = seasonSets.reduce((acc, s) => acc + s.total_cards, 0)
  const seasonPct = totalCards > 0 ? Math.round((totalOwned / totalCards) * 100) : 0
  const totalOwnedAllSets = sets.reduce((a, s) => a + (s.owned || 0), 0)
  const setsWithCards = sets.filter(s => (s.owned || 0) > 0).length

  // totaux de base : une requête de comptage par set de la saison affichée (6 à la fois), gardés en mémoire et dans le navigateur (ils ne changent presque pas)
  const baseIds = seasonSets.map(x => x.id).join(',')
  useEffect(() => {
    if (!userId || !baseIds) return
    let off = false
    const ids = baseIds.split(',').map(Number)
    const known: Record<number, number> = {}
    for (const id of ids) { try { const v = localStorage.getItem('setlist_base_' + id); if (v !== null) known[id] = Number(v) } catch { /* stockage indisponible */ } }
    if (Object.keys(known).length) setBaseTotals(b => ({ ...known, ...b }))
    const todo = ids.filter(id => known[id] === undefined)
    ;(async () => {
      let i = 0
      await Promise.all(Array.from({ length: 6 }, async () => {
        while (!off && i < todo.length) {
          const id = todo[i++]
          const { count, error } = await supabase.from('card_set_entries').select('id', { count: 'exact', head: true }).eq('set_id', id).is('variation', null)
          if (off || error || count === null) continue
          setBaseTotals(b => ({ ...b, [id]: count }))
          try { localStorage.setItem('setlist_base_' + id, String(count)) } catch { /* stockage indisponible */ }
        }
      }))
    })()
    return () => { off = true }
  }, [baseIds, userId])

  const displayedSets = seasonSets
    .filter(s => {
      if (showOnlyOwned && !(s.owned && s.owned > 0)) return false
      if (searchSet && !s.name.toLowerCase().includes(searchSet.toLowerCase())) return false
      return true
    })
    .sort((a, b) => {
      if (sortSets === 'pct_desc') return (b.pct || 0) - (a.pct || 0) || a.name.localeCompare(b.name)
      if (sortSets === 'pct_asc') return (a.pct || 0) - (b.pct || 0) || a.name.localeCompare(b.name)
      return a.name.localeCompare(b.name)
    })

  // Ouvre la liste des cartes non placees (apres avoir retire celles deja placees a la main depuis la derniere synchro)
  const openUnplaced = async () => {
    if (userId && unmatchedCards.length > 0) {
      const { data: placed } = await supabase.from('user_set_completion').select('entry_id').eq('user_id', userId)
      if (placed?.length) {
        const placedIds = new Set(placed.map((r: any) => r.entry_id))
        const stillUnmatched = unmatchedCards.filter(c => !c.candidates?.some((cd: any) => placedIds.has(cd.entryId)))
        if (stillUnmatched.length !== unmatchedCards.length) {
          setUnmatchedCards(stillUnmatched)
          saveUnmatched(stillUnmatched)
        }
      }
    }
    setShowMissing(true)
  }

  return (
    <>
    <style>{`
      .sl-container { max-width: 1100px; margin: 0 auto; padding: 32px 20px; }
      .sl-h1 { font-size: 32px; font-weight: 900; margin-bottom: 4px; }
      .sl-header-row { display: flex; flex-direction: row; align-items: flex-start; gap: 16px; margin-bottom: 28px; }
      .sl-sport-grid { flex: 1; display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; width: 100%; }
      .sl-sport-btn { padding: 10px 8px; }
      .sl-sport-label { font-size: 14px; }
      .sl-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; flex-shrink: 0; }
      .sl-stats-box { min-width: 240px; }
      .sl-sets-grid { display: flex; flex-direction: column; gap: 6px; }
      .sl-sets-grid .sl-tile { height: auto; display: grid; grid-template-columns: 120px minmax(0, 1fr) 180px 64px 170px; grid-template-areas: "h n seg p f"; align-items: center; column-gap: 16px; padding-right: 14px; }
      .sl-sets-grid .sl-tile:hover { transform: none; background: var(--border, rgba(128,128,128,.12)); }
      .sl-sets-grid .sl-tile-b { display: contents; }
      .sl-sets-grid .sl-tile-h { grid-area: h; flex-direction: column; align-items: flex-start; gap: 2px; align-self: stretch; justify-content: center; padding: 8px 12px; }
      .sl-sets-grid .sl-tile-h span:last-child { text-align: left; max-width: 100%; }
      .sl-sets-grid .sl-tile-n { grid-area: n; font-size: 18px; padding: 8px 0; }
      .sl-sets-grid .sl-tile-seg { grid-area: seg; }
      .sl-sets-grid .sl-tile-p { grid-area: p; font-size: 28px; margin-top: 0; text-align: right; }
      .sl-sets-grid .sl-tile-p small { font-size: 13px; }
      .sl-sets-grid .sl-tile-f { grid-area: f; text-align: right; }
      .sl-tile-bs { display: block; margin-top: 3px; font: 800 11px system-ui, sans-serif; color: var(--c); }
      @media (max-width: 767px) {
        .sl-sets-grid .sl-tile { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "h h" "n p" "seg seg" "f f"; row-gap: 6px; padding: 0 0 10px; }
        .sl-sets-grid .sl-tile-h { flex-direction: row; justify-content: space-between; align-items: baseline; }
        .sl-sets-grid .sl-tile-n, .sl-sets-grid .sl-tile-seg, .sl-sets-grid .sl-tile-f { margin: 0 12px; }
        .sl-sets-grid .sl-tile-n { margin-right: 0; }
        .sl-sets-grid .sl-tile-p { margin-right: 12px; }
        .sl-sets-grid .sl-tile-f { text-align: left; }
      }
      @media (max-width: 767px) {
        .sl-container { padding: 20px 12px; }
        .sl-h1 { font-size: 24px; }
        .sl-header-row { flex-direction: column; }
        .sl-sport-grid { grid-template-columns: repeat(3, 1fr); }
        .sl-sport-btn { padding: 8px 4px; }
        .sl-sport-label { font-size: 12px; }
        .sl-actions { align-items: stretch; width: 100%; }
        .sl-stats-box { min-width: unset; }
      }
    `}</style>
    <div className="sl-container">
      <div className="sl-titlebar">
        <h1 className="sl-h1">Setlist</h1>
        <p style={{ color: '#888', fontSize: 15, marginBottom: 0 }}>{loading ? '...' : `${sets.length} ${t('setlist_collections_available')}`}</p>
      </div>

      <div className="sl-header-row">
        {/* Sélecteur de sport */}
        <div className="sl-sport-grid">
          {([ 'nba', 'euro-basketball', 'nfl', 'baseball', 'hockey', 'soccer-international', 'racing', 'wnba', 'tennis', 'wrestling', 'mma', 'pokemon', 'mtg', 'non-sport' ] as const).map(sp => {
            const accent = sp === 'nba' ? '#003DA6' : sp === 'euro-basketball' ? '#0b5fa5' : sp === 'nfl' ? '#1a5c1a' : sp === 'baseball' ? '#c0392b' : sp === 'hockey' ? '#1a3a5c' : sp === 'soccer-international' ? '#2d6a2d' : sp === 'racing' ? '#b85c00' : sp === 'wnba' ? '#e8590c' : sp === 'tennis' ? '#5a8a00' : sp === 'wrestling' ? '#7a0000' : sp === 'mma' ? '#4a0050' : sp === 'pokemon' ? '#e6b800' : sp === 'mtg' ? '#6b21a8' : '#1a1a2e'
            const label  = sp === 'nba' ? '🏀 NBA' : sp === 'euro-basketball' ? '🏀 Europe' : sp === 'nfl' ? '🏈 NFL' : sp === 'baseball' ? '⚾ Baseball' : sp === 'hockey' ? '🏒 Hockey' : sp === 'soccer-international' ? '⚽ Football' : sp === 'racing' ? '🏎️ Racing' : sp === 'wnba' ? '🏀 WNBA' : sp === 'tennis' ? '🎾 Tennis' : sp === 'wrestling' ? '🤼 Wrestling' : sp === 'mma' ? '🥊 MMA' : sp === 'pokemon' ? '🎴 Pokémon' : sp === 'mtg' ? '🧙 MTG' : '🎬 Non-Sport'
            const isActive = activeSport === sp
            return (
              <button key={sp} onClick={() => {
                if (isActive) return
                setActiveSport(sp)
                setActiveSeason(null)
                setActiveDecade(null)
                setSets([])
                setLoading(true)
                setSyncDone(false)
                setUnmatchedCards([])
                setTotalSynced(null)
                setNewMatchCount(0)
              }} className="sl-sport-btn" style={{
                borderRadius: 10, border: '2px solid',
                borderColor: isActive ? accent : (dark ? '#444' : '#e0e0e0'),
                background: isActive ? accent : (dark ? '#2a2a2a' : 'white'),
                cursor: isActive ? 'default' : 'pointer',
                transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: '100%',
              }}>
                <span className="sl-sport-label" style={{ fontWeight: 800, color: isActive ? 'white' : (dark ? '#eee' : '#111'), whiteSpace: 'nowrap' }}>
                  {label}
                </span>
              </button>
            )
          })}
        </div>

        {userId && (
          <div className="sl-bar">
            {!loading && (
              <div className="sl-bar-stats">
                <div className="sl-bar-num"><b className="da-display">{totalOwnedAllSets.toLocaleString()}</b><small>{t('setlist_cards_synced')}</small></div>
                <div className="sl-bar-num"><b className="da-display">{syncDone ? `+${newMatchCount}` : setsWithCards}</b><small>{syncDone ? t(newMatchCount !== 1 ? 'setlist_new_match_other' : 'setlist_new_match_one') : `setlist${setsWithCards !== 1 ? 's' : ''}`}</small></div>
                <div className="sl-bar-detail">
                  {completionSplit ? <span>{completionSplit.auto.toLocaleString()} par synchro · {completionSplit.manual.toLocaleString()} cochées à la main</span> : null}
                  <button type="button" className="sl-bar-link" onClick={openUnplaced}>{syncDone ? `${t('setlist_see_unplaced')} (${unmatchedCards.length})` : `${t('setlist_see_unplaced')} →`}</button>
                </div>
              </div>
            )}
            <div className="sl-bar-btns">
              <button type="button" className="sl-btn primary" onClick={syncAll} disabled={syncing}>
                {syncing ? `${t('setlist_syncing')} ${syncProgress}%` : t('setlist_sync_btn')}
              </button>
              <button type="button" className="sl-btn" onClick={() => setImportOpen(o => !o)}>{importOpen ? `✕ ${T('close')}` : `⬆ ${T('importTcdb')}`}</button>
            </div>
            {syncing && <div className="sl-bar-progress"><i style={{ width: `${syncProgress}%` }} /></div>}
            <TcdbImportPanel open={importOpen} onImported={() => loadSets()} />
          </div>
        )}
      </div>

      {/* Modal cartes galerie non placées */}
      {showMissing && createPortal(
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setShowMissing(false)}
        >
          <div
            style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 18, padding: '28px 24px', maxWidth: 620, width: '100%', maxHeight: '80vh', overflow: 'auto' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontWeight: 900, fontSize: 20, margin: 0 }}>
                {t('setlist_unplaced_title')}
              </h2>
              <button onClick={() => setShowMissing(false)} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#aaa' }}>✕</button>
            </div>
            {!syncDone && unmatchedCards.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#888', padding: '30px 0' }}>
                {t('setlist_sync_first')}
              </div>
            ) : unmatchedCards.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#2ecc71', fontWeight: 700, padding: '30px 0', fontSize: 16 }}>
                {t('setlist_all_placed')}
              </div>
            ) : (
              <>
                <p style={{ color: '#888', fontSize: 13, marginBottom: 16 }}>
                  {unmatchedCards.length} {t(unmatchedCards.length !== 1 ? 'setlist_cards_no_match' : 'setlist_card_no_match')}
                </p>
                {/* Ajout manuel d'une carte non trouvée */}
                <div style={{ marginBottom: 16 }}>
                  {!showAddManual ? (
                    <button
                      onClick={() => setShowAddManual(true)}
                      style={{ fontSize: 13, padding: '7px 14px', borderRadius: 8, border: '1.5px dashed #ccc', background: dark ? '#2a2a2a' : 'white', color: '#888', cursor: 'pointer', width: '100%' }}
                    >
                      {t('setlist_add_manual')}
                    </button>
                  ) : (
                    <div style={{ background: '#f8f8f8', borderRadius: 10, padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {(['nom', 'annee', 'marque', 'collection', 'variation'] as const).map(f => (
                          <input
                            key={f}
                            placeholder={{ nom: t('setlist_player'), annee: t('setlist_year_ex'), marque: t('setlist_brand'), collection: 'Collection', variation: 'Variation' }[f]}
                            value={manualForm[f]}
                            onChange={e => setManualForm(p => ({ ...p, [f]: e.target.value }))}
                            style={{ fontSize: 12, padding: '7px 10px', borderRadius: 7, border: '1px solid #ddd', gridColumn: f === 'nom' ? '1 / -1' : undefined }}
                          />
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          disabled={!manualForm.nom.trim()}
                          onClick={() => {
                            const card: UnmatchedCard = { nom: manualForm.nom.trim(), annee: manualForm.annee.trim(), marque: manualForm.marque.trim(), collection: manualForm.collection.trim(), collection_tag: '', variation: manualForm.variation.trim(), candidates: [] }
                            const fp = cardFingerprint(card)
                            const dismissed = getDismissed()
                            dismissed.delete(fp)
                            saveDismissed(dismissed)
                            const updated = [card, ...unmatchedCards]
                            setUnmatchedCards(updated)
                            saveUnmatched(updated)
                            setManualForm({ nom: '', annee: '', marque: '', collection: '', variation: '' })
                            setShowAddManual(false)
                          }}
                          style={{ flex: 1, fontSize: 13, padding: '8px', borderRadius: 8, border: 'none', background: manualForm.nom.trim() ? '#003DA6' : '#ccc', color: 'white', fontWeight: 700, cursor: manualForm.nom.trim() ? 'pointer' : 'default' }}
                        >
                          {t('setlist_add')}
                        </button>
                        <button onClick={() => setShowAddManual(false)} style={{ fontSize: 13, padding: '8px 12px', borderRadius: 8, border: '1px solid #ccc', background: dark ? '#2a2a2a' : 'white', cursor: 'pointer', color: '#888' }}>{t('profile_cancel')}</button>
                      </div>
                    </div>
                  )}
                </div>
                {unmatchedCards.map((card, i) => (
                  <div key={i} style={{ padding: '12px 0', borderBottom: `1px solid ${dark ? '#333' : '#f0f0f0'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 180 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: dark ? '#f0f0f0' : '#111' }}>
                        {card.nom || '—'}
                        {card.variation && <span style={{ fontWeight: 400, color: dark ? '#999' : '#888', marginLeft: 6 }}>{card.variation}</span>}
                      </div>
                      <div style={{ fontSize: 12, color: dark ? '#999' : '#aaa', marginTop: 2 }}>
                        {[card.annee, card.marque, card.collection].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    {placingIdx === i ? (
                      <span style={{ fontSize: 12, color: '#003DA6', fontWeight: 700 }}>{t('setlist_placing')}</span>
                    ) : pendingPlace?.cardIdx === i ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: dark ? '#1a2a1a' : '#f0fdf4', border: '1.5px solid #2ecc71', borderRadius: 10, padding: '10px 12px', maxWidth: 280 }}>
                        <div style={{ fontSize: 12, color: dark ? '#aaa' : '#555' }}>{t('setlist_will_be_placed_in')}</div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: dark ? '#fff' : '#111' }}>
                          {pendingPlace.setName}
                          {pendingPlace.setYear && <span style={{ fontWeight: 400, color: '#888', marginLeft: 6 }}>({pendingPlace.setYear})</span>}
                        </div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                          <Link
                            href={`/setlist/${pendingPlace.setId}`}
                            target="_blank"
                            style={{ fontSize: 11, color: '#003DA6', textDecoration: 'underline', whiteSpace: 'nowrap' }}
                          >
                            {T('seeSet')}
                          </Link>
                          <button
                            onClick={() => { placeCard(pendingPlace.cardIdx, pendingPlace.entryId); setPendingPlace(null) }}
                            style={{ fontSize: 12, fontWeight: 700, color: 'white', background: '#2ecc71', border: 'none', borderRadius: 7, padding: '5px 12px', cursor: 'pointer' }}
                          >
                            {T('confirm')}
                          </button>
                          <button
                            onClick={() => setPendingPlace(null)}
                            style={{ fontSize: 12, color: dark ? '#bbb' : '#555', background: dark ? '#333' : '#eee', border: 'none', borderRadius: 7, padding: '5px 10px', cursor: 'pointer' }}
                          >
                            Annuler
                          </button>
                        </div>
                      </div>
                    ) : card.suggested && gotoPickerIdx !== i ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: dark ? '#2a2210' : '#fffaf0', border: '1.5px solid #e0a526', borderRadius: 10, padding: '10px 12px', maxWidth: 300 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: '#c98a12' }}>{T('toConfirm')}</div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: dark ? '#fff' : '#111' }}>
                          {card.suggested.setName}
                          <span style={{ fontWeight: 400, color: '#888', marginLeft: 6 }}>{card.suggested.ligne}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                          <Link href={`/setlist/${card.suggested.setId}`} target="_blank" style={{ fontSize: 11, color: '#003DA6', textDecoration: 'underline', whiteSpace: 'nowrap' }}>{T('seeSet')}</Link>
                          <button onClick={() => placeCard(i, card.suggested!.entryId)} style={{ fontSize: 12, fontWeight: 700, color: 'white', background: '#2ecc71', border: 'none', borderRadius: 7, padding: '5px 12px', cursor: 'pointer' }}>{T('confirm')}</button>
                          <button onClick={() => { setGotoPickerIdx(i); setGotoSetId('') }} style={{ fontSize: 12, color: dark ? '#bbb' : '#555', background: dark ? '#333' : '#eee', border: 'none', borderRadius: 7, padding: '5px 10px', cursor: 'pointer' }}>{t('setlist_other')}</button>
                        </div>
                      </div>
                    ) : card.candidates && card.candidates.length > 0 && gotoPickerIdx !== i ? (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        <select
                          defaultValue=""
                          onChange={e => {
                            const v = Number(e.target.value)
                            if (v) {
                              const cand = card.candidates.find(c => c.entryId === v)
                              if (cand) setPendingPlace({ cardIdx: i, entryId: v, setName: cand.setName, setId: cand.setId, setYear: cand.setYear })
                            }
                          }}
                          style={{ fontSize: 13, padding: '7px 10px', borderRadius: 8, border: '1.5px solid #003DA6', color: '#003DA6', fontWeight: 600, background: dark ? '#1e1e1e' : 'white', cursor: 'pointer', maxWidth: 160 }}
                        >
                          <option value="">{t('setlist_place_in')} ({card.candidates.length})</option>
                          {card.candidates.map(c => (
                            <option key={c.entryId} value={c.entryId}>{c.setName}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => { setGotoPickerIdx(i); setGotoSetId('') }}
                          title={t('setlist_choose_set')}
                          style={{ fontSize: 11, padding: '5px 8px', borderRadius: 6, border: '1px solid #ccc', background: dark ? '#2a2a2a' : 'white', cursor: 'pointer', color: '#888', whiteSpace: 'nowrap' }}
                        >
                          {t('setlist_other')}
                        </button>
                        <button
                          onClick={() => dismissCard(i)}
                          title={t('setlist_mark_done')}
                          style={{ fontSize: 11, color: '#2ecc71', fontWeight: 700, background: dark ? 'rgba(46,204,113,0.12)' : '#f0fdf4', border: '1.5px solid #2ecc71', borderRadius: 6, padding: '4px 7px', cursor: 'pointer' }}
                        >
                          ✓
                        </button>
                      </div>
                    ) : gotoPickerIdx === i ? (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        <select
                          value={gotoSetId}
                          onChange={e => setGotoSetId(e.target.value)}
                          style={{ fontSize: 12, padding: '6px 8px', borderRadius: 8, border: '1.5px solid #888', maxWidth: 160 }}
                        >
                          <option value="">{t('setlist_choose_set')}</option>
                          {sets
                            .filter(s => gotoAllSets || !card.annee || String(s.year) === card.annee || `${s.year}-${String((s.year||0)+1).slice(2)}` === card.annee)
                            .sort((a, b) => (b.year || 0) - (a.year || 0) || a.name.localeCompare(b.name))
                            .map(s => <option key={s.id} value={s.id}>{s.name}</option>)
                          }
                        </select>
                        <button
                          onClick={() => { setGotoAllSets(v => !v); setGotoSetId('') }}
                          style={{ fontSize: 11, padding: '5px 7px', borderRadius: 6, border: '1px solid #ccc', background: gotoAllSets ? (dark ? '#333' : '#eee') : (dark ? '#2a2a2a' : 'white'), cursor: 'pointer', color: dark ? '#bbb' : '#666' }}
                        >
                          {gotoAllSets ? t('setlist_filtered') : t('setlist_all_sets')}
                        </button>
                        {gotoSetId && (
                          <Link href={`/setlist/${gotoSetId}`} onClick={() => setShowMissing(false)} style={{ fontSize: 12, padding: '6px 10px', borderRadius: 8, background: '#003DA6', color: 'white', fontWeight: 700, textDecoration: 'none' }}>
                            {T('view')}
                          </Link>
                        )}
                        <button onClick={() => setGotoPickerIdx(null)} style={{ fontSize: 12, padding: '6px 8px', borderRadius: 8, border: '1px solid #ccc', background: dark ? '#2a2a2a' : 'white', cursor: 'pointer', color: '#888' }}>✕</button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <button
                          onClick={() => { setGotoPickerIdx(i); setGotoSetId('') }}
                          style={{ fontSize: 11, color: dark ? '#bbb' : '#555', fontWeight: 700, background: dark ? '#333' : '#f5f5f5', border: `1.5px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 6, padding: '4px 9px', cursor: 'pointer', whiteSpace: 'nowrap' }}
                        >
                          {t('setlist_see_set')}
                        </button>
                        <button
                          onClick={() => dismissCard(i)}
                          title={t('setlist_mark_done')}
                          style={{ fontSize: 11, color: '#2ecc71', fontWeight: 700, background: '#f0fdf4', border: '1.5px solid #2ecc71', borderRadius: 6, padding: '4px 9px', cursor: 'pointer', whiteSpace: 'nowrap' }}
                        >
                          {t('setlist_done')}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>,
        document.body
      )}


      {/* Coming soon si aucune collection */}
      {!loading && sets.length === 0 && (
        <div style={{ textAlign: 'center', padding: '48px 20px', color: dark ? '#555' : '#bbb' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🚧</div>
          <div style={{ fontWeight: 800, fontSize: 18, color: dark ? '#666' : '#aaa', marginBottom: 6 }}>{T('soon')}</div>
          <div style={{ fontSize: 14 }}>{T('soonSub')}</div>
        </div>
      )}

      {/* Navigation décennie → saison */}
      {!loading && sets.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          {/* Onglets décennie */}
          <div className="sl-noscroll" style={{ display: 'flex', gap: 8, marginBottom: 14, borderBottom: `2px solid ${dark ? '#333' : '#f0f0f0'}`, paddingBottom: 0, overflowX: 'auto', overflowY: 'hidden' }}>
            {decades.map(decade => {
              const isAct = resolvedDecade === decade
              const label = `${String(decade).slice(2)}s`
              return (
                <button
                  key={decade}
                  onClick={() => {
                    setActiveDecade(decade)
                    const first = seasons.find(y => Math.floor(y / 10) * 10 === decade)
                    if (first) setActiveSeason(first)
                  }}
                  style={{
                    padding: '10px 22px', border: 'none', background: 'none', cursor: 'pointer',
                    fontWeight: 800, fontSize: 16, color: isAct ? (dark ? '#5b8fff' : '#003DA6') : '#aaa',
                    borderBottom: isAct ? '3px solid #003DA6' : '3px solid transparent',
                    marginBottom: -2, transition: 'all 0.15s',
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>

          {/* Boutons d'années dans la décennie */}
          <div className="sl-noscroll" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 8, overflowX: 'auto', overflowY: 'hidden' }}>
            {decadeSeasons.map(year => {
              const isActive = activeSeason === year
              const ssets = sets.filter(s => s.year === year)
              const sOwned = ssets.reduce((a, s) => a + (s.owned || 0), 0)
              const sTotal = ssets.reduce((a, s) => a + s.total_cards, 0)
              const sPct = sTotal > 0 ? Math.round((sOwned / sTotal) * 100) : 0
              return (
                <button key={year} onClick={() => setActiveSeason(year)} style={{
                  padding: '10px 18px', borderRadius: 12, border: '2px solid',
                  borderColor: isActive ? '#003DA6' : (dark ? '#444' : '#e0e0e0'),
                  background: isActive ? '#003DA6' : (dark ? '#2a2a2a' : 'white'),
                  cursor: 'pointer', transition: 'all 0.15s',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                  minWidth: 80,
                }}>
                  <span style={{ fontSize: 15, fontWeight: 900, color: isActive ? 'white' : (dark ? '#eee' : '#111') }}>
                    {seasonLabel(year, activeSport)}
                  </span>
                  <span style={{ fontSize: 11, color: isActive ? 'rgba(255,255,255,0.7)' : '#aaa', fontWeight: 600 }}>
                    {ssets.length} sets
                  </span>
                  {userId && sPct > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 800, color: isActive ? '#7eb8ff' : '#003DA6' }}>
                      {sPct}%
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Header de la saison active */}
      {activeSeason && !loading && (
        <div style={{ marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <span style={{ fontWeight: 900, fontSize: 20, color: dark ? '#eee' : '#111' }}>{t('setlist_season')} {seasonLabel(activeSeason, activeSport)}</span>
            <span style={{ color: '#aaa', fontSize: 14, marginLeft: 10 }}>{seasonSets.length} collections · {totalCards.toLocaleString()} {t('setlist_cards')}</span>
          </div>
          {userId && totalCards > 0 && (
            <span style={{ fontWeight: 900, fontSize: 16, color: seasonPct === 100 ? '#2ecc71' : '#003DA6' }}>{seasonPct}% {t('setlist_completed')}</span>
          )}
        </div>
      )}

      {/* Recherche + filtre rapide */}
      {!loading && seasonSets.length > 0 && (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16, alignItems: 'center' }}>
          <input
            value={searchSet}
            onChange={e => setSearchSet(e.target.value)}
            placeholder={T('searchSet')}
            style={{ flex: '1 1 200px', minWidth: 160, padding: '10px 14px', border: `1.5px solid ${searchSet ? '#003DA6' : (dark ? '#444' : '#e0e0e0')}`, borderRadius: 10, fontSize: 14, background: dark ? '#2a2a2a' : 'white', color: dark ? '#eee' : '#111', outline: 'none' }}
          />
          {userId && setsWithCards > 0 && (
            <button
              onClick={() => setShowOnlyOwned(v => !v)}
              style={{ padding: '10px 18px', borderRadius: 10, border: `1.5px solid ${showOnlyOwned ? '#003DA6' : (dark ? '#444' : '#e0e0e0')}`, background: showOnlyOwned ? '#003DA6' : (dark ? '#2a2a2a' : 'white'), color: showOnlyOwned ? 'white' : (dark ? '#bbb' : '#666'), fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              ✦ Mes sets ({setsWithCards})
            </button>
          )}
          {userId && (
            <button
              onClick={() => setSortSets(s => s === 'az' ? 'pct_desc' : s === 'pct_desc' ? 'pct_asc' : 'az')}
              style={{ padding: '10px 14px', borderRadius: 10, border: `1.5px solid ${sortSets !== 'az' ? '#003DA6' : (dark ? '#444' : '#e0e0e0')}`, background: sortSets !== 'az' ? '#003DA6' : (dark ? '#2a2a2a' : 'white'), color: sortSets !== 'az' ? 'white' : (dark ? '#bbb' : '#666'), fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              {sortSets === 'az' ? 'A→Z' : sortSets === 'pct_desc' ? '% ↓' : '% ↑'}
            </button>
          )}
          {(searchSet || showOnlyOwned) && (
            <span style={{ fontSize: 13, color: '#aaa' }}>{displayedSets.length} résultat{displayedSets.length !== 1 ? 's' : ''}</span>
          )}
        </div>
      )}

      {activeSeason && ['nba', 'nfl', 'hockey', 'baseball'].includes(activeSport) && <DraftTop sport={activeSport} year={activeSeason} />}

      {/* Liste des sets */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>{t('setlist_loading')}</div>
      ) : sets.length === 0 ? null
      : seasonSets.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>{t('setlist_no_collection')}</div>
      ) : displayedSets.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>{t('setlist_no_match_search')}</div>
      ) : (
        <div className="sl-sets-grid">
          {displayedSets.map(set => {
            // Tuile « album » : couleur selon l'avancement (gris vide, bleu, orange, vert, or a 100 %), gros pourcentage, barre en 20 blocs
            const p = set.pct || 0
            const tint = p >= 100 ? '#ffd54a' : p >= 80 ? '#3ddc97' : p >= 40 ? '#ff9d3d' : p > 0 ? '#4aa3ff' : '#6b7794'
            const missing = Math.max(0, set.total_cards - (set.owned || 0))
            return (
              <Link key={set.id} href={`/setlist/${set.id}`} style={{ textDecoration: 'none' }}>
                <div className="sl-tile" style={{ ['--c' as string]: tint }}>
                  <div className="sl-tile-h">
                    <span>{set.year ? seasonLabel(set.year, activeSport) : ''}</span>
                    <span>{userId && p >= 100 ? '★ ' + t('setlist_completed') : (set.brand || '')}</span>
                  </div>
                  <div className="sl-tile-b">
                    <div className="sl-tile-n">{set.name}</div>
                    {userId ? (
                      <>
                        <div className="sl-tile-p da-display">{p}<small>%</small></div>
                        <div className="sl-tile-seg">{Array.from({ length: 20 }, (_, i) => <i key={i} className={i < Math.round(p / 5) ? 'on' : ''} />)}</div>
                        <div className="sl-tile-f">{(set.owned || 0).toLocaleString()} / {set.total_cards.toLocaleString()} {t('setlist_owned')}{missing > 0 && p > 0 ? ` · -${missing.toLocaleString()}` : ''}
                          {baseTotals[set.id] > 0 && <span className="sl-tile-bs">Base : {(set.baseOwned || 0).toLocaleString()} / {baseTotals[set.id].toLocaleString()} · {Math.round(((set.baseOwned || 0) / baseTotals[set.id]) * 100)} %</span>}</div>
                      </>
                    ) : (
                      <div className="sl-tile-f">{set.total_cards.toLocaleString()} {t('setlist_cards')}</div>
                    )}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
      <SetlistRequest defaultSport={activeSport} />
    </div>
    </>
  )
}
