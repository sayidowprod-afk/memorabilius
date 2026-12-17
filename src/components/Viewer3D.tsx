'use client'
import LikeFace from '@/components/LikeFace'
import { setPlayerEntries } from '@/lib/setPlayerEntries'
import { useRef, useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useLang } from '@/lib/LangContext'
import ConfirmDeleteCard from '@/components/ConfirmDeleteCard'
import { playerSlug, cardSlug, normalizeName } from '@/lib/playerSlug'
import { SPORTS_TEAMS } from '@/lib/sportsTeams'
import { teamPalette } from '@/lib/teamColors'
import { useTheme } from '@/lib/ThemeContext'
import CardVideoExport from '@/components/CardVideoExport'
import CardPhotoExport from '@/components/CardPhotoExport'
import CardValueModule from '@/components/CardValueModule'
import SameCardCollectors from '@/components/SameCardCollectors'
import CollectionTagSelect from '@/components/CollectionTagSelect'
import CollectionMultiSelect from '@/components/CollectionMultiSelect'
import BookletViewer from '@/components/BookletViewer'
import ShareButton from '@/components/ShareButton'
import { getFormat } from '@/lib/cardFormats'
import { supabase } from '@/lib/supabase'
import { getCsvCardSharePath } from '@/lib/csvCardShortLink'
import TagIcon from '@/components/TagIcon'
import LoupeOverlay from '@/components/LoupeOverlay'
import MarketplacePriceField from '@/components/MarketplacePriceField'
import TcgInfoBlock from '@/components/TcgInfoBlock'
import ParallelsPanel from '@/components/ParallelsPanel'
import PlacementHelp from '@/components/PlacementHelp'
import { fmtPrice } from '@/lib/marketplace'
import { candidatesForCard, type MSet, type MEntry, type MCard } from '@/lib/setMatcher'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  proposeTrade: ['🔄 Proposer un échange', '🔄 Propose a trade', '🔄 Tausch vorschlagen', '🔄 Proponer un intercambio', '🔄 Proponi uno scambio'],
  erreurDb: ['Erreur DB: {v0}', 'DB error: {v0}', 'DB-Fehler: {v0}', 'Error de BD: {v0}', 'Errore DB: {v0}'],
  erreurLaSauvegardeA: ['Erreur: la sauvegarde a échoué (permissions?). Vérifie ta connexion.', 'Error: the save failed (permissions?). Check your connection.', 'Fehler: Das Speichern ist fehlgeschlagen (Berechtigungen?). Prüfe deine Verbindung.', 'Error: falló el guardado (¿permisos?). Comprueba tu conexión.', 'Errore: salvataggio non riuscito (permessi?). Controlla la connessione.'],
  fermerCetteCarte: ['Fermer cette Carte', 'Close this card', 'Diese Karte schließen', 'Cerrar esta carta', 'Chiudi questa carta'],
  cartePrecedente: ['Carte précédente', 'Previous card', 'Vorherige Karte', 'Carta anterior', 'Carta precedente'],
  carteSuivante: ['Carte suivante', 'Next card', 'Nächste Karte', 'Carta siguiente', 'Carta successiva'],
  carteSeule: ['🃏 Carte seule', '🃏 Single card', '🃏 Einzelne Karte', '🃏 Carta suelta', '🃏 Carta singola'],
  glisserScrollPourZoomer: ['Glisser · Scroll pour zoomer · Double-clic pour reset', 'Drag · Scroll to zoom · Double-click to reset', 'Ziehen · Scrollen zum Zoomen · Doppelklick zum Zurücksetzen', 'Arrastrar · Rueda para hacer zoom · Doble clic para restablecer', 'Trascina · Scorri per zoomare · Doppio clic per reimpostare'],
  annee: ['Année', 'Year', 'Jahr', 'Año', 'Anno'],
  numerotation: ['Numérotation', 'Numbering', 'Nummerierung', 'Numeración', 'Numerazione'],
  signePar: ['✍️ Signé par', '✍️ Signed by', '✍️ Signiert von', '✍️ Firmada por', '✍️ Firmata da'],
  noteDuCollectionneur: ['📝 Note du collectionneur', '📝 Collector’s note', '📝 Notiz des Sammlers', '📝 Nota del coleccionista', '📝 Nota del collezionista'],
  mesCollections: ['Mes collections', 'My collections', 'Meine Sammlungen', 'Mis colecciones', 'Le mie collezioni'],
  placerDansUnSet: ['+ Placer dans un set', '+ Place in a set', '+ In ein Set einordnen', '+ Colocar en un set', '+ Inserisci in un set'],
  nomDuSet: ['Nom du set…', 'Set name…', 'Set-Name…', 'Nombre del set…', 'Nome del set…'],
  tapePourChercherTous: ['↑ tape pour chercher tous les sets', '↑ type to search all sets', '↑ tippen, um alle Sets zu durchsuchen', '↑ escribe para buscar todos los sets', '↑ digita per cercare tutti i set'],
  aucunResultat: ['Aucun résultat', 'No results', 'Keine Ergebnisse', 'Sin resultados', 'Nessun risultato'],
  tapeLeNomOu: ['Tape le nom ou l\'année du set…', 'Type the name or year of the set…', 'Gib den Namen oder das Jahr des Sets ein…', 'Escribe el nombre o el año del set…', 'Digita il nome o l’anno del set…'],
  placerDansCeSet: ['Placer dans ce set', 'Place in this set', 'In dieses Set einordnen', 'Colocar en este set', 'Inserisci in questo set'],
  cartes: ['{v0} cartes', '{v0} cards', '{v0} Karten', '{v0} cartas', '{v0} carte'],
  chercherJoueurNumero: ['Chercher joueur, numéro…', 'Search player, number…', 'Spieler, Nummer suchen…', 'Buscar jugador, número…', 'Cerca giocatore, numero…'],
  chargement: ['Chargement…', 'Loading…', 'Wird geladen…', 'Cargando…', 'Caricamento…'],
  aucunResultatPourLdquo: ['Aucun résultat pour &ldquo;{v0}&rdquo;', 'No results for “{v0}”', 'Keine Ergebnisse für „{v0}“', 'Ningún resultado para «{v0}»', 'Nessun risultato per «{v0}»'],
  ceSetACartes: ['Ce set a {v0} cartes —', 'This set has {v0} cards —', 'Dieses Set hat {v0} Karten –', 'Este set tiene {v0} cartas —', 'Questo set ha {v0} carte —'],
  utiliseLaRecherchePour: ['utilise la recherche pour trouver ta variation', 'use the search to find your variation', 'nutze die Suche, um deine Variante zu finden', 'usa la búsqueda para encontrar tu variante', 'usa la ricerca per trovare la tua variante'],
  aucuneCarteChargee: ['Aucune carte chargée', 'No cards loaded', 'Keine Karten geladen', 'Ninguna carta cargada', 'Nessuna carta caricata'],
  recherchePourAffiner: ['{v0} / {v1} — recherche pour affiner', '{v0} / {v1} — search to narrow down', '{v0} / {v1} – suche, um einzugrenzen', '{v0} / {v1}: busca para afinar', '{v0} / {v1}: cerca per affinare'],
  valeurEst: ['Valeur est.', 'Est. value', 'Gesch. Wert', 'Valor est.', 'Valore stim.'],
  prive: ['Privé', 'Private', 'Privat', 'Privado', 'Privato'],
})
type TFn = ReturnType<typeof useT>

interface SetPlacementData {
  entry_id: number; set_id: number; set_name: string
  set_year: number | null; set_brand: string | null; set_sport: string
}

interface SetEntryRow {
  id: number; card_number: string | null; player_name: string
  variation: string | null; is_rc: boolean; image_url: string | null
}

interface Card {
  f: string; b: string; fHd?: string; bHd?: string; n: string; t: string; y: string
  br: string; s: string; v: string; num: string; card_number?: string; cert_number?: string
  auto: boolean; rc: boolean; patch: boolean; g: string; item_type?: string
  isManuelle?: boolean; id_manuelle?: string; collection_tag?: string; collections?: string[]; beckett_designation?: string
  booklet?: boolean; is_horizontal?: boolean; verso_is_horizontal?: boolean | null; format?: string; il?: string; ir?: string
  storage_binder?: string; storage_page?: number | null; storage_slot?: string;
  lien_vinted?: string; lien_ebay?: string; vendue?: boolean; reservee?: boolean; disponible_vente?: boolean; prix_vente?: number | null; quantite?: number;
  notes_perso?: string; notes_perso_public?: boolean
  jeu?: string; rarete?: string; langue?: string; edition?: string; etat?: string; tcg_ref?: string
}

export type ViewerCardData = Card

// Le container .viewer-card a une forme fixe (déterminée par le recto, is_horizontal).
// Si le verso a une orientation différente (ex: recto vertical, verso à l'horizontale),
// on pré-pivote l'image du verso pour qu'elle remplisse quand même toute la boîte, comme
// pour la rotation des cartes horizontales dans les classeurs.
function backFaceImgStyle(boxIsHorizontal: boolean, backIsHorizontal: boolean): React.CSSProperties {
  const base: React.CSSProperties = { objectFit: 'cover', display: 'block' }
  if (boxIsHorizontal === backIsHorizontal) return { ...base, width: '100%', height: '100%' }
  // La boîte a un ratio W:H ; l'image doit être pré-pivotée dans une boîte à ratio inversé
  const swapped = boxIsHorizontal
    ? { width: '71.4286%', height: '140%' }   // boîte paysage → image portrait pivotée
    : { width: '140%', height: '71.4286%' }   // boîte portrait → image paysage pivotée
  return {
    ...base, ...swapped,
    position: 'absolute', top: '50%', left: '50%',
    transform: 'translate(-50%, -50%) rotate(90deg)',
  }
}

// Couleur de l'equipe imprimee sur la carte (nom complet, ou dernier mot : "76ers" -> Philadelphia 76ers) ; null si inconnue
function teamColorOf(name?: string | null): string | null {
  const n = normalizeName(name || '')
  if (!n) return null
  const exact = SPORTS_TEAMS.find(t => normalizeName(t.name) === n)
  if (exact) return exact.color
  const last = n.split(' ').slice(-1)[0]
  const m = SPORTS_TEAMS.filter(t => normalizeName(t.name).split(' ').slice(-1)[0] === last)
  return m.length === 1 ? m[0].color : null
}

// Texte clair ou fonce selon la luminance de la couleur d'equipe (ex. jaune des Lakers : texte fonce)
function onTeamColor(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '#fff'
  const n = parseInt(m[1], 16)
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.62 ? '#111' : '#fff'
}

function lumOf(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return 0.5
  const n = parseInt(m[1], 16)
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
}

// Variables de couleur d'equipe du panneau : principale, secondaire LISIBLE sur la principale (sinon blanc / noir), barres visibles sur fond sombre
function teamVars(team: string | null | undefined, accent: string): Record<string, string> | undefined {
  const pal = teamPalette(team)
  const p1 = pal?.primary || teamColorOf(team)
  if (!p1) return undefined
  const p2 = pal?.secondary || accent
  const ht = onTeamColor(p1)
  const t2 = Math.abs(lumOf(p1) - lumOf(p2)) >= 0.28 ? p2 : ht
  const vis = (c: string, alt: string) => (lumOf(c) < 0.2 ? alt : c)
  return {
    '--v3d-team': p1, '--v3d-ht': ht, '--v3d-t2': t2, '--v3d-p2': p2, '--v3d-p2t': onTeamColor(p2),
    '--v3d-bar': vis(p1, '#ffffff'), '--v3d-bar2': vis(p2, ht === '#fff' ? '#ffffff' : p1),
  }
}

// entrées de séries déjà chargées par joueur (voir lookupViaCompletion)
const playerEntriesCache = new Map<string, any[]>()

