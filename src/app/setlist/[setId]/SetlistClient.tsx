'use client'
import { useEffect, useState, useRef } from 'react'
import SetlistReportDialog from '@/components/SetlistReportDialog'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { playerSlug } from '@/lib/playerSlug'
import { useTheme } from '@/lib/ThemeContext'
import { useLang } from '@/lib/LangContext'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  myCards: ['Mes cartes', 'My cards', 'Meine Karten', 'Mis cartas', 'Le mie carte'],
  close: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  searchPh: ['Rechercher un joueur ou #...', 'Search a player or #...', 'Spieler oder # suchen...', 'Buscar un jugador o #...', 'Cerca un giocatore o #...'],
  reportProblem: ['Signaler un problème sur cette carte', 'Report a problem with this card', 'Ein Problem mit dieser Karte melden', 'Informar de un problema con esta carta', 'Segnala un problema con questa carta'],
  whoTitle: ['Des membres ont cette carte à échanger', 'Members have this card for trade', 'Mitglieder haben diese Karte zum Tausch', 'Hay miembros que tienen esta carta para intercambiar', 'Alcuni membri hanno questa carta da scambiare'],
  haveItOne: ['l’a', 'has it', 'hat sie', 'la tiene', 'ce l’ha'],
  haveItMany: ['l’ont', 'have it', 'haben sie', 'la tienen', 'ce l’hanno'],
  tradeWith: ['À échanger chez', 'For trade with', 'Zum Tausch bei', 'Para intercambiar con', 'Da scambiare con'],
  wishRemove: ['Retirer de la wishlist', 'Remove from wishlist', 'Von der Wunschliste entfernen', 'Quitar de la wishlist', 'Rimuovi dalla wishlist'],
  wishAdd: ['Ajouter à la wishlist', 'Add to wishlist', 'Zur Wunschliste hinzufügen', 'Añadir a la wishlist', 'Aggiungi alla wishlist'],
})
import TagIcon from '@/components/TagIcon'

const normStr = (s: string) =>
  s?.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '') || ''

interface Entry {
  id: number
  card_number: string | null
  player_name: string
  team: string | null
  variation: string | null
  is_rc: boolean
  image_url: string | null
  owned: boolean
  manually_checked: boolean
  completion_id: string | null
}

interface VariationMeta {
  name: string
  count: number
  owned: number
  loaded: boolean
  entries: Entry[]
}

interface CardSet {
  id: number
  name: string
  year: number | null
  brand: string | null
  sport: string
  total_cards: number
}

