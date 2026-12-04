'use client'
import { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { withTimeout } from '@/lib/withTimeout'
import { useLang, localeFor } from '@/lib/LangContext'
import { useTheme } from '@/lib/ThemeContext'
import { inferSportFromTeamName } from '@/lib/sportsTeams'
import SkeletonBlock from '@/components/SkeletonBlock'
import EmptyState from '@/components/EmptyState'
import { sportColor } from '@/lib/sportColors'
import CardTagBadges from '@/components/CardTagBadges'
import AtoutsStrip from '@/components/AtoutsStrip'
import TradeTypeBadge from '@/components/TradeTypeBadge'
import ScrollToTopButton from '@/components/ScrollToTopButton'
import { TRADE_STATUS_COLOR } from '@/lib/tradeStatus'
import { toast } from '@/lib/toast'
import TradeModal from '@/components/TradeModal'
import PriceTag from '@/components/PriceTag'
import { askConfirm } from '@/components/ConfirmHost'
import dynamic from 'next/dynamic'
import SwipeDeck from '@/components/SwipeDeck'
import RencontreTab from '@/components/RencontreTab'
import OfferModal from '@/components/OfferModal'
import LotBar from '@/components/LotBar'
import LotButton from '@/components/LotButton'
import SellerMore from '@/components/SellerMore'
import { openLotWindow } from '@/lib/lotBasket'
import PriceOffersTab from '@/components/PriceOffersTab'
import { listDrafts, clearDraft, type TradeDraft } from '@/lib/tradeDrafts'
import { makeUseT } from '@/lib/i18nFeature'
import { currentLocale } from '@/lib/uiLocale'

const useT = makeUseT({
  myTrades: ['Mes échanges', 'My trades', 'Meine Tauschgeschäfte', 'Mis intercambios', 'I miei scambi'],
  sBasket: ['Basket', 'Basketball', 'Basketball', 'Baloncesto', 'Basket'],
  sFoot: ['Football', 'Soccer', 'Fußball', 'Fútbol', 'Calcio'],
  sFootUs: ['Football US', 'US football', 'American Football', 'Fútbol americano', 'Football americano'],
  relanceEnvoyee: ['Relance envoyée !', 'Reminder sent!', 'Erinnerung gesendet!', '¡Recordatorio enviado!', 'Promemoria inviato!'],
  accepter: ['Accepter', 'Accept', 'Annehmen', 'Aceptar', 'Accetta'],
  refuser: ['Refuser', 'Decline', 'Ablehnen', 'Rechazar', 'Rifiuta'],
  annulerLOffre: ['Annuler l’offre', 'Cancel the offer', 'Angebot abbrechen', 'Cancelar la oferta', 'Annulla l’offerta'],
  annonces: ['Annonces', 'Listings', 'Anzeigen', 'Anuncios', 'Annunci'],
  analyseDesCollections: ['Analyse des collections…', 'Analyzing collections…', 'Sammlungen werden analysiert…', 'Analizando colecciones…', 'Analisi delle collezioni…'],
  relancerLaRecherche: ['Relancer la recherche', 'Search again', 'Suche wiederholen', 'Repetir la búsqueda', 'Ripeti la ricerca'],
  chercherLesMeilleursPartenaires: ['Chercher les meilleurs partenaires', 'Find the best partners', 'Beste Partner suchen', 'Buscar los mejores compañeros', 'Cerca i migliori partner'],
  membresAnalyses: ['{v0} membres analysés', '{v0} members analyzed', '{v0} Mitglieder analysiert', '{v0} miembros analizados', '{v0} membri analizzati'],
  parcourtLesCartesA: ['Parcourt les cartes à vendre / échanger de tous les membres pour trouver les meilleurs échanges avec toi.', 'Goes through the cards for sale / trade of all members to find the best trades for you.', 'Durchsucht die Verkaufs-/Tauschkarten aller Mitglieder, um die besten Tausche für dich zu finden.', 'Recorre las cartas en venta / intercambio de todos los miembros para encontrar los mejores intercambios para ti.', 'Scorre le carte in vendita / scambio di tutti i membri per trovare i migliori scambi per te.'],
  laRechercheAEchoue: ['La recherche a échoué (ou trop de relances). Réessaie dans quelques minutes.', 'The search failed (or too many retries). Try again in a few minutes.', 'Die Suche ist fehlgeschlagen (oder zu viele Wiederholungen). Versuche es in ein paar Minuten erneut.', 'La búsqueda ha fallado (o demasiados reintentos). Inténtalo de nuevo en unos minutos.', 'La ricerca non è riuscita (o troppi tentativi). Riprova tra qualche minuto.'],
  aucunEchangePossiblePour: ['Aucun échange possible pour l’instant. Ajoute des cartes à ta wishlist, ou marque des cartes « à vendre / échanger ».', 'No trade possible for now. Add cards to your wishlist, or mark cards “for sale / trade”.', 'Im Moment ist kein Tausch möglich. Füge Karten zu deiner Wunschliste hinzu oder markiere Karten als „zu verkaufen / tauschen“.', 'Ningún intercambio posible por ahora. Añade cartas a tu wishlist, o marca cartas como «en venta / intercambio».', 'Nessuno scambio possibile per ora. Aggiungi carte alla tua wishlist, oppure segna carte come «in vendita / scambio».'],
  scoreDInteretDe: ['Score d’intérêt de l’échange (sur 100)', 'Trade interest score (out of 100)', 'Interessenwert des Tauschs (von 100)', 'Puntuación de interés del intercambio (sobre 100)', 'Punteggio di interesse dello scambio (su 100)'],
  echangeParfait: ['⭐ Échange parfait', '⭐ Perfect trade', '⭐ Perfekter Tausch', '⭐ Intercambio perfecto', '⭐ Scambio perfetto'],
  valeursEquilibrees: ['Valeurs équilibrées', 'Balanced values', 'Ausgeglichene Werte', 'Valores equilibrados', 'Valori equilibrati'],
  dontAVendreEchanger: ['dont {v0} à vendre / échanger chez lui · {v1} chez toi', 'of which {v0} for sale / trade with them · {v1} with you', 'davon {v0} zum Verkauf / Tausch bei ihm · {v1} bei dir', 'de los cuales {v0} en venta / intercambio con él · {v1} contigo', 'di cui {v0} in vendita / scambio da lui · {v1} da te'],
  ilAEtTu: ['Il a et tu cherches', 'They have and you want', 'Er hat, du suchst', 'Él tiene y tú buscas', 'Lui ha e tu cerchi'],
  tuAsEtIl: ['Tu as et il cherche', 'You have and they want', 'Du hast, er sucht', 'Tú tienes y él busca', 'Tu hai e lui cerca'],
  aVendreEchanger: ['À vendre / échanger', 'For sale / trade', 'Zu verkaufen / tauschen', 'En venta / intercambio', 'In vendita / scambio'],
  equipe: ['Équipe', 'Team', 'Team', 'Equipo', 'Squadra'],
  annee: ['Année', 'Year', 'Jahr', 'Año', 'Anno'],
  moinsDeFiltres: ['Moins de filtres ▲', 'Fewer filters ▲', 'Weniger Filter ▲', 'Menos filtros ▲', 'Meno filtri ▲'],
  annonces2: ['{v0} annonces', '{v0} listings', '{v0} Anzeigen', '{v0} anuncios', '{v0} annunci'],
  offre: ['Offre', 'Offer', 'Angebot', 'Oferta', 'Offerta'],
  recherche: ['Recherche', 'Wanted', 'Gesucht', 'Búsqueda', 'Ricerca'],
  ceMembre: ['ce membre', 'this member', 'dieses Mitglied', 'este miembro', 'questo membro'],
  brouillonsDOffres: ['📝 Brouillons d’offres', '📝 Offer drafts', '📝 Angebotsentwürfe', '📝 Borradores de ofertas', '📝 Bozze di offerte'],
  supprimerLeBrouillon: ['Supprimer le brouillon', 'Delete the draft', 'Entwurf löschen', 'Eliminar el borrador', 'Elimina la bozza'],
  offresDePrix: ['💶 Offres de prix', '💶 Price offers', '💶 Preisangebote', '💶 Ofertas de precio', '💶 Offerte di prezzo'],
  tuOffres: ['Tu offres', 'You offer', 'Du bietest', 'Tú ofreces', 'Tu offri'],
  aucune: ['Aucune', 'None', 'Keine', 'Ninguna', 'Nessuna'],
  tuDemandes: ['Tu demandes', 'You ask for', 'Du suchst', 'Tú pides', 'Tu chiedi'],
  echangeN: ['Échange n° {v0}', 'Trade no. {v0}', 'Tausch Nr. {v0}', 'Intercambio n.º {v0}', 'Scambio n. {v0}'],
  relancePossibleDansJ: ['Relance possible dans {v0} j', 'Reminder possible in {v0} d', 'Erinnerung möglich in {v0} T.', 'Recordatorio posible en {v0} d', 'Sollecito possibile tra {v0} g'],
  fermer: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  rechercherSurEbay: ['🔍 Rechercher sur eBay →', '🔍 Search on eBay →', '🔍 Bei eBay suchen →', '🔍 Buscar en eBay →', '🔍 Cerca su eBay →'],
  envoyerUnMessage: ['💬 Envoyer un message', '💬 Send a message', '💬 Nachricht senden', '💬 Enviar un mensaje', '💬 Invia un messaggio'],
  voirDansMaGalerie: ['🖼️ Voir dans ma galerie', '🖼️ View in my gallery', '🖼️ In meiner Galerie ansehen', '🖼️ Ver en mi galería', '🖼️ Vedi nella mia galleria'],
  retirerDeLaVente: ['✕ Retirer de la vente', '✕ Remove from sale', '✕ Aus dem Verkauf nehmen', '✕ Retirar de la venta', '✕ Togli dalla vendita'],
  modifierLAnnonce: ['✏️ Modifier l\'annonce', '✏️ Edit the listing', '✏️ Anzeige bearbeiten', '✏️ Modificar el anuncio', '✏️ Modifica l’annuncio'],
  supprimer: ['Supprimer', 'Delete', 'Löschen', 'Eliminar', 'Elimina'],
  supprimerLAnnonce: ['🗑️ Supprimer l\'annonce', '🗑️ Delete the listing', '🗑️ Anzeige löschen', '🗑️ Eliminar el anuncio', '🗑️ Elimina l’annuncio'],
})
type TFn = ReturnType<typeof useT>

const Viewer3D = dynamic(() => import('@/components/Viewer3D'), { ssr: false })

// Ligne de carte (cartes_manuelles) -> format attendu par le Viewer3D (toujours l'image HD quand elle existe)
const toViewerCard = (m: any) => ({
  f: m.image_recto || '', b: m.image_verso || m.image_recto || '',
  fHd: m.image_recto_hd || undefined, bHd: m.image_verso_hd || undefined,
  n: m.nom || '', t: m.equipe || '', y: m.annee || '', br: m.marque || '', s: m.collection || '', v: m.variation || '',
  num: m.num || '', card_number: m.card_number || '', auto: !!m.auto, rc: !!m.rc, patch: !!m.patch, g: m.grade || 'Raw',
  isManuelle: true, id_manuelle: m.id, is_horizontal: !!m.is_horizontal, verso_is_horizontal: m.verso_is_horizontal ?? null,
  format: m.format || (m.is_horizontal ? 'horizontal' : 'standard'),
  disponible_vente: !!m.disponible_vente, prix_vente: m.prix_vente ?? null,
  ...(m.jeu ? { jeu: m.jeu, rarete: m.rarete || '', langue: m.langue || '', edition: m.edition || '', etat: m.etat || '', tcg_ref: m.tcg_ref || '' } : {}),
})

// ── Image zoom (forum annonces) ───────────────────────────────────────────────
function ImageZoom({ src, alt }: { src: string; alt: string }) {
  const T = useT()
  const { t } = useLang()
  const [zoomed, setZoomed] = useState(false)
  const [pos, setPos] = useState({ x: 50, y: 50 })
  // Pulse ponctuel au premier affichage pour signaler que l'image est zoomable,
  // sans continuer a clignoter indefiniment (distrayant).
  const [hintPulse, setHintPulse] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setHintPulse(false), 1600)
    return () => clearTimeout(id)
  }, [])
  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return
    const rect = e.currentTarget.getBoundingClientRect()
    setPos({ x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 })
  }
  return (
    <div onClick={() => setZoomed(!zoomed)} onMouseMove={handleMove} onMouseLeave={() => setZoomed(false)}
      style={{ width: '100%', height: '100%', cursor: zoomed ? 'zoom-out' : 'zoom-in', overflow: 'hidden', position: 'relative' }}
      title={zoomed ? t('events_zoom_out') : t('events_zoom_in')}
    >
      <img loading="lazy" src={src} alt={alt} draggable={false} style={{
        width: '100%', height: '100%', objectFit: 'contain', display: 'block',
        transition: zoomed ? 'none' : 'transform 0.3s ease',
        transform: zoomed ? 'scale(2.5)' : 'scale(1)',
        transformOrigin: zoomed ? `${pos.x}% ${pos.y}%` : 'center center',
        userSelect: 'none',
      }} />
      {!zoomed && (
        <div className={hintPulse ? 'zoom-hint-pulse' : undefined} style={{ position: 'absolute', bottom: 10, right: 10, background: 'rgba(0,0,0,0.5)', color: 'white', fontSize: 11, padding: '4px 8px', borderRadius: 6, fontWeight: 700, pointerEvents: 'none' }}>🔍 Zoom</div>
      )}
    </div>
  )
}

