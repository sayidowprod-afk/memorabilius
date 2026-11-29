'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useTheme } from '@/lib/ThemeContext'
import { useLang } from '@/lib/LangContext'
import { createPortal } from 'react-dom'
import dynamic from 'next/dynamic'
import { supabase } from '@/lib/supabase'
import CardPicker, { PickableCard } from './CardPicker'
import { fetchCsvCardsForProfiles } from '@/lib/csvCards'
import ShareButton from './ShareButton'
import QrModal from './QrModal'
import CommentsModal from './CommentsModal'
import { toast } from '@/lib/toast'
import FolderIconPicker from './FolderIconPicker'
import { getTeamById, teamLogoUrl } from '@/lib/sportsTeams'
import { useIsAppUI } from '@/lib/useIsNative'
import { NAV_SAFE_AREA_BOTTOM, NAV_TOTAL_HEIGHT_CSS } from '@/lib/nativeLayout'
import { askConfirm } from '@/components/ConfirmHost'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  delPageConfirm: ['Supprimer la page {k} ?', 'Delete page {k}?', 'Seite {k} löschen?', '¿Eliminar la página {k}?', 'Eliminare la pagina {k}?'],
  delPageCards: [' Ses cartes ({n}) seront retirées du classeur (elles restent dans ta collection).', ' Its cards ({n}) will be removed from the binder (they stay in your collection).', ' Die Karten ({n}) werden aus dem Ordner entfernt (sie bleiben in deiner Sammlung).', ' Sus cartas ({n}) se quitarán del archivador (siguen en tu colección).', ' Le sue carte ({n}) saranno tolte dal raccoglitore (restano nella tua collezione).'],
  delPageNext: [' Les pages suivantes avancent d’un cran.', ' The following pages move up by one.', ' Die folgenden Seiten rücken um eine Position nach vorn.', ' Las páginas siguientes avanzan un puesto.', ' Le pagine successive avanzano di una posizione.'],
  supprimer: ['Supprimer', 'Delete', 'Löschen', 'Eliminar', 'Elimina'],
  continuer: ['Continuer', 'Continue', 'Fortfahren', 'Continuar', 'Continua'],
  cartesEchangeesPage: ['Cartes échangées (page {v0})', 'Cards swapped (page {v0})', 'Karten getauscht (Seite {v0})', 'Cartas intercambiadas (página {v0})', 'Carte scambiate (pagina {v0})'],
  carteDeplacee: ['Carte déplacée', 'Card moved', 'Karte verschoben', 'Carta movida', 'Carta spostata'],
  carteDeplaceePage: ['Carte déplacée : page {v0}', 'Card moved: page {v0}', 'Karte verschoben: Seite {v0}', 'Carta movida: página {v0}', 'Carta spostata: pagina {v0}'],
  laCarteEstDeja: ['La carte est déjà sur cette page : dépose-la sur une pochette précise.', 'The card is already on this page: drop it on a specific sleeve.', 'Die Karte ist schon auf dieser Seite: Lege sie auf eine bestimmte Hülle.', 'La carta ya está en esta página: suéltala sobre una funda concreta.', 'La carta è già in questa pagina: rilasciala su una bustina precisa.'],
  laPageEstPleine: ['La page {v0} est pleine : dépose la carte sur une pochette pour l’échanger.', 'Page {v0} is full: drop the card on a sleeve to swap it.', 'Seite {v0} ist voll: Lege die Karte auf eine Hülle, um sie zu tauschen.', 'La página {v0} está llena: suelta la carta sobre una funda para intercambiarla.', 'La pagina {v0} è piena: rilascia la carta su una bustina per scambiarla.'],
  nom: ['Nom', 'Name', 'Name', 'Nombre', 'Nome'],
  changerLaCouverture: ['🖼️ Changer la couverture', '🖼️ Change the cover', '🖼️ Cover ändern', '🖼️ Cambiar la portada', '🖼️ Cambia la copertina'],
  ajouterUneCouverture: ['🖼️ Ajouter une couverture', '🖼️ Add a cover', '🖼️ Cover hinzufügen', '🖼️ Añadir una portada', '🖼️ Aggiungi una copertina'],
  retirerLImage: ['Retirer l\'image', 'Remove the image', 'Bild entfernen', 'Quitar la imagen', 'Rimuovi l’immagine'],
  sousTitreOptionnel: ['Sous-titre (optionnel)', 'Subtitle (optional)', 'Untertitel (optional)', 'Subtítulo (opcional)', 'Sottotitolo (facoltativo)'],
  appuiLongPourReorganiser: ['{v0} — appui long pour réorganiser', '{v0} — long press to reorder', '{v0} – lange drücken zum Umsortieren', '{v0}: pulsación larga para reordenar', '{v0}: tieni premuto per riordinare'],
  choisisUnClasseurPour: ['Choisis un classeur pour ranger « {v0} »', 'Choose a binder to store “{v0}”', 'Wähle einen Ordner, um „{v0}“ abzulegen', 'Elige un archivador para guardar «{v0}»', 'Scegli un raccoglitore dove riporre «{v0}»'],
  glisseUnClasseurSur: ['💡 Glisse un classeur sur une section pour l\'y ranger', '💡 Drag a binder onto a section to file it there', '💡 Ziehe einen Ordner auf einen Bereich, um ihn dort abzulegen', '💡 Arrastra un archivador sobre una sección para guardarlo allí', '💡 Trascina un raccoglitore su una sezione per riporlo lì'],
  nouvelleSection: ['+ Nouvelle section', '+ New section', '+ Neuer Bereich', '+ Nueva sección', '+ Nuova sezione'],
  bibliothequePrincipale: ['📚 Bibliothèque principale', '📚 Main library', '📚 Hauptbibliothek', '📚 Biblioteca principal', '📚 Libreria principale'],
  afficherLesClasseurs: ['Afficher les {v0} classeurs', 'Show the {v0} binders', 'Alle {v0} Ordner anzeigen', 'Mostrar los {v0} archivadores', 'Mostra i {v0} raccoglitori'],
  afficherPlusDeClasseurs: ['Afficher plus de classeurs ({v0} restants)', 'Show more binders ({v0} left)', 'Weitere Ordner anzeigen ({v0} übrig)', 'Mostrar más archivadores ({v0} restantes)', 'Mostra altri raccoglitori ({v0} rimasti)'],
  aucunClasseurPourL: ['Aucun classeur pour l\'instant.', 'No binder yet.', 'Noch kein Ordner.', 'Ningún archivador por ahora.', 'Nessun raccoglitore per ora.'],
  classeurSurMemorabilius: ['Classeur « {v0} » sur Memorabilius', 'Binder “{v0}” on Memorabilius', 'Ordner „{v0}“ auf Memorabilius', 'Archivador «{v0}» en Memorabilius', 'Raccoglitore «{v0}» su Memorabilius'],
  trier: ['⇅ Trier', '⇅ Sort', '⇅ Sortieren', '⇅ Ordenar', '⇅ Ordina'],
  nomAZ: ['Nom  A → Z', 'Name  A → Z', 'Name  A → Z', 'Nombre  A → Z', 'Nome  A → Z'],
  nomZA: ['Nom  Z → A', 'Name  Z → A', 'Name  Z → A', 'Nombre  Z → A', 'Nome  Z → A'],
  equipeAZ: ['Équipe  A → Z', 'Team  A → Z', 'Team  A → Z', 'Equipo  A → Z', 'Squadra  A → Z'],
  anneeAncienneEnPremier: ['Année  ↑ (ancienne en premier)', 'Year  ↑ (oldest first)', 'Jahr  ↑ (älteste zuerst)', 'Año  ↑ (más antigua primero)', 'Anno  ↑ (più vecchia prima)'],
  anneeRecenteEnPremier: ['Année  ↓ (récente en premier)', 'Year  ↓ (newest first)', 'Jahr  ↓ (neueste zuerst)', 'Año  ↓ (más reciente primero)', 'Anno  ↓ (più recente prima)'],
  numerotation: ['Numérotation  ↑', 'Numbering  ↑', 'Nummerierung  ↑', 'Numeración  ↑', 'Numerazione  ↑'],
  numerotation2: ['Numérotation  ↓', 'Numbering  ↓', 'Nummerierung  ↓', 'Numeración  ↓', 'Numerazione  ↓'],
  ajouterDesCartes: ['＋ Ajouter des cartes', '＋ Add cards', '＋ Karten hinzufügen', '＋ Añadir cartas', '＋ Aggiungi carte'],
  modifier: ['✏️ Modifier', '✏️ Edit', '✏️ Bearbeiten', '✏️ Modificar', '✏️ Modifica'],
  supprimerLeClasseur: ['Supprimer le classeur', 'Delete the binder', 'Ordner löschen', 'Eliminar el archivador', 'Elimina il raccoglitore'],
  modifierLeClasseur: ['✏️ Modifier le classeur', '✏️ Edit the binder', '✏️ Ordner bearbeiten', '✏️ Modificar el archivador', '✏️ Modifica il raccoglitore'],
  supprimer2: ['🗑️ Supprimer', '🗑️ Delete', '🗑️ Löschen', '🗑️ Eliminar', '🗑️ Elimina'],
  cliqueUnePochetteVide: ['Clique une pochette vide pour ranger « {v0} »', 'Click an empty sleeve to store “{v0}”', 'Klicke auf eine leere Hülle, um „{v0}“ abzulegen', 'Haz clic en una funda vacía para guardar «{v0}»', 'Clicca una bustina vuota per riporre «{v0}»'],
  ouvrirLeClasseur: ['Ouvrir le classeur', 'Open the binder', 'Ordner öffnen', 'Abrir el archivador', 'Apri il raccoglitore'],
  ouvrirLeClasseur2: ['📖 Ouvrir le classeur', '📖 Open the binder', '📖 Ordner öffnen', '📖 Abrir el archivador', '📖 Apri il raccoglitore'],
  insererUnePageVide: ['Insérer une page vide avant la page {v0} : les pages suivantes sont décalées', 'Insert an empty page before page {v0}: the following pages are shifted', 'Leere Seite vor Seite {v0} einfügen: Die folgenden Seiten rücken nach', 'Insertar una página vacía antes de la página {v0}: las siguientes se desplazan', 'Inserisci una pagina vuota prima della pagina {v0}: le pagine successive scorrono'],
  insererUnePageVide2: ['Insérer une page vide ici', 'Insert an empty page here', 'Hier eine leere Seite einfügen', 'Insertar una página vacía aquí', 'Inserisci qui una pagina vuota'],
  insererUnePageIci: ['Insérer une page ici', 'Insert a page here', 'Hier eine Seite einfügen', 'Insertar una página aquí', 'Inserisci qui una pagina'],
  deplacerOuSupprimerUne: ['Déplacer ou supprimer une page entière', 'Move or delete a whole page', 'Eine ganze Seite verschieben oder löschen', 'Mover o eliminar una página entera', 'Sposta o elimina un’intera pagina'],
  gererLesPages: ['Gérer les pages', 'Manage pages', 'Seiten verwalten', 'Gestionar las páginas', 'Gestisci le pagine'],
  deplacerSupprimerUnePage: ['Déplacer / supprimer une page', 'Move / delete a page', 'Seite verschieben / löschen', 'Mover / eliminar una página', 'Sposta / elimina una pagina'],
  ajouterUnePage: ['Ajouter une page', 'Add a page', 'Seite hinzufügen', 'Añadir una página', 'Aggiungi una pagina'],
  pageConcernee: ['Page concernée', 'Page concerned', 'Betroffene Seite', 'Página afectada', 'Pagina interessata'],
  deplacerVersLaPosition: ['Déplacer vers la position', 'Move to position', 'An Position verschieben', 'Mover a la posición', 'Sposta alla posizione'],
  deplacerLaPageEn: ['Déplacer la page {v0} en position {v1}', 'Move page {v0} to position {v1}', 'Seite {v0} an Position {v1} verschieben', 'Mover la página {v0} a la posición {v1}', 'Sposta la pagina {v0} alla posizione {v1}'],
  supprimerLaPage: ['Supprimer la page {v0}', 'Delete page {v0}', 'Seite {v0} löschen', 'Eliminar la página {v0}', 'Elimina la pagina {v0}'],
  fermer: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  deposerSurUnePage: ['Déposer sur une page', 'Drop on a page', 'Auf einer Seite ablegen', 'Soltar en una página', 'Rilascia su una pagina'],
  deposerSurLaPage: ['Déposer sur la page', 'Drop on the page', 'Auf der Seite ablegen', 'Soltar en la página', 'Rilascia sulla pagina'],
})
type TFn = ReturnType<typeof useT>
const GalerieExport = dynamic(() => import('./GalerieExport'), { ssr: false })

// Rend l'icône d'un dossier : emoji, logo d'équipe (team:<id>) ou 📁 par défaut
function FolderIcon({ icon, size = 16 }: { icon?: string | null; size?: number }) {
  if (icon && icon.startsWith('team:')) {
    const team = getTeamById(icon.slice(5))
    if (team) {
      const url = teamLogoUrl(team)
      if (url) return (
        <span style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: size, height: size, borderRadius: '50%',
          background: 'white', verticalAlign: 'middle', flexShrink: 0,
          overflow: 'hidden', boxShadow: '0 0 0 0.75px rgba(0,0,0,0.10)',
        }}>
          <img loading="lazy" src={url} alt="" style={{ width: Math.round(size * 0.82), height: Math.round(size * 0.82), objectFit: 'contain', display: 'block' }} />
        </span>
      )
      // Pas de logo → cercle coloré sans texte
      return <span style={{ display: 'inline-block', width: size, height: size, borderRadius: '50%', background: team.color, verticalAlign: 'middle', flexShrink: 0 }} />
    }
  }
  return <span style={{ fontSize: size }}>{icon || '📁'}</span>
}

const Viewer3D = dynamic(() => import('./Viewer3D'), { ssr: false })

interface Binder {
  id: number
  name: string
  subtitle: string | null
  layout: number
  color: string | null
  cover_img: string | null
  page_count: number
  position: number
  binder_type: 'portfolio' | 'rings'
  folder_id: number | null
  is_public?: boolean
}

interface Folder { id: number; name: string; position: number; icon?: string | null; color?: string | null }

interface Slot {
  page_number: number
  slot_index: number
  card_key: string
  img: string
  img_back: string | null
  nom: string | null
  is_horizontal?: boolean
}

const LAYOUTS = [4, 6, 9, 12, 16]
const COLS: Record<number, number> = { 4: 2, 6: 2, 9: 3, 12: 3, 16: 4 }
const BINDER_COLORS = ['#c0392b', '#e2b13c', '#1a1a1a', '#e8dcc4', '#1f3a5f', '#2c2c2c', '#6b2737', '#3d5a3d']
const FOLDER_SHELF_COLORS = ['#4a6741', '#1f3a5f', '#6b2737', '#7a5c00', '#374a6b', '#4a3d6b', '#2d4a4a', '#3d3d3d']
const BIG_LIB = 120   // au-delà, les étagères sont repliées et ne se dessinent qu'à l'ouverture
const SHELF_PAGE = 72   // classeurs affichés par étagère avant « Afficher plus »
const SHELF_ROW_SIZE = 12
const PAGE_MAX_W = 620
const PAGE_RATIO = 310 / 230 // hauteur / largeur d'une page
const FLIP_MS = 680

// Détecte l'orientation réelle de l'image (fiable pour toutes les sources : cartes
// manuelles, CSV... contrairement au champ `format` en base qui n'existe pas pour
// les cartes CSV et peut être absent/incorrect pour d'anciennes cartes manuelles).
function detectIsHorizontal(src: string): Promise<boolean> {
  return new Promise(resolve => {
    const img = new Image()
    img.onload = () => resolve(img.naturalWidth > img.naturalHeight)
    img.onerror = () => resolve(false)
    img.src = src
  })
}

// Style de l'image d'une carte dans une pochette (aspect 2.5/3.5 fixe). Pour une
// carte horizontale, on pré-pivote une boîte aux dimensions inversées (140% ×
// 71.43% = l'exact inverse du ratio 2.5/3.5) puis on la fait tourner de 90° :
// le rendu final occupe alors toute la pochette, à la verticale.
function cardImgStyle(isHorizontal?: boolean): React.CSSProperties {
  const base: React.CSSProperties = { objectFit: 'cover', display: 'block', pointerEvents: 'none' }
  if (!isHorizontal) return { ...base, width: '100%', height: '100%' }
  return {
    ...base,
    position: 'absolute', top: '50%', left: '50%',
    width: '140%', height: '71.4286%',
    transform: 'translate(-50%, -50%) rotate(90deg)',
  }
}

function slotKey(page: number, idx: number) { return `${page}:${idx}` }

// Effet feuille plastique : léger reflet diagonal, comme les vraies pochettes brillantes
function PlasticSheen() {
  return (
    <>
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: 'inherit',
        background: 'linear-gradient(115deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 20%, rgba(255,255,255,0) 82%, rgba(255,255,255,0.08) 100%)',
      }} />
      {/* N27 : reflet plastique glossy qui glisse au survol (en plus du voile statique ci-dessus) */}
      <div className="binder-plastic-sheen" style={{
        position: 'absolute', top: '-30%', bottom: '-30%', width: '40%', left: '-60%', pointerEvents: 'none',
        background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.5), transparent)',
      }} />
    </>
  )
}

// N19 : une rangee de l'etagere apparait en fondu/glissement la premiere fois
// qu'elle entre dans l'ecran (bibliotheques a beaucoup de classeurs) -- une
// seule fois, pas a chaque passage (unobserve des qu'elle est revelee).
function RevealRow({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { el.classList.add('on'); io.disconnect() } }), { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className="binder-row-reveal">{children}</div>
}

interface ExportCard {
  f: string; b?: string; n: string; v: string; y: string; br: string; s: string; t: string
  rc: boolean; auto: boolean; patch: boolean; num: string; g: string; card_number?: string; beckett_designation?: string
  id_manuelle?: string
}