export default function Viewer3D({ popup, accent, onClose, onNext, onPrev, getTags, userId, userSlug, isOwner, currentUserId, onCollectionTagChange, onCollectionsChange, onVendueChange, onDisponibleVenteChange, onPriceChange, onReservedChange, allCollectionTags, onAddToMyGallery, initialAddState, onProposeTrade, cardValue, onValueSave, likeData, onLike, onDeleteCard }: {
  popup: Card
  accent: string
  onClose: () => void
  onNext?: () => void
  onPrev?: () => void
  getTags: (d: Card) => React.ReactNode
  userId?: string
  userSlug?: string
  isOwner?: boolean
  currentUserId?: string
  onCollectionTagChange?: (card: Card, tag: string) => void
  onCollectionsChange?: (card: Card, next: string[]) => void
  onVendueChange?: (card: Card, vendue: boolean) => void
  onDisponibleVenteChange?: (card: Card, disponibleVente: boolean) => void
  onPriceChange?: (card: Card, price: number | null) => void
  onReservedChange?: (card: Card, reserved: boolean) => void
  allCollectionTags?: string[]
  onAddToMyGallery?: () => Promise<'added' | 'duplicate'>
  initialAddState?: 'idle' | 'added' | 'duplicate'
  onProposeTrade?: () => void
  cardValue?: number
  onValueSave?: (val: number | null) => void | Promise<void>
  likeData?: { count: number; liked: boolean }
  onLike?: () => void
  onDeleteCard?: () => void
}) {
  const T = useT()
  const { dark } = useTheme()
  const bg = dark ? '#1a1a1a' : '#fff'
  // 852 · section « Parallèles » : visible pour tous les membres connectés (volet fermé de base)
  const parallelsOn = true
  const [nested, setNested] = useState<{ card: Card; ownerId: string; mine: boolean } | null>(null)   // carte ouverte depuis une parallèle : le viewer réel, par-dessus
  // Gris un peu plus marque qu'avant (#f8f8f8, quasi blanc) -- la carte et son
  // ombre au sol se detachaient mal dessus.
  const zoneBg = dark ? '#05080f' : '#e9e9e9'
  const infoBg = dark ? '#0a1330' : 'white'
  const textColor = dark ? '#eee' : '#111'
  const borderColor = dark ? 'rgba(255,255,255,.14)' : '#eee'
  const metaColor = dark ? 'rgba(255,255,255,.55)' : '#999'

  const [confirmDelete, setConfirmDelete] = useState(false)
  useEffect(() => { setConfirmDelete(false) }, [popup.f])
  const [tagInput, setTagInput] = useState(popup.collection_tag || '')
  const [tagSaving, setTagSaving] = useState(false)
  const [valeurInput, setValeurInput] = useState(cardValue != null ? String(cardValue) : '')
  useEffect(() => { setValeurInput(cardValue != null ? String(cardValue) : '') }, [popup.f, cardValue])
  // changement de carte : si le tiroir est ouvert a fond (carte masquee), on le redescend a ~55 % pour revoir la carte
  useEffect(() => {
    const vh = layoutRef.current?.clientHeight || 0
    if (vh && sheetPx.current != null && sheetPx.current >= vh - 2) applySheet(vh * 0.55)
  }, [popup.f])

  // Lien de partage court pour les cartes CSV (pas d'UUID cartes_manuelles disponible
  // pour /s/{id}) — voir src/lib/csvCardShortLink.ts. Se résout en arrière-plan ; le
  // ShareButton retombe sur le lien long historique tant que ce n'est pas prêt.
  const [csvSharePath, setCsvSharePath] = useState<string | null>(null)
  useEffect(() => {
    setCsvSharePath(null)
    if (popup.id_manuelle || !userId) return
    let cancelled = false
    getCsvCardSharePath(userId, popup.f).then(path => { if (!cancelled) setCsvSharePath(path) })
    return () => { cancelled = true }
  }, [popup.f, popup.id_manuelle, userId])

  const [inWishlist, setInWishlist] = useState(false)
  const [wishlistLoading, setWishlistLoading] = useState(false)
  useEffect(() => {
    if (!currentUserId || isOwner) return
    setInWishlist(false)
    supabase.from('wishlist')
      .select('id')
      .eq('user_id', currentUserId)
      .eq('nom', popup.n)
      .eq('annee', popup.y || '')
      .eq('marque', popup.br || '')
      .maybeSingle()
      .then(({ data }) => setInWishlist(!!data))
  }, [popup.f, currentUserId, isOwner])

  // ── Setlist placement ──────────────────────────────────────────────────────
  const placementCacheKey = (uid: string) =>
    `memo_sp_${uid}_${popup.id_manuelle ?? popup.f ?? popup.n ?? ''}`

  const [setPlacement, setSetPlacement] = useState<SetPlacementData | null | 'loading'>('loading')
  const [setPickerOpen, setSetPickerOpen] = useState(false)
  const [setPickerStep, setSetPickerStep] = useState<'search' | 'entries'>('search')
  const [setPickerSearch, setSetPickerSearch] = useState('')
  const [setPickerYear, setSetPickerYear] = useState('')
  const [setPickerResults, setSetPickerResults] = useState<{ id: number; name: string; year: number | null; brand: string | null; sport: string; total_cards: number }[]>([])
  const [setPickerSelectedSet, setSetPickerSelectedSet] = useState<{ id: number; name: string; year: number | null; brand: string | null; sport: string; total_cards: number } | null>(null)
  const [setPickerEntries, setSetPickerEntries] = useState<SetEntryRow[]>([])
  const [setPickerEntrySearch, setSetPickerEntrySearch] = useState('')
  const [setPickerLoading, setSetPickerLoading] = useState(false)
  const [setPickerSaving, setSetPickerSaving] = useState<number | null>(null)
  const [setPickerSuggestions, setSetPickerSuggestions] = useState<{ id: number; name: string; year: number | null; brand: string | null; sport: string; total_cards: number }[]>([])
  const [setPickerEntryMatches, setSetPickerEntryMatches] = useState<SetEntryRow[]>([])
  const [setPickerEntryLoading, setSetPickerEntryLoading] = useState(false)
  const [setPickerVariations, setSetPickerVariations] = useState<string[]>([])
  const [setPickerOpenVars, setSetPickerOpenVars] = useState<Set<string>>(new Set(['Base']))
  const [setPickerError, setSetPickerError] = useState<string | null>(null)
  const [setPickerIsLargeSet, setSetPickerIsLargeSet] = useState(false)
  const setPickerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const setPickerEntryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!isOwner || !userId) { setSetPlacement(null); return () => { cancelled = true } }
    setSetPickerOpen(false)

    // Cache localStorage immédiat — évite tout lookup async fragile
    try {
      const cached = localStorage.getItem(placementCacheKey(userId))
      if (cached) {
        const parsed = JSON.parse(cached)
        // Marqueur négatif : l'utilisateur a explicitement retiré cette carte
        if (parsed?.removed) { setSetPlacement(null); return () => { cancelled = true } }
        setSetPlacement(parsed as SetPlacementData)
        return () => { cancelled = true }
      }
    } catch {}

    setSetPlacement('loading')

    const lookupViaCompletion = async () => {
      // Matcher STRICT partage avec la sync de set (setMatcher.ts) : annee,
      // marque et mots de la collection doivent correspondre -- avant, ce
      // lookup prenait N'IMPORTE QUELLE entree du joueur deja cochee ailleurs
      // (ex. dans le pokedex de franchise), sans verifier la marque/collection,
      // et retombait sur la 1ere venue si l'annee ne correspondait pas. Une
      // carte Flawless 2016-17 pouvait ainsi s'afficher comme "Hoops 2017-18"
      // juste parce que cette entree-la avait ete cochee ailleurs.
      // Pagination complete (sans plafond) -- .limit(500) pouvait couper
      // silencieusement les entrees d'un joueur tres prolifique (ex. Michael
      // Jordan) avant d'avoir atteint la bonne, meme bug que vu ailleurs sur
      // la page joueur (voir bcc3a8f0).
      // Les entrées d'un joueur sont gardées pendant la visite : feuilleter plusieurs cartes du même joueur relançait la même recherche (23 000 appels sur la base).
      const ekey = String(popup.n || '').toLowerCase()
      let entries: any[] | undefined = playerEntriesCache.get(ekey)
      if (!entries) {
        entries = []
        let complete = true
        for (let from = 0; ; from += 1000) {
          const { data, error } = await supabase
            .from('card_set_entries').select('id, set_id, variation, player_name, card_number')
            .ilike('player_name', popup.n).range(from, from + 999)
          if (error) { complete = false; break }
          if (!data || data.length === 0) break
          entries.push(...data)
          if (data.length < 1000) break
        }
        if (complete && entries.length) playerEntriesCache.set(ekey, entries)
      }
      if (cancelled) return
      if (!entries?.length) { setSetPlacement(null); return }
      const setIds = [...new Set(entries.map(e => e.set_id))]
      const { data: sets } = await supabase.from('card_sets').select('id, name, year, brand, sport').in('id', setIds)
      if (cancelled) return
      if (!sets?.length) { setSetPlacement(null); return }
      const setMap = new Map<number, MSet & { sport: string }>(sets.map(s => [s.id, s]))
      const card: MCard = { nom: popup.n, annee: popup.y, marque: popup.br, collection: popup.s, collection_tag: popup.collection_tag, variation: popup.v, card_number: popup.card_number }
      const cands = candidatesForCard(card, entries as MEntry[], setMap)
      if (!cands.length) { setSetPlacement(null); return }

      // Parmi les candidats STRICTEMENT compatibles, priorite a celui deja
      // coche par l'utilisateur ailleurs (signal de confiance supplementaire,
      // jamais le seul critere) ; sinon le premier candidat strict.
      const candIds = cands.map(e => e.id)
      let completedIds = new Set<number>()
      for (let i = 0; i < candIds.length; i += 200) {
        const { data: chunk } = await supabase
          .from('user_set_completion').select('entry_id')
          .eq('user_id', userId).in('entry_id', candIds.slice(i, i + 200))
        if (cancelled) return
        if (chunk?.length) chunk.forEach(c => completedIds.add(c.entry_id as number))
      }
      if (cancelled) return
      const best = cands.find(e => completedIds.has(e.id)) || cands[0]
      const cs = setMap.get(best.set_id)
      if (!cs) { setSetPlacement(null); return }
      setSetPlacement({ entry_id: best.id, set_id: cs.id, set_name: cs.name, set_year: cs.year, set_brand: cs.brand, set_sport: cs.sport })
    }

    if (popup.id_manuelle) {
      ;(async () => {
        const { data } = await supabase.from('cartes_manuelles')
          .select('set_entry_id').eq('id', popup.id_manuelle).maybeSingle()
        if (cancelled) return
        if (data?.set_entry_id) {
          const eid = data.set_entry_id as number
          const { data: cse } = await supabase.from('card_set_entries').select('id, set_id').eq('id', eid).maybeSingle()
          if (cancelled) return
          if (!cse) { await lookupViaCompletion(); return }
          const { data: cs } = await supabase.from('card_sets').select('id, name, year, brand, sport').eq('id', cse.set_id).maybeSingle()
          if (cancelled) return
          if (!cs) { await lookupViaCompletion(); return }
          setSetPlacement({ entry_id: eid, set_id: cs.id, set_name: cs.name, set_year: cs.year, set_brand: cs.brand, set_sport: cs.sport })
        } else {
          await lookupViaCompletion()
        }
      })()
    } else {
      lookupViaCompletion()
    }

    return () => { cancelled = true }
  }, [popup.id_manuelle, popup.f, popup.n, isOwner, userId])

  const openPicker = async () => {
    setSetPickerOpen(true)
    setSetPickerStep('search')
    setSetPickerSearch('')
    setSetPickerYear(popup.y ? popup.y.slice(0, 4) : '')
    setSetPickerResults([])
    setSetPickerSuggestions([])
    setSetPickerSelectedSet(null)
    setSetPickerEntries([])
    setSetPickerEntryMatches([])
    setSetPickerEntrySearch('')
    setSetPickerError(null)

    // Suggestions auto basées sur brand + collection + année de la carte
    const yearNum = popup.y ? parseInt(popup.y.slice(0, 4)) : null
    const collName = popup.s?.trim()  // nom de la collection (ex: "Mosaic", "Select")
    const brandName = popup.br?.trim()
    if (yearNum || collName || brandName) {
      let q = supabase.from('card_sets').select('id, name, year, brand, sport, total_cards').limit(8)
      if (yearNum) q = q.or(`year.eq.${yearNum},year.eq.${yearNum - 1}`)
      if (collName && collName.length >= 3) q = q.ilike('name', `%${collName}%`)
      else if (brandName && brandName.length >= 2) q = q.ilike('brand', `%${brandName}%`)
      const { data } = await q.order('total_cards', { ascending: false })
      setSetPickerSuggestions(dedupSets(data || []))
    }
  }

  const sportEmoji = (sport: string) => {
    const s = (sport || '').toLowerCase()
    if (s.includes('basket') || s === 'nba') return '🏀'
    if (s.includes('baseball') || s === 'mlb') return '⚾'
    if (s.includes('football') || s === 'nfl') return '🏈'
    if (s.includes('hockey') || s === 'nhl') return '🏒'
    if (s.includes('soccer') || s.includes('foot') || s === 'mls') return '⚽'
    if (s.includes('tennis')) return '🎾'
    if (s.includes('mma') || s.includes('ufc')) return '🥊'
    if (s.includes('wrestling') || s.includes('wwe')) return '🤼'
    if (s.includes('racing') || s.includes('nascar') || s.includes('formula')) return '🏎️'
    if (s.includes('golf')) return '⛳'
    return null
  }

  const normSetKey = (s: { name: string; year: number | null; sport: string }) => {
    // Garde le nom COMPLET (avec préfixe année) → "2021 Panini Mosaic" ≠ "2021-22 Panini Mosaic"
    // Seul le ratio de cartes (dans dedupSets) peut encore fusionner deux entrées.
    // Le sport fait partie de la clé : "1992-93 Topps" NBA et "1992-93 Topps" hockey
    // sont deux sets bien distincts malgré le nom identique — les fusionner faisait
    // disparaître silencieusement celui des deux avec le moins de cartes.
    const base = s.name.toLowerCase().replace(/\s+/g, ' ').trim()
    return `${s.year}_${(s.sport || '').toLowerCase()}_${base}`
  }

  // Dedup sets avec le même nom normalisé, SAUF si les counts de cartes diffèrent
  // significativement (>50%) → ce sont des sets genuinement différents
  const dedupSets = <T extends { name: string; year: number | null; sport: string; total_cards: number }>(sets: T[]): T[] => {
    const seen = new Map<string, number>()
    return sets.filter(s => {
      const key = normSetKey(s)
      if (!seen.has(key)) { seen.set(key, s.total_cards); return true }
      const first = seen.get(key)!
      const ratio = Math.max(first, s.total_cards) / Math.max(Math.min(first, s.total_cards), 1)
      return ratio > 1.5
    })
  }

  // Mots-outils sans rapport avec le nom réel stocké en base (ex: card_sets.name =
  // "1991-92 Upper Deck", jamais "Upper Deck base set") — ignorés dans la recherche
  // pour ne pas exiger un mot que la ligne ne contiendra jamais.
  const SEARCH_STOPWORDS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'of', 'the', 'a', 'an', 'base', 'set'])

  const searchSets = async (q: string, year: string) => {
    if (q.trim().length < 2 && year.trim().length < 4) { setSetPickerResults([]); return }
    let qry = supabase.from('card_sets').select('id, name, year, brand, sport, total_cards').limit(60)
    // Les sets "saison" (ex: 1992-93) sont parfois enregistrés sous l'année de
    // début, parfois sous celle de fin selon la source — on tolère les deux
    // plutôt qu'une égalité stricte, sinon certains sets n'apparaissent jamais.
    if (year.trim().length >= 4) {
      const y = parseInt(year)
      qry = qry.or(`year.eq.${y},year.eq.${y - 1},year.eq.${y + 1}`)
    }
    // Un seul ILIKE sur la phrase entière exigeait l'ordre et la ponctuation exacts
    // du nom stocké ("upper deck 91-92" ne matchait jamais "1991-92 Upper Deck") —
    // un ILIKE par mot (tous requis, peu importe l'ordre) matche les deux formes.
    const allTokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const tokens = allTokens.filter(w => !SEARCH_STOPWORDS.has(w))
    for (const w of (tokens.length ? tokens : allTokens)) qry = qry.ilike('name', `%${w}%`)
    const { data } = await qry.order('total_cards', { ascending: false })
    const exactYear = year.trim().length >= 4 ? parseInt(year) : null
    // Les correspondances de l'année exacte passent toujours devant celles à
    // ±1 an (tolérées pour les sets "saison" mal étiquetés), sinon une marque
    // avec beaucoup de variantes (ex: Topps) peut noyer le bon résultat.
    const sorted = [...(data || [])].sort((a, b) => {
      if (exactYear != null) {
        const aExact = a.year === exactYear ? 0 : 1
        const bExact = b.year === exactYear ? 0 : 1
        if (aExact !== bExact) return aExact - bExact
      }
      return b.total_cards - a.total_cards
    })
    setSetPickerResults(dedupSets(sorted).slice(0, 25))
  }

  const LARGE_SET_THRESHOLD = 1500

  const selectSet = async (s: { id: number; name: string; year: number | null; brand: string | null; sport: string; total_cards: number }) => {
    setSetPickerSelectedSet(s)
    setSetPickerStep('entries')
    setSetPickerLoading(true)
    setSetPickerEntries([])
    setSetPickerEntryMatches([])
    setSetPickerEntrySearch('')
    setSetPickerError(null)
    const isLarge = s.total_cards > LARGE_SET_THRESHOLD
    setSetPickerIsLargeSet(isLarge)

    // Charger correspondances joueur (exact puis fuzzy)
    let matches: SetEntryRow[] = []
    const exactRes = await supabase.from('card_set_entries')
      .select('id, card_number, player_name, variation, is_rc, image_url')
      .eq('set_id', s.id).eq('player_name', popup.n).order('card_number').limit(50)
    matches = exactRes.data || []
    if (!matches.length) {
      const { data: fuzzy } = await setPlayerEntries<SetEntryRow>(supabase, s.id, `%${popup.n}%`, 'id, card_number, player_name, variation, is_rc, image_url', 30, 'card_number')
      matches = fuzzy || []
    }

    const matchIds = new Set(matches.map(e => e.id))

    if (isLarge) {
      // Grand set : ne pas charger les 30k+ entrées, on se repose sur la recherche
      const varSet = new Set(matches.map(e => e.variation ?? 'Base'))
      const vars = ['Base', ...Array.from(varSet).filter(v => v !== 'Base').sort()]
      setSetPickerVariations(vars)
      setSetPickerOpenVars(new Set([matches[0]?.variation ?? 'Base']))
      setSetPickerEntryMatches(matches)
      setSetPickerEntries([])
    } else {
      const { data: allData } = await supabase.from('card_set_entries')
        .select('id, card_number, player_name, variation, is_rc, image_url')
        .eq('set_id', s.id).order('variation, card_number').limit(1500)
      const allEntries = allData || []
      const rest = allEntries.filter(e => !matchIds.has(e.id))
      const varSet = new Set<string>()
      for (const e of allEntries) varSet.add(e.variation ?? 'Base')
      const vars = ['Base', ...Array.from(varSet).filter(v => v !== 'Base').sort()]
      const matchVar = matches[0]?.variation ?? 'Base'
      setSetPickerOpenVars(new Set([matchVar]))
      setSetPickerVariations(vars)
      setSetPickerEntryMatches(matches)
      setSetPickerEntries(rest)
    }

    setSetPickerLoading(false)
  }

  const searchEntries = async (q: string, setId: number) => {
    if (!q.trim() || q.trim().length < 2) { setSetPickerEntries([]); setSetPickerEntryLoading(false); return }
    setSetPickerEntryLoading(true)
    const tokens = q.trim().split(/\s+/).filter(t => t.length >= 2)
    let qry = supabase.from('card_set_entries')
      .select('id, card_number, player_name, variation, is_rc, image_url')
      .eq('set_id', setId)
    for (const token of tokens) {
      qry = qry.or(`player_name.ilike.%${token}%,card_number.ilike.%${token}%,variation.ilike.%${token}%`)
    }
    const { data } = await qry.order('card_number').limit(200)
    // Si multi-token ne trouve rien, fallback : juste le dernier token (nom de famille)
    if (!data?.length && tokens.length > 1) {
      const lastName = tokens[tokens.length - 1]
      const { data: fallback } = await supabase.from('card_set_entries')
        .select('id, card_number, player_name, variation, is_rc, image_url')
        .eq('set_id', setId)
        .or(`player_name.ilike.%${lastName}%,variation.ilike.%${lastName}%`)
        .order('card_number').limit(200)
      setSetPickerEntries(fallback || [])
    } else {
      setSetPickerEntries(data || [])
    }
    setSetPickerEntryLoading(false)
  }

  const confirmEntry = async (entry: SetEntryRow) => {
    if (!userId || setPickerSaving !== null) return
    setSetPickerSaving(entry.id)
    setSetPickerError(null)

    if (popup.id_manuelle) {
      const { error: cmErr } = await supabase
        .from('cartes_manuelles').update({ set_entry_id: entry.id }).eq('id', popup.id_manuelle)
      if (cmErr) console.warn('[setlist] cartes_manuelles update error:', cmErr.message)
    }

    const { data: uscData, error: uscErr } = await supabase.from('user_set_completion').upsert(
      { user_id: userId, entry_id: entry.id, manually_checked: true, matched_card_key: popup.f || null },
      { onConflict: 'user_id,entry_id' }
    ).select('id')
    if (uscErr || !uscData?.length) {
      setSetPickerError(uscErr ? T('erreurDb', { v0: uscErr.message }) : T('erreurLaSauvegardeA'))
      setSetPickerSaving(null)
      return
    }

    const s = setPickerSelectedSet!
    const placement: SetPlacementData = { entry_id: entry.id, set_id: s.id, set_name: s.name, set_year: s.year, set_brand: s.brand, set_sport: s.sport }
    try { localStorage.setItem(placementCacheKey(userId), JSON.stringify(placement)) } catch {}
    setSetPlacement(placement)
    setSetPickerOpen(false)
    setSetPickerSaving(null)
  }

  const removeSetEntry = async () => {
    if (!userId || setPlacement === 'loading' || !setPlacement) return
    const entryId = setPlacement.entry_id
    if (popup.id_manuelle) {
      await supabase.from('cartes_manuelles').update({ set_entry_id: null }).eq('id', popup.id_manuelle)
    }
    const { error } = await supabase.from('user_set_completion').delete().eq('user_id', userId).eq('entry_id', entryId)
    if (error) { console.warn('[setlist] remove error:', error.message); return }
    // Marqueur négatif : court-circuite tout lookup DB sur F5 ou re-sync
    try { localStorage.setItem(placementCacheKey(userId), JSON.stringify({ removed: true })) } catch {}
    setSetPlacement(null)
  }

  const saveTag = async () => {
    if (!onCollectionTagChange) return
    setTagSaving(true)
    await onCollectionTagChange(popup, tagInput.trim())
    setTagSaving(false)
  }

  const rotX = useRef(0)
  const rotY = useRef(0)
  const scale = useRef(1)
  const isDragging = useRef(false)
  const lastX = useRef(0)
  const lastY = useRef(0)
  const lastTap = useRef(0)
  const cardRef = useRef<HTMLDivElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const shadowRef = useRef<HTMLDivElement>(null)
  const idleRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number>(0)
  const idleWobbleRaf = useRef<number>(0)
  const idleWobbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const idleWobbleActive = useRef(false)
  // 807 · inclinaison au gyroscope : décalage ajouté à la rotation (jamais à la place), et reflet doux par-dessus le recto
  const gyroOff = useRef({ x: 0, y: 0 })
  const gyroActive = useRef(false)
  const glareRef = useRef<HTMLDivElement>(null)
  const [showVideo, setShowVideo] = useState(false)
  const [showPhoto, setShowPhoto] = useState(false)
  const [showExportChoice, setShowExportChoice] = useState(false)
  const exportMenuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!showExportChoice) return
    // Ferme au clic/tap en dehors -- pas d'overlay plein ecran ici : un tel
    // overlay "invisible" capte quand meme le scroll tactile sur mobile et
    // bloquait le panel d'infos derriere le menu tant qu'il restait ouvert.
    const onOutside = (e: Event) => {
      if (exportMenuRef.current?.contains(e.target as Node)) return
      setShowExportChoice(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('touchstart', onOutside)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('touchstart', onOutside)
    }
  }, [showExportChoice])

  const [slabMode, setSlabMode] = useState(false)
  const [flip90, setFlip90] = useState(false)
  // mode loupe (bouton) : carte a plat + lentille x3, a part du visualiseur ou l'on fait tourner la carte
  const [loupeOpen, setLoupeOpen] = useState(false)
  const flip90Ref = useRef(false)
  // Format "slab" = photo réelle du slab entier (déjà recadrée aux proportions du boîtier)
  const cardFmt = getFormat(popup.format)
  const isSlabFmt = cardFmt.isSlab
  const [addState, setAddState] = useState<'idle' | 'loading' | 'added' | 'duplicate'>(initialAddState ?? 'idle')
  const [closeHover, setCloseHover] = useState(false)
  // Tiroir mobile : hauteur CONTINUE (px) qui suit le doigt, sans niveaux ; la carte se redimensionne toute seule
  // (variables CSS --sheet-h / --zone-h / --cz posees directement sur la mise en page pendant le glissement)
  const layoutRef = useRef<HTMLDivElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)
  const sheetPx = useRef<number | null>(null)
  const [sheetFull, setSheetFull] = useState(false)
  const applySheet = useCallback((px: number) => {
    const el = layoutRef.current
    if (!el) return
    const vh = el.clientHeight || window.innerHeight
    const h = Math.max(Math.round(vh * 0.2), Math.min(vh, px))
    sheetPx.current = h
    const zone = vh - h
    el.style.setProperty('--sheet-h', `${h}px`)
    el.style.setProperty('--zone-h', `${zone}px`)
    el.style.setProperty('--cz', String(Math.max(0.15, Math.min(1, (zone - 56) / 440))))
    setSheetFull(h >= vh - 2)
  }, [])
  useEffect(() => {
    const init = () => {
      const el = layoutRef.current
      if (!el) return
      if (window.innerWidth > 600) {   // ordinateur : panneau lateral, aucune variable de tiroir
        el.style.removeProperty('--sheet-h'); el.style.removeProperty('--zone-h'); el.style.removeProperty('--cz')
        sheetPx.current = null; setSheetFull(false)
        return
      }
      applySheet(sheetPx.current ?? (el.clientHeight || window.innerHeight) * 0.22)
    }
    init()
    window.addEventListener('resize', init)
    return () => window.removeEventListener('resize', init)
  }, [applySheet])
  useEffect(() => {
    const de = document.documentElement, bo = document.body
    const p1 = de.style.overscrollBehaviorY, p2 = bo.style.overscrollBehaviorY
    de.style.overscrollBehaviorY = 'none'; bo.style.overscrollBehaviorY = 'none'
    return () => { de.style.overscrollBehaviorY = p1; bo.style.overscrollBehaviorY = p2 }
  }, [])
  useEffect(() => {
    const el = infoRef.current
    if (!el) return
    let y0 = 0, h0 = 0, started = false, dragging = false, inHead = false
    // mises a jour regroupees a chaque image : fluide meme sur un appareil modeste
    let raf = 0, pending = 0
    const schedule = (h: number) => { pending = h; if (!raf) raf = requestAnimationFrame(() => { raf = 0; applySheet(pending) }) }
    const flush = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; applySheet(pending) } }
    // elan : un geste rapide ("balancer") continue sur sa lancee, un vrai coup de pouce va jusqu'au bout
    let anim = 0, lastY = 0, lastT = 0, vel = 0   // vel en px/ms, positif = vers le bas
    const stopAnim = () => { if (anim) { cancelAnimationFrame(anim); anim = 0 } }
    const glide = (from: number, to: number, ms: number) => {
      const t0 = performance.now()
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3)
        applySheet(from + (to - from) * e)
        anim = k < 1 ? requestAnimationFrame(step) : 0
      }
      anim = requestAnimationFrame(step)
    }
    const onStart = (e: TouchEvent) => {
      if (window.innerWidth > 600) return
      stopAnim(); vel = 0; lastY = e.touches[0].clientY; lastT = performance.now()
      started = true; dragging = false
      y0 = e.touches[0].clientY
      h0 = sheetPx.current ?? el.offsetHeight
      inHead = !!(e.target as HTMLElement).closest('.v3d-head, .viewer-info-handle')
    }
    const onMove = (e: TouchEvent) => {
      if (!started) return
      const y = e.touches[0].clientY
      const dy = y - y0
      const vh = layoutRef.current?.clientHeight || window.innerHeight
      if (!dragging) {
        if (Math.abs(dy) < 2) return
        const full = (sheetPx.current ?? h0) >= vh - 2
        // l'en-tete se tire toujours ; ailleurs : vers le haut tant que le tiroir n'est pas plein, vers le bas quand le contenu est tout en haut
        if (inHead || (dy < 0 && !full) || (dy > 0 && el.scrollTop <= 0)) { dragging = true; y0 = y; h0 = sheetPx.current ?? h0 } else { started = false; return }
      }
      e.preventDefault()
      const now = performance.now(), dt = now - lastT
      if (dt > 0) vel = vel * 0.6 + ((y - lastY) / dt) * 0.4
      lastY = y; lastT = now
      schedule(h0 - (y - y0))
    }
    const onEnd = () => {
      flush()
      const was = dragging
      started = false; dragging = false
      if (!was || performance.now() - lastT > 90) return   // doigt reste immobile avant de lever : pas d'elan
      const vh = layoutRef.current?.clientHeight || window.innerHeight
      const cur = sheetPx.current ?? vh * 0.22
      if (Math.abs(vel) > 0.55) glide(cur, vel < 0 ? vh : Math.round(vh * 0.2), 260)
      else if (Math.abs(vel) > 0.12) glide(cur, Math.max(vh * 0.2, Math.min(vh, cur - vel * 220)), 320)
    }
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: false })
    el.addEventListener('touchend', onEnd)
    el.addEventListener('touchcancel', onEnd)
    return () => { if (raf) cancelAnimationFrame(raf); stopAnim(); el.removeEventListener('touchstart', onStart); el.removeEventListener('touchmove', onMove); el.removeEventListener('touchend', onEnd); el.removeEventListener('touchcancel', onEnd) }
  }, [applySheet])
  const [colOpen, setColOpen] = useState(false)
  const [jersey, setJersey] = useState<string | null>(null)
  useEffect(() => {
    setJersey(null)
    if (!popup.n || !popup.t || !teamColorOf(popup.t)) return
    let cancelled = false
    fetch(`/api/player-jersey?name=${encodeURIComponent(popup.n)}&team=${encodeURIComponent(popup.t)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!cancelled && d?.jersey) setJersey(String(d.jersey)) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [popup.n, popup.t])
  useEffect(() => { setColOpen(false) }, [popup.f])
  const { lang, t } = useLang()

  const isMemo = popup.item_type === 'memorabilia'

  // Parse grade: "PSA 9", "BGS 9.5", or just "9" / "10" → slab info
  const gradeInfo = (() => {
    if (isMemo) return null
    const g = popup.g?.trim()
    if (!g || g.toLowerCase() === 'raw') return null

    const psaLabels: Record<number, string> = { 10: 'GEM MT', 9: 'MINT', 8: 'NM-MT', 7: 'NM', 6: 'EX-MT', 5: 'EX', 4: 'VG-EX', 3: 'VG', 2: 'GOOD', 1: 'POOR' }
    const colors: Record<string, { top: string; text: string; accent: string }> = {
      PSA: { top: '#c8102e', text: '#fff', accent: '#e8c840' },
      BGS: { top: '#1a1a1a', text: '#e8c840', accent: '#e8c840' },
      SGC: { top: '#006633', text: '#fff', accent: '#fff' },
      CGC: { top: '#003399', text: '#fff', accent: '#fff' },
      BVG: { top: '#1a1a1a', text: '#e8c840', accent: '#e8c840' },
    }

    // "PSA 9", "BGS 9.5" etc.
    const withCompany = g.match(/^(PSA|BGS|SGC|CGC|BVG)\s*([\d.]+)$/i)
    if (withCompany) {
      const company = withCompany[1].toUpperCase()
      const num = parseFloat(withCompany[2])
      const bgsLabels: Record<number, string> = { 10: 'PRISTINE', 9.5: 'GEM MINT', 9: 'MINT PLUS', 8.5: 'NEAR MINT+', 8: 'NEAR MINT', 7: 'NEAR MINT', 6: 'EX-MT' }
      const sgcLabels: Record<number, string> = { 10: 'PRISTINE', 9.5: 'MINT+', 9: 'MINT', 8.5: 'NM-MT+', 8: 'NM-MT', 7.5: 'NM+', 7: 'NM' }
      const label = company === 'PSA' ? (psaLabels[num] || 'GRADED') : company === 'BGS' ? (bgsLabels[num] || 'GRADED') : company === 'SGC' ? (sgcLabels[num] || 'AUTHENTIC') : 'AUTHENTIC'
      return { company, grade: withCompany[2], label, color: colors[company] || colors.PSA }
    }

    // Just a number: "9", "10", "8.5"
    const numOnly = g.match(/^([\d.]+)$/)
    if (numOnly) {
      const num = parseFloat(numOnly[1])
      return { company: 'PSA', grade: numOnly[1], label: psaLabels[num] || 'GRADED', color: colors.PSA }
    }

    // Any non-raw value (e.g. "Graded", "Auth")
    return { company: 'GRADE', grade: g, label: 'CERTIFIED', color: colors.PSA }
  })()



  const applyTransform = useCallback(() => {
    if (cardRef.current) {
      const flip = flip90Ref.current ? ' rotateZ(90deg)' : ''
      cardRef.current.style.transform = `rotateX(${rotX.current + gyroOff.current.x}deg) rotateY(${rotY.current + gyroOff.current.y}deg)${flip}`
    }
    if (wrapRef.current) {
      wrapRef.current.style.transform = `scale(${scale.current})`
    }
    if (shadowRef.current) {
      // Ombre au sol : suit l'angle de la carte pour rester credible (sinon
      // une ellipse fixe a n'importe quelle rotation avait l'air fausse). Pas
      // une simulation physique -- juste une approximation visuelle simple :
      // - tourner autour de Y (gauche/droite) resserre l'empreinte au sol
      //   (une carte de profil "occupe" moins de place vue du dessus) et la
      //   decale legerement dans le sens de la rotation.
      // - incliner autour de X (avant/arriere) allonge/raccourcit l'ombre et
      //   la decale verticalement, comme un gnomon de cadran solaire.
      // Plancher de retrecissement BEAUCOUP plus bas qu'au premier essai (0.4) :
      // pres de 90°, la carte elle-meme devient un fil quasi invisible -- une
      // ombre qui restait a 40% de sa largeur paraissait alors flotter, decrochee
      // du fil de carte, comme une seconde tache separee. Elle doit retrecir
      // au meme rythme que la carte pour rester visuellement "attachee".
      const ryRad = rotY.current * Math.PI / 180
      const rxRad = rotX.current * Math.PI / 180
      const scaleX = Math.max(0.05, Math.abs(Math.cos(ryRad)))
      const scaleY = 0.75 + 0.25 * Math.abs(Math.cos(rxRad))
      const offsetX = Math.sin(ryRad) * 8
      const offsetY = Math.sin(rxRad) * 10
      shadowRef.current.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scaleX}, ${scaleY})`
    }
  }, [])

  const toggleFlip90 = useCallback(() => {
    flip90Ref.current = !flip90Ref.current
    setFlip90(flip90Ref.current)
    applyTransform()
  }, [applyTransform])

  const reset = useCallback(() => {
    rotX.current = 0
    rotY.current = 0
    scale.current = 1
    applyTransform()
  }, [applyTransform])

  // Petit balancement automatique quand on ne touche à rien — sans ça, rien
  // n'indique (surtout sur mobile où le hint texte "Glisser..." est masqué,
  // cf. .viewer-hint en media query) que la carte peut être tournée en 3D.
  // Oscille autour de la rotation courante (rotX/rotY) plutôt que de forcer un
  // angle fixe, donc reprend naturellement là où l'utilisateur l'a laissée.
  const stopIdleWobble = useCallback(() => {
    idleWobbleActive.current = false
    cancelAnimationFrame(idleWobbleRaf.current)
    if (idleWobbleTimer.current) clearTimeout(idleWobbleTimer.current)
  }, [])

  const startIdleWobble = useCallback((delay: number) => {
    if (idleWobbleTimer.current) clearTimeout(idleWobbleTimer.current)
    idleWobbleTimer.current = setTimeout(() => {
      if (isDragging.current || gyroActive.current) return   // avec le gyroscope, c'est le téléphone qui fait bouger la carte
      idleWobbleActive.current = true
      const baseY = rotY.current
      const baseX = rotX.current
      const start = performance.now()
      const loop = (now: number) => {
        if (!idleWobbleActive.current || isDragging.current) return
        const t = (now - start) / 1000
        rotY.current = baseY + Math.sin(t * 0.7) * 18
        rotX.current = baseX + Math.sin(t * 0.5) * 7
        applyTransform()
        idleWobbleRaf.current = requestAnimationFrame(loop)
      }
      idleWobbleRaf.current = requestAnimationFrame(loop)
    }, delay)
  }, [applyTransform])

  // 807 · Sur téléphone, la carte suit l'inclinaison de l'appareil : 15° au maximum, avec un reflet doux (50 %) par-dessus.
  // La photo n'est jamais modifiée : le reflet est une couche à part. Jamais sur ordinateur ni si « réduire les animations » est demandé.
  useEffect(() => {
    if (!popup?.f || typeof window === 'undefined') return
    if (!window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent
    if (!DOE) return
    const AMP = 15, GLOSS = 0.5, RANGE = 25   // degrés d'inclinaison max, intensité du reflet, mouvement du poignet qui donne l'effet maximal
    let base: { b: number; g: number } | null = null
    const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 }
    let raf = 0, listening = false
    const clamp = (v: number) => Math.max(-1, Math.min(1, v))
    const loop = () => {
      cur.x += (target.x - cur.x) * 0.12
      cur.y += (target.y - cur.y) * 0.12
      gyroOff.current = { x: -cur.y * AMP, y: cur.x * AMP }
      applyTransform()
      const g = glareRef.current
      if (g) {
        g.style.opacity = String(GLOSS)
        g.style.background = 'radial-gradient(circle at ' + (50 + cur.x * 45) + '% ' + (50 + cur.y * 45) + '%, rgba(255,255,255,.85) 0%, rgba(255,255,255,.25) 28%, rgba(255,255,255,0) 58%)'
      }
      raf = requestAnimationFrame(loop)
    }
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return
      if (!base) base = { b: e.beta, g: e.gamma }   // la position où je tiens le téléphone à l'ouverture devient « à plat »
      target.x = clamp((e.gamma - base.g) / RANGE)
      target.y = clamp((e.beta - base.b) / RANGE)
      if (!gyroActive.current) { gyroActive.current = true; stopIdleWobble(); raf = requestAnimationFrame(loop) }
    }
    const listen = () => { if (listening) return; listening = true; window.addEventListener('deviceorientation', onOrient) }
    let ask: (() => void) | null = null
    if (typeof DOE.requestPermission === 'function') {
      // iPhone : l'autorisation se demande après un geste de l'utilisateur
      ask = () => {
        document.removeEventListener('pointerup', ask as () => void)
        DOE.requestPermission!().then(r => { if (r === 'granted') listen() }).catch(() => {})
      }
      document.addEventListener('pointerup', ask)
    } else listen()
    return () => {
      if (ask) document.removeEventListener('pointerup', ask)
      window.removeEventListener('deviceorientation', onOrient)
      cancelAnimationFrame(raf)
      gyroActive.current = false
      gyroOff.current = { x: 0, y: 0 }
      if (glareRef.current) glareRef.current.style.opacity = '0'
    }
  }, [popup?.f, applyTransform, stopIdleWobble]) // eslint-disable-line react-hooks/exhaustive-deps

  const pauseSlbAnim = useCallback(() => {
    idleRef.current?.style.setProperty('animation-play-state', 'paused')
  }, [])
  const resumeSlbAnim = useCallback(() => {
    setTimeout(() => idleRef.current?.style.setProperty('animation-play-state', 'running'), 500)
  }, [])

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isDragging.current = true
    lastX.current = e.clientX
    lastY.current = e.clientY
    pauseSlbAnim()
    stopIdleWobble()
  }, [pauseSlbAnim, stopIdleWobble])

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging.current) return
    e.preventDefault()
    const dx = e.clientX - lastX.current
    const dy = e.clientY - lastY.current
    lastX.current = e.clientX
    lastY.current = e.clientY
    rotY.current += dx * 0.4
    rotX.current -= dy * 0.4
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(applyTransform)
  }, [applyTransform])

  const onMouseUp = useCallback(() => {
    isDragging.current = false
    resumeSlbAnim()
    startIdleWobble(3500)
  }, [resumeSlbAnim, startIdleWobble])

  const onDoubleClick = useCallback(() => { reset() }, [reset])

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    scale.current = Math.min(Math.max(0.5, scale.current - e.deltaY * 0.001), 4)
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(applyTransform)
  }, [applyTransform])

  const touch1 = useRef({ x: 0, y: 0 })
  const lastDist = useRef(0)
  const swipeStartX = useRef(0)
  const swipeStartY = useRef(0)
  const swipeStartTime = useRef(0)
  const swipeAccumX = useRef(0)
  const slbWrapRef = useRef<HTMLDivElement>(null)

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    if (e.touches.length === 1) {
      touch1.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      const now = Date.now()
      if (now - lastTap.current < 300) reset()
      lastTap.current = now
      swipeStartX.current = e.touches[0].clientX
      swipeStartY.current = e.touches[0].clientY
      swipeStartTime.current = Date.now()
      swipeAccumX.current = 0
    } else if (e.touches.length === 2) {
      lastDist.current = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      )
    }
    pauseSlbAnim()
    stopIdleWobble()
  }, [reset, pauseSlbAnim, stopIdleWobble])

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    if (e.touches.length === 1) {
      const dx = e.touches[0].clientX - touch1.current.x
      const dy = e.touches[0].clientY - touch1.current.y
      swipeAccumX.current += Math.abs(dx)
      touch1.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      rotY.current += dx * 0.4
      rotX.current -= dy * 0.4
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(applyTransform)
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      )
      scale.current = Math.min(Math.max(0.5, scale.current * (dist / lastDist.current)), 4)
      lastDist.current = dist
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(applyTransform)
    }
  }, [applyTransform])

  const onTouchEnd = useCallback(() => {
    isDragging.current = false
    resumeSlbAnim()
    startIdleWobble(3500)
    // Plus de navigation au balayage (elle gênait la rotation de la carte) : flèches discrètes à la place.
  }, [resumeSlbAnim, startIdleWobble])

  useEffect(() => {
    const prevent = (e: Event) => { if (isDragging.current) e.preventDefault() }
    document.addEventListener('selectstart', prevent)
    document.addEventListener('mouseup', () => { isDragging.current = false })
    startIdleWobble(1200)
    return () => {
      document.removeEventListener('selectstart', prevent)
      cancelAnimationFrame(rafRef.current)
      stopIdleWobble()
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Portale sur document.body : ce composant est monte au fil de la page
  // (galerie), sous des ancetres avec `contain: layout` (globals.css, LCP) —
  // ca cree un containing block pour position:fixed et recentrait la modale
  // sur le milieu de la PAGE au lieu du milieu de l'ECRAN une fois scrolle,
  // au lieu de rester fixee au viewport comme les autres modales de l'app.
  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="viewer3d-enter" style={{
      position: 'fixed', inset: 0,
      background: bg, zIndex: 9999999,
      display: 'flex', overflow: 'hidden',
    }}>
      <style>{`
        .viewer-layout { display: flex; width: 100%; height: 100%; overflow: hidden; }
        .viewer-zone { flex: 1.2; position: relative; overflow: hidden; background: ${zoneBg}; display: flex; align-items: center; justify-content: center; perspective: 2000px; cursor: grab; user-select: none; -webkit-user-select: none; touch-action: none; }
        .viewer-info { flex: 0.8; padding: 30px; display: flex; flex-direction: column; justify-content: center; background: ${infoBg}; overflow-y: auto; color: ${textColor}; }
        .viewer-card { width: 560px; height: 784px; }
        /* Ombre au sol statique (voir viewer-ground-shadow plus bas) : reutilise
           EXACTEMENT les memes tailles/breakpoints que .viewer-card pour rester
           alignee avec elle a chaque taille d'ecran, sans dupliquer les regles. */
        .viewer-ground-shadow { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); pointer-events: none; z-index: 0; }
        .viewer-ground-shadow > div { position: absolute; left: 8%; right: 8%; bottom: -6%; height: 14%; border-radius: 50%; background: radial-gradient(ellipse, rgba(0,0,0,0.38), rgba(0,0,0,0) 72%); filter: blur(6px); }
        .viewer-card--horizontal { width: min(784px, 54vw) !important; height: min(560px, 38.6vw) !important; }
        .viewer-card--slab { width: 478px !important; height: 784px !important; }
        .viewer-info-handle { display: none; }
        .viewer-info { position: relative; }
        .viewer-info { --vi-px: 30px; --vi-pt: 30px; }
        @media (min-width: 601px) { .viewer-info { border-left: 4px solid var(--v3d-team, transparent); } }
        @media (max-width: 600px) { .viewer-info { --vi-px: 14px; --vi-pt: 18px; } .viewer-layout--info-expanded .viewer-info { --vi-pt: calc(18px + var(--safe-area-inset-top, env(safe-area-inset-top))); } }
        .v3d-head { position: relative; flex-shrink: 0; }
        .v3d-head--team { margin: calc(var(--vi-pt) * -1) calc(var(--vi-px) * -1) 6px; padding: calc(var(--vi-pt) + 4px) var(--vi-px) 20px; overflow: hidden; background: linear-gradient(180deg, var(--v3d-team) 0%, var(--v3d-team) 80%, transparent 100%); }
        .v3d-head--team .v3d-head-in, .v3d-head--team > div, .v3d-head--team > a { position: relative; z-index: 1; }
        .v3d-head--team h2, .v3d-head--team .v3d-dz { color: var(--v3d-ht, #fff) !important; }
        .v3d-head--team .v3d-kicker { display: inline-block; background: var(--v3d-p2, #fff); color: var(--v3d-p2t, #111) !important; padding: 4px 11px; margin-bottom: 8px !important; }
        .v3d-head--team .v3d-var { color: var(--v3d-ht, #fff) !important; border-left: 6px solid var(--v3d-p2, #fff); padding-left: 10px; }
        .v3d-head--team .v3d-dz { opacity: .85; }
        .v3d-var { font-size: 1.55rem; line-height: 1; margin-top: 2px; }
        .v3d-head--team .v3d-kicker { font-size: 12px !important; letter-spacing: 0.14em !important; font-weight: 800 !important; }
        .v3d-jersey { position: absolute; right: 8px; top: -8px; font-family: 'Surfquest', Impact, 'Arial Narrow', sans-serif; font-size: 150px; line-height: 1; color: var(--v3d-ht, #fff); opacity: .16; pointer-events: none; z-index: 0; }
        @media (max-width: 600px) { .v3d-jersey { font-size: 96px; top: 0; } }
        .v3d-band { position: absolute; top: 0; left: 0; right: 0; height: 8px; z-index: 2; }
        .v3d-grid { gap: 12px 16px !important; }
        .v3d-grid > div { border-left: 4px solid var(--v3d-bar, #003DA6); padding-left: 10px; min-width: 0; }
        .v3d-grid > div:nth-child(even) { border-left-color: var(--v3d-bar2, #003DA6); }
        .v3d-grid label { font-size: 10px !important; letter-spacing: 0.1em; }
        .v3d-grid .viewer-info-value { font-size: 18px !important; font-weight: 800 !important; line-height: 1.15; display: block; }
        .viewer-info { justify-content: flex-start !important; }
        .v3d-btns > a, .v3d-btns > button, .v3d-btns > div > button:first-child { transition: background .15s, border-color .15s; }
        .v3d-dk .v3d-btns > a, .v3d-dk .v3d-btns > button, .v3d-dk .v3d-btns > div > button:first-child { background: transparent !important; border: 1px solid rgba(255,255,255,.38) !important; color: #fff !important; }
        .v3d-dk .v3d-btns > a:first-child { background: var(--v3d-team, #003DA6) !important; border-color: var(--v3d-team, #003DA6) !important; color: var(--v3d-ht, #fff) !important; }
        .v3d-btns > button[style*="231, 76, 60"], .v3d-dk .v3d-btns > button[style*="231, 76, 60"] { background: transparent !important; border: 1px solid rgba(255,138,141,.65) !important; color: #ff8a8d !important; }
        .v3d-trade button, .v3d-vrow button { border-radius: 0 !important; }
        .v3d-trade button { border: 1px solid rgba(255,255,255,.38) !important; background: transparent !important; color: #fff !important; padding: 12px !important; text-transform: uppercase; letter-spacing: .08em; font-size: 13px !important; }
        .v3d-dk .v3d-vrow button:not([style*="245, 158, 11"]):not([style*="229, 57, 53"]):not([style*="0, 61, 166"]) { border: 1px solid rgba(255,255,255,.38) !important; background: transparent !important; color: #fff !important; }
        .v3d-vrow button[style*="0, 61, 166"] { background: var(--v3d-team, #003DA6) !important; color: var(--v3d-ht, #fff) !important; border: 1px solid var(--v3d-team, #003DA6) !important; }
        .v3d-vrow button { min-height: 44px; }
        .v3d-btns > div > button[style*="13, 13, 31"] { background: #05080f !important; border: 1px solid rgba(255,255,255,.38) !important; }
        .v3d-dk .v3d-btns > a:hover, .v3d-dk .v3d-btns > button:hover { border-color: #fff !important; }
        .v3d-dk input { border-radius: 0 !important; background: transparent !important; border: 1px solid rgba(255,255,255,.4) !important; color: #fff !important; }
        .viewer-info h2.v3d-name { font-size: clamp(3rem, 5.2vw, 4.6rem) !important; line-height: 0.92; letter-spacing: 0.01em; margin: 6px 0 8px !important; }
        @media (max-width: 600px) { .viewer-info h2.v3d-name { font-size: 2.5rem !important; } .v3d-var { font-size: 1.25rem; } .v3d-grid .viewer-info-value { font-size: 17px !important; } }
        .v3d-btns { grid-template-columns: repeat(3, 1fr) !important; gap: 6px !important; }
        /* Visiteur : 1, 2 ou 4 boutons seulement -> ils se partagent toute la largeur au lieu de laisser une colonne vide */
        .v3d-btns:not(:has(> :nth-child(2))) { grid-template-columns: 1fr !important; }
        .v3d-btns:has(> :nth-child(2)):not(:has(> :nth-child(3))) { grid-template-columns: repeat(2, 1fr) !important; }
        .v3d-btns:has(> :nth-child(4)):not(:has(> :nth-child(5))) { grid-template-columns: repeat(2, 1fr) !important; }
        .v3d-btns > a, .v3d-btns > button, .v3d-btns > div > button:first-child { border-radius: 0 !important; padding: 11px 4px !important; font-size: 12px !important; white-space: normal !important; line-height: 1.15; min-height: 44px; text-align: center; }
        .v3d-btns > div { display: flex; flex-direction: column; } .v3d-btns > div > button:first-child { flex: 1; }
        .v3d-fold { display: flex; align-items: center; gap: 10px; width: 100%; background: none; border: 0; padding: 4px 0; cursor: pointer; font: inherit; text-align: left; }
        .v3d-fold-v { flex: 1; min-width: 0; text-align: right; font-size: 12px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        @media (max-width: 1200px) { .viewer-card { width: 420px; height: 588px; } .viewer-card--horizontal { width: min(560px, 54vw) !important; height: min(400px, 38.6vw) !important; } .viewer-card--slab { width: 359px !important; height: 588px !important; } }
        @media (max-width: 600px) {
          .viewer-layout { flex-direction: column; transition: none; }
          .viewer-zone { flex: 0 0 78%; width: 100% !important; min-height: 0; }
          .viewer-info { flex: 0 0 22%; width: 100% !important; min-height: 0; padding: 18px 14px calc(8px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom))) !important; justify-content: flex-start !important; overflow-y: auto !important; position: relative; }
          .viewer-info h2 { font-size: 1.15rem !important; margin: 2px 0 !important; }
          .viewer-info label { font-size: 10.5px !important; }
          .viewer-info-value { font-size: 13.5px !important; }
          .viewer-card { width: min(300px, 72vw) !important; height: min(420px, 100.8vw) !important; }
          .viewer-card--horizontal { width: min(360px, 86vw) !important; height: min(257px, 61.4vw) !important; }
          .viewer-card--slab { width: min(256px, 61vw) !important; height: min(420px, 100.8vw) !important; }
          .viewer-hint { display: none !important; }
          .viewer-layout--info-expanded .viewer-zone { flex-grow: 0 !important; flex-shrink: 0 !important; flex-basis: 0% !important; opacity: 0; pointer-events: none; }
          .viewer-layout--info-expanded .viewer-info { flex-grow: 0 !important; flex-shrink: 0 !important; flex-basis: 100% !important; padding-top: calc(18px + var(--safe-area-inset-top, env(safe-area-inset-top))) !important; padding-bottom: calc(20px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom))) !important; }
          .viewer-layout { --sheet-h: 22vh; --zone-h: 78vh; --cz: 1; }
          .viewer-zone { flex: 1 1 0 !important; min-height: 0 !important; }
          .viewer-info { flex: 0 0 var(--sheet-h) !important; }
          .viewer-card { scale: var(--cz); }
          .viewer-ground-shadow { transform: none !important; translate: -50% -50%; scale: var(--cz); }
          .viewer-info { overscroll-behavior: contain; transition: none !important; }
          .viewer-zone { transition: none !important; }
          .viewer-card, .viewer-ground-shadow { transition-property: transform, opacity, filter; }
          .viewer-layout--info-expanded .viewer-zone { opacity: 0; pointer-events: none; }
          .viewer-info-handle { position: absolute; top: 11px; left: 0; right: 0; height: 18px; display: flex; align-items: flex-start; justify-content: center; z-index: 3; touch-action: none; }
          .v3d-grip { display: block; width: 38px; height: 4px; background: var(--v3d-ht, #9aa6c0); opacity: .55; }
          .viewer-layout--info-expanded .viewer-info-handle { top: calc(11px + var(--safe-area-inset-top, env(safe-area-inset-top))) !important; }
          .v3d-head { touch-action: none; }
          .v3d-head--team { padding-top: calc(var(--vi-pt) + 22px) !important; }
          .v3d-head:not(.v3d-head--team) { padding-top: 24px; }
        }
      `}</style>
      <button
        onClick={onClose}
        onMouseEnter={() => setCloseHover(true)}
        onMouseLeave={() => setCloseHover(false)}
        style={{
          position: 'absolute', top: 'calc(10px + var(--safe-area-inset-top, env(safe-area-inset-top)))', right: 10, cursor: 'pointer', zIndex: 10001,
          background: closeHover ? '#003DA6' : (dark ? 'rgba(40,40,40,0.95)' : 'rgba(255,255,255,0.95)'),
          color: closeHover ? 'white' : textColor,
          border: closeHover ? '1px solid #003DA6' : `1px solid ${borderColor}`,
          borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: closeHover ? '0 14px' : '0',
          width: closeHover ? 'auto' : 32, height: 32,
          fontSize: closeHover ? 12 : 18, fontWeight: 800,
          whiteSpace: 'nowrap', transition: 'all 0.18s',
        }}
      >
        {closeHover ? T('fermerCetteCarte') : '×'}
      </button>

      <div ref={layoutRef} className={`viewer-layout${sheetFull ? ' viewer-layout--info-expanded' : ''}`}>
        {popup.booklet ? (
          <div className="viewer-zone" style={{ padding: 0, display: 'flex', flexDirection: 'column' }}>
            <BookletViewer
              frontCover={popup.f}
              backCover={popup.b}
              interiorLeft={popup.il}
              interiorRight={popup.ir}
              accent={accent}
              horizontal={!!popup.is_horizontal || popup.format === 'horizontal'}
              patch={!!popup.patch}
            />
          </div>
        ) : (
        <div className="viewer-zone" data-no-ptr="true"
          style={teamColorOf(popup.t) ? { background: `radial-gradient(circle at 50% 45%, color-mix(in srgb, ${teamColorOf(popup.t)} 55%, ${zoneBg}) 0%, ${zoneBg} 68%)` } : undefined}
          onMouseDown={onMouseDown} onMouseMove={onMouseMove}
          onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
          onDoubleClick={onDoubleClick} onWheel={onWheel}
          onTouchStart={onTouchStart} onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          {/* Flèches carte précédente / suivante : fines, discrètes */}
          {([['prev', onPrev], ['next', onNext]] as const).map(([k, fn]) => fn && (
            <button key={k} aria-label={k === 'prev' ? T('cartePrecedente') : T('carteSuivante')} title={k === 'prev' ? T('cartePrecedente') : T('carteSuivante')}
              onClick={e => { e.stopPropagation(); fn() }}
              onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()} onTouchEnd={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}
              style={{
                position: 'absolute', top: '50%', [k === 'prev' ? 'left' : 'right']: 4, transform: 'translateY(-50%)', zIndex: 10,
                width: 36, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'none', border: 'none', cursor: 'pointer', color: textColor, opacity: 0.35, padding: 0,
              }}
              onMouseEnter={e => { e.currentTarget.style.opacity = '0.8' }} onMouseLeave={e => { e.currentTarget.style.opacity = '0.35' }}>
              <svg width="14" height="26" viewBox="0 0 14 26" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="square" aria-hidden>
                <path d={k === 'prev' ? 'M12 2 L2 13 L12 24' : 'M2 2 L12 13 L2 24'} />
              </svg>
            </button>
          ))}
          {/* Slab mode toggle — masqué pour le format "slab" (la photo est déjà le boîtier réel) */}
          {gradeInfo && !isSlabFmt && (
            <button onClick={(e) => { e.stopPropagation(); setSlabMode(s => !s) }} style={{
              position: 'absolute', top: 12, left: 12, zIndex: 10,
              background: slabMode ? gradeInfo.color.top : 'rgba(0,0,0,0.45)',
              color: 'white', border: 'none', borderRadius: 20, padding: '6px 14px',
              fontWeight: 800, fontSize: 11, cursor: 'pointer', backdropFilter: 'blur(4px)',
              transition: '0.2s',
            }}>
              {slabMode ? T('carteSeule') : `🏅 Slab ${gradeInfo.company}`}
            </button>
          )}
          {/* Rotation 90° — petit bouton discret directement sur le panel, a la place
              du gros bouton dans la grille d'actions (voir plus bas : ce slot sert
              maintenant a la suppression de carte). */}
          {!popup.booklet && (
            <button onClick={(e) => { e.stopPropagation(); setLoupeOpen(true) }} title="Loupe" aria-label="Loupe" style={{
              position: 'absolute', bottom: 12, right: 52, zIndex: 10,
              background: 'rgba(0,0,0,0.45)', color: 'white',
              border: 'none', borderRadius: '50%', width: 32, height: 32,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 15, cursor: 'pointer', backdropFilter: 'blur(4px)',
            }}>
              🔍
            </button>
          )}
          {loupeOpen && createPortal(<LoupeOverlay front={popup.fHd || popup.f} back={popup.b !== popup.f ? (popup.bHd || popup.b) : undefined} frontFallback={popup.f} backFallback={popup.b} onClose={() => setLoupeOpen(false)} />, document.body)}
          {!popup.booklet && (
            <button onClick={(e) => { e.stopPropagation(); toggleFlip90() }} title={t('viewer_rotate_title')} style={{
              position: 'absolute', bottom: 12, right: 12, zIndex: 10,
              background: flip90 ? accent : 'rgba(0,0,0,0.45)', color: 'white',
              border: 'none', borderRadius: '50%', width: 32, height: 32,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 15, cursor: 'pointer', backdropFilter: 'blur(4px)',
              transition: '0.2s',
            }}>
              🔄
            </button>
          )}
          {gradeInfo && !slabMode && !isSlabFmt && (
            <div style={{
              position: 'absolute', bottom: 12, left: 12, zIndex: 10,
              background: gradeInfo.color.top, color: gradeInfo.color.text,
              borderRadius: 6, padding: '4px 10px',
              fontFamily: 'Arial, sans-serif', fontWeight: 900, fontSize: 12,
              letterSpacing: '0.5px', pointerEvents: 'none',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
            }}>
              {gradeInfo.company} {gradeInfo.grade}
            </div>
          )}

          {/* Ombre au sol fixe -- ne tourne PAS avec la carte (contrairement a
              l'ancien box-shadow porte par le recto, illisible ou absent des
              qu'on s'ecarte d'une vue de face). Un vrai objet pose sur une
              table projette une ombre qui suit la table, pas l'objet. */}
          <div className={`viewer-ground-shadow viewer-card${popup.is_horizontal ? ' viewer-card--horizontal' : isSlabFmt ? ' viewer-card--slab' : ''}`}>
            <div ref={shadowRef} style={{ willChange: 'transform' }} />
          </div>
          <style>{`.card-idle { transform-style: preserve-3d; }`}</style>
          <div ref={wrapRef} style={{ willChange: 'transform', position: 'relative', zIndex: 1 }}>
            <div ref={idleRef} className="card-idle">
            {slabMode && gradeInfo ? (
              /* ── SLAB VIEW ── */
              (() => {
                const isPSA = gradeInfo.company === 'PSA' || gradeInfo.company === 'GRADE'
                const isBGS = gradeInfo.company === 'BGS' || gradeInfo.company === 'BVG'
                const isSGC = gradeInfo.company === 'SGC'
                const isCGC = gradeInfo.company === 'CGC'
                // Vrai numéro de certification s'il est renseigné, sinon numéro synthétique (visuel)
                const certSeed = (popup.n + popup.y + popup.s).split('').reduce((a, c) => a + c.charCodeAt(0), 0)
                const certNum = popup.cert_number?.trim() || String((certSeed * 7919 + 10000000) % 90000000 + 10000000).slice(0, 8)
                const setLine = [popup.y, popup.br, popup.s].filter(Boolean).join(' ').toUpperCase()

                return (
                  <div ref={cardRef} style={{ position: 'relative', transformStyle: 'preserve-3d', willChange: 'transform' }}>
                    {/* D = 18px slab depth */}
                    <style>{`
                      /* ── 3D WRAPPER (no overflow:hidden — would flatten 3D) ── */
                      .slb-wrap {
                        position: relative;
                        transform-style: preserve-3d;
                        width: 252px;
                      }
                      @media(max-width:1200px){.slb-wrap{width:214px;}}
                      @media(max-width:600px){.slb-wrap{width:162px;}}
                      @media(max-width:600px){
                        .psa2 { border-width: 3px; }
                        .psa2-main { padding: 3px 6px 2px; }
                        .psa2-set  { font-size: 5.5px; }
                        .psa2-name { font-size: 8px; }
                        .psa2-gname{ font-size: 7px; }
                        .psa2-gnum { font-size: 20px; }
                        .psa2-cert { font-size: 6px; }
                        .psa2-bot  { padding: 1px 6px 3px; }
                        .psa2-bc   { font-size: 12px; letter-spacing: -2.5px; }
                        .psa2-logo-p, .psa2-logo-sa { font-size: 8px; }
                        .psa2-logo-box { padding: 1px 4px; }
                        .bgs2-b    { font-size: 18px; }
                        .bgs2-side { width: 22px; }
                        .bgs2-name { font-size: 8px; }
                        .bgs2-gnum { font-size: 24px; }
                      }

                      /* ── FRONT FACE — clear acrylic ── */
                      .slb-front {
                        position: relative;
                        transform: translateZ(18px);
                        transform-style: preserve-3d;
                        border-radius: 6px;
                        overflow: hidden;
                        /* Clear acrylic — barely tinted transparent */
                        background: linear-gradient(158deg,
                          rgba(232,244,255,0.46) 0%,
                          rgba(214,230,254,0.28) 38%,
                          rgba(224,237,255,0.38) 68%,
                          rgba(212,228,252,0.30) 100%
                        );
                        /* Front face: bright edge highlight + soft natural shadow */
                        box-shadow:
                          0 0 0 1px rgba(255,255,255,0.92),
                          0 6px 14px rgba(0,0,0,0.14),
                          0 14px 36px rgba(0,0,0,0.12),
                          0 28px 60px rgba(0,0,0,0.09),
                          0 50px 90px rgba(0,0,0,0.06),
                          inset 0  1px 0 rgba(255,255,255,0.72),
                          inset 1px 0  0 rgba(255,255,255,0.42),
                          inset -1px 0  0 rgba(0,0,0,0.08),
                          inset 0 -1px 0 rgba(0,0,0,0.14);
                        backdrop-filter: blur(4px);
                      }
                      /* Diagonal gloss — simulates polished acrylic surface */
                      .slb-front::before {
                        content: ''; position: absolute; inset: 0; z-index: 3;
                        pointer-events: none; border-radius: 6px;
                        background: linear-gradient(116deg,
                          rgba(255,255,255,0.24) 0%,
                          rgba(255,255,255,0.10) 22%,
                          rgba(255,255,255,0.02) 44%,
                          transparent 58%,
                          rgba(255,255,255,0.04) 80%
                        );
                      }

                      /* ── PLASTIC ZONES on front face ── */
                      .slb-top { padding: 6px 13px 6px; position: relative; z-index: 1; }
                      .slb-mid { padding: 0 15px; position: relative; z-index: 1; }
                      .slb-bot {
                        padding: 11px 15px 15px; position: relative; z-index: 1;
                        display: flex; flex-direction: column; align-items: center; gap: 7px;
                      }

                      /* ── CARD WINDOW — deeply recessed ── */
                      .slb-window {
                        position: relative; overflow: hidden; border-radius: 2px;
                        box-shadow:
                          0 0 0 1px rgba(0,0,0,0.90),
                          inset 0 5px 16px rgba(0,0,0,0.85),
                          inset 4px 0 12px rgba(0,0,0,0.55),
                          inset -4px 0 12px rgba(0,0,0,0.55),
                          inset 0 -5px 14px rgba(0,0,0,0.60);
                      }
                      .slb-window img { display: block; width: 100%; aspect-ratio: 5/7; object-fit: cover; }
                      .slb-sheen {
                        position: absolute; inset: 0; pointer-events: none;
                        background: linear-gradient(to bottom, rgba(255,255,255,0.07) 0%, transparent 20%);
                      }

                      /* ── GOLD ACCENT ── */
                      .slb-gold {
                        width: 65%; height: 1.5px;
                        background: linear-gradient(to right, transparent, rgba(218,178,50,0.70), rgba(242,202,62,1), rgba(218,178,50,0.70), transparent);
                      }
                      .slb-dots { display: flex; gap: 5px; align-items: center; }
                      .slb-dot  { width: 4px; height: 4px; border-radius: 50%; background: rgba(215,170,45,0.50); }

                      /* ── 3D SIDE PANELS (visible when rotating) ── */
                      /* Left — rotates around left edge, goes from z=0 to z=18 */
                      .slb-el {
                        position: absolute; left: 0; top: 0; bottom: 0; width: 18px;
                        transform-origin: left center;
                        transform: rotateY(-90deg);
                        background: linear-gradient(to left,
                          rgba(175,202,235,0.90) 0%,
                          rgba(210,230,252,0.95) 55%,
                          rgba(238,248,255,0.98) 100%
                        );
                      }
                      /* Right */
                      .slb-er {
                        position: absolute; right: 0; top: 0; bottom: 0; width: 18px;
                        transform-origin: right center;
                        transform: rotateY(90deg);
                        background: linear-gradient(to right,
                          rgba(175,202,235,0.90) 0%,
                          rgba(210,230,252,0.95) 55%,
                          rgba(238,248,255,0.98) 100%
                        );
                      }
                      /* Top */
                      .slb-et {
                        position: absolute; left: 0; right: 0; top: 0; height: 18px;
                        transform-origin: top center;
                        transform: rotateX(90deg);
                        background: linear-gradient(to top,
                          rgba(175,202,235,0.90) 0%,
                          rgba(235,246,255,0.98) 100%
                        );
                      }
                      /* Bottom */
                      .slb-eb {
                        position: absolute; left: 0; right: 0; bottom: 0; height: 18px;
                        transform-origin: bottom center;
                        transform: rotateX(-90deg);
                        background: linear-gradient(to bottom,
                          rgba(175,202,235,0.90) 0%,
                          rgba(235,246,255,0.98) 100%
                        );
                      }

                      /* ── GRADING INSERTS — paper labels, no plastic effect ── */

                      /* ── PSA — cadre rouge épais sur fond blanc, grade énorme ── */
                      /* ── PSA — cadre rouge épais, fond blanc, proportions slab réel ── */
                      .psa2 {
                        border: 5px solid #cc1122;
                        border-radius: 2px; overflow: hidden;
                        background: #fff;
                        font-family: Arial, Helvetica, sans-serif;
                        box-shadow: 0 1px 5px rgba(0,0,0,0.25);
                      }
                      .psa2-main {
                        padding: 5px 9px 3px;
                        display: flex; gap: 5px; align-items: flex-start;
                      }
                      .psa2-left {
                        flex: 1; min-width: 0;
                        display: flex; flex-direction: column; gap: 1px;
                      }
                      .psa2-set  { font-size: 7.5px; font-weight: 400; color: #111; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.3; }
                      .psa2-name { font-size: 11px; font-weight: 900; color: #111; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; }
                      .psa2-var  { font-size: 7px; color: #444; text-transform: uppercase; line-height: 1.3; }
                      .psa2-right {
                        display: flex; flex-direction: column;
                        align-items: flex-end; flex-shrink: 0;
                      }
                      .psa2-gname { font-size: 10px; font-weight: 800; color: #111; letter-spacing: 0.3px; line-height: 1.2; }
                      .psa2-gnum  { font-size: 30px; font-weight: 900; color: #111; line-height: 0.95; letter-spacing: -1px; }
                      .psa2-cert  { font-size: 8px; font-weight: 600; color: #111; letter-spacing: 0.3px; line-height: 1.3; }
                      .psa2-bot {
                        display: flex; align-items: center;
                        padding: 1px 9px 5px; gap: 6px;
                      }
                      .psa2-bc {
                        flex: 1; font-family: monospace;
                        font-size: 18px; letter-spacing: -3.5px;
                        color: #111; line-height: 1; overflow: hidden;
                      }
                      .psa2-logo-box {
                        background: linear-gradient(145deg, #ddd, #c4c4c4);
                        border: 0.5px solid #aaa; border-radius: 2px;
                        padding: 2px 5px; flex-shrink: 0;
                        box-shadow: inset 0 1px 0 rgba(255,255,255,0.5), 0 1px 2px rgba(0,0,0,0.15);
                      }
                      .psa2-logo-p  { font-size: 11px; font-weight: 900; font-style: italic; color: #cc1122; }
                      .psa2-logo-sa { font-size: 11px; font-weight: 900; font-style: italic; color: #003DA6; }

                      /* ── BGS / BECKETT (crème, bande noire B à gauche, note sur droite) ── */
                      .bgs2 {
                        background: #f2eed8;
                        border-radius: 3px; overflow: hidden;
                        font-family: Arial, sans-serif;
                        box-shadow: 0 2px 8px rgba(0,0,0,0.40), 0 0 0 0.5px rgba(0,0,0,0.15);
                        display: flex; min-height: 60px;
                        border: 0.5px solid #d8cf9a;
                      }
                      .bgs2-side { width: 34px; background: #111; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
                      .bgs2-b    { font-size: 26px; font-weight: 900; color: #d4a820; font-style: italic; line-height: 1; }
                      .bgs2-body { flex: 1; padding: 5px 8px; display: flex; align-items: stretch; gap: 5px; min-width: 0; }
                      .bgs2-info { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; }
                      .bgs2-set  { font-size: 7px; font-weight: 700; color: #666; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: 0.3px; }
                      .bgs2-name { font-size: 11px; font-weight: 900; color: #111; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
                      .bgs2-sub  { display: grid; grid-template-columns: 1fr 1fr; gap: 1px 6px; }
                      .bgs2-sub-item { font-size: 6.5px; color: #666; font-style: italic; font-weight: 600; text-transform: uppercase; }
                      .bgs2-cert { font-size: 6.5px; color: #999; font-weight: 700; letter-spacing: 0.3px; }
                      .bgs2-grade {
                        display: flex; flex-direction: column; align-items: center; justify-content: center;
                        flex-shrink: 0; padding: 0 6px; border-left: 1px solid #c8b96a;
                        min-width: 52px;
                      }
                      .bgs2-gnum  { font-size: 36px; font-weight: 900; color: #111; line-height: 1; }
                      .bgs2-gname { font-size: 6.5px; font-weight: 800; color: #555; letter-spacing: 0.5px; text-transform: uppercase; text-align: center; margin-top: 2px; }

                      /* ── SGC ── */
                      .sgc2 { background: #fafafa; border-radius: 3px; overflow: hidden; font-family: Arial, sans-serif; box-shadow: 0 2px 8px rgba(0,0,0,0.40), 0 0 0 0.5px rgba(0,0,0,0.15); display: flex; min-height: 60px; }
                      .sgc2-side { width: 26px; background: #006633; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
                      .sgc2-txt  { font-size: 9px; font-weight: 900; color: #fff; letter-spacing: 1px; writing-mode: vertical-rl; transform: rotate(180deg); }
                      .sgc2-body { flex: 1; padding: 5px 8px; display: flex; align-items: center; gap: 5px; min-width: 0; }
                      .sgc2-info { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 2px; }
                      .sgc2-set  { font-size: 7.5px; font-weight: 700; color: #444; text-transform: uppercase; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
                      .sgc2-name { font-size: 11px; font-weight: 900; color: #111; text-transform: uppercase; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; letter-spacing: -0.3px; }
                      .sgc2-var  { font-size: 7px; color: #666; text-transform: uppercase; }
                      .sgc2-cert { font-size: 7px; color: #bbb; font-weight: 700; }
                      .sgc2-gbox { background: #006633; border-radius: 3px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4px 10px; flex-shrink: 0; min-width: 50px; }
                      .sgc2-gnum { font-size: 34px; font-weight: 900; color: #fff; line-height: 1; }
                      .sgc2-gname{ font-size: 6.5px; font-weight: 800; color: rgba(255,255,255,0.85); text-transform: uppercase; margin-top: 2px; }

                      /* ── CGC ── */
                      .cgc2 { background: #fff; border-radius: 3px; overflow: hidden; font-family: Arial, sans-serif; box-shadow: 0 2px 8px rgba(0,0,0,0.40), 0 0 0 0.5px rgba(0,0,0,0.15); }
                      .cgc2-top  { background: #0039a6; padding: 4px 10px; display: flex; justify-content: space-between; align-items: center; min-height: 28px; }
                      .cgc2-brand{ font-size: 14px; font-weight: 900; color: #fff; letter-spacing: 2px; }
                      .cgc2-gnum { font-size: 24px; font-weight: 900; color: #fff; line-height: 1; }
                      .cgc2-body { padding: 5px 10px; display: flex; justify-content: space-between; align-items: center; gap: 4px; min-height: 32px; }
                      .cgc2-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
                      .cgc2-set  { font-size: 7.5px; font-weight: 700; color: #444; text-transform: uppercase; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
                      .cgc2-name { font-size: 11px; font-weight: 900; color: #111; text-transform: uppercase; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
                      .cgc2-var  { font-size: 7px; color: #666; text-transform: uppercase; }
                      .cgc2-right{ display: flex; flex-direction: column; align-items: flex-end; gap: 2px; flex-shrink: 0; }
                      .cgc2-gname{ font-size: 8px; font-weight: 800; color: #0039a6; }
                      .cgc2-cert { font-size: 6.5px; color: #bbb; font-weight: 700; }
                    `}</style>

                    <div ref={slbWrapRef} className="slb-wrap">
                      {/* ── FRONT FACE ── */}
                      <div className="slb-front">
                        {/* Label zone — plastic top */}
                        <div className="slb-top">
                          {isPSA && (
                            <div className="psa2">
                              <div className="psa2-main">
                                <div className="psa2-left">
                                  <span className="psa2-set">{setLine}</span>
                                  <span className="psa2-name">{popup.n.toUpperCase()}</span>
                                  {popup.v && <span className="psa2-var">{popup.v.toUpperCase()}</span>}
                                </div>
                                <div className="psa2-right">
                                  <span className="psa2-gname">{gradeInfo.label}</span>
                                  <span className="psa2-gnum">{gradeInfo.grade}</span>
                                  <span className="psa2-cert">{certNum}</span>
                                </div>
                              </div>
                              <div className="psa2-bot">
                                <span className="psa2-bc">{'|||||||||||||||||||||||||||||||'}</span>
                                <div className="psa2-logo-box">
                                  <span className="psa2-logo-p">P</span><span className="psa2-logo-sa">SA</span>
                                </div>
                              </div>
                            </div>
                          )}
                          {isBGS && (
                            <div className="bgs2">
                              <div className="bgs2-side"><span className="bgs2-b">B</span></div>
                              <div className="bgs2-body">
                                <div className="bgs2-info">
                                  <span className="bgs2-set">{setLine}</span>
                                  <span className="bgs2-name">{popup.n.toUpperCase()}</span>
                                  <div className="bgs2-sub">
                                    <span className="bgs2-sub-item">CENTERING —</span>
                                    <span className="bgs2-sub-item">CORNERS —</span>
                                    <span className="bgs2-sub-item">EDGES —</span>
                                    <span className="bgs2-sub-item">SURFACE —</span>
                                  </div>
                                  <span className="bgs2-cert">{certNum}</span>
                                </div>
                                <div className="bgs2-grade">
                                  <span className="bgs2-gnum">{gradeInfo.grade}</span>
                                  <span className="bgs2-gname">{gradeInfo.label}</span>
                                </div>
                              </div>
                            </div>
                          )}
                          {isSGC && (
                            <div className="sgc2">
                              <div className="sgc2-side"><span className="sgc2-txt">SGC</span></div>
                              <div className="sgc2-body">
                                <div className="sgc2-info">
                                  <span className="sgc2-set">{setLine}</span>
                                  <span className="sgc2-name">{popup.n.toUpperCase()}</span>
                                  {popup.v && <span className="sgc2-var">{popup.v.toUpperCase()}</span>}
                                  <span className="sgc2-cert">{certNum}</span>
                                </div>
                                <div className="sgc2-gbox">
                                  <span className="sgc2-gnum">{gradeInfo.grade}</span>
                                  <span className="sgc2-gname">{gradeInfo.label}</span>
                                </div>
                              </div>
                            </div>
                          )}
                          {isCGC && (
                            <div className="cgc2">
                              <div className="cgc2-top">
                                <span className="cgc2-brand">CGC</span>
                                <span className="cgc2-gnum">{gradeInfo.grade}</span>
                              </div>
                              <div className="cgc2-body">
                                <div className="cgc2-info">
                                  <span className="cgc2-set">{setLine}</span>
                                  <span className="cgc2-name">{popup.n.toUpperCase()}</span>
                                  {popup.v && <span className="cgc2-var">{popup.v.toUpperCase()}</span>}
                                </div>
                                <div className="cgc2-right">
                                  <span className="cgc2-gname">{gradeInfo.label}</span>
                                  <span className="cgc2-cert">{certNum}</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Card window */}
                        <div className="slb-mid">
                          <div className="slb-window">
                            {/* La miniature de la grille (déjà en cache) sert de fond le temps que la version HD arrive : sans ça, sur connexion lente, la carte s'affichait, disparaissait puis réapparaissait. La HD reste l'image affichée. */}
                            <img src={popup.fHd || popup.f} onError={e => { const i = e.currentTarget; if (!i.dataset.fb) { i.dataset.fb = "1"; i.src = popup.f } }} draggable={false} alt={popup.n} style={popup.fHd ? { backgroundImage: `url(${JSON.stringify(popup.f)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined} />
                            <div className="slb-sheen" />
                          </div>
                        </div>

                        {/* Bottom plastic + gold accent */}
                        <div className="slb-bot">
                          <div className="slb-gold" />
                          <div className="slb-dots">
                            <div className="slb-dot" />
                            <div className="slb-dot" style={{opacity:0.65,width:'3px',height:'3px'}} />
                            <div className="slb-dot" style={{opacity:0.38,width:'2.5px',height:'2.5px'}} />
                          </div>
                        </div>
                      </div>

                      {/* ── 3D SIDE PANELS — acrylic edges visible when rotating ── */}
                      <div className="slb-el" />
                      <div className="slb-er" />
                      <div className="slb-et" />
                      <div className="slb-eb" />
                    </div>
                  </div>
                )
              })()
            ) : (
              /* ── CARD VIEW (original) ── */
              /* Le format "slab" est plus épais : demi-profondeur devant/derrière + 4 tranches acryliques */
              (() => {
                // Demi-épaisseur (px) — slab ≈ 22px, carte normale ≈ 6px. Verifie
                // visuellement (angles normaux + quasi-profil, fond clair et
                // sombre) avant d'ajuster ces valeurs -- un essai precedent avait
                // l'air correct en theorie mais rendait mal en pratique.
                const half = isSlabFmt ? 11 : (popup.patch ? 6 : 3) // carte patch = 2 fois l'épaisseur d'une carte normale (comme un booklet fermé)
                const edge = isSlabFmt ? (
                  <>
                    {/* Tranches translucides (visibles à la rotation) */}
                    {/* transformOrigin 'center center' + position decalee de -half
                        (au lieu de 'left center' + position a 0) : voir le
                        commentaire detaille sur la version carte normale
                        ci-dessous -- meme correction geometrique ici. */}
                    <div style={{ position: 'absolute', left: -half, top: 0, bottom: 0, width: half * 2, transformOrigin: 'center center', transform: 'rotateY(-90deg)', background: 'linear-gradient(to left, rgba(175,202,235,0.85), rgba(238,248,255,0.97))', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }} />
                    <div style={{ position: 'absolute', right: -half, top: 0, bottom: 0, width: half * 2, transformOrigin: 'center center', transform: 'rotateY(90deg)', background: 'linear-gradient(to right, rgba(175,202,235,0.85), rgba(238,248,255,0.97))', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }} />
                    <div style={{ position: 'absolute', left: 0, right: 0, top: -half, height: half * 2, transformOrigin: 'center center', transform: 'rotateX(90deg)', background: 'linear-gradient(to top, rgba(175,202,235,0.85), rgba(238,248,255,0.97))', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }} />
                    <div style={{ position: 'absolute', left: 0, right: 0, bottom: -half, height: half * 2, transformOrigin: 'center center', transform: 'rotateX(-90deg)', background: 'linear-gradient(to bottom, rgba(175,202,235,0.85), rgba(238,248,255,0.97))', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }} />
                  </>
                ) : (
                  <>
                    {/* LA vraie cause du "on dirait 2 epaisseurs / une face pas collee
                        a la tranche" : avec transformOrigin:'left center' (pivot sur
                        le BORD de la tranche, a x=0) et une boite allant de x=0 a
                        x=half*2, la rotation de -90° envoie la tranche de z=0 a
                        z=half*2 -- alors que le recto est a z=+half et le verso a
                        z=-half (boite centree sur z=0). La tranche etait donc
                        entierement decalee vers l'avant : elle depassait le recto
                        de "half" ET laissait un vide de "half" avant d'atteindre le
                        verso. Fix : boite centree sur le bord de la carte
                        (left:-half, width:half*2) + pivot au CENTRE de cette boite
                        (qui tombe alors exactement sur le bord, x=0) -- la tranche
                        va alors bien de z=-half a z=+half, collee aux deux faces. */}
                    <div style={{ position: 'absolute', left: -half, top: 0, bottom: 0, width: half * 2, transformOrigin: 'center center', transform: 'rotateY(-90deg)', background: '#f4f1e6', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }} />
                    <div style={{ position: 'absolute', right: -half, top: 0, bottom: 0, width: half * 2, transformOrigin: 'center center', transform: 'rotateY(90deg)', background: '#f4f1e6', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }} />
                    <div style={{ position: 'absolute', left: 0, right: 0, top: -half, height: half * 2, transformOrigin: 'center center', transform: 'rotateX(90deg)', background: '#f4f1e6', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }} />
                    <div style={{ position: 'absolute', left: 0, right: 0, bottom: -half, height: half * 2, transformOrigin: 'center center', transform: 'rotateX(-90deg)', background: '#f4f1e6', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }} />
                  </>
                )
                return (
              <div ref={cardRef} className={`viewer-card${popup.is_horizontal ? ' viewer-card--horizontal' : isSlabFmt ? ' viewer-card--slab' : ''}`} style={{
                position: 'relative', transformStyle: 'preserve-3d', willChange: 'transform',
              }}>
                {edge}
                {half > 0 && (
                  <>
                    {/* Doublure blanche derriere le recto et le verso : a une
                        rotation combinant les deux axes (X et Y, comme le
                        balancement idle), un mince interstice entre les 4
                        tranches (qui ne couvrent que les 4 cotes, pas les coins)
                        pouvait laisser voir le fond de la page a travers -- d'ou
                        l'impression de carte qui "se fond" avec le fond. Une
                        doublure opaque exactement derriere chaque face comble cet
                        interstice avec du blanc carton plutot que par le fond. */}
                    <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', background: '#f4f1e6', transform: `rotateY(180deg) translateZ(${-half}px)` }} />
                    <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', background: '#f4f1e6', transform: `translateZ(${-half}px)` }} />
                  </>
                )}
                {/* Plus d'ombre portee par la carte elle-meme -- remplacee par
                    l'ombre au sol fixe (viewer-ground-shadow) juste au-dessus,
                    qui reste lisible a n'importe quel angle de rotation. */}
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', overflow: 'hidden', transform: half ? `translateZ(${half}px)` : undefined }}>
                  <img src={popup.fHd || popup.f} onError={e => { const i = e.currentTarget; if (!i.dataset.fb) { i.dataset.fb = "1"; i.src = popup.f } }} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...(popup.fHd ? { backgroundImage: `url(${JSON.stringify(popup.f)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}) }} alt={popup.n} />
                  <div ref={glareRef} aria-hidden style={{ position: 'absolute', inset: 0, mixBlendMode: 'soft-light', pointerEvents: 'none', opacity: 0 }} />
                </div>
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: `rotateY(180deg)${half ? ` translateZ(${half}px)` : ''}`, overflow: 'hidden' }}>
                  {popup.b !== popup.f
                    ? <img src={popup.bHd || popup.b} onError={e => { const i = e.currentTarget; if (!i.dataset.fb) { i.dataset.fb = "1"; i.src = popup.b } }} draggable={false} style={backFaceImgStyle(!!popup.is_horizontal, popup.verso_is_horizontal ?? !!popup.is_horizontal)} alt={popup.n} />
                    /* pas de photo de verso : dos Memorabilius par defaut (au lieu de remontrer le recto) */
                    : <img src="/card-back.png" draggable={false} style={backFaceImgStyle(!!popup.is_horizontal, false)} alt="" />}
                </div>
              </div>
                )
              })()
            )}
            </div>{/* /card-idle */}
          </div>
          <p className="viewer-hint" style={{ position: 'absolute', bottom: 8, left: '50%', transform: 'translateX(-50%)', fontSize: 10, color: '#bbb', whiteSpace: 'nowrap', pointerEvents: 'none' }}>
            {T('glisserScrollPourZoomer')}
          </p>
        </div>
        )}

        <div ref={infoRef} data-no-ptr="true" className={dark ? 'viewer-info v3d-dk' : 'viewer-info'} style={teamVars(popup.t, accent) as React.CSSProperties | undefined}>
          <div className="viewer-info-handle" aria-hidden><span className="v3d-grip" /></div>
          <div className="v3d-band" style={{ background: teamColorOf(popup.t) ? 'var(--v3d-p2)' : `linear-gradient(90deg, ${accent} 62%, ${accent} 62%)` }} />
          <div className={teamColorOf(popup.t) ? 'v3d-head v3d-head--team' : 'v3d-head'} style={teamColorOf(popup.t) ? { ['--v3d-team' as string]: teamColorOf(popup.t)!, ['--v3d-ht' as string]: onTeamColor(teamColorOf(popup.t)!) } : undefined}>
          {jersey && <span className="v3d-jersey" aria-hidden>{jersey}</span>}
          <div className="v3d-kicker" style={{ color: teamColorOf(popup.t) ? undefined : accent, fontWeight: 900, fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 2 }}>{popup.t}</div>
          <Link href={`/joueur/${playerSlug(popup.n)}`} style={{ textDecoration: 'none', color: 'inherit' }}
            onMouseEnter={e => (e.currentTarget.querySelector('h2')!.style.textDecoration = 'underline')}
            onMouseLeave={e => (e.currentTarget.querySelector('h2')!.style.textDecoration = 'none')}
          >
            <h2 className="da-display v3d-name" style={{ margin: '4px 0', cursor: 'pointer' }}>{popup.n}</h2>
          </Link>
          <div className="v3d-var da-display" style={{ color: accent, marginBottom: 6 }}>{popup.v}</div>
          {popup.isManuelle && (popup.beckett_designation || popup.y || popup.br || popup.s) && (
            <div className="v3d-dz" style={{ fontSize: 11, color: metaColor, marginBottom: 8, lineHeight: 1.4 }}>
              {popup.beckett_designation ||
                [popup.y, popup.br, popup.s, popup.v, popup.card_number ? `#${popup.card_number}` : '', popup.n].filter(Boolean).join(' ')}
            </div>
          )}
          </div>
          {getTags(popup)}
          {popup.jeu && <TcgInfoBlock card={popup} metaColor={metaColor} textColor={textColor} borderColor={borderColor} />}
          <div className="v3d-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, borderTop: `1px solid ${borderColor}`, marginTop: 10, paddingTop: 10, ...(teamColorOf(popup.t) ? {} : { ['--v3d-bar' as string]: accent, ['--v3d-bar2' as string]: accent }) }}>
            {[
              ...(popup.jeu ? [] : [[T('annee'), popup.y], [T('numerotation'), popup.num || 'N/A']]),
              [isMemo ? 'Taille' : 'Grade', isMemo ? (popup.g || '—') : popup.g],
              ...(popup.jeu ? [[T('annee'), popup.y]] : [['Collection', `${popup.br} ${popup.s}`]]),
              ...((popup.quantite || 1) > 1 ? [['Exemplaires', `×${popup.quantite}`]] : []),
            ].map(([l, v]) => (
              <div key={l}>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 800, color: metaColor, textTransform: 'uppercase' }}>{l}</label>
                <span className="viewer-info-value" style={{ fontSize: 12, fontWeight: 700, color: textColor }}>{v}</span>
              </div>
            ))}
            {isMemo && popup.v?.trim() && (
              <div>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 800, color: metaColor, textTransform: 'uppercase' }}>Variation</label>
                <span className="viewer-info-value" style={{ fontSize: 12, fontWeight: 700, color: textColor }}>{popup.v}</span>
              </div>
            )}
            {isMemo && popup.cert_number?.trim() && (
              <div>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 800, color: metaColor, textTransform: 'uppercase' }}>{T('signePar')}</label>
                <span className="viewer-info-value" style={{ fontSize: 12, fontWeight: 700, color: textColor }}>{popup.cert_number}</span>
              </div>
            )}
            {popup.notes_perso_public && popup.notes_perso?.trim() && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 800, color: metaColor, textTransform: 'uppercase' }}>{T('noteDuCollectionneur')}</label>
                <span className="viewer-info-value" style={{ fontSize: 12, fontWeight: 700, color: textColor }}>{popup.notes_perso}</span>
              </div>
            )}
            {isMemo && popup.card_number?.trim() && (
              <div>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 800, color: metaColor, textTransform: 'uppercase' }}>🏷️ Patch</label>
                <span className="viewer-info-value" style={{ fontSize: 12, fontWeight: 700, color: textColor }}>{popup.card_number}</span>
              </div>
            )}
          </div>

          {/* Localisation physique */}
          {popup.isManuelle && popup.storage_binder && (
            <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: metaColor }}>
              <span>📍</span>
              <span style={{ fontWeight: 700 }}>{popup.storage_binder}</span>
              {popup.storage_page && <span>· p.{popup.storage_page}</span>}
              {popup.storage_slot && <span>· {popup.storage_slot}</span>}
            </div>
          )}

          {/* Ma collection — owner seulement. Une carte peut appartenir à plusieurs collections. */}
          {isOwner && userId && (onCollectionsChange || onCollectionTagChange) && (
            <div style={{ marginTop: 10, borderTop: `1px solid ${borderColor}`, paddingTop: 10 }}>
              <button type="button" className="v3d-fold" onClick={() => setColOpen(o => !o)} aria-expanded={colOpen} style={{ color: textColor }}>
                <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: metaColor }}>{T('mesCollections')}</span>
                <span className="v3d-fold-v" style={{ color: textColor }}>{(popup.collections && popup.collections.length) ? popup.collections.join(', ') : (tagInput || '—')}</span>
                <i style={{ fontStyle: 'normal', color: metaColor }}>{colOpen ? '▴' : '▾'}</i>
              </button>
              {colOpen && (onCollectionsChange ? (
                <CollectionMultiSelect
                  userId={userId}
                  cardKey={popup.f}
                  value={popup.collections || []}
                  allTags={allCollectionTags || []}
                  onChange={(next) => onCollectionsChange(popup, next)}
                />
              ) : (
                <CollectionTagSelect
                  userId={userId}
                  value={tagInput}
                  onChange={async (tag) => { setTagInput(tag); setTagSaving(true); await onCollectionTagChange!(popup, tag); setTagSaving(false) }}
                />
              ))}
            </div>
          )}

          {/* Setlist — owner only (DB + CSV) */}
          {isOwner && userId && (
            <div style={{ marginTop: 10, borderTop: `1px solid ${borderColor}`, paddingTop: 10 }}>
              <label style={{ display: 'block', fontSize: 9, fontWeight: 800, color: metaColor, textTransform: 'uppercase', marginBottom: 6 }}>
                🃏 Setlist
              </label>

              {setPlacement === 'loading' ? (
                <span style={{ fontSize: 11, color: metaColor }}>…</span>
              ) : setPlacement ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Link href={`/setlist/${setPlacement.set_id}`} style={{ fontSize: 11, fontWeight: 800, color: accent, textDecoration: 'none' }}>
                    {setPlacement.set_name}
                    {setPlacement.set_year && <span style={{ fontWeight: 400, color: metaColor, marginLeft: 4 }}>({setPlacement.set_year})</span>}
                  </Link>
                  <button onClick={openPicker}
                    style={{ fontSize: 10, padding: '2px 7px', borderRadius: 6, border: `1px solid ${borderColor}`, background: 'none', color: metaColor, cursor: 'pointer' }}>
                    Changer
                  </button>
                  <button onClick={removeSetEntry}
                    style={{ fontSize: 10, padding: '2px 6px', borderRadius: 6, border: 'none', background: 'none', color: '#e74c3c', cursor: 'pointer', fontWeight: 800 }}>
                    ✕
                  </button>
                </div>
              ) : (
                <button onClick={openPicker}
                  style={{ fontSize: 11, padding: '5px 10px', borderRadius: 8, border: `1.5px dashed ${borderColor}`, background: 'none', color: metaColor, cursor: 'pointer', width: '100%', textAlign: 'left' }}>
                  {T('placerDansUnSet')}
                </button>
              )}

              {setPlacement === null && popup.id_manuelle && (
                <PlacementHelp
                  card={{ n: popup.n || '', y: popup.y || '', br: popup.br || '', s: popup.s || '', v: popup.v || '', card_number: popup.card_number, collection_tag: popup.collection_tag }}
                  cardId={String(popup.id_manuelle)}
                  metaColor={metaColor} borderColor={borderColor} accent={accent}
                  onPlaced={async (entryId, st) => {
                    await supabase.from('cartes_manuelles').update({ set_entry_id: entryId }).eq('id', popup.id_manuelle)
                    await supabase.from('user_set_completion').upsert({ user_id: userId, entry_id: entryId, manually_checked: true, matched_card_key: popup.f || null }, { onConflict: 'user_id,entry_id' })
                    const placement: SetPlacementData = { entry_id: entryId, set_id: st.id, set_name: st.name, set_year: st.year, set_brand: st.brand, set_sport: st.sport || '' }
                    try { localStorage.setItem(placementCacheKey(userId!), JSON.stringify(placement)) } catch {}
                    setSetPlacement(placement)
                  }}
                />
              )}

              {setPickerOpen && (
                <div style={{ marginTop: 8, background: dark ? '#1e1e1e' : '#f4f4f4', borderRadius: 12, border: `1px solid ${borderColor}`, overflow: 'hidden' }}>

                  {/* ── Étape 1 : recherche du set ── */}
                  {setPickerStep === 'search' && (
                    <>
                      {/* Barre de recherche */}
                      <div style={{ display: 'flex', gap: 6, padding: '10px 10px 8px', borderBottom: `1px solid ${borderColor}` }}>
                        <input type="text" placeholder={T('annee')}
                          value={setPickerYear}
                          onChange={e => {
                            setSetPickerYear(e.target.value)
                            if (setPickerTimerRef.current) clearTimeout(setPickerTimerRef.current)
                            setPickerTimerRef.current = setTimeout(() => searchSets(setPickerSearch, e.target.value), 300)
                          }}
                          style={{ width: 54, padding: '5px 7px', borderRadius: 6, border: `1px solid ${borderColor}`, fontSize: 11, background: dark ? '#2a2a2a' : 'white', color: textColor }}
                        />
                        <input type="text" placeholder={T('nomDuSet')}
                          value={setPickerSearch} autoFocus
                          onChange={e => {
                            setSetPickerSearch(e.target.value)
                            if (setPickerTimerRef.current) clearTimeout(setPickerTimerRef.current)
                            setPickerTimerRef.current = setTimeout(() => searchSets(e.target.value, setPickerYear), 300)
                          }}
                          style={{ flex: 1, padding: '5px 7px', borderRadius: 6, border: `1px solid ${borderColor}`, fontSize: 11, background: dark ? '#2a2a2a' : 'white', color: textColor }}
                        />
                        <button onClick={() => setSetPickerOpen(false)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: metaColor, fontSize: 14, lineHeight: 1, padding: '0 2px' }}>✕</button>
                      </div>

                      {/* Suggestions (avant toute saisie) */}
                      {setPickerSearch.length < 2 && setPickerYear.length < 4 && setPickerSuggestions.length > 0 && (
                        <div>
                          <div style={{ fontSize: 9, fontWeight: 800, color: metaColor, textTransform: 'uppercase', letterSpacing: '0.5px', padding: '8px 10px 4px' }}>
                            Suggestions
                          </div>
                          {setPickerSuggestions.map(s => (
                            <button key={s.id} onClick={() => selectSet(s)}
                              style={{ width: '100%', textAlign: 'left', padding: '7px 10px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 11, color: dark ? '#eee' : '#111', display: 'flex', alignItems: 'center', gap: 6, borderBottom: `1px solid ${borderColor}` }}>
                              {sportEmoji(s.sport) && <span style={{ fontSize: 14, flexShrink: 0 }}>{sportEmoji(s.sport)}</span>}
                              <span style={{ flex: 1, fontWeight: 700 }}>{s.name}</span>
                              {s.total_cards > 0 && <span style={{ color: metaColor, flexShrink: 0, fontSize: 10 }}>{s.total_cards.toLocaleString()}</span>}
                              {s.brand && <span style={{ color: accent, fontSize: 10, flexShrink: 0 }}>{s.brand}</span>}
                              <span style={{ color: metaColor, fontSize: 13, flexShrink: 0 }}>›</span>
                            </button>
                          ))}
                          <div style={{ fontSize: 10, color: metaColor, padding: '6px 10px', textAlign: 'center' }}>
                            {T('tapePourChercherTous')}
                          </div>
                        </div>
                      )}

                      {/* Résultats de recherche */}
                      {(setPickerSearch.length >= 2 || setPickerYear.length >= 4) && (
                        setPickerResults.length === 0 ? (
                          <div style={{ fontSize: 11, color: metaColor, textAlign: 'center', padding: '12px 0' }}>{T('aucunResultat')}</div>
                        ) : (
                          <div style={{ maxHeight: 180, overflowY: 'auto' }}>
                            {setPickerResults.map(s => (
                              <button key={s.id} onClick={() => selectSet(s)}
                                style={{ width: '100%', textAlign: 'left', padding: '7px 10px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 11, color: dark ? '#eee' : '#111', display: 'flex', alignItems: 'center', gap: 6, borderBottom: `1px solid ${borderColor}` }}>
                                {sportEmoji(s.sport) && <span style={{ fontSize: 14, flexShrink: 0 }}>{sportEmoji(s.sport)}</span>}
                                <span style={{ flex: 1, fontWeight: 700 }}>{s.name}</span>
                                {s.year && <span style={{ color: metaColor, flexShrink: 0, fontSize: 10 }}>{s.year}</span>}
                                {s.brand && <span style={{ color: accent, fontSize: 10, flexShrink: 0 }}>{s.brand}</span>}
                                <span style={{ color: metaColor, fontSize: 13, flexShrink: 0 }}>›</span>
                              </button>
                            ))}
                          </div>
                        )
                      )}

                      {setPickerSearch.length < 2 && setPickerYear.length < 4 && setPickerSuggestions.length === 0 && (
                        <div style={{ fontSize: 11, color: metaColor, textAlign: 'center', padding: '12px 0' }}>
                          {T('tapeLeNomOu')}
                        </div>
                      )}
                    </>
                  )}

                </div>
              )}
            </div>
          )}

          {/* ── Modal plein écran Étape 2 : setlist complète ── */}
          {setPickerOpen && setPickerStep === 'entries' && setPickerSelectedSet && createPortal(
            (() => {
              const mob = typeof window !== 'undefined' && window.innerWidth < 600
              const bg  = dark ? '#111' : '#f5f5f5'
              const card= dark ? '#1e1e1e' : '#fff'
              const grn = '#22c55e'
              const mBg = dark ? '#0d1f12' : '#f0fdf4'
              const mBd = dark ? '#1a3a22' : '#bbf7d0'
              const mTx = dark ? '#4ade80' : '#15803d'

              const ER = ({ e, hi }: { e: SetEntryRow; hi: boolean }) => {
                const saving = setPickerSaving === e.id
                return (
                  <div
                    onClick={() => !saving && confirmEntry(e)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '10px 16px',
                      borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f0f0f0'}`,
                      background: hi ? (dark ? '#0d2018' : '#f0fdf4') : 'transparent',
                      borderLeft: `3px solid ${hi ? grn : 'transparent'}`,
                      cursor: saving ? 'default' : 'pointer',
                      opacity: saving ? 0.5 : 1,
                      transition: 'background .12s',
                    }}
                    onMouseEnter={ev => { if (!saving) (ev.currentTarget as HTMLElement).style.background = hi ? (dark ? '#122818' : '#dcfce7') : (dark ? '#222' : '#fafafa') }}
                    onMouseLeave={ev => { (ev.currentTarget as HTMLElement).style.background = hi ? (dark ? '#0d2018' : '#f0fdf4') : 'transparent' }}
                  >
                    <span style={{ width: 36, textAlign: 'right', fontSize: 13, fontWeight: 700, color: dark ? '#555' : '#ccc', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                      {e.card_number || '—'}
                    </span>
                    {e.image_url
                      ? <img src={e.image_url} alt="" style={{ width: 34, height: 48, objectFit: 'cover', borderRadius: 5, flexShrink: 0, boxShadow: '0 2px 6px rgba(0,0,0,.2)' }} />
                      : <div style={{ width: 34, height: 48, borderRadius: 5, background: dark ? '#2a2a2a' : '#eee', flexShrink: 0 }} />
                    }
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: hi ? 700 : 500, color: hi ? (dark ? '#86efac' : '#15803d') : (dark ? '#ddd' : '#111'), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {e.player_name}
                        {e.is_rc && <span style={{ marginLeft: 6 }}><TagIcon kind="rc" h={20} /></span>}
                      </div>
                      <div style={{ fontSize: 12, marginTop: 2, color: e.variation ? accent : (dark ? '#444' : '#ccc'), fontWeight: e.variation ? 700 : 400 }}>
                        {e.variation || 'Base'}
                      </div>
                    </div>
                    {hi && <span style={{ fontSize: 18, flexShrink: 0 }}>✓</span>}
                  </div>
                )
              }

              const isSearching = setPickerEntrySearch.trim().length >= 2
              const matchIds = new Set(setPickerEntryMatches.map(e => e.id))

              return (
                <div style={{ position: 'fixed', inset: 0, zIndex: 99999999, display: 'flex', flexDirection: 'column', background: bg, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>

                  {/* ── Nav ── */}
                  <div style={{ background: card, borderBottom: `1px solid ${dark ? '#2a2a2a' : '#e8e8e8'}`, padding: '0 16px', height: 52, paddingTop: 'var(--safe-area-inset-top, env(safe-area-inset-top))', boxSizing: 'content-box', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                    <button onClick={() => setSetPickerStep('search')}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: accent, fontSize: 14, fontWeight: 700, padding: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
                      ← Changer
                    </button>
                    <span style={{ flex: 1, fontSize: 15, fontWeight: 800, color: dark ? '#eee' : '#111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'center' }}>
                      {setPickerSelectedSet.name}
                    </span>
                    <button onClick={() => setSetPickerOpen(false)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: dark ? '#666' : '#aaa', fontSize: 22, lineHeight: 1, padding: 0 }}>
                      ×
                    </button>
                  </div>

                  {/* ── Info carte + set ── */}
                  <div style={{ background: card, margin: '12px 12px 0', borderRadius: 16, boxShadow: dark ? '0 4px 20px rgba(0,0,0,.4)' : '0 4px 20px rgba(0,0,0,.08)', flexShrink: 0, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', gap: 14, padding: '16px 16px 12px' }}>
                      {popup.f && (
                        <div style={{ width: mob ? 52 : 68, height: mob ? 73 : 96, flexShrink: 0, perspective: '500px' }}>
                          <div style={{ width: '100%', height: '100%', transform: 'rotateY(-12deg) rotateX(6deg)', boxShadow: dark ? '5px 8px 24px rgba(0,0,0,.7)' : '4px 6px 18px rgba(0,0,0,.25)' }}>
                            <img src={popup.f} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6 }} />
                          </div>
                        </div>
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: dark ? '#888' : '#aaa', textTransform: 'uppercase' as const, letterSpacing: '0.5px', marginBottom: 4 }}>
                          {T('placerDansCeSet')}
                        </div>
                        <div style={{ fontSize: mob ? 16 : 19, fontWeight: 900, color: dark ? '#f0f0f0' : '#0a0a0a', lineHeight: 1.2, marginBottom: 6 }}>
                          {popup.n}
                          {popup.v && <span style={{ fontSize: 13, fontWeight: 600, color: accent, marginLeft: 8 }}>{popup.v}</span>}
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' as const }}>
                          {setPickerSelectedSet.year && (
                            <span style={{ fontSize: 12, color: dark ? '#888' : '#888', fontWeight: 600 }}>{setPickerSelectedSet.year}</span>
                          )}
                          {setPickerSelectedSet.brand && (
                            <span style={{ fontSize: 12, color: accent, fontWeight: 700, background: dark ? accent + '22' : accent + '15', borderRadius: 6, padding: '1px 7px' }}>{setPickerSelectedSet.brand}</span>
                          )}
                          {setPickerSelectedSet.total_cards > 0 && (
                            <span style={{ fontSize: 12, color: dark ? '#555' : '#bbb', fontWeight: 600 }}>{T('cartes', { v0: setPickerSelectedSet.total_cards.toLocaleString() })}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Barre de recherche */}
                    <div style={{ padding: '0 12px 12px', position: 'relative' }}>
                      <span style={{ position: 'absolute', left: 24, top: '50%', transform: 'translateY(-50%)', fontSize: 16, color: dark ? '#555' : '#bbb', pointerEvents: 'none' }}>🔍</span>
                      <input type="text" autoFocus
                        placeholder={T('chercherJoueurNumero')}
                        value={setPickerEntrySearch}
                        onChange={ev => {
                          const v = ev.target.value
                          setSetPickerEntrySearch(v)
                          if (setPickerEntryTimerRef.current) clearTimeout(setPickerEntryTimerRef.current)
                          if (v.trim().length >= 2) {
                            setSetPickerEntryLoading(true)
                            setPickerEntryTimerRef.current = setTimeout(() => searchEntries(v, setPickerSelectedSet!.id), 350)
                          } else {
                            setSetPickerEntries([])
                            setSetPickerEntryLoading(false)
                          }
                        }}
                        style={{ width: '100%', boxSizing: 'border-box' as const, padding: '11px 14px 11px 40px', borderRadius: 10, border: `1.5px solid ${dark ? '#333' : '#e0e0e0'}`, fontSize: 14, background: dark ? '#2a2a2a' : '#f5f5f5', color: dark ? '#eee' : '#111', outline: 'none', WebkitAppearance: 'none' as const }}
                      />
                    </div>
                  </div>

                  {/* ── Error ── */}
                  {setPickerError && (
                    <div style={{ margin: '10px 12px 0', padding: '10px 14px', background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 10, fontSize: 13, color: '#dc2626', fontWeight: 700 }}>
                      ⚠️ {setPickerError}
                    </div>
                  )}

                  {/* ── Liste ── */}
                  <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch' as const, paddingTop: 12 }}>
                    {setPickerLoading ? (
                      <div style={{ textAlign: 'center', padding: '60px 0', color: dark ? '#555' : '#aaa' }}>{T('chargement')}</div>
                    ) : setPickerEntryLoading ? (
                      <div style={{ textAlign: 'center', padding: '60px 0', color: dark ? '#555' : '#aaa' }}>Recherche…</div>
                    ) : isSearching ? (
                      <div style={{ margin: '0 12px', background: card, borderRadius: 12, overflow: 'hidden', boxShadow: dark ? '0 2px 8px rgba(0,0,0,.3)' : '0 2px 8px rgba(0,0,0,.05)', border: `1px solid ${dark ? '#2a2a2a' : '#f0f0f0'}` }}>
                        {setPickerEntries.length === 0
                          ? <div style={{ textAlign: 'center', padding: '40px 20px', color: dark ? '#555' : '#aaa', fontSize: 14 }}>{T('aucunResultatPourLdquo', { v0: setPickerEntrySearch })}</div>
                          : setPickerEntries.map(e => <ER key={e.id} e={e} hi={matchIds.has(e.id)} />)
                        }
                      </div>
                    ) : (() => {
                        const byVar = new Map<string, SetEntryRow[]>()
                        for (const e of setPickerEntries) {
                          const v = e.variation || 'Base'
                          if (!byVar.has(v)) byVar.set(v, [])
                          byVar.get(v)!.push(e)
                        }
                        const toggleVar = (v: string) => setSetPickerOpenVars(prev => {
                          const n = new Set(prev); n.has(v) ? n.delete(v) : n.add(v); return n
                        })
                        const varList = setPickerVariations.length > 0 ? setPickerVariations : [...byVar.keys()]
                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 12px 20px' }}>
                            {/* Correspondances joueur */}
                            {setPickerEntryMatches.length > 0 && (
                              <div style={{ background: mBg, border: `1px solid ${mBd}`, borderRadius: 12, overflow: 'hidden' }}>
                                <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: `1px solid ${mBd}` }}>
                                  <span style={{ fontSize: 14 }}>✦</span>
                                  <span style={{ fontSize: 13, fontWeight: 800, color: mTx, flex: 1 }}>Correspondances · {popup.n}</span>
                                  <span style={{ background: grn, color: 'white', borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 800 }}>{setPickerEntryMatches.length}</span>
                                </div>
                                {setPickerEntryMatches.map(e => <ER key={e.id} e={e} hi={true} />)}
                              </div>
                            )}

                            {/* Grand set : hint recherche */}
                            {setPickerIsLargeSet && setPickerEntries.length === 0 && !isSearching && (
                              <div style={{ textAlign: 'center', padding: '18px 16px', fontSize: 13, color: dark ? '#888' : '#999', background: dark ? '#1a1a1a' : '#fafafa', borderRadius: 12, border: `1px dashed ${dark ? '#333' : '#e0e0e0'}` }}>
                                {T('ceSetACartes', { v0: setPickerSelectedSet?.total_cards?.toLocaleString() })}<br />
                                {T('utiliseLaRecherchePour')}
                              </div>
                            )}

                            {/* Sections par variation */}
                            {varList.map(varName => {
                              const varEntries = byVar.get(varName) || []
                              if (varEntries.length === 0) return null
                              const open = setPickerOpenVars.has(varName)
                              const isBase = varName === 'Base'
                              return (
                                <div key={varName} style={{ background: card, borderRadius: 12, overflow: 'hidden', boxShadow: dark ? '0 2px 8px rgba(0,0,0,.3)' : '0 2px 8px rgba(0,0,0,.05)', border: `1px solid ${dark ? '#2a2a2a' : '#f0f0f0'}` }}>
                                  <div onClick={() => toggleVar(varName)}
                                    style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', cursor: 'pointer', userSelect: 'none' as const }}>
                                    <span style={{ fontSize: 14, fontWeight: 800, color: isBase ? (dark ? '#eee' : '#111') : accent, flex: 1 }}>{varName}</span>
                                    <span style={{ fontSize: 12, color: dark ? '#555' : '#aaa' }}>{T('cartes', { v0: varEntries.length })}</span>
                                    <span style={{ fontSize: 12, color: dark ? '#444' : '#ccc', transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform .15s', display: 'inline-block' }}>▼</span>
                                  </div>
                                  {open && varEntries.map(e => <ER key={e.id} e={e} hi={false} />)}
                                </div>
                              )
                            })}

                            {setPickerEntries.length === 0 && setPickerEntryMatches.length === 0 && (
                              <div style={{ textAlign: 'center', padding: '60px 20px', color: dark ? '#555' : '#aaa' }}>{T('aucuneCarteChargee')}</div>
                            )}
                            {setPickerSelectedSet.total_cards > setPickerEntries.length + setPickerEntryMatches.length && (
                              <div style={{ textAlign: 'center', padding: '12px', color: dark ? '#555' : '#bbb', fontSize: 12 }}>
                                {T('recherchePourAffiner', { v0: setPickerEntries.length + setPickerEntryMatches.length, v1: setPickerSelectedSet.total_cards.toLocaleString() })}
                              </div>
                            )}
                          </div>
                        )
                      })()}
                  </div>
                </div>
              )
            })(),
            document.body
          )}

          {/* Boutons actions — grille 2 colonnes : Modifier/Rotation, Vente-Trade/
              Marquer vendue, Partager/Exporter vidéo (au lieu d'un flex-wrap qui
              cassait la ligne au hasard selon les boutons visibles). */}
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="v3d-btns" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {isOwner && popup.id_manuelle && userId && (
                <Link href={`/galerie/${userId}/editer/${popup.id_manuelle}`} style={{
                  background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#eee' : '#333',
                  border: 'none', borderRadius: 10, padding: '12px 14px', boxSizing: 'border-box',
                  fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap', textDecoration: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}>
                  {t('binder_edit')}
                </Link>
              )}
              <div ref={exportMenuRef} style={{ position: 'relative' }}>
                <button onClick={() => setShowExportChoice(v => !v)} style={{
                  background: '#0d0d1f', color: 'white', border: 'none', boxSizing: 'border-box',
                  borderRadius: 10, padding: '12px', fontWeight: 800, cursor: 'pointer', fontSize: 14, width: '100%',
                }}>
                  ⬇️ {t('export_button')}
                </button>
                {showExportChoice && (
                  <div style={{
                    position: 'absolute', bottom: '100%', left: 0, right: 0, marginBottom: 6,
                    background: dark ? '#1a1a1a' : '#fff', border: `1px solid ${dark ? '#333' : '#e0e0e0'}`,
                    borderRadius: 10, overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.25)', zIndex: 2,
                  }}>
                    <button onClick={() => { setShowExportChoice(false); setShowVideo(true) }} style={{
                      display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none',
                      padding: '12px 14px', fontWeight: 700, fontSize: 14, cursor: 'pointer', color: dark ? '#eee' : '#333',
                    }}>
                      🎬 {t('video_export_title')}
                    </button>
                    <button onClick={() => { setShowExportChoice(false); setShowPhoto(true) }} style={{
                      display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none',
                      borderTop: `1px solid ${dark ? '#333' : '#eee'}`,
                      padding: '12px 14px', fontWeight: 700, fontSize: 14, cursor: 'pointer', color: dark ? '#eee' : '#333',
                    }}>
                      📸 {t('photo_export_title')}
                    </button>
                  </div>
                )}
              </div>
              {userId && (
                <ShareButton
                  url={popup.id_manuelle ? `/s/${popup.id_manuelle}` : (csvSharePath || `/galerie/${userSlug || userId}/${cardSlug(popup.n, popup.y, popup.br, popup.s)}?src=${encodeURIComponent(popup.f)}`)}
                  title={popup.n}
                  subtitle={[popup.y, popup.br, popup.s].filter(Boolean).join(' · ')}
                  buttonStyle={{
                    background: dark ? '#2a2a2a' : '#f0f0f0',
                    color: dark ? '#eee' : '#333',
                    border: 'none', borderRadius: 10, padding: '12px 14px', boxSizing: 'border-box', width: '100%',
                    fontWeight: 800, cursor: 'pointer', fontSize: 14, whiteSpace: 'nowrap',
                  }}
                />
              )}
              {isOwner && onDisponibleVenteChange && (popup.id_manuelle || userId) && (
                <button onClick={async () => {
                  const next = !popup.disponible_vente
                  if (popup.id_manuelle) {
                    await supabase.from('cartes_manuelles').update(next ? { disponible_vente: true } : { disponible_vente: false, prix_vente: null }).eq('id', popup.id_manuelle)
                  } else if (userId) {
                    // Carte CSV (source externe en lecture seule) : même mécanisme de
                    // surcharge que collection_tag, upsert par (user_id, card_key).
                    await supabase.from('carte_tags').upsert({ user_id: userId, card_key: popup.f, disponible_vente: next }, { onConflict: 'user_id,card_key' })
                  }
                  onDisponibleVenteChange(popup, next)
                }} title={t('viewer_mark_forsale_title')} style={{
                  background: popup.disponible_vente ? '#003DA6' : (dark ? '#2a2a2a' : '#f0f0f0'), color: popup.disponible_vente ? 'white' : (dark ? '#eee' : '#333'),
                  border: 'none', borderRadius: 10, padding: '12px 14px', boxSizing: 'border-box',
                  fontWeight: 800, cursor: 'pointer', fontSize: 14, whiteSpace: 'nowrap',
                  transition: '0.2s',
                }}>
                  {popup.disponible_vente ? `✓ ${t('gallery_for_sale_label')}${popup.prix_vente != null ? ` · ${fmtPrice(Number(popup.prix_vente))}` : ''}` : t('viewer_mark_forsale_btn')}
                </button>
              )}
              {isOwner && popup.id_manuelle && onVendueChange && (
                <button onClick={async () => {
                  const next = !popup.vendue
                  await supabase.from('cartes_manuelles').update({ vendue: next }).eq('id', popup.id_manuelle)
                  onVendueChange(popup, next)
                }} title={t('viewer_mark_sold_title')} style={{
                  background: popup.vendue ? '#c0392b' : (dark ? '#2a2a2a' : '#f0f0f0'), color: popup.vendue ? 'white' : (dark ? '#eee' : '#333'),
                  border: 'none', borderRadius: 10, padding: '12px 14px', boxSizing: 'border-box',
                  fontWeight: 800, cursor: 'pointer', fontSize: 14, whiteSpace: 'nowrap',
                  transition: '0.2s',
                }}>
                  {popup.vendue ? `✓ ${t('gallery_sold_badge')}` : t('viewer_mark_sold_btn')}
                </button>
              )}
              {onDeleteCard && (
                <>
                  <button onClick={() => setConfirmDelete(true)} style={{
                    background: '#e74c3c', color: 'white',
                    border: 'none', borderRadius: 10, padding: '12px 14px', boxSizing: 'border-box',
                    fontWeight: 800, cursor: 'pointer', fontSize: 14, whiteSpace: 'nowrap',
                    transition: '0.2s',
                  }}>
                    🗑️ {t('viewer_delete_btn')}
                  </button>
                  {confirmDelete && <ConfirmDeleteCard image={popup.f} name={popup.n} onCancel={() => setConfirmDelete(false)} onConfirm={() => { setConfirmDelete(false); onDeleteCard() }} />}
                </>
              )}
              {isOwner && popup.id_manuelle && onPriceChange && (
                <MarketplacePriceField cardId={popup.id_manuelle} price={popup.prix_vente} privateValue={cardValue} forSale={!!popup.disponible_vente} onValueSave={onValueSave} onSaved={p => onPriceChange(popup, p)} reserved={!!popup.reservee} onReleased={() => onReservedChange?.(popup, false)}
                  suggest={{ name: popup.n, set: `${popup.br} ${popup.s}`.trim(), year: popup.y, num: popup.num, variant: popup.v, rc: popup.rc, auto: popup.auto, patch: popup.patch, grade: popup.g, img: popup.f }} />
              )}
            </div>
            {(popup.lien_vinted || popup.lien_ebay) && (
              <div style={{ display: 'flex', gap: 8 }}>
                {popup.lien_vinted && (
                  <a href={popup.lien_vinted} target="_blank" rel="noopener noreferrer" style={{
                    flex: 1, background: '#00B07D', border: 'none',
                    borderRadius: 10, padding: '11px 14px',
                    textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <img src="/vinted.png" alt="Vinted" style={{ height: 22, display: 'block', width: 'auto', background: 'transparent' }} />
                  </a>
                )}
                {popup.lien_ebay && (
                  <a href={popup.lien_ebay} target="_blank" rel="noopener noreferrer" style={{
                    flex: 1, background: dark ? '#1e1e1e' : 'white',
                    border: `2px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 10, padding: '11px 14px',
                    textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {/* Logo eBay multicolore officiel */}
                    <svg height="22" viewBox="0 0 82 30" fill="none">
                      <text y="24" fontFamily="'Arial Black',Arial,sans-serif" fontWeight="900" fontSize="28">
                        <tspan fill="#E53238">e</tspan>
                        <tspan dx="-2" fill="#0064D2">b</tspan>
                        <tspan dx="-2" fill="#F5AF02">a</tspan>
                        <tspan dx="-2" fill="#86B817">y</tspan>
                      </text>
                    </svg>
                  </a>
                )}
              </div>
            )}
          </div>

          {parallelsOn && !popup.jeu && currentUserId && (
            <ParallelsPanel card={{ n: popup.n, y: popup.y, br: popup.br, s: popup.s, v: popup.v, card_number: popup.card_number }} currentUserId={currentUserId} metaColor={metaColor} textColor={textColor} borderColor={borderColor} onOpen={(c, ownerId, mine) => setNested({ card: c, ownerId, mine })} />
          )}
          {/* Proposer un échange — visiteur connecté seulement */}
          {!isOwner && onProposeTrade && (
            <div className="v3d-trade" style={{ marginTop: 10 }}>
              <button
                onClick={onProposeTrade}
                style={{
                  width: '100%', border: '2px solid #003DA6', borderRadius: 10, padding: '11px',
                  fontWeight: 800, cursor: 'pointer', fontSize: 14,
                  background: 'transparent', color: '#003DA6', transition: '0.2s',
                }}
              >
                {T('proposeTrade')}
              </button>
            </div>
          )}

          {/* J'ai cette carte + Wishlist + Like — visiteur connecté, sur une ligne */}
          {!isOwner && (onAddToMyGallery || currentUserId || (likeData && onLike)) && (
            <div className="v3d-vrow" style={{ marginTop: 10, display: 'flex', gap: 6 }}>
              {onAddToMyGallery && (
                <button
                  disabled={addState === 'loading' || addState === 'added' || addState === 'duplicate'}
                  onClick={async () => { setAddState('loading'); const result = await onAddToMyGallery(); setAddState(result) }}
                  style={{
                    flex: 1, border: 'none', borderRadius: 10, padding: '9px 6px',
                    fontWeight: 800, cursor: addState === 'idle' ? 'pointer' : 'default', fontSize: 12,
                    background: addState === 'added' ? '#2e7d32' : addState === 'duplicate' ? (dark ? '#2a2a2a' : '#f0f0f0') : '#003DA6',
                    color: addState === 'duplicate' ? (dark ? '#aaa' : '#666') : 'white',
                    transition: '0.2s', textAlign: 'center', lineHeight: 1.3,
                  }}
                >
                  {addState === 'loading' ? '...' : addState === 'added' ? t('viewer_added') : addState === 'duplicate' ? t('viewer_already_there') : t('viewer_have_card')}
                </button>
              )}
              {currentUserId && (
                <button
                  disabled={wishlistLoading}
                  onClick={async () => {
                    setWishlistLoading(true)
                    if (inWishlist) {
                      await supabase.from('wishlist').delete().eq('user_id', currentUserId).eq('nom', popup.n).eq('annee', popup.y || '').eq('marque', popup.br || '')
                      setInWishlist(false)
                    } else {
                      await supabase.from('wishlist').insert({ user_id: currentUserId, nom: popup.n, annee: popup.y || '', marque: popup.br || '', collection: popup.s || '', variation: popup.v || null, num: popup.num || null, rc: popup.rc || false, auto: popup.auto || false, patch: popup.patch || false })
                      setInWishlist(true)
                    }
                    setWishlistLoading(false)
                  }}
                  style={{
                    flex: 1, borderRadius: 10, padding: '9px 6px',
                    fontWeight: 800, cursor: 'pointer', fontSize: 12, transition: '0.2s',
                    border: `2px solid ${inWishlist ? '#f59e0b' : (dark ? '#444' : '#cbd5e1')}`,
                    background: inWishlist ? (dark ? '#292210' : '#fffbeb') : 'transparent',
                    color: inWishlist ? '#f59e0b' : (dark ? '#888' : '#64748b'),
                    lineHeight: 1.3,
                  }}
                >
                  {inWishlist ? '⭐ Wishlist' : '☆ Wishlist'}
                </button>
              )}
              {likeData && onLike && currentUserId && (
                <button
                  onClick={onLike}
                  style={{
                    flex: 1, borderRadius: 10, padding: '9px 6px',
                    fontWeight: 800, cursor: 'pointer', fontSize: 12, transition: '0.2s',
                    border: `2px solid ${likeData.liked ? '#e53935' : (dark ? '#444' : '#cbd5e1')}`,
                    background: likeData.liked ? (dark ? '#290a0a' : '#fff0f0') : 'transparent',
                    color: likeData.liked ? '#e53935' : (dark ? '#888' : '#64748b'),
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                  }}
                >
                  <LikeFace liked={likeData.liked} layout="heart-only" heartSize={14} />
                  J'aime
                  {likeData.count > 0 && <span style={{ fontSize: 11 }}>({likeData.count})</span>}
                </button>
              )}
            </div>
          )}

          {/* « Valeur est. » privée : seulement pour les cartes sans prix unifié (cartes CSV) ; sinon elle est dans le bloc « Prix de la carte » */}
          {onValueSave && !(isOwner && popup.id_manuelle && onPriceChange) && (
            <div style={{ borderTop: `1px solid ${borderColor}`, paddingTop: 14, marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 10, fontWeight: 800, color: '#bbb', textTransform: 'uppercase', letterSpacing: 1, whiteSpace: 'nowrap' }}>{T('valeurEst')}</span>
              <div style={{ position: 'relative', flex: 1, maxWidth: 140 }}>
                <input
                  type="number" min="0" step="0.01"
                  value={valeurInput}
                  onChange={e => setValeurInput(e.target.value)}
                  onBlur={() => {
                    const v = valeurInput.trim()
                    onValueSave(v === '' ? null : parseFloat(v))
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      const v = valeurInput.trim()
                      onValueSave(v === '' ? null : parseFloat(v))
                      ;(e.target as HTMLInputElement).blur()
                    }
                  }}
                  placeholder="0.00"
                  style={{ width: '100%', padding: '5px 28px 5px 8px', borderRadius: 7, border: `1px solid ${borderColor}`, fontSize: 13, fontWeight: 700, background: dark ? '#222' : '#fafafa', color: textColor, boxSizing: 'border-box' }}
                />
                <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', color: '#aaa', fontSize: 12, fontWeight: 700, pointerEvents: 'none' }}>€</span>
              </div>
              <span style={{ fontSize: 10, color: '#bbb' }}>{T('prive')}</span>
            </div>
          )}

          <CardValueModule
            cardName={popup.n}
            set={`${popup.br} ${popup.s}`.trim()}
            year={popup.y}
            num={popup.num}
            variant={popup.v}
            rc={popup.rc}
            auto={popup.auto}
            patch={popup.patch}
            grade={popup.g}
            cardNumber={popup.card_number}
            designation={popup.beckett_designation || undefined}
            accent={accent}
            img={popup.f}
          />

          {/* PSA Population Report */}
          {popup.g?.toUpperCase().startsWith('PSA') && (() => {
            const psaGrade = popup.g?.match(/\d+(?:\.\d+)?/)?.[0] || ''
            const q = encodeURIComponent([popup.n, popup.y, popup.br, popup.s].filter(Boolean).join(' '))
            // Recherche PSA du site (résultats spécifiques à la carte : pop, APR, sets)
            const psaPopUrl  = `https://www.psacard.com/search?q=${q}`
            // Vrai numéro de cert renseigné → lien direct ; sinon page de recherche par cert
            const realCert = popup.cert_number?.trim()
            const psaCertUrl = realCert ? `https://www.psacard.com/cert/${encodeURIComponent(realCert)}` : `https://www.psacard.com/certlookup`
            return (
              <div style={{ borderTop: '1px solid #eee', paddingTop: 12, marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <a href={psaCertUrl} target="_blank" rel="noopener noreferrer" style={{
                  fontSize: 11, fontWeight: 700, color: '#c0392b', textDecoration: 'none',
                  border: '1.5px solid #c0392b33', borderRadius: 20, padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 4, transition: '0.15s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#c0392b'; e.currentTarget.style.color = 'white' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#c0392b' }}
                >
                  Infos de Gradation ↗
                </a>
                {psaGrade && (
                  <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, color: '#aaa' }}>Note {psaGrade}</span>
                )}
              </div>
            )
          })()}

          {popup.n && (
            <SameCardCollectors
              cardName={popup.n}
              year={popup.y}
              brand={popup.br}
              set={popup.s}
              variant={popup.v}
              num={popup.num}
              rc={popup.rc}
              auto={popup.auto}
              patch={popup.patch}
              excludeUserId={userId}
              accent={accent}
            />
          )}

          {nested && <Viewer3D popup={nested.card} accent={accent} onClose={() => setNested(null)} getTags={getTags} userId={nested.ownerId} isOwner={nested.mine} currentUserId={currentUserId} />}
          {showVideo && <CardVideoExport card={popup} accent={accent} onClose={() => setShowVideo(false)} ownerId={userId} />}
          {showPhoto && <CardPhotoExport card={popup} accent={accent} onClose={() => setShowPhoto(false)} ownerId={userId} />}
        </div>
      </div>
    </div>,
    document.body
  )
}