export default function SetlistClient({ setId }: { setId: string }) {
  const { dark } = useTheme()
  const { t } = useLang()
  const T = useT()
  const [set, setSet] = useState<CardSet | null>(null)
  const [variations, setVariations] = useState<VariationMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'owned' | 'missing'>('all')
  const [filterTeam, setFilterTeam] = useState('')
  const [allTeamsDb, setAllTeamsDb] = useState<string[]>([])
  const [saving, setSaving] = useState<number | null>(null)
  const [justStampedIds, setJustStampedIds] = useState<Set<number>>(new Set())
  const [checkingAll, setCheckingAll] = useState<string | null>(null)
  const [openVariations, setOpenVariations] = useState<Set<string>>(new Set(['Base']))
  const [totalOwned, setTotalOwned] = useState(0)
  const [communityImages, setCommunityImages] = useState<Map<number, string>>(new Map())
  const [filterRc, setFilterRc] = useState(false)
  const [mySetCards, setMySetCards] = useState<{ id: string; image: string; nom: string; variation: string }[]>([])
  const [previewCard, setPreviewCard] = useState<{ image: string; nom: string; variation: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [wishlistKeys, setWishlistKeys] = useState<Map<string, string>>(new Map())
  const [addingAllWishlist, setAddingAllWishlist] = useState(false)
  const [addedAllWishlist, setAddedAllWishlist] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 600)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  const playerToImgRef = useRef<Map<string, string>>(new Map())
  const matchedCardImagesRef = useRef<Map<number, string>>(new Map())

  // 891 : on retrouve les sets de la même collection (même nom, saisons différentes), rangés par année
  useEffect(() => {
    if (!set) return
    let cancel = false
    const key = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(19|20)\d{2}(-\d{2,4})?\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()
    const mine = key(set.name)
    if (!mine) return
    const longest = mine.split(' ').sort((x, y) => y.length - x.length)[0]
    supabase.from('card_sets').select('id, name, year').eq('sport', set.sport).ilike('name', '%' + longest + '%').limit(80).then(({ data }) => {
      if (cancel) return
      const same = ((data || []) as { id: number; name: string; year: number | null }[]).filter(x => x.year && key(x.name) === mine).sort((a, b) => (a.year || 0) - (b.year || 0))
      // un seul set par année (le plus fourni pourrait être choisi ; ici le premier)
      const byYear = new Map<number, { id: number; name: string; year: number }>()
      for (const x of same) if (!byYear.has(x.year as number)) byYear.set(x.year as number, x as { id: number; name: string; year: number })
      const list = [...byYear.values()]
      const i = list.findIndex(x => x.id === set.id)
      setSeasons(i < 0 ? { prev: null, next: null } : { prev: i > 0 ? list[i - 1] : null, next: i < list.length - 1 ? list[i + 1] : null })
    })
    return () => { cancel = true }
  }, [set])

  // 877 : « Qui l'a ? » : on interroge le serveur pour les lignes manquantes des variations ouvertes (par lots, une seule fois par ligne)
  useEffect(() => {
    if (!userId || !set) return
    const todo: { id: number; player_name: string; card_number: string | null; variation: string | null }[] = []
    for (const v of variations) {
      if (!v.loaded || !openVariations.has(v.name)) continue
      for (const e of v.entries) {
        if (e.owned || whoAsked.current.has(e.id)) continue
        todo.push({ id: e.id, player_name: e.player_name, card_number: e.card_number, variation: e.variation })
        if (todo.length >= 60) break
      }
      if (todo.length >= 60) break
    }
    if (!todo.length) return
    todo.forEach(t => whoAsked.current.add(t.id))
    let cancel = false
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.access_token || cancel) return
      fetch('/api/setlist-who-has', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({ setId: set.id, setYear: set.year, setBrand: set.brand, setName: set.name, entries: todo }),
      }).then(r => (r.ok ? r.json() : [])).then((rows: { entry_id: number; count: number; members: { id: string; name: string }[] }[]) => {
        if (cancel || !rows.length) return
        setWhoHas(prev => { const n = new Map(prev); for (const r of rows) n.set(r.entry_id, { count: r.count, members: r.members }); return n })
      }).catch(() => {})
    })
    return () => { cancel = true }
  }, [variations, openVariations, userId, set])
  // 891 : saison précédente / suivante de la même collection (« 2019-20 Panini Prizm » ↔ « 2021-22 Panini Prizm »)
  const [seasons, setSeasons] = useState<{ prev: { id: number; name: string } | null; next: { id: number; name: string } | null }>({ prev: null, next: null })
  const [hiddenPhotos, setHiddenPhotos] = useState<Set<number>>(new Set())   // 948 : photos que je viens de signaler (masquées pour moi tout de suite)
  const [reportEntry, setReportEntry] = useState<{ entry: Entry; variation: string } | null>(null)   // 858 : ligne que je signale
  // 877 : pour les lignes qui me manquent, les autres membres qui ont cette carte à échanger
  const [whoHas, setWhoHas] = useState<Map<number, { count: number; members: { id: string; name: string }[] }>>(new Map())
  const [whoOpen, setWhoOpen] = useState<number | null>(null)
  const whoAsked = useRef<Set<number>>(new Set())
  // completions de l'utilisateur pour ce set : les variations ouvertes plus tard (autres que Base) doivent les retrouver
  const completedIdsRef = useRef<Set<number>>(new Set())
  const completionDetsRef = useRef<Map<number, { id: string; manually_checked: boolean; matched_card_key?: string | null }>>(new Map())
  const rootsRef = useRef<Set<number> | null>(null)   // entrees racines (une par carte) ; null = pas d'info -> tout afficher
  const [rootTotal, setRootTotal] = useState<number | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setUserId(session?.user?.id || null))
  }, [])

  useEffect(() => { loadSet() }, [setId, userId])

  const wishKey = (nom: string, collection: string, variation: string) => `${nom}|${collection}|${variation}`

  useEffect(() => {
    if (!userId) { setWishlistKeys(new Map()); return }
    supabase.from('wishlist').select('id, nom, collection, variation').eq('user_id', userId)
      .then(({ data }) => setWishlistKeys(new Map((data || []).map(w => [wishKey(w.nom, w.collection, w.variation || ''), w.id]))))
  }, [userId])

  async function toggleWishlist(entry: Entry, ev: React.MouseEvent) {
    ev.stopPropagation()
    if (!userId || !set) return
    const key = wishKey(entry.player_name, set.name, entry.variation || '')
    const existingId = wishlistKeys.get(key)

    if (existingId) {
      setWishlistKeys(prev => { const n = new Map(prev); n.delete(key); return n })
      const { error } = await supabase.from('wishlist').delete().eq('id', existingId)
      if (error) setWishlistKeys(prev => new Map(prev).set(key, existingId))
    } else {
      const { data, error } = await supabase.from('wishlist').insert({
        user_id: userId,
        nom: entry.player_name,
        annee: set.year ? String(set.year) : '',
        marque: set.brand || '',
        collection: set.name,
        variation: entry.variation || '',
        num: '',
        rc: entry.is_rc,
        auto: false,
        patch: false,
        notes: [entry.card_number ? `#${entry.card_number}` : '', entry.team || ''].filter(Boolean).join(' · '),
      }).select('id').single()
      if (!error && data) setWishlistKeys(prev => new Map(prev).set(key, data.id))
    }
  }

  // Ajoute en une fois toutes les cartes manquantes (parmi les variations
  // déjà chargées, même limitation que le bouton "Copier la liste" existant)
  // et pas déjà en wishlist, en un seul insert groupé.
  async function addAllMissingToWishlist() {
    if (!userId || !set || addingAllWishlist) return
    const toAdd = variations
      .flatMap(v => v.entries.filter(e => !e.owned))
      .filter(e => !wishlistKeys.has(wishKey(e.player_name, set.name, e.variation || '')))
    if (toAdd.length === 0) return
    setAddingAllWishlist(true)
    const rows = toAdd.map(e => ({
      user_id: userId,
      nom: e.player_name,
      annee: set.year ? String(set.year) : '',
      marque: set.brand || '',
      collection: set.name,
      variation: e.variation || '',
      num: '',
      rc: e.is_rc,
      auto: false,
      patch: false,
      notes: [e.card_number ? `#${e.card_number}` : '', e.team || ''].filter(Boolean).join(' · '),
    }))
    const { data, error } = await supabase.from('wishlist').insert(rows).select('id, nom, collection, variation')
    if (!error && data) {
      setWishlistKeys(prev => {
        const n = new Map(prev)
        for (const w of data) n.set(wishKey(w.nom, w.collection, w.variation || ''), w.id)
        return n
      })
      setAddedAllWishlist(true)
      setTimeout(() => setAddedAllWishlist(false), 2000)
    }
    setAddingAllWishlist(false)
  }

  async function loadSet() {
    setLoading(true)
    const { data: setData } = await supabase.from('card_sets').select('*').eq('id', setId).single()
    if (!setData) { setLoading(false); return }
    setSet(setData)

    // Liste des equipes du set entier (independante des variations deja
    // depliees) -- sinon le menu "Toutes les equipes" restait vide tant que
    // la section contenant des cartes n'avait pas ete ouverte manuellement.
    // RPC plutot qu'un .select('team') direct : evite le plafond PostgREST
    // de 1000 lignes (ce set a 3248 entrees) qui aurait pu tronquer la liste.
    supabase.rpc('get_set_teams', { p_set_id: parseInt(setId) })
      .then(({ data }) => {
        if (data) setAllTeamsDb(data.map((r: { team: string }) => r.team))
      })

    // Compte par variation (toutes les entrees, paralleles compris) via RPC (evite la limite max_rows)
    const roots: Set<number> | null = null
    const counts = new Map<string, number>()
    const { data: varData } = await supabase.rpc('get_set_variations', { p_set_id: parseInt(setId) })
    if (!varData) { setLoading(false); return }
    for (const row of varData) counts.set(row.variation ?? 'Base', Number(row.cnt))
    rootsRef.current = roots
    setRootTotal(null)

    let completedEntryIds = new Set<number>()
    let completionDetails = new Map<number, { id: string; manually_checked: boolean; matched_card_key?: string | null }>()

    if (userId) {
      // Charger les cartes galerie (Supabase + CSV) pour le matching
      type GalleryCard = { id?: string; nom: string; annee: string; marque: string; collection: string; collection_tag: string; variation: string; image_recto?: string | null; set_entry_id?: number | null; card_number?: string | null }
      const { data: gc } = await supabase
        .from('cartes_manuelles')
        .select('id, nom, annee, marque, collection, collection_tag, variation, image_recto, set_entry_id, card_number')
        .eq('user_id', userId)
      let galleryCards: GalleryCard[] = gc || []

      // CSV optionnel
      const { data: profileData } = await supabase.from('profiles').select('lien_csv').eq('id', userId).single()
      if (profileData?.lien_csv) {
        try {
          const r = await fetch(profileData.lien_csv + '&t=' + Date.now())
          const text = await r.text()
          galleryCards = [
            ...galleryCards,
            ...text.split(/\r?\n/).slice(4).flatMap(row => {
              const c = row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
              if (!c[0] || !c[0].includes('http')) return []
              return [{ nom: c[2]?.trim() || '', annee: c[4]?.trim() || '', marque: c[5]?.trim() || '', collection: c[6]?.trim() || '', collection_tag: '', variation: c[7]?.trim() || '', card_number: c[13]?.trim() || '', image_recto: c[0]?.trim() || undefined }]
            })
          ]
        } catch { /* CSV indisponible */ }
      }

      // Construire playerToImg côté client (évite d'envoyer les images au serveur)
      const pToImg = new Map<string, string>()
      for (const card of galleryCards) {
        if (card.image_recto && !pToImg.has(normStr(card.nom))) {
          pToImg.set(normStr(card.nom), card.image_recto)
        }
      }
      playerToImgRef.current = pToImg

      // Un seul appel API pour completions + auto-matching (images en map compacte, pas dans galleryCards)
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        try {
          const res = await fetch('/api/set-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({
              setId: parseInt(setId),
              setYear: setData.year,
              setBrand: setData.brand,
              setName: setData.name,
              galleryCards: galleryCards,
              // Fallback player→image pour les entrées cochées manuellement
              playerImages: Object.fromEntries(
                galleryCards
                  .filter(c => c.image_recto)
                  .map(c => [normStr(c.nom), c.image_recto])
                  .filter((e): e is [string, string] => Boolean(e[1]))
              ),
            }),
          })
          if (res.ok) {
            const { completedEntryIds: ids, completionDetails: dets, ownedPlayerNorms } = await res.json()
            completedEntryIds = new Set<number>(ids)
            const matchedImgs = new Map<number, string>()
            for (const [k, v] of Object.entries(dets as Record<string, { id: string; manually_checked: boolean; matched_card_key?: string | null }>)) {
              const eid = parseInt(k)
              completionDetails.set(eid, v)
              if (v.matched_card_key) matchedImgs.set(eid, v.matched_card_key)
            }
            matchedCardImagesRef.current = matchedImgs
            // "Mes cartes" depuis les norms propriétaires + galerie locale
            const ownedNorms = new Set<string>(ownedPlayerNorms as string[])
            setMySetCards(
              galleryCards
                .filter(c => c.image_recto && ownedNorms.has(normStr(c.nom)))
                .map(c => ({ id: c.id || '', image: c.image_recto!, nom: c.nom, variation: c.variation || '' }))
            )
          }
        } catch { /* si set-sync échoue, on continue sans completions */ }
      }

      setTotalOwned(roots ? [...completedEntryIds].filter(id => roots!.has(id)).length : completedEntryIds.size)
    }

    // Construire les variations meta (sans les cartes)
    const varNames = ['Base', ...Array.from(counts.keys()).filter(v => v !== 'Base').sort()]
    const varMetas: VariationMeta[] = varNames.map(name => ({
      name,
      count: counts.get(name) || 0,
      owned: 0,
      loaded: false,
      entries: [],
    }))

    setVariations(varMetas)
    setLoading(false)

    completedIdsRef.current = completedEntryIds
    completionDetsRef.current = completionDetails
    // Charge et ouvre "Base" par defaut -- sauf si ce set n'en a pas (certains
    // produits complexes repartissent TOUTES leurs cartes dans des sous-sets
    // nommes, sans "Base" litteral, ex: 2026 Topps Update Series), auquel cas
    // on ouvrait une section vide (0 cartes) sans que l'utilisateur comprenne
    // pourquoi. On choisit alors la plus grosse section a la place.
    const defaultVar = (counts.get('Base') || 0) > 0
      ? 'Base'
      : varNames.reduce((best, n) => (counts.get(n) || 0) > (counts.get(best) || 0) ? n : best, varNames[0])
    if (defaultVar !== 'Base') setOpenVariations(new Set([defaultVar]))
    loadVariation(defaultVar, varMetas, setData, completedEntryIds, completionDetails)
  }

  async function loadVariation(
    varName: string,
    currentVariations?: VariationMeta[],
    currentSet?: CardSet | null,
    completedIds?: Set<number>,
    completionDets?: Map<number, { id: string; manually_checked: boolean; matched_card_key?: string | null }>
  ) {
    const vars = currentVariations || variations
    const setInfo = currentSet || set
    const v = vars.find(v => v.name === varName)
    if (!v || v.loaded) return

    const isBase = varName === 'Base'
    const allPages: any[] = []
    const PAGE = 1000
    for (let from = 0; ; from += PAGE) {
      const q = isBase
        ? supabase.from('card_set_entries').select('id, card_number, player_name, team, variation, is_rc, image_url').eq('set_id', setId).is('variation', null).order('id').range(from, from + PAGE - 1)
        : supabase.from('card_set_entries').select('id, card_number, player_name, team, variation, is_rc, image_url').eq('set_id', setId).eq('variation', varName).order('id').range(from, from + PAGE - 1)
      const { data: page } = await q
      if (!page?.length) break
      allPages.push(...page)
      if (page.length < PAGE) break
    }
    const finalData = rootsRef.current ? allPages.filter(e => rootsRef.current!.has(e.id)) : allPages

    if (!finalData.length && !isBase) return

    const usedIds = completedIds || completedIdsRef.current
    const usedDets = completionDets || completionDetsRef.current

    const entries: Entry[] = finalData
      .sort((a, b) => {
        const na = parseInt(a.card_number || '9999')
        const nb = parseInt(b.card_number || '9999')
        return na - nb
      })
      .map(e => {
        const det = usedDets.get(e.id)
        return {
          ...e,
          image_url: e.image_url || null,
          owned: usedIds.has(e.id),
          manually_checked: det?.manually_checked || false,
          completion_id: det?.id || null,
        }
      })

    const ownedCount = entries.filter(e => e.owned).length

    // 859 : une ligne sans image dont j'ai relié ma carte prend ma photo pour tout le monde (le serveur ne lit que mes cartes, jamais les privées)
    if (matchedCardImagesRef.current.size > 0 && entries.some(e => e.owned && !e.image_url && matchedCardImagesRef.current.has(e.id))) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!session?.access_token) return
        fetch('/api/setlist-images/contribute', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ setId: parseInt(setId) }) }).catch(() => {})
      })
    }

    // Charger les images communauté via API JS uniquement pour les entrées sans image côté site
    const entryIds = finalData.filter((e: any) => !e.image_url).map((e: any) => e.id)
    if (entryIds.length > 0 && setInfo) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!session?.access_token) return
        fetch('/api/setlist-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
          body: JSON.stringify({
            setId: parseInt(setId),
            setYear: setInfo.year,
            setBrand: setInfo.brand,
            setName: setInfo.name,
            entryIds,
          }),
        })
          .then(r => r.ok ? r.json() : [])
          .then((imgRows: { entry_id: number; image_url: string }[]) => {
            if (imgRows.length > 0) {
              setCommunityImages(prev => {
                const next = new Map(prev)
                for (const row of imgRows) next.set(row.entry_id, row.image_url)
                return next
              })
            }
          })
          .catch(() => {})
      })
    }

    setVariations(prev => prev.map(v =>
      v.name === varName ? { ...v, loaded: true, entries, owned: ownedCount } : v
    ))
  }

  async function checkAllVariation(varName: string, ev: React.MouseEvent) {
    ev.stopPropagation()
    if (!userId) return
    setCheckingAll(varName)

    const isBase = varName === 'Base'
    const allEntryIds: number[] = []
    const PAGE = 1000
    for (let from = 0; ; from += PAGE) {
      const q = isBase
        ? supabase.from('card_set_entries').select('id').eq('set_id', setId).is('variation', null).order('id').range(from, from + PAGE - 1)
        : supabase.from('card_set_entries').select('id').eq('set_id', setId).eq('variation', varName).order('id').range(from, from + PAGE - 1)
      const { data: page } = await q
      if (!page?.length) break
      allEntryIds.push(...(page as any[]).map(e => e.id).filter((id: number) => !rootsRef.current || rootsRef.current.has(id)))
      if (page.length < PAGE) break
    }

    if (!allEntryIds.length) { setCheckingAll(null); return }

    const existingCompletions: { id: string; entry_id: number }[] = []
    for (let i = 0; i < allEntryIds.length; i += 500) {
      const { data } = await supabase.from('user_set_completion')
        .select('id, entry_id').eq('user_id', userId).in('entry_id', allEntryIds.slice(i, i + 500))
      if (data) existingCompletions.push(...(data as any[]))
    }

    const ownedSet = new Set(existingCompletions.map(c => c.entry_id))
    const allOwned = allEntryIds.every(id => ownedSet.has(id))

    if (allOwned) {
      const completionIds = existingCompletions.map(c => c.id)
      for (let i = 0; i < completionIds.length; i += 500)
        await supabase.from('user_set_completion').delete().in('id', completionIds.slice(i, i + 500))
      setTotalOwned(p => p - existingCompletions.length)
      setVariations(prev => prev.map(v =>
        v.name === varName ? { ...v, owned: 0, entries: v.entries.map(e => ({ ...e, owned: false, completion_id: null })) } : v
      ))
    } else {
      const missingIds = allEntryIds.filter(id => !ownedSet.has(id))
      const rows = missingIds.map(id => ({ user_id: userId, entry_id: id, manually_checked: true }))
      const newCompletions: { id: string; entry_id: number }[] = []
      for (let i = 0; i < rows.length; i += 500) {
        const { data } = await supabase.from('user_set_completion')
          .upsert(rows.slice(i, i + 500), { onConflict: 'user_id,entry_id' }).select('id, entry_id')
        if (data) newCompletions.push(...(data as any[]))
      }
      const newIds = new Map(newCompletions.map(c => [c.entry_id, c.id]))
      setTotalOwned(p => p + missingIds.length)
      setVariations(prev => prev.map(v =>
        v.name === varName ? {
          ...v, owned: allEntryIds.length,
          entries: v.entries.map(e => ({ ...e, owned: true, manually_checked: true, completion_id: newIds.get(e.id) || e.completion_id }))
        } : v
      ))
    }
    setCheckingAll(null)
  }

  async function toggleVariation(varName: string) {
    const isOpen = openVariations.has(varName)
    setOpenVariations(prev => {
      const next = new Set(prev)
      isOpen ? next.delete(varName) : next.add(varName)
      return next
    })
    if (!isOpen) {
      const v = variations.find(v => v.name === varName)
      if (v && !v.loaded) loadVariation(varName)
    }
  }

  async function toggleOwned(entry: Entry, varName: string) {
    if (!userId) return
    setSaving(entry.id)

    if (entry.owned && entry.completion_id) {
      await supabase.from('user_set_completion').delete().eq('id', entry.completion_id)
      setVariations(prev => prev.map(v =>
        v.name === varName ? {
          ...v,
          owned: v.owned - 1,
          entries: v.entries.map(e => e.id === entry.id ? { ...e, owned: false, completion_id: null } : e)
        } : v
      ))
      setTotalOwned(p => p - 1)
    } else {
      // upsert plutôt qu'insert : une ligne peut déjà exister (posée par un
      // auto-sync en arrière-plan juste avant ce clic) — un insert échouait
      // alors silencieusement (contrainte unique user_id+entry_id, erreur
      // jamais vérifiée), laissant completion_id à null en état local alors
      // que la case affichait "coché", la rendant impossible à décocher tant
      // que la page n'était pas rechargée.
      const { data } = await supabase.from('user_set_completion')
        .upsert({ user_id: userId, entry_id: entry.id, manually_checked: true }, { onConflict: 'user_id,entry_id' })
        .select('id').single()
      setVariations(prev => prev.map(v =>
        v.name === varName ? {
          ...v,
          owned: v.owned + 1,
          entries: v.entries.map(e => e.id === entry.id ? { ...e, owned: true, manually_checked: true, completion_id: data?.id || null } : e)
        } : v
      ))
      setTotalOwned(p => p + 1)
      setJustStampedIds(prev => new Set(prev).add(entry.id))
      setTimeout(() => setJustStampedIds(prev => { const n = new Set(prev); n.delete(entry.id); return n }), 400)
    }
    setSaving(null)
  }

  const pct = (rootTotal ?? set?.total_cards) ? Math.round((totalOwned / (rootTotal ?? set!.total_cards)) * 100) : 0

  // Équipes disponibles : liste venue de la DB (toutTeams), pas seulement des
  // variations deja chargees -- avant, si "Base" (chargee en premier) n'avait
  // aucune carte pour ce set (ex: 2026 Topps Update Series), le menu restait
  // vide tant qu'aucune autre section n'avait ete depliee manuellement.
  const allTeams = allTeamsDb.length > 0
    ? allTeamsDb
    : Array.from(new Set(
        variations.flatMap(v => v.entries.map(e => e.team)).filter(Boolean) as string[]
      )).sort()

  if (loading) return <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>{t('setlistdetail_loading')}</div>
  if (!set) return <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>{t('setlistdetail_not_found')}</div>

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 20px' }}>
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <Link href="/setlist" style={{ color: '#003DA6', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
          ← {t('setlistdetail_setlist_label')} {set.sport === 'nba' ? 'NBA' : set.sport === 'euro-basketball' ? 'Basketball Europe' : set.sport === 'nfl' ? 'NFL' : set.sport === 'baseball' ? 'Baseball' : set.sport === 'hockey' ? 'Hockey' : set.sport === 'pokemon' ? 'Pokémon' : 'MTG'}
        </Link>
        <Link href={`/setlist/${setId}/print`} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#666', fontWeight: 700, fontSize: 13, textDecoration: 'none', border: `1.5px solid ${dark ? '#444' : '#e0e0e0'}`, borderRadius: 8, padding: '7px 12px' }}>
          🖨️ {t('setlistdetail_print_link')}
        </Link>
      </div>

      {/* Header */}
      <div style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 16, padding: '24px 28px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', marginBottom: 24 }}>
        {(seasons.prev || seasons.next) && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            {seasons.prev && <Link href={'/setlist/' + seasons.prev.id} prefetch={false} style={{ fontSize: 12, fontWeight: 700, color: '#003DA6', textDecoration: 'none', border: '1.5px solid ' + (dark ? '#444' : '#cdd7f0'), borderRadius: 8, padding: '3px 10px' }}>← {seasons.prev.name}</Link>}
            {seasons.next && <Link href={'/setlist/' + seasons.next.id} prefetch={false} style={{ fontSize: 12, fontWeight: 700, color: '#003DA6', textDecoration: 'none', border: '1.5px solid ' + (dark ? '#444' : '#cdd7f0'), borderRadius: 8, padding: '3px 10px' }}>{seasons.next.name} →</Link>}
          </div>
        )}
        <h1 style={{ fontWeight: 900, fontSize: 26, marginBottom: 8 }}>{set.name}</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: userId ? 16 : 0 }}>
          {set.year && <span style={{ fontSize: 13, color: '#888', fontWeight: 700 }}>{set.year}</span>}
          {set.brand && <span style={{ fontSize: 13, color: '#003DA6', fontWeight: 700, background: '#f0f4ff', borderRadius: 6, padding: '2px 8px' }}>{set.brand}</span>}
          <span style={{ fontSize: 13, color: '#aaa' }}>{(rootTotal ?? set.total_cards).toLocaleString()} {t('setlistdetail_cards')} · {variations.length} {t('setlistdetail_variations')}</span>
        </div>
        {userId ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: dark ? '#eee' : '#333' }}>{totalOwned} / {(rootTotal ?? set.total_cards).toLocaleString()} {t('setlistdetail_owned')}</span>
              <span style={{ fontSize: 20, fontWeight: 900, color: pct === 100 ? '#2ecc71' : '#003DA6' }}>{pct}%</span>
            </div>
            <div style={{ height: 10, borderRadius: 5, background: dark ? '#333' : '#f0f0f0', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: pct === 100 ? '#2ecc71' : 'linear-gradient(90deg, #003DA6, #0057D9)', borderRadius: 5, transition: 'width 0.4s' }} />
            </div>
            {pct === 100 && (
              <div className="set-complete-stamp" style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 14,
                background: 'linear-gradient(135deg, #ffd700, #f39c12)', color: '#3d2800',
                fontWeight: 900, fontSize: 12, padding: '6px 14px', borderRadius: 20,
                boxShadow: '0 4px 16px rgba(243,156,18,0.4)', letterSpacing: 0.3,
              }}>
                🏆 {t('setlistdetail_complete')}
              </div>
            )}
          </div>
        ) : (
          <div style={{ fontSize: 13, color: '#888' }}>
            <Link href="/connexion" style={{ color: '#003DA6', fontWeight: 700 }}>{t('setlistdetail_login')}</Link> {t('setlistdetail_login_to_track')}
          </div>
        )}
      </div>

      {/* Mes cartes dans ce set */}
      {userId && mySetCards.length > 0 && (
        <div style={{ background: dark ? '#111d33' : '#f0f4ff', borderRadius: 14, padding: '16px 20px', marginBottom: 24 }}>
          <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 12, color: dark ? '#7aabf7' : '#003DA6', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            🃏 {T('myCards')} · {mySetCards.length}
          </div>
          <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
            {mySetCards.map((card, i) => (
              <div key={i} onClick={() => setPreviewCard(card)} style={{ flexShrink: 0, cursor: 'pointer', width: 64, textAlign: 'center' }}>
                <img src={card.image} alt={card.nom}
                  style={{ width: 64, height: 90, objectFit: 'cover', borderRadius: 8, display: 'block', boxShadow: '0 3px 10px rgba(0,0,0,0.25)', transition: 'transform 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.07) translateY(-2px)')}
                  onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
                />
                <div style={{ fontSize: 10, fontWeight: 700, marginTop: 5, color: dark ? '#eee' : '#111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {card.nom.split(' ').pop()}
                </div>
                {card.variation && (
                  <div style={{ fontSize: 9, color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.variation}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal preview carte galerie — portal pour échapper au stacking context */}
      {previewCard && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setPreviewCard(null)}>
          <div style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 22, padding: '28px 24px', maxWidth: 320, width: '100%', textAlign: 'center', boxShadow: '0 16px 48px rgba(0,0,0,0.4)' }}
            onClick={e => e.stopPropagation()}>
            <img src={previewCard.image} alt={previewCard.nom}
              style={{ width: '72%', borderRadius: 14, boxShadow: '0 6px 24px rgba(0,0,0,0.3)', display: 'block', margin: '0 auto 18px' }} />
            <div style={{ fontWeight: 900, fontSize: 20, color: dark ? '#eee' : '#111', marginBottom: 4 }}>{previewCard.nom}</div>
            {previewCard.variation && (
              <div style={{ fontSize: 13, color: '#888', marginBottom: 16 }}>{previewCard.variation}</div>
            )}
            <button onClick={() => setPreviewCard(null)}
              style={{ padding: '10px 24px', borderRadius: 10, border: `1.5px solid ${dark ? '#444' : '#ddd'}`, background: 'none', color: dark ? '#ccc' : '#666', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>
              {T('close')}
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* Filtres */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={T('searchPh')}
          style={{ flex: '1 1 200px', minWidth: 160, padding: '10px 14px', border: `1.5px solid ${search ? '#003DA6' : (dark ? '#444' : '#e0e0e0')}`, borderRadius: 8, fontSize: 14, outline: 'none', background: dark ? '#2a2a2a' : 'white', color: dark ? '#eee' : '#111' }} />
        <select value={filterTeam} onChange={e => setFilterTeam(e.target.value)}
          style={{ padding: '10px 14px', border: `1.5px solid ${filterTeam ? '#003DA6' : (dark ? '#444' : '#e0e0e0')}`, borderRadius: 8, fontSize: 13, background: dark ? '#2a2a2a' : 'white', cursor: 'pointer', fontWeight: filterTeam ? 700 : 400, color: filterTeam ? '#003DA6' : (dark ? '#bbb' : '#666'), minWidth: 160 }}>
          <option value="">{t('setlistdetail_all_teams')}</option>
          {allTeams.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        {userId && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {(['all', 'owned', 'missing'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                style={{ padding: '10px 16px', border: '1.5px solid', borderColor: filter === f ? '#003DA6' : (dark ? '#444' : '#e0e0e0'), borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', background: filter === f ? '#003DA6' : (dark ? '#2a2a2a' : 'white'), color: filter === f ? 'white' : (dark ? '#eee' : '#333') }}>
                {f === 'all' ? t('setlistdetail_filter_all') : f === 'owned' ? t('setlistdetail_filter_owned') : t('setlistdetail_filter_missing')}
              </button>
            ))}
          </div>
        )}
        <button onClick={() => setFilterRc(v => !v)}
          style={{ padding: '10px 16px', border: `1.5px solid ${filterRc ? '#F97316' : (dark ? '#444' : '#e0e0e0')}`, borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', background: filterRc ? '#F97316' : (dark ? '#2a2a2a' : 'white'), color: filterRc ? 'white' : (dark ? '#eee' : '#333'), whiteSpace: 'nowrap' }}>
          RC
        </button>
        {userId && filter === 'missing' && (
          <button onClick={() => {
            const missing = variations.flatMap(v => v.entries.filter(e => !e.owned)).map(e => `#${e.card_number || '?'} ${e.player_name}${e.team ? ` (${e.team})` : ''}`)
            navigator.clipboard.writeText(missing.join('\n')).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })
          }}
            style={{ padding: '10px 16px', border: `1.5px solid ${copied ? '#2ecc71' : (dark ? '#444' : '#e0e0e0')}`, borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', background: copied ? '#2ecc71' : (dark ? '#2a2a2a' : 'white'), color: copied ? 'white' : (dark ? '#eee' : '#333'), whiteSpace: 'nowrap' }}>
            {copied ? t('setlistdetail_copied') : t('setlistdetail_copy_list')}
          </button>
        )}
        {userId && filter === 'missing' && (
          <button onClick={addAllMissingToWishlist} disabled={addingAllWishlist}
            style={{ padding: '10px 16px', border: `1.5px solid ${addedAllWishlist ? '#2ecc71' : '#f39c12'}`, borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: addingAllWishlist ? 'default' : 'pointer', background: addedAllWishlist ? '#2ecc71' : '#f39c12', color: 'white', whiteSpace: 'nowrap', opacity: addingAllWishlist ? 0.6 : 1 }}>
            {addingAllWishlist ? '…' : addedAllWishlist ? t('setlistdetail_wishlist_added') : t('setlistdetail_add_all_wishlist')}
          </button>
        )}
      </div>

      {/* Variations */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {variations.map(variation => {
          const isOpen = openVariations.has(variation.name)
          const varPct = variation.count ? Math.round((variation.owned / variation.count) * 100) : 0

          const displayEntries = variation.loaded
            ? variation.entries.filter(e => {
                if (search && !e.player_name.toLowerCase().includes(search.toLowerCase()) && !(e.card_number || '').toLowerCase().includes(search.toLowerCase())) return false
                if (filterTeam && e.team !== filterTeam) return false
                if (filter === 'owned' && !e.owned) return false
                if (filter === 'missing' && e.owned) return false
                if (filterRc && !e.is_rc) return false
                return true
              })
            : []

          if ((filter !== 'all' || search || filterTeam) && variation.loaded && displayEntries.length === 0) return null

          return (
            <div key={variation.name} style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', border: `1px solid ${dark ? '#2a2a2a' : '#f0f0f0'}` }}>
              <div onClick={() => toggleVariation(variation.name)}
                style={{ width: '100%', display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'center', gap: isMobile ? 8 : 12, padding: '13px 18px', cursor: 'pointer', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color: dark ? '#eee' : '#111', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: isMobile ? 'nowrap' : 'normal' }}>{variation.name}</span>
                  {!isMobile && <span style={{ fontSize: 12, color: '#aaa', whiteSpace: 'nowrap' }}>{variation.count} {t('setlistdetail_cards')}</span>}
                  <span style={{ fontSize: 11, color: '#ccc', marginLeft: isMobile ? 0 : 4, flexShrink: 0 }}>{isOpen ? '▲' : '▼'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 10 : 12 }}>
                  {isMobile && <span style={{ fontSize: 12, color: '#aaa', whiteSpace: 'nowrap' }}>{variation.count} {t('setlistdetail_cards')}</span>}
                  {userId && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: isMobile ? 1 : undefined, minWidth: isMobile ? 0 : 130 }}>
                      <div style={{ flex: 1, height: 5, borderRadius: 3, background: dark ? '#333' : '#f0f0f0', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${varPct}%`, background: varPct === 100 ? '#2ecc71' : 'linear-gradient(90deg, #003DA6, #0057D9)', borderRadius: 3 }} />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 700, color: varPct === 100 ? '#2ecc71' : '#003DA6', minWidth: 52, textAlign: 'right', flexShrink: 0, whiteSpace: 'nowrap' }}>{variation.owned}/{variation.count}</span>
                    </div>
                  )}
                  {userId && (
                    <button
                      onClick={ev => checkAllVariation(variation.name, ev)}
                      disabled={checkingAll === variation.name}
                      title={varPct === 100 ? t('setlistdetail_uncheck_all') : t('setlistdetail_check_all')}
                      style={{ fontSize: 11, fontWeight: 800, padding: '4px 9px', borderRadius: 6, border: '1.5px solid', borderColor: varPct === 100 ? '#2ecc71' : '#003DA6', background: dark ? '#1e1e1e' : 'white', color: varPct === 100 ? '#2ecc71' : '#003DA6', cursor: checkingAll === variation.name ? 'default' : 'pointer', whiteSpace: 'nowrap', opacity: checkingAll === variation.name ? 0.5 : 1, flexShrink: 0 }}
                    >
                      {checkingAll === variation.name ? '…' : varPct === 100 ? t('setlistdetail_uncheck_all_short') : t('setlistdetail_check_all_short')}
                    </button>
                  )}
                </div>
              </div>

              {isOpen && (
                <div style={{ borderTop: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}` }}>
                  {!variation.loaded ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#aaa', fontSize: 13 }}>Chargement...</div>
                  ) : (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '44px 36px 1fr 36px 36px' : '52px 44px 1fr 140px 36px 36px', padding: '8px 18px', background: dark ? '#252525' : '#fafafa', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: '#bbb', letterSpacing: '0.5px' }}>
                        <span>#</span><span></span><span>{t('setlistdetail_player')}</span>{!isMobile && <span>{t('setlistdetail_team')}</span>}<span></span><span></span>
                      </div>
                      {displayEntries.length === 0 ? (
                        <div style={{ padding: '20px', textAlign: 'center', color: '#ccc', fontSize: 13 }}>{t('setlistdetail_no_cards')}</div>
                      ) : displayEntries.map(entry => {
                        // Priorité : carte choisie explicitement → image site → fallback API
                        const communityImg = matchedCardImagesRef.current.get(entry.id) || (hiddenPhotos.has(entry.id) ? undefined : (entry.image_url || communityImages.get(entry.id)))
                        const inWishlist = set ? wishlistKeys.has(wishKey(entry.player_name, set.name, entry.variation || '')) : false
                        return (
                        <div key={entry.id}
                          style={{ display: 'grid', gridTemplateColumns: isMobile ? '44px 36px 1fr 36px 36px' : '52px 44px 1fr 140px 36px 36px', padding: isMobile ? '6px 12px' : '6px 18px', borderTop: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}`, background: entry.owned ? (dark ? '#0d2e1a' : '#f5fff7') : (dark ? '#1e1e1e' : 'white'), alignItems: 'center', minHeight: 50 }}>
                          <span style={{ fontSize: 12, color: '#bbb', fontWeight: 700 }}>{entry.card_number || '—'}</span>
                          <div style={{ width: 36, height: 50, flexShrink: 0 }}>
                            {communityImg ? (
                              <img src={communityImg} alt="" onClick={ev => { ev.stopPropagation(); setPreviewCard({ image: communityImg, nom: entry.player_name, variation: entry.variation || '' }) }}
                                style={{ width: 36, height: 50, objectFit: 'cover', borderRadius: 3, display: 'block', boxShadow: '0 1px 4px rgba(0,0,0,0.18)', cursor: 'zoom-in' }} />
                            ) : (
                              <div title={t('setlistdetail_not_on_site')} style={{ width: 36, height: 50, background: dark ? '#2a2a2a' : '#f0f0f0', border: `1px dashed ${dark ? '#444' : '#d8d8d8'}`, borderRadius: 3 }} />
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
                            <Link href={`/joueur/${playerSlug(entry.player_name)}`} prefetch={false} style={{ fontSize: 14, fontWeight: entry.owned ? 700 : 400, color: entry.owned ? (dark ? '#eee' : '#111') : (dark ? '#999' : '#444'), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textDecoration: 'none' }} onClick={e => e.stopPropagation()}>{entry.player_name}</Link>
                            {entry.is_rc && <TagIcon kind="rc" h={20} />}
                            {entry.manually_checked && <span style={{ fontSize: 10, color: '#2ecc71', fontWeight: 700, flexShrink: 0 }}>✓</span>}
                            <button type="button" onClick={ev => { ev.stopPropagation(); setReportEntry({ entry, variation: variation.name }) }} title={T('reportProblem')} aria-label={T('reportProblem')}
                              style={{ background: 'none', border: 0, padding: '2px 4px', cursor: 'pointer', fontSize: 13, opacity: .35, flexShrink: 0, color: 'inherit' }}>⚑</button>
                            {!entry.owned && whoHas.get(entry.id) && (
                              <span style={{ position: 'relative', flexShrink: 0 }}>
                                <button type="button" onClick={ev => { ev.stopPropagation(); setWhoOpen(whoOpen === entry.id ? null : entry.id) }} title={T('whoTitle')}
                                  style={{ border: '1px solid #1e9e57', background: 'rgba(30,158,87,.12)', color: '#1e9e57', borderRadius: 10, padding: '1px 7px', fontSize: 11, fontWeight: 800, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                  👥 {whoHas.get(entry.id)!.count} {T(whoHas.get(entry.id)!.count > 1 ? 'haveItMany' : 'haveItOne')}
                                </button>
                                {whoOpen === entry.id && (
                                  <div onClick={ev => ev.stopPropagation()} style={{ position: 'absolute', zIndex: 30, top: '100%', left: 0, marginTop: 4, minWidth: 190, background: dark ? '#1a1a1a' : '#fff', border: '1px solid ' + (dark ? '#333' : '#ddd'), boxShadow: '0 8px 24px rgba(0,0,0,.25)', padding: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: '#888', padding: '2px 6px' }}>{T('tradeWith')}</div>
                                    {whoHas.get(entry.id)!.members.map(m => (
                                      <Link key={m.id} href={'/galerie/' + m.id + '?q=' + encodeURIComponent(entry.player_name)} prefetch={false} style={{ fontSize: 13, fontWeight: 700, padding: '5px 6px', textDecoration: 'none', color: dark ? '#eee' : '#111' }}>{m.name} →</Link>
                                    ))}
                                  </div>
                                )}
                              </span>
                            )}
                          </div>
                          {!isMobile && <span style={{ fontSize: 12, color: '#999', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.team || '—'}</span>}
                          {userId ? (
                            <button onClick={ev => toggleWishlist(entry, ev)}
                              title={inWishlist ? T('wishRemove') : T('wishAdd')}
                              style={{ width: 34, height: 34, borderRadius: '50%', border: '2px solid', borderColor: inWishlist ? '#f39c12' : (dark ? '#444' : '#ddd'), background: inWishlist ? '#f39c12' : (dark ? '#2a2a2a' : 'white'), cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill={inWishlist ? 'white' : 'none'} stroke={inWishlist ? 'white' : '#ccc'} strokeWidth="2" strokeLinejoin="round">
                                <path d="M12 2.5l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.9-6.2 3.9 1.6-7-5.4-4.8 7.1-.7z" />
                              </svg>
                            </button>
                          ) : <span />}
                          {userId ? (
                            <button onClick={() => toggleOwned(entry, variation.name)} disabled={saving === entry.id}
                              className={justStampedIds.has(entry.id) ? 'setlist-stamp' : undefined}
                              style={{ width: 34, height: 34, borderRadius: '50%', border: '2px solid', borderColor: entry.owned ? '#2ecc71' : (dark ? '#444' : '#ddd'), background: entry.owned ? '#2ecc71' : (dark ? '#2a2a2a' : 'white'), color: entry.owned ? 'white' : '#ccc', fontWeight: 900, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: saving === entry.id ? 0.5 : 1 }}>
                              ✓
                            </button>
                          ) : <span />}
                        </div>
                        )
                      })}
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {reportEntry && set && <SetlistReportDialog setId={setId} setName={set.name} variation={reportEntry.variation} entry={reportEntry.entry} imageUrl={matchedCardImagesRef.current.has(reportEntry.entry.id) ? undefined : (reportEntry.entry.image_url || communityImages.get(reportEntry.entry.id) || undefined)} onPhotoReported={id => setHiddenPhotos(p => new Set(p).add(id))} onClose={() => setReportEntry(null)} />}
      <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 12, color: '#aaa' }}>
        {(rootTotal ?? set.total_cards).toLocaleString()} cartes · {variations.length} variations
      </div>
    </div>
  )
}