export default function BinderLibrary({ userId, isOwner, accent, pendingCard, onPlaced, onOpenCard, initialBinderId, exportCards, cardValues, profileName, avatarUrl }: {
  userId: string; isOwner: boolean; accent: string
  pendingCard?: PickableCard | null
  onPlaced?: () => void
  onOpenCard?: (img: string) => boolean
  initialBinderId?: number | null
  // Pour "Exporter ce classeur" (bouton dans la barre d'outils du classeur ouvert) --
  // reutilise GalerieExport restreint aux cartes du classeur plutot que de dupliquer
  // la logique d'export. Optionnels : le bouton ne s'affiche pas si absents (ex:
  // BinderLibrary utilise ailleurs sans acces a la galerie complete).
  exportCards?: ExportCard[]
  cardValues?: Map<string, number>
  profileName?: string
  avatarUrl?: string
}) {
  const { dark } = useTheme()
  const { t, lang } = useLang()
  const T = useT()
  const isApp = useIsAppUI()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [binders, setBinders] = useState<Binder[]>([])
  const [folders, setFolders] = useState<Folder[]>([])
  const [currentFolder, setCurrentFolder] = useState<Folder | null>(null)
  const [iconPickerFolder, setIconPickerFolder] = useState<Folder | null>(null)
  const [menuFolder, setMenuFolder] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Binder | null>(null)
  const [showComments, setShowComments] = useState(false)
  const [showQr, setShowQr] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const [commentCount, setCommentCount] = useState(0)
  const [showSortMenu, setShowSortMenu] = useState(false)
  const [sorting, setSorting] = useState(false)
  // Meme delai d'annulation que la suppression de carte (GalerieClient) --
  // un classeur entier est une perte plus lourde qu'une carte, il merite au
  // moins le meme filet plutot qu'un confirm() bloquant + suppression
  // immediate et definitive.
  const UNDO_BINDER_DELETE_DELAY_MS = 5000
  const pendingBinderDeleteRef = useRef<{ binder: Binder; timeoutId: ReturnType<typeof setTimeout> } | null>(null)
  const [undoBinderBanner, setUndoBinderBanner] = useState<{ id: number; nom: string } | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [showOwnerMenu, setShowOwnerMenu] = useState(false)
  const [ownerMenuUp, setOwnerMenuUp] = useState(false)
  const [ownerMenuRect, setOwnerMenuRect] = useState<{ top: number; bottom: number; right: number } | null>(null)
  const [slots, setSlots] = useState<Map<string, Slot>>(new Map())
  // Page gauche du double-feuillet, PAIRE (0, 2, 4…). Comme un vrai classeur :
  // 0 = intérieur de couverture (gauche) + page 1 seule à droite, puis 2–3, 4–5…
  const [pageIndex, setPageIndex] = useState(0)
  const [isOpen, setIsOpen] = useState(false)   // classeur ouvert (pages) ou fermé (couverture)
  const [pickerTarget, setPickerTarget] = useState<{ page: number; idx: number } | null>(null)
  const [multiPicker, setMultiPicker] = useState(false)
  const [coverAnimating, setCoverAnimating] = useState(false)
  const [coverAngle, setCoverAngle] = useState(0)
  const [justInserted, setJustInserted] = useState<string | null>(null)
  const [viewerSlot, setViewerSlot] = useState<Slot | null>(null)
  // Glisser-déplacer d'une carte d'une pochette à une autre
  const [cardDrag, setCardDrag] = useState<{ img: string; x: number; y: number } | null>(null)
  // cible survolee pendant un deplacement de carte : une pochette precise, ou une pastille de page (deposer sur la page entiere)
  const [dropTarget, setDropTarget] = useState<{ page: number; idx: number } | { chip: number } | null>(null)
  const edgeRef = useRef<{ dir: 'next' | 'prev'; since: number } | null>(null)
  const isDropAt = (p: number, i: number) => !!dropTarget && 'idx' in dropTarget && dropTarget.page === p && dropTarget.idx === i
  const cardDragRef = useRef<{ page: number; idx: number; slot: Slot; startX: number; startY: number; active: boolean; pointerId: number; el: HTMLElement; timer: number } | null>(null)
  const openSpreadRef = useRef<HTMLDivElement>(null)
  const flipCooldownRef = useRef(0)

  // Formulaire création/édition partagé. null = fermé, 'create' = nouveau, number = id à éditer
  const [formOpen, setFormOpen] = useState<null | 'create' | number>(null)
  const [fName, setFName] = useState('')
  const [fSubtitle, setFSubtitle] = useState('')
  const [fLayout, setFLayout] = useState(9)
  const [fType, setFType] = useState<'portfolio' | 'rings'>('portfolio')
  const [fColor, setFColor] = useState(BINDER_COLORS[0])
  const [fFolderId, setFFolderId] = useState<number | null>(null)
  const [fCover, setFCover] = useState<string | null>(null)
  const [fIsPublic, setFIsPublic] = useState(true)
  const [uploadingCover, setUploadingCover] = useState(false)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const binderColorInputRef = useRef<HTMLInputElement>(null)

  const [cardCounts, setCardCounts] = useState<Record<number, number>>({})
  // Étagères progressives : un compte avec des centaines de classeurs figeait l'app (toutes les tranches dessinées d'un coup + compteurs de tous)
  const [shelfShown, setShelfShown] = useState<Record<string, number>>({})
  const countedRef = useRef<Set<number>>(new Set())
  const [openSecs, setOpenSecs] = useState<Record<string, boolean>>({})   // grosse bibliothèque : seuls les dossiers ouverts dessinent leurs classeurs

  // N34 : le classeur le plus rempli de la bibliotheque est mis en valeur sous un
  // spot visuel -- uniquement s'il y a plusieurs classeurs et au moins une carte
  // rangee quelque part, sinon la mise en avant n'a pas de sens.
  const featuredBinderId = useMemo(() => {
    if (binders.length < 2) return null
    let best: number | null = null, bestCount = 0
    for (const b of binders) {
      const c = cardCounts[b.id] || 0
      if (c > bestCount) { best = b.id; bestCount = c }
    }
    return bestCount > 0 ? best : null
  }, [binders, cardCounts])

  // N31 : petit retour sonore (tres discret) au feuilletage d'une page, desactive
  // par defaut -- preference memorisee localement, jamais imposee a l'utilisateur.
  const [pageSoundOn, setPageSoundOn] = useState(false)
  useEffect(() => {
    try { setPageSoundOn(localStorage.getItem('binder-page-sound') === '1') } catch {}
  }, [])
  const togglePageSound = () => {
    setPageSoundOn(v => {
      const next = !v
      try { localStorage.setItem('binder-page-sound', next ? '1' : '0') } catch {}
      return next
    })
  }
  // Bruit de page synthetise (pas de fichier audio a heberger) : un court souffle
  // filtre, volume tres bas -- pense pour etre discret, jamais pour "sonner" un jeu.
  const playPageTurnSound = () => {
    if (!pageSoundOn) return
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext
      if (!Ctx) return
      const ctx = new Ctx()
      const t0 = ctx.currentTime
      const dur = 0.26
      // Bruit blanc brut -- toute la forme (enveloppe + "whoosh") vient des noeuds
      // qui suivent, pas du buffer lui-meme (plus precis qu'un fondu fige dedans).
      const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const src = ctx.createBufferSource(); src.buffer = buf

      // Filtre passe-bande dont le centre balaie vers l'aigu puis redescend --
      // c'est ce balayage de frequence qui donne l'impression de "whoosh" d'une
      // page qui s'envole, plutot qu'un simple souffle statique.
      const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 0.9
      band.frequency.setValueAtTime(500, t0)
      band.frequency.exponentialRampToValueAtTime(3200, t0 + dur * 0.45)
      band.frequency.exponentialRampToValueAtTime(900, t0 + dur)

      // Petit "clic" de depart (la page qui se decolle) : transitoire tres bref et aigu.
      const click = ctx.createBiquadFilter(); click.type = 'highpass'; click.frequency.value = 3500
      const clickGain = ctx.createGain()
      clickGain.gain.setValueAtTime(0.03, t0)
      clickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.025)
      src.connect(click).connect(clickGain).connect(ctx.destination)

      // Enveloppe du souffle principal : attaque rapide puis decroissance douce.
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.exponentialRampToValueAtTime(0.045, t0 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      src.connect(band).connect(gain).connect(ctx.destination)

      src.start(t0)
      src.stop(t0 + dur)
      src.onended = () => ctx.close()
    } catch {}
  }

  // Taille initiale adaptee a l'ecran (avant : 620px fixes = enorme sur mobile tant que la mesure n'avait pas tourne)
  const [pageW, setPageW] = useState(() => (typeof window === 'undefined' ? PAGE_MAX_W : Math.max(120, Math.min(PAGE_MAX_W, Math.floor((window.innerWidth - 32) / 2)))))
  // Callback ref (pas useRef) : le stage ne se monte que dans la branche JSX
  // "selected" (early return a part pour la grille "pas de classeur
  // selectionne"), et le commit ou `selected` devient truthy ne correspond
  // pas toujours au commit ou ce div se monte reellement (observe en prod :
  // l'effet de mesure dependant de [selected, ...] tournait AVANT que la ref
  // soit attachee -- stageRef.current valait null a chaque fois, la mesure
  // ne se faisait jamais, et les pages restaient bloquees sur l'estimation
  // initiale, trop large -> debordement hors du fond). Un callback ref +
  // state se declenche exactement au bon moment, quel que soit le commit.
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null)
  const stageRef = useCallback((el: HTMLDivElement | null) => setStageEl(el), [])
  const pageH = Math.round(pageW * PAGE_RATIO)
  const [binderFullscreen, setBinderFullscreen] = useState(false)
  const binderFullscreenRef = useRef(false)

  // Le plein ecran du classeur doit etre une vue immersive : masque la nav
  // globale (voir globals.css) plutot que de lui laisser recouvrir les
  // propres boutons du classeur. useEffect (pas juste dans toggleFullscreen)
  // pour rester synchronise meme en sortant du plein ecran via Echap ou le
  // bouton natif "retour" du systeme.
  useEffect(() => {
    document.body.classList.toggle('binder-fullscreen-active', binderFullscreen)
    return () => { document.body.classList.remove('binder-fullscreen-active') }
  }, [binderFullscreen])

  const [shelfRowSize, setShelfRowSize] = useState(SHELF_ROW_SIZE)
  const shelfContainerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (loading || selected) return
    const el = shelfContainerRef.current
    if (!el) return
    const measure = () => {
      // 28px outer padding (14×2), 12px row padding (6×2), 44px per spine (40 + 4 gap)
      const innerW = el.clientWidth - 28 - 12
      setShelfRowSize(Math.max(1, Math.floor((innerW + 4) / 44)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [selected, loading])

  useEffect(() => {
    const el = stageEl
    if (!el) return
    const measure = () => {
      // Si la mesure arrive avant que le stage ait sa largeur finale, clientWidth
      // vaut 0 -- l'ancien repli sur window.innerWidth ignorait le padding/les
      // marges propres au stage et calculait des pages trop larges, qui
      // debordaient ensuite du fond. On attend simplement le prochain appel
      // (raf / timeout / ResizeObserver) plutot que de deviner.
      if (!el.clientWidth) return
      const avail = el.clientWidth - 32
      const byWidth = Math.floor(avail / 2)                       // deux pages côte à côte
      const byHeight = binderFullscreenRef.current
        ? Math.floor((window.innerHeight - 16) / PAGE_RATIO)    // stage padding(8) + marge(8) — bottom bar flotte en absolu
        : Math.floor((window.innerHeight * 0.74) / PAGE_RATIO)
      setPageW(Math.max(120, Math.min(PAGE_MAX_W, byWidth, byHeight)))
    }
    measure()
    // remesure apres la mise en page (ouverture directe via lien / navigation : le conteneur n'a pas encore sa largeur finale)
    const raf = requestAnimationFrame(measure)
    const t1 = setTimeout(measure, 250)
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    const onKey = (e: KeyboardEvent) => {
      if (!binderFullscreenRef.current) return
      if (e.key === 'Escape') {
        binderFullscreenRef.current = false
        setBinderFullscreen(false)
        try { screen.orientation.unlock() } catch {}
      }
    }
    window.addEventListener('keydown', onKey)
    return () => { cancelAnimationFrame(raf); clearTimeout(t1); ro.disconnect(); window.removeEventListener('resize', measure); window.removeEventListener('keydown', onKey) }
  }, [stageEl, binderFullscreen])

  // Feuilletage à deux faces : la feuille tourne en continu de 0 à ±180°.
  // Face avant = page qui part, face arrière (pré-retournée) = page qui arrive.
  const [flip, setFlip] = useState<{ dir: 'next' | 'prev'; angle: number; anim: boolean } | null>(null)
  // Fenêtre pendant laquelle les clics de pochette sont ignorés (juste après un glissé).
  // Plus fiable qu'un booléen : couvre le clic « fantôme » qui arrive après un feuilletage.
  const suppressClickUntil = useRef(0)
  const clickSuppressed = () => Date.now() < suppressClickUntil.current
  const spreadRef = useRef<HTMLDivElement>(null)

  useEffect(() => { loadBinders() }, [userId])

  // Ouverture directe d'un classeur partagé via lien (?binder=<id>), a la bonne
  // page (?page=<n>) si presente -- sinon un F5 en pleine lecture renvoyait
  // toujours a la couverture fermee, page 0 (signale "faudrait que ca nous
  // remette sur le bon classeur a la bonne page"). openBinder() remet
  // pageIndex/isOpen a leurs valeurs par defaut en synchrone avant son travail
  // asynchrone (chargement des pochettes) -- on les corrige juste apres, une
  // fois sa promesse resolue, sans rejouer l'animation d'ouverture.
  useEffect(() => {
    if (!initialBinderId || !binders.length || selected) return
    const b = binders.find(bi => bi.id === initialBinderId)
    if (!b) return
    const pageStr = searchParams.get('page')
    const page = pageStr ? parseInt(pageStr, 10) : null
    openBinder(b).then(() => {
      if (page && page > 0) { setPageIndex(page); setIsOpen(true) }
    })
  }, [initialBinderId, binders])

  // Filet de sécurité : si un pointeur est relâché/annulé n'importe où et que le
  // garde-fou anti-clic est resté « à l'infini » sans glissé actif, on le réarme.
  useEffect(() => {
    const reset = () => {
      const anyActive = swipeRef.current?.active || cardDragRef.current?.active || reorderRef.current?.active
      if (!anyActive && suppressClickUntil.current > Date.now() + 50000) {
        suppressClickUntil.current = Date.now() + 200
      }
    }
    window.addEventListener('pointerup', reset)
    window.addEventListener('pointercancel', reset)
    return () => { window.removeEventListener('pointerup', reset); window.removeEventListener('pointercancel', reset) }
  }, [])

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 560)
    check()
    window.addEventListener('resize', check)
    const onFsChange = () => {
      if (!document.fullscreenElement && binderFullscreenRef.current) {
        binderFullscreenRef.current = false
        setBinderFullscreen(false)
        try { screen.orientation.unlock() } catch {}
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => {
      window.removeEventListener('resize', check)
      document.removeEventListener('fullscreenchange', onFsChange)
    }
  }, [])

  useEffect(() => {
    if (!binders.length) return
    const byKey = new Map<string, Binder[]>()
    for (const b of binders) { const k = b.folder_id === null ? 'root' : `f-${b.folder_id}`; if (!byKey.has(k)) byKey.set(k, []); byKey.get(k)!.push(b) }
    const want: number[] = []
    for (const [k, list] of byKey) {
      if (binders.length > BIG_LIB && !openSecs[k]) continue
      for (const b of list.slice(0, shelfShown[k] ?? SHELF_PAGE)) if (!countedRef.current.has(b.id)) want.push(b.id)
    }
    if (!want.length) return
    want.forEach(id => countedRef.current.add(id))
    // Nombre de cartes par classeur : un COMPTAGE côté base (aucune ligne de carte n'est téléchargée), 8 classeurs à la fois
    ;(async () => {
      for (let i = 0; i < want.length; i += 8) {
        const group = want.slice(i, i + 8)
        const got = await Promise.all(group.map(id => supabase.from('binder_slots').select('*', { count: 'exact', head: true }).eq('binder_id', id).then(r => [id, r.count ?? 0] as const)))
        const counts: Record<number, number> = {}
        for (const [id, n] of got) counts[id] = n
        setCardCounts(prev => ({ ...prev, ...counts }))
      }
    })()
  }, [binders, shelfShown, openSecs])

  const loadBinders = async () => {
    const [{ data }, { data: fdata }] = await Promise.all([
      supabase.from('binders').select('*').eq('user_id', userId).order('position').order('id'),
      supabase.from('binder_folders').select('*').eq('user_id', userId).order('position').order('id'),
    ])
    const allBinders = data || []
    setBinders(allBinders)
    setFolders(fdata || [])
    countedRef.current = new Set()   // les compteurs des classeurs affichés sont (re)chargés par l'effet « compteurs » plus bas
    setCardCounts({})
    setLoading(false)
  }

  const createFolder = async () => {
    const name = prompt(t('binder_folder_name_prompt'))?.trim()
    if (!name) return
    const { data, error } = await supabase.from('binder_folders').insert({ user_id: userId, name, position: folders.length }).select().single()
    if (error) { toast.error(t('binder_error_prefix') + error.message); return }
    setFolders(prev => [...prev, data])
  }

  const renameFolder = async (folder: Folder) => {
    const name = prompt(t('binder_folder_rename_prompt'), folder.name)?.trim()
    if (!name || name === folder.name) return
    await supabase.from('binder_folders').update({ name }).eq('id', folder.id)
    setFolders(prev => prev.map(f => f.id === folder.id ? { ...f, name } : f))
    setCurrentFolder(c => c && c.id === folder.id ? { ...c, name } : c)
  }

  const saveFolderColor = async (folder: Folder, color: string) => {
    const { error } = await supabase.from('binder_folders').update({ color }).eq('id', folder.id)
    if (error) { toast.error(t('binder_error_prefix') + error.message); return }
    setFolders(prev => prev.map(f => f.id === folder.id ? { ...f, color } : f))
  }

  const saveFolderIcon = async (folder: Folder, icon: string) => {
    const value = icon || null
    const { error } = await supabase.from('binder_folders').update({ icon: value }).eq('id', folder.id)
    if (error) { toast.error(t('binder_error_prefix') + error.message); return }
    setFolders(prev => prev.map(f => f.id === folder.id ? { ...f, icon: value } : f))
    setCurrentFolder(c => c && c.id === folder.id ? { ...c, icon: value } : c)
    setIconPickerFolder(null)
  }

  const moveBinderToFolder = async (binderId: number, folderId: number | null) => {
    await supabase.from('binders').update({ folder_id: folderId }).eq('id', binderId)
    setBinders(prev => prev.map(b => b.id === binderId ? { ...b, folder_id: folderId } : b))
    try { (navigator as any).vibrate?.(15) } catch {}
  }

  const deleteFolder = async (folder: Folder) => {
    if (!(await askConfirm(`${t('binder_folder_delete_confirm_prefix')}« ${folder.name} »${t('binder_folder_delete_confirm_suffix')}`, { danger: true, confirmLabel: T('supprimer') }))) return
    await supabase.from('binder_folders').delete().eq('id', folder.id)
    setFolders(prev => prev.filter(f => f.id !== folder.id))
    setBinders(prev => prev.map(b => b.folder_id === folder.id ? { ...b, folder_id: null } : b))
    setCurrentFolder(null)
  }

  const loadCommentCount = async (binderId: number) => {
    const { count } = await supabase.from('galerie_comments').select('*', { count: 'exact', head: true }).eq('binder_id', binderId)
    setCommentCount(count || 0)
  }

  // binder + page geres ensemble, dans le MEME replace() : deux effets separes
  // qui relisent chacun searchParams.toString() se marchent dessus (le second
  // lit encore l'ancienne URL, pas celle que le premier vient d'ecrire dans le
  // meme cycle de rendu, et efface donc son changement). page n'est ecrit que
  // si on sait deja qu'on est au-dela de la couverture (voir finishFlip, seul
  // endroit ou pageIndex change reellement) -- jamais via un effet reactif.
  const syncBinderUrl = (binderId: number | null, page = 0) => {
    const params = new URLSearchParams(searchParams.toString())
    if (binderId) {
      params.set('binder', String(binderId))
      if (page > 0) params.set('page', String(page)); else params.delete('page')
    } else {
      params.delete('binder'); params.delete('page')
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const closeBinder = () => {
    setSelected(null)
    syncBinderUrl(null)
  }

  const openBinder = async (binder: Binder) => {
    setSelected(binder)
    setPageIndex(0)
    setIsOpen(false)
    syncBinderUrl(binder.id)
    loadCommentCount(binder.id)
    const { data } = await supabase.from('binder_slots').select('*').eq('binder_id', binder.id)
    const map = new Map<string, Slot>()
    for (const s of data || []) map.set(slotKey(s.page_number, s.slot_index), { ...s, img_back: s.img_back ?? null })
    setSlots(map)

    // Complète le dos (image_verso) pour les cartes rangées avant l'ajout de la colonne.
    // On récupère TOUTES les cartes du user (fiable) plutôt qu'un filtre .in() sur des
    // URLs longues, qui dépassait la limite de longueur de requête et n'en renvoyait qu'une partie.
    const needsBack = [...map.values()].some(s => !s.img_back)
    if (needsBack) {
      const versoByRecto = new Map<string, string>()
      // Cartes manuelles : image_verso
      const [{ data: cards }, { data: profile }] = await Promise.all([
        supabase.from('cartes_manuelles').select('image_recto, image_verso').eq('user_id', userId).not('image_verso', 'is', null),
        supabase.from('profiles').select('id, display_name, avatar_url, lien_csv, couleur_bordure').eq('id', userId).single(),
      ])
      for (const c of (cards || []) as any[]) if (c.image_verso) versoByRecto.set(c.image_recto, c.image_verso)
      // Cartes CSV (Google Sheet) : colonne verso déjà présente
      if (profile?.lien_csv) {
        try {
          const csvCards = await fetchCsvCardsForProfiles([profile as any])
          for (const c of csvCards) if (c.back && c.back !== c.img) versoByRecto.set(c.img, c.back)
        } catch { /* CSV injoignable */ }
      }
      if (versoByRecto.size) {
        const healed: { page_number: number; slot_index: number; img_back: string }[] = []
        setSlots(prev => {
          const m = new Map(prev)
          for (const [k, s] of m) {
            const v = versoByRecto.get(s.card_key)
            if (!s.img_back && v) {
              m.set(k, { ...s, img_back: v })
              healed.push({ page_number: s.page_number, slot_index: s.slot_index, img_back: v })
            }
          }
          return m
        })
        // Persiste le correctif en base -- sinon il ne se "reparait" que dans
        // l'etat local de cette session (export PDF, apercu partage, etc.
        // restent casses tant que binder_slots.img_back n'est pas mis a jour).
        for (const h of healed) {
          supabase.from('binder_slots').update({ img_back: h.img_back })
            .eq('binder_id', binder.id).eq('page_number', h.page_number).eq('slot_index', h.slot_index)
            .then(() => {})
        }
      }
    }
  }

  const openCreateForm = (inFolderId?: number | null) => {
    setFName(''); setFSubtitle(''); setFLayout(9); setFType('portfolio'); setFColor(BINDER_COLORS[0]); setFCover(null); setFIsPublic(true)
    setFFolderId(inFolderId !== undefined ? inFolderId : currentFolder?.id ?? null)
    setFormOpen('create')
  }
  const openEditForm = (b: Binder) => {
    setFName(b.name); setFSubtitle(b.subtitle || ''); setFLayout(b.layout); setFType(b.binder_type || 'portfolio'); setFColor(b.color || BINDER_COLORS[0]); setFCover(b.cover_img); setFIsPublic(b.is_public ?? true)
    setFFolderId(b.folder_id ?? null)
    setFormOpen(b.id)
  }

  const uploadCover = async (file: File) => {
    if (file.size > 4 * 1024 * 1024) { toast.error(t('binder_image_too_large')); return }
    setUploadingCover(true)
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
    const path = `binders/${userId}/${Date.now()}.${ext}`
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (error) { toast.error(t('binder_upload_error_prefix') + error.message); setUploadingCover(false); return }
    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    setFCover(data.publicUrl)
    setUploadingCover(false)
  }

  // Réécrit tous les slots existants dans le nouvel agencement (nombre de pochettes
  // par page), en conservant l'ordre de lecture (page, index) — nécessaire car
  // slot_index dépend directement du layout : passer de 9 à 4 pochettes/page sans
  // ça laisserait des cartes à des index invalides pour le nouveau format.
  const reflowSlotsForLayout = async (binderId: number, currentSlots: Map<string, Slot>, newLayout: number) => {
    const ordered = [...currentSlots.values()].sort((a, b) => a.page_number - b.page_number || a.slot_index - b.slot_index)
    const newSlots = new Map<string, Slot>()
    const rows: any[] = []
    let page = 1, idx = 0
    for (const s of ordered) {
      if (idx >= newLayout) { page++; idx = 0 }
      newSlots.set(slotKey(page, idx), { ...s, page_number: page, slot_index: idx })
      rows.push({ binder_id: binderId, page_number: page, slot_index: idx, card_key: s.card_key, img: s.img, img_back: s.img_back, nom: s.nom, is_horizontal: !!s.is_horizontal })
      idx++
    }
    const newPageCount = Math.max(1, idx > 0 ? page : page - 1)
    // RPC atomique (voir migration replace_binder_slots) : un delete+insert
    // fait en 2 appels séparés perdait toutes les cartes du classeur si le
    // 2e échouait après que le 1er ait réussi (coupure réseau entre les 2).
    const deletes = ordered.map(s => ({ page_number: s.page_number, slot_index: s.slot_index }))
    const { error } = await supabase.rpc('replace_binder_slots', { p_binder_id: binderId, p_deletes: deletes, p_inserts: rows })
    if (error) throw error
    setSlots(newSlots)
    return newPageCount
  }

  const saveForm = async () => {
    if (!fName.trim()) return
    const payload = { name: fName.trim(), subtitle: fSubtitle.trim() || null, color: fColor, cover_img: fCover, binder_type: fType, folder_id: fFolderId, is_public: fIsPublic }
    if (formOpen === 'create') {
      const { data, error } = await supabase.from('binders').insert({
        user_id: userId, layout: fLayout, position: binders.length, ...payload,
      }).select().single()
      if (error) { toast.error(t('binder_error_prefix') + error.message); return }
      setBinders(prev => [...prev, data])
      setFormOpen(null)
      openBinder(data)
    } else {
      const id = formOpen as number
      const current = binders.find(b => b.id === id)
      let fullPayload: typeof payload & { layout?: number; page_count?: number } = payload
      if (current && fLayout !== current.layout) {
        if (slots.size > 0 && !(await askConfirm(t('binder_layout_change_confirm'), { confirmLabel: T('continuer') }))) return
        try {
          const newPageCount = await reflowSlotsForLayout(id, slots, fLayout)
          fullPayload = { ...payload, layout: fLayout, page_count: newPageCount }
        } catch (e: any) {
          toast.error(t('binder_error_prefix') + e.message)
          return
        }
      }
      const { error } = await supabase.from('binders').update(fullPayload).eq('id', id)
      if (error) { toast.error(t('binder_error_prefix') + error.message); return }
      setBinders(prev => prev.map(b => b.id === id ? { ...b, ...fullPayload } : b))
      setSelected(s => s && s.id === id ? { ...s, ...fullPayload } : s)
      setPageIndex(0)
      setIsOpen(false)
      setFormOpen(null)
    }
  }

  const finalizeDeleteBinder = async (id: number) => {
    const pending = pendingBinderDeleteRef.current
    pendingBinderDeleteRef.current = null
    setUndoBinderBanner(cur => cur?.id === id ? null : cur)
    try {
      const { error } = await supabase.from('binders').delete().eq('id', id)
      if (error) throw error
    } catch {
      toast.error(t('binder_delete_error'))
      // La suppression optimiste avait deja retire le classeur de l'UI --
      // sans ca, un echec reseau/RLS ici le laisserait manquant indefiniment
      // alors qu'il existe toujours en base.
      if (pending) setBinders(prev => [...prev, pending.binder].sort((a, b) => a.position - b.position))
    }
  }

  const deleteBinder = (id: number) => {
    const binder = binders.find(b => b.id === id)
    if (!binder) return
    setBinders(prev => prev.filter(b => b.id !== id))
    closeBinder()
    const timeoutId = setTimeout(() => finalizeDeleteBinder(id), UNDO_BINDER_DELETE_DELAY_MS)
    pendingBinderDeleteRef.current = { binder, timeoutId }
    setUndoBinderBanner({ id, nom: binder.name })
  }

  const undoDeleteBinder = () => {
    const pending = pendingBinderDeleteRef.current
    if (!pending) return
    clearTimeout(pending.timeoutId)
    pendingBinderDeleteRef.current = null
    setBinders(prev => [...prev, pending.binder].sort((a, b) => a.position - b.position))
    setUndoBinderBanner(null)
  }

  // Réorganisation des classeurs par glisser-déposer.
  // On ne réordonne PAS le tableau pendant le glissé (sinon React re-render les
  // tranches et la capture du pointeur se perd → blocage). Aperçu flottant, puis
  // réorganisation uniquement au relâchement, sur la tranche survolée.
  const reorderRef = useRef<{ binder: Binder; startX: number; startY: number; active: boolean; pointerId: number; el: HTMLElement; touch: boolean; timer: number } | null>(null)
  const [reorderingId, setReorderingId] = useState<number | null>(null)
  const [reorderDrag, setReorderDrag] = useState<{ binder: Binder; x: number; y: number } | null>(null)

  // Active réellement la saisie d'un classeur (capture du pointeur + aperçu flottant)
  const activateReorder = (r: NonNullable<typeof reorderRef.current>) => {
    r.active = true
    suppressClickUntil.current = Date.now() + 100000
    setReorderingId(r.binder.id)
    try { r.el.setPointerCapture(r.pointerId) } catch {}
    setReorderDrag({ binder: r.binder, x: r.startX, y: r.startY })
    try { (navigator as any).vibrate?.(15) } catch {}
  }

  const shelfPointerDown = (b: Binder) => (e: React.PointerEvent) => {
    if (!isOwner) return
    const touch = e.pointerType === 'touch'
    // Sur tactile : appui long pour saisir (sinon un glissé horizontal = défilement de l'étagère).
    const timer = touch ? window.setTimeout(() => {
      const r = reorderRef.current
      if (r && !r.active) activateReorder(r)
    }, 240) : 0
    reorderRef.current = { binder: b, startX: e.clientX, startY: e.clientY, active: false, pointerId: e.pointerId, el: e.currentTarget as HTMLElement, touch, timer }
  }
  const shelfPointerMove = (e: React.PointerEvent) => {
    const r = reorderRef.current
    if (!r) return
    if (!r.active) {
      const moved = Math.hypot(e.clientX - r.startX, e.clientY - r.startY)
      if (r.touch) {
        // Bougé avant la fin de l'appui long → c'est un défilement, on abandonne la saisie.
        if (moved > 8) { clearTimeout(r.timer); reorderRef.current = null }
        return
      }
      // Souris : saisie immédiate dès un petit déplacement.
      if (moved < 6) return
      activateReorder(r)
    }
    setReorderDrag({ binder: r.binder, x: e.clientX, y: e.clientY })
  }
  const shelfPointerUp = (e: React.PointerEvent) => {
    const r = reorderRef.current
    reorderRef.current = null
    if (!r) return
    clearTimeout(r.timer)
    setReorderDrag(null)
    setReorderingId(null)
    if (!r.active) return
    suppressClickUntil.current = Date.now() + 300
    // Déposé sur un dossier (ou la racine) → ranger le classeur dedans.
    // La zone de drop couvre toute la section (pas seulement l'en-tête).
    const folderEl = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest('[data-folder-drop]') as HTMLElement | null
    if (folderEl) {
      const raw = folderEl.dataset.folderDrop
      const fid = raw === 'root' ? null : Number(raw)
      if ((r.binder.folder_id ?? null) !== (fid ?? null)) {
        moveBinderToFolder(r.binder.id, fid)
        return
      }
      // Même dossier → continuer vers la logique de réordonnancement
    }
    const targetEl = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest('[data-binder-spine]') as HTMLElement | null
    const overId = targetEl ? Number(targetEl.dataset.binderSpine) : NaN
    if (Number.isNaN(overId) || overId === r.binder.id) return
    const from = binders.findIndex(b => b.id === r.binder.id)
    const to = binders.findIndex(b => b.id === overId)
    if (from < 0 || to < 0) return
    const next = [...binders]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setBinders(next)
    Promise.all(next.map((b, i) => supabase.from('binders').update({ position: i }).eq('id', b.id)))
  }

  const placeCard = async (page: number, idx: number, card: PickableCard) => {
    if (!selected) return
    const isHorizontal = await detectIsHorizontal(card.img)
    const targetKey = slotKey(page, idx)
    const occupied = slots.has(targetKey)

    if (!occupied) {
      // Pochette vide — insertion simple
      const { error } = await supabase.from('binder_slots').insert({
        binder_id: selected.id, page_number: page, slot_index: idx,
        card_key: card.key, img: card.img, img_back: card.back || null, nom: card.nom, is_horizontal: isHorizontal,
      })
      if (error) { toast.error(t('binder_error_prefix') + error.message); return }
      setSlots(prev => new Map(prev).set(targetKey, { page_number: page, slot_index: idx, card_key: card.key, img: card.img, img_back: card.back || null, nom: card.nom, is_horizontal: isHorizontal }))
      setCardCounts(prev => ({ ...prev, [selected.id]: (prev[selected.id] || 0) + 1 }))
      setJustInserted(targetKey)
      setTimeout(() => setJustInserted(null), 550)
      setPickerTarget(null)
      return
    }

    // Pochette occupée — décaler toutes les cartes de idx jusqu'à la première pochette libre
    // Trouver la première pochette libre à partir de (page, idx)
    let freePage = page, freeIdx = idx
    let newPageCount = selected.page_count
    outer: while (true) {
      const startIdx = freePage === page ? freeIdx : 0
      for (let i = startIdx; i < selected.layout; i++) {
        if (!slots.has(slotKey(freePage, i))) { freeIdx = i; break outer }
      }
      freePage++
      if (freePage > newPageCount) { newPageCount = freePage; break } // nouvelle page
    }

    // Collecter les cartes à décaler (de (page,idx) jusqu'à juste avant la case libre)
    const toShift: Slot[] = []
    let p = page, i = idx
    while (!(p === freePage && i === freeIdx)) {
      const s = slots.get(slotKey(p, i))
      if (s) toShift.push(s)
      i++
      if (i >= selected.layout) { i = 0; p++ }
    }

    // Calculer les nouvelles positions (décalées de +1)
    const deletes: Array<{ page: number; idx: number }> = []
    const inserts: any[] = []
    const localUpdates = new Map<string, Slot>()

    for (const slot of toShift) {
      deletes.push({ page: slot.page_number, idx: slot.slot_index })
      let np = slot.page_number, ni = slot.slot_index + 1
      if (ni >= selected.layout) { ni = 0; np++ }
      inserts.push({ binder_id: selected.id, page_number: np, slot_index: ni, card_key: slot.card_key, img: slot.img, img_back: slot.img_back, nom: slot.nom, is_horizontal: !!slot.is_horizontal })
      localUpdates.set(slotKey(np, ni), { ...slot, page_number: np, slot_index: ni })
    }
    // La nouvelle carte va en (page, idx)
    inserts.push({ binder_id: selected.id, page_number: page, slot_index: idx, card_key: card.key, img: card.img, img_back: card.back || null, nom: card.nom, is_horizontal: isHorizontal })
    localUpdates.set(targetKey, { page_number: page, slot_index: idx, card_key: card.key, img: card.img, img_back: card.back || null, nom: card.nom, is_horizontal: isHorizontal })

    // Mettre à jour le page_count si besoin
    if (newPageCount !== selected.page_count) {
      await supabase.from('binders').update({ page_count: newPageCount }).eq('id', selected.id)
      setSelected(s => s ? { ...s, page_count: newPageCount } : s)
      setBinders(prev => prev.map(b => b.id === selected.id ? { ...b, page_count: newPageCount } : b))
    }

    // Supprimer les anciens slots puis insérer les nouveaux, atomiquement (voir
    // reflowSlotsForLayout) — potentiellement des dizaines de cartes décalées
    // d'un coup ici, un échec de l'insert après des deletes réussis en aurait
    // fait disparaître un lot entier du classeur.
    const { error: insErr } = await supabase.rpc('replace_binder_slots', {
      p_binder_id: selected.id,
      p_deletes: deletes.map(d => ({ page_number: d.page, slot_index: d.idx })),
      p_inserts: inserts,
    })
    if (insErr) { toast.error(t('binder_insert_error_prefix') + insErr.message); openBinder(selected); return }

    setSlots(prev => {
      const m = new Map(prev)
      for (const d of deletes) m.delete(slotKey(d.page, d.idx))
      for (const [k, v] of localUpdates) m.set(k, v)
      return m
    })
    setCardCounts(prev => ({ ...prev, [selected.id]: (prev[selected.id] || 0) + 1 }))
    setJustInserted(targetKey)
    setTimeout(() => setJustInserted(null), 550)
    setPickerTarget(null)
  }

  // Auto-correction : si une pochette existante (insérée avant ce fix, ou via une
  // source sans info d'orientation comme le CSV) a un is_horizontal faux, on le
  // corrige dès que le navigateur charge l'image réelle et voit ses vraies dimensions.
  const fixOrientationIfLoaded = (page: number, idx: number, slot: Slot) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget
    const actual = img.naturalWidth > img.naturalHeight
    if (actual === !!slot.is_horizontal || !selected) return
    const k = slotKey(page, idx)
    setSlots(prev => {
      const cur = prev.get(k)
      if (!cur) return prev
      return new Map(prev).set(k, { ...cur, is_horizontal: actual })
    })
    supabase.from('binder_slots').update({ is_horizontal: actual })
      .eq('binder_id', selected.id).eq('page_number', page).eq('slot_index', idx)
  }

  const removeCard = async (page: number, idx: number) => {
    if (!selected) return
    await supabase.from('binder_slots').delete().eq('binder_id', selected.id).eq('page_number', page).eq('slot_index', idx)
    const k = slotKey(page, idx)
    setSlots(prev => { const m = new Map(prev); m.delete(k); return m })
    setCardCounts(prev => ({ ...prev, [selected.id]: Math.max(0, (prev[selected.id] || 1) - 1) }))
  }

  const addPage = async () => {
    if (!selected) return
    const newCount = selected.page_count + 1
    await supabase.from('binders').update({ page_count: newCount }).eq('id', selected.id)
    setSelected(s => s ? { ...s, page_count: newCount } : s)
    setBinders(prev => prev.map(b => b.id === selected.id ? { ...b, page_count: newCount } : b))
  }

  // Insère une page vide AVANT la page `pageNo` : les pages suivantes (et leurs cartes) reculent d'un cran.
  // Décalage fait par la même RPC atomique que les autres déplacements en masse : un échec ne peut pas
  // laisser des cartes supprimées sans avoir été réinsérées.
  const [insertingPage, setInsertingPage] = useState(false)
  const insertPage = async (pageNo: number) => {
    if (!selected || insertingPage) return
    setInsertingPage(true)
    try {
      const moved = [...slots.values()].filter(s => s.page_number >= pageNo)
      if (moved.length) {
        const { error } = await supabase.rpc('replace_binder_slots', {
          p_binder_id: selected.id,
          p_deletes: moved.map(s => ({ page_number: s.page_number, slot_index: s.slot_index })),
          p_inserts: moved.map(s => ({
            binder_id: selected.id, page_number: s.page_number + 1, slot_index: s.slot_index, card_key: s.card_key,
            img: s.img, img_back: s.img_back, nom: s.nom, is_horizontal: !!s.is_horizontal,
          })),
        })
        if (error) { toast.error(t('binder_insert_error_prefix') + error.message); openBinder(selected); return }
      }
      const newCount = selected.page_count + 1
      const { error: pcErr } = await supabase.from('binders').update({ page_count: newCount }).eq('id', selected.id)
      if (pcErr) { toast.error(t('binder_error_prefix') + pcErr.message); openBinder(selected); return }
      setSlots(prev => {
        const m = new Map<string, Slot>()
        for (const s of prev.values()) {
          const ns = s.page_number >= pageNo ? { ...s, page_number: s.page_number + 1 } : s
          m.set(slotKey(ns.page_number, ns.slot_index), ns)
        }
        return m
      })
      setSelected(s => s ? { ...s, page_count: newCount } : s)
      setBinders(prev => prev.map(b => b.id === selected.id ? { ...b, page_count: newCount } : b))
    } finally {
      setInsertingPage(false)
    }
  }

  // Supprime ou déplace une PAGE entière. `remap` donne la nouvelle page de chaque ancienne page (null = supprimée).
  // Même RPC atomique que les autres opérations en masse. Les cartes d'une page supprimée quittent seulement le
  // classeur : elles restent dans la collection.
  const [managePage, setManagePage] = useState<{ page: number; dest: number } | null>(null)
  const [pageBusy, setPageBusy] = useState(false)
  const remapPages = async (remap: (p: number) => number | null, newCount: number) => {
    if (!selected || pageBusy) return
    setPageBusy(true)
    try {
      const changed = [...slots.values()].filter(s => remap(s.page_number) !== s.page_number)
      if (changed.length) {
        const { error } = await supabase.rpc('replace_binder_slots', {
          p_binder_id: selected.id,
          p_deletes: changed.map(s => ({ page_number: s.page_number, slot_index: s.slot_index })),
          p_inserts: changed.filter(s => remap(s.page_number) !== null).map(s => ({
            binder_id: selected.id, page_number: remap(s.page_number), slot_index: s.slot_index, card_key: s.card_key,
            img: s.img, img_back: s.img_back, nom: s.nom, is_horizontal: !!s.is_horizontal,
          })),
        })
        if (error) { toast.error(t('binder_error_prefix') + error.message); openBinder(selected); return }
      }
      if (newCount !== selected.page_count) {
        const { error: pcErr } = await supabase.from('binders').update({ page_count: newCount }).eq('id', selected.id)
        if (pcErr) { toast.error(t('binder_error_prefix') + pcErr.message); openBinder(selected); return }
      }
      const next = new Map<string, Slot>()
      for (const s of slots.values()) {
        const np = remap(s.page_number)
        if (np !== null) next.set(slotKey(np, s.slot_index), { ...s, page_number: np })
      }
      setSlots(next)
      setCardCounts(prev => ({ ...prev, [selected.id]: next.size }))
      setSelected(s => s ? { ...s, page_count: newCount } : s)
      setBinders(prev => prev.map(b => b.id === selected.id ? { ...b, page_count: newCount } : b))
      // la page affichée peut ne plus exister après une suppression
      const maxIdx = isRings ? newCount * 2 : Math.floor(newCount / 2) * 2
      setPageIndex(i => Math.min(i, maxIdx))
      setManagePage(null)
    } finally {
      setPageBusy(false)
    }
  }
  const deletePage = async (k: number) => {
    if (!selected || selected.page_count <= 1) return
    const n = [...slots.values()].filter(s => s.page_number === k).length
    if (!(await askConfirm(`${T('delPageConfirm', { k })}${n ? T('delPageCards', { n }) : ''}${T('delPageNext')}`, { danger: true, confirmLabel: T('supprimer') }))) return
    remapPages(p => (p === k ? null : p > k ? p - 1 : p), selected.page_count - 1)
  }
  const movePage = (a: number, b: number) => {
    if (!selected || a === b) return
    remapPages(p => {
      if (p === a) return b
      if (a < b && p > a && p <= b) return p - 1
      if (a > b && p >= b && p < a) return p + 1
      return p
    }, selected.page_count)
  }

  // Trie toutes les cartes du classeur et réécrit les slots dans le nouvel ordre
  const sortBinder =async (by: 'nom_asc' | 'nom_desc' | 'annee_asc' | 'annee_desc' | 'equipe_asc' | 'num_asc' | 'num_desc') => {
    if (!selected || sorting) return
    setShowSortMenu(false)
    setSorting(true)
    try {
      const allSlots = [...slots.values()]

      const yearMap  = new Map<string, string>()
      const equipeMap = new Map<string, string>()
      const numMap   = new Map<string, string>()

      const normYear = (s: string) => {
        const m = (s || '').match(/((?:19|20)\d{2}(?:[-\/]\d{2,4})?)/)
        return m ? m[1] : ''
      }
      const cardNumValue = (s: string) => {
        if (!s) return Infinity
        // "12/65" → trier par le tirage total (65), pas par le numéro de copie (12)
        const slash = s.match(/\/(\d+)/)
        if (slash) return parseInt(slash[1])
        const m = s.match(/(\d+)/)
        return m ? parseInt(m[1]) : Infinity
      }

      // Charger les champs nécessaires depuis cartes_manuelles
      if (by !== 'nom_asc' && by !== 'nom_desc') {
        // .limit(10000) est un no-op côté PostgREST (plafonné à max_rows=1000) —
        // pagination réelle nécessaire au-delà de 1000 cartes.
        const fetchAllCartes = async () => {
          const all: any[] = []
          for (let from = 0; ; from += 1000) {
            const { data, error } = await supabase
              .from('cartes_manuelles').select('image_recto, annee, equipe, card_number')
              .eq('user_id', userId).range(from, from + 999)
            if (error || !data || data.length === 0) break
            all.push(...data)
            if (data.length < 1000) break
          }
          return all
        }
        const [cartes, { data: csvProfile }] = await Promise.all([
          fetchAllCartes(),
          supabase.from('profiles').select('id, display_name, avatar_url, lien_csv').eq('id', userId).single(),
        ])
        for (const c of cartes || []) {
          if (!c.image_recto) continue
          if (c.annee)       yearMap.set(c.image_recto, c.annee)
          if (c.equipe)      equipeMap.set(c.image_recto, c.equipe)
          if (c.card_number) numMap.set(c.image_recto, c.card_number)
        }
        if (csvProfile?.lien_csv) {
          const csvCards = await fetchCsvCardsForProfiles([{ ...csvProfile, couleur_bordure: null }])
          for (const c of csvCards) {
            if (!yearMap.has(c.img) && c.year) yearMap.set(c.img, c.year)
          }
        }
      }

      const sorted = [...allSlots].sort((a, b) => {
        const na = a.nom || '', nb = b.nom || ''
        if (by === 'nom_asc') return na.localeCompare(nb, 'fr', { sensitivity: 'base' })
        if (by === 'nom_desc') return nb.localeCompare(na, 'fr', { sensitivity: 'base' })

        if (by === 'equipe_asc') {
          const ea = equipeMap.get(a.img) || '', eb = equipeMap.get(b.img) || ''
          return ea.localeCompare(eb, 'fr', { sensitivity: 'base' }) || na.localeCompare(nb, 'fr', { sensitivity: 'base' })
        }

        if (by === 'num_asc' || by === 'num_desc') {
          const va = cardNumValue(numMap.get(a.img) || ''), vb = cardNumValue(numMap.get(b.img) || '')
          const cmp = va !== vb ? va - vb : na.localeCompare(nb, 'fr', { sensitivity: 'base' })
          return by === 'num_asc' ? cmp : -cmp
        }

        const ya = normYear(yearMap.get(a.img) || '')
        const yb = normYear(yearMap.get(b.img) || '')
        if (by === 'annee_asc') return ya.localeCompare(yb) || na.localeCompare(nb, 'fr', { sensitivity: 'base' })
        if (by === 'annee_desc') return yb.localeCompare(ya) || nb.localeCompare(na, 'fr', { sensitivity: 'base' })
        return 0
      })
      const newSlots = new Map<string, Slot>()
      const rows: any[] = []
      let page = 1, idx = 0
      for (const s of sorted) {
        if (idx >= selected.layout) { page++; idx = 0 }
        const k = slotKey(page, idx)
        newSlots.set(k, { ...s, page_number: page, slot_index: idx })
        rows.push({ binder_id: selected.id, page_number: page, slot_index: idx, card_key: s.card_key, img: s.img, img_back: s.img_back, nom: s.nom, is_horizontal: !!s.is_horizontal })
        idx++
      }
      // Nombre de pages effectif après tri (peut être inférieur à page_count si le classeur avait des trous)
      const newPageCount = idx > 0 ? page : page - 1
      // RPC atomique (voir reflowSlotsForLayout ci-dessus pour le pourquoi) —
      // un échec du 2e appel sur un delete-puis-insert manuel vidait le classeur.
      const sortDeletes = allSlots.map(s => ({ page_number: s.page_number, slot_index: s.slot_index }))
      const { error: sortErr } = await supabase.rpc('replace_binder_slots', { p_binder_id: selected.id, p_deletes: sortDeletes, p_inserts: rows })
      if (sortErr) { toast.error(t('binder_sort_insert_error_prefix') + sortErr.message); openBinder(selected); return }
      if (newPageCount !== selected.page_count) {
        await supabase.from('binders').update({ page_count: newPageCount }).eq('id', selected.id)
        setSelected(s => s ? { ...s, page_count: newPageCount } : s)
        setBinders(prev => prev.map(b => b.id === selected.id ? { ...b, page_count: newPageCount } : b))
      }
      setSlots(newSlots)
      setPageIndex(0)
      setIsOpen(false)
    } finally {
      setSorting(false)
    }
  }

  // Ajoute plusieurs cartes à partir d'une position donnée, puis dans les pochettes vides suivantes
  const placeManyFrom = async (startPage: number, startIdx: number, cards: PickableCard[]) => {
    if (!selected || !cards.length) return
    const orientations = new Map<string, boolean>(
      await Promise.all(cards.map(async c => [c.key, await detectIsHorizontal(c.img)] as [string, boolean]))
    )
    const remaining = [...cards]
    const inserts: any[] = []
    const localAdds = new Map<string, Slot>()
    let pageCount = selected.page_count

    let page = startPage
    while (remaining.length) {
      if (page > pageCount) pageCount++
      const fromIdx = page === startPage ? startIdx : 0
      for (let idx = fromIdx; idx < selected.layout && remaining.length; idx++) {
        const k = slotKey(page, idx)
        if (slots.has(k) || localAdds.has(k)) continue
        const card = remaining.shift()!
        const isHorizontal = orientations.get(card.key) ?? false
        const row = { binder_id: selected.id, page_number: page, slot_index: idx, card_key: card.key, img: card.img, img_back: card.back || null, nom: card.nom, is_horizontal: isHorizontal }
        inserts.push(row)
        localAdds.set(k, { page_number: page, slot_index: idx, card_key: card.key, img: card.img, img_back: card.back || null, nom: card.nom, is_horizontal: isHorizontal })
      }
      page++
    }
    if (pageCount !== selected.page_count) {
      await supabase.from('binders').update({ page_count: pageCount }).eq('id', selected.id)
      setSelected(s => s ? { ...s, page_count: pageCount } : s)
      setBinders(prev => prev.map(b => b.id === selected.id ? { ...b, page_count: pageCount } : b))
    }
    const { error } = await supabase.from('binder_slots').insert(inserts)
    if (error) { toast.error(t('binder_error_prefix') + error.message); openBinder(selected); return }
    setSlots(prev => { const m = new Map(prev); for (const [k, v] of localAdds) m.set(k, v); return m })
    setCardCounts(prev => ({ ...prev, [selected.id]: (prev[selected.id] || 0) + inserts.length }))
    setPickerTarget(null)
  }

  // Ajoute plusieurs cartes d'un coup dans les premières pochettes vides (crée des pages si besoin)
  const placeMany = async (cards: PickableCard[]) => placeManyFrom(1, 0, cards)

  // Déplace une carte d'une pochette vers une autre (échange si la cible est occupée)
  const moveSlot = async (fromPage: number, fromIdx: number, toPage: number, toIdx: number) => {
    if (!selected) return
    const fromKey = slotKey(fromPage, fromIdx), toKey = slotKey(toPage, toIdx)
    const fromSlot = slots.get(fromKey)
    if (!fromSlot) return
    const toSlot = slots.get(toKey)

    // Mise à jour optimiste locale
    setSlots(prev => {
      const m = new Map(prev)
      m.set(toKey, { ...fromSlot, page_number: toPage, slot_index: toIdx })
      if (toSlot) m.set(fromKey, { ...toSlot, page_number: fromPage, slot_index: fromIdx })
      else m.delete(fromKey)
      return m
    })

    // Persistance atomique (voir reflowSlotsForLayout pour le pourquoi du RPC) :
    // supprimer puis réinsérer en 2 appels séparés pouvait faire disparaître les
    // 2 cartes du classeur si l'insert échouait après que les deletes aient réussi.
    const moveDeletes: { page_number: number; slot_index: number }[] = [{ page_number: fromPage, slot_index: fromIdx }]
    if (toSlot) moveDeletes.push({ page_number: toPage, slot_index: toIdx })
    const rows = [{ binder_id: selected.id, page_number: toPage, slot_index: toIdx, card_key: fromSlot.card_key, img: fromSlot.img, img_back: fromSlot.img_back, nom: fromSlot.nom, is_horizontal: !!fromSlot.is_horizontal }]
    if (toSlot) rows.push({ binder_id: selected.id, page_number: fromPage, slot_index: fromIdx, card_key: toSlot.card_key, img: toSlot.img, img_back: toSlot.img_back, nom: toSlot.nom, is_horizontal: !!toSlot.is_horizontal })
    const { error } = await supabase.rpc('replace_binder_slots', { p_binder_id: selected.id, p_deletes: moveDeletes, p_inserts: rows })
    if (error) { toast.error(t('binder_error_prefix') + error.message); openBinder(selected); return }
    toast.success(toSlot ? T('cartesEchangeesPage', { v0: toPage }) : toPage === fromPage ? T('carteDeplacee') : T('carteDeplaceePage', { v0: toPage }))
  }

  // Depose une carte sur une PAGE entiere (pastille du haut) : elle prend la premiere pochette libre de cette page
  const moveToPage = (fromPage: number, fromIdx: number, toPage: number) => {
    if (!selected) return
    if (toPage === fromPage) { toast.info(T('laCarteEstDeja')); return }
    for (let i = 0; i < selected.layout; i++) if (!slots.has(slotKey(toPage, i))) { moveSlot(fromPage, fromIdx, toPage, i); return }
    toast.error(T('laPageEstPleine', { v0: toPage }))
  }

  // Déplacer une carte = APPUI LONG puis glisser (pour ne pas confondre avec le
  // swipe de page, surtout sur mobile où les cartes remplissent la page).
  // Un glissé horizontal avant l'appui long → c'est un swipe de page (géré par la scène).
  const cardPointerDown = (page: number, idx: number, slot: Slot) => (e: React.PointerEvent) => {
    if (!isOwner || pendingCard || flip) return
    // PAS de stopPropagation : la scène doit aussi voir le geste pour un éventuel swipe
    const el = e.currentTarget as HTMLElement
    const pointerId = e.pointerId
    const timer = window.setTimeout(() => {
      const c = cardDragRef.current
      if (!c || c.active) return
      if (swipeRef.current?.active) { cardDragRef.current = null; return } // un swipe a démarré → pas de saisie
      swipeRef.current = null // annule le candidat swipe : ce geste est une saisie de carte
      c.active = true
      suppressClickUntil.current = Date.now() + 100000
      try { el.setPointerCapture(pointerId) } catch {}
      setCardDrag({ img: c.slot.img, x: c.startX, y: c.startY })
      try { (navigator as any).vibrate?.(15) } catch {}
    }, 160)
    cardDragRef.current = { page, idx, slot, startX: e.clientX, startY: e.clientY, active: false, pointerId, el, timer }
  }
  const cardPointerMove = (e: React.PointerEvent) => {
    const c = cardDragRef.current
    if (!c) return
    if (!c.active) {
      // bougé avant l'appui long → ce n'est pas une saisie de carte (swipe/scroll)
      if (Math.hypot(e.clientX - c.startX, e.clientY - c.startY) > 8) { clearTimeout(c.timer); cardDragRef.current = null }
      return
    }
    e.stopPropagation()
    setCardDrag({ img: c.slot.img, x: e.clientX, y: e.clientY })
    // cible survolée (pochette ou pastille de page) : elle s'allume pour montrer où la carte va tomber
    const hit = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
    const chip = hit?.closest('[data-dropchip]') as HTMLElement | null
    const pocket = hit?.closest('[data-pocket]') as HTMLElement | null
    const next: { page: number; idx: number } | { chip: number } | null = chip ? { chip: Number(chip.dataset.page) } : pocket ? { page: Number(pocket.dataset.page), idx: Number(pocket.dataset.idx) } : null
    setDropTarget(prev => JSON.stringify(prev) === JSON.stringify(next) ? prev : next)
    // Près d'un bord (56 px) pendant un court instant → tourne la page pour pouvoir déposer sur une autre page
    const rect = openSpreadRef.current?.getBoundingClientRect()
    if (rect && !flip) {
      const dir: 'next' | 'prev' | null = e.clientX > rect.right - 56 && canNext ? 'next' : e.clientX < rect.left + 56 && canPrev ? 'prev' : null
      if (!dir) edgeRef.current = null
      else if (!edgeRef.current || edgeRef.current.dir !== dir) edgeRef.current = { dir, since: Date.now() }
      else if (Date.now() - edgeRef.current.since > 250 && Date.now() > flipCooldownRef.current) { flipCooldownRef.current = Date.now() + 700; edgeRef.current = null; clickFlip(dir) }
    }
  }
  const cardPointerUp = (e: React.PointerEvent) => {
    const c = cardDragRef.current
    cardDragRef.current = null
    if (!c) return
    clearTimeout(c.timer)
    if (!c.active) return // appui simple → l'onClick ouvre la carte
    suppressClickUntil.current = Date.now() + 400
    setCardDrag(null); setDropTarget(null); edgeRef.current = null
    const hit = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
    const chip = hit?.closest('[data-dropchip]') as HTMLElement | null
    if (chip) { const tp = Number(chip.dataset.page); if (!Number.isNaN(tp)) moveToPage(c.page, c.idx, tp); return }
    const target = hit?.closest('[data-pocket]') as HTMLElement | null
    if (target) {
      const tPage = Number(target.dataset.page), tIdx = Number(target.dataset.idx)
      if (!Number.isNaN(tPage) && !Number.isNaN(tIdx) && !(tPage === c.page && tIdx === c.idx)) {
        moveSlot(c.page, c.idx, tPage, tIdx)
      }
    }
  }
  const cardPointerCancel = () => {
    const c = cardDragRef.current
    cardDragRef.current = null
    if (c) clearTimeout(c.timer)
    setCardDrag(null); setDropTarget(null); edgeRef.current = null
    if (c?.active) suppressClickUntil.current = Date.now() + 400
  }

  // Type de classeur : 'rings' = feuilles simples, on voit le dos des cartes à gauche.
  const isRings = selected?.binder_type === 'rings'

  // Descripteur du contenu d'un côté du feuillet, selon le mode.
  // null = intérieur de couverture (carton). En mode 'rings', une même feuille
  // apparaît en recto (droite) puis en dos (gauche du feuillet suivant).
  type FaceDesc = { page: number; face: 'front' | 'back' } | null
  const leftFace = (pi: number): FaceDesc => {
    if (!selected) return null
    if (isRings) { const sheet = pi / 2; return sheet >= 1 && sheet <= selected.page_count ? { page: sheet, face: 'back' } : null }
    return pi >= 1 && pi <= selected.page_count ? { page: pi, face: 'front' } : null
  }
  const rightFace = (pi: number): FaceDesc => {
    if (!selected) return null
    if (isRings) { const sheet = pi / 2 + 1; return sheet >= 1 && sheet <= selected.page_count ? { page: sheet, face: 'front' } : null }
    return pi + 1 >= 1 && pi + 1 <= selected.page_count ? { page: pi + 1, face: 'front' } : null
  }

  // Bornes de navigation : feuillets [g, g+1] avec g pair (0 = couverture + page 1)
  const canNext = selected ? (isRings ? pageIndex / 2 + 1 <= selected.page_count : pageIndex + 2 <= selected.page_count) : false
  const canPrev = pageIndex > 0

  // N21 : prechauffe le cache navigateur des DEUX feuillets voisins (precedent et
  // suivant) des l'ouverture ou tout changement de page -- jamais rendus tant
  // qu'on n'y est pas (la grille reste limitee au feuillet affiche, voir
  // renderStaticSide/renderFlipFace), seulement leurs images sont chargees en
  // avance pour que le feuilletage paraisse instantane plutot que de declencher
  // le chargement "lazy" au moment meme de l'animation.
  useEffect(() => {
    if (!selected || !isOpen) return
    const warm = new Set<string>()
    for (const pi of [pageIndex - 2, pageIndex + 2]) {
      if (pi < 0) continue
      for (const desc of [leftFace(pi), rightFace(pi)]) {
        if (!desc) continue
        for (const s of slots.values()) if (s.page_number === desc.page) warm.add(s.img)
      }
    }
    warm.forEach(src => { const img = new Image(); img.src = src })
  }, [selected, isOpen, pageIndex, slots])

  // Termine le feuilletage : rotation continue jusqu'à ±180° puis validation
  const finishFlip = (dir: 'next' | 'prev') => {
    setFlip(s => ({ dir, angle: dir === 'next' ? -180 : 180, anim: true, ...(s ? {} : {}) }))
    setTimeout(() => {
      setPageIndex(p => {
        const next = dir === 'next' ? p + 2 : Math.max(0, p - 2)
        if (selected) syncBinderUrl(selected.id, next)
        return next
      })
      setFlip(null)
    }, FLIP_MS)
  }

  const cancelFlip = () => {
    setFlip(s => s && { ...s, angle: 0, anim: true })
    setTimeout(() => setFlip(null), FLIP_MS)
  }

  const clickFlip = (dir: 'next' | 'prev') => {
    if (!selected || flip) return
    if (dir === 'next' && !canNext) return
    if (dir === 'prev' && !canPrev) return
    // Neutralise les clics pendant toute l'animation (sinon on sélectionne une
    // carte de la page révélée dessous en cours de feuilletage)
    suppressClickUntil.current = Date.now() + FLIP_MS + 150
    setFlip({ dir, angle: 0, anim: false })
    playPageTurnSound()
    requestAnimationFrame(() => finishFlip(dir))
  }

  // Saute directement au dernier feuillet, sans animation de feuilletage (un
  // classeur peut avoir des dizaines de pages, tourner une par une jusqu'à la fin
  // serait trop long). Même simulation que canNext pour rester cohérent avec les
  // bornes de navigation ci-dessus.
  const goToLastPage = () => {
    if (!selected || flip) return
    let p = 0
    while (isRings ? p / 2 + 1 <= selected.page_count : p + 2 <= selected.page_count) p += 2
    setPageIndex(p)
  }

  // Retour direct a la couverture, meme logique (sans animation de feuilletage).
  const goToFirstPage = () => {
    if (!selected || flip) return
    setPageIndex(0)
  }

  // Saut direct a un feuillet choisi dans le menu deroulant -- meme principe
  // que goToLastPage (pas d'animation, juste repositionner pageIndex).
  const goToPage = (pi: number) => {
    if (!selected || flip) return
    setPageIndex(pi)
  }

  // ── Swipe pour tourner la page : UN seul détecteur sur toute la scène ──
  // Ne démarre que sur un glissé nettement horizontal (> vertical), ce qui le
  // distingue d'un tap sur pochette. Les cartes pleines gèrent leur propre glissé
  // (stopPropagation) et ne déclenchent donc pas le swipe de page.
  const swipeRef = useRef<{ startX: number; startY: number; active: boolean; dir: 'next' | 'prev' | null; pointerId: number; angle: number } | null>(null)

  const spreadPointerDown = (e: React.PointerEvent) => {
    if (flip || pendingCard) return
    swipeRef.current = { startX: e.clientX, startY: e.clientY, active: false, dir: null, pointerId: e.pointerId, angle: 0 }
  }
  const spreadPointerMove = (e: React.PointerEvent) => {
    if (cardDragRef.current?.active) return // une carte est en cours de déplacement → pas de swipe
    const s = swipeRef.current
    if (!s) return
    const dx = e.clientX - s.startX, dy = e.clientY - s.startY
    if (!s.active) {
      // exige un mouvement horizontal dominant avant de considérer un swipe
      if (Math.abs(dx) < 12 || Math.abs(dx) <= Math.abs(dy)) return
      const dir: 'next' | 'prev' = dx < 0 ? 'next' : 'prev'
      if (dir === 'next' && !canNext) { swipeRef.current = null; return }
      if (dir === 'prev' && !canPrev) { swipeRef.current = null; return }
      s.active = true
      s.dir = dir
      suppressClickUntil.current = Date.now() + 100000
      try { openSpreadRef.current?.setPointerCapture(s.pointerId) } catch {}
      setFlip({ dir, angle: 0, anim: false })
    }
    const progress = Math.max(0, Math.min(1, (s.dir === 'next' ? -dx : dx) / (pageW * 0.6)))
    s.angle = (s.dir === 'next' ? -180 : 180) * progress
    setFlip(f => f && { ...f, angle: s.angle })
  }
  // Fin du swipe — appelé par pointerup ET pointercancel (sinon geste resté « bloqué »
  // quand le navigateur annule le pointeur, ce qui figeait la page et tous les clics)
  const endSwipe = () => {
    const s = swipeRef.current
    swipeRef.current = null
    if (!s || !s.active || !s.dir) return // simple tap → laisse le clic ouvrir la carte
    suppressClickUntil.current = Date.now() + 400
    if (Math.abs(s.angle) > 45) { playPageTurnSound(); finishFlip(s.dir) }
    else cancelFlip()
  }

  // Bande de reliure perforée (façon pochette Ultra Pro), sur le bord intérieur.
  // N15/N25 : pour un classeur "anneaux", chaque trou metallique a un reflet qui
  // le traverse -- les delais echelonnes (--ring-d) font que les 3 trous
  // s'allument l'un apres l'autre plutot que simultanement (effet cascade).
  const BindingStrip = () => {
    const small = pageW < 180
    const hole = (oval: boolean, i: number) => (
      <div
        className={isRings ? 'binder-ring-hole' : undefined}
        style={{
          width: small ? 6 : 8, height: oval ? (small ? 14 : 18) : (small ? 6 : 8),
          borderRadius: oval ? (small ? 3 : 4) : '50%',
          background: 'radial-gradient(circle at 40% 35%, #cfd6dd, #aeb7c0)',
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.35)',
          ...(isRings ? ({ ['--ring-d' as string]: `${i * 0.3}s` } as React.CSSProperties) : {}),
        }} />
    )
    return (
      <div style={{
        width: small ? 14 : 18, flexShrink: 0, alignSelf: 'stretch',
        background: 'linear-gradient(90deg, rgba(255,255,255,0.75), rgba(228,236,244,0.55))',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-around', alignItems: 'center',
        padding: '10px 0',
      }}>
        {hole(true, 0)}{hole(false, 1)}{hole(true, 2)}
      </div>
    )
  }

  // Dos de carte générique (quand la vraie image de dos n'est pas disponible)
  const cardBackPlaceholder = (
    <div style={{
      width: '100%', height: '100%',
      background: 'repeating-linear-gradient(45deg, #2a3550 0 6px, #33405f 6px 12px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ width: '58%', height: '58%', borderRadius: 4, border: '1px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.35)', fontSize: 9, fontWeight: 900, letterSpacing: '0.15em' }}>{t('binder_card_back_label')}</div>
    </div>
  )

  const renderPocketGrid = (page: number, side: 'left' | 'right', face: 'front' | 'back' = 'front') => {
    if (!selected) return null
    if (page < 1 || page > selected.page_count) return <div style={{ visibility: 'hidden' }} />
    const n = selected.layout
    const cols = COLS[n] || 3
    const rows = Math.ceil(n / cols)
    const small = pageW < 180

    // Ordre d'affichage des pochettes. Sur un dos, les colonnes sont inversées
    // (miroir horizontal), comme quand on retourne une vraie feuille transparente.
    const order: number[] = []
    if (face === 'back') {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) order.push(r * cols + (cols - 1 - c))
    } else {
      for (let i = 0; i < n; i++) order.push(i)
    }

    const grid = (
      <div style={{ flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: small ? 5 : 8, alignContent: 'center', padding: small ? '6px 4px' : '10px 6px' }}>
        {order.map(idx => {
          const k = slotKey(page, idx)
          const slot = slots.get(k)

          // ── Face DOS : affichage seul (on range/déplace depuis le recto) ──
          if (face === 'back') {
            if (!slot) {
              return <div key={idx} style={{ aspectRatio: '2.5/3.5', background: 'rgba(255,255,255,0.28)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.7), 0 0 0 1px rgba(150,165,180,0.4)' }} />
            }
            return (
              <div key={idx} style={{ aspectRatio: '2.5/3.5', overflow: 'hidden', boxShadow: '0 0 0 1px rgba(150,165,180,0.4)', position: 'relative', cursor: 'pointer' }}
                onClick={() => { if (flip || clickSuppressed()) return; if (!onOpenCard || !onOpenCard(slot.img)) setViewerSlot(slot) }}
                title={slot.nom || ''}
              >
                {slot.img_back
                  ? <img src={slot.img_back} alt={slot.nom || ''} loading="lazy" draggable={false} style={cardImgStyle(slot.is_horizontal)} onLoad={fixOrientationIfLoaded(page, idx, slot)} />
                  : cardBackPlaceholder}
                <PlasticSheen />
              </div>
            )
          }

          // ── Face RECTO : interactive (ajout, déplacement, retrait) ──
          if (slot) {
            const isDragSource = cardDrag && cardDragRef.current?.active && cardDragRef.current?.page === page && cardDragRef.current?.idx === idx
            return (
              <div key={idx} data-pocket data-page={page} data-idx={idx}
                className={`binder-slot-card${justInserted === k ? ' binder-slot-card-enter' : ''}`}
                style={{ aspectRatio: '2.5/3.5', overflow: 'hidden', position: 'relative', boxShadow: isDropAt(page, idx) ? '0 0 0 4px #5b8def, 0 0 20px rgba(91,141,239,0.8)' : pendingCard && isOwner ? '0 0 0 2px #003DA6' : '0 0 0 1px rgba(150,165,180,0.4)', touchAction: 'none', opacity: isDragSource ? 0.35 : 1, cursor: pendingCard && isOwner ? 'cell' : undefined }}
                onPointerDown={pendingCard ? undefined : cardPointerDown(page, idx, slot)}
                onPointerMove={pendingCard ? undefined : cardPointerMove}
                onPointerUp={pendingCard ? undefined : cardPointerUp}
                onPointerCancel={pendingCard ? undefined : cardPointerCancel}
                onClick={() => {
                  if (flip || clickSuppressed()) return
                  if (pendingCard && isOwner) { placeCard(page, idx, pendingCard); onPlaced?.(); return }
                  if (!onOpenCard || !onOpenCard(slot.img)) setViewerSlot(slot)
                }}
                title={pendingCard && isOwner ? t('binder_insert_here_title') : isOwner ? t('binder_drag_move_title') : (slot.nom || '')}
              >
                <img src={slot.img} alt={slot.nom || ''} loading="lazy" draggable={false} style={cardImgStyle(slot.is_horizontal)} onLoad={fixOrientationIfLoaded(page, idx, slot)} />
                <PlasticSheen />
                {isOwner && (
                  <button
                    onClick={e => { e.stopPropagation(); removeCard(page, idx) }}
                    title={t('binder_remove_from_binder')}
                    style={{
                      position: 'absolute', top: 2, right: 2, width: isMobile ? 26 : 20, height: isMobile ? 26 : 20, borderRadius: '50%',
                      background: 'rgba(0,0,0,0.55)', color: 'white', border: 'none', fontSize: 11, lineHeight: 1,
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: isMobile ? 1 : 0,
                    }}
                    className="binder-slot-remove"
                  >✕</button>
                )}
              </div>
            )
          }
          // Pochette plastique vide : cellule translucide avec soudure.
          // N12 : respire doucement, le "+" grossit nettement au survol pour
          // confirmer qu'on peut cliquer (voir .binder-slot-empty/.binder-slot-plus).
          return (
            <div key={idx} data-pocket data-page={page} data-idx={idx}
              className="binder-slot-empty"
              onClick={async () => {
                if (!isOwner) return
                if (flip || clickSuppressed()) return
                if (pendingCard) { await placeCard(page, idx, pendingCard); onPlaced?.() }
                else setPickerTarget({ page, idx })
              }}
              style={{
                aspectRatio: '2.5/3.5', background: isDropAt(page, idx) ? 'rgba(91,141,239,0.35)' : 'rgba(255,255,255,0.35)', position: 'relative', overflow: 'hidden',
                boxShadow: isDropAt(page, idx) ? '0 0 0 4px #5b8def, 0 0 20px rgba(91,141,239,0.8)' : 'inset 0 0 0 1px rgba(255,255,255,0.8), 0 0 0 1px rgba(150,165,180,0.45)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: isOwner ? 'pointer' : 'default', color: 'rgba(90,110,130,0.5)', fontSize: 18,
              }}
            >
              <PlasticSheen />
              {isOwner ? <span className="binder-slot-plus">+</span> : ''}
            </div>
          )
        })}
      </div>
    )
    // La reliure (trous/anneaux) est toujours côté spine : droite pour la page gauche, gauche pour la droite
    const stripLeft = side === 'left'
    return (
      <div style={{ display: 'flex', flexDirection: stripLeft ? 'row' : 'row-reverse', height: '100%', width: '100%' }}>
        {grid}
        <BindingStrip />
      </div>
    )
  }

  // Page = feuille plastique transparente (Ultra Pro) : léger voile bleuté + brillance
  const pageShellStyle = (side: 'left' | 'right'): React.CSSProperties => ({
    width: pageW, height: pageH, boxSizing: 'border-box',
    background: 'linear-gradient(135deg, #f0f4f8 0%, #e4ebf2 55%, #eef3f8 100%)',
    borderTop: '1px solid rgba(255,255,255,0.7)', borderBottom: '1px solid rgba(150,165,180,0.3)',
    borderRadius: side === 'left' ? '4px 2px 2px 4px' : '2px 4px 4px 2px',
    position: 'relative', overflow: 'hidden',
  })

  // ── Formulaire création / édition (partagé) ──
  const closeBinderForm = async () => {
    // Seule la creation est gardee (pas l'edition, dont le "dirty" exigerait
    // de comparer a l'etat d'origine du classeur) -- un nom deja tape est un
    // signal suffisant de progres qu'on ne veut pas perdre a un clic hors
    // modale par megarde.
    if (formOpen === 'create' && fName.trim() && !(await askConfirm(t('editcard_unsaved_confirm'), { confirmLabel: 'Quitter', cancelLabel: 'Rester' }))) return
    setFormOpen(null)
  }

  const binderForm = formOpen !== null && createPortal(
    <div onClick={closeBinderForm} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16,
      // La bottom bar native est fixed avec un z-index tres eleve (navigation
      // globale, voir MobileBottomNav.tsx) -- sans cette marge, le bas de la
      // modale (bouton Creer/Enregistrer) se retrouvait sous elle, invisible
      // et inaccessible sur l'app native (bouton "cache", signale en prod).
      paddingBottom: isApp ? `calc(16px + ${NAV_TOTAL_HEIGHT_CSS})` : 16,
    }}>
      <div onClick={e => e.stopPropagation()} style={{ background: 'var(--card-bg, #fff)', borderRadius: 16, padding: 24, width: '100%', maxWidth: 380, boxSizing: 'border-box', maxHeight: isApp ? '78vh' : '88vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ margin: 0, fontWeight: 900, fontSize: 16 }}>📔 {formOpen === 'create' ? t('binder_new') : t('binder_edit_title')}</h3>

        {/* Aperçu couverture */}
        <div style={{ display: 'flex', gap: 14, alignItems: 'stretch' }}>
          <div style={{ width: 90, height: 122, borderRadius: 8, overflow: 'hidden', flexShrink: 0, position: 'relative', background: fColor, boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
            {fCover && <img loading="lazy" src={fCover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 45%, rgba(0,0,0,0.5))' }} />
            <div style={{ position: 'absolute', left: 4, right: 4, bottom: 6, textAlign: 'center' }}>
              <span style={{ display: 'inline-block', maxWidth: '92%', background: 'rgba(255,255,255,0.95)', color: '#111', borderRadius: 4, padding: '3px 5px', fontSize: 9, fontWeight: 900, lineHeight: 1.1, wordBreak: 'break-word' }}>{fName || T('nom')}</span>
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
            <button onClick={() => coverInputRef.current?.click()} className="btn-main btn-secondary" style={{ padding: '8px 12px', fontSize: 12 }}>
              {uploadingCover ? '...' : fCover ? T('changerLaCouverture') : T('ajouterUneCouverture')}
            </button>
            {fCover && (
              <button onClick={() => setFCover(null)} style={{ background: 'none', border: 'none', color: '#e74c3c', cursor: 'pointer', fontSize: 12, textAlign: 'left' }}>{T('retirerLImage')}</button>
            )}
            <input ref={coverInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) uploadCover(f); e.target.value = '' }} />
          </div>
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3, #888)', display: 'block', marginBottom: 6 }}>{T('nom')}</label>
          <input value={fName} onChange={e => setFName(e.target.value)} placeholder="Ex : Rookies 2024" autoFocus />
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3, #888)', display: 'block', marginBottom: 6 }}>{T('sousTitreOptionnel')}</label>
          <input value={fSubtitle} onChange={e => setFSubtitle(e.target.value)} placeholder="Ex : Panini Prizm" />
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3, #888)', display: 'block', marginBottom: 6 }}>{t('binder_label_pockets_per_page')}</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {LAYOUTS.map(n => (
              <button key={n} onClick={() => setFLayout(n)} style={{
                flex: 1, padding: '8px 0', borderRadius: 8, cursor: 'pointer', fontWeight: 800, fontSize: 13,
                border: fLayout === n ? `2px solid ${accent}` : '2px solid var(--border, #e0e0e0)',
                background: fLayout === n ? accent : 'var(--card-bg, #fff)', color: fLayout === n ? 'white' : 'var(--text2, #333)',
              }}>{n}</button>
            ))}
          </div>
          {formOpen !== 'create' && fLayout !== binders.find(b => b.id === formOpen)?.layout && (
            <p style={{ fontSize: 11, color: '#d97706', marginTop: 6, marginBottom: 0 }}>{t('binder_layout_change_warning')}</p>
          )}
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3, #888)', display: 'block', marginBottom: 6 }}>{t('binder_label_type')}</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {([
              { id: 'portfolio', icon: '📕', title: t('binder_type_portfolio_title'), desc: t('binder_type_portfolio_desc') },
              { id: 'rings', icon: '🗂️', title: t('binder_type_rings_title'), desc: t('binder_type_rings_desc') },
            ] as const).map(t => (
              <button key={t.id} type="button" onClick={() => setFType(t.id)} style={{
                flex: 1, padding: '10px 8px', borderRadius: 10, cursor: 'pointer', textAlign: 'left',
                border: fType === t.id ? `2px solid ${accent}` : '2px solid var(--border, #e0e0e0)',
                background: fType === t.id ? `${accent}0d` : 'var(--card-bg, #fff)',
              }}>
                <div style={{ fontSize: 15, fontWeight: 900, color: fType === t.id ? accent : 'var(--text2, #333)' }}>{t.icon} {t.title}</div>
                <div style={{ fontSize: 10.5, color: 'var(--text3, #888)', marginTop: 2 }}>{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3, #888)', display: 'block', marginBottom: 6 }}>{t('binder_label_color')}</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {BINDER_COLORS.map(c => (
              <button key={c} onClick={() => setFColor(c)} style={{
                width: 36, height: 36, borderRadius: '50%', cursor: 'pointer', background: c,
                border: fColor === c ? `3px solid ${accent}` : '3px solid transparent',
                boxShadow: fColor === c ? 'none' : '0 0 0 1px #ddd',
              }} />
            ))}
            {/* Bouton couleur personnalisée */}
            <button
              onClick={() => binderColorInputRef.current?.click()}
              title={t('binder_custom_color')}
              style={{
                width: 36, height: 36, borderRadius: '50%', cursor: 'pointer', padding: 0, border: 'none',
                background: 'conic-gradient(red 0%, yellow 17%, lime 33%, cyan 50%, blue 67%, magenta 83%, red 100%)',
                boxShadow: !BINDER_COLORS.includes(fColor) ? `0 0 0 3px ${accent}` : '0 0 0 1px #ddd',
                flexShrink: 0,
              }}
            />
            <input
              ref={binderColorInputRef}
              type="color"
              value={fColor}
              onChange={e => setFColor(e.target.value)}
              style={{ display: 'none' }}
            />
            {!BINDER_COLORS.includes(fColor) && (
              <span style={{ fontSize: 11, color: 'var(--text3, #888)', fontFamily: 'monospace' }}>{fColor}</span>
            )}
          </div>
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3, #888)', display: 'block', marginBottom: 6 }}>{t('binder_label_folder')}</label>
          <select value={fFolderId ?? ''} onChange={e => setFFolderId(e.target.value ? Number(e.target.value) : null)}
            style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1.5px solid var(--border, #ddd)', fontSize: 13, fontWeight: 600, background: 'var(--card-bg, #fff)', color: 'var(--text2, #333)', boxSizing: 'border-box' }}>
            <option value="">{t('binder_folder_none_root')}</option>
            {folders.map(f => <option key={f.id} value={f.id}>📁 {f.name}</option>)}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setFIsPublic(v => !v)}
          style={{
            display: 'flex', alignItems: 'center', gap: 10, width: '100%',
            padding: '10px 14px', borderRadius: 10, cursor: 'pointer', textAlign: 'left',
            border: '1.5px solid var(--border, #ddd)', background: fIsPublic ? '#f0f6ff' : '#fff8f0',
          }}
        >
          <span style={{ fontSize: 18 }}>{fIsPublic ? '🌐' : '🔒'}</span>
          <div>
            <div style={{ fontWeight: 800, fontSize: 13, color: '#333' }}>{fIsPublic ? t('binder_public') : t('binder_private')}</div>
            <div style={{ fontSize: 11, color: '#888', marginTop: 1 }}>
              {fIsPublic ? t('binder_visible_public_desc') : t('binder_visible_private_desc')}
            </div>
          </div>
          <div style={{ marginLeft: 'auto', width: 36, height: 20, borderRadius: 10, background: fIsPublic ? '#003DA6' : '#ccc', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
            <div style={{ position: 'absolute', top: 2, left: fIsPublic ? 18 : 2, width: 16, height: 16, borderRadius: '50%', background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.2)', transition: 'left 0.2s' }} />
          </div>
        </button>

        <button onClick={saveForm} disabled={!fName.trim()} className="btn-main btn-primary">
          {formOpen === 'create' ? t('binder_create_btn') : t('binder_save_btn')}
        </button>
      </div>
    </div>,
    document.body
  )

  if (loading) return <p style={{ textAlign: 'center', padding: 40, color: 'var(--text3, #999)' }}>{t('binder_loading')}</p>

  // ── Vue étagère ──
  if (!selected) {
    // Un groupe par dossier (dans l'ordre) + groupe racine en dernier
    const sections = [
      ...folders.map(f => ({
        folder: f as Folder | null,
        key: `f-${f.id}`,
        binderItems: binders.filter(b => b.folder_id === f.id),
      })),
      {
        folder: null as Folder | null,
        key: 'root',
        binderItems: binders.filter(b => b.folder_id === null),
      },
    ]

    const renderAddBtn = (folderId: number | null) => isOwner ? (
      <div key="add" onClick={() => openCreateForm(folderId)} title={t('binder_new')} style={{
        width: 40, height: 184, cursor: 'pointer', border: '2px dashed rgba(255,255,255,0.35)', borderRadius: '4px 4px 0 0',
        background: 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, color: 'rgba(255,255,255,0.6)', fontSize: 20,
      }}>+</div>
    ) : null

    // N24/N26 : ombre portee + reflet specifique qui suivent le curseur sur la tranche
    // (variables CSS lues par .binder-spine-lit::after et .binder-spine-spec en inline)
    const spineLightMove = (e: React.MouseEvent<HTMLDivElement>) => {
      const el = e.currentTarget; const r = el.getBoundingClientRect()
      const fx = (e.clientX - r.left) / r.width
      el.style.setProperty('--sx', `${(fx - 0.5) * 20}px`)
      el.style.setProperty('--mx', `${fx * 100}%`)
      el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`)
    }

    const renderSpine = (b: Binder) => (
      <div key={b.id} data-binder-spine={b.id}
        className={'binder-spine-pull binder-spine-lit' + (b.id === featuredBinderId ? ' binder-spine-featured' : '')}
        onClick={() => { if (clickSuppressed()) return; openBinder(b) }}
        onPointerDown={shelfPointerDown(b)}
        onPointerMove={shelfPointerMove}
        onPointerUp={shelfPointerUp}
        onPointerCancel={() => { const r = reorderRef.current; if (r) { clearTimeout(r.timer); reorderRef.current = null } setReorderDrag(null); setReorderingId(null) }}
        onMouseMove={spineLightMove}
        title={isOwner ? T('appuiLongPourReorganiser', { v0: b.name }) : b.name}
        style={{
          width: 40, height: 184, cursor: isOwner ? 'grab' : 'pointer', flexShrink: 0,
          background: b.color || accent, borderRadius: '4px 4px 0 0',
          boxShadow: 'inset 4px 0 0 rgba(255,255,255,0.2), inset -4px 0 0 rgba(0,0,0,0.28), 2px 2px 5px rgba(0,0,0,0.4)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', touchAction: 'pan-x',
          overflow: 'hidden',
          opacity: reorderingId === b.id ? 0.4 : 1,
        }}
      >
        <span className="binder-spine-spec" />
        {b.cover_img && (
          <div style={{ width: '100%', height: 46, flexShrink: 0, overflow: 'hidden', borderBottom: '1px solid rgba(0,0,0,0.2)' }}>
            <img loading="lazy" src={b.cover_img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        )}
        {/* Icône verrou pour classeur privé */}
        {b.is_public === false && (
          <div style={{ position: 'absolute', top: b.cover_img ? 50 : 6, right: 4, fontSize: 9, lineHeight: 1 }}>🔒</div>
        )}
        <div style={{ flex: 1 }} />
        <div style={{ margin: '0 4px 10px', background: 'rgba(0,0,0,0.38)', borderRadius: 2, padding: '8px 2px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, maxHeight: 118 }}>
          <span style={{
            writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontSize: 9, fontWeight: 600,
            color: 'rgba(255,255,255,0.92)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            maxHeight: 90, letterSpacing: '0.06em',
          }}>{b.name}</span>
          {(cardCounts[b.id] ?? 0) > 0 && (
            <span style={{ fontSize: 8, fontWeight: 800, color: 'rgba(255,255,255,0.6)', letterSpacing: 0, lineHeight: 1 }}>
              {cardCounts[b.id]}
            </span>
          )}
        </div>
      </div>
    )

    return (
      <div>
        {pendingCard && (
          <div style={{ background: '#f0f4ff', border: `1px solid ${accent}44`, borderRadius: 10, padding: '10px 14px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
            <img loading="lazy" src={pendingCard.img} alt="" style={{ width: 28, height: 40, objectFit: 'cover', borderRadius: 3 }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: '#333' }}>{T('choisisUnClasseurPour', { v0: pendingCard.nom })}</span>
          </div>
        )}

        {isOwner && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
            {!isMobile && (
              <span style={{ fontSize: 11, color: 'var(--text3, #aaa)', fontStyle: 'italic' }}>
                {T('glisseUnClasseurSur')}
              </span>
            )}
            <button onClick={createFolder}
              style={{ background: 'none', border: '1.5px dashed var(--border, #ccc)', borderRadius: 10, padding: isMobile ? '10px 18px' : '6px 14px', cursor: 'pointer', fontWeight: 700, fontSize: 12, color: 'var(--text3, #888)', marginLeft: 'auto' }}>
              {T('nouvelleSection')}
            </button>
          </div>
        )}

        <div ref={shelfContainerRef} className="binder-shelf-ambient" style={{ borderRadius: 16, boxShadow: '0 6px 28px rgba(0,0,0,0.28)', padding: '14px 14px 4px' }}>
          {sections.map((section, si) => {
            const rows: Binder[][] = []
            const collapsed = binders.length > BIG_LIB && !openSecs[section.key] && section.binderItems.length > 0
            const shownCount = shelfShown[section.key] ?? SHELF_PAGE
            const shownItems = section.binderItems.slice(0, shownCount)
            for (let i = 0; i < shownItems.length; i += shelfRowSize) rows.push(shownItems.slice(i, i + shelfRowSize))
            if (rows.length === 0) rows.push([])
            const shelfColor = section.folder?.color || FOLDER_SHELF_COLORS[0]

            return (
              <div key={section.key}
                data-folder-drop={section.folder ? section.folder.id : 'root'}
                style={{ marginBottom: si < sections.length - 1 ? 20 : 0 }}>
                {section.folder ? (
                  /* En-tête dossier : bulle centrée sur une ligne horizontale */
                  <div style={{ marginBottom: 2 }}>
                    <div style={{ display: 'flex', alignItems: 'center', padding: '6px 4px 4px' }}>
                      <div style={{ flex: 1, height: 2, background: shelfColor, borderRadius: 1, opacity: 0.55 }} />
                      <div style={{ background: shelfColor, borderRadius: 20, padding: '5px 14px', display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0, margin: '0 10px', boxShadow: '0 2px 10px rgba(0,0,0,0.3)' }}>
                        <FolderIcon icon={section.folder.icon} size={13} />
                        <span style={{ color: 'white', fontWeight: 700, fontSize: 12, letterSpacing: 0.2 }}>{section.folder.name}</span>
                        <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10 }}>· {section.binderItems.length}</span>
                      </div>
                      <div style={{ flex: 1, height: 2, background: shelfColor, borderRadius: 1, opacity: 0.55 }} />
                      {isOwner && (
                        <button
                          onClick={() => setMenuFolder(menuFolder === section.folder!.id ? null : section.folder!.id)}
                          style={{ marginLeft: 8, background: menuFolder === section.folder!.id ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontSize: 14, color: 'rgba(255,255,255,0.7)', fontWeight: 700, lineHeight: 1, flexShrink: 0 }}
                        >···</button>
                      )}
                    </div>
                    {isOwner && menuFolder === section.folder.id && (
                      <div style={{ padding: '6px 12px 8px', display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', background: 'rgba(255,255,255,0.05)', borderRadius: 8, margin: '0 4px 4px' }}>
                        {FOLDER_SHELF_COLORS.map(c => (
                          <div key={c} onClick={() => saveFolderColor(section.folder!, c)} title={c}
                            style={{
                              width: 20, height: 20, borderRadius: '50%', background: c, cursor: 'pointer', flexShrink: 0,
                              border: c === (section.folder!.color || FOLDER_SHELF_COLORS[0]) ? '2.5px solid white' : '2.5px solid rgba(255,255,255,0.2)',
                            }}
                          />
                        ))}
                        {/* Couleur personnalisée pour le dossier */}
                        <label title={t('binder_custom_color')} style={{ position: 'relative', width: 20, height: 20, flexShrink: 0, cursor: 'pointer' }}>
                          <div style={{
                            width: 20, height: 20, borderRadius: '50%',
                            background: 'conic-gradient(red 0%, yellow 17%, lime 33%, cyan 50%, blue 67%, magenta 83%, red 100%)',
                            border: !FOLDER_SHELF_COLORS.includes(section.folder!.color || '') ? '2.5px solid white' : '2.5px solid rgba(255,255,255,0.2)',
                          }} />
                          <input
                            type="color"
                            value={section.folder!.color || FOLDER_SHELF_COLORS[0]}
                            onChange={e => saveFolderColor(section.folder!, e.target.value)}
                            style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer', padding: 0, border: 'none' }}
                          />
                        </label>
                        <div style={{ width: 1, height: 14, background: 'rgba(255,255,255,0.2)', margin: '0 3px' }} />
                        <button onClick={() => setIconPickerFolder(section.folder!)}
                          style={{ background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: 5, padding: '3px 8px', cursor: 'pointer', fontSize: 11, color: 'white', fontWeight: 700 }}>
                          icône
                        </button>
                        <button onClick={() => renameFolder(section.folder!)}
                          style={{ background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: 5, padding: '3px 8px', cursor: 'pointer', fontSize: 11, color: 'white', fontWeight: 700 }}>
                          ✏️ Renommer
                        </button>
                        <button onClick={() => deleteFolder(section.folder!)}
                          style={{ background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 5, padding: '3px 8px', cursor: 'pointer', fontSize: 11, color: 'rgba(255,140,140,1)', fontWeight: 700 }}>
                          🗑️
                        </button>
                      </div>
                    )}
                  </div>
                ) : (folders.length > 0 || binders.some(b => b.folder_id === null)) ? (
                  /* Label de la bibliothèque racine */
                  <div style={{
                    borderRadius: '8px 8px 0 0', padding: '5px 10px',
                    background: 'rgba(255,255,255,0.07)',
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                    <span style={{ color: 'rgba(255,255,255,0.55)', fontSize: 11, fontWeight: 700 }}>{T('bibliothequePrincipale')}</span>
                  </div>
                ) : null}

                {collapsed ? (
                  <div style={{ padding: '8px 4px 12px' }}>
                    <button onClick={() => setOpenSecs(prev => ({ ...prev, [section.key]: true }))}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.25)', color: 'white', borderRadius: 12, padding: '14px 18px', cursor: 'pointer', fontWeight: 700, fontSize: 13, textAlign: 'left', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{T('afficherLesClasseurs', { v0: section.binderItems.length })}</span><span aria-hidden>▾</span>
                    </button>
                  </div>
                ) : rows.map((row, ri) => {
                  const isLastRow = ri === rows.length - 1
                  return (
                    <RevealRow key={ri}>
                    <div style={{ marginBottom: 4 }}>
                      <div style={{
                        display: 'flex', alignItems: 'flex-end', gap: 4, padding: '18px 6px 10px',
                        // Des qu'overflow-x n'est pas 'visible', la specif CSS force overflow-y a
                        // 'auto' aussi (impossible a eviter en ne fixant que overflow-x) -- la
                        // zone de clip est le bord de la PADDING box, donc 18px de marge en haut
                        // (> les 14px de soulevement au survol, voir N2) suffit a ce que rien ne
                        // soit jamais rogne, plutot que d'essayer de desactiver ce clip.
                        overflowX: 'auto', WebkitOverflowScrolling: 'touch', minHeight: 190,
                      }}>
                        {row.map(renderSpine)}
                        {/* N8 : section sans classeur -- silhouettes en pointillés plutôt qu'un vide */}
                        {row.length === 0 && [0, 1, 2].map(i => <div key={`ghost-${i}`} className="binder-ghost-spine">+</div>)}
                        {/* Bouton + à la fin de chaque ligne (si la ligne n'est pas complète ou si c'est la dernière) */}
                        {isOwner && (row.length < shelfRowSize || isLastRow) && renderAddBtn(section.folder?.id ?? null)}
                      </div>
                      <div className="binder-board-grain" style={{ height: 12, borderRadius: 2, boxShadow: '0 4px 10px rgba(0,0,0,0.5)', ['--board-c' as string]: section.folder ? shelfColor : '#0d1824' } as React.CSSProperties} />
                    </div>
                    </RevealRow>
                  )
                })}
                {section.binderItems.length > shownCount && (
                  <div style={{ textAlign: 'center', padding: '6px 0 10px' }}>
                    <button onClick={() => setShelfShown(prev => ({ ...prev, [section.key]: shownCount + SHELF_PAGE }))}
                      style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.3)', color: 'white', borderRadius: 20, padding: '7px 18px', cursor: 'pointer', fontWeight: 700, fontSize: 12 }}>
                      {T('afficherPlusDeClasseurs', { v0: section.binderItems.length - shownCount })}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {binders.length === 0 && !isOwner && (
          <p style={{ textAlign: 'center', color: 'var(--text3, #bbb)', padding: 40 }}>{T('aucunClasseurPourL')}</p>
        )}

        {/* Aperçu flottant de la tranche pendant la réorganisation */}
        {reorderDrag && createPortal(
          <div className="binder-reorder-ghost" style={{
            position: 'fixed', left: reorderDrag.x, top: reorderDrag.y, width: 40, height: 150,
            transform: 'translate(-50%, -50%) rotate(-3deg)', zIndex: 3000, pointerEvents: 'none',
            background: reorderDrag.binder.color || accent, borderRadius: '4px 4px 0 0',
            boxShadow: '0 12px 28px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 10,
          }}>
            <div style={{ flex: 1 }} />
            <div style={{ margin: '0 4px 10px', background: 'rgba(0,0,0,0.38)', borderRadius: 2, padding: '8px 2px', display: 'flex', justifyContent: 'center' }}>
              <span style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontSize: 9, fontWeight: 600, color: 'rgba(255,255,255,0.92)', whiteSpace: 'nowrap', letterSpacing: '0.06em' }}>{reorderDrag.binder.name}</span>
            </div>
          </div>,
          document.body
        )}

        {iconPickerFolder && (
          <FolderIconPicker
            onPick={(icon) => saveFolderIcon(iconPickerFolder, icon)}
            onClose={() => setIconPickerFolder(null)}
          />
        )}

        {undoBinderBanner && createPortal(
          <div style={{ position: 'fixed', bottom: 'var(--bottom-nav-h, 0px)', left: 0, right: 0, zIndex: 10000, display: 'flex', alignItems: 'center', gap: 14, background: '#1a1a1a', color: 'white', borderRadius: '12px 12px 0 0', padding: '12px 24px', fontSize: 13, fontWeight: 700, boxShadow: '0 -4px 24px rgba(0,0,0,0.35)' }}>
            <span style={{ flex: 1 }}>🗑️ {t('binder_deleted_toast').replace('{nom}', undoBinderBanner.nom)}</span>
            <button onClick={undoDeleteBinder}
              style={{ background: 'white', color: '#111', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 13, fontWeight: 800, cursor: 'pointer', flexShrink: 0 }}>
              {t('gallery_undo')}
            </button>
          </div>,
          document.body
        )}

        {binderForm}
      </div>
    )
  }

  // ── Vue classeur ouvert ──
  const flippingLeft = flip?.dir === 'prev'
  const flippingRight = flip?.dir === 'next'
  // Ombrage de la feuille qui tourne : nul à plat, max de profil (90°), nul retourné (180°)
  const shadowOpacity = flip ? Math.sin(Math.min(Math.abs(flip.angle), 180) * Math.PI / 180) * 0.7 : 0

  const wing = Math.max(10, Math.round(pageW * 0.05))
  const coverColor = selected.color || accent
  const coverW = Math.round(pageW * 1.12)
  const coverH = Math.round(pageH * 1.04)

  // Contenu de la couverture (réutilisé pour le classeur fermé et l'animation d'ouverture)
  const coverFace = (
    <div style={{ width: '100%', height: '100%', position: 'relative', background: coverColor }}>
      {selected.cover_img && <img loading="lazy" src={selected.cover_img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.06) 35%, rgba(0,0,0,0.5))' }} />
      <div style={{ position: 'absolute', top: 12, left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,0.8)', fontSize: 10, letterSpacing: '0.2em', fontWeight: 700 }}>MEMORABILIUS</div>
      <div style={{ position: 'absolute', left: 14, right: 14, bottom: '14%', textAlign: 'center' }}>
        <div style={{ display: 'inline-block', maxWidth: '90%', background: 'rgba(255,255,255,0.96)', color: '#111', borderRadius: 8, padding: pageW < 200 ? '8px 12px' : '12px 16px', boxShadow: '0 3px 12px rgba(0,0,0,0.35)' }}>
          <div style={{ fontWeight: 900, fontSize: pageW < 200 ? 15 : 19, lineHeight: 1.15, wordBreak: 'break-word', color: '#111' }}>{selected.name}</div>
          {selected.subtitle && <div style={{ fontSize: pageW < 200 ? 11 : 13, color: '#666', marginTop: 3 }}>{selected.subtitle}</div>}
        </div>
      </div>
      <PlasticSheen />
    </div>
  )

  // Intérieur de couverture (carton) : montré à gauche à l'ouverture (page 0) et
  // à droite après la dernière page, comme les 2e/3e de couverture d'un vrai classeur.
  const insideCoverFace = (side: 'left' | 'right') => (
    <div style={{
      width: pageW, height: pageH, boxSizing: 'border-box',
      background: `linear-gradient(${side === 'left' ? '135deg' : '225deg'}, ${coverColor}, rgba(0,0,0,0.45))`,
      borderRadius: side === 'left' ? '4px 2px 2px 4px' : '2px 4px 4px 2px',
      position: 'relative', overflow: 'hidden',
      boxShadow: 'inset 0 0 45px rgba(0,0,0,0.45)',
    }}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.22)', fontSize: 11, letterSpacing: '0.25em', fontWeight: 800, transform: 'rotate(-90deg)', whiteSpace: 'nowrap' }}>MEMORABILIUS</div>
      <PlasticSheen />
    </div>
  )

  // Rend un côté statique du feuillet à partir de l'index de feuillet `pi` (pair).
  // Page plastique si la face existe, sinon intérieur de couverture.
  const renderStaticSide = (pi: number, side: 'left' | 'right') => {
    const desc = side === 'left' ? leftFace(pi) : rightFace(pi)
    if (!desc) return <div style={{ zIndex: 2 }}>{insideCoverFace(side)}</div>
    return <div className={side === 'right' ? 'binder-page-corner-r' : 'binder-page-corner-l'} style={{ ...pageShellStyle(side), zIndex: 2 }}>{renderPocketGrid(desc.page, side, desc.face)}</div>
  }

  // Contenu d'une face du feuillet qui tourne (recto/dos selon le mode)
  const renderFlipFace = (desc: FaceDesc, side: 'left' | 'right') => {
    if (!desc) return <div style={{ visibility: 'hidden' }} />
    return renderPocketGrid(desc.page, side, desc.face)
  }

  // Ouvre le classeur : les pages sont affichées immédiatement en dessous, et la
  // couverture (posée sur la page de droite) pivote autour de la reliure pour
  // révéler la page 1, puis vient se poser en 2e de couverture à gauche.
  const openTheBinder = () => {
    if (isOpen || coverAnimating) return
    setPageIndex(0)
    setIsOpen(true)
    setCoverAnimating(true)
    setCoverAngle(0)
    requestAnimationFrame(() => requestAnimationFrame(() => setCoverAngle(-180)))
    setTimeout(() => { setCoverAnimating(false); setCoverAngle(0) }, 660)
  }

  const toggleFullscreen = () => {
    if (!binderFullscreen) {
      binderFullscreenRef.current = true
      setBinderFullscreen(true)
      document.documentElement.requestFullscreen?.().catch(() => {})
      if (isMobile) {
        try { (screen.orientation as any).lock('landscape').catch(() => {}) } catch {}
      }
    } else {
      binderFullscreenRef.current = false
      setBinderFullscreen(false)
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
      try { screen.orientation.unlock() } catch {}
    }
  }

  // Libelle d'un feuillet donne (pageIndex) -- factorise pour etre reutilise a
  // la fois pour l'affichage courant (pageLabel) et pour chaque option du
  // menu deroulant "Aller a la page" (pageOptions).
  const labelForIndex = (pi: number) => {
    if (!selected) return ''
    const l = leftFace(pi), r = rightFace(pi)
    if (isRings) {
      const parts: string[] = []
      if (l) parts.push(`${t('binder_sheet_prefix')} ${l.page}${t('binder_sheet_back_suffix')}`)
      if (r) parts.push(`${t('binder_sheet_prefix')} ${r.page}${t('binder_sheet_front_suffix')}`)
      return parts.join(' · ') || t('binder_cover_label')
    }
    return l && r ? `${t('binder_pages_prefix')} ${l.page}–${r.page}` : r ? `${t('binder_page_prefix')} ${r.page}` : l ? `${t('binder_page_prefix')} ${l.page}` : t('binder_cover_label')
  }

  const pageLabel = selected && isOpen ? `${labelForIndex(pageIndex)} / ${selected.page_count}` : ''

  // Toutes les positions de feuillet valides (0 = couverture, puis +2 a
  // chaque feuillet), pour peupler le menu deroulant de navigation.
  const pageOptions = (() => {
    if (!selected || !isOpen) return []
    const opts: { value: number; label: string }[] = [{ value: 0, label: labelForIndex(0) }]
    let p = 0
    while (isRings ? p / 2 + 1 <= selected.page_count : p + 2 <= selected.page_count) {
      p += 2
      opts.push({ value: p, label: labelForIndex(p) })
    }
    return opts
  })()

  const fsArrowStyle = (side: 'left' | 'right', enabled: boolean): React.CSSProperties => ({
    position: 'absolute',
    ...(side === 'left' ? { left: 8 } : { right: 8 }),
    top: '50%', transform: 'translateY(-50%)',
    zIndex: 10, width: 40, height: 64, borderRadius: 10,
    background: dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.09)',
    border: 'none',
    cursor: enabled ? 'pointer' : 'default',
    color: dark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.5)',
    fontSize: 28,
    opacity: enabled ? 1 : 0.15,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'opacity 0.15s',
  })

  // Cles pour "Exporter ce classeur" -- binder_slots.card_key vaut toujours card.f
  // (recto), y compris pour les cartes manuelles ou GalerieExport/restrictToKeys
  // attend id_manuelle||f (voir exportSelectionKeys dans GalerieClient) : on
  // reconstruit la bonne cle depuis exportCards plutot que d'utiliser card_key tel quel.
  const binderExportKeys = (() => {
    if (!exportCards || !selected) return new Set<string>()
    const slotImgs = new Set([...slots.values()].map(s => s.card_key))
    return new Set(exportCards.filter(c => slotImgs.has(c.f)).map(c => c.id_manuelle || c.f))
  })()

  const binderViewContent = (
    <div style={binderFullscreen ? {
      position: 'fixed', inset: 0, zIndex: 9500,
      background: dark ? '#1a1a1a' : '#efede8',
      display: 'flex', flexDirection: 'column',
      // La nav globale est masquee en plein ecran (voir 'binder-fullscreen-active'
      // dans globals.css) -- seule la zone de securite systeme (encoche/geste)
      // reste a degager ici, pas la hauteur de la nav elle-meme (qui n'est plus la).
      paddingBottom: isApp ? NAV_SAFE_AREA_BOTTOM : 0,
    } : {}}>

      {/* ── FULLSCREEN OVERLAY : nom + quitter flottants, sans barre ── */}
      {binderFullscreen && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
          display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', paddingTop: 'calc(10px + var(--safe-top))',
          pointerEvents: 'none',
        }}>
          <span style={{ color: dark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.45)', fontWeight: 700, fontSize: 13, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', pointerEvents: 'none' }}>
            {selected.name}
          </span>
          <button onClick={toggleFullscreen}
            style={{
              pointerEvents: 'auto',
              background: dark ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.55)',
              backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
              border: `1px solid ${dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)'}`,
              borderRadius: 7, padding: '4px 12px', cursor: 'pointer',
              color: dark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.55)', fontSize: 12, fontWeight: 600,
            }}>✕ Quitter</button>
        </div>
      )}

      {/* ── NORMAL HEADER ── */}
      {!binderFullscreen && (
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 6 : 10, flexWrap: isMobile ? 'nowrap' : 'wrap' }}>
          <button onClick={closeBinder} className="btn-main btn-secondary" style={{ padding: isMobile ? '10px 14px' : '8px 16px', fontSize: 13, flexShrink: 0 }}>
            ←{!isMobile && ` ${pendingCard ? t('binder_back_to_binders') : t('binder_back_to_library')}`}
          </button>
          <span style={{ fontWeight: 900, fontSize: isMobile ? 13 : 15, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, color: dark ? '#f0f0f0' : '#111' }}>{selected.name}</span>

          {/* Desktop : toutes les actions en ligne */}
          {!isMobile && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
              <button onClick={togglePageSound} title={pageSoundOn ? t('binder_sound_on_title') : t('binder_sound_off_title')}
                style={{ background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 16, lineHeight: 1, color: dark ? '#ccc' : '#555' }}>
                {pageSoundOn ? '🔈' : '🔇'}
              </button>
              <button onClick={toggleFullscreen} title={t('binder_fullscreen_title')}
                style={{ background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 16, lineHeight: 1, color: dark ? '#ccc' : '#555' }}>
                ⛶
              </button>
              {!pendingCard && <ShareButton url={`/galerie/${userId}?tab=library&binder=${selected.id}`} title={T('classeurSurMemorabilius', { v0: selected.name })} />}
              {!pendingCard && (
                <button onClick={() => setShowQr(true)} title={t('binder_qrcode')} style={{ background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 16, lineHeight: 1, color: dark ? '#ccc' : '#555' }}>
                  ▦
                </button>
              )}
              {!pendingCard && exportCards && binderExportKeys.size > 0 && (
                <button onClick={() => setShowExport(true)} title={t('binder_export')} style={{ background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 16, lineHeight: 1, color: dark ? '#ccc' : '#555' }}>
                  📤
                </button>
              )}
              {!pendingCard && (
                <button onClick={() => setShowComments(true)} style={{ background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: dark ? '#ccc' : '#666' }}>
                  💬 Commentaires{commentCount > 0 ? ` (${commentCount})` : ''}
                </button>
              )}
              {isOwner && !pendingCard && (
                <>
                  <div style={{ position: 'relative' }}>
                    <button onClick={() => setShowSortMenu(v => !v)} disabled={sorting || slots.size === 0}
                      style={{ background: 'none', border: 'none', color: accent, cursor: 'pointer', fontSize: 12, fontWeight: 700, opacity: sorting ? 0.5 : 1 }}>
                      {sorting ? '⏳ Tri…' : T('trier')}
                    </button>
                    {showSortMenu && (
                      <>
                        {/* overlay transparent pour fermer au tap sur mobile */}
                        <div style={{ position: 'fixed', inset: 0, zIndex: 199 }} onClick={() => setShowSortMenu(false)} />
                      <div onMouseLeave={() => !isMobile && setShowSortMenu(false)}
                        style={{ position: 'absolute', top: '100%', right: 0, zIndex: 200, background: dark ? '#1e1e1e' : 'white', border: `1px solid ${dark ? '#333' : '#e0e0e0'}`, borderRadius: 10, boxShadow: '0 6px 24px rgba(0,0,0,0.15)', minWidth: 190, padding: 6 }}>
                        {([
                          ['nom_asc',    T('nomAZ')],
                          ['nom_desc',   T('nomZA')],
                          ['equipe_asc', T('equipeAZ')],
                          ['annee_asc',  T('anneeAncienneEnPremier')],
                          ['annee_desc', T('anneeRecenteEnPremier')],
                          ['num_asc',    T('numerotation')],
                          ['num_desc',   T('numerotation2')],
                        ] as const).map(([key, label]) => (
                          <button key={key} onClick={() => sortBinder(key)}
                            style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '8px 12px', fontSize: 13, cursor: 'pointer', borderRadius: 6, color: dark ? '#e0e0e0' : '#222' }}
                            onMouseEnter={e => (e.currentTarget.style.background = dark ? '#2a2a2a' : '#f0f4ff')}
                            onMouseLeave={e => (e.currentTarget.style.background = 'none')}>{label}</button>
                        ))}
                      </div>
                      </>
                    )}
                  </div>
                  <button onClick={() => setMultiPicker(true)} style={{ background: 'none', border: 'none', color: accent, cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>{T('ajouterDesCartes')}</button>
                  <button onClick={() => openEditForm(selected)} style={{ background: 'none', border: 'none', color: accent, cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>{T('modifier')}</button>
                  <button onClick={() => deleteBinder(selected.id)} aria-label={T('supprimerLeClasseur')} style={{ background: 'none', border: 'none', color: '#e74c3c', cursor: 'pointer', fontSize: 12 }}>🗑️</button>
                </>
              )}
            </div>
          )}

          {/* Mobile : icônes compactes + menu ··· pour les actions owner.
              Labels visibles sous chaque icone (pas juste `title`, qui ne
              s'affiche jamais au toucher sur mobile -- signale illisible/
              incomprehensible autrement). */}
          {isMobile && !pendingCard && (
            // flex:'1 1 auto'+minWidth:0 permet a cette rangee de se retrecir dans le
            // parent nowrap au lieu de deborder tel quel (ce qui faisait scroller TOUTE
            // la page horizontalement -- signale en prod, "il faut aller vers la droite").
            // overflowX:'auto' fait defiler seulement cette rangee, en contenu.
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: '1 1 auto', minWidth: 0, overflowX: 'auto', WebkitOverflowScrolling: 'touch' as any }}>
              <button onClick={togglePageSound} title={pageSoundOn ? t('binder_sound_on_title') : t('binder_sound_off_title')} aria-label={pageSoundOn ? t('binder_sound_on_title') : t('binder_sound_off_title')}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 8px', cursor: 'pointer', fontSize: 16, lineHeight: 1, color: dark ? '#ccc' : '#555', flexShrink: 0 }}>
                {pageSoundOn ? '🔈' : '🔇'}
              </button>
              <button onClick={toggleFullscreen} title={binderFullscreen ? t('binder_exit_fullscreen_title') : t('binder_fullscreen_title')} aria-label={binderFullscreen ? t('binder_exit_fullscreen_title') : t('binder_fullscreen_title')}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 8px', cursor: 'pointer', fontSize: 16, lineHeight: 1, color: dark ? '#ccc' : '#555' }}>
                {binderFullscreen ? '⊡' : '⛶'}
                <span style={{ fontSize: 8, fontWeight: 700 }}>{t('binder_fullscreen_title')}</span>
              </button>
              <ShareButton url={`/galerie/${userId}?tab=library&binder=${selected.id}`} title={T('classeurSurMemorabilius', { v0: selected.name })} compact showLabel />
              <button onClick={() => setShowQr(true)} title={t('binder_qrcode')} aria-label={t('binder_qrcode')}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 8px', cursor: 'pointer', fontSize: 16, lineHeight: 1, color: dark ? '#ccc' : '#555' }}>
                ▦
                <span style={{ fontSize: 8, fontWeight: 700 }}>{t('binder_qrcode')}</span>
              </button>
              {exportCards && binderExportKeys.size > 0 && (
                <button onClick={() => setShowExport(true)} title={t('binder_export')} aria-label={t('binder_export')}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 8px', cursor: 'pointer', fontSize: 16, lineHeight: 1, color: dark ? '#ccc' : '#555' }}>
                  📤
                  <span style={{ fontSize: 8, fontWeight: 700 }}>{t('binder_export')}</span>
                </button>
              )}
              <button onClick={() => setShowComments(true)} title={t('binder_comments')} aria-label={t('binder_comments')}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 8px', cursor: 'pointer', fontSize: 16, color: dark ? '#ccc' : '#666', lineHeight: 1 }}>
                <span>💬{commentCount > 0 && <span style={{ fontSize: 11, fontWeight: 800, verticalAlign: 'middle' }}> {commentCount}</span>}</span>
                <span style={{ fontSize: 8, fontWeight: 700 }}>{t('binder_comments')}</span>
              </button>
              {isOwner && (
                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => {
                    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
                    setOwnerMenuUp(r.bottom > window.innerHeight * 0.55)
                    setOwnerMenuRect({ top: r.top, bottom: r.bottom, right: window.innerWidth - r.right })
                    setShowOwnerMenu(v => !v)
                  }}
                    title={t('binder_more_options')} aria-label={t('binder_more_options')}
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: showOwnerMenu ? (dark ? '#2a2a2a' : '#f0f0f0') : 'none', border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 16, color: dark ? '#ccc' : '#555', lineHeight: 1, fontWeight: 900 }}>
                    ···
                    <span style={{ fontSize: 8, fontWeight: 700 }}>{t('binder_more_options')}</span>
                  </button>
                  {showOwnerMenu && ownerMenuRect && createPortal(
                    <>
                      <div style={{ position: 'fixed', inset: 0, zIndex: 99998 }} onClick={() => setShowOwnerMenu(false)} />
                      {/* Portale sur document.body avec position fixed calculee depuis le
                          bouton, comme le reste des menus deroulants mobiles du site (voir
                          GalerieClient.tsx) -- une simple position:absolute ne suffisait pas :
                          la rangee d'actions (overflowX:auto juste au-dessus) et/ou la bottom
                          bar native (z-index tres eleve) le coupaient selon la position du
                          declencheur a l'ecran, rendant "Modifier le classeur"/"Supprimer"
                          invisibles (signale en prod). Le max-height est calcule depuis
                          l'espace REELLEMENT disponible (pas juste la hauteur d'ecran totale),
                          donc le menu ne peut plus jamais deborder, quelle que soit la position
                          du bouton -- juste scroller en interne si besoin. */}
                      <div style={{
                        position: 'fixed', zIndex: 99999,
                        ...(ownerMenuUp
                          ? { bottom: window.innerHeight - ownerMenuRect.top + 6, maxHeight: ownerMenuRect.top - 18 }
                          : { top: ownerMenuRect.bottom + 6, maxHeight: `calc(100vh - ${ownerMenuRect.bottom + 6}px - ${isApp ? NAV_TOTAL_HEIGHT_CSS : '0px'} - 12px)` }),
                        right: ownerMenuRect.right,
                        background: dark ? '#1e1e1e' : 'white', border: `1px solid ${dark ? '#333' : '#e8e8e8'}`, borderRadius: 14, boxShadow: '0 8px 32px rgba(0,0,0,0.18)', minWidth: 220, padding: 6,
                        overflowY: 'auto',
                      }}>
                        <div style={{ padding: '4px 14px 2px', fontSize: 10, fontWeight: 700, color: dark ? '#666' : '#bbb', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t('binder_sort_cards_header')}</div>
                        {sorting ? (
                          <div style={{ padding: '8px 14px', fontSize: 13, color: '#aaa' }}>{t('binder_sorting_progress')}</div>
                        ) : slots.size === 0 ? (
                          <div style={{ padding: '8px 14px', fontSize: 12, color: '#aaa' }}>{t('binder_empty_binder')}</div>
                        ) : (
                          ([
                            ['nom_asc',    t('binder_sort_name_az')],
                            ['nom_desc',   t('binder_sort_name_za')],
                            ['equipe_asc', t('binder_sort_team_az')],
                            ['annee_asc',  t('binder_sort_year_asc_short')],
                            ['annee_desc', t('binder_sort_year_desc_short')],
                            ['num_asc',    t('binder_sort_num_asc')],
                            ['num_desc',   t('binder_sort_num_desc')],
                          ] as const).map(([key, label]) => (
                            <button key={key} onClick={() => { sortBinder(key); setShowOwnerMenu(false) }}
                              style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '10px 14px', fontSize: 14, cursor: 'pointer', color: dark ? '#e0e0e0' : '#333', borderRadius: 8 }}>
                              ⇅ {label}
                            </button>
                          ))
                        )}
                        <div style={{ height: 1, background: dark ? '#333' : '#f0f0f0', margin: '4px 6px' }} />
                        <button onClick={() => { setMultiPicker(true); setShowOwnerMenu(false) }}
                          style={{ display: 'flex', width: '100%', textAlign: 'left', alignItems: 'center', gap: 10, background: 'none', border: 'none', padding: '12px 14px', fontSize: 14, cursor: 'pointer', color: dark ? '#e0e0e0' : '#333', fontWeight: 600, borderRadius: 8 }}>
                          {T('ajouterDesCartes')}
                        </button>
                        <button onClick={() => { openEditForm(selected); setShowOwnerMenu(false) }}
                          style={{ display: 'flex', width: '100%', textAlign: 'left', alignItems: 'center', gap: 10, background: 'none', border: 'none', padding: '12px 14px', fontSize: 14, cursor: 'pointer', color: dark ? '#e0e0e0' : '#333', fontWeight: 600, borderRadius: 8 }}>
                          {T('modifierLeClasseur')}
                        </button>
                        <div style={{ height: 1, background: dark ? '#333' : '#f0f0f0', margin: '4px 6px' }} />
                        <button onClick={() => { setShowOwnerMenu(false); deleteBinder(selected.id) }}
                          style={{ display: 'flex', width: '100%', textAlign: 'left', alignItems: 'center', gap: 10, background: 'none', border: 'none', padding: '12px 14px', fontSize: 14, cursor: 'pointer', color: '#e74c3c', fontWeight: 600, borderRadius: 8 }}>
                          {T('supprimer2')}
                        </button>
                      </div>
                    </>,
                    document.body
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      )}

      {!binderFullscreen && pendingCard && (
        <div style={{ background: '#f0f4ff', border: `1px solid ${accent}44`, borderRadius: 10, padding: '10px 14px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <img loading="lazy" src={pendingCard.img} alt="" style={{ width: 28, height: 40, objectFit: 'cover', borderRadius: 3 }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: '#333' }}>{T('cliqueUnePochetteVide', { v0: pendingCard.nom })}</span>
        </div>
      )}

      {/* Stage area — in fullscreen wraps with side arrows */}
      <div style={binderFullscreen ? { flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' } : {}}>
        {binderFullscreen && isOpen && (
          <button style={fsArrowStyle('left', canPrev)}
            onClick={() => { if (canPrev) clickFlip('prev') }} aria-label={t('binder_prev_page')}>‹</button>
        )}

        <div ref={stageRef} style={{ ...(binderFullscreen ? { width: '100%' } : {}), background: binderFullscreen ? 'transparent' : 'linear-gradient(180deg, #e9e7e2, #dedbd3)', borderRadius: binderFullscreen ? 0 : 16, padding: binderFullscreen ? '4px 8px' : '34px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: binderFullscreen ? 0 : coverH + 40, perspective: 1600 }}>
        {!isOpen ? (
          /* ── Classeur fermé : on voit la couverture (pivote à l'ouverture) ── */
          <div onClick={openTheBinder} title={t('binder_open')} style={{
            width: coverW, height: coverH, cursor: 'pointer', position: 'relative', display: 'flex',
            borderRadius: '6px 10px 10px 6px', overflow: 'hidden',
            boxShadow: '0 14px 30px rgba(0,0,0,0.3)',
            transformOrigin: 'left center', transformStyle: 'preserve-3d',
            transform: coverAnimating ? `rotateY(${coverAngle}deg)` : 'none',
            opacity: coverAnimating ? 0.9 : 1,
            transition: 'transform 0.5s cubic-bezier(0.4,0,0.2,1), opacity 0.5s',
          }}>
            {/* tranche/reliure à gauche */}
            <div style={{ width: 20, flexShrink: 0, background: `linear-gradient(90deg, rgba(0,0,0,0.35), ${coverColor})`, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', alignItems: 'center' }}>
              {[0, 1, 2].map(i => <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: 'rgba(255,255,255,0.5)' }} />)}
            </div>
            {/* plat de couverture */}
            <div style={{ flex: 1, position: 'relative' }}>{coverFace}</div>
          </div>
        ) : (
          /* ── Classeur ouvert : deux feuilles plastique + rabats de couverture ── */
          <div ref={openSpreadRef}
            onPointerDown={spreadPointerDown} onPointerMove={spreadPointerMove} onPointerUp={endSwipe} onPointerCancel={endSwipe}
            style={{ display: 'flex', position: 'relative', perspective: 2200, touchAction: 'none', filter: 'drop-shadow(0 14px 26px rgba(0,0,0,0.22))' }}>
            {/* rabats de couverture (le classeur ouvert à plat) */}
            <div style={{ position: 'absolute', left: -wing, top: -6, bottom: -6, width: wing + 8, background: `linear-gradient(90deg, ${coverColor}, rgba(0,0,0,0.25))`, borderRadius: '8px 0 0 8px', zIndex: 1 }} />
            <div style={{ position: 'absolute', left: 2 * pageW - 8, top: -6, bottom: -6, width: wing + 8, background: `linear-gradient(90deg, rgba(0,0,0,0.25), ${coverColor})`, borderRadius: '0 8px 8px 0', zIndex: 1 }} />

            {renderStaticSide(flippingLeft ? pageIndex - 2 : pageIndex, 'left')}
            {/* N35 : la page de droite se desolidarise tres legerement en eventail
                pendant que la couverture pivote au-dessus, au lieu de rester plate
                comme un simple decor -- gate sur coverAnimating uniquement (jamais
                vrai pendant un feuilletage normal, qui utilise `flip` a part). */}
            <div style={coverAnimating ? { transformStyle: 'preserve-3d', transformOrigin: 'left center', transform: `rotateY(${-coverAngle / 30}deg) translateZ(-2px)`, transition: 'transform 0.66s cubic-bezier(0.4,0,0.2,1)' } : undefined}>
              {renderStaticSide(flippingRight ? pageIndex + 2 : pageIndex, 'right')}
            </div>

            {/* creux central */}
            <div style={{ position: 'absolute', left: pageW - 3, top: 0, bottom: 0, width: 6, background: 'linear-gradient(90deg, rgba(0,0,0,0.14), transparent, rgba(0,0,0,0.14))', zIndex: 14, pointerEvents: 'none' }} />

            {/* Feuille qui tourne — deux faces, rotation continue 0 → ±180° */}
            {flip && (
              <div style={{
                position: 'absolute', top: 0,
                left: flip.dir === 'next' ? pageW : 0,
                width: pageW, height: pageH,
                transformStyle: 'preserve-3d',
                transformOrigin: flip.dir === 'next' ? 'left center' : 'right center',
                transform: `rotateY(${flip.angle}deg)`,
                transition: flip.anim ? `transform ${FLIP_MS}ms cubic-bezier(0.4,0,0.2,1)` : 'none',
                willChange: 'transform',
                zIndex: 30,
              }}>
                <div style={{ ...pageShellStyle(flip.dir === 'next' ? 'right' : 'left'), position: 'absolute', inset: 0, width: '100%', height: '100%', backfaceVisibility: 'hidden' }}>
                  {renderFlipFace(flip.dir === 'next' ? rightFace(pageIndex) : leftFace(pageIndex), flip.dir === 'next' ? 'right' : 'left')}
                  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'rgba(0,0,0,0.28)', opacity: shadowOpacity }} />
                </div>
                <div style={{ ...pageShellStyle(flip.dir === 'next' ? 'left' : 'right'), position: 'absolute', inset: 0, width: '100%', height: '100%', backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                  {renderFlipFace(flip.dir === 'next' ? leftFace(pageIndex + 2) : rightFace(pageIndex - 2), flip.dir === 'next' ? 'left' : 'right')}
                  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'rgba(0,0,0,0.28)', opacity: shadowOpacity }} />
                </div>
              </div>
            )}

            {/* Couverture qui s'ouvre : posée sur la page de droite, pivote autour de
                la reliure (centre) et se retourne en 2e de couverture à gauche. */}
            {coverAnimating && (
              // N41 : zoom cinematique bref (wrapper separe, l'enfant garde seul la
              // rotation pilotee par coverAngle -- combiner les deux transforms sur
              // le meme element ferait sauter l'animation de rotation).
              <div className="binder-cover-zoom" style={{ position: 'absolute', top: 0, left: pageW, width: pageW, height: pageH, transformStyle: 'preserve-3d' }}>
              <div style={{
                position: 'absolute', inset: 0,
                transformStyle: 'preserve-3d', transformOrigin: 'left center',
                transform: `rotateY(${coverAngle}deg)`,
                transition: 'transform 0.66s cubic-bezier(0.4,0,0.2,1)',
                zIndex: 40,
              }}>
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', overflow: 'hidden', borderRadius: '2px 6px 6px 2px', boxShadow: '0 10px 26px rgba(0,0,0,0.35)' }}>
                  {coverFace}
                </div>
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                  {insideCoverFace('left')}
                </div>
              </div>
              </div>
            )}
          </div>
        )}
      </div>

        {binderFullscreen && isOpen && (
          <button style={fsArrowStyle('right', canNext)}
            onClick={() => { if (canNext) clickFlip('next') }} aria-label={t('binder_next_page')}>›</button>
        )}
      </div>

      {/* ── FULLSCREEN bottom bar (flottant, sans hauteur dans le flex) ── */}
      {binderFullscreen && (
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16,
          padding: '8px 16px', paddingBottom: 'calc(8px + var(--safe-bottom))', pointerEvents: 'none',
        }}>
          {!isOpen ? (
            <button onClick={openTheBinder}
              style={{ pointerEvents: 'auto', background: dark ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.55)', border: `1px solid ${dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)'}`, borderRadius: 10, padding: '8px 20px', cursor: 'pointer', color: dark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.6)', fontSize: 13, fontWeight: 600, backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}>
              {T('ouvrirLeClasseur')}
            </button>
          ) : (
            /* Un seul fond commun (pilule) derriere libelle + boutons -- avant,
               chaque element flottait sans fond propre, se melangeant
               visuellement avec les cartes du classeur juste en dessous
               (signale par l'utilisateur : "le menu se met sur le classeur"). */
            <div style={{
              pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: 10,
              background: dark ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.65)',
              border: `1px solid ${dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)'}`,
              borderRadius: 12, padding: '6px 10px',
              backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
            }}>
              {canPrev && (
                <button onClick={goToFirstPage} disabled={!!flip} aria-label={t('binder_first_page')} title={t('binder_first_page')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: dark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.6)', fontSize: 13, fontWeight: 600, padding: '4px 2px' }}>
                  ⏮
                </button>
              )}
              {pageOptions.length > 2 ? (
                <select
                  value={pageIndex}
                  onChange={e => goToPage(Number(e.target.value))}
                  disabled={!!flip}
                  aria-label={t('binder_goto_page')}
                  title={t('binder_goto_page')}
                  style={{ background: 'none', border: 'none', color: dark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.65)', fontSize: 12, fontWeight: 600, letterSpacing: '0.04em', maxWidth: 140 }}>
                  {pageOptions.map(o => <option key={o.value} value={o.value} style={{ color: '#111' }}>{o.label} / {selected?.page_count}</option>)}
                </select>
              ) : (
                <span style={{ fontSize: 12, color: dark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.55)', letterSpacing: '0.04em' }}>{pageLabel}</span>
              )}
              {canNext && (
                <button onClick={goToLastPage} disabled={!!flip} aria-label={t('binder_last_page')} title={t('binder_last_page')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: dark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.6)', fontSize: 13, fontWeight: 600, padding: '4px 2px' }}>
                  ⏭
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── NORMAL bottom nav ── */}
      {!binderFullscreen && (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
        {!isOpen ? (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button onClick={openTheBinder} className="btn-main btn-primary" style={{ padding: '8px 18px', fontSize: 13 }}>{T('ouvrirLeClasseur2')}</button>
          </div>
        ) : (
          <>
            {/* Libelle sur sa propre ligne : en mode "rings" il peut contenir 2
                feuillets ("Feuille 1 (dos) · Feuille 2 (recto) / 81"), trop long
                pour partager une ligne avec les boutons sans un retour a la
                ligne imprevisible (constate sur mobile). */}
            <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text3, #999)' }}>{pageLabel}</div>
            {/* nowrap + scroll horizontal (jamais de retour a la ligne) : avec le
                bouton "premiere page" et le menu deroulant en plus, 5-6
                controles ne tiennent plus toujours sur une ligne en largeur
                mobile -- un wrap faisait flotter le bouton "suivant" seul sur
                sa propre ligne, hors de la barre (signale par l'utilisateur). */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'flex-start' : 'center', gap: isMobile ? 6 : 8, flexWrap: 'nowrap', overflowX: isMobile ? 'auto' : 'visible', WebkitOverflowScrolling: 'touch', padding: isMobile ? '2px 1px' : 0 }}>
              <button
                onClick={() => canPrev ? clickFlip('prev') : setIsOpen(false)}
                disabled={!!flip} className="btn-main btn-secondary"
                style={{ padding: isMobile ? '12px 14px' : '8px 14px', fontSize: 13, flexShrink: 0 }} aria-label={canPrev ? t('binder_prev_page') : t('binder_close')}>
                ←<span className="binder-nav-label"> {canPrev ? t('binder_prev_page') : t('binder_close')}</span>
              </button>
              {canPrev && (
                <button onClick={goToFirstPage} disabled={!!flip} className="btn-main btn-secondary"
                  style={{ padding: isMobile ? '12px 14px' : '8px 12px', fontSize: 13, flexShrink: 0 }} aria-label={t('binder_first_page')} title={t('binder_first_page')}>
                  ⏮
                </button>
              )}
              {pageOptions.length > 2 && (
                <select
                  value={pageIndex}
                  onChange={e => goToPage(Number(e.target.value))}
                  disabled={!!flip}
                  aria-label={t('binder_goto_page')}
                  title={t('binder_goto_page')}
                  style={{ padding: isMobile ? '10px 4px' : '7px 8px', fontSize: 12, borderRadius: 8, border: '1px solid var(--border, #ccc)', background: 'var(--card-bg, #fff)', color: 'var(--text, #111)', width: isMobile ? 90 : 160, flexShrink: 0 }}>
                  {pageOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              )}
              {canNext && (
                <button onClick={goToLastPage} disabled={!!flip} className="btn-main btn-secondary"
                  style={{ padding: isMobile ? '12px 14px' : '8px 12px', fontSize: 13, flexShrink: 0 }} aria-label={t('binder_last_page')} title={t('binder_last_page')}>
                  ⏭
                </button>
              )}
              <button onClick={() => clickFlip('next')} disabled={!canNext || !!flip} className="btn-main btn-primary"
                style={{ padding: isMobile ? '12px 18px' : '8px 14px', fontSize: 13, opacity: !canNext ? 0.4 : 1, flexShrink: 0 }} aria-label={t('binder_next_page')}>
                <span className="binder-nav-label">{t('binder_next_page')} </span>→
              </button>
            </div>
            {/* Outils du propriétaire sur leur propre ligne (avec retour à la ligne) : dans la barre de navigation
                ci-dessus, ils la faisaient déborder et masquaient « Page précédente » sur mobile. */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: isMobile ? 6 : 8, flexWrap: 'wrap', marginTop: 6 }}>
              {isOwner && (() => {
                const target = rightFace(pageIndex)
                if (!target) return null
                return (
                  <button onClick={() => insertPage(target.page)} disabled={!!flip || insertingPage} className="btn-main btn-secondary"
                    title={T('insererUnePageVide', { v0: target.page })}
                    style={{ padding: isMobile ? '12px 16px' : '8px 12px', fontSize: 12, flexShrink: 0 }} aria-label={T('insererUnePageVide2')}>
                    ⤵<span className="binder-nav-label"> {T('insererUnePageIci')}</span>
                  </button>
                )
              })()}
              {isOwner && selected && selected.page_count > 1 && (
                <button onClick={() => { const p = rightFace(pageIndex)?.page ?? leftFace(pageIndex)?.page ?? 1; setManagePage({ page: p, dest: p }) }}
                  disabled={!!flip || pageBusy} className="btn-main btn-secondary"
                  title={T('deplacerOuSupprimerUne')}
                  style={{ padding: isMobile ? '12px 16px' : '8px 12px', fontSize: 12, flexShrink: 0 }} aria-label={T('gererLesPages')}>
                  ↕<span className="binder-nav-label"> {T('deplacerSupprimerUnePage')}</span>
                </button>
              )}
              {isOwner && !canNext && (
                <button onClick={addPage} className="btn-main btn-secondary" style={{ padding: isMobile ? '12px 16px' : '8px 12px', fontSize: 12, flexShrink: 0 }} aria-label={t('binder_add_page')}>
                  +<span className="binder-nav-label"> {T('ajouterUnePage')}</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
      )}

      {managePage && selected && (() => {
        const count = selected.page_count
        const pages = Array.from({ length: count }, (_, i) => i + 1)
        const sel: React.CSSProperties = { padding: '9px 10px', fontSize: 14, borderRadius: 8, border: '1px solid var(--border, #ccc)', background: 'var(--card-bg, #fff)', color: 'var(--text, #111)' }
        const cardsOn = (k: number) => [...slots.values()].filter(s => s.page_number === k).length
        return (
          <div role="dialog" aria-modal="true" aria-label={T('gererLesPages')} onClick={() => !pageBusy && setManagePage(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 380, background: 'var(--bg2, #fff)', color: 'var(--text, #111)', border: '2px solid var(--border, #ccc)', borderRadius: 12, padding: 18, display: 'grid', gap: 14 }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{T('gererLesPages')}</div>
              <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>{T('pageConcernee')}
                <select value={managePage.page} onChange={e => setManagePage({ page: Number(e.target.value), dest: Number(e.target.value) })} style={sel}>
                  {pages.map(p => <option key={p} value={p}>Page {p} ({cardsOn(p)} carte{cardsOn(p) > 1 ? 's' : ''})</option>)}
                </select>
              </label>
              <div style={{ display: 'grid', gap: 8 }}>
                <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>{T('deplacerVersLaPosition')}
                  <select value={managePage.dest} onChange={e => setManagePage({ ...managePage, dest: Number(e.target.value) })} style={sel}>
                    {pages.map(p => <option key={p} value={p}>Page {p}</option>)}
                  </select>
                </label>
                <button className="btn-main btn-primary" disabled={pageBusy || managePage.dest === managePage.page}
                  onClick={() => movePage(managePage.page, managePage.dest)}>
                  {T('deplacerLaPageEn', { v0: managePage.page, v1: managePage.dest })}
                </button>
              </div>
              <button className="btn-main btn-secondary" disabled={pageBusy} onClick={() => deletePage(managePage.page)} style={{ color: '#ff6b6b' }}>
                {T('supprimerLaPage', { v0: managePage.page })}
              </button>
              <button className="btn-main btn-secondary" disabled={pageBusy} onClick={() => setManagePage(null)}>{T('fermer')}</button>
            </div>
          </div>
        )
      })()}

      {pickerTarget && (
        <CardPicker
          userId={userId}
          multi
          excludeKeys={new Set([...slots.values()].map(s => s.card_key))}
          onClose={() => setPickerTarget(null)}
          onSelectMany={cards => placeManyFrom(pickerTarget.page, pickerTarget.idx, cards)}
        />
      )}

      {multiPicker && (
        <CardPicker
          userId={userId}
          multi
          excludeKeys={new Set([...slots.values()].map(s => s.card_key))}
          onClose={() => setMultiPicker(false)}
          onSelectMany={async cards => { await placeMany(cards); setMultiPicker(false) }}
        />
      )}

      {viewerSlot && (
        <Viewer3D
          popup={{
            f: viewerSlot.img, b: viewerSlot.img, n: viewerSlot.nom || '', t: '', y: '',
            br: '', s: '', v: '', num: '', auto: false, rc: false, patch: false, g: 'Raw',
            is_horizontal: viewerSlot.is_horizontal,
          }}
          accent={accent}
          onClose={() => setViewerSlot(null)}
          getTags={() => null}
        />
      )}

      {showQr && selected && (
        <QrModal
          url={`/galerie/${userId}?tab=library&binder=${selected.id}`}
          title={`Classeur « ${selected.name} »`}
          onClose={() => setShowQr(false)}
        />
      )}

      {showComments && selected && (
        <CommentsModal
          title={`Classeur « ${selected.name} »`}
          onClose={() => { setShowComments(false); loadCommentCount(selected.id) }}
          galerieUserId={userId}
          binderId={selected.id}
          accent={accent}
          isOwner={isOwner}
          emptyLabel={t('binder_comments_empty')}
        />
      )}

      {showExport && selected && exportCards && (
        <GalerieExport
          cards={exportCards}
          profileName={profileName || ''}
          avatarUrl={avatarUrl || ''}
          accent={accent}
          lang={lang}
          cardValues={cardValues}
          isOwner={isOwner}
          restrictToKeys={binderExportKeys}
          open={showExport}
          onOpenChange={setShowExport}
          hideTrigger
        />
      )}

      {/* Aperçu de la carte pendant le glisser-déplacer, collé au pointeur */}
      {cardDrag && createPortal(
        <div style={{
          position: 'fixed', left: cardDrag.x, top: cardDrag.y, width: 84, aspectRatio: '2.5/3.5',
          transform: 'translate(-50%, -50%) rotate(-4deg)', zIndex: 3000, pointerEvents: 'none',
          boxShadow: '0 18px 36px rgba(0,0,0,0.5)', overflow: 'hidden', borderRadius: 0,
        }}>
          <img loading="lazy" src={cardDrag.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>,
        document.body
      )}

      {/* Pendant le déplacement : une pastille par page, pour déposer la carte sur une autre page sans la feuilleter */}
      {cardDrag && selected && createPortal(
        <div role="group" aria-label={T('deposerSurUnePage')} style={{ position: 'fixed', top: 10, left: '50%', transform: 'translateX(-50%)', zIndex: 3001, maxWidth: '94vw', display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(6,18,46,0.94)', border: '3px solid #fff', padding: '8px 10px', overflowX: 'auto' }}>
          <span style={{ color: '#fff', font: '800 11px system-ui', letterSpacing: '.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{T('deposerSurLaPage')}</span>
          {Array.from({ length: selected.page_count }, (_, i) => i + 1).map(n => {
            const on = !!dropTarget && 'chip' in dropTarget && dropTarget.chip === n
            const here = cardDragRef.current?.page === n
            return (
              <span key={n} data-dropchip data-page={n} style={{ minWidth: 34, height: 34, display: 'grid', placeItems: 'center', font: '800 13px system-ui', border: '2px solid', borderColor: on ? '#5b8def' : here ? 'rgba(255,255,255,.3)' : '#fff', background: on ? '#5b8def' : 'transparent', color: here && !on ? 'rgba(255,255,255,.4)' : '#fff', flex: 'none' }}>{n}</span>
            )
          })}
        </div>,
        document.body
      )}

      {binderForm}
    </div>
  )

  return typeof document !== 'undefined' && binderFullscreen
    ? createPortal(binderViewContent, document.body)
    : binderViewContent
}