// ── Miniature carte (mes échanges) ───────────────────────────────────────────
function CardThumb({ card }: { card: any }) {
  return (
    <div title={`${card.nom || ''} ${card.annee || ''}`} style={{ width: 48, height: 67, background: '#0d1a30', borderRadius: 5, overflow: 'hidden', flex: '0 0 auto' }}>
      {(card.card_image || card.image_recto)
        ? <img loading="lazy" src={card.image_recto_thumb || card.card_image || card.image_recto} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: 18 }}>🃏</div>
      }
    </div>
  )
}

// ── Composant principal ───────────────────────────────────────────────────────
export default function Trades() {
  const T = useT()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t, lang } = useLang()
  const { dark } = useTheme()

  // Tab principal : annonces forum | mes échanges directs
  const [mainTab, setMainTab] = useState<'annonces' | 'matches' | 'swipe' | 'rencontre' | 'echanges'>(
    searchParams.get('tab') === 'echanges' ? 'echanges' : searchParams.get('tab') === 'matches' ? 'matches' : searchParams.get('tab') === 'swipe' ? 'swipe' : searchParams.get('tab') === 'rencontre' ? 'rencontre' : 'annonces'
  )
  // Rencontre (salon) : id du collectionneur dont on a scanné le QR (lien /trades?tab=rencontre&avec=…)
  const [rencontreWith, setRencontreWith] = useState<string | null>(searchParams.get('avec'))

  // ── Matches wishlist <-> collection (voir api/trades/matches) ───────────────
  const [matches, setMatches] = useState<any[] | null>(null)
  // « Chercher les meilleurs partenaires » : scan de toutes les collections (cartes à vendre / échanger)
  const [partners, setPartners] = useState<{ list: any[]; scanned: number; at: number } | null>(null)
  const [partnersState, setPartnersState] = useState<'idle' | 'loading' | 'error'>('idle')
  const searchPartners = async (refresh: boolean) => {
    setPartnersState('loading')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { setPartnersState('error'); return }
      const res = await fetch(`/api/trades/partners${refresh ? '?refresh=1' : ''}`, { headers: { Authorization: `Bearer ${session.access_token}` } })
      if (!res.ok) throw new Error(String(res.status))
      const j = await res.json()
      setPartners({ list: j.partners || [], scanned: j.scannedMembers || 0, at: j.cachedAt || Date.now() })
      setPartnersState('idle')
    } catch { setPartnersState('error') }
  }
  const [viewerCard, setViewerCard] = useState<{ card: any; owner: string | null } | null>(null)
  // brouillons d'offres (747) : gardés sur cet appareil, relus à l'ouverture de l'onglet « Mes échanges » et à la fermeture de la fenêtre d'offre
  const [drafts, setDrafts] = useState<TradeDraft[]>([])
  useEffect(() => { setDrafts(listDrafts()) }, [mainTab])
  const [offerFor, setOfferFor] = useState<{ sellerId: string; name: string; cardId: string } | null>(null)
  const [tradeModal, setTradeModal] = useState<{ userId: string; name: string; targetIds: string[]; myIds: string[]; message?: string; counterOfId?: string } | null>(null)
  const [reviewDraft, setReviewDraft] = useState<Record<string, { rating: number; comment: string }>>({})
  const [fAnnee, setFAnnee] = useState('')
  const [sortBy, setSortBy] = useState<'recent' | 'valeur_asc' | 'valeur_desc'>('recent')
  const [railOpen, setRailOpen] = useState(false)   // filtres repliés sur téléphone

  // ── État forum ──────────────────────────────────────────────────────────────
  const [trades, setTrades] = useState<any[]>([])
  const [loadingForum, setLoadingForum] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'tous' | 'offre' | 'recherche'>('tous')
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [fEquipe, setFEquipe] = useState('')
  const [fSport, setFSport] = useState('')
  const [fTags, setFTags] = useState({ rc: false, auto: false, num: false, patch: false })
  const [sportBounceKey, setSportBounceKey] = useState<string | null>(null)
  const [popup, setPopup] = useState<any | null>(null)
  const [popupShowVerso, setPopupShowVerso] = useState(false)
  const [popupFlipping, setPopupFlipping] = useState(false)
  // fenêtre d'annonce : les autres cartes du vendeur sont sous l'image et les infos sur ordinateur, à la suite des infos sur téléphone
  const [popupNarrow, setPopupNarrow] = useState(false)
  useEffect(() => { const m = window.matchMedia('(max-width: 599px)'); const f = () => setPopupNarrow(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  const flipPopupVerso = () => {
    setPopupFlipping(true)
    setTimeout(() => setPopupShowVerso(v => !v), 150)
    setTimeout(() => setPopupFlipping(false), 300)
  }

  // ── État mes échanges ───────────────────────────────────────────────────────
  const [tradeOffers, setTradeOffers] = useState<any[]>([])
  const [loadingOffers, setLoadingOffers] = useState(false)
  const [offerTab, setOfferTab] = useState<'pending' | 'history' | 'prices'>('pending')
  const [acting, setActing] = useState<string | null>(null)

  useEffect(() => {
    // withTimeout : voir withTimeout.ts -- une session qui ne resout jamais
    // ne doit pas laisser le forum bloque sur son skeleton pour toujours.
    withTimeout(supabase.auth.getSession(), 8000, { data: { session: null } } as any).then(({ data: { session } }) => {
      if (!session) { router.replace('/connexion'); setLoadingForum(false); return }
      setUserId(session.user.id)
      loadForum()
      fetch('/api/trades/matches', { headers: { Authorization: `Bearer ${session.access_token}` } })
        .then(r => r.ok ? r.json() : { members: [] })
        .then(j => setMatches(j.members || []))
        .catch(() => setMatches([]))
      Promise.resolve(supabase.from('trade_favorites').select('item_type, item_id').eq('user_id', session.user.id))
        .then(({ data }) => setFavorites(new Set((data || []).map((f: any) => `${f.item_type}:${f.item_id}`))))
        .catch(() => {})
    })
  }, [])

  const favKey = (item: any) => `${item._source === 'galerie' ? 'galerie' : 'trade'}:${item.id}`

  const toggleFavorite = async (item: any, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (!userId) return
    const key = favKey(item)
    const item_type = item._source === 'galerie' ? 'galerie' : 'trade'
    const isFav = favorites.has(key)
    setFavorites(prev => {
      const next = new Set(prev)
      isFav ? next.delete(key) : next.add(key)
      return next
    })
    if (isFav) {
      await supabase.from('trade_favorites').delete().eq('user_id', userId).eq('item_type', item_type).eq('item_id', String(item.id))
    } else {
      await supabase.from('trade_favorites').insert({ user_id: userId, item_type, item_id: String(item.id) })
    }
  }

  // Charger les échanges directs si on bascule sur cet onglet
  useEffect(() => {
    if (mainTab === 'echanges' && tradeOffers.length === 0 && !loadingOffers) loadTradeOffers()
  }, [mainTab])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPopup(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Sport (sportsTeams.ts) → vocabulaire local des annonces de /trades
  const SPORT_TO_LOCAL_KEY: Record<string, string> = {
    nba: 'basket', wnba: 'basket', nfl: 'football_us', mlb: 'baseball', nhl: 'hockey', football: 'foot',
  }

  // Pagination reelle par lots (au lieu du plafond fixe d'avant, qui rendait
  // certaines cartes definitivement invisibles sur le forum une fois la
  // limite depassee) : charge un lot des DEUX sources en parallele, fusionne
  // et retrie l'ensemble accumule -- comme chaque source est deja triee par
  // date decroissante et les deux avancent lot par lot en meme temps, l'ordre
  // chronologique global reste correct a chaque etape. Le rendu progressif
  // (voir sentinelle plus bas) evite de monter des milliers de cartes en DOM
  // d'un coup, qui restait le vrai probleme de performance signale a l'origine.
  const FORUM_PAGE_SIZE = 60
  const [tradesOffset, setTradesOffset] = useState(0)
  const [ventesOffset, setVentesOffset] = useState(0)
  const [tradesDone, setTradesDone] = useState(false)
  const [ventesDone, setVentesDone] = useState(false)
  const [loadingMoreForum, setLoadingMoreForum] = useState(false)

  const mapCarteToOffer = (c: any) => ({
    ...c,
    _source: 'galerie' as const,
    type: 'offre',
    titre: (c.jeu ? [c.nom, c.collection, c.card_number, c.etat, c.langue, c.edition] : [c.annee, c.marque, c.collection, c.nom]).filter(Boolean).join(' '),
    joueur: c.nom,
    image_url: c.image_recto || null,
    image_verso: c.image_verso || null,
    statut: 'actif',
    sport: c.jeu ? (c.jeu === 'pokemon' ? 'pokemon' : 'tcg') : (SPORT_TO_LOCAL_KEY[inferSportFromTeamName(c.equipe) || ''] || null),
  })

  // Recherche et filtres appliques COTE SERVEUR (texte, annee, equipe, tags, type) : avant, ils ne
  // portaient que sur les 60 premieres annonces chargees, et une recherche declenchait une cascade de
  // lots de 60 jusqu'a trouver assez de resultats (lent, et resultats incomplets). Le sport reste
  // filtre cote client (il se deduit du nom d'equipe pour les cartes de galerie).
  type ForumFilters = { q: string; annee: string; equipe: string; tags: { rc: boolean; auto: boolean; num: boolean; patch: boolean }; type: 'tous' | 'offre' | 'recherche' }
  const PROFILE_JOIN = '*, profiles(id, display_name, avatar_url, instagram, twitter, discord)'
  const cleanTerm = (s: string) => s.replace(/[,()%*\\"']/g, ' ').trim()
  const searchWords = (q: string) => q.split(/\s+/).map(cleanTerm).filter(Boolean).slice(0, 5)

  const applyForumFilters = (qb: any, f: ForumFilters, source: 'trades' | 'cartes') => {
    const fields = source === 'trades'
      ? ['titre', 'joueur', 'equipe', 'marque', 'collection', 'annee']
      : ['nom', 'equipe', 'marque', 'collection', 'annee']
    for (const w of searchWords(f.q)) qb = qb.or(fields.map(c => `${c}.ilike.%${w}%`).join(','))
    const annee = cleanTerm(f.annee); if (annee) qb = qb.ilike('annee', `%${annee}%`)
    const equipe = cleanTerm(f.equipe); if (equipe) qb = qb.ilike('equipe', `%${equipe}%`)
    if (f.tags.rc) qb = qb.eq('rc', true)
    if (f.tags.auto) qb = qb.eq('auto', true)
    if (f.tags.patch) qb = qb.eq('patch', true)
    if (f.tags.num) qb = source === 'trades' ? qb.eq('num', true) : qb.not('num', 'is', null).neq('num', '')
    return qb
  }

  const sellerStrip = () => {
    if (!popup?.user_id || popup.user_id === userId) return null
    const name = popup.profiles?.display_name || T('ceMembre')
    return (
      <SellerMore sellerId={popup.user_id} sellerName={name} viewerId={userId} select={PROFILE_JOIN}
        currentId={popup._source === 'galerie' ? String(popup.id) : null}
        onView={row => { setPopup(mapCarteToOffer(row)); setPopupShowVerso(false) }}
        onCompose={() => {
          openLotWindow(popup.user_id, name, popup._source === 'galerie' && !popup.reservee ? { id: String(popup.id), nom: popup.joueur || popup.titre, image: popup.image_recto_thumb || popup.image_url, prix: popup.prix_vente != null ? Number(popup.prix_vente) : null } : undefined)
          setPopup(null)
        }} />
    )
  }

  const fetchForumBatch = (f: ForumFilters, tFrom: number, vFrom: number, skipTrades = false, skipCartes = false) => {
    // Les cartes de galerie sont toujours des offres : exclues d'une recherche "Recherches".
    const noCartes = skipCartes || f.type === 'recherche'
    let tb: any = supabase.from('trades').select(PROFILE_JOIN).eq('statut', 'actif')
    if (f.type !== 'tous') tb = tb.eq('type', f.type)
    const tradesQ = skipTrades ? Promise.resolve({ data: [] as any[] }) : Promise.resolve(
      applyForumFilters(tb.order('created_at', { ascending: false }), f, 'trades').range(tFrom, tFrom + FORUM_PAGE_SIZE - 1),
    )
    const cartesQ = noCartes ? Promise.resolve({ data: [] as any[] }) : Promise.resolve(applyForumFilters(
      supabase.from('cartes_manuelles').select(PROFILE_JOIN).eq('disponible_vente', true).not('vendue', 'is', true).order('created_at', { ascending: false }), f, 'cartes',
    ).range(vFrom, vFrom + FORUM_PAGE_SIZE - 1))
    return Promise.all([tradesQ, cartesQ])
  }

  const forumFiltersRef = useRef<ForumFilters>({ q: '', annee: '', equipe: '', tags: { rc: false, auto: false, num: false, patch: false }, type: 'tous' })
  const forumReq = useRef(0) // ignore les reponses d'une recherche deja remplacee

  const loadForum = async (f: ForumFilters = forumFiltersRef.current) => {
    forumFiltersRef.current = f
    const req = ++forumReq.current
    // try/finally + withTimeout : voir withTimeout.ts -- evite que le forum
    // reste bloque sur son skeleton pour toujours en cas de rejet ou de
    // requete qui ne resout jamais.
    try {
      const [{ data: tradeData }, { data: carteData }] = await withTimeout(
        fetchForumBatch(f, 0, 0), 8000, [{ data: null }, { data: null }] as any
      )
      if (req !== forumReq.current) return

      const merged = [...(tradeData || []), ...(carteData || []).map(mapCarteToOffer)]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

      setTrades(merged)
      setTradesOffset(tradeData?.length || 0)
      setVentesOffset(carteData?.length || 0)
      setTradesDone((tradeData?.length || 0) < FORUM_PAGE_SIZE)
      setVentesDone((f.type === 'recherche') || (carteData?.length || 0) < FORUM_PAGE_SIZE)
    } finally {
      if (req === forumReq.current) setLoadingForum(false)
    }
  }

  const itemKey = (it: any) => `${it._source === 'galerie' ? 'galerie' : 'trade'}:${it.id}`
  const mergeForum = (prev: any[], extra: any[]) => {
    const seen = new Set(prev.map(itemKey))
    const fresh = extra.filter(it => !seen.has(itemKey(it)))
    return [...prev, ...fresh].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }

  const loadMoreForum = async () => {
    if (loadingMoreForum || (tradesDone && ventesDone)) return
    setLoadingMoreForum(true)
    const req = forumReq.current
    const [{ data: tradeData }, { data: carteData }] = await fetchForumBatch(forumFiltersRef.current, tradesOffset, ventesOffset, tradesDone, ventesDone)
    if (req !== forumReq.current) { setLoadingMoreForum(false); return } // les filtres ont change entre-temps

    setTrades(prev => mergeForum(prev, [...(tradeData || []), ...(carteData || []).map(mapCarteToOffer)]))
    if (!tradesDone) { setTradesOffset(o => o + (tradeData?.length || 0)); if ((tradeData?.length || 0) < FORUM_PAGE_SIZE) setTradesDone(true) }
    if (!ventesDone) { setVentesOffset(o => o + (carteData?.length || 0)); if ((carteData?.length || 0) < FORUM_PAGE_SIZE) setVentesDone(true) }
    setLoadingMoreForum(false)
  }

  const forumSentinelRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const node = forumSentinelRef.current
    if (!node) return
    const obs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) loadMoreForum()
    }, { rootMargin: '600px' })
    obs.observe(node)
    return () => obs.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tradesDone, ventesDone, tradesOffset, ventesOffset, showFavoritesOnly, fEquipe, search, fAnnee, fSport, filter, fTags])

  const loadTradeOffers = async () => {
    setLoadingOffers(true)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setLoadingOffers(false); return }
    const res = await fetch('/api/trades', { headers: { Authorization: `Bearer ${session.access_token}` } })
    const json = await res.json()
    setTradeOffers(json.trades || [])
    setLoadingOffers(false)
  }

  // Suivi apres acceptation : "j'ai envoye" / "j'ai recu" (voir api/trades/[id]).
  const trackTrade = async (tradeId: string, action: 'ship' | 'receive') => {
    setActing(tradeId + action)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setActing(null); return }
    try {
      const res = await fetch(`/api/trades/${tradeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action }),
      })
      if (!res.ok) toast.error((await res.json().catch(() => ({}))).error || t('trades_offer_action_error'))
    } catch { toast.error(t('trades_offer_action_error')) }
    await loadTradeOffers()
    setActing(null)
  }

  const submitReview = async (tradeId: string) => {
    const draft = reviewDraft[tradeId]
    if (!draft?.rating) return
    setActing(tradeId + 'review')
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setActing(null); return }
    try {
      const res = await fetch(`/api/trades/${tradeId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ rating: draft.rating, comment: draft.comment || undefined }),
      })
      if (res.ok) toast.success(t('trades_review_thanks'))
      else toast.error((await res.json().catch(() => ({}))).error || t('trades_offer_action_error'))
    } catch { toast.error(t('trades_offer_action_error')) }
    await loadTradeOffers()
    setActing(null)
  }

  const sumValue = (cards: any[]) => (cards || []).reduce((acc, c) => acc + (Number(c.valeur) || 0), 0)

  const OFFER_CONFIRM_KEY = { accept: 'trades_offer_accept_confirm', refuse: 'trades_offer_refuse_confirm', cancel: 'trades_offer_cancel_confirm' } as const

  // Relance polie (749) : possible 3 jours après l'envoi, puis 3 jours après chaque relance
  const nudgeOffer = async (tradeId: string) => {
    setActing(tradeId + 'nudge')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      const res = await fetch(`/api/trades/${tradeId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action: 'nudge' }) })
      const json = await res.json().catch(() => ({}))
      if (res.ok) toast.success(T('relanceEnvoyee'))
      else toast.error(json.error || t('trades_offer_action_error'))
    } catch { toast.error(t('trades_offer_action_error')) }
    finally { await loadTradeOffers(); setActing(null) }
  }

  const actOnOffer = async (tradeId: string, action: 'accept' | 'refuse' | 'cancel') => {
    if (!(await askConfirm(t(OFFER_CONFIRM_KEY[action]), { danger: action !== 'accept', confirmLabel: action === 'accept' ? T('accepter') : action === 'refuse' ? T('refuser') : T('annulerLOffre') }))) return
    setActing(tradeId + action)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setActing(null); return }
    try {
      const res = await fetch(`/api/trades/${tradeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        toast.error(json.error || t('trades_offer_action_error'))
        return
      }
    } catch {
      toast.error(t('trades_offer_action_error'))
      return
    } finally {
      await loadTradeOffers()
      setActing(null)
    }
  }

  const closeTrade = async (id: number) => {
    await supabase.from('trades').update({ statut: 'clos' }).eq('id', id)
    setTrades(prev => prev.filter(t => t.id !== id))
    setPopup(null)
  }

  const removeSale = async (id: number) => {
    await supabase.from('cartes_manuelles').update({ disponible_vente: false }).eq('id', id)
    setTrades(prev => prev.filter(t => t.id !== id))
    setPopup(null)
  }

  const SPORTS: Record<string, string> = { basket: '🏀', foot: '⚽', football_us: '🏈', baseball: '⚾', hockey: '🏒', pokemon: '🟡', tcg: '🃏' }

  // Rechargement serveur quand la recherche / les filtres changent (texte retarde de 350 ms pour ne pas
  // lancer une requete a chaque touche).
  const [debounced, setDebounced] = useState({ q: '', annee: '', equipe: '' })
  useEffect(() => {
    const id = setTimeout(() => setDebounced({ q: search, annee: fAnnee, equipe: fEquipe }), 350)
    return () => clearTimeout(id)
  }, [search, fAnnee, fEquipe])
  const serverKey = JSON.stringify([debounced, fTags, filter])
  const firstServerKey = useRef(serverKey)
  useEffect(() => {
    if (!userId || serverKey === firstServerKey.current) return
    firstServerKey.current = serverKey
    loadForum({ q: debounced.q, annee: debounced.annee, equipe: debounced.equipe, tags: fTags, type: filter })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverKey, userId])

  // Recherche tolerante : chaque mot separement, sans tenir compte des accents ni de la casse.
  const norm = (s: any) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const queryWords = norm(search).split(/\s+/).filter(Boolean)

  const filteredForumBase = trades.filter(t => {
    if (showFavoritesOnly && !favorites.has(favKey(t))) return false
    if (filter !== 'tous' && t.type !== filter) return false
    if (queryWords.length) {
      const hay = norm([t.titre, t.joueur, t.nom, t.equipe, t.marque, t.collection, t.annee].join(' '))
      if (!queryWords.every(w => hay.includes(w))) return false
    }
    if (fEquipe && !t.equipe?.toLowerCase().includes(fEquipe.toLowerCase())) return false
    if (fAnnee && !String(t.annee || '').includes(fAnnee.trim())) return false
    if (fSport && t.sport !== fSport && !(fSport === 'tcg' && t.sport === 'pokemon')) return false
    if (fTags.rc && !t.rc) return false
    if (fTags.auto && !t.auto) return false
    if (fTags.num && !t.num) return false
    if (fTags.patch && !t.patch) return false
    return true
  })

  // Tri : recent (defaut, deja l'ordre du chargement) ou par valeur estimee
  // (cartes de galerie uniquement -- les annonces forum n'ont pas de valeur).
  const filteredForum = sortBy === 'recent' ? filteredForumBase : [...filteredForumBase].sort((a, b) => {
    const va = Number(a.valeur) || 0, vb = Number(b.valeur) || 0
    return sortBy === 'valeur_asc' ? va - vb : vb - va
  })

  const hasForumFilter = showFavoritesOnly || filter !== 'tous' || !!search || !!fEquipe || !!fAnnee || !!fSport
    || fTags.rc || fTags.auto || fTags.num || fTags.patch

  // Les filtres s'appliquent aux cartes DEJA chargees (60 par page). Tant qu'un filtre est actif et que la liste
  // filtree est courte, on charge les pages suivantes automatiquement : sinon les resultats n'apparaissaient qu'en
  // faisant defiler, et un filtre qui laissait la sentinelle visible bloquait le chargement.
  useEffect(() => {
    if (!hasForumFilter || loadingMoreForum || loadingForum) return
    if (tradesDone && ventesDone) return
    if (filteredForumBase.length >= FORUM_PAGE_SIZE) return
    loadMoreForum()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasForumFilter, filteredForumBase.length, tradesDone, ventesDone, loadingMoreForum, loadingForum, tradesOffset, ventesOffset])

  // Favoris : on les recupere directement par identifiant, pour qu'ils s'affichent des le clic sur "Favoris",
  // meme s'ils se trouvent plus loin dans la liste paginee.
  useEffect(() => {
    if (!showFavoritesOnly || favorites.size === 0) return
    const have = new Set(trades.map(itemKey))
    const missingTrade: number[] = []
    const missingCarte: string[] = []
    favorites.forEach(k => {
      if (have.has(k)) return
      const [type, id] = k.split(':')
      if (type === 'galerie') missingCarte.push(id)
      else if (/^\d+$/.test(id)) missingTrade.push(parseInt(id, 10))
    })
    if (!missingTrade.length && !missingCarte.length) return
    let cancelled = false
    ;(async () => {
      const [{ data: td }, { data: cd }] = await Promise.all([
        missingTrade.length ? supabase.from('trades').select('*, profiles(id, display_name, avatar_url, instagram, twitter, discord)').eq('statut', 'actif').in('id', missingTrade) : Promise.resolve({ data: [] as any[] }),
        missingCarte.length ? supabase.from('cartes_manuelles').select('*, profiles(id, display_name, avatar_url, instagram, twitter, discord)').eq('disponible_vente', true).not('vendue', 'is', true).in('id', missingCarte) : Promise.resolve({ data: [] as any[] }),
      ])
      if (cancelled) return
      const extra = [...(td || []), ...(cd || []).map(mapCarteToOffer)]
      if (extra.length) setTrades(prev => mergeForum(prev, extra))
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showFavoritesOnly, favorites, trades.length])

  const pendingOffers = tradeOffers.filter(t => t.status === 'pending' || t.status === 'accepted')
  const historyOffers = tradeOffers.filter(t => t.status !== 'pending' && t.status !== 'accepted')
  const shownOffers = offerTab === 'pending' ? pendingOffers : historyOffers

  const SocialBadges = ({ profile }: { profile: any }) => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {profile?.instagram && (
        <a href={`https://instagram.com/${profile.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
          style={{ fontSize: 12, fontWeight: 700, color: '#E1306C', background: dark ? '#3d0010' : '#fce4ec', padding: '4px 10px', borderRadius: 20, textDecoration: 'none' }}>
          📸 {profile.instagram.startsWith('@') ? profile.instagram : `@${profile.instagram}`}
        </a>
      )}
      {profile?.twitter && (
        // Fond clair fixe (#121212 sur #f0f0f0) invisible en mode sombre — le hack CSS
        // global qui matche sur le style inline (voir globals.css) ne s'appliquait pas
        // de façon fiable ici, donc couleurs pilotées directement par le thème.
        <a href={`https://x.com/${profile.twitter.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
          style={{ fontSize: 12, fontWeight: 700, color: dark ? '#f0f0f0' : '#121212', background: dark ? '#2a2a2a' : '#f0f0f0', padding: '4px 10px', borderRadius: 20, textDecoration: 'none' }}>
          𝕏 {profile.twitter.startsWith('@') ? profile.twitter : `@${profile.twitter}`}
        </a>
      )}
      {profile?.discord && (
        <span style={{ fontSize: 12, fontWeight: 700, color: '#5865F2', background: dark ? '#1a1a3d' : '#eef0ff', padding: '4px 10px', borderRadius: 20 }}>
          🎮 {profile.discord}
        </span>
      )}
    </div>
  )

  return (
    <div className={mainTab === 'annonces' ? 'trades-wide' : undefined} style={{ maxWidth: 'var(--page-max, 1200px)', margin: '0 auto', fontFamily: 'Inter, sans-serif' }}>
      <ScrollToTopButton />

      {/* ── En-tête + onglets principaux ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontWeight: 900, fontSize: 32, letterSpacing: '-0.5px', margin: 0 }}>{t('trades_title')}</h1>
        {mainTab === 'annonces' && (
          <Link href="/trades/nouveau" className="btn-main btn-primary" style={{ padding: '10px 24px', fontSize: 14 }}>
            {t('trades_post')}
          </Link>
        )}
      </div>

      {/* Tabs principaux */}
      <div className="tr-tabs">
        {([
          { key: 'annonces', label: T('annonces') },
          { key: 'matches', label: `${t('trades_for_you')}${matches && matches.length > 0 ? ` (${matches.length})` : ''}` },
          { key: 'swipe', label: 'Swipe' },
          { key: 'rencontre', label: 'Rencontre' },
          { key: 'echanges', label: `${T('myTrades')}${pendingOffers.length > 0 ? ` (${pendingOffers.length})` : ''}` },
        ] as const).map(tab => (
          <button key={tab.key} onClick={() => setMainTab(tab.key)} className={mainTab === tab.key ? 'on' : ''}>{tab.label}</button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* Onglet POUR TOI -- matches wishlist <-> collection                    */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {mainTab === 'matches' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ fontSize: 13, color: 'var(--text3, #888)', margin: 0 }}>{t('trades_matches_intro')}</p>

          {/* Recherche élargie : classe les membres dont les cartes à vendre / échanger croisent ta wishlist et tes cartes */}
          <div style={{ border: '2px solid #f39c12', borderRadius: 16, padding: 16, background: 'var(--card-bg, #fff)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button onClick={() => searchPartners(partners !== null)} disabled={partnersState === 'loading'}
                style={{ background: '#f39c12', color: '#1a1200', border: 'none', borderRadius: 10, padding: '10px 18px', fontWeight: 900, fontSize: 13, cursor: partnersState === 'loading' ? 'wait' : 'pointer' }}>
                🔍 {partnersState === 'loading' ? T('analyseDesCollections') : partners ? T('relancerLaRecherche') : T('chercherLesMeilleursPartenaires')}
              </button>
              <span style={{ fontSize: 12, color: 'var(--text3, #888)' }}>
                {partners ? T('membresAnalyses', { v0: partners.scanned }) : T('parcourtLesCartesA')}
              </span>
            </div>
            {partnersState === 'error' && <p style={{ color: '#d6293e', fontSize: 13, margin: '10px 0 0' }}>{T('laRechercheAEchoue')}</p>}
            {partners && partners.list.length === 0 && <p style={{ fontSize: 13, margin: '10px 0 0' }}>{T('aucunEchangePossiblePour')}</p>}
            {partners && partners.list.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
                {partners.list.map((m: any) => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', border: '1px solid var(--border, #eee)', borderRadius: 12, padding: 10 }}>
                    <div title={T('scoreDInteretDe')} style={{ width: 52, height: 52, border: '3px solid #f39c12', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 20, color: '#b9770e', flex: 'none' }}>{m.score}</div>
                    <img loading="lazy" src={m.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(m.name)}&background=003DA6&color=fff`} style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} alt="" />
                    <div style={{ flex: 1, minWidth: 160 }}>
                      <Link href={`/galerie/${m.id}`} style={{ fontWeight: 800, color: 'inherit', textDecoration: 'none' }}>{m.name}</Link>
                      {m.perfect && <span style={{ marginLeft: 8, background: '#f39c12', color: '#fff', fontSize: 10, fontWeight: 900, padding: '2px 8px', borderRadius: 20 }}>{T('echangeParfait')}</span>}
                      {m.balanced && <span style={{ marginLeft: 6, background: '#1e9e57', color: '#fff', fontSize: 10, fontWeight: 900, padding: '2px 8px', borderRadius: 20 }}>{T('valeursEquilibrees')}</span>}
                      <div style={{ fontSize: 12, color: 'var(--text3, #888)', marginTop: 2 }}>
                        Il a {m.theyHave.length} carte{m.theyHave.length > 1 ? 's' : ''} que tu cherches{m.theyHaveValue > 0 ? ` (≈ ${Math.round(m.theyHaveValue)} €)` : ''} · tu en as {m.theyWantFromMe.length} qu’il cherche{m.theyWantValue > 0 ? ` (≈ ${Math.round(m.theyWantValue)} €)` : ''}
                      </div>
                      {(m.theyHaveForTrade > 0 || m.theyWantForTrade > 0) && (
                        <div style={{ fontSize: 11, color: '#1e9e57', fontWeight: 700, marginTop: 2 }}>
                          <span style={{ display: 'inline-block', background: '#1e9e57', color: '#fff', borderRadius: '50%', width: 13, height: 13, textAlign: 'center', fontSize: 8, lineHeight: '13px', marginRight: 4 }}>€</span>
                          {T('dontAVendreEchanger', { v0: m.theyHaveForTrade, v1: m.theyWantForTrade })}
                        </div>
                      )}
                    </div>
                    {/* Les cartes concernées : de chaque côté, les 8 premières (touche une carte pour la voir dans la galerie du membre) */}
                    <div style={{ flexBasis: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {[
                        { title: T('ilAEtTu'), cards: m.theyHave, owner: m.id },
                        { title: T('tuAsEtIl'), cards: m.theyWantFromMe, owner: null },
                      ].map(col => col.cards.length > 0 && (
                        <div key={col.title}>
                          <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text3, #888)', marginBottom: 6 }}>{col.title}</div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            {col.cards.slice(0, 8).map((c: any) => {
                              const inner = (
                                <>
                                  <div style={{ position: 'relative', aspectRatio: '2.5/3.5', overflow: 'hidden', background: 'var(--bg3, #f4f4f4)' }}>
                                    {c.image_recto && <img loading="lazy" src={c.image_recto_thumb || c.image_recto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                                    {c.disponible_vente && <span title={T('aVendreEchanger')} style={{ position: 'absolute', right: 2, bottom: 2, background: '#1e9e57', color: '#fff', fontSize: 8, fontWeight: 900, width: 14, height: 14, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 1.5px #fff' }}>€</span>}
                                  </div>
                                  <div style={{ fontSize: 10, fontWeight: 700, marginTop: 3, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom}</div>
                                  <div style={{ fontSize: 9, color: 'var(--text3, #888)', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{(c.jeu ? [c.collection, c.etat, c.langue, c.edition] : [c.annee, c.collection || c.marque]).filter(Boolean).join(' · ')}</div>
                                </>
                              )
                              const title = [c.nom, c.annee, c.marque, c.collection, c.variation, c.num].filter(Boolean).join(' · ')
                              return c.image_recto
                                ? <button key={c.id} type="button" onClick={() => setViewerCard({ card: c, owner: col.owner })} title={title} style={{ width: 72, color: 'inherit', background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>{inner}</button>
                                : <div key={c.id} title={title} style={{ width: 72 }}>{inner}</div>
                            })}
                            {col.cards.length > 8 && <div style={{ alignSelf: 'center', fontSize: 12, fontWeight: 700, color: 'var(--text3, #888)' }}>+{col.cards.length - 8}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => setTradeModal({ userId: m.id, name: m.name, targetIds: m.theyHave.map((c: any) => c.id), myIds: m.theyWantFromMe.map((c: any) => c.id) })}
                      style={{ background: '#1b5e20', color: '#fff', border: 'none', borderRadius: 10, padding: '9px 16px', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                      🔄 {t('trades_propose_exchange')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {matches === null ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[0, 1, 2].map(i => <SkeletonBlock key={i} style={{ height: 120, borderRadius: 16 }} />)}
            </div>
          ) : matches.length === 0 ? (
            <EmptyState icon="🎯" title={t('trades_matches_empty')}
              action={<Link href="/wishlist" className="btn-main btn-primary" style={{ padding: '10px 24px', fontSize: 14 }}>{t('trades_matches_empty_cta')}</Link>} />
          ) : matches.map((m: any) => (
            <div key={m.id} style={{
              background: 'var(--card-bg, #fff)', border: m.perfect ? '2px solid #f39c12' : '1px solid var(--border, #eee)',
              borderRadius: 16, padding: 16, boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
                <img loading="lazy" src={m.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(m.name)}&background=003DA6&color=fff`}
                  style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} alt="" />
                <Link href={`/galerie/${m.id}`} style={{ fontWeight: 800, fontSize: 16, color: 'inherit', textDecoration: 'none' }}>{m.name}</Link>
                {m.perfect && <span style={{ background: '#f39c12', color: '#fff', fontSize: 11, fontWeight: 900, padding: '3px 10px', borderRadius: 20 }}>⭐ {t('trades_match_perfect')}</span>}
                <button onClick={() => setTradeModal({
                  userId: m.id, name: m.name,
                  targetIds: m.theyHave.map((c: any) => c.id), myIds: m.theyWantFromMe.map((c: any) => c.id),
                })} style={{ marginLeft: 'auto', background: '#1b5e20', color: '#fff', border: 'none', borderRadius: 10, padding: '9px 16px', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                  🔄 {t('trades_propose_exchange')}
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
                {[
                  { title: t('trades_match_they_have'), cards: m.theyHave },
                  { title: t('trades_match_they_want'), cards: m.theyWantFromMe },
                ].map(col => col.cards.length > 0 && (
                  <div key={col.title}>
                    <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text3, #888)', marginBottom: 8 }}>{col.title}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {col.cards.slice(0, 6).map((c: any) => (
                        <button key={c.id} type="button" onClick={() => c.image_recto && setViewerCard({ card: c, owner: null })} title={[c.nom, c.annee, c.marque].filter(Boolean).join(' · ')} style={{ width: 64, background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: c.image_recto ? 'pointer' : 'default', color: 'inherit', font: 'inherit' }}>
                          <div style={{ aspectRatio: '2.5/3.5', overflow: 'hidden', background: 'var(--bg3, #f4f4f4)' }}>
                            {c.image_recto && <img loading="lazy" src={c.image_recto_thumb || c.image_recto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                          </div>
                          <div style={{ fontSize: 10, fontWeight: 700, marginTop: 3, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom}</div>
                        </button>
                      ))}
                      {col.cards.length > 6 && <div style={{ alignSelf: 'center', fontSize: 12, color: 'var(--text3, #888)', fontWeight: 700 }}>+{col.cards.length - 6}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {viewerCard && (
        <Viewer3D
          popup={toViewerCard(viewerCard.card)}
          accent="#003DA6"
          onClose={() => setViewerCard(null)}
          getTags={() => null}
          userId={viewerCard.owner || undefined}
        />
      )}

      {mainTab === 'swipe' && (
        <SwipeDeck
          onClose={() => setMainTab('annonces')}
          onPropose={(userId, name, theirCardId, myCardId) => { setMainTab('annonces'); setTradeModal({ userId, name, targetIds: [theirCardId], myIds: [myCardId] }) }}
        />
      )}

      {mainTab === 'rencontre' && userId && (
        <RencontreTab
          userId={userId}
          matches={matches}
          partnerId={rencontreWith}
          onPartner={setRencontreWith}
          onPropose={m => setTradeModal({ userId: m.id, name: m.name, targetIds: m.theyHave.map((c: any) => c.id), myIds: m.theyWantFromMe.map((c: any) => c.id) })}
          onViewCard={(card, owner) => setViewerCard({ card, owner })}
        />
      )}

      {offerFor && (
        <OfferModal sellerId={offerFor.sellerId} sellerName={offerFor.name} presetCardId={offerFor.cardId} onClose={() => setOfferFor(null)} onCreated={() => setOfferFor(null)} />
      )}

      {tradeModal && (
        <TradeModal
          targetUserId={tradeModal.userId}
          targetUserName={tradeModal.name}
          initialTargetSelected={tradeModal.targetIds}
          initialMySelected={tradeModal.myIds}
          initialMessage={tradeModal.message}
          counterOfId={tradeModal.counterOfId}
          redirectToChat={false}
          onClose={() => { setTradeModal(null); setDrafts(listDrafts()) }}
          onSuccess={() => { setTradeModal(null); setDrafts(listDrafts()); toast.success(t('trades_offer_sent')); setMainTab('echanges'); loadTradeOffers() }}
        />
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* Onglet ANNONCES FORUM                                                 */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {mainTab === 'annonces' && (
        <>
          <style>{`
            /* Onglet Annonces sur grand écran : sort du cadre du <main> (page plus large). En dessous de 1100 px rien ne change. */
            @media (min-width: 1100px) {
              .trades-wide { max-width: none !important; width: min(96vw, 2000px) !important; margin: 0 0 0 calc(50% - min(48vw, 1000px)) !important; }
            }
          `}</style>
          <div className="tr-layout">
            {/* Rail de filtres */}
            <aside className={`tr-rail${railOpen ? ' open' : ''}`}>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t('trades_search')} className="tr-inp tr-o-search" />
              <div className="tr-grp tr-o-type tr-fold">
                <h4>Type</h4>
                <div className="tr-pills">
                  {(['tous', 'offre', 'recherche'] as const).map(f => (
                    <button key={f} onClick={() => setFilter(f)} className={`tr-pill${filter === f ? ' on' : ''}`}>{f === 'tous' ? t('trades_all') : f === 'offre' ? t('trades_offers') : t('trades_searches')}</button>
                  ))}
                  <button onClick={() => setShowFavoritesOnly(v => !v)} className={`tr-pill gold${showFavoritesOnly ? ' on' : ''}`}>⭐ {t('trades_favorites')}</button>
                </div>
              </div>
              <div className="tr-grp tr-o-sport tr-fold">
                <h4>{t('trades_sport_label')}</h4>
                <div className="tr-pills">
                  {Object.entries(SPORTS).map(([key, emoji]) => {
                    const labels: Record<string, string> = { basket: T('sBasket'), foot: T('sFoot'), football_us: T('sFootUs'), baseball: 'Baseball', hockey: 'Hockey', pokemon: 'Pokémon', tcg: 'TCG' }
                    return (
                      <button key={key} onClick={() => { setFSport(fSport === key ? '' : key); setSportBounceKey(key); setTimeout(() => setSportBounceKey(k => k === key ? null : k), 400) }} title={labels[key]} className={`tr-pill${fSport === key ? ' on' : ''}`}>
                        <span className={sportBounceKey === key ? 'sport-emoji-bounce' : undefined}>{emoji}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="tr-grp tr-o-tags">
                <h4>Tags</h4>
                <div className="tr-g4">
                  {(['rc', 'auto', 'patch', 'num'] as const).map(k => (
                    <button key={k} data-k={k} onClick={() => setFTags(prev => ({ ...prev, [k]: !prev[k] }))} className={`gf-b${fTags[k] ? ' on' : ''}`}>{fTags[k] && <span className="selection-check-pop">✓ </span>}{k === 'num' ? '# NUM' : k.toUpperCase()}</button>
                  ))}
                </div>
              </div>
              <div className="tr-grp tr-o-team">
                <h4>{T('equipe')}</h4>
                <input value={fEquipe} onChange={e => setFEquipe(e.target.value)} placeholder={t('trades_filter_team_placeholder')} className="tr-inp" />
              </div>
              <div className="tr-grp tr-o-year tr-fold">
                <h4>{T('annee')}</h4>
                <input value={fAnnee} onChange={e => setFAnnee(e.target.value)} placeholder={t('trades_filter_year_placeholder')} className="tr-inp" />
              </div>
              <div className="tr-grp tr-o-sort tr-fold">
                <h4>Tri</h4>
                <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="tr-inp">
                  <option value="recent">{t('trades_sort_recent')}</option>
                  <option value="valeur_desc">{t('trades_sort_value_desc')}</option>
                  <option value="valeur_asc">{t('trades_sort_value_asc')}</option>
                </select>
              </div>
              <Link href="/trades/nouveau" className="tr-post tr-o-post tr-fold">{t('trades_post')}</Link>
              <button type="button" className="tr-filter-toggle tr-o-toggle" onClick={() => setRailOpen(o => !o)} aria-expanded={railOpen}>{railOpen ? T('moinsDeFiltres') : `Plus de filtres${((fTags.rc ? 1 : 0) + (fTags.auto ? 1 : 0) + (fTags.patch ? 1 : 0) + (fTags.num ? 1 : 0) + (filter !== 'tous' ? 1 : 0) + (showFavoritesOnly ? 1 : 0) + (fSport ? 1 : 0) + (fAnnee ? 1 : 0)) > 0 ? ` · ${(fTags.rc ? 1 : 0) + (fTags.auto ? 1 : 0) + (fTags.patch ? 1 : 0) + (fTags.num ? 1 : 0) + (filter !== 'tous' ? 1 : 0) + (showFavoritesOnly ? 1 : 0) + (fSport ? 1 : 0) + (fAnnee ? 1 : 0)}` : ''} ▼`}</button>
            </aside>
            <div className="tr-main">
              {/* Bandeau de tags (comme dans la galerie) + choix de l'affichage */}
              <div className="tr-tagbar">
                <span className="tr-count">{T('annonces2', { v0: filteredForum.length })}</span>
              </div>
          {loadingForum ? (
            <div className="trades-forum-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} style={{ background: 'var(--card-bg, #fff)', borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border, #eee)' }}>
                  <SkeletonBlock style={{ width: '100%', aspectRatio: '16/9', borderRadius: 0 }} />
                  <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <SkeletonBlock style={{ height: 14, width: '70%' }} />
                    <SkeletonBlock style={{ height: 12, width: '45%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            filteredForum.length === 0 ? (
              <EmptyState icon="🔄" title={t('trades_no_ads_yet')}
                action={<Link href="/trades/nouveau" className="btn-main btn-primary" style={{ padding: '10px 24px', fontSize: 14 }}>{t('trades_first_to_post')}</Link>} />
            ) : (
              <div className={`trades-forum-grid tr-grid tk`}>
                {filteredForum.map(trade => {
                  const isSale = (trade as any)._source === 'galerie'
                  const price = isSale && (trade as any).prix_vente != null ? Number((trade as any).prix_vente) : null
                  const kind = isSale ? 'galerie' : trade.type === 'offre' ? 'offre' : 'recherche'
                  const kindLabel = isSale ? 'Vente/Trade' : trade.type === 'offre' ? T('offre') : T('recherche')
                  // carte à vendre d'un autre membre (avec ou sans prix affiché) : offre directe, ou ajout au lot de ce vendeur
                  const canOffer = isSale && !(trade as any).reservee && !!userId && !!(trade as any).user_id && (trade as any).user_id !== userId
                  return (
                    <div key={trade.id} className={`tr-card tfc tk`} data-kind={kind} onClick={() => { setPopup(trade); setPopupShowVerso(false) }}>
                      <div className="tr-top">
                        <span className="tr-kind">{kindLabel}</span>
                        <span className="tr-date">{new Date(trade.created_at).toLocaleDateString(localeFor(lang))}</span>
                      </div>
                      <div className="tr-img">
                        <button onClick={e => toggleFavorite(trade, e)} className="tr-fav"
                          aria-label={favorites.has(favKey(trade)) ? t('trades_unfavorite') : t('trades_favorite')}>
                          {favorites.has(favKey(trade)) ? '⭐' : <span style={{ opacity: 0.7 }}>☆</span>}
                        </button>
                        {canOffer && <LotButton opens className="lot-on-img" sellerId={(trade as any).user_id} sellerName={trade.profiles?.display_name || T('ceMembre')} card={{ id: String(trade.id), nom: trade.joueur || trade.titre, image: (trade as any).image_recto_thumb || trade.image_url, prix: price }} />}
                        {trade.image_url
                          ? <img loading="lazy" decoding="async" src={(trade as any).image_recto_thumb || trade.image_url} alt={trade.titre}
                              ref={el => { if (el && el.complete && el.naturalWidth > el.naturalHeight) el.parentElement?.setAttribute('data-land', '1') }}
                              onLoad={e => { const i = e.currentTarget; if (i.naturalWidth > i.naturalHeight) i.parentElement?.setAttribute('data-land', '1') }} />
                          : <div className="card-placeholder" style={{ height: 80, fontSize: 32 }}>🃏</div>}
                      </div>
                      <div className="tr-body">
                        <h3>{trade.joueur || trade.titre}</h3>
                        {trade.equipe && <p className="tr-team">{trade.equipe}</p>}
                        <p className="tr-sub">{(trade.joueur ? String(trade.titre || '').replace(trade.joueur, '').replace(/\s+/g, ' ').trim() : '') || '\u00a0'}</p>
                        <div className="gc-slot tr-slot"><AtoutsStrip rc={trade.rc} auto={trade.auto} patch={trade.patch} num={typeof trade.num === "string" ? trade.num : (trade.num ? "NUM" : null)} /></div>
                        <div className="tr-seller">
                          <img loading="lazy" src={trade.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(trade.profiles?.display_name || 'U')}&background=003DA6&color=fff`} alt="" />
                          <span>{trade.profiles?.display_name}</span>
                          {price != null && <b className="tr-price">{price.toLocaleString(currentLocale(), { maximumFractionDigits: 2 })} €</b>}
                          {canOffer && (
                            <button type="button" className="tr-offer" onClick={e => { e.stopPropagation(); setOfferFor({ sellerId: (trade as any).user_id, name: trade.profiles?.display_name || T('ceMembre'), cardId: String((trade as any).id) }) }}>{T('offre')}</button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
                {(!tradesDone || !ventesDone) && (
                  <div ref={forumSentinelRef} style={{ gridColumn: '1/-1', textAlign: 'center', padding: 16, color: 'var(--text3, #bbb)', fontSize: 12 }}>
                    {loadingMoreForum ? '…' : ''}
                  </div>
                )}
              </div>
            )
          )}
            </div>
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* Onglet MES ÉCHANGES (offres directes)                                 */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {mainTab === 'echanges' && (
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          {drafts.length > 0 && (
            <div style={{ marginBottom: 16, border: '1.5px dashed var(--border, #ccc)', borderRadius: 12, padding: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text2, #888)', marginBottom: 8 }}>{T('brouillonsDOffres')}</div>
              {drafts.map(d => (
                <div key={d.userId} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0' }}>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 700 }}>{d.name} <span style={{ fontWeight: 400, color: 'var(--text3, #888)' }}>· {d.myIds.length}↔{d.targetIds.length}</span></span>
                  <button onClick={() => setTradeModal({ userId: d.userId, name: d.name, targetIds: [], myIds: [] })} style={{ border: 'none', borderRadius: 8, padding: '6px 12px', background: '#003DA6', color: 'white', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>Reprendre</button>
                  <button onClick={() => { clearDraft(d.userId); setDrafts(listDrafts()) }} aria-label={T('supprimerLeBrouillon')} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 16, color: 'var(--text3, #999)' }}>×</button>
                </div>
              ))}
            </div>
          )}
          {/* Sous-onglets */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            {(['pending', 'history', 'prices'] as const).map(sub => (
              <button key={sub} onClick={() => setOfferTab(sub)} style={{
                border: 'none', borderRadius: 50, padding: '8px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer',
                background: offerTab === sub ? '#003DA6' : 'var(--bg3, #f0f0f0)',
                color: offerTab === sub ? '#fff' : 'var(--text2, #555)',
              }}>
                {sub === 'pending' ? `${t('trades_in_progress')} (${pendingOffers.length})` : sub === 'history' ? `Historique (${historyOffers.length})` : T('offresDePrix')}
              </button>
            ))}
          </div>

          {offerTab === 'prices' ? (
            userId ? <PriceOffersTab userId={userId} /> : null
          ) : loadingOffers ? (
            <div style={{ textAlign: 'center', color: 'var(--text3, #bbb)', padding: '48px 0' }}>{t('setlist_loading')}</div>
          ) : shownOffers.length === 0 ? (
            <EmptyState icon="🔁" title={offerTab === 'pending' ? t('echanges_empty_pending') : t('echanges_empty_history')}
              action={<button onClick={() => setMainTab('annonces')} style={{ background: '#003DA6', color: 'white', border: 'none', padding: '10px 20px', borderRadius: 50, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>{t('trades_browse_forum_cta')}</button>} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {shownOffers.map(trade => {
                const STATUS_LABEL: Record<string, { label: string; color: string; bg: string }> = {
                  pending:   { label: t('echanges_status_pending'),   ...TRADE_STATUS_COLOR.pending },
                  accepted:  { label: t('echanges_status_accepted'),  ...TRADE_STATUS_COLOR.accepted },
                  refused:   { label: t('echanges_status_refused'),   ...TRADE_STATUS_COLOR.refused },
                  cancelled: { label: t('echanges_status_cancelled'), ...TRADE_STATUS_COLOR.cancelled },
                  countered: { label: t('echanges_status_countered'), ...TRADE_STATUS_COLOR.countered },
                  expired:   { label: t('echanges_status_expired'),   ...TRADE_STATUS_COLOR.expired },
                  completed: { label: t('echanges_status_completed'), ...TRADE_STATUS_COLOR.completed },
                }
                const isSender = trade.sender_id === userId
                const status = STATUS_LABEL[trade.status] || STATUS_LABEL.cancelled
                const otherName = isSender ? trade.receiver_name : trade.sender_name
                const otherUserId = isSender ? trade.receiver_id : trade.sender_id
                const myCards = isSender ? trade.offered_cards : trade.requested_cards
                const theirCards = isSender ? trade.requested_cards : trade.offered_cards
                const myValue = sumValue(myCards), theirValue = sumValue(theirCards)
                const myShipped = isSender ? trade.sender_shipped_at : trade.receiver_shipped_at
                const theirShipped = isSender ? trade.receiver_shipped_at : trade.sender_shipped_at
                const myReceived = isSender ? trade.sender_received_at : trade.receiver_received_at
                const theirReceived = isSender ? trade.receiver_received_at : trade.sender_received_at
                const draft = reviewDraft[trade.id] || { rating: 0, comment: '' }

                return (
                  <div key={trade.id} style={{ background: 'var(--card-bg, #fff)', borderRadius: 16, padding: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.07)', border: '1.5px solid var(--border, #f0f0f0)' }}>
                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text, #333)' }}>
                        {isSender ? `${t('trades_sent_to')} ${otherName}` : `${t('trades_received_from')} ${otherName}`}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 11, color: 'var(--text3, #aaa)' }}>{new Date(trade.created_at).toLocaleDateString(localeFor(lang))}</span>
                        <span style={{ background: status.bg, color: status.color, fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 20 }}>{status.label}</span>
                      </div>
                    </div>

                    {/* Cartes */}
                    <div className="tt-row" style={{ marginBottom: 12 }}>
                      <div className="tt-side">
                        <div style={{ fontSize: 11, color: 'var(--text3, #888)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 6 }}>{T('tuOffres')}</div>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {myCards.map((c: any, i: number) => {
                            const q = [c.nom || c.card_nom, c.annee, c.marque, c.rc ? 'RC' : '', c.auto ? 'auto' : '', c.patch ? 'patch' : ''].filter(Boolean).join(' ')
                            return (
                              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                                <CardThumb card={c} />
                                {q && <a href={`https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent(q)}&LH_Sold=1&LH_Complete=1`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 9, color: '#0064d2', fontWeight: 700, textDecoration: 'none' }}>eBay →</a>}
                              </div>
                            )
                          })}
                          {myCards.length === 0 && <span style={{ color: 'var(--text3, #bbb)', fontSize: 13 }}>{T('aucune')}</span>}
                        </div>
                        {myCards.length > 0 && <div style={{ fontSize: 11, color: 'var(--text3, #888)', marginTop: 4 }}>{myCards.map((c: any) => c.nom || c.card_nom || '').filter(Boolean).join(', ')}</div>}
                      </div>
                      <div title={t('trades_swap_title')} className="tt-mid"><span>⇄</span></div>
                      <div className="tt-side">
                        <div style={{ fontSize: 11, color: 'var(--text3, #888)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 6 }}>{T('tuDemandes')}</div>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {theirCards.map((c: any, i: number) => {
                            const q = [c.nom || c.card_nom, c.annee, c.marque, c.rc ? 'RC' : '', c.auto ? 'auto' : '', c.patch ? 'patch' : ''].filter(Boolean).join(' ')
                            return (
                              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                                <CardThumb card={c} />
                                {q && <a href={`https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent(q)}&LH_Sold=1&LH_Complete=1`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 9, color: '#0064d2', fontWeight: 700, textDecoration: 'none' }}>eBay →</a>}
                              </div>
                            )
                          })}
                          {theirCards.length === 0 && <span style={{ color: 'var(--text3, #bbb)', fontSize: 13 }}>{T('aucune')}</span>}
                        </div>
                        {theirCards.length > 0 && <div style={{ fontSize: 11, color: 'var(--text3, #888)', marginTop: 4 }}>{theirCards.map((c: any) => c.nom || c.card_nom || '').filter(Boolean).join(', ')}</div>}
                      </div>
                      <div className="tt-stub">{T('echangeN', { v0: String(trade.id).slice(-4).toUpperCase() })}</div>
                    </div>

                    {/* Valeur estimee des deux cotes (cartes de galerie ayant une valeur) */}
                    {(myValue > 0 || theirValue > 0) && (
                      <div style={{ marginBottom: 12, fontSize: 12, color: 'var(--text2, #555)', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                        <span>{t('trades_value_give')} <b>{myValue.toFixed(0)}€</b></span>
                        <span>{t('trades_value_get')} <b>{theirValue.toFixed(0)}€</b></span>
                        <span style={{ fontWeight: 800, color: Math.abs(myValue - theirValue) <= Math.max(5, Math.max(myValue, theirValue) * 0.15) ? '#1b5e20' : '#c0392b' }}>
                          {t('trades_value_gap')} {Math.abs(myValue - theirValue).toFixed(0)}€
                        </span>
                      </div>
                    )}
                    {trade.status === 'pending' && trade.expires_at && (
                      <div style={{ marginBottom: 10, fontSize: 12, color: 'var(--text3, #888)' }}>
                        ⏳ {t('trades_expires_on')} {new Date(trade.expires_at).toLocaleDateString(localeFor(lang))}
                      </div>
                    )}

                    {/* Message */}
                    {trade.message && (
                      <div style={{ marginBottom: 12, background: 'var(--bg3, #f8f8f8)', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text2, #555)' }}>
                        💬 {trade.message}
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button onClick={() => router.push(`/messages?to=${otherUserId}`)}
                        style={{ border: '1.5px solid #003DA6', borderRadius: 50, padding: '9px 18px', background: 'var(--card-bg, #fff)', color: '#003DA6', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                        💬 Discuter
                      </button>
                      {trade.status === 'pending' && !isSender && (
                        <>
                          <button disabled={acting !== null} onClick={() => actOnOffer(trade.id, 'accept')}
                            style={{ flex: 1, border: 'none', borderRadius: 50, padding: '10px', background: '#003DA6', color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                            {acting === trade.id + 'accept' ? '…' : '✓ Accepter'}
                          </button>
                          <button disabled={acting !== null} onClick={() => actOnOffer(trade.id, 'refuse')}
                            style={{ flex: 1, border: '2px solid var(--border, #ccc)', borderRadius: 50, padding: '10px', background: 'var(--card-bg, #fff)', color: 'var(--text2, #555)', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                            {acting === trade.id + 'refuse' ? '…' : '✕ Refuser'}
                          </button>
                          <button disabled={acting !== null} onClick={() => setTradeModal({
                            userId: otherUserId, name: otherName, counterOfId: trade.id,
                            targetIds: (trade.offered_cards || []).map((c: any) => c.id),
                            myIds: (trade.requested_cards || []).map((c: any) => c.id),
                          })}
                            style={{ border: '2px solid #003DA6', borderRadius: 50, padding: '10px 16px', background: 'var(--card-bg, #fff)', color: '#003DA6', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                            ↩️ {t('trades_counter_offer')}
                          </button>
                        </>
                      )}
                      {trade.status === 'pending' && isSender && (() => {
                        const waitedMs = Date.now() - new Date(trade.updated_at || trade.created_at).getTime()
                        const daysLeft = Math.max(1, Math.ceil((3 * 24 * 3600 * 1000 - waitedMs) / (24 * 3600 * 1000)))
                        return waitedMs >= 3 * 24 * 3600 * 1000 ? (
                          <button disabled={acting !== null} onClick={() => nudgeOffer(trade.id)}
                            style={{ border: 'none', borderRadius: 50, padding: '9px 20px', background: '#003DA6', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                            {acting === trade.id + 'nudge' ? '…' : '👋 Relancer'}
                          </button>
                        ) : (
                          <span style={{ alignSelf: 'center', fontSize: 12, color: 'var(--text3, #888)' }}>{T('relancePossibleDansJ', { v0: daysLeft })}</span>
                        )
                      })()}
                      {trade.status === 'pending' && isSender && (
                        <button disabled={acting !== null} onClick={() => actOnOffer(trade.id, 'cancel')}
                          style={{ border: '2px solid var(--border, #ccc)', borderRadius: 50, padding: '9px 20px', background: 'var(--card-bg, #fff)', color: 'var(--text3, #888)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                          {acting === trade.id + 'cancel' ? '…' : 'Annuler l\'offre'}
                        </button>
                      )}
                    </div>

                    {/* Suivi apres acceptation */}
                    {(trade.status === 'accepted' || trade.status === 'completed') && (
                      <div style={{ marginTop: 14, borderTop: '1px dashed var(--border, #e5e5e5)', paddingTop: 12 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text3, #888)', marginBottom: 8 }}>{t('trades_track_title')}</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12, marginBottom: 10 }}>
                          <span>{myShipped ? '✅' : '⬜'} {t('trades_track_you_shipped')}</span>
                          <span>{theirShipped ? '✅' : '⬜'} {t('trades_track_they_shipped')}</span>
                          <span>{myReceived ? '✅' : '⬜'} {t('trades_track_you_received')}</span>
                          <span>{theirReceived ? '✅' : '⬜'} {t('trades_track_they_received')}</span>
                        </div>
                        {trade.status === 'accepted' && (
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            {!myShipped && (
                              <button disabled={acting !== null} onClick={() => trackTrade(trade.id, 'ship')}
                                style={{ border: 'none', borderRadius: 50, padding: '9px 16px', background: '#003DA6', color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
                                {acting === trade.id + 'ship' ? '…' : '📦 ' + t('trades_mark_shipped')}
                              </button>
                            )}
                            {!myReceived && (
                              <button disabled={acting !== null} onClick={() => trackTrade(trade.id, 'receive')}
                                style={{ border: 'none', borderRadius: 50, padding: '9px 16px', background: '#1b5e20', color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
                                {acting === trade.id + 'receive' ? '…' : '✅ ' + t('trades_mark_received')}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Avis apres un echange termine */}
                    {trade.status === 'completed' && (
                      <div style={{ marginTop: 14, borderTop: '1px dashed var(--border, #e5e5e5)', paddingTop: 12 }}>
                        {trade.my_review ? (
                          <div style={{ fontSize: 12, color: 'var(--text2, #555)' }}>
                            {t('trades_review_yours')} : {'⭐'.repeat(trade.my_review.rating)}{trade.my_review.comment ? ` — ${trade.my_review.comment}` : ''}
                          </div>
                        ) : (
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>{t('trades_review_title')}</div>
                            <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
                              {[1, 2, 3, 4, 5].map(n => (
                                <button key={n} onClick={() => setReviewDraft(prev => ({ ...prev, [trade.id]: { ...draft, rating: n } }))}
                                  style={{ border: 'none', background: 'none', fontSize: 24, cursor: 'pointer', opacity: n <= draft.rating ? 1 : 0.25, padding: 0 }}>⭐</button>
                              ))}
                            </div>
                            <input value={draft.comment} maxLength={500} placeholder={t('trades_review_placeholder')}
                              onChange={e => setReviewDraft(prev => ({ ...prev, [trade.id]: { ...draft, comment: e.target.value } }))}
                              style={{ width: '100%', boxSizing: 'border-box', marginBottom: 8 }} />
                            <button disabled={!draft.rating || acting !== null} onClick={() => submitReview(trade.id)}
                              style={{ border: 'none', borderRadius: 50, padding: '9px 18px', background: draft.rating ? '#003DA6' : '#ccc', color: '#fff', fontWeight: 800, fontSize: 12, cursor: draft.rating ? 'pointer' : 'default' }}>
                              {acting === trade.id + 'review' ? '…' : t('trades_review_send')}
                            </button>
                          </div>
                        )}
                        {trade.their_review && (
                          <div style={{ fontSize: 12, color: 'var(--text2, #555)', marginTop: 8 }}>
                            {t('trades_review_theirs')} : {'⭐'.repeat(trade.their_review.rating)}{trade.their_review.comment ? ` — ${trade.their_review.comment}` : ''}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Popup annonce forum ─────────────────────────────────────────────── */}
      {popup && createPortal(
        <div onClick={() => setPopup(null)} className="trade-popup-overlay" style={{
          // inset:0 plutot que width:100vw/height:100vh -- seul endroit du site a
          // utiliser 100vh pour un plein ecran (sinon toujours position:fixed+inset:0,
          // voir CommentsModal/TradeModal/QrModal/etc.) : sur WebView Android/mobile
          // Chrome, 100vh ne se retracte pas avec la barre d'adresse repliable, ce qui
          // peut deborder ou etre trop court selon son etat au moment du rendu.
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          // z-index au-dessus de la bottom nav (99999, volontairement tres haute --
          // voir MobileBottomNav.tsx) : sinon la barre de navigation, opaque, passe
          // par-dessus le bas de cette popup plein ecran et cache les boutons d'action.
          // Pas de backdrop-filter (evite modal-glass-overlay) : le flou plein ecran
          // est un cout GPU connu sur WebView Android, cause de ralentissements
          // signales au scroll dans cette popup precisement.
          zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
        }}>
          <style>{`
            @media (max-width: 599px) {
              .trade-popup-overlay { padding: 10px !important; }
            }
          `}</style>
          <div onClick={e => e.stopPropagation()} className="trade-popup-card" style={{
            background: 'var(--card-bg, #fff)', borderRadius: 20, overflow: 'hidden',
            maxWidth: 800, width: '100%', maxHeight: '90vh', boxSizing: 'border-box',
            display: 'flex', flexDirection: 'column',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          }}>
            <style>{`
              @media (min-width: 600px) {
                .trade-popup-inner { flex-direction: row !important; }
                .trade-popup-img { flex: 1 !important; min-height: 400px !important; }
                .trade-popup-info { flex: 0 0 360px !important; max-width: 360px !important; }
              }
              @media (max-width: 599px) {
                .trade-popup-img { height: 320px !important; min-height: unset !important; }
              }
            `}</style>
            <div className="trade-popup-inner" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1, minHeight: 0 }}>
              <div className="trade-popup-img" style={{ background: 'var(--bg3, #f8f8f8)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
                <div style={{
                  width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transform: popupFlipping ? 'rotateY(90deg)' : 'rotateY(0deg)',
                  transition: 'transform 0.15s ease', transformStyle: 'preserve-3d',
                }}>
                  {popup.image_url
                    ? <ImageZoom src={popupShowVerso && popup.image_verso ? popup.image_verso : popup.image_url} alt={popup.titre} key={popupShowVerso ? 'verso' : 'recto'} />
                    : <span style={{ fontSize: 80 }}>🃏</span>}
                </div>
                <div className="tp-badge" style={{ position: 'absolute', top: 12, left: 12, background: popup._source === 'galerie' ? '#6a1b9a' : popup.type === 'offre' ? '#2e7d32' : '#1976d2', color: 'white', padding: '4px 12px 4px 4px', borderRadius: 20, fontSize: 12, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>
                    {popup._source === 'galerie' ? '🏷️' : popup.type === 'offre' ? '📤' : '📥'}
                  </span>
                  {popup._source === 'galerie' ? 'Vente/Trade' : popup.type === 'offre' ? T('offre') : T('recherche')}
                </div>
                {popup._source === 'galerie' && popup.image_verso && (
                  // Bas-gauche : les 3 autres coins sont pris (badge type en
                  // haut-gauche, fermer en haut-droite, hint Zoom en bas-droite).
                  <button onClick={flipPopupVerso} className="tp-pill" style={{ position: 'absolute', bottom: 12, left: 12, background: 'rgba(0,0,0,0.6)', color: 'white', border: 'none', borderRadius: 20, padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                    {popupShowVerso ? '↩ Recto' : '↪ Verso'}
                  </button>
                )}
                {/* Croix de fermeture flottante sur l'image plutot que premier
                    element du panneau d'infos en dessous -- position plus
                    conventionnelle pour un bouton fermer de modale (coin
                    haut-droite), et evite qu'elle pousse le titre vers le bas. */}
                <button onClick={() => setPopup(null)} aria-label={T('fermer')} className="tp-close" style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.6)', color: 'white', border: 'none', width: 32, height: 32, borderRadius: '50%', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
              </div>
              <div className="trade-popup-info tp-info" style={{ padding: 24, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
                <h2 className="tp-title" style={{ fontWeight: 900, fontSize: 22, margin: 0 }}>{popup.titre}</h2>
                {(popup.joueur || popup.annee || popup.marque || popup.equipe || popup.collection || popup.card_number || popup.numerotation) && (
                  <div className="tp-box" style={{ background: 'var(--bg3, #f8f8f8)', borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {popup.joueur && <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{popup.sport ? (SPORTS[popup.sport] || '🏀') : '🃏'} {popup.joueur}</p>}
                    {popup.equipe && <p style={{ margin: 0, fontSize: 13, color: 'var(--text2, #666)' }}>🏟️ {popup.equipe}</p>}
                    {popup.annee && <p style={{ margin: 0, fontSize: 13, color: 'var(--text2, #666)' }}>📅 {popup.annee}</p>}
                    {popup.marque && <p style={{ margin: 0, fontSize: 13, color: 'var(--text2, #666)' }}>🏷️ {popup.marque}</p>}
                    {popup._source === 'galerie' && popup.collection && <p style={{ margin: 0, fontSize: 13, color: 'var(--text2, #666)' }}>📦 {popup.collection}{popup.variation ? ` · ${popup.variation}` : ''}</p>}
                    {!popup._source && popup.collection && <p style={{ margin: 0, fontSize: 13, color: 'var(--text2, #666)' }}>📦 {popup.collection}</p>}
                    {popup._source === 'galerie' && popup.grade && popup.grade !== 'Raw' && <p style={{ margin: 0, fontSize: 13, color: 'var(--text2, #666)' }}>⭐ {popup.grade}{popup.cert_number ? ` · #${popup.cert_number}` : ''}</p>}
                    {popup._source === 'galerie' && popup.num && <p style={{ margin: 0, fontSize: 13, color: 'var(--text2, #666)' }}>🔢 {popup.card_number || ''} {popup.num}</p>}
                    {!popup._source && (popup.card_number || popup.numerotation) && <p style={{ margin: 0, fontSize: 13, color: 'var(--text2, #666)' }}>🔢 {popup.card_number || ''} {popup.numerotation || ''}</p>}
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      <CardTagBadges rc={popup.rc} auto={popup.auto} patch={popup.patch} num={popup.num} size="lg" />
                    </div>
                  </div>
                )}
                {popup.description && <p style={{ fontSize: 14, color: 'var(--text2, #555)', lineHeight: 1.6, margin: 0 }}>{popup.description}</p>}
                {(() => {
                  const q = [popup.joueur || popup.titre, popup.annee, popup.marque, popup.rc ? 'RC' : '', popup.auto ? 'auto' : '', popup.patch ? 'patch' : '', popup.num ? 'numbered' : ''].filter(Boolean).join(' ')
                  return q ? (
                    <a href={`https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent(q)}`} target="_blank" rel="noopener noreferrer" className="tp-ebay"
                      style={{ display: 'block', background: '#f0f5ff', borderRadius: 10, padding: '10px 14px', fontSize: 13, fontWeight: 700, color: '#0064d2', textDecoration: 'none' }}>
                      {T('rechercherSurEbay')}
                    </a>
                  ) : null
                })()}
                <div className="tp-by" style={{ borderTop: '1px solid var(--border, #eee)', paddingTop: 16 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3, #999)', textTransform: 'uppercase', margin: '0 0 10px' }}>{t('trades_by')}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <img loading="lazy" src={popup.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(popup.profiles?.display_name || 'U')}&background=003DA6&color=fff`}
                      style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border, #eee)' }} alt="" />
                    <Link href={`/galerie/${popup.profiles?.id}`} onClick={() => setPopup(null)} style={{ fontWeight: 800, fontSize: 15, color: 'var(--text, #121212)', textDecoration: 'none' }}>
                      {popup.profiles?.display_name}
                    </Link>
                  </div>
                  <SocialBadges profile={popup.profiles} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto' }}>
                  {(popup.lien_vinted || popup.lien_ebay) && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      {popup.lien_vinted && (
                        <a href={popup.lien_vinted} target="_blank" rel="noopener noreferrer" style={{
                          flex: 1, background: '#00B07D', padding: '12px',
                          borderRadius: 10, textDecoration: 'none',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <img loading="lazy" src="/vinted.png" alt="Vinted" style={{ height: 22, display: 'block', width: 'auto', background: 'transparent' }} />
                        </a>
                      )}
                      {popup.lien_ebay && (
                        <a href={popup.lien_ebay} target="_blank" rel="noopener noreferrer" style={{
                          flex: 1, background: 'var(--card-bg, #fff)', border: '2px solid var(--border, #e0e0e0)', padding: '12px',
                          borderRadius: 10, textDecoration: 'none',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <svg height="18" viewBox="0 0 68 26" fill="none">
                            <text y="22" fontFamily="'Arial Black',Arial,sans-serif" fontWeight="900" fontSize="26">
                              <tspan fill="#E53238">e</tspan>
                              <tspan dx="-1" fill="#0064D2">b</tspan>
                              <tspan dx="-1" fill="#F5AF02">a</tspan>
                              <tspan dx="-1" fill="#86B817">y</tspan>
                            </text>
                          </svg>
                        </a>
                      )}
                    </div>
                  )}
                  {userId && popup._source === 'galerie' && popup.user_id && userId !== popup.user_id && !popup.reservee && (
                    <div className="lot-popup">
                      <button type="button" className="lot-popup-offer" onClick={() => { setOfferFor({ sellerId: popup.user_id, name: popup.profiles?.display_name || T('ceMembre'), cardId: String(popup.id) }); setPopup(null) }}>💶 {T('offre')}</button>
                      <LotButton opens onOpen={() => setPopup(null)} sellerId={popup.user_id} sellerName={popup.profiles?.display_name || T('ceMembre')} card={{ id: String(popup.id), nom: popup.joueur || popup.titre, image: popup.image_recto_thumb || popup.image_url, prix: popup.prix_vente != null ? Number(popup.prix_vente) : null }} />
                    </div>
                  )}
                  {userId && userId !== popup.user_id && popup.user_id && (
                    <button onClick={() => {
                      // Carte de galerie : pre-selectionne la carte visee. Annonce forum
                      // (pas de carte precise) : l'acheteur choisit dans la grille du membre.
                      setTradeModal({
                        userId: popup.user_id, name: popup.profiles?.display_name || 'Collector',
                        targetIds: popup._source === 'galerie' ? [String(popup.id)] : [], myIds: [],
                      })
                      setPopup(null)
                    }} style={{
                      background: '#1b5e20', color: 'white', padding: '12px', border: 'none',
                      borderRadius: 10, fontWeight: 700, fontSize: 14, textAlign: 'center', cursor: 'pointer',
                    }}>
                      🔄 {t('trades_propose_exchange')}
                    </button>
                  )}
                  {userId && userId !== popup.user_id && (
                    <Link href={`/messages?to=${popup.profiles?.id}&trade=${popup.id}`} onClick={() => setPopup(null)} style={{
                      background: '#003DA6', color: 'white', padding: '12px',
                      borderRadius: 10, fontWeight: 700, fontSize: 14, textAlign: 'center', textDecoration: 'none',
                    }}>
                      {T('envoyerUnMessage')}
                    </Link>
                  )}
                  {userId === popup.user_id && popup._source === 'galerie' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <Link href={`/galerie/${userId}`} onClick={() => setPopup(null)} style={{
                        background: 'var(--bg3, #f0f0f0)', color: 'var(--text, #333)', padding: '12px',
                        borderRadius: 10, fontWeight: 700, fontSize: 14, textAlign: 'center', textDecoration: 'none',
                      }}>
                        {T('voirDansMaGalerie')}
                      </Link>
                      <button onClick={() => removeSale(popup.id)} style={{ background: '#fff5f5', color: '#e67e22', padding: '12px', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                        {T('retirerDeLaVente')}
                      </button>
                    </div>
                  )}
                  {userId === popup.user_id && !popup._source && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <Link href={`/trades/${popup.id}`} onClick={() => setPopup(null)} style={{
                        background: 'var(--bg3, #f0f0f0)', color: 'var(--text, #333)', padding: '12px',
                        borderRadius: 10, fontWeight: 700, fontSize: 14, textAlign: 'center', textDecoration: 'none',
                      }}>
                        {T('modifierLAnnonce')}
                      </Link>
                      <button onClick={() => closeTrade(popup.id)} style={{ background: '#fff5f5', color: '#e67e22', padding: '12px', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                        ✓ Marquer comme conclu
                      </button>
                      <button onClick={async () => {
                        if (!(await askConfirm(t('trades_delete_confirm'), { danger: true, confirmLabel: T('supprimer') }))) return
                        await supabase.from('trades').delete().eq('id', popup.id)
                        setTrades(prev => prev.filter(t => t.id !== popup.id))
                        setPopup(null)
                      }} style={{ background: '#fff5f5', color: '#e74c3c', padding: '12px', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                        {T('supprimerLAnnonce')}
                      </button>
                    </div>
                  )}
                  <p style={{ fontSize: 11, color: 'var(--text3, #bbb)', textAlign: 'center', margin: 0 }}>
                    {t('trades_published')} {new Date(popup.created_at).toLocaleDateString(localeFor(lang))}
                  </p>
                  {popupNarrow && sellerStrip()}
                </div>
              </div>
            </div>
            {!popupNarrow && sellerStrip()}
          </div>
        </div>,
        document.body
      )}
      <LotBar userId={userId} />
    </div>
  )
}
