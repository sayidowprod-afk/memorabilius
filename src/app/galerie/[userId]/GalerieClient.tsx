'use client'
// Description de profil : au-delà de 4 lignes elle est repliée (« Voir plus »), sinon une longue description étire tout l'en-tête de la galerie
function BioText({ text, dark }: { text: string; dark: boolean }) {
  const T = useT()
  const [open, setOpen] = useState(false)
  const [over, setOver] = useState(false)
  const ref = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return
    const check = () => { if (!open) setOver(el.scrollHeight > el.clientHeight + 2) }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [text, open])
  const col = dark ? '#aaa' : '#555'
  return (
    <div style={{ margin: '0 0 10px', maxWidth: 400 }}>
      <p ref={ref} style={{ fontSize: 13, color: col, margin: 0, lineHeight: 1.5, whiteSpace: 'pre-wrap', ...(open ? {} : { display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' }) }}>{text}</p>
      {(over || open) && <button type="button" onClick={() => setOpen(o => !o)} style={{ background: 'none', border: 'none', padding: '3px 0 0', color: 'inherit', fontSize: 12, fontWeight: 800, textDecoration: 'underline', cursor: 'pointer', opacity: .85 }}>{open ? T('voirMoins') : T('voirPlus')}</button>}
    </div>
  )
}

function numHint(min: number | null, max: number | null): string {
  if (min != null && max != null) return min === max ? `/${min}` : `/${min} ${translate(['à', 'to', 'bis', 'a', 'a'], currentLang())} /${max}`
  if (max != null) return `≤ /${max}`
  if (min != null) return `≥ /${min}`
  return ''
}
import { PROFILE_COLUMNS } from '@/lib/profileColumns'
import LikeFace from '@/components/LikeFace'
import ConfirmDeleteCard from '@/components/ConfirmDeleteCard'
import SelectionHand from '@/components/SelectionHand'
import NameCleanup from '@/components/NameCleanup'
import MesRainbows from '@/components/MesRainbows'
import { numTier, numShort, TAG_BASE, mix } from '@/lib/cardTags'
import { getTeamByName } from '@/lib/sportsTeams'
import { teamInfo } from '@/lib/teamColors'
import { nationalTeam, raceTeam, flagUrl } from '@/lib/nationalTeams'
import { historicLogo } from '@/lib/historicLogos'
import { toast } from '@/lib/toast'
import { Fragment, useEffect, useLayoutEffect, useState, useRef, useMemo, useCallback, startTransition } from 'react'
import { updateGalleryWidget } from '@/lib/widgetBridge'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import dynamic from 'next/dynamic'
import NextImage from 'next/image'
import OnlineIndicator from '@/components/OnlineIndicator'
import FollowButton from '@/components/FollowButton'
import ReportButton from '@/components/ReportButton'
import FollowCounts from '@/components/FollowCounts'
import ProfileMiniBar from '@/components/ProfileMiniBar'
import LevelBadge from '@/components/LevelBadge'
import { InstagramIcon, XIcon, DiscordIcon } from '@/components/SocialIcons'
// Charge en dynamic import : n'est ouvert que par un clic rare sur "partager
// ma carte de visite" -- inutile de l'inclure dans le bundle initial de la
// page la plus visitee du site (24k vues/jour).
const CollectorCard = dynamic(() => import('@/components/CollectorCard'), { ssr: false })
import { hapticTap } from '@/lib/haptics'
import { saveOrShareFile } from '@/lib/saveOrShare'
import { useIsNative, useIsAppUI } from '@/lib/useIsNative'
import { NAV_TOTAL_HEIGHT_CSS } from '@/lib/nativeLayout'
import { getCsvCardSharePath } from '@/lib/csvCardShortLink'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { fireConfetti } from '@/components/Confetti'
import { useFlashOnChange } from '@/lib/useFlashOnChange'
import { useCountUp } from '@/lib/useCountUp'
import { useScrollReveal } from '@/lib/useScrollReveal'
import CardTagBadges, { TAG_COLORS } from '@/components/CardTagBadges'
import AtoutsStrip from '@/components/AtoutsStrip'
import ModalCloseButton from '@/components/ModalCloseButton'
import EmptyState from '@/components/EmptyState'
import { currentLocale } from '@/lib/uiLocale'
const CommentsModal = dynamic(() => import('@/components/CommentsModal'), { ssr: false })
const GalerieExport = dynamic(() => import('@/components/GalerieExport'), { ssr: false })
const CollectionStats = dynamic(() => import('@/components/CollectionStats'), { ssr: false })
const PublicWishlist = dynamic(() => import('@/components/PublicWishlist'), { ssr: false })
const GalerieComments = dynamic(() => import('@/components/GalerieComments'), { ssr: false })
const TradeModal = dynamic(() => import('@/components/TradeModal'), { ssr: false })
const LotBar = dynamic(() => import('@/components/LotBar'), { ssr: false })
import LotButton from '@/components/LotButton'
const LikedCards = dynamic(() => import('@/components/LikedCards'), { ssr: false })
const BinderLibrary = dynamic(() => import('@/components/BinderLibrary'), { ssr: false })
const MesPCTab = dynamic(() => import('@/components/MesPCTab'), { ssr: false })
// Fenêtres rarement ouvertes (personnalisation, liste d'abonnés) : chargées à la demande
// BadgeBox reste en import normal : il est dans la page, le charger plus tard fait sauter la mise en page
import BadgeBox from '@/components/BadgeBox'
import FirstMemberBadge from '@/components/FirstMemberBadge'
import { isGalleryFrame, isGalleryCardBg, type GalleryFrameId, type GalleryCardBgId } from '@/lib/galleryFrames'
const GalleryCustomizer = dynamic(() => import('@/components/GalleryCustomizer'), { ssr: false })
const FollowListModal = dynamic(() => import('@/components/FollowListModal'), { ssr: false })
import {
  DndContext, closestCenter, PointerSensor, TouchSensor,
  useSensor, useSensors, type DragEndEvent
} from '@dnd-kit/core'
import { SortableContext, useSortable, rectSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

const Viewer3D = dynamic(() => import('@/components/Viewer3D'), { ssr: false })
const Defile = dynamic(() => import('@/components/Defile'), { ssr: false })
const ExportStudio = dynamic(() => import('@/components/ExportStudio'), { ssr: false })
const YearRecap = dynamic(() => import('@/components/YearRecap'), { ssr: false })
// Prechargement du viewer en tache de fond : son code ne se telecharge sinon qu'au
// premier clic sur une carte, donc jamais disponible hors ligne si on n'en a pas
// ouvert une avant (le service worker le met en cache des qu'il est charge).
if (typeof window !== 'undefined') setTimeout(() => { import('@/components/Viewer3D').catch(() => {}) }, 4000)
import { useLang } from '@/lib/LangContext'
import { useTheme } from '@/lib/ThemeContext'
import { isGalleryTheme, isLightTheme, favoriteTeamColors, teamBackground, type GalleryThemeId } from '@/lib/galleryThemes'
import { ballStyle } from '@/lib/ballThemes'
import CardGrowEffect from '@/components/CardGrowEffect'
import ModalShell from '@/components/ModalShell'
import { useAuth } from '@/lib/AuthContext'
import { getTeamById, SPORT_LABELS, Sport, inferSportFromTeamName } from '@/lib/sportsTeams'
import { parseNaturalQuery } from '@/lib/parseNaturalQuery'
import TcgSetProgress from '@/components/TcgSetProgress'
import PriceTag from '@/components/PriceTag'
import { cardDisplayRatio, isHorizontalFormat, getFormat } from '@/lib/cardFormats'
import TeamBadge from '@/components/TeamBadge'
import TradeReputation from '@/components/TradeReputation'
import { addRecentCard } from '@/lib/recentCards'
import { saveScroll, readScroll, clearScroll, arrivedByBack, scrollToWhenReady } from '@/lib/scrollMemory'
import { galleryMemGet, galleryMemSet } from '@/lib/galleryMem'
import { rememberOwnGallery } from '@/lib/ownGallery'
import { teamList, hasTeam } from '@/lib/cardTeams'
import { TCG_GAMES, getTcgGame, isTcg } from '@/lib/tcgGames'
import JumpBar from '@/components/JumpBar'
import PcBobbles from '@/components/PcBobbles'
import { makeUseT, translate } from '@/lib/i18nFeature'
import { currentLang } from '@/lib/uiLocale'

const useT = makeUseT({
  rechercheComplete: ['Recherche dans toutes les cartes…', 'Searching all the cards…', 'Suche in allen Karten…', 'Buscando en todas las cartas…', 'Ricerca in tutte le carte…'],
  premierMembre: ['Premier membre', 'First member', 'Erstes Mitglied', 'Primer miembro', 'Primo membro'],
  premierMembreInfo: ['Premier utilisateur de Memorabilius', 'The very first Memorabilius user', 'Allererster Memorabilius-Nutzer', 'El primer usuario de Memorabilius', 'Il primissimo utente di Memorabilius'],
  v2NCards: ['{n} cartes', '{n} cards', '{n} Karten', '{n} cartas', '{n} carte'],
  v2Team: ['Équipe n°1', 'Top team', 'Top-Team', 'Equipo n.º 1', 'Squadra n. 1'],
  v2Player: ['Joueur n°1', 'Top player', 'Top-Spieler', 'Jugador n.º 1', 'Giocatore n. 1'],
  v2Rank: ['Classement', 'Ranking', 'Rang', 'Clasificación', 'Classifica'],
  v2Since: ['Membre depuis', 'Member since', 'Mitglied seit', 'Miembro desde', 'Membro da'],
  v2Week: ['cette semaine', 'this week', 'diese Woche', 'esta semana', 'questa settimana'],
  pcTop: ['Top {n} % des collectionneurs', 'Top {n}% of collectors', 'Top {n} % der Sammler', 'Top {n} % de los coleccionistas', 'Top {n}% dei collezionisti'],
  pcSince: ['Membre depuis {d}', 'Member since {d}', 'Mitglied seit {d}', 'Miembro desde {d}', 'Membro da {d}'],
  pcPcs: ['{n} PC suivis', '{n} PCs followed', '{n} PCs verfolgt', '{n} PC seguidas', '{n} PC seguite'],
  pcGrail: ['{n} pièces au Grail Wall', '{n} pieces on the Grail Wall', '{n} Stücke an der Grail Wall', '{n} piezas en el Grail Wall', '{n} pezzi nel Grail Wall'],
  pcTeams: ['{n} équipes différentes', '{n} different teams', '{n} verschiedene Teams', '{n} equipos distintos', '{n} squadre diverse'],
  pcBrand: ['Marque favorite', 'Favourite brand', 'Lieblingsmarke', 'Marca favorita', 'Marchio preferito'],
  pcYear: ['Année la plus fournie', 'Biggest year', 'Stärkstes Jahr', 'Año con más cartas', 'Anno più ricco'],
  pcOldest: ['Plus ancienne carte', 'Oldest card', 'Älteste Karte', 'Carta más antigua', 'Carta più antica'],
  pcLowNum: ['Numérotées /25 ou moins', 'Numbered /25 or less', 'Nummeriert /25 oder weniger', 'Numeradas /25 o menos', 'Numerate /25 o meno'],
  pcSpecialty: ['Spécialité', 'Specialty', 'Spezialgebiet', 'Especialidad', 'Specialità'],
  pcShare: ['{n} % de ses cartes', '{n}% of their cards', '{n} % seiner Karten', '{n} % de sus cartas', '{n}% delle sue carte'],
  pcBest: ['Plus belle pièce', 'Finest piece', 'Schönstes Stück', 'Mejor pieza', 'Pezzo migliore'],
  pcValue: ['Estimée {v} €', 'Estimated {v} €', 'Geschätzt {v} €', 'Estimada {v} €', 'Stimata {v} €'],
  doneLbl: ['✓ Terminé', '✓ Done', '✓ Fertig', '✓ Listo', '✓ Fatto'],
  selCardsOne: ['{n} carte sélectionnée', '{n} card selected', '{n} Karte ausgewählt', '{n} carta seleccionada', '{n} carta selezionata'],
  selCardsMany: ['{n} cartes sélectionnées', '{n} cards selected', '{n} Karten ausgewählt', '{n} cartas seleccionadas', '{n} carte selezionate'],
  download: ['Télécharger', 'Download', 'Herunterladen', 'Descargar', 'Scarica'],
  todoOne: ['{n} carte à compléter', '{n} card to complete', '{n} Karte zu ergänzen', '{n} carta por completar', '{n} carta da completare'],
  todoMany: ['{n} cartes à compléter', '{n} cards to complete', '{n} Karten zu ergänzen', '{n} cartas por completar', '{n} carte da completare'],
  tradeSent: ['🔄 Offre d’échange envoyée !', '🔄 Trade offer sent!', '🔄 Tauschangebot gesendet!', '🔄 ¡Oferta de intercambio enviada!', '🔄 Offerta di scambio inviata!'],
  selN1: ['▦ {n} carte sélectionnée', '▦ {n} card selected', '▦ {n} Karte ausgewählt', '▦ {n} carta seleccionada', '▦ {n} carta selezionata'],
  selN: ['▦ {n} cartes sélectionnées', '▦ {n} cards selected', '▦ {n} Karten ausgewählt', '▦ {n} cartas seleccionadas', '▦ {n} carte selezionate'],
  voirMoins: ['Voir moins', 'See less', 'Weniger anzeigen', 'Ver menos', 'Mostra meno'],
  voirPlus: ['Voir plus', 'See more', 'Mehr anzeigen', 'Ver más', 'Mostra altro'],
  numerotee: ['numérotée', 'numbered', 'nummeriert', 'numerada', 'numerata'],
  erreurLorsDeLa: ['Erreur lors de la suppression : ', 'Error while deleting: ', 'Fehler beim Löschen: ', 'Error al eliminar: ', 'Errore durante l’eliminazione: '],
  erreurLorsDeL: ['Erreur lors de l\'ajout à la collection : ', 'Error while adding to the collection: ', 'Fehler beim Hinzufügen zur Sammlung: ', 'Error al añadir a la colección: ', 'Errore durante l’aggiunta alla collezione: '],
  aucuneCarteModifiableSelectionnee: ['Aucune carte modifiable sélectionnée (cartes CSV non supportées)', 'No editable card selected (CSV cards not supported)', 'Keine bearbeitbare Karte ausgewählt (CSV-Karten werden nicht unterstützt)', 'Ninguna carta editable seleccionada (cartas CSV no admitidas)', 'Nessuna carta modificabile selezionata (carte CSV non supportate)'],
  lienCopie: ['Lien copié.', 'Link copied.', 'Link kopiert.', 'Enlace copiado.', 'Link copiato.'],
  modifierCetteCollection: ['Modifier cette collection', 'Edit this collection', 'Diese Sammlung bearbeiten', 'Editar esta colección', 'Modifica questa collezione'],
  degrades: ['Dégradés', 'Gradients', 'Verläufe', 'Degradados', 'Sfumature'],
  themesEquipe: ['Thèmes équipe', 'Team themes', 'Team-Themes', 'Temas de equipos', 'Temi squadra'],
  aucunePrincipale: ['— Aucune (principale) —', '— None (main) —', '— Keine (Haupt) —', '— Ninguna (principal) —', '— Nessuna (principale) —'],
  dans: ['↳ dans « {v0} »', '↳ in “{v0}”', '↳ in „{v0}“', '↳ en «{v0}»', '↳ in «{v0}»'],
  supprimerLesCartesNe: ['Supprimer "{v0}" ? Les cartes ne seront pas supprimées.', 'Delete “{v0}”? The cards will not be deleted.', '„{v0}“ löschen? Die Karten werden nicht gelöscht.', '¿Eliminar «{v0}»? Las cartas no se eliminarán.', 'Eliminare «{v0}»? Le carte non verranno eliminate.'],
  confirmer: ['Confirmer', 'Confirm', 'Bestätigen', 'Confirmar', 'Conferma'],
  annuler: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
  supprimerCetteCollection: ['🗑 Supprimer cette collection', '🗑 Delete this collection', '🗑 Diese Sammlung löschen', '🗑 Eliminar esta colección', '🗑 Elimina questa collezione'],
  enregistrementImpossibleReessaie: ['Enregistrement impossible. Réessaie.', 'Could not save. Try again.', 'Speichern nicht möglich. Versuche es erneut.', 'No se pudo guardar. Inténtalo de nuevo.', 'Salvataggio non riuscito. Riprova.'],
  galerieEnregistree: ['Galerie enregistrée.', 'Gallery saved.', 'Galerie gespeichert.', 'Galería guardada.', 'Galleria salvata.'],
  couleurEtEquipesEnregistrees: ['Couleur et équipes enregistrées, mais pas le fond (la migration du thème est-elle passée ?).', 'Color and teams saved, but not the background (did the theme migration run?).', 'Farbe und Teams gespeichert, aber nicht der Hintergrund (wurde die Theme-Migration ausgeführt?).', 'Color y equipos guardados, pero no el fondo (¿se ejecutó la migración del tema?).', 'Colore e squadre salvati, ma non lo sfondo (la migrazione del tema è stata eseguita?).'],
  voirLaCarte: ['👁 Voir la carte', '👁 View the card', '👁 Karte ansehen', '👁 Ver la carta', '👁 Vedi la carta'],
  partager: ['🔗 Partager', '🔗 Share', '🔗 Teilen', '🔗 Compartir', '🔗 Condividi'],
  modifier: ['✏️ Modifier', '✏️ Edit', '✏️ Bearbeiten', '✏️ Modificar', '✏️ Modifica'],
  supprimerAnnulable: ['🗑️ Supprimer (annulable)', '🗑️ Delete (can be undone)', '🗑️ Löschen (rückgängig machbar)', '🗑️ Eliminar (se puede deshacer)', '🗑️ Elimina (annullabile)'],
  horsLigneAffichageDe: ['📡 Hors ligne — affichage de la dernière version de ta galerie enregistrée sur cet appareil.', '📡 Offline — showing the last version of your gallery saved on this device.', '📡 Offline – zeigt die zuletzt auf diesem Gerät gespeicherte Version deiner Galerie.', '📡 Sin conexión: se muestra la última versión de tu galería guardada en este dispositivo.', '📡 Offline: viene mostrata l’ultima versione della tua galleria salvata su questo dispositivo.'],
  voirCeQueVous: ['Voir ce que vous avez en commun et ce qui peut s’échanger', 'See what you have in common and what can be traded', 'Sieh, was ihr gemeinsam habt und was getauscht werden kann', 'Mira lo que tenéis en común y lo que se puede intercambiar', 'Vedi cosa avete in comune e cosa si può scambiare'],
  galerieDe: ['Galerie de {v0}', '{v0}’s gallery', 'Galerie von {v0}', 'Galería de {v0}', 'Galleria di {v0}'],
  deselectionner: ['☐ Désélectionner', '☐ Deselect', '☐ Auswahl aufheben', '☐ Deseleccionar', '☐ Deseleziona'],
  toutSelectionner: ['☑ Tout sélectionner', '☑ Select all', '☑ Alle auswählen', '☑ Seleccionar todo', '☑ Seleziona tutto'],
  partager2: ['↗ Partager {v0}', '↗ Share {v0}', '↗ {v0} teilen', '↗ Compartir {v0}', '↗ Condividi {v0}'],
  lienEtCarteCollectionneur: ['Lien et carte collectionneur', 'Link and collector card', 'Link und Sammlerkarte', 'Enlace y tarjeta de coleccionista', 'Link e carta del collezionista'],
  auHasard: ['Au hasard', 'Random', 'Zufällig', 'Al azar', 'A caso'],
  bulkSell: ['🏷️ Mettre en vente', '🏷️ Put up for sale', '🏷️ Zum Verkauf anbieten', '🏷️ Poner a la venta', '🏷️ Metti in vendita'],
  bulkUnsell: ['Retirer de la vente', 'Remove from sale', 'Aus dem Verkauf nehmen', 'Retirar de la venta', 'Rimuovi dalla vendita'],
  bulkSellDone: ['{v0} carte(s) mise(s) en vente. Tu peux ajouter les prix en « Modifier en groupe ».', '{v0} card(s) put up for sale. You can add prices with “Edit in bulk”.', '{v0} Karte(n) zum Verkauf angeboten. Preise kannst du über „Gruppenbearbeitung“ ergänzen.', '{v0} carta(s) puesta(s) a la venta. Puedes añadir los precios con «Editar en grupo».', '{v0} carta/e messa/e in vendita. Puoi aggiungere i prezzi con «Modifica in gruppo».'],
  bulkUnsellDone: ['{v0} carte(s) retirée(s) de la vente', '{v0} card(s) removed from sale', '{v0} Karte(n) aus dem Verkauf genommen', '{v0} carta(s) retirada(s) de la venta', '{v0} carta/e rimossa/e dalla vendita'],
  exportAssuranceDonnees: ['📸 Exporter', '📸 Export', '📸 Exportieren', '📸 Exportar', '📸 Esporta'],
  exportImageEtVideos: ['🎬 Export image et vidéos', '🎬 Image and video export', '🎬 Bild- und Videoexport', '🎬 Exportar imagen y vídeos', '🎬 Esportazione immagini e video'],
  monAnneeEnCartes: ['📅 Mon année en cartes', '📅 My year in cards', '📅 Mein Kartenjahr', '📅 Mi año en cartas', '📅 Il mio anno in carte'],
  choisirLeThemeDe: ['Choisir le thème de ma galerie', 'Choose my gallery theme', 'Thema meiner Galerie wählen', 'Elegir el tema de mi galería', 'Scegli il tema della mia galleria'],
  themeDeLaGalerie: ['Thème de la galerie', 'Gallery theme', 'Galerie-Thema', 'Tema de la galería', 'Tema della galleria'],
  confirmerLaSuppression: ['Confirmer la suppression', 'Confirm deletion', 'Löschen bestätigen', 'Confirmar la eliminación', 'Conferma l’eliminazione'],
  cartePrecedente: ['Carte précédente', 'Previous card', 'Vorherige Karte', 'Carta anterior', 'Carta precedente'],
  carteSuivante: ['Carte suivante', 'Next card', 'Nächste Karte', 'Carta siguiente', 'Carta successiva'],
  tonAnneeEnCartes: ['Ton année en cartes est prête', 'Your year in cards is ready', 'Dein Kartenjahr ist fertig', 'Tu año en cartas está listo', 'Il tuo anno in carte è pronto'],
  uneVideoDe16: ['Une vidéo de 16 secondes avec tes chiffres de {v0}. Disponible en décembre seulement.', 'A 16-second video with your {v0} figures. Available in December only.', 'Ein 16-Sekunden-Video mit deinen Zahlen für {v0}. Nur im Dezember verfügbar.', 'Un vídeo de 16 segundos con tus cifras de {v0}. Disponible solo en diciembre.', 'Un video di 16 secondi con i tuoi numeri del {v0}. Disponibile solo a dicembre.'],
  voir: ['Voir →', 'See →', 'Ansehen →', 'Ver →', 'Vedi →'],
  sauvegarderCetOrdreEt: ['Sauvegarder cet ordre et activer le drag & drop', 'Save this order and enable drag & drop', 'Diese Reihenfolge speichern und Drag & Drop aktivieren', 'Guardar este orden y activar el arrastrar y soltar', 'Salva questo ordine e attiva il drag & drop'],
  ajouterA: ['🏷 Ajouter à…', '🏷 Add to…', '🏷 Hinzufügen zu…', '🏷 Añadir a…', '🏷 Aggiungi a…'],
  creerUneNouvelle: ['✚ Créer une nouvelle…', '✚ Create a new one…', '✚ Neue erstellen…', '✚ Crear una nueva…', '✚ Crea una nuova…'],
  retirerDe: ['🗑 Retirer de…', '🗑 Remove from…', '🗑 Entfernen aus…', '🗑 Quitar de…', '🗑 Rimuovi da…'],
  toutesLesCollections: ['— Toutes les collections —', '— All collections —', '— Alle Sammlungen —', '— Todas las colecciones —', '— Tutte le collezioni —'],
  supprimerDefinitivement: ['Supprimer définitivement ?', 'Delete permanently?', 'Endgültig löschen?', '¿Eliminar definitivamente?', 'Eliminare definitivamente?'],
  confirmerLaSuppressionGroupee: ['Confirmer la suppression groupée', 'Confirm bulk deletion', 'Sammellöschung bestätigen', 'Confirmar la eliminación en grupo', 'Conferma l’eliminazione multipla'],
  confirmer2: ['✓ Confirmer', '✓ Confirm', '✓ Bestätigen', '✓ Confirmar', '✓ Conferma'],
  annulerLaSuppressionGroupee: ['Annuler la suppression groupée', 'Cancel bulk deletion', 'Sammellöschung abbrechen', 'Cancelar la eliminación en grupo', 'Annulla l’eliminazione multipla'],
  supprimerLesCartesSelectionnees: ['Supprimer les cartes sélectionnées', 'Delete the selected cards', 'Ausgewählte Karten löschen', 'Eliminar las cartas seleccionadas', 'Elimina le carte selezionate'],
  supprimer: ['🗑 Supprimer', '🗑 Delete', '🗑 Löschen', '🗑 Eliminar', '🗑 Elimina'],
  deselectionner2: ['✕ Désélectionner', '✕ Deselect', '✕ Auswahl aufheben', '✕ Deseleccionar', '✕ Deseleziona'],
  cliqueSurDesCartes: ['▦ Clique sur des cartes pour les sélectionner', '▦ Click cards to select them', '▦ Klicke auf Karten, um sie auszuwählen', '▦ Haz clic en las cartas para seleccionarlas', '▦ Clicca sulle carte per selezionarle'],
  deselectionnerTout: ['Désélectionner tout', 'Deselect all', 'Alle abwählen', 'Deseleccionar todo', 'Deseleziona tutto'],
  generation: ['⏳ Génération...', '⏳ Generating...', '⏳ Wird erstellt...', '⏳ Generando...', '⏳ Generazione...'],
  etiquettesDeVente: ['🏷️ Étiquettes de vente', '🏷️ Sale labels', '🏷️ Verkaufsetiketten', '🏷️ Etiquetas de venta', '🏷️ Etichette di vendita'],
  ajouteesEnLotSans: ['Ajoutées en lot sans nom identifié. On les complète une par une, avec « Suivante ».', 'Added in bulk without an identified name. Complete them one by one with “Next”.', 'Im Block ohne erkannten Namen hinzugefügt. Ergänze sie nacheinander mit „Weiter“.', 'Añadidas en lote sin nombre identificado. Se completan una a una con «Siguiente».', 'Aggiunte in blocco senza nome identificato. Si completano una per una con «Avanti».'],
  completer: ['Compléter →', 'Complete →', 'Vervollständigen →', 'Completar →', 'Completa →'],
  reprendreOuTuT: ['Reprendre où tu t’étais arrêté ?', 'Pick up where you left off?', 'Dort weitermachen, wo du aufgehört hast?', '¿Retomar donde lo dejaste?', 'Riprendere da dove ti eri fermato?'],
  derniereCarteOuverte: ['Dernière carte ouverte : {v0}', 'Last card opened: {v0}', 'Zuletzt geöffnete Karte: {v0}', 'Última carta abierta: {v0}', 'Ultima carta aperta: {v0}'],
  versLaCarteN: ['Vers la carte n° {v0}', 'Towards card no. {v0}', 'Weiter zu Karte Nr. {v0}', 'Hacia la carta n.º {v0}', 'Verso la carta n. {v0}'],
  plusBasDansTa: ['Plus bas dans ta collection', 'Further down in your collection', 'Weiter unten in deiner Sammlung', 'Más abajo en tu colección', 'Più in basso nella tua collezione'],
  nePlusProposer: ['Ne plus proposer', 'Don’t suggest again', 'Nicht mehr vorschlagen', 'No volver a proponer', 'Non riproporre più'],
  defileTesCartesEn: ['Défilé : tes cartes en perspective, à faire glisser du doigt', 'Parade: your cards in perspective, swipe to browse', 'Defilee: deine Karten in Perspektive, zum Blättern wischen', 'Desfile: tus cartas en perspectiva, desliza para recorrerlas', 'Sfilata: le tue carte in prospettiva, scorri per sfogliarle'],
  defile: ['🎞 Défilé', '🎞 Parade', '🎞 Defilee', '🎞 Desfile', '🎞 Sfilata'],
  partager3: ['Partager {v0}', 'Share {v0}', '{v0} teilen', 'Compartir {v0}', 'Condividi {v0}'],
  modifier2: ['Modifier {v0}', 'Edit {v0}', '{v0} bearbeiten', 'Modificar {v0}', 'Modifica {v0}'],
  uneOffreAEte: ['Une offre a été acceptée pour cette carte', 'An offer has been accepted for this card', 'Für diese Karte wurde ein Angebot angenommen', 'Se ha aceptado una oferta para esta carta', 'Per questa carta è stata accettata un’offerta'],
  reservee: ['Réservée', 'Reserved', 'Reserviert', 'Reservada', 'Riservata'],
  taGalerieEstVide: ['Ta galerie est vide', 'Your gallery is empty', 'Deine Galerie ist leer', 'Tu galería está vacía', 'La tua galleria è vuota'],
  ajouteTaPremiereCarte: ['Ajoute ta première carte ou connecte ton Google Sheets depuis le profil.', 'Add your first card or connect your Google Sheets from your profile.', 'Füge deine erste Karte hinzu oder verbinde dein Google Sheets über das Profil.', 'Añade tu primera carta o conecta tu Google Sheets desde el perfil.', 'Aggiungi la tua prima carta o collega il tuo Google Sheets dal profilo.'],
  ceCollectionneurNA: ['Ce collectionneur n\'a pas encore ajouté de cartes.', 'This collector hasn’t added any cards yet.', 'Dieser Sammler hat noch keine Karten hinzugefügt.', 'Este coleccionista aún no ha añadido cartas.', 'Questo collezionista non ha ancora aggiunto carte.'],
  ajouterUneCarte: ['+ Ajouter une carte', '+ Add a card', '+ Karte hinzufügen', '+ Añadir una carta', '+ Aggiungi una carta'],
  soyezLePremierA: ['Soyez le premier à commenter cette carte', 'Be the first to comment on this card', 'Sei der Erste, der diese Karte kommentiert', 'Sé el primero en comentar esta carta', 'Sii il primo a commentare questa carta'],
  mesCartesSelectionnees: ['Mes cartes sélectionnées', 'My selected cards', 'Meine ausgewählten Karten', 'Mis cartas seleccionadas', 'Le mie carte selezionate'],
  mesPlusPrecieuses: ['Mes plus précieuses', 'My most valuable', 'Meine wertvollsten', 'Las más valiosas', 'Le più preziose'],
  mesDernieresAjoutees: ['Mes dernières ajoutées', 'My latest additions', 'Meine neuesten Zugänge', 'Mis últimas incorporaciones', 'Le mie ultime aggiunte'],
  retourEnHaut: ['Retour en haut', 'Back to top', 'Nach oben', 'Volver arriba', 'Torna su'],
  creeTaGalerieGratuitement: ['✦ Crée ta galerie gratuitement — l\'IA identifie tes cartes en 1 photo.', '✦ Create your gallery for free — AI identifies your cards from 1 photo.', '✦ Erstelle deine Galerie kostenlos – die KI erkennt deine Karten mit 1 Foto.', '✦ Crea tu galería gratis: la IA identifica tus cartas con 1 foto.', '✦ Crea la tua galleria gratis: l’IA identifica le tue carte da 1 foto.'],
})
type TFn = ReturnType<typeof useT>

// ── Helpers numériques (module scope pour éviter re-création à chaque render) ──
const numValue = (num: string) => { const m = num.trim().match(/\/(\d+)$/); return m ? parseInt(m[1]) : null }
const cardNumValue = (cn?: string) => { if (!cn) return null; const m = cn.trim().match(/(\d+)/); return m ? parseInt(m[1]) : null }
const isOneOfOne = (num: string) => numValue(num) === 1
const isLowNum = (num: string) => { const v = numValue(num); return v !== null && v >= 2 && v <= 10 }
const isBronzeNum = (num: string) => { const v = numValue(num); return v !== null && v >= 11 && v <= 25 }

// ── Palettes onglets (static) ────────────────────────────────────────────────
const TAB_COLORS = [
  '#E53935','#C62828','#AD1457','#880E4F',
  '#F4511E','#E65100','#FF8F00','#F9A825',
  '#FDD835','#C8A23A','#A57C00','#FFD700',
  '#43A047','#2E7D32','#00796B','#006064',
  '#039BE5','#0288D1','#0277BD','#01579B',
  '#1565C0','#283593','#1A237E','#003DA6',
  '#7B1FA2','#6A1B9A','#4A148C','#512DA8',
  '#E91E63','#D81B60','#F06292','#F48FB1',
  '#37474F','#455A64','#546E7A','#000000',
  '#78909C','#90A4AE','#CFD8DC','#FFFFFF',
]
const TAB_GRADIENTS = [
  { label: 'Sunset', value: 'linear-gradient(135deg,#f97316,#ec4899)' },
  { label: 'Ocean', value: 'linear-gradient(135deg,#0ea5e9,#6366f1)' },
  { label: 'Forest', value: 'linear-gradient(135deg,#16a34a,#0d9488)' },
  { label: 'Galaxy', value: 'linear-gradient(135deg,#7c3aed,#db2777)' },
  { label: 'Gold', value: 'linear-gradient(135deg,#f59e0b,#b45309)' },
  { label: 'Ice', value: 'linear-gradient(135deg,#38bdf8,#818cf8)' },
  { label: 'Lava', value: 'linear-gradient(135deg,#dc2626,#f97316)' },
  { label: 'Midnight', value: 'linear-gradient(135deg,#1e3a5f,#7c3aed)' },
  { label: 'Rose', value: 'linear-gradient(135deg,#f43f5e,#fb923c)' },
  { label: 'Matrix', value: 'linear-gradient(135deg,#14532d,#22c55e)' },
  { label: 'Flame', value: 'linear-gradient(135deg,#ff6b00,#ffd700)' },
  { label: 'Arctic', value: 'linear-gradient(135deg,#a8edea,#4facfe)' },
  { label: 'Neon', value: 'linear-gradient(135deg,#00f2fe,#4facfe)' },
  { label: 'Dusk', value: 'linear-gradient(135deg,#a18cd1,#fbc2eb)' },
  { label: 'Chrome', value: 'linear-gradient(135deg,#868f96,#596164)' },
  { label: 'Coral', value: 'linear-gradient(135deg,#ff9a9e,#fad0c4)' },
  { label: 'Bronze', value: 'linear-gradient(135deg,#c97b4b,#f5d09c)' },
  { label: 'Cobalt', value: 'linear-gradient(135deg,#003166,#0057b8)' },
  { label: 'Jade', value: 'linear-gradient(135deg,#004d40,#1de9b6)' },
  { label: 'Crimson', value: 'linear-gradient(135deg,#6d0f0f,#c0392b)' },
]
const TEAM_THEMES: { label: string; value: string; sport: string }[] = [
  // NBA (30)
  { label: 'Hawks', value: 'linear-gradient(135deg,#E03A3E,#C1D32F)', sport: 'NBA' },
  { label: 'Celtics', value: 'linear-gradient(135deg,#007A33,#BA9653)', sport: 'NBA' },
  { label: 'Nets', value: 'linear-gradient(135deg,#000000,#FFFFFF)', sport: 'NBA' },
  { label: 'Hornets', value: 'linear-gradient(135deg,#1D1160,#00788C)', sport: 'NBA' },
  { label: 'Bulls', value: 'linear-gradient(135deg,#CE1141,#000000)', sport: 'NBA' },
  { label: 'Cavs', value: 'linear-gradient(135deg,#860038,#FDBB30)', sport: 'NBA' },
  { label: 'Mavs', value: 'linear-gradient(135deg,#00538C,#002B5E)', sport: 'NBA' },
  { label: 'Nuggets', value: 'linear-gradient(135deg,#0E2240,#FEC524)', sport: 'NBA' },
  { label: 'Pistons', value: 'linear-gradient(135deg,#C8102E,#006BB6)', sport: 'NBA' },
  { label: 'Warriors', value: 'linear-gradient(135deg,#1D428A,#FFC72C)', sport: 'NBA' },
  { label: 'Rockets', value: 'linear-gradient(135deg,#CE1141,#000000)', sport: 'NBA' },
  { label: 'Pacers', value: 'linear-gradient(135deg,#002D62,#FDBB30)', sport: 'NBA' },
  { label: 'Clippers', value: 'linear-gradient(135deg,#C8102E,#1D428A)', sport: 'NBA' },
  { label: 'Lakers', value: 'linear-gradient(135deg,#552583,#FDB927)', sport: 'NBA' },
  { label: 'Grizzlies', value: 'linear-gradient(135deg,#5D76A9,#12173F)', sport: 'NBA' },
  { label: 'Heat', value: 'linear-gradient(135deg,#98002E,#F9A01B)', sport: 'NBA' },
  { label: 'Bucks', value: 'linear-gradient(135deg,#00471B,#EEE1C6)', sport: 'NBA' },
  { label: 'Wolves', value: 'linear-gradient(135deg,#0C2340,#236192)', sport: 'NBA' },
  { label: 'Pelicans', value: 'linear-gradient(135deg,#0C2340,#C8102E)', sport: 'NBA' },
  { label: 'Knicks', value: 'linear-gradient(135deg,#006BB6,#F58426)', sport: 'NBA' },
  { label: 'Thunder', value: 'linear-gradient(135deg,#007AC1,#EF3B24)', sport: 'NBA' },
  { label: 'Magic', value: 'linear-gradient(135deg,#0077C0,#C4CED4)', sport: 'NBA' },
  { label: '76ers', value: 'linear-gradient(135deg,#006BB6,#ED174C)', sport: 'NBA' },
  { label: 'Suns', value: 'linear-gradient(135deg,#1D1160,#E56020)', sport: 'NBA' },
  { label: 'Blazers', value: 'linear-gradient(135deg,#E03A3E,#000000)', sport: 'NBA' },
  { label: 'Kings', value: 'linear-gradient(135deg,#5A2D81,#63727A)', sport: 'NBA' },
  { label: 'Spurs', value: 'linear-gradient(135deg,#000000,#C4CED4)', sport: 'NBA' },
  { label: 'Raptors', value: 'linear-gradient(135deg,#CE1141,#000000)', sport: 'NBA' },
  { label: 'Jazz', value: 'linear-gradient(135deg,#002B5C,#00471B)', sport: 'NBA' },
  { label: 'Wizards', value: 'linear-gradient(135deg,#002B5C,#E31837)', sport: 'NBA' },
  // NHL (32)
  { label: 'Ducks', value: 'linear-gradient(135deg,#B09967,#000000)', sport: 'NHL' },
  { label: 'Coyotes', value: 'linear-gradient(135deg,#8C2633,#E2D6B5)', sport: 'NHL' },
  { label: 'Bruins', value: 'linear-gradient(135deg,#000000,#FFB81C)', sport: 'NHL' },
  { label: 'Sabres', value: 'linear-gradient(135deg,#003399,#FFBE00)', sport: 'NHL' },
  { label: 'Flames', value: 'linear-gradient(135deg,#C8102E,#F1BE48)', sport: 'NHL' },
  { label: 'Hurricanes', value: 'linear-gradient(135deg,#CC0000,#000000)', sport: 'NHL' },
  { label: 'Blackhawks', value: 'linear-gradient(135deg,#CF0A2C,#000000)', sport: 'NHL' },
  { label: 'Avalanche', value: 'linear-gradient(135deg,#6F263D,#236192)', sport: 'NHL' },
  { label: 'Blue Jackets', value: 'linear-gradient(135deg,#002654,#CE1126)', sport: 'NHL' },
  { label: 'Stars', value: 'linear-gradient(135deg,#006847,#8F8F8C)', sport: 'NHL' },
  { label: 'Red Wings', value: 'linear-gradient(135deg,#CE1126,#FFFFFF)', sport: 'NHL' },
  { label: 'Oilers', value: 'linear-gradient(135deg,#FF4C00,#003777)', sport: 'NHL' },
  { label: 'Panthers', value: 'linear-gradient(135deg,#041E42,#C8102E)', sport: 'NHL' },
  { label: 'Kings', value: 'linear-gradient(135deg,#111111,#A2AAAD)', sport: 'NHL' },
  { label: 'Wild', value: 'linear-gradient(135deg,#154734,#A6192E)', sport: 'NHL' },
  { label: 'Canadiens', value: 'linear-gradient(135deg,#AF1E2D,#192168)', sport: 'NHL' },
  { label: 'Predators', value: 'linear-gradient(135deg,#FFB81C,#041E42)', sport: 'NHL' },
  { label: 'Devils', value: 'linear-gradient(135deg,#CE1126,#000000)', sport: 'NHL' },
  { label: 'Islanders', value: 'linear-gradient(135deg,#003087,#FC4C02)', sport: 'NHL' },
  { label: 'Rangers', value: 'linear-gradient(135deg,#0038A8,#CE1126)', sport: 'NHL' },
  { label: 'Senators', value: 'linear-gradient(135deg,#C52032,#C69214)', sport: 'NHL' },
  { label: 'Flyers', value: 'linear-gradient(135deg,#F74902,#000000)', sport: 'NHL' },
  { label: 'Penguins', value: 'linear-gradient(135deg,#000000,#FCB514)', sport: 'NHL' },
  { label: 'Sharks', value: 'linear-gradient(135deg,#006D75,#EA7200)', sport: 'NHL' },
  { label: 'Kraken', value: 'linear-gradient(135deg,#001628,#99D9D9)', sport: 'NHL' },
  { label: 'Blues', value: 'linear-gradient(135deg,#002F87,#FCB514)', sport: 'NHL' },
  { label: 'Lightning', value: 'linear-gradient(135deg,#002868,#FFFFFF)', sport: 'NHL' },
  { label: 'Maple Leafs', value: 'linear-gradient(135deg,#003E7E,#FFFFFF)', sport: 'NHL' },
  { label: 'Canucks', value: 'linear-gradient(135deg,#00205B,#00843D)', sport: 'NHL' },
  { label: 'Golden Kts', value: 'linear-gradient(135deg,#B4975A,#333F42)', sport: 'NHL' },
  { label: 'Capitals', value: 'linear-gradient(135deg,#041E42,#C8102E)', sport: 'NHL' },
  { label: 'Jets', value: 'linear-gradient(135deg,#041E42,#004C97)', sport: 'NHL' },
  // MLB (30)
  { label: 'D-backs', value: 'linear-gradient(135deg,#A71930,#E3D4AD)', sport: 'MLB' },
  { label: 'Braves', value: 'linear-gradient(135deg,#13274F,#CE1141)', sport: 'MLB' },
  { label: 'Orioles', value: 'linear-gradient(135deg,#DF4601,#000000)', sport: 'MLB' },
  { label: 'Red Sox', value: 'linear-gradient(135deg,#BD3039,#0C2340)', sport: 'MLB' },
  { label: 'Cubs', value: 'linear-gradient(135deg,#0E3386,#CC3433)', sport: 'MLB' },
  { label: 'White Sox', value: 'linear-gradient(135deg,#27251F,#C4CED3)', sport: 'MLB' },
  { label: 'Reds', value: 'linear-gradient(135deg,#C6011F,#000000)', sport: 'MLB' },
  { label: 'Guardians', value: 'linear-gradient(135deg,#00385D,#E50022)', sport: 'MLB' },
  { label: 'Rockies', value: 'linear-gradient(135deg,#333366,#C4CED4)', sport: 'MLB' },
  { label: 'Tigers', value: 'linear-gradient(135deg,#0C2340,#FA4616)', sport: 'MLB' },
  { label: 'Astros', value: 'linear-gradient(135deg,#002D62,#EB6E1F)', sport: 'MLB' },
  { label: 'Royals', value: 'linear-gradient(135deg,#004687,#BD9B60)', sport: 'MLB' },
  { label: 'Angels', value: 'linear-gradient(135deg,#BA0021,#003263)', sport: 'MLB' },
  { label: 'Dodgers', value: 'linear-gradient(135deg,#005A9C,#EF3E42)', sport: 'MLB' },
  { label: 'Marlins', value: 'linear-gradient(135deg,#00A3E0,#FF6600)', sport: 'MLB' },
  { label: 'Brewers', value: 'linear-gradient(135deg,#0A2351,#B6922E)', sport: 'MLB' },
  { label: 'Twins', value: 'linear-gradient(135deg,#002B5C,#D31145)', sport: 'MLB' },
  { label: 'Mets', value: 'linear-gradient(135deg,#002D72,#FF5910)', sport: 'MLB' },
  { label: 'Yankees', value: 'linear-gradient(135deg,#003087,#E4002C)', sport: 'MLB' },
  { label: "A's", value: 'linear-gradient(135deg,#003831,#EFB21E)', sport: 'MLB' },
  { label: 'Phillies', value: 'linear-gradient(135deg,#E81828,#002D72)', sport: 'MLB' },
  { label: 'Pirates', value: 'linear-gradient(135deg,#27251F,#FDB827)', sport: 'MLB' },
  { label: 'Padres', value: 'linear-gradient(135deg,#2F241D,#FFC425)', sport: 'MLB' },
  { label: 'Giants SF', value: 'linear-gradient(135deg,#FD5A1E,#27251F)', sport: 'MLB' },
  { label: 'Mariners', value: 'linear-gradient(135deg,#0C2C56,#005C5C)', sport: 'MLB' },
  { label: 'Cardinals', value: 'linear-gradient(135deg,#C41E3A,#0C2340)', sport: 'MLB' },
  { label: 'Rays', value: 'linear-gradient(135deg,#092C5C,#8FBCE6)', sport: 'MLB' },
  { label: 'Rangers', value: 'linear-gradient(135deg,#003278,#C0111F)', sport: 'MLB' },
  { label: 'Blue Jays', value: 'linear-gradient(135deg,#134A8E,#E8291C)', sport: 'MLB' },
  { label: 'Nationals', value: 'linear-gradient(135deg,#AB0003,#14225A)', sport: 'MLB' },
  // NFL (32)
  { label: 'Cardinals', value: 'linear-gradient(135deg,#97233F,#000000)', sport: 'NFL' },
  { label: 'Falcons', value: 'linear-gradient(135deg,#A71930,#000000)', sport: 'NFL' },
  { label: 'Ravens', value: 'linear-gradient(135deg,#241773,#000000)', sport: 'NFL' },
  { label: 'Bills', value: 'linear-gradient(135deg,#00338D,#C60C30)', sport: 'NFL' },
  { label: 'Panthers', value: 'linear-gradient(135deg,#0085CA,#101820)', sport: 'NFL' },
  { label: 'Bears', value: 'linear-gradient(135deg,#0B162A,#C83803)', sport: 'NFL' },
  { label: 'Bengals', value: 'linear-gradient(135deg,#FB4F14,#000000)', sport: 'NFL' },
  { label: 'Browns', value: 'linear-gradient(135deg,#311D00,#FF3C00)', sport: 'NFL' },
  { label: 'Cowboys', value: 'linear-gradient(135deg,#003594,#869397)', sport: 'NFL' },
  { label: 'Broncos', value: 'linear-gradient(135deg,#FB4F14,#002244)', sport: 'NFL' },
  { label: 'Lions', value: 'linear-gradient(135deg,#0076B6,#B0B7BC)', sport: 'NFL' },
  { label: 'Packers', value: 'linear-gradient(135deg,#203731,#FFB612)', sport: 'NFL' },
  { label: 'Texans', value: 'linear-gradient(135deg,#03202F,#A71930)', sport: 'NFL' },
  { label: 'Colts', value: 'linear-gradient(135deg,#002C5F,#A2AAAD)', sport: 'NFL' },
  { label: 'Jaguars', value: 'linear-gradient(135deg,#101820,#D7A22A)', sport: 'NFL' },
  { label: 'Chiefs', value: 'linear-gradient(135deg,#E31837,#FFB81C)', sport: 'NFL' },
  { label: 'Raiders', value: 'linear-gradient(135deg,#000000,#A5ACAF)', sport: 'NFL' },
  { label: 'Chargers', value: 'linear-gradient(135deg,#0080C6,#FFC20E)', sport: 'NFL' },
  { label: 'Rams', value: 'linear-gradient(135deg,#003594,#FFA300)', sport: 'NFL' },
  { label: 'Dolphins', value: 'linear-gradient(135deg,#008E97,#FC4C02)', sport: 'NFL' },
  { label: 'Vikings', value: 'linear-gradient(135deg,#4F2683,#FFC62F)', sport: 'NFL' },
  { label: 'Patriots', value: 'linear-gradient(135deg,#002244,#C60C30)', sport: 'NFL' },
  { label: 'Saints', value: 'linear-gradient(135deg,#101820,#D3BC8D)', sport: 'NFL' },
  { label: 'Giants NY', value: 'linear-gradient(135deg,#0B2265,#A71930)', sport: 'NFL' },
  { label: 'Jets', value: 'linear-gradient(135deg,#125740,#000000)', sport: 'NFL' },
  { label: 'Eagles', value: 'linear-gradient(135deg,#004C54,#A5ACAF)', sport: 'NFL' },
  { label: 'Steelers', value: 'linear-gradient(135deg,#101820,#FFB612)', sport: 'NFL' },
  { label: '49ers', value: 'linear-gradient(135deg,#AA0000,#B3995D)', sport: 'NFL' },
  { label: 'Seahawks', value: 'linear-gradient(135deg,#002244,#69BE28)', sport: 'NFL' },
  { label: 'Buccaneers', value: 'linear-gradient(135deg,#D50A0A,#FF7900)', sport: 'NFL' },
  { label: 'Titans', value: 'linear-gradient(135deg,#0C2340,#4B92DB)', sport: 'NFL' },
  { label: 'Commanders', value: 'linear-gradient(135deg,#5A1414,#FFB612)', sport: 'NFL' },
]

function SortableCard({ id, disabled, children, className, style, onClick, onLongPress, onPaintMove, onPaintEnd }: {
  id: string; disabled: boolean; children: React.ReactNode
  className?: string; style?: React.CSSProperties; onClick?: () => void; onLongPress?: () => void
  onPaintMove?: (x: number, y: number) => void; onPaintEnd?: () => void
}) {
  const T = useT()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled })
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const suppressClick = useRef(false)
  const touchStart = useRef({ x: 0, y: 0 })

  const clearLongPress = () => {
    if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null }
  }
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!onLongPress) return
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    suppressClick.current = false
    longPressTimer.current = setTimeout(() => {
      suppressClick.current = true
      onLongPress()
    }, 500)
  }
  const handleTouchMove = (e: React.TouchEvent) => {
    if (longPressTimer.current) {
      const dx = Math.abs(e.touches[0].clientX - touchStart.current.x)
      const dy = Math.abs(e.touches[0].clientY - touchStart.current.y)
      if (dx > 10 || dy > 10) clearLongPress()
      return
    }
    // Après un appui long qui a déjà déclenché onLongPress (sélection démarrée),
    // continuer à glisser le doigt "peint" les cartes survolées — permet de
    // sélectionner plusieurs cartes d'un seul geste plutôt qu'un tap par carte.
    if (suppressClick.current && onPaintMove) onPaintMove(e.touches[0].clientX, e.touches[0].clientY)
  }
  const handleTouchEnd = () => {
    clearLongPress()
    if (suppressClick.current) onPaintEnd?.()
  }
  const handleClickCapture = (e: React.MouseEvent) => {
    if (suppressClick.current) { e.stopPropagation(); e.preventDefault(); suppressClick.current = false }
  }

  return (
    <div
      ref={setNodeRef}
      data-card-id={id}
      className={`${className || ''}${isDragging ? ' card-item-dragging' : ''}`}
      style={{
        ...style,
        transform: isDragging
          ? `${CSS.Transform.toString(transform)} rotate(-4deg) scale(1.04)`
          : CSS.Transform.toString(transform),
        transition, zIndex: isDragging ? 999 : undefined,
      }}
      onClick={onClick}
      onClickCapture={handleClickCapture}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      {...attributes}
      role="button"
      tabIndex={0}
      onKeyDown={e => {
        // {...attributes} peut fixer tabIndex=-1 quand le drag est désactivé
        // (dnd-kit, voir `disabled` ci-dessus) — sans ceci, la carte ne serait
        // plus du tout activable au clavier hors du mode édition/réordonnement,
        // qui est le cas le plus courant (simple navigation).
        // e.target !== e.currentTarget : un bouton imbriqué (supprimer, like...)
        // arrête bien le clic à la souris (stopPropagation dans son onClick),
        // mais un `keydown` Entrée/Espace sur ce bouton continue de remonter
        // jusqu'ici (c'est un événement différent du clic) — sans cette garde,
        // valider un bouton imbriqué au clavier déclenchait AUSSI l'action de
        // la carte (ex: supprimer une carte ouvrait son popup dans la foulée).
        if ((e.key === 'Enter' || e.key === ' ') && onClick && e.target === e.currentTarget) { e.preventDefault(); onClick() }
      }}
    >
      {!disabled && (
        <div
          {...listeners}
          style={{
            position: 'absolute', bottom: 4, right: 4, zIndex: 10,
            width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.45)', borderRadius: 8, cursor: 'grab',
            touchAction: 'none', color: 'white', fontSize: 18, lineHeight: 1,
            userSelect: 'none',
          }}
        >
          ⠿
        </div>
      )}
      {children}
    </div>
  )
}

const PAGE_SIZE = 24

// Lien direct vers la fiche d'une carte (la galerie avec son Viewer3D ouvert),
// autour de l'image dans les grilles. Avant, l'image n'etait qu'un <img> dans un
// div cliquable : un clic droit ne proposait que "Ouvrir l'image dans un nouvel
// onglet", jamais la page de la carte. Clic simple = ouvre le popup comme avant
// (preventDefault, c'est le onClick de la carte parente qui fait le reste) ;
// Ctrl/Cmd/Maj+clic et clic molette = vrai lien dans un nouvel onglet/fenetre,
// sans ouvrir le popup en plus (stopPropagation).
// draggable={false} : sinon le navigateur lance un glisser-deposer natif du lien.
// Sur ecran tactile, l'appui long garde son role actuel (partage) : sans le
// preventDefault du contextmenu tactile, Android ouvrirait en plus le menu du lien.
function CardLink({ slug, cardKey, children }: { slug: string; cardKey: string; children: React.ReactNode }) {
  const pointerType = useRef('mouse')
  return (
    <a
      href={`/galerie/${slug}?card=${encodeURIComponent(cardKey)}`}
      draggable={false}
      onPointerDown={e => { pointerType.current = e.pointerType }}
      onContextMenu={e => { if (pointerType.current === 'touch') e.preventDefault() }}
      onClick={e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) { e.stopPropagation(); return }
        e.preventDefault()
      }}
      style={{ display: 'block', color: 'inherit', textDecoration: 'none', WebkitTouchCallout: 'none' }}
    >
      {children}
    </a>
  )
}

// 435 : sur réseau lent (2G/3G) ou en mode économie de données, la grille demande une vignette réduite
// (≈ 6 fois plus légère) au lieu de l'image complète. L'image haute définition reste pour le viewer.
// Rien ne change sur un bon réseau. Si la version réduite échoue, onImgError revient à l'image d'origine.
// Cartes de la galerie demandées TOUT DE SUITE au démarrage, en parallèle du profil et des étiquettes (avant : le profil d'abord, puis le premier lot
// de 1000 cartes, puis seulement les lots suivants = trois vagues l'une derrière l'autre). Le nombre total de cartes est demandé à part (très rapide),
// ce qui permet de lancer les lots suivants sans attendre la fin du premier.
// 624 : colonnes lues par la galerie = exactement celles utilisées par mapManuelle (on ne télécharge plus user_id, valeur, set_entry_id, team).
// Si une colonne venait à manquer en base, le premier lot échoue une fois puis on repasse automatiquement sur « toutes les colonnes ».
// texte de recherche de chaque carte, fabriqué une seule fois (avant : refait pour chaque carte à chaque lettre tapée)
const HAY_CACHE = new WeakMap<object, string>()
const CARD_COLS = 'id,image_recto,image_verso,image_recto_hd,image_verso_hd,image_recto_thumb,prix_vente,quantite,nom,equipe,annee,marque,collection,variation,num,card_number,cert_number,auto,rc,patch,printing_plate,grade,beckett_designation,booklet,is_horizontal,verso_is_horizontal,format,image_interieur_gauche,image_interieur_droite,created_at,position,collection_tag,disponible_vente,vendue,reservee,item_type,storage_binder,storage_page,storage_slot,lien_vinted,lien_ebay,notes_perso,notes_perso_public,jeu,rarete,langue,edition,etat,tcg_ref'
let cardColsOk = true
const cardCols = () => (cardColsOk ? CARD_COLS : '*')
type GalleryPrefetch = { total: Promise<number>; first: Promise<any>; cc: Promise<any[]>; rest: () => Promise<any[][]> }
function startGalleryPrefetch(uid: string): GalleryPrefetch {
  const PAGE = 1000
  const first = Promise.resolve(supabase.from('cartes_manuelles').select(cardCols(), { count: 'exact' }).eq('user_id', uid).order('created_at', { ascending: true }).range(0, PAGE - 1))
  const cc = (async () => {
    const { data: f1, count } = await supabase.from('card_collections').select('card_key, collection', { count: 'exact' }).eq('user_id', uid).range(0, PAGE - 1)
    const all = [...(f1 || [])]
    const total = count || 0
    if (total > PAGE) {
      const more = await Promise.all(Array.from({ length: Math.ceil(total / PAGE) - 1 }, (_, i) =>
        supabase.from('card_collections').select('card_key, collection').eq('user_id', uid).range((i + 1) * PAGE, (i + 2) * PAGE - 1).then(r => r.data || [])))
      all.push(...more.flat())
    }
    return all
  })()
  const total = Promise.resolve(supabase.from('cartes_manuelles').select('id', { count: 'exact', head: true }).eq('user_id', uid)).then(r => r.count || 0, () => 0)
  // lots suivants : demandés à la demande (un visiteur n'en a pas forcément besoin, voir « galerie par tranches ») ; tout de suite seulement
  // si cet appareil a déjà une copie de la galerie (= le propriétaire, qui a besoin de tout)
  let restP: Promise<any[][]> | null = null
  const rest = () => restP ??= total.then(n => n > PAGE
    ? Promise.all(Array.from({ length: Math.ceil(n / PAGE) - 1 }, (_, i) =>
        Promise.resolve(supabase.from('cartes_manuelles').select(cardCols()).eq('user_id', uid).order('created_at', { ascending: true }).range((i + 1) * PAGE, (i + 2) * PAGE - 1)).then(r => r.data || [])))
    : [])
  let ownerDevice = false
  try { ownerDevice = !!localStorage.getItem(`gallery-cache-${uid}`) } catch { /* stockage indisponible */ }
  if (ownerDevice) rest().catch(() => {})
  // pas d'erreur non gérée si personne n'attend ces résultats (page quittée, CSV…)
  for (const p of [first, cc, total]) p.catch(() => {})
  return { total, first, cc, rest }
}
const THUMB_PATH = '/storage/v1/render/image/public/'
const TCG_PILL: React.CSSProperties = { display: 'inline-block', padding: '1px 6px', fontSize: 9, fontWeight: 800, letterSpacing: '.04em', textTransform: 'uppercase', background: '#3a4577', color: '#fff', borderRadius: 3, whiteSpace: 'nowrap' }
const USE_SUPABASE_TRANSFORMS = false
function isSlowNetwork(): boolean {
  if (typeof navigator === 'undefined') return false
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return !!c && (!!c.saveData || c.effectiveType === 'slow-2g' || c.effectiveType === '2g' || c.effectiveType === '3g')
}
function cardThumb(url: string): string {
  // Les transformations d'images Supabase sont facturées (5 $ par tranche de 1 000 au-delà de 100/mois) : désactivées, les miniatures stockées (image_recto_thumb) suffisent.
  if (!isSlowNetwork() || !USE_SUPABASE_TRANSFORMS) return url
  const m = url.match(/^(https:\/\/[^/]+\.supabase\.co)\/storage\/v1\/object\/public\/([^?]+)$/)
  return m ? `${m[1]}${THUMB_PATH}${m[2]}?width=320&quality=60` : url
}

// Fallback quand une image externe (lien CSV vers un hébergeur tiers —
// ibb.co, Google Drive, eBay...) est morte ou temporairement indisponible :
// mieux vaut une image de remplacement propre qu'une icône cassée.
const BROKEN_IMAGE_FALLBACK = 'https://placehold.co/300x420?text=Image+indisponible'
// Nom du cache images du service worker (voir public/sw.js, IMAGE_CACHE_NAME) --
// duplique volontairement la constante plutot que de l'importer (fichier public/
// hors du bundle JS de l'app).
const SW_IMAGE_CACHE = 'memorabilius-images-v2'

// Une image qui echoue a charger reste cassee POUR TOUJOURS sur cet appareil si le
// SW en a deja mis une reponse corrompue en cache (ex: fetch interrompu en cours de
// mise en cache -- strategie cache-first, jamais revalidee) : meme avec le vrai
// fichier intact cote serveur, chaque chargement de page re-sert la meme reponse
// cassee depuis le Cache Storage local, sans jamais retenter le reseau. On purge
// donc cette entree au premier echec constate, pour qu'un prochain chargement de
// page retelecharge pour de vrai au lieu de rejouer indefiniment le meme echec.
function handleBrokenImg(src: string) {
  if (typeof caches === 'undefined') return
  caches.open(SW_IMAGE_CACHE).then(c => c.delete(src)).catch(() => {})
}

// Echec de chargement : on reessaie 2 fois (avec un parametre anti-cache, apres une courte
// pause) AVANT d'afficher "Image indisponible". Un echec passager (rafale de requetes sur
// la galerie, reseau mobile, reponse du SW corrompue) laissait sinon le placeholder
// definitivement, alors que l'image s'ouvrait bien au clic (signale par un membre).
function onImgError(e: { currentTarget: HTMLImageElement }) {
  const img = e.currentTarget
  if (img.src === BROKEN_IMAGE_FALLBACK) return
  // la miniature n'a pas pu se charger : on affiche la photo complète (une seule fois)
  const full = img.dataset.full
  if (full) { img.dataset.full = ''; img.src = full; return }
  // la vignette réduite a échoué (transformation indisponible) : on revient à l'image d'origine
  if (img.src.includes(THUMB_PATH)) { img.src = img.src.replace(THUMB_PATH, '/storage/v1/object/public/').split('?')[0]; return }
  const orig = img.dataset.origSrc || img.src
  const tries = Number(img.dataset.retries || 0)
  handleBrokenImg(img.src)
  if (tries < 2 && !orig.startsWith('data:')) {
    img.dataset.origSrc = orig
    img.dataset.retries = String(tries + 1)
    window.setTimeout(() => {
      const base = orig.replace(/([?&])_r=\d+&?/, '$1').replace(/[?&]$/, '')
      img.src = `${base}${base.includes('?') ? '&' : '?'}_r=${Date.now()}`
    }, 1200 * (tries + 1))
    return
  }
  img.src = BROKEN_IMAGE_FALLBACK
}

// Chargement doux : tant que l'image n'est pas arrivée, elle est floue et transparente sur un fond animé, puis se précise.
// (par défaut visible : si le script échoue, l'image reste affichée normalement)
function imgRefCb(el: HTMLImageElement | null) { if (el && !el.complete) el.classList.add('da-img-loading') }
function onImgLoaded(e: { currentTarget: HTMLImageElement }) { e.currentTarget.classList.remove('da-img-loading') }

function renderCardImage(card: { f: string; n: string; thumb?: string; format?: string; is_horizontal?: boolean }) {
  // miniature créée à l'ajout (lib/thumbnail.ts) : 2 à 4 fois plus légère que la photo ; sinon la photo (cartes plus anciennes), réduite sur réseau lent
  const src = card.thumb || cardThumb(card.f)
  const fullFallback = card.thumb ? card.f : undefined // si la miniature ne charge pas, on retombe sur la photo complète
  const fmt = getFormat(card.format)
  const horiz = isHorizontalFormat(card.format, card.is_horizontal)
  const ratio = fmt.isSlab ? cardDisplayRatio(card.format, card.is_horizontal) : '2.5/3.5'

  // unoptimized inconditionnel : les photos sont déjà compressées à l'upload (max
  // 1600px, voir downscaleToDataURL dans ajouter/page.tsx), donc le gain à les
  // repasser par l'optimiseur d'images Vercel (redimensionnement + conversion
  // webp/avif à la volée) est marginal — mais c'était le premier poste de coût
  // du plan (facturé par combinaison image×taille rencontrée, "Image Optimization
  // Transformation"). Retire ce passage payant plutôt que le laisser scaler avec
  // la croissance du site ; on paie un peu plus de bande passante à la place.
  if (fmt.isSlab || horiz) {
    return (
      <div className="da-img-box" style={{ aspectRatio: ratio, overflow: 'hidden', position: 'relative', background: fmt.isSlab ? '#111' : undefined }}>
        {/* <img> simple (pas NextImage fill) : next/image refuse "fill" + style.width en dev
            et faisait planter la galerie en local ; rendu identique (unoptimized). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src} alt={card.n} data-full={fullFallback} loading="lazy" decoding="async"
          onError={onImgError} onLoad={onImgLoaded} ref={imgRefCb}
          style={horiz
            ? { position: 'absolute', width: '140%', height: '71.43%', left: '-20%', top: '14.286%', transform: 'rotate(90deg)', objectFit: 'cover' }
            : { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }
          } />
      </div>
    )
  }

  return (
    <div className="da-img-box" style={{ aspectRatio: ratio, overflow: 'hidden', position: 'relative' }}>
      <NextImage
        src={src} alt={card.n} fill data-full={fullFallback}
        sizes="(max-width: 640px) 150px, 220px"
        style={{ objectFit: 'cover' }}
        unoptimized
        onError={onImgError} onLoad={onImgLoaded} ref={imgRefCb}
      />
    </div>
  )
}

interface Card {
  id_manuelle?: string;
  prix_vente?: number | null;
  quantite?: number;
  thumb?: string  // miniature de la grille (image_recto_thumb), absente pour les cartes anciennes
  jeu?: string; rarete?: string; langue?: string; edition?: string; etat?: string; tcg_ref?: string // cartes à jouer (TCG) ; vide = carte de sport
  f: string; b: string; fHd?: string; bHd?: string; n: string; t: string; y: string
  br: string; s: string; v: string; num: string; card_number?: string; cert_number?: string
  auto: boolean; rc: boolean; patch: boolean; printing_plate?: boolean; g: string
  booklet?: boolean; is_horizontal?: boolean; verso_is_horizontal?: boolean | null; format?: string; il?: string; ir?: string
  isManuelle?: boolean; disponible_vente?: boolean; vendue?: boolean; reservee?: boolean; beckett_designation?: string; item_type?: string
  storage_binder?: string; storage_page?: number | null; storage_slot?: string;
  lien_vinted?: string; lien_ebay?: string;
  created_at?: string; position?: number; collection_tag?: string; collections?: string[];
  notes_perso?: string; notes_perso_public?: boolean;
}

interface PreviewCard { id: string; image_recto: string; is_horizontal: boolean; thumb?: string }

// Petit clin d'oeil au langage visuel des cartes flottantes du hero (accueil,
// HomeHero.tsx `.mb-card`) plutot que le simple emoji nu -- silhouettes de
// cartes (pas de vraies photos, cet etat vide n'en a justement aucune) pour
// suggerer "c'est ici que tes cartes vont flotter" plutot qu'un pictogramme
// generique. Pas d'animation : l'etat au repos suffit, `.scan-result-land`
// (deja pose sur le conteneur parent) fait deja l'entree.
function EmptyGalleryIllustration() {
  const card = (opacity: number) => (
    <div style={{
      width: 44, height: 60, borderRadius: 8,
      background: 'linear-gradient(160deg, var(--bg3, #eee), transparent)',
      border: '1.5px solid var(--border, #e0e0e0)', opacity,
    }} />
  )
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 64, position: 'relative' }}>
      <div style={{ position: 'absolute', transform: 'translateX(-30px) rotate(-12deg)' }}>{card(0.5)}</div>
      <div style={{ position: 'absolute', transform: 'translateX(18px) rotate(9deg) translateY(-4px)' }}>{card(0.7)}</div>
      <div style={{ position: 'relative', fontSize: 40, filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.15))' }}>🃏</div>
    </div>
  )
}

// Ancien logo d'une equipe disparue : essaie les extensions possibles, disparait si aucun fichier n'existe
// Ecurie de F1 : logo depose dans public/team-logos/f1-<slug>.(png|svg|webp) s'il existe, sinon l'abreviation de l'ecurie dans sa couleur
function RaceLogo({ team, size }: { team: { slug: string; abbr: string; color: string }; size: number }) {
  const exts = ['png', 'svg', 'webp']
  const [i, setI] = useState(0)
  if (i < exts.length) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/team-logos/f1-${team.slug}.${exts[i]}`} alt={team.abbr} title={team.abbr} width={size} height={size} onError={() => setI(n => n + 1)} style={{ width: size, height: size, objectFit: 'contain' }} />
  }
  return <span title={team.abbr} style={{ width: size, height: size, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', font: `900 ${Math.round(size * (team.abbr.length > 3 ? 0.34 : 0.4))}px/1 system-ui, sans-serif`, letterSpacing: '.02em', color: team.color }}>{team.abbr}</span>
}

function HistLogoImg({ base, src, name, size = 17 }: { base?: string; src?: string; name: string; size?: number }) {
  const exts = ['png', 'svg', 'webp', 'gif']
  const [i, setI] = useState(0)
  const url = src || (base && i < exts.length ? `${base}.${exts[i]}` : null)
  if (!url) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={name} title={name} width={size} height={size}
      onError={() => { if (!src) setI(n => n + 1) }}
      style={{ width: size, height: size, objectFit: 'contain', filter: 'drop-shadow(0 0 1px rgba(255,255,255,.55))' }} />
  )
}

// Même carte : par identifiant quand il existe (deux cartes peuvent partager la même photo), sinon par image
const sameCard = (a: { id_manuelle?: string; f: string }, b: { id_manuelle?: string; f: string }) => (a.id_manuelle && b.id_manuelle) ? a.id_manuelle === b.id_manuelle : a.f === b.f

export default function GalerieClient({ userId, initialCardUrl, initialCards, initialGrailCards, initialProfile, initialNoel = false }: {
  userId: string; initialCardUrl?: string; initialCards?: PreviewCard[]; initialGrailCards?: PreviewCard[]; initialProfile?: Record<string, unknown> | null; initialNoel?: boolean
}) {
  const T = useT()
  const searchParams = useSearchParams()
  const [frameBar] = useState(() => searchParams.has('cadre'))
  const [frameTest, setFrameTest] = useState(searchParams.get('cadre') || '') // essai : cadre du Grail Wall (?cadre=bois|noir|neon|chrome|musee|boitier)
  const v2 = searchParams.get('v2') !== '0' // nouvel en-tête de galerie (abonnés, infos, chiffres cliquables, barre fixe…) ; ?v2=0 pour revoir l'ancien
  const cardMode = searchParams.get('carte') === '1' // essai gardé en réserve : profil en carte de collectionneur, activé avec ?carte=1 (voir da.css « Essai : profil en carte »)
  const router = useRouter()
  const [profile, setProfile] = useState<any>(initialProfile ?? null)
  // userId (prop) est le paramètre de route brut — peut être un slug, pas
  // forcément l'UUID. Toutes les requêtes filtrant par user_id doivent
  // utiliser l'UUID résolu (profile.id une fois chargé), sinon elles ne
  // matchent aucune ligne pour les URLs en slug (galerie vide, actions
  // silencieusement no-op).
  const uid = profile?.id || userId
  const [cards, setCards] = useState<Card[]>([])
  // Liseré lumineux bref sur les cartes qui viennent d'apparaitre dans `cards`
  // (nouvel ajout, retour de la page "ajouter") — ignore le tout premier
  // chargement (rien ne doit clignoter a l'ouverture de la galerie).
  const prevCardIdsRef = useRef<Set<string> | null>(null)
  const [justAddedIds, setJustAddedIds] = useState<Set<string>>(new Set())
  const [cardsLoaded, setCardsLoaded] = useState(false)
  const [displayed, setDisplayed] = useState<Card[]>([])
  const [page, setPage] = useState(1)
  // Le param `q` de l'URL (lien partage, retour arriere, actualisation de page)
  // doit passer par le meme parseur en langage naturel que la saisie live,
  // sinon "iguodala rc" se retrouve utilise tel quel comme texte de recherche
  // (aucune carte ne contient litteralement "rc" dans son nom) au lieu
  // d'activer le filtre RC et de chercher juste "iguodala".
  const initialParsedSearch = parseNaturalQuery(searchParams.get('q') || '')
  const [activeFilters, setActiveFilters] = useState({ rc: initialParsedSearch.rc, auto: initialParsedSearch.auto, num: initialParsedSearch.num, patch: initialParsedSearch.patch })
  const [numMax, setNumMax] = useState<number | null>(initialParsedSearch.numMax)
  const [numMin, setNumMin] = useState<number | null>(initialParsedSearch.numMin)
  const [nlpHint, setNlpHint] = useState<string[]>(() => {
    const hints: string[] = []
    if (initialParsedSearch.rc) hints.push('RC')
    if (initialParsedSearch.auto) hints.push('Auto')
    if (initialParsedSearch.patch) hints.push('Patch')
    if (initialParsedSearch.year) hints.push(initialParsedSearch.year)
    if (initialParsedSearch.num) hints.push(numHint(initialParsedSearch.numMin, initialParsedSearch.numMax) || T('numerotee'))
    return hints
  })
  const [filterPrivate, setFilterPrivate] = useState(false)
  const [filterVente, setFilterVente] = useState(searchParams.get('vente') === '1')
  const [filterMemo, setFilterMemo] = useState(false)
  const [sortBy, setSortBy] = useState<'default' | 'n' | 'n_desc' | 't' | 'y' | 'y_desc' | 's' | 'v' | 'g' | 'valeur' | 'valeur_desc' | 'num_asc' | 'card_num_asc' | 'card_num_desc' | 'date_desc' | 'date_asc'>(searchParams.get('sort') as any || 'default')
  const [sortBy2, setSortBy2] = useState<'none' | 'n' | 'n_desc' | 't' | 'y' | 'y_desc' | 's' | 'v' | 'num_asc' | 'card_num_asc' | 'card_num_desc' | 'date_desc' | 'date_asc'>(searchParams.get('sort2') as any || 'none')
  // champ de recherche NON contrôlé : une lettre tapée ne refait plus le rendu de toute la galerie (seul le tiret « / » dépend du fait que le champ soit vide)
  const [searchInitial] = useState(searchParams.get('q') || '')
  const [hasSearchText, setHasSearchText] = useState(!!(searchParams.get('q')))
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [search, setSearch] = useState(initialParsedSearch.text)
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [fSport, setFSport] = useState(searchParams.get('sport') || '')
  const [fJeu, setFJeu] = useState(searchParams.get('jeu') || '') // '' = tout, 'sport', 'tcg' ou un jeu précis (pokemon, mtg…)
  const [fTeam, setFTeam] = useState(searchParams.get('team') || '')
  const [fBrand, setFBrand] = useState(searchParams.get('brand') || '')
  const fTeamDebounced = useDebouncedValue(fTeam, 200)
  const fBrandDebounced = useDebouncedValue(fBrand, 200)
  const [fYear, setFYear] = useState(initialParsedSearch.year || searchParams.get('year') || '')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [showAllCollectionTags, setShowAllCollectionTags] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'timeline'>('grid')
  const [compactView, setCompactView] = useState(false)
  // Taille de la grille choisie en pinçant (téléphone) : null = réglage habituel (normal / compact)
  const [gridCols, setGridCols] = useState<number | null>(null)
  const pinchRef = useRef<number | null>(null)
  const [fCollectionTag, setFCollectionTag] = useState(searchParams.get('tag') || '')
  const [pinTeam, setPinTeam] = useState(searchParams.get('pin') || '')
  const [teams, setTeams] = useState<string[]>([])
  const [brands, setBrands] = useState<string[]>([])
  const [years, setYears] = useState<string[]>([])
  const [collectionTags, setCollectionTags] = useState<string[]>([])
  const [tabSettings, setTabSettings] = useState<Map<string, { color: string; position: number; parent?: string | null }>>(new Map())
  const [draggedTag, setDraggedTag] = useState<string | null>(null)
  const dragLastOverRef = useRef<string | null>(null)
  const [colorPickerTag, setColorPickerTag] = useState<string | null>(null)
  const [teamThemeSport, setTeamThemeSport] = useState<'NBA' | 'NHL' | 'MLB' | 'NFL'>('NBA')
  const [cardLikes, setCardLikes] = useState<Map<string, { count: number; liked: boolean }>>(new Map())
  const [commentCard, setCommentCard] = useState<Card | null>(null)
  const [followModalTab, setFollowModalTab] = useState<'followers' | 'following' | null>(null)
  const [commentCounts, setCommentCounts] = useState<Map<string, number>>(new Map())
  const [deleteTagConfirm, setDeleteTagConfirm] = useState<string | null>(null)
  const [deleteCardConfirm, setDeleteCardConfirm] = useState<string | null>(null)
  const [deleteGrailConfirm, setDeleteGrailConfirm] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const isGradient = (c: string) => c.startsWith('linear-gradient')
  // Retourne les styles de bordure corrects pour couleur unie ou dégradé
  const coloredBorder = (color: string, width = 2): React.CSSProperties => {
    if (!color) return { border: `${width}px solid ${accent}` }
    if (isGradient(color)) {
      // Glow en plus du cadre (box-shadow ne prend pas de place, ne touche pas
      // la mise en page de la grille) -- accentue le degrade couleur d'equipe,
      // qui paraissait trop discret rien qu'avec le padding comme "bordure".
      const firstColor = color.match(/#[0-9a-fA-F]{3,6}/)?.[0] || accent
      return {
        background: color,
        border: 'none',
        boxShadow: `0 0 0 1px ${firstColor}aa, 0 3px 14px ${firstColor}66`,
      }
    }
    return { border: `${width}px solid ${color}` }
  }
  // Couleur de bordure d'une carte : quand un onglet de collection est actif
  // (fCollectionTag), on affiche la couleur DE CET ONGLET si la carte en fait
  // partie -- une carte appartenant a plusieurs collections (d.collections,
  // le tableau utilise par le filtre lui-meme) n'a pas forcement cet onglet
  // comme premier tag (d.collection_tag), qui pointait alors vers la
  // couleur d'une AUTRE collection de la carte (souvent la couleur par
  // defaut/accent quand ce premier tag n'a pas de couleur enregistree).
  const cardTagColor = (d: Card): string => {
    if (fCollectionTag && (d.collections || []).includes(fCollectionTag)) {
      return tabSettings.get(fCollectionTag)?.color || accent
    }
    return (d.collection_tag && tabSettings.get(d.collection_tag)?.color) || accent
  }
  const [popup, setPopupRaw] = useState<Card | null>(null)
  const memShownRef = useRef(false) // la galerie a déjà été affichée depuis la mémoire : la copie hors ligne ne doit pas la remplacer
  const loadRestRef = useRef<(() => Promise<void>) | null>(null) // cartes au-delà de 1000, chargées à la demande pour un visiteur
  const [restExtra, setRestExtra] = useState(0) // nombre de cartes pas encore chargées (pour le total affiché)
  const prefetchRef = useRef<GalleryPrefetch | null>(null) // cartes demandées dès le démarrage (voir startGalleryPrefetch)
  const [shareSub, setShareSub] = useState(false) // sous-menu « Partager » (lien / Multi-QR)
  // Thème de Noël actif (décembre, ou ?season=noel, sauf si la personne l'a désactivé) : les cartes passent en pain d'épice, sans toucher au fond choisi (il revient seul hors saison)
  const [noelSeason, setNoelSeason] = useState(initialNoel) // en décembre le fond est déjà dans la page envoyée (sinon il n'apparaissait qu'après le démarrage)
  useEffect(() => {
    const read = () => setNoelSeason(document.documentElement.getAttribute('data-season') === 'noel')
    read()
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-season'] })
    return () => mo.disconnect()
  }, [])
  const [wrappedSeason, setWrappedSeason] = useState(false) // « Mon année en cartes » : disponible seulement en décembre, comme un bilan annuel
  useEffect(() => { setWrappedSeason(new Date().getMonth() === 11 || searchParams.get('bilan') === '1') }, [searchParams]) // ?bilan=1 permet de l'essayer hors décembre (propriétaire seulement)
  const [recapOpen, setRecapOpen] = useState(() => searchParams.get('bilan') === '1') // « Mon année en cartes » (vidéo et image du bilan, propriétaire seulement)
  const [storyIdx, setStoryIdx] = useState<number | null>(null) // « Défilé » ouvert sur cette carte (index dans la liste filtrée)
  const targetOpenedRef = useRef(false) // la carte demandée par l'adresse (?card=) ne s'ouvre qu'une fois par visite
  // Ouverture / fermeture / navigation du viewer : appliquées directement, SANS transition de page du navigateur.
  // La transition (fondu de tout l'écran) figeait la galerie sur l'ancienne image le temps de préparer la nouvelle, puis faisait
  // repasser l'ancienne page (barre de filtres comprise) par-dessus le viewer : c'étaient les clignotements. L'animation d'ouverture
  // (vignette qui grandit) ci-dessous suffit.
  const setPopup = useCallback((next: Card | null | ((prev: Card | null) => Card | null)) => { setPopupRaw(next) }, [])
  // Modification d'une carte déjà ouverte (prix, réservée, collections…) : aucune transition de page,
  // sinon chaque réglage relançait un fondu de tout l'écran (les « flashs » du viewer).
  const updatePopup = useCallback((fn: (prev: Card | null) => Card | null) => { setPopupRaw(fn) }, [])
  // 456 : la vignette touchée « grandit » jusqu'à la carte du viewer. On retient l'image touchée, puis un double volant
  // (copie de l'image) glisse de la vignette vers la place de la carte dans le viewer.
  const heroImgRef = useRef<HTMLImageElement | null>(null)
  const viewerWasOpen = useRef(false)
  // 436 : l'image haute définition commence à se télécharger dès que le doigt (ou la souris) se pose sur une vignette,
  // avant même le clic : à l'ouverture du viewer elle est déjà là. (Le code du viewer est lui préchargé plus bas.)
  const cardsRef = useRef<Card[]>([])
  cardsRef.current = cards
  const hdPrefetched = useRef<Set<string>>(new Set())
  useEffect(() => {
    const findImg = (target: EventTarget | null) => {
      const root = (target as HTMLElement | null)?.closest?.('[role="button"], a, .card-item')
      const img = root ? [...root.querySelectorAll('img')].find(i => i.naturalWidth > 0 && !/grail-frame/.test(i.src)) : null
      return (img as HTMLImageElement) || null
    }
    const prefetch = (img: HTMLImageElement | null) => {
      if (!img) return
      const src = img.getAttribute('src') || ''
      const c = cardsRef.current.find(x => x.thumb === src || x.f === src || cardThumb(x.f) === src)
      const hd = c?.fHd
      if (!hd || hd === c?.f || hdPrefetched.current.has(hd) || hdPrefetched.current.size > 40) return
      hdPrefetched.current.add(hd)
      const pre = new Image(); pre.decoding = 'async'; pre.src = hd
    }
    const down = (e: PointerEvent) => { void import('@/components/Viewer3D').catch(() => {}); const img = findImg(e.target); heroImgRef.current = img; prefetch(img) }
    // survol : on attend que la souris s'arrête 250 ms sur la carte (sinon passer sur toute une rangée téléchargerait toutes les images HD)
    let lastHover: Element | null = null
    let hoverTimer: ReturnType<typeof setTimeout> | undefined
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const root = (e.target as HTMLElement | null)?.closest?.('.card-item, .grail-gilded')
      if (root === lastHover) return
      lastHover = root || null
      if (root) void import('@/components/Viewer3D').catch(() => {})
      clearTimeout(hoverTimer)
      if (root) hoverTimer = setTimeout(() => prefetch(findImg(root)), 250)
    }
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointerover', over, true)
    return () => { clearTimeout(hoverTimer); document.removeEventListener('pointerdown', down, true); document.removeEventListener('pointerover', over, true) }
  }, [])
  const viewerOpen = !!popup
  useEffect(() => {
    const open = viewerOpen
    const wasOpen = viewerWasOpen.current
    viewerWasOpen.current = open
    if (!open || wasOpen) return
    const src = heroImgRef.current
    heroImgRef.current = null
    if (!src || !src.isConnected || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const from = src.getBoundingClientRect()
    if (from.width < 24 || from.bottom < 0 || from.top > window.innerHeight) return
    let raf = 0, tries = 0
    const go = () => {
      const card = document.querySelector('.viewer-card:not(.viewer-ground-shadow)') as HTMLElement | null
      const to = card?.getBoundingClientRect()
      if (!card || !to || to.width < 24) { if (++tries < 20) raf = requestAnimationFrame(go); return }
      const ghost = document.createElement('img')
      ghost.src = src.currentSrc || src.src
      ghost.alt = ''
      ghost.style.cssText = `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;object-fit:cover;pointer-events:none;z-index:2147483000;transform-origin:0 0;will-change:transform`
      document.querySelectorAll('[data-hero-ghost]').forEach(e => e.remove())
      ghost.setAttribute('data-hero-ghost', '1')
      document.body.appendChild(ghost)
      card.style.visibility = 'hidden'
      const done = () => { ghost.remove(); card.style.visibility = '' }
      try {
        ghost.animate(
          [{ transform: 'none' }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})` }],
          { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' },
        ).finished.then(done, done)
      } catch { done() }
    }
    raf = requestAnimationFrame(go)
    return () => { cancelAnimationFrame(raf) }
  }, [viewerOpen])
  // Cartes récemment consultées (pour la page Recherche) : gardées sur l'appareil
  useEffect(() => {
    if (!popup) return
    addRecentCard({ img: popup.f, name: popup.n, set: [popup.y, popup.s].filter(Boolean).join(' '), href: `/galerie/${profile?.slug || userId}?card=${encodeURIComponent(popup.f)}` })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popup])
  const [tradeCard, setTradeCard] = useState<Card | null>(null)
  const [tradeSent, setTradeSent] = useState(false)
  const [showConversionBanner, setShowConversionBanner] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [usingOfflineCache, setUsingOfflineCache] = useState(false)
  const [currentUser, setCurrentUser] = useState<string | null>(null)
  const [privateCards, setPrivateCards] = useState<Set<string>>(new Set())
  const [cardValues, setCardValues] = useState<Map<string, number>>(new Map())
  const [editMode, setEditMode] = useState(false)
  const [qrMode, setQrMode] = useState(false)
  // Export de la galerie : ouvert depuis le menu "..." mais rendu EN DEHORS de ce menu, pour que le menu
  // se referme au clic (avant, il restait affiche derriere/au-dessus de la fenetre d'export)
  const [exportOpen, setExportOpen] = useState(false)
  const [qrSelected, setQrSelected] = useState<Map<string, { url: string; title: string; subtitle: string }>>(new Map())
  const [qrDownloading, setQrDownloading] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState<'collection' | 'objectifs' | 'comments' | 'library' | 'likes' | 'badges'>(() => {
    const t = searchParams.get('tab')
    if (t === 'wishlist' || t === 'pc') return 'objectifs'
    return (t as any) || 'collection'
  })
  const [objectifsSubTab, setObjectifsSubTab] = useState<'pc' | 'wishlist' | 'rainbow'>(
    searchParams.get('tab') === 'wishlist' ? 'wishlist' : 'pc'
  )
  // Indicateur "pilule" anime qui glisse vers l'onglet actif au lieu de
  // chaque bouton gerant seul son propre fond/ombre.
  const tabBtnRefs = useRef<Partial<Record<string, HTMLButtonElement>>>({})
  const tabBarRef = useRef<HTMLDivElement>(null)
  const [tabIndicator, setTabIndicator] = useState<{ left: number; width: number } | null>(null)
  const grailReveal = useScrollReveal<HTMLDivElement>()
  const cardGridReveal = useScrollReveal<HTMLDivElement>()
  const initialBinderId = searchParams.get('binder') ? parseInt(searchParams.get('binder')!, 10) : null
  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set())
  // Aperçu agrandi au survol (desktop uniquement) : les infos texte sont déjà
  // affichées sous chaque vignette, mais dans une grille dense les miniatures
  // restent trop petites pour juger du visuel — pas besoin d'ouvrir le viewer
  // complet juste pour ça.
  // Partage d'une sélection multiple en une seule image (bouton "📤 Partager"
  // de la barre d'actions groupées) — réutilise GalerieExport en le pré-
  // restreignant aux cartes sélectionnées plutôt que toute la galerie.
  const [exportSelectionOpen, setExportSelectionOpen] = useState(false)
  const [exportSelectionKeys, setExportSelectionKeys] = useState<Set<string>>(new Set())
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [bulkNewTag, setBulkNewTag] = useState('')
  const [showBulkNewTag, setShowBulkNewTag] = useState(false)
  // monthlyBadges retired — remplacé par BadgeBox
  const [csvTags, setCsvTags] = useState<Map<string, string>>(new Map())
  // Cartes CSV : disponible_vente n'existe pas sur le CSV lui-même (source externe
  // en lecture seule) - même mécanisme de surcharge que collection_tag, stocké dans
  // carte_tags par (user_id, card_key).
  const [csvVente, setCsvVente] = useState<Map<string, boolean>>(new Map())
  const [grailCards, setGrailCards] = useState<{ card_key: string; position: number }[]>(() => (initialGrailCards ?? []).map((c, i) => ({ card_key: c.image_recto, position: i })))
  const [grailSearch, setGrailSearch] = useState('')
  const [grailIdx, setGrailIdx] = useState(0)   // mobile : cadre affiche (visionneuse)
  const grailTouch = useRef<number | null>(null)
  const grailSearchDebounced = useDebouncedValue(grailSearch, 200)
  const [expandedCollections, setExpandedCollections] = useState<Set<string>>(new Set())
  const [grailPickerOpen, setGrailPickerOpen] = useState(false)
  const [addedCards, setAddedCards] = useState<Set<string>>(new Set())
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [showStats, setShowStats] = useState(false)
  const [actionMenuOpen, setActionMenuOpen] = useState(false)
  const [actionMenuUp, setActionMenuUp] = useState(false)
  const [actionMenuRect, setActionMenuRect] = useState<{ top: number; bottom: number; right: number } | null>(null)
  const [colorPickerUp, setColorPickerUp] = useState(false)
  const [colorPickerLeft, setColorPickerLeft] = useState(false)
  const [colorPickerRect, setColorPickerRect] = useState<DOMRect | null>(null)
  // le panneau d'une collection reste accroche a son crayon quand la page defile (il etait fixe a l'ecran)
  useEffect(() => {
    if (!colorPickerTag) return
    const follow = () => {
      const pen = Array.from(document.querySelectorAll<HTMLElement>('[data-pen]')).find(x => x.dataset.pen === colorPickerTag)
      if (pen) setColorPickerRect(pen.getBoundingClientRect())
    }
    window.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)
    return () => { window.removeEventListener('scroll', follow, true); window.removeEventListener('resize', follow) }
  }, [colorPickerTag])
  const loaderRef = useRef<HTMLDivElement>(null)

  const { user: authUser } = useAuth()
  const isOwner = currentUser === userId

  // 801 · sur téléphone, balayer l'écran à l'horizontale passe à l'onglet voisin (Collection, Classeurs, Objectifs…).
  // Prudent : jamais si le geste commence dans un champ, une fenêtre, une zone qui défile à l'horizontale ou une carte à glisser.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: coarse)').matches) return
    const order = ['collection', 'library', 'objectifs', 'badges', 'comments', ...(isOwner ? ['likes'] : [])] as const
    let start: { x: number; y: number; t: number } | null = null
    const blocked = (el: Element | null): boolean => {
      for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
        const tag = n.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'CANVAS') return true
        if (n.hasAttribute('data-no-tabswipe') || n.getAttribute('role') === 'dialog' || n.classList.contains('da-tabs')) return true
        const st = getComputedStyle(n)
        if ((st.overflowX === 'auto' || st.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true
        if (st.position === 'fixed') return true
      }
      return false
    }
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || document.querySelector('[role="dialog"]')) { start = null; return }
      start = blocked(e.target as Element) ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }
    }
    const onEnd = (e: TouchEvent) => {
      const s0 = start; start = null
      if (!s0 || !e.changedTouches.length) return
      const dx = e.changedTouches[0].clientX - s0.x, dy = e.changedTouches[0].clientY - s0.y
      if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2 || Date.now() - s0.t > 600) return
      setActiveTab(cur => {
        const i = order.indexOf(cur as (typeof order)[number])
        if (i < 0) return cur
        const next = order[Math.max(0, Math.min(order.length - 1, i + (dx < 0 ? 1 : -1)))]
        return next as typeof cur
      })
    }
    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchend', onEnd, { passive: true })
    return () => { document.removeEventListener('touchstart', onStart); document.removeEventListener('touchend', onEnd) }
  }, [isOwner])
  useEffect(() => { if (isOwner) rememberOwnGallery(userId) }, [isOwner, userId]) // retient l'adresse lisible de ta galerie : les liens de navigation évitent la redirection
  const { t, lang } = useLang()
  const { dark } = useTheme()
  // thème de galerie (fond CSS) : choisi par le propriétaire (profiles.galerie_theme) ; ?theme=… permet de l'essayer sans l'enregistrer
  const [themePreview, setThemePreview] = useState<GalleryThemeId | null | undefined>(undefined)
  const [framePreview, setFramePreview] = useState<GalleryFrameId | null | undefined>(undefined)
  const [cardBgPreview, setCardBgPreview] = useState<GalleryCardBgId | null | undefined>(undefined)
  const [themePicker, setThemePicker] = useState(false)
  const [tileMenu, setTileMenu] = useState<Card | null>(null) // menu rapide à l'appui long sur une vignette
  // aperçus en direct du panneau 🎨 (non enregistrés) : couleur de la galerie et équipes favorites
  const [accentPreview, setAccentPreview] = useState<string | undefined>(undefined)
  const [favPreview, setFavPreview] = useState<string[] | undefined>(undefined)
  const [themeSaving, setThemeSaving] = useState(false)
  const isNative = useIsNative()
  const isApp = useIsAppUI()
  const cardParam = searchParams.get('card')
  // Bouton flottant "re-randomiser" : visible seulement si on arrive ici via
  // le bouton "Carte aleatoire" d'une page d'equipe (voir teams/[teamId]/page.tsx),
  // jamais pour un lien de carte partage classique. `rerollTeam` (pas `team`,
  // deja pris par le filtre "equipe" de la galerie plus bas -- une collision
  // de nom faisait passer l'id d'equipe pour une recherche par equipe,
  // filtrant toute la galerie a vide) capture dans un state fige au montage :
  // l'effet de synchronisation URL <-> filtres plus bas reecrit entierement
  // la query string des le chargement et effacerait ce param s'il restait lu
  // depuis l'URL en continu.
  const [randomTeamId] = useState(() => searchParams.get('random') === '1' ? searchParams.get('rerollTeam') : null)
  const [rerolling, setRerolling] = useState(false)
  const rerollRandomTeamCard = async () => {
    if (!randomTeamId || rerolling) return
    setRerolling(true)
    try {
      const res = await fetch(`/api/random-team-card?teamId=${randomTeamId}`)
      if (!res.ok) return
      const { userId: nextUserId, imageUrl } = await res.json()
      router.push(`/galerie/${nextUserId}?card=${encodeURIComponent(imageUrl)}&random=1&rerollTeam=${randomTeamId}`)
    } finally {
      setRerolling(false)
    }
  }

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    try { if (localStorage.getItem('gallery_compact_view') === '1') setCompactView(true) } catch {}
  }, [])
  const toggleCompactView = () => {
    setGridCols(null)
    setCompactView(p => {
      const next = !p
      try { localStorage.setItem('gallery_compact_view', next ? '1' : '0') } catch {}
      return next
    })
  }

  // Sync currentUser avec l'état auth global (AuthProvider) — sans appel réseau
  useEffect(() => {
    setCurrentUser(authUser?.id || null)
  }, [authUser])

  useEffect(() => {
    let cancelled = false
    // Juste après un cold start (Android surtout), le réseau peut ne pas être
    // vraiment prêt : ces requêtes peuvent alors rester bloquées en attente
    // indéfiniment (ni resolve ni reject). Sans filet, la galerie reste
    // figée sur le squelette de chargement pour toujours. On retente donc
    // automatiquement, avec un timeout pour ne pas dépendre d'un rejet
    // explicite (même filet que NativeHomeDashboard).
    let resolvedId = userId
    const init = async (attempt: number) => {
      try {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000))

        if (!uuidRegex.test(userId)) {
          const { data: p } = await Promise.race([
            supabase.from('profiles').select('id').eq('slug', userId).single(),
            timeout,
          ])
          if (cancelled) return
          if (p) resolvedId = p.id
          else { setLoaded(true); return }
        }

        // Les cartes sont demandées tout de suite, sans attendre le profil (qui ne sert qu'au lien CSV et à l'ordre)
        prefetchRef.current = startGalleryPrefetch(resolvedId)

        // Tags + profil en parallèle — pas de getSession() qui peut bloquer/pendre
        const [{ data: tagsData }, { data: profileData }] = await Promise.race([
          Promise.all([
            supabase.from('carte_tags').select('card_key, collection_tag, disponible_vente').eq('user_id', resolvedId),
            supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', resolvedId).single(),
          ]),
          timeout,
        ])
        if (cancelled) return
        const tagsMap = new Map((tagsData || []).map((r: any) => [r.card_key, r.collection_tag]))
        setCsvTags(tagsMap)
        const venteMap = new Map((tagsData || []).map((r: any) => [r.card_key, r.disponible_vente || false]))
        setCsvVente(venteMap)

        if (profileData) {
          setProfile(profileData)
          // Nom/avatar affiches a n'importe qui (info publique, pas de risque a
          // les garder en cache meme pour la galerie de quelqu'un d'autre,
          // contrairement aux cartes qui restent volontairement reservees au
          // propriétaire -- voir plus bas) : sans ca, le fallback hors-ligne
          // en cas d'echec (voir catch ci-dessous) affiche toujours "Collectionneur"
          // generique meme sur une galerie deja visitee avec succes avant.
          try { localStorage.setItem(`gallery-profile-cache-${resolvedId}`, JSON.stringify({ ...profileData, gallery_order: undefined }))   /* l'ordre des cartes (jusqu'à 400 Ko) ne sert pas hors ligne : jamais écrit dans le navigateur */ } catch {}
          loadCSV(profileData.lien_csv ?? null, tagsMap, profileData.gallery_order || [], venteMap)
        }
        else setLoaded(true)
        // badges chargés dans BadgeBox à la demande
        supabase.from('collection_tab_settings').select('tag, color, position, parent').eq('user_id', resolvedId).then(({ data }) => {
          if (data) setTabSettings(new Map(data.map((r: any) => [r.tag, { color: r.color, position: r.position, parent: r.parent ?? null }])))
        })
        supabase.from('grail_cards').select('card_key, position').eq('user_id', resolvedId).order('position').then(({ data }) => {
          if (data) setGrailCards(data)
        })
        ;(async () => {
          // PostgREST plafonne chaque réponse à 1000 lignes (max_rows) même avec un
          // .limit() plus élevé — une galerie populaire dépassant 1000 likes cumulés
          // se faisait tronquer silencieusement, ce qui faisait disparaître le coeur
          // "aimé" sur les cartes likées les plus récemment (celles hors des 1000
          // premières lignes renvoyées, sans tri garanti). Pagination réelle nécessaire,
          // comme pour binder_slots/cartes_manuelles/card_set_entries ailleurs.
          const likesData: { card_key: string; liker_user_id: string }[] = []
          for (let from = 0; ; from += 1000) {
            const { data, error } = await supabase
              .from('card_likes').select('card_key, liker_user_id')
              .eq('gallery_user_id', resolvedId).range(from, from + 999)
            if (error || !data || data.length === 0) break
            likesData.push(...data)
            if (data.length < 1000) break
          }
          // authUser?.id peut être null si l'auth n'est pas encore résolue — liked sera recalculé à la prochaine visite
          const myId = authUser?.id || null
          const map = new Map<string, { count: number; liked: boolean }>()
          for (const l of likesData) {
            const prev = map.get(l.card_key) || { count: 0, liked: false }
            map.set(l.card_key, { count: prev.count + 1, liked: prev.liked || l.liker_user_id === myId })
          }
          setCardLikes(map)
        })()
        loadCommentCounts(resolvedId)
      } catch (e) {
        if (cancelled) return
        // 5 tentatives avec delai croissant (~15s au total) au lieu de 2x1s (~2s) --
        // sur un vrai cold start (reseau/session Supabase encore en train de
        // s'initialiser, surtout natif), 2s peut ne pas suffire et on retombait
        // sur le "Collectionneur" generique meme quand la vraie donnee arrivait
        // juste apres.
        if (attempt < 5) { setTimeout(() => { if (!cancelled) init(attempt + 1) }, 1000 * (attempt + 1)); return }
        console.error('Gallery init error', e)
        // Hors-ligne / requete finalement echouee : au moins afficher le vrai nom
        // et avatar (info publique, deja vue) plutot que le "Collectionneur"
        // generique -- meme mecanisme cote cartes juste en dessous dans loadCSV.
        try {
          const cachedProfile = localStorage.getItem(`gallery-profile-cache-${resolvedId}`)
          if (cachedProfile) setProfile(JSON.parse(cachedProfile))
        } catch {}
        // La requete a echoue avant meme d'atteindre loadCSV (voir plus bas) --
        // son propre filet hors-ligne (fallback sur gallery-cache-${userId})
        // n'a donc pas eu l'occasion de s'executer. Meme repli ici, seulement
        // pour le proprietaire (voir raison dans loadCSV).
        if (isOwner) {
          try {
            const cached = localStorage.getItem(`gallery-cache-${userId}`)
            if (cached) {
              const allCards: Card[] = JSON.parse(cached)
              setCards(allCards)
              setTeams(teamList(allCards.map(d => d.t)))
              setBrands([...new Set(allCards.map(d => d.s).filter(Boolean))].sort())
              setYears([...new Set(allCards.map(d => d.y).filter(Boolean))].sort())
              setCollectionTags([...new Set(allCards.flatMap(d => d.collections || []).filter(Boolean) as string[])].sort())
              setUsingOfflineCache(true)
            }
          } catch {}
        }
        setLoaded(true)
        setCardsLoaded(true) // idem loadCSV : sinon le Grail Wall reste sur son squelette
      }
    }
    init(1)
    return () => { cancelled = true }
  }, [userId])

  useEffect(() => {
    supabase.from('cartes_privees').select('card_key').eq('user_id', uid)
      .then(({ data }) => {
        if (data) setPrivateCards(new Set(data.map((d: any) => d.card_key)))
      })
    supabase.from('card_values').select('card_key,valeur').eq('user_id', uid)
      .then(({ data }) => {
        if (data) setCardValues(new Map(data.map((d: any) => [d.card_key, d.valeur])))
      })
  }, [userId])

  const loadCommentCounts = async (galleryUserId: string) => {
    const { data } = await supabase.from('galerie_comments').select('card_key').eq('galerie_user_id', galleryUserId).not('card_key', 'is', null).limit(2000)
    const map = new Map<string, number>()
    for (const row of data || []) map.set(row.card_key, (map.get(row.card_key) || 0) + 1)
    setCommentCounts(map)
  }

  const togglePrivate = async (cardKey: string) => {
    if (!currentUser || currentUser !== userId) return
    if (privateCards.has(cardKey)) {
      await supabase.from('cartes_privees').delete().eq('user_id', uid).eq('card_key', cardKey)
      setPrivateCards(prev => { const s = new Set(prev); s.delete(cardKey); return s })
    } else {
      await supabase.from('cartes_privees').insert({ user_id: userId, card_key: cardKey })
      setPrivateCards(prev => new Set([...prev, cardKey]))
    }
  }

  // Suppression avec délai d'annulation (8 s, avec compte à rebours visible) : la carte disparaît immédiatement de
  // l'UI, mais la suppression réelle en base n'est déclenchée qu'après le délai
  // (sauf annulation) — évite le côté définitif/anxiogène d'un clic malheureux
  // (surtout avec la confirmation à 2 taps déjà en place). Volontairement pas de
  // "vraie" annulation après coup (delete + reinsert) : ça créerait une nouvelle
  // ligne (nouvel id) et casserait les likes/commentaires déjà liés à l'ancienne.
  const UNDO_DELETE_DELAY_MS = 8000
  const pendingDeletesRef = useRef<Map<string, { card: Card; index: number; timeoutId: ReturnType<typeof setTimeout> }>>(new Map())
  const [undoBanner, setUndoBanner] = useState<{ id: string; nom: string; ids?: string[] } | null>(null)

  const finalizeDeleteCard = async (idManuelle: string, cardKey: string) => {
    const pending = pendingDeletesRef.current.get(idManuelle)
    pendingDeletesRef.current.delete(idManuelle)
    // Le bandeau "Annuler" est effacé ici plutôt que par un 2e minuteur
    // indépendant — les deux étaient réglés sur la même durée à la main,
    // et un changement du délai dans un seul des deux aurait fait
    // disparaître le bouton Annuler avant que la suppression réelle
    // n'ait lieu (ou l'inverse), sans lien garanti entre les deux.
    setUndoBanner(cur => cur?.id === idManuelle ? null : cur)
    try {
      // 1. Suppression de la table des cartes manuelles
      const { error } = await supabase.from('cartes_manuelles').delete().eq('id', idManuelle).eq('user_id', uid)
      if (error) throw error

      // 1bis. Mise à jour classement mensuel + recompte complet de stats_total --
      // appelé APRÈS la suppression (et non avant) : ce endpoint recompte les
      // cartes restantes en base, donc il doit voir la carte déjà partie pour
      // ne pas la recompter par erreur.
      const { data: { session } } = await supabase.auth.getSession()
      fetch('/api/card-added', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
        body: JSON.stringify({ userId, cardId: idManuelle, createdAt: pending?.card.created_at || null }),
      }).catch(e => console.error('[card-added DELETE] stats divergence:', e))

      // 2bis. Libérer sa pochette dans un classeur si elle y était rangée —
      // binder_slots référence card_key en texte libre (pas de FK), donc rien
      // ne le fait automatiquement : sans ça, la pochette restait bloquée à
      // vie, affichant l'image d'une carte qui n'existe plus, en empêchant
      // toute nouvelle carte d'y être placée. La policy RLS de binder_slots
      // restreint déjà la suppression aux classeurs de l'appelant.
      await supabase.from('binder_slots').delete().eq('card_key', cardKey)

      // 2ter. Même chose côté checklist de set — une entrée auto-matchée sur
      // cette carte restait marquée "possédée" pour toujours après suppression
      // de la carte qui le prouvait (rien ne les relie par FK). Seules les
      // entrées auto-matchées (manually_checked=false) sont revues : une
      // coche manuelle reste une déclaration explicite de l'utilisateur,
      // pas quelque chose à annuler automatiquement.
      await supabase.from('user_set_completion').delete().eq('user_id', uid).eq('matched_card_key', cardKey).eq('manually_checked', false)
      await supabase.from('entry_images').delete().eq('user_id', uid).eq('image_url', cardKey)

      // 3. Nettoyage de sa visibilité si elle était en mode privé
      await supabase.from('cartes_privees').delete().eq('user_id', uid).eq('card_key', cardKey)
      setPrivateCards(prev => { const s = new Set(prev); s.delete(cardKey); return s })
    } catch (e: any) {
      toast.error(T('erreurLorsDeLa') + e.message)
      // La carte avait déjà disparu de l'UI de façon optimiste (voir
      // handleDeleteCard) — sans ça, un échec réseau/RLS ici la laissait
      // manquante indéfiniment côté écran alors qu'elle existe toujours en
      // base, jusqu'à un rechargement manuel de la page.
      if (pending) setCards(prev => {
        const next = [...prev]
        next.splice(Math.min(pending.index, next.length), 0, pending.card)
        return next
      })
    }
  }

  const handleDeleteCard = (idManuelle: string, cardKey: string) => {
    if (!currentUser || currentUser !== userId) return
    const index = cards.findIndex(c => c.id_manuelle === idManuelle)
    if (index === -1) return
    const card = cards[index]

    // Mise à jour de l'état local pour faire disparaître l'élément instantanément
    setCards(prev => prev.filter(c => c.id_manuelle !== idManuelle))

    const timeoutId = setTimeout(() => finalizeDeleteCard(idManuelle, cardKey), UNDO_DELETE_DELAY_MS)
    pendingDeletesRef.current.set(idManuelle, { card, index, timeoutId })
    setUndoBanner({ id: idManuelle, nom: card.n })
  }

  const undoDeleteCard = (idManuelle: string) => {
    const pending = pendingDeletesRef.current.get(idManuelle)
    if (!pending) return
    clearTimeout(pending.timeoutId)
    pendingDeletesRef.current.delete(idManuelle)
    setCards(prev => {
      const next = [...prev]
      next.splice(Math.min(pending.index, next.length), 0, pending.card)
      return next
    })
    setUndoBanner(null)
  }

  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false)
  // Repart de zéro dès que la sélection change -- sans ça, confirmer une
  // suppression groupée puis fermer/rouvrir la sélection sur un autre lot de
  // cartes garderait le bouton "Confirmer" affiché sans nouveau clic.
  useEffect(() => { setBulkDeleteConfirm(false) }, [selectedCards])

  // Suppression groupée : réutilise handleDeleteCard carte par carte (même délai
  // d'annulation de 8 s, même nettoyage binder_slots/checklist/visibilité par
  // carte) plutôt que de dupliquer la logique de finalizeDeleteCard. Seule la
  // suppression concerne les cartes manuelles (isManuelle) — les cartes
  // communautaires n'ont pas d'id_manuelle à supprimer, comme pour le bouton
  // de suppression individuel (voir `d.isManuelle && d.id_manuelle` plus bas).
  const bulkDeleteSelected = () => {
    if (!currentUser || currentUser !== userId) return
    const targets = [...selectedCards]
      .map(id => cards.find(c => c.isManuelle && c.id_manuelle === id))
      .filter((c): c is Card => !!c)
    if (targets.length === 0) { setBulkDeleteConfirm(false); return }
    const ids = targets.map(c => c.id_manuelle!)
    for (const card of targets) handleDeleteCard(card.id_manuelle!, card.f)
    setSelectedCards(new Set())
    setBulkDeleteConfirm(false)
    // Un seul bandeau "Annuler" consolidé plutôt qu'un par carte (qui se
    // remplaceraient les uns les autres) -- undoBulkDelete annule chaque
    // suppression individuellement pendant la fenêtre de 5s.
    setUndoBanner({ id: `__bulk__:${ids.join(',')}`, nom: `${targets.length} carte${targets.length > 1 ? 's' : ''}`, ids })
  }

  const undoBulkDelete = (ids: string[]) => {
    for (const id of ids) undoDeleteCard(id)
  }

  // Ajoute les cartes sélectionnées à une collection (appartenance multiple)
  const addSelectedToCollection = async (tag: string) => {
    if (!currentUser || !tag) return
    const rows: { user_id: string; card_key: string; collection: string }[] = []
    for (const id of selectedCards) {
      const card = cards.find(c => (c.isManuelle ? c.id_manuelle : c.f) === id)
      if (card) rows.push({ user_id: currentUser, card_key: card.f, collection: tag })
    }
    if (rows.length === 0) return
    const { error } = await supabase.from('card_collections').upsert(rows, { onConflict: 'user_id,card_key,collection', ignoreDuplicates: true })
    if (error) { toast.error(T('erreurLorsDeL') + error.message); return }
    setCards(prev => prev.map(c => {
      const id = c.isManuelle ? c.id_manuelle : c.f
      if (!id || !selectedCards.has(id)) return c
      const cols = [...new Set([...(c.collections || []), tag])]
      return { ...c, collections: cols, collection_tag: cols[0] || '' }
    }))
    if (!collectionTags.includes(tag)) setCollectionTags(prev => [...prev, tag].sort())
  }

  // Retire les cartes sélectionnées d'une collection spécifique
  const removeSelectedFromCollection = async (tag: string) => {
    if (!currentUser || !tag) return
    const keys: string[] = []
    for (const id of selectedCards) {
      const card = cards.find(c => (c.isManuelle ? c.id_manuelle : c.f) === id)
      if (card) keys.push(card.f)
    }
    if (keys.length === 0) return
    await supabase.from('card_collections').delete().eq('user_id', currentUser).eq('collection', tag).in('card_key', keys)
    setCards(prev => prev.map(c => {
      const id = c.isManuelle ? c.id_manuelle : c.f
      if (!id || !selectedCards.has(id)) return c
      const cols = (c.collections || []).filter(col => col !== tag)
      return { ...c, collections: cols, collection_tag: cols[0] || '' }
    }))
  }

  // Retire les cartes sélectionnées de TOUTES leurs collections
  const removeSelectedFromAllCollections = async () => {
    if (!currentUser) return
    const keys: string[] = []
    for (const id of selectedCards) {
      const card = cards.find(c => (c.isManuelle ? c.id_manuelle : c.f) === id)
      if (card) keys.push(card.f)
    }
    if (keys.length === 0) return
    await supabase.from('card_collections').delete().eq('user_id', currentUser).in('card_key', keys)
    // Nettoie aussi l'ancien champ (cartes manuelles + carte_tags) pour éviter la ré-union au reload
    for (const id of selectedCards) {
      const card = cards.find(c => (c.isManuelle ? c.id_manuelle : c.f) === id)
      if (!card) continue
      if (card.isManuelle && card.id_manuelle) await supabase.from('cartes_manuelles').update({ collection_tag: null }).eq('id', card.id_manuelle)
      else await supabase.from('carte_tags').delete().eq('user_id', currentUser).eq('card_key', card.f)
    }
    setCards(prev => prev.map(c => {
      const id = c.isManuelle ? c.id_manuelle : c.f
      return id && selectedCards.has(id) ? { ...c, collections: [], collection_tag: '' } : c
    }))
  }

  // Met en vente (ou retire de la vente) toutes les cartes sélectionnées d'un coup. Les cartes déjà vendues ne sont pas touchées.
  const bulkSetVente = async (value: boolean) => {
    if (!currentUser) return
    const ids = [...selectedCards].filter(id => { const c = cards.find(x => x.isManuelle && x.id_manuelle === id); return !!c && !c.vendue })
    if (!ids.length) { toast.error(T('aucuneCarteModifiableSelectionnee')); return }
    const patch = value ? { disponible_vente: true } : { disponible_vente: false, prix_vente: null }
    const { error } = await supabase.from('cartes_manuelles').update(patch).in('id', ids).eq('user_id', currentUser)
    if (error) { toast.error(T('erreurLorsDeL') + error.message); return }
    const done = new Set(ids)
    setCards(prev => prev.map(c => c.isManuelle && c.id_manuelle && done.has(c.id_manuelle) ? { ...c, ...patch } : c))
    toast.success(T(value ? 'bulkSellDone' : 'bulkUnsellDone', { v0: String(ids.length) }))
  }

  const startBulkEdit = () => {
    const manualIds = [...selectedCards].filter(id => cards.some(c => c.id_manuelle === id))
    if (!manualIds.length) { toast.error(T('aucuneCarteModifiableSelectionnee')); return }
    const queue = manualIds.join(',')
    router.push(`/galerie/${userId}/editer/${manualIds[0]}?queue=${queue}&qidx=0`)
  }

  const loadCSV = async (url: string | null, tagsMap?: Map<string, string>, galleryOrder: string[] = [], venteMap?: Map<string, boolean>) => {
    try {
      let parsed: Card[] = []
      if (url) {
        // Le CSV et les cartes manuelles sont deux sources independantes -- un
        // echec du fetch CSV (Google Sheets injoignable, CSP, reseau...) ne
        // doit jamais empecher les cartes manuelles (Supabase) de s'afficher.
        // Avant ce try/catch dedie, une erreur ici faisait sauter tout le
        // reste de la fonction jusqu'au catch global, qui ne recharge que le
        // cache hors-ligne -- vu en prod : CSV bloque -> galerie "vide" alors
        // que les cartes manuelles etaient toujours la cote serveur.
        try {
          const r = await fetch(url + '&t=' + Math.floor(Date.now() / 300000))
          const t = await r.text()
          const rows = t.split(/\r?\n/).slice(4)
          parsed = rows.map(row => {
            const c = row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
            if (!c[0] || !c[0].includes('http')) return null
            return {
              f: c[0]?.trim(), b: c[1]?.trim() || c[0]?.trim(),
              n: c[2] || '', t: c[3] || '', y: c[4] || '',
              br: c[5] || '', s: c[6] || '', v: c[7] || '',
              num: c[8] || '', auto: c[9]?.toLowerCase().includes('oui') || false,
              rc: c[10]?.toLowerCase().includes('oui') || false,
              patch: c[11]?.toLowerCase().includes('oui') || false,
              g: c[12] || 'Raw', card_number: c[13]?.trim() || '', isManuelle: false,
              collection_tag: (tagsMap || csvTags).get(c[0]?.trim()) || '',
              disponible_vente: (venteMap || csvVente).get(c[0]?.trim()) || false
            }
          }).filter(Boolean) as Card[]
        } catch (e) {
          console.error('CSV fetch error (cartes manuelles chargees quand meme)', e)
        }
      }

      const mapManuelle = (m: any): Card => ({
        id_manuelle: m.id,
        f: m.image_recto || 'https://placehold.co/300x420?text=No+Image',
        b: m.image_verso || m.image_recto || 'https://placehold.co/300x420?text=No+Image',
        fHd: m.image_recto_hd || undefined, bHd: m.image_verso_hd || undefined,
        prix_vente: m.prix_vente ?? null,
        quantite: m.quantite ?? 1,
        thumb: m.image_recto_thumb || undefined,
        n: m.nom || '', t: m.equipe || '', y: m.annee || '',
        br: m.marque || '', s: m.collection || '', v: m.variation || '',
        num: m.num || '', card_number: m.card_number || '', cert_number: m.cert_number || '', auto: m.auto || false, rc: m.rc || false,
        notes_perso: m.notes_perso || '', notes_perso_public: m.notes_perso_public || false,
        patch: m.patch || false, printing_plate: m.printing_plate || false, g: m.grade || 'Raw', isManuelle: true, beckett_designation: m.beckett_designation || '',
        booklet: m.booklet || false, is_horizontal: m.is_horizontal || false, verso_is_horizontal: m.verso_is_horizontal ?? null, format: m.format || (m.is_horizontal ? 'horizontal' : 'standard'),
        il: m.image_interieur_gauche || '', ir: m.image_interieur_droite || '',
        created_at: m.created_at || '', position: m.position ?? 9999,
        collection_tag: m.collection_tag || '', disponible_vente: m.disponible_vente || false, vendue: m.vendue || false, reservee: !!m.reservee, item_type: m.item_type || 'card',
        storage_binder: m.storage_binder || '', storage_page: m.storage_page ?? null, storage_slot: m.storage_slot || '',
        lien_vinted: m.lien_vinted || '', lien_ebay: m.lien_ebay || '',
        jeu: m.jeu || undefined, rarete: m.rarete || undefined, langue: m.langue || undefined, edition: m.edition || undefined, etat: m.etat || undefined, tcg_ref: m.tcg_ref || undefined,
      })

      // Affiche une liste de cartes prête (fraîche ou gardée en mémoire) : liste, filtres, ouverture de la carte demandée par l'adresse
      const commitCards = (allCards: Card[]) => {
        setCards(allCards)
        setCardsLoaded(true)
        setTeams(teamList(allCards.map(d => d.t)))
        setBrands([...new Set(allCards.map(d => d.s).filter(Boolean))].sort())
        setYears([...new Set(allCards.map(d => d.y).filter(Boolean))].sort())
        setCollectionTags([...new Set(allCards.flatMap(d => d.collections || []).filter(Boolean) as string[])].sort())
        setLoaded(true)
        setUsingOfflineCache(false)
        // searchParams.get() decode deja la valeur — un decodeURIComponent() ici
        // double-decodait le param (symetrique au double-encode corrige plus bas).
        const target = initialCardUrl || cardParam || null
        if (target && !targetOpenedRef.current) {
          const match = allCards.find(c => c.f === target)
          if (match) {
            targetOpenedRef.current = true
            setPopup(match)
            // Nettoie l'URL affichée dans la barre d'adresse : peu importe d'où vient ce
            // lien long (recherche globale, ancienne notification, partage...), on la
            // remplace par le lien court une fois la carte résolue côté client.
            if (!match.id_manuelle) {
              getCsvCardSharePath(userId, match.f).then(path => {
                if (path.startsWith('/c/') && navigator.onLine) router.replace(path)
              })
            }
          }
        }
      }

      const applyAndShow = (manuelles: any[], ccMap: Map<string, string[]>) => {
        const cartesM: Card[] = manuelles.map(mapManuelle)
        const attachCollections = (card: Card) => {
          const legacy = card.collection_tag ? [card.collection_tag] : []
          const cols = [...new Set([...(ccMap.get(card.f) || []), ...legacy])]
          card.collections = cols
          card.collection_tag = cols[0] || ''
        }
        parsed.forEach(attachCollections)
        cartesM.forEach(attachCollections)
        cartesM.sort((a, b) => (a.position ?? 9999) - (b.position ?? 9999))
        const allCards = [...parsed, ...cartesM]
        if (galleryOrder.length > 0) {
          const orderMap = new Map(galleryOrder.map((key, idx) => [key, idx]))
          allCards.sort((a, b) => {
            const pa = orderMap.get(a.id_manuelle || a.f) ?? 99999
            const pb = orderMap.get(b.id_manuelle || b.f) ?? 99999
            return pa - pb
          })
        }
        commitCards(allCards)
      }

      // Premier batch + card_collections en parallèle → affichage immédiat.
      // C'est la requête la plus lourde de la galerie (select('*') sur
      // jusqu'à 1000 cartes) : sans filet, un ralentissement Supabase ici
      // laissait la page figée sur le squelette de chargement indéfiniment,
      // sans jamais tomber dans le catch (une promesse qui ne resout ni ne
      // rejette jamais ne déclenche aucun des deux). Même filet que init()
      // et NativeHomeDashboard : timeout court + peu de tentatives, pour
      // atteindre vite un état stable (donnees ou repli) plutot que de
      // laisser la page paraitre figee pendant ~40s avant de reagir.
      // card_collections : PostgREST plafonne chaque reponse a 1000 lignes
      // (max_rows), meme en service role -- une carte peut appartenir a
      // plusieurs collections, donc un collectionneur actif depasse vite les
      // 1000 lignes (ex: 1200+ pour 770 cartes). Sans pagination, les lignes
      // au-dela du plafond (les plus recentes en pratique) etaient absentes
      // de la reponse : un tag tout juste ajoute semblait "disparaitre au F5"
      // alors qu'il etait bien enregistre en base -- meme piege deja corrige
      // dans /api/set-sync/route.ts, jamais applique ici.
      const fetchAllCardCollections = async (uid: string) => {
        const PAGE = 1000
        const { data: first, count } = await supabase
          .from('card_collections').select('card_key, collection', { count: 'exact' }).eq('user_id', uid).range(0, PAGE - 1)
        const all = [...(first || [])]
        const total = count || 0
        if (total > PAGE) {
          const pageCount = Math.ceil(total / PAGE)
          const rest = await Promise.all(
            Array.from({ length: pageCount - 1 }, (_, i) =>
              supabase.from('card_collections').select('card_key, collection').eq('user_id', uid)
                .range((i + 1) * PAGE, (i + 2) * PAGE - 1).then(r => r.data || [])
            )
          )
          all.push(...rest.flat())
        }
        return all
      }
      const pre = prefetchRef.current
      prefetchRef.current = null
      const fetchFirstBatch = async (attempt: number): Promise<any> => {
        const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 6000))
        try {
          if (attempt === 1 && pre) { // lot déjà demandé au démarrage : on l'attend (au pire, on retombe sur les requêtes d'origine ci-dessous)
            const [fr, cc] = await Promise.race([Promise.all([pre.first, pre.cc]), timeout])
            if (fr.error) throw fr.error
            return [fr, cc]
          }
          return await Promise.race([
            Promise.all([
              supabase.from('cartes_manuelles').select(cardCols(), { count: 'exact' }).eq('user_id', uid).order('created_at', { ascending: true }).range(0, 999),
              fetchAllCardCollections(uid),
            ]),
            timeout,
          ])
        } catch (e) {
          if (cardColsOk && /column|PGRST204|42703/i.test(String((e as { message?: string })?.message || '') + String((e as { code?: string })?.code || ''))) { cardColsOk = false; return fetchFirstBatch(0) } // colonne absente : on repart tout de suite sur « toutes les colonnes »
          if (attempt >= 2) throw e
          await new Promise(r => setTimeout(r, 1000))
          return fetchFirstBatch(attempt + 1)
        }
      }
      // Retour sur une galerie déjà vue dans cet onglet : on l'affiche tout de suite, les données fraîches arrivent ensuite (lib/galleryMem.ts)
      let memCards = galleryMemGet<Card>(userId)
      if (!memCards && isOwner) { // première ouverture de la session : la copie gardée sur l'appareil s'affiche aussitôt (le propriétaire seulement)
        try { const c = localStorage.getItem(`gallery-cache-${userId}`); if (c) { const arr = JSON.parse(c) as Card[]; if (Array.isArray(arr) && arr.length) memCards = arr } } catch { /* copie illisible : chargement normal */ }
      }
      if (memCards) { memShownRef.current = true; commitCards(memCards) }
      const [firstResult, ccRows] = await fetchFirstBatch(1)
      const firstBatch = firstResult.data || []
      const totalCount = firstResult.count || 0
      const ccMap = new Map<string, string[]>()
      for (const r of ccRows || []) {
        const arr = ccMap.get(r.card_key) || []; arr.push(r.collection); ccMap.set(r.card_key, arr)
      }

      // avec une galerie gardée en mémoire, on saute ce premier lot partiel (la grille reculerait à 1000 cartes puis remonterait)
      if (!memCards || totalCount <= 1000) applyAndShow(firstBatch, ccMap)

      // Si plus de 1000 cartes, charge le reste en arrière-plan.
      // Un visiteur (pas le propriétaire) sur une galerie à l'ordre simple (aucune carte repositionnée à la main, pas d'ordre perso) ne reçoit
      // d'abord que les 1000 premières cartes : le reste arrive dès qu'il défile jusqu'au bout, filtre, trie, cherche ou ouvre une carte.
      const orderIsSimple = galleryOrder.length === 0 && !firstBatch.some((m: any) => m.position != null)
      if (totalCount > 1000 && !isOwner && orderIsSimple && !memCards && !(initialCardUrl || cardParam)) {
        const pageCount = Math.ceil(totalCount / 1000)
        loadRestRef.current = async () => {
          loadRestRef.current = null
          const more = await Promise.all(Array.from({ length: pageCount - 1 }, (_, i) =>
            supabase.from('cartes_manuelles').select(cardCols()).eq('user_id', uid).order('created_at', { ascending: true }).range((i + 1) * 1000, (i + 2) * 1000 - 1).then(r => r.data || [])))
          setRestExtra(0)
          applyAndShow([...firstBatch, ...more.flat()], ccMap)
        }
        setRestExtra(totalCount - firstBatch.length)
      } else if (totalCount > 1000) {
        const pageCount = Math.ceil(totalCount / 1000)
        // lots suivants déjà demandés au démarrage si le total correspond ; sinon (ou en cas d'échec) requêtes d'origine
        let prefetched: any[][] | null = null
        try { if (pre && (await pre.total) === totalCount) prefetched = await pre.rest() } catch { prefetched = null }
        const remainingBatches = prefetched ?? await Promise.all(
          Array.from({ length: pageCount - 1 }, (_, i) =>
            supabase.from('cartes_manuelles').select(cardCols()).eq('user_id', uid).order('created_at', { ascending: true }).range((i + 1) * 1000, (i + 2) * 1000 - 1).then(r => r.data || [])
          )
        )
        applyAndShow([...firstBatch, ...remainingBatches.flat()], ccMap)
      }
    } catch (e) {
      console.error('CSV error', e)
      // Hors-ligne / requête échouée : si c'est la galerie du propriétaire, on
      // retombe sur la dernière copie mise en cache plutôt que d'afficher du vide.
      if (isOwner && !memShownRef.current) {
        try {
          const cached = localStorage.getItem(`gallery-cache-${userId}`)
          if (cached) {
            const allCards: Card[] = JSON.parse(cached)
            setCards(allCards)
            setTeams(teamList(allCards.map(d => d.t)))
            setBrands([...new Set(allCards.map(d => d.s).filter(Boolean))].sort())
            setYears([...new Set(allCards.map(d => d.y).filter(Boolean))].sort())
            setCollectionTags([...new Set(allCards.flatMap(d => d.collections || []).filter(Boolean) as string[])].sort())
            setUsingOfflineCache(true)
          }
        } catch {}
      }
      setLoaded(true)
      // Sans ça le Grail Wall restait sur son squelette gris pour toujours hors
      // ligne (grailLoading = grailCards.length>0 && !cardsLoaded) : seul le
      // chemin réussi (applyAndShow) levait ce drapeau.
      setCardsLoaded(true)
    }
  }

  // Cache hors-ligne + widget écran d'accueil pour le propriétaire de la galerie.
  // Séparé de applyAndShow() car isOwner (dérivé de l'auth, résolue en parallèle
  // du chargement des cartes) peut encore valoir false au moment où les cartes
  // arrivent en premier — cet effet se redéclenche quand isOwner devient vrai.
  // La carte ajoutée en dernier. Avant : une copie + un tri complet de toutes les cartes (avec des dates recalculées à chaque comparaison)
  // à CHAQUE affichage de la galerie, même pour un visiteur ; avec des milliers de cartes c'était un gros coût à chaque action à l'écran.
  // Maintenant : un seul passage, et seulement quand la liste des cartes change. Même résultat (en cas d'égalité, la première reste choisie).
  const lastAddedCard = useMemo(() => {
    let best: Card | undefined, bestT = -Infinity
    for (const c of cards) {
      if (!c.created_at) continue
      const t = new Date(c.created_at).getTime()
      if (t > bestT) { bestT = t; best = c }
    }
    return best
  }, [cards])
  const lastAddedKey = lastAddedCard ? `${lastAddedCard.f}_${cards.length}` : `_${cards.length}`

  useEffect(() => {
    if (!isOwner || !loaded || cards.length === 0) return
    // Copie hors ligne : le navigateur plafonne le stockage local à ~5 Mo. Avec des milliers de cartes la copie dépasse ce plafond et
    // l'écriture échouait en silence, après avoir sérialisé toute la galerie pour rien (plusieurs centaines de ms). On estime donc la taille
    // sur un échantillon et on n'essaie que si ça peut tenir (la copie précédente, plus petite, reste alors en place).
    // écrite quelques secondes plus tard, une fois la liste complète : en plein chargement elle bloquait l'écran
    const copie = setTimeout(() => {
      try {
        const sample = cards.slice(0, 40)
        const per = JSON.stringify(sample).length / Math.max(1, sample.length)
        if (per * cards.length <= 4_500_000) localStorage.setItem(`gallery-cache-${userId}`, JSON.stringify(cards))
      } catch {}
    }, 3000)
    if (lastAddedCard) {
      updateGalleryWidget({
        imageUrl: lastAddedCard.f,
        playerName: lastAddedCard.n || t('gallery_default_gallery_name'),
        totalCards: cards.length,
        galleryUrl: `https://www.memorabilius.fr/galerie/${userId}`,
        team: lastAddedCard.t || '',
        year: lastAddedCard.y || '',
        rc: !!lastAddedCard.rc,
        auto: !!lastAddedCard.auto,
        patch: !!lastAddedCard.patch,
      })
    }
    return () => clearTimeout(copie)
  }, [isOwner, loaded, lastAddedKey, userId])

  // Les chiffres de l'accueil, de l'annuaire et du classement sont enregistrés dans le profil ; la galerie, elle, connaît le vrai nombre (cartes manuelles + CSV).
  // Quand la liste est entièrement chargée, on aligne le profil dessus pour que l'accueil affiche toujours le même total que la galerie.
  // Garde-fous : jamais sur une liste partielle, et jamais si un CSV est lié mais n'a rien donné (sinon le total serait sous-compté).
  useEffect(() => {
    if (!isOwner || !loaded || restExtra !== 0 || cards.length === 0 || !profile?.id) return
    if (profile.lien_csv && !cards.some(c => !c.id_manuelle)) return
    // Le total enregistré dans le profil ne peut être écrit que par le serveur (règle de sécurité) : on retient donc aussi, sur cet appareil, le nombre que la galerie vient de compter,
    // pour que l'accueil affiche le même chiffre qu'elle (cartes manuelles + CSV).
    try { localStorage.setItem(`gallery-count-${profile.id}`, String(cards.length)) } catch { /* rien */ }
    const st = { stats_total: cards.length, stats_rc: cards.filter(c => c.rc).length, stats_auto: cards.filter(c => c.auto).length, stats_patch: cards.filter(c => c.patch).length, stats_num: cards.filter(c => !!c.num && String(c.num).trim() !== '').length }
    if (st.stats_total === profile.stats_total && st.stats_rc === profile.stats_rc && st.stats_auto === profile.stats_auto && st.stats_patch === profile.stats_patch && st.stats_num === profile.stats_num) return
    void supabase.from('profiles').update({ ...st, stats_updated_at: new Date().toISOString() }).eq('id', profile.id)
      .then(({ error }) => { if (!error) setProfile((p: any) => (p ? { ...p, ...st } : p)) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner, loaded, restExtra, cards.length, profile?.id, profile?.lien_csv, profile?.stats_total])

  // Index des cartes par image (pour le Grail Wall) : calculé une fois par changement de liste, pas à chaque affichage
  const grailMap = useMemo(() => new Map(cards.map(c => [c.f, c])), [cards])

  // Garde la liste à jour en mémoire (voir lib/galleryMem.ts) : une modification locale (prix, suppression…) y est donc aussi
  useEffect(() => { if (loaded && cardsLoaded && !usingOfflineCache) galleryMemSet(userId, cards) }, [cards, loaded, cardsLoaded, usingOfflineCache, userId])

  const gallerySports = useMemo(() => {
    const set = new Set<Sport>()
    for (const c of cards) { const sp = inferSportFromTeamName(c.t); if (sp) set.add(sp) }
    return [...set].sort()
  }, [cards])

  const filtered = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean)
    const matchCols = new Set<string>()
    if (fCollectionTag) {
      matchCols.add(fCollectionTag)
      for (const [tag, s] of tabSettings) if (s.parent === fCollectionTag) matchCols.add(tag)
    }
    const f = cards.filter(d => {
      if (!isOwner && privateCards.has(d.f)) return false
      // Le texte libre ne cherchait que dans le nom/variation -- une collection ("Bazooka"...) ou une marque
      // ("Topps"...) tapee dans la recherche intelligente ne matchait donc jamais, meme si la carte l'avait bien.
      // Chaque mot doit se retrouver quelque part (nom, variation, collection, marque) :
      // "erving mosaic" = joueur ET collection, pas la phrase exacte collee.
      let hay = words.length ? HAY_CACHE.get(d) : ''
      if (hay === undefined) {
        hay = (d.n + ' ' + d.v + ' ' + d.s + ' ' + d.br + (d.jeu ? ' ' + [d.card_number, d.rarete, d.langue, d.edition, d.etat, getTcgGame(d.jeu)?.label].filter(Boolean).join(' ') : '')).toLowerCase()
        HAY_CACHE.set(d, hay)
      }
      return (
        words.every(w => hay.includes(w)) &&
        (!fJeu || (fJeu === 'sport' ? !d.jeu : fJeu === 'tcg' ? !!d.jeu : d.jeu === fJeu)) &&
        (!fSport || inferSportFromTeamName(d.t) === fSport) &&
        (!fTeamDebounced || d.t.toLowerCase().includes(fTeamDebounced.toLowerCase())) &&
        (!fBrandDebounced || d.s.toLowerCase().includes(fBrandDebounced.toLowerCase())) &&
        // "2023" doit aussi matcher une annee de saison stockee "2023-24" (pas seulement une egalite stricte)
        (!fYear || d.y === fYear || d.y.startsWith(fYear)) &&
        (!fCollectionTag || (d.collections || []).some(c => matchCols.has(c))) &&
        (!activeFilters.rc || d.rc) &&
        (!activeFilters.auto || d.auto) &&
        (!activeFilters.patch || d.patch) &&
        (!activeFilters.num || d.num !== '') &&
        ((numMax == null && numMin == null) || (() => { const m = (d.num || '').match(/\/(\d+)$/); if (!m) return false; const v = parseInt(m[1]); return (numMax == null || v <= numMax) && (numMin == null || v >= numMin) })()) &&
        (!filterPrivate || privateCards.has(d.f)) &&
        (!filterVente || d.disponible_vente) &&
        (!filterMemo || (d.item_type && d.item_type !== 'card'))
      )
    })
    // un seul collateur partagé : localeCompare(…, options) en recréait un à chaque comparaison (très lent sur des milliers de cartes)
    const collator = new Intl.Collator(undefined, { sensitivity: 'base' })
    const cmp = (a: string, b: string) => collator.compare(a, b)
    const lastName = (n: string) => n.trim().split(' ').slice(-1)[0] || n
    const val = (d: Card) => cardValues.get(d.f) ?? -Infinity
    const applySort = (key: string, a: Card, b: Card): number => {
      switch (key) {
        case 'n':          return cmp(lastName(a.n), lastName(b.n)) || cmp(a.n, b.n)
        case 'n_desc':     return cmp(lastName(b.n), lastName(a.n)) || cmp(b.n, a.n)
        case 't':          return cmp(a.t, b.t)
        case 'y':          return cmp(a.y, b.y)
        case 'y_desc':     return cmp(b.y, a.y)
        case 's':          return cmp(a.s, b.s)
        case 'v':          return cmp(a.v, b.v)
        case 'g':          return cmp(a.g, b.g)
        case 'valeur':     return val(b) - val(a)
        case 'valeur_desc':return val(a) - val(b)
        case 'num_asc': {
          const na = numValue(a.num) ?? Infinity
          const nb = numValue(b.num) ?? Infinity
          return na - nb
        }
        case 'card_num_asc': {
          const na = cardNumValue(a.card_number) ?? Infinity
          const nb = cardNumValue(b.card_number) ?? Infinity
          return na !== nb ? na - nb : cmp(a.card_number || '', b.card_number || '')
        }
        case 'card_num_desc': {
          const na = cardNumValue(a.card_number) ?? Infinity
          const nb = cardNumValue(b.card_number) ?? Infinity
          return na !== nb ? nb - na : cmp(b.card_number || '', a.card_number || '')
        }
        case 'date_desc': return (b.created_at || '').localeCompare(a.created_at || '')
        case 'date_asc':  return (a.created_at || '').localeCompare(b.created_at || '')
        default:           return 0
      }
    }
    return [...f].sort((a, b) => {
      if (pinTeam) {
        const aPin = hasTeam(a.t, pinTeam)
        const bPin = hasTeam(b.t, pinTeam)
        if (aPin && !bPin) return -1
        if (!aPin && bPin) return 1
      }
      const primary = applySort(sortBy, a, b)
      if (primary !== 0 || sortBy2 === 'none') return primary
      return applySort(sortBy2, a, b)
    })
  }, [cards, search, fSport, fTeamDebounced, fBrandDebounced, fYear, fCollectionTag, activeFilters, numMax, numMin, filterPrivate, filterVente, filterMemo, privateCards, isOwner, sortBy, sortBy2, pinTeam, cardValues, tabSettings])

  const filteredStats = useMemo(() => ({
    rc:   filtered.filter(c => c.rc).length,
    auto: filtered.filter(c => c.auto).length,
    num:  filtered.filter(c => c.num !== '').length,
    patch: filtered.filter(c => c.patch).length,
  }), [filtered])

  // Vue chronologie : regroupe les cartes filtrees par mois d'ajout, toujours
  // du plus recent au plus ancien (independamment du tri choisi pour la
  // grille -- c'est le seul interet de cette vue). Les cartes sans date
  // (import CSV ancien) rejoignent un groupe "Date inconnue" en dernier.
  const timelineGroups = useMemo(() => {
    const withDate = filtered.filter(c => c.created_at)
    const withoutDate = filtered.filter(c => !c.created_at)
    withDate.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    const groups: { key: string; label: string; cards: Card[] }[] = []
    for (const c of withDate) {
      const d = new Date(c.created_at!)
      const key = `${d.getFullYear()}-${d.getMonth()}`
      let g = groups.find(g => g.key === key)
      if (!g) {
        const label = d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : lang === 'de' ? 'de-DE' : 'en-US', { month: 'long', year: 'numeric' })
        g = { key, label: label.charAt(0).toUpperCase() + label.slice(1), cards: [] }
        groups.push(g)
      }
      g.cards.push(c)
    }
    if (withoutDate.length > 0) groups.push({ key: 'none', label: t('gallery_timeline_no_date'), cards: withoutDate })
    return groups
  }, [filtered, lang, t])

  // Petit flash visuel quand une stat du header change (ex: carte ajoutee) —
  // fait remarquer ce qui vient de bouger plutot que de changer silencieusement.
  // tant que toutes les cartes ne sont pas là, les compteurs gardent les totaux déjà connus du profil (pas de retour à zéro à l'écran)
  const partial = !loaded || !cardsLoaded || restExtra > 0
  const known = (v: unknown, live: number) => (partial && typeof v === 'number' ? v : live)
  const vTotal = !loaded || (!cardsLoaded && !restExtra) ? known(profile?.stats_total, filtered.length) : filtered.length + restExtra
  const vRc = known(profile?.stats_rc, filteredStats.rc)
  const vAuto = known(profile?.stats_auto, filteredStats.auto)
  const vNum = known(profile?.stats_num, filteredStats.num)
  const vPatch = known(profile?.stats_patch, filteredStats.patch)
  const totalFlash = useFlashOnChange(vTotal)
  const rcFlash = useFlashOnChange(vRc)
  const autoFlash = useFlashOnChange(vAuto)
  const numFlash = useFlashOnChange(vNum)
  const patchFlash = useFlashOnChange(vPatch)
  const countMs = initialProfile ? 0 : 700 // totaux déjà dans la page envoyée : pas d'animation qui repartirait de zéro
  const totalCount = useCountUp(vTotal, countMs)
  const rcCount = useCountUp(vRc, countMs)
  const autoCount = useCountUp(vAuto, countMs)
  const numCount = useCountUp(vNum, countMs)
  const patchCount = useCountUp(vPatch, countMs)

  // "Top X% des collectionneurs" -- reutilise profiles.stats_total (deja
  // maintenu a jour partout ailleurs, ex. annuaire) via deux COUNT legers
  // plutot que de recuperer/comparer les stats de tous les collectionneurs
  // cote client. Affiche pour n'importe quel profil consulte, pas seulement
  // le sien.
  const [percentile, setPercentile] = useState<number | null>(null)
  useEffect(() => {
    if (!profile || profile.stats_total == null) { setPercentile(null); return }
    let cancelled = false
    ;(async () => {
      const [{ count: better }, { count: total }] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }).gt('stats_total', profile.stats_total),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).not('stats_total', 'is', null),
      ])
      if (cancelled || !total) return
      setPercentile(Math.max(1, Math.round((((better || 0)) / total) * 100)))
    })()
    return () => { cancelled = true }
  }, [profile?.stats_total])

  // Volontairement PAS `[filtered]` : `filtered` recalcule (nouvelle
  // référence) a chaque `setCards()`, y compris un simple glisser-deposer
  // pour reordonner - ca renvoyait l'utilisateur en page 1 (donc en haut)
  // a chaque deplacement de carte. On ne reinitialise la page que quand un
  // critere de filtre/tri change reellement.
  useEffect(() => { setPage(1) }, [search, fJeu, fSport, fTeamDebounced, fBrandDebounced, fYear, fCollectionTag, activeFilters, filterPrivate, filterVente, filterMemo, sortBy, sortBy2, pinTeam])

  useEffect(() => {
    const ids = new Set(cards.map(getCardId))
    if (prevCardIdsRef.current) {
      const added = [...ids].filter(id => !prevCardIdsRef.current!.has(id))
      if (added.length > 0) {
        setJustAddedIds(new Set(added))
        const timer = setTimeout(() => setJustAddedIds(new Set()), 1300)
        prevCardIdsRef.current = ids
        return () => clearTimeout(timer)
      }
    }
    prevCardIdsRef.current = ids
  }, [cards])

  // Repositionne l'indicateur d'onglet actif — au changement d'onglet et au
  // redimensionnement (les onglets scrollent horizontalement sur mobile).
  useEffect(() => {
    const measure = () => {
      const btn = tabBtnRefs.current[activeTab]
      const bar = tabBarRef.current
      if (!btn || !bar) return
      const barRect = bar.getBoundingClientRect()
      const btnRect = btn.getBoundingClientRect()
      setTabIndicator({ left: btnRect.left - barRect.left + bar.scrollLeft, width: btnRect.width })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [activeTab, isOwner])

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && displayed.length < filtered.length) {
        setPage(p => p + 1)
      }
    }, { threshold: 0.1 })
    if (loaderRef.current) observer.observe(loaderRef.current)
    return () => observer.disconnect()
  }, [displayed, filtered])

  useEffect(() => {
    setDisplayed(filtered.slice(0, page * PAGE_SIZE))
  }, [page, filtered])

  // Galerie par tranches : le reste des cartes arrive dès qu'il est utile (fin de grille proche, filtre, tri, recherche, carte ouverte, chronologie)
  useEffect(() => {
    if (!loadRestRef.current) return
    const touched = !!(search || fJeu || fSport || fTeam || fBrand || fYear || fCollectionTag || numMax != null || numMin != null || filterPrivate || filterVente || filterMemo
      || activeFilters.rc || activeFilters.auto || activeFilters.patch || activeFilters.num || sortBy !== 'default' || sortBy2 !== 'none' || pinTeam || viewMode !== 'grid')
    const nearEnd = displayed.length >= cards.length - PAGE_SIZE * 2
    if (touched || nearEnd || popup || storyIdx !== null) void loadRestRef.current()
  }, [restExtra, displayed, cards.length, search, fJeu, fSport, fTeam, fBrand, fYear, fCollectionTag, numMax, numMin, filterPrivate, filterVente, filterMemo, activeFilters, sortBy, sortBy2, pinTeam, viewMode, popup, storyIdx])

  // ── Grille : nombre de colonnes mémorisé (pincement) ──
  useEffect(() => {
    const t = window.setTimeout(() => {
      try { const v = Number(localStorage.getItem('mb_grid_cols')); if (v >= 1 && v <= 6) setGridCols(v) } catch { /* stockage indisponible */ }
    }, 0)
    return () => window.clearTimeout(t)
  }, [])
  const gridTouchStart = (e: React.TouchEvent) => {
    pinchRef.current = e.touches.length === 2 ? Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY) : null
  }
  const gridTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 2 || pinchRef.current === null) return
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
    const ratio = d / pinchRef.current
    if (ratio > 1.3 || ratio < 0.77) {
      pinchRef.current = d
      setGridCols(c => {
        const cur = c ?? (compactView ? 3 : 2)
        const next = Math.min(6, Math.max(1, cur + (ratio > 1 ? -1 : 1)))
        try { localStorage.setItem('mb_grid_cols', String(next)) } catch { /* rien */ }
        return next
      })
    }
  }

  // ── Saut rapide (barre au bord de l'écran) quand le tri est par nom ou par année ──
  const jumpKind: 'n' | 'y' | null = sortBy === 'n' || sortBy === 'n_desc' ? 'n' : sortBy === 'y' || sortBy === 'y_desc' ? 'y' : null
  const jumpKeys = useMemo(() => {
    if (!jumpKind) return [] as Array<{ key: string; idx: number }>
    const seen = new Set<string>()
    const out: Array<{ key: string; idx: number }> = []
    filtered.forEach((c, i) => {
      let k: string
      if (jumpKind === 'n') {
        // m\u00eame cl\u00e9 que le tri \u00ab Joueur A\u2192Z \u00bb : la premi\u00e8re lettre du NOM DE FAMILLE (dernier mot)
        const last = (c.n || '').trim().split(' ').slice(-1)[0] || c.n || ''
        const ch = last.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().charAt(0).toUpperCase()
        k = /[A-Z]/.test(ch) ? ch : '#'
      } else {
        const m = String(c.y || '').match(/\d{4}/)
        k = m ? m[0] : '—'
      }
      if (!seen.has(k)) { seen.add(k); out.push({ key: k, idx: i }) }
    })
    return out
  }, [filtered, jumpKind])
  const jumpTo = (idx: number) => {
    setPage(p => Math.max(p, Math.floor(idx / PAGE_SIZE) + 2))
    let tries = 0
    const go = () => {
      const el = gridRef.current?.children[idx] as HTMLElement | undefined
      if (el) { el.scrollIntoView({ block: 'start' }); return }
      if (++tries < 14) window.setTimeout(go, 90)
    }
    window.setTimeout(go, 60)
  }

  // ── Mémoire de position : garder sa place au retour arrière, et proposer de reprendre là où on s'était arrêté ──
  const scrollKey = `galerie_${userId}`
  const lastOpenedRef = useRef('')
  useEffect(() => { if (popup) { lastOpenedRef.current = popup.n; saveScroll(scrollKey, { n: displayedLenRef.current, card: popup.n }) } }, [popup, scrollKey])
  const displayedLenRef = useRef(0)
  useEffect(() => { displayedLenRef.current = displayed.length }, [displayed.length])
  const backRef = useRef<boolean | null>(null)
  if (backRef.current === null && typeof window !== 'undefined') backRef.current = arrivedByBack()
  const [resumeOffer, setResumeOffer] = useState<{ y: number; n: number; card: string } | null>(null)
  useEffect(() => {
    let timer: number | undefined
    const onScroll = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => saveScroll(scrollKey, { n: displayedLenRef.current, card: lastOpenedRef.current }), 150)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); window.clearTimeout(timer) }
  }, [scrollKey])
  const restoredRef = useRef(false)
  useEffect(() => {
    if (!loaded || restoredRef.current) return
    restoredRef.current = true
    const saved = readScroll(scrollKey)
    if (!saved || saved.y < 200) return
    if (backRef.current && Date.now() - saved.at < 30 * 60 * 1000) {
      if (saved.n) setPage(Math.max(1, Math.ceil(saved.n / PAGE_SIZE)))
      scrollToWhenReady(saved.y)
    } else if (isOwner && saved.y > 1500 && Date.now() - saved.at < 7 * 24 * 3600 * 1000) {
      const t = window.setTimeout(() => setResumeOffer({ y: saved.y, n: saved.n || 0, card: saved.card || '' }), 600)
      return () => window.clearTimeout(t)
    }
  }, [loaded, scrollKey, isOwner])
  const resumeNow = () => {
    if (!resumeOffer) return
    if (resumeOffer.n) setPage(Math.max(1, Math.ceil(resumeOffer.n / PAGE_SIZE)))
    scrollToWhenReady(resumeOffer.y)
    setResumeOffer(null)
  }
  const dismissResume = () => { clearScroll(scrollKey); setResumeOffer(null) }

  // ── Cartes « À compléter » (créées par l'ajout en lot sans nom identifié) ──
  const todoIds = useMemo(
    () => (isOwner ? cards.filter(c => c.id_manuelle && (c.n || '').trim().toLowerCase() === 'carte à compléter').map(c => c.id_manuelle as string) : []),
    [cards, isOwner]
  )

  const urlSearchRef = useRef<string | null>(null)
  useEffect(() => {
    if (!loaded) return
    const typing = urlSearchRef.current !== null && urlSearchRef.current !== search
    urlSearchRef.current = search
    const sp = new URLSearchParams()
    // tab/binder ne sont pas geres par cet effet (lui ne connait que les filtres
    // de la collection) -- sans les reporter explicitement, ce replace() les
    // effacait de l'URL des le premier filtre/tri touche apres avoir ouvert un
    // classeur. Au F5 suivant, plus aucune trace du classeur ouvert : retour
    // silencieux sur l'onglet Collection (signale "ca nous ramene sur Ma
    // galerie"). tab vient de l'etat (source de verite cote GalerieClient) ;
    // binder vient de l'URL courante, que BinderLibrary maintient lui-meme
    // via syncBinderUrl.
    if (activeTab === 'objectifs') sp.set('tab', objectifsSubTab)
    else if (activeTab !== 'collection') sp.set('tab', activeTab)
    const binderParam = searchParams.get('binder')
    if (binderParam) sp.set('binder', binderParam)
    const pageParam = searchParams.get('page')
    if (pageParam) sp.set('page', pageParam)
    if (search) sp.set('q', search)
    if (fJeu) sp.set('jeu', fJeu)
    if (fTeamDebounced) sp.set('team', fTeamDebounced)
    if (fBrandDebounced) sp.set('brand', fBrandDebounced)
    if (fYear) sp.set('year', fYear)
    if (fCollectionTag) sp.set('tag', fCollectionTag)
    if (sortBy !== 'default') sp.set('sort', sortBy)
    if (sortBy2 !== 'none') sp.set('sort2', sortBy2)
    if (pinTeam) sp.set('pin', pinTeam)
    if (filterVente) sp.set('vente', '1')
    // URLSearchParams.set()/.toString() encode deja la valeur — un encodeURIComponent()
    // ici double-encodait le param (%2F devenait %252F). A chaque render qui
    // re-declenchait cet effet, le param divergeait un peu plus de ce que la lecture
    // attendait, ce qui pouvait faire boucler la resynchronisation popup <-> URL
    // (carte qui apparait/disparait en boucle, notamment apres un F5 sur un viewer ouvert).
    if (popup?.f) sp.set('card', popup.f)
    const str = sp.toString()
    const next = str ? `?${str}` : window.location.pathname
    // Hors ligne, router.replace declenche une requete serveur (RSC) qui echoue :
    // Next recharge alors la page en entier -- la fiche carte clignote et ne s'ouvre
    // jamais. history.replaceState met a jour l'URL (et useSearchParams) sans reseau.
    // Toujours history.replaceState (jamais router.replace) : router.replace redemandait la page au serveur à chaque
    // ouverture / modification de carte, ce qui re-rendait la galerie et faisait clignoter le viewer.
    const write = () => { if (next !== (window.location.search || window.location.pathname)) window.history.replaceState(window.history.state, '', next) }
    // changer l'adresse fait tout redessiner : pendant qu'on tape un nom, elle n'est mise à jour qu'une fois la saisie posée
    if (!typing) { write(); return }
    const timer = setTimeout(write, 900)
    return () => clearTimeout(timer)
  }, [loaded, search, fJeu, fTeamDebounced, fBrandDebounced, fYear, fCollectionTag, sortBy, sortBy2, pinTeam, filterVente, popup?.f, activeTab, objectifsSubTab])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!popup) return
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      // Don't steal arrows from inputs
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return
      e.preventDefault()
      const idx = filtered.findIndex(c => c.f === popup.f)
      if (idx === -1) return
      const next = e.key === 'ArrowRight' ? idx + 1 : idx - 1
      if (next >= 0 && next < filtered.length) setPopup(filtered[next])
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [popup, filtered])

  useEffect(() => {
    if (!grailPickerOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setGrailPickerOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [grailPickerOpen])

  // Raccourci "/" pour aller directement à la recherche sans prendre la souris
  // (courant sur les sites avec beaucoup de contenu à filtrer) — ignoré si on
  // est déjà en train de taper ailleurs (input/textarea/contenteditable), sinon
  // taper "/" dans un autre champ volerait le focus au milieu de la frappe.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/') return
      const target = e.target as HTMLElement
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return
      e.preventDefault()
      searchInputRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 500)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const toggleFilter = (k: keyof typeof activeFilters) => setActiveFilters(p => ({ ...p, [k]: !p[k] }))

  const getCardId = (c: Card) => c.id_manuelle || c.f

  // Prepare les cartes selectionnees en mode Multi-QR pour la page d'etiquettes
  // de vente imprimables -- reutilise la meme selection plutot que d'en creer
  // une seconde, separee. Passe par sessionStorage (pas de limite d'URL, et le
  // payload -- images en base ou juste des dizaines de cartes -- resterait trop
  // gros pour un querystring) plutot qu'un aller-retour base de donnees.
  const openSaleLabels = () => {
    if (qrSelected.size === 0) return
    const items = [...qrSelected.entries()].map(([cardId, { url, title, subtitle }]) => {
      const card = cards.find(c => getCardId(c) === cardId)
      return {
        url, title, subtitle,
        image: card?.f || '',
        value: card ? cardValues.get(card.f) ?? null : null,
      }
    })
    try { sessionStorage.setItem('mb_sale_labels', JSON.stringify(items)) } catch {}
    router.push(`/galerie/${userId}/etiquettes`)
  }

  const toggleQrCard = async (d: Card) => {
    const cardId = getCardId(d)
    if (qrSelected.has(cardId)) {
      setQrSelected(prev => { const next = new Map(prev); next.delete(cardId); return next })
      return
    }
    const url = d.id_manuelle ? `/s/${d.id_manuelle}` : await getCsvCardSharePath(userId, d.f)
    setQrSelected(prev => {
      const next = new Map(prev)
      next.set(cardId, {
        url,
        title: d.n,
        subtitle: [d.y, d.br, d.s].filter(Boolean).join(' · '),
      })
      return next
    })
  }

  const downloadQrCodes = async () => {
    if (qrSelected.size === 0 || qrDownloading) return
    setQrDownloading(true)
    try {
      const [{ default: QRCode }, { default: JSZip }] = await Promise.all([
        import('qrcode'),
        import('jszip'),
      ])
      const BRAND = '#003DA6'
      const phys = 880
      const lgW = 640, lgH = 144, lpad = 12, bR = 32

      const logo = new Image()
      logo.src = '/memorabilius-logo-qr-hd.png'
      await logo.decode().catch(() => {})

      function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
        ctx.beginPath()
        ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y)
        ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r)
        ctx.arcTo(x + w, y + h, x + w - r, y + h, r); ctx.lineTo(x + r, y + h)
        ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r)
        ctx.arcTo(x, y, x + r, y, r); ctx.closePath()
      }

      const zip = new JSZip()
      for (const [, { url, title, subtitle }] of qrSelected.entries()) {
        const fullUrl = `https://www.memorabilius.fr${url.startsWith('/') ? url : '/' + url}`

        const qrCanvas = document.createElement('canvas')
        await QRCode.toCanvas(qrCanvas, fullUrl, {
          width: phys, margin: 2, errorCorrectionLevel: 'H' as const,
          color: { dark: BRAND, light: '#ffffff' },
        })

        const ctx = qrCanvas.getContext('2d')!
        const cx = phys / 2, cy = phys / 2
        ctx.fillStyle = 'white'
        rrect(ctx, cx - lgW / 2 - lpad, cy - lgH / 2 - lpad, lgW + lpad * 2, lgH + lpad * 2, bR + lpad)
        ctx.fill()
        ctx.fillStyle = BRAND
        rrect(ctx, cx - lgW / 2, cy - lgH / 2, lgW, lgH, bR)
        ctx.fill()
        if (logo.complete && logo.naturalWidth > 0) {
          ctx.save()
          rrect(ctx, cx - lgW / 2, cy - lgH / 2, lgW, lgH, bR)
          ctx.clip()
          ctx.drawImage(logo, cx - lgW / 2, cy - lgH / 2, lgW, lgH)
          ctx.restore()
        }

        const lines: { text: string; size: number; weight: string; color: string }[] = [
          { text: title, size: 38, weight: '800', color: '#111111' },
          ...(subtitle ? [{ text: subtitle, size: 28, weight: '600', color: '#555555' }] : []),
        ]
        const lineH = 52, topPad = 32, botPad = 40
        const out = document.createElement('canvas')
        out.width = phys
        out.height = phys + topPad + lines.length * lineH + botPad
        const octx = out.getContext('2d')!
        octx.fillStyle = '#ffffff'; octx.fillRect(0, 0, out.width, out.height)
        octx.drawImage(qrCanvas, 0, 0)
        octx.textAlign = 'center'; octx.textBaseline = 'top'
        let ty = phys + topPad
        for (const l of lines) {
          octx.font = `${l.weight} ${l.size}px -apple-system, BlinkMacSystemFont, sans-serif`
          octx.fillStyle = l.color
          octx.fillText(l.text, phys / 2, ty, phys - 40)
          ty += lineH
        }

        const blob = await new Promise<Blob>(resolve => out.toBlob(b => resolve(b!), 'image/png'))
        const filename = `qr-${(title || 'carte').replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`
        zip.file(filename, blob)
      }

      const content = await zip.generateAsync({ type: 'blob' })
      await saveOrShareFile(content, 'qr-codes.zip')
    } finally {
      setQrDownloading(false)
    }
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  )

  const saveGalleryOrder = async (cardList: Card[]) => {
    if (!isOwner) return
    // Cartes ajoutées à la main : l'ordre est enregistré carte par carte (colonne position), sans grande liste dans le profil.
    // Galerie CSV (cartes sans identifiant) ou si l'enregistrement échoue : ancien mode (liste dans le profil).
    if (cardList.length > 0 && cardList.every(c => !!c.id_manuelle)) {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const r = await fetch('/api/gallery-order', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (session?.access_token || '') }, body: JSON.stringify({ ids: cardList.map(c => c.id_manuelle) }) })
        if (r.ok) return
      } catch { /* on retombe sur l'ancien mode */ }
    }
    const order = cardList.map(getCardId)
    await supabase.from('profiles').update({ gallery_order: order }).eq('id', userId)
  }

  const applyCurrentSortAsDefault = async () => {
    const filteredIds = new Set(filtered.map(getCardId))
    const rest = cards.filter(c => !filteredIds.has(getCardId(c)))
    const newCards = [...filtered, ...rest]
    setCards(newCards)
    setSortBy('default')
    setSortBy2('none')
    await saveGalleryOrder(newCards)
  }

  const toggleCardSelection = (cardId: string) => {
    setSelectedCards(prev => {
      const next = new Set(prev)
      if (next.has(cardId)) next.delete(cardId); else next.add(cardId)
      return next
    })
  }

  // Sélection multiple par glisser (long press sur une carte puis glisser le doigt
  // sur les autres) : évite de devoir taper chaque carte une à une pour une
  // sélection groupée. paintedRef évite de re-traiter la même carte à chaque
  // événement de déplacement ; paintAddModeRef fixe si on ajoute ou retire de la
  // sélection pour tout le geste, décidé par l'état de la toute première carte.
  const paintedRef = useRef<Set<string>>(new Set())
  const paintAddModeRef = useRef(true)
  const startPaintSelect = (d: Card) => {
    hapticTap()
    const id = getCardId(d)
    if (!editMode) setEditMode(true)
    const willSelect = !selectedCards.has(id)
    paintAddModeRef.current = willSelect
    paintedRef.current = new Set([id])
    setSelectedCards(prev => { const next = new Set(prev); if (willSelect) next.add(id); else next.delete(id); return next })
  }
  const paintMoveScheduledRef = useRef(false)
  const paintMovePosRef = useRef({ x: 0, y: 0 })
  const handlePaintMove = (x: number, y: number) => {
    // touchmove peut arriver des dizaines de fois/seconde ; document.elementFromPoint
    // force un hit-test synchrone sur le thread principal à chaque appel — sans
    // ce throttle par frame, glisser sur les cartes saccadait sur les appareils
    // Android bas/moyen de gamme (natif via Capacitor WebView). La position la
    // plus récente est gardée à part pour ne traiter que le dernier point de
    // chaque frame, pas le premier (sinon un doigt qui va vite "saute" des cartes).
    paintMovePosRef.current = { x, y }
    if (paintMoveScheduledRef.current) return
    paintMoveScheduledRef.current = true
    requestAnimationFrame(() => {
      paintMoveScheduledRef.current = false
      const { x, y } = paintMovePosRef.current
      const el = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('[data-card-id]')
      const id = el?.getAttribute('data-card-id')
      if (!id || paintedRef.current.has(id)) return
      paintedRef.current.add(id)
      hapticTap()
      setSelectedCards(prev => { const next = new Set(prev); if (paintAddModeRef.current) next.add(id); else next.delete(id); return next })
    })
  }
  const handlePaintEnd = () => { paintedRef.current = new Set(); paintMoveScheduledRef.current = false }

  // 261 · Partager depuis le menu rapide : appli native = feuille de partage du système ; sinon partage du navigateur, à défaut lien copié
  const shareTile = async (d: Card) => {
    setTileMenu(null)
    if (isNative) { await shareCardNative(d); return }
    try {
      const path = d.id_manuelle ? `/s/${d.id_manuelle}` : await getCsvCardSharePath(userId, d.f)
      const url = `https://www.memorabilius.fr${path}`
      if (navigator.share) await navigator.share({ title: d.n, url })
      else { await navigator.clipboard.writeText(url); toast.success(T('lienCopie')) }
    } catch { /* partage annulé */ }
  }
  const shareCardNative = async (d: Card) => {
    if (!isNative) return
    hapticTap()
    try {
      const path = d.id_manuelle ? `/s/${d.id_manuelle}` : await getCsvCardSharePath(userId, d.f)
      const { Share } = await import('@capacitor/share')
      await Share.share({
        title: d.n,
        url: `https://www.memorabilius.fr${path}`,
      })
    } catch {}
  }

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveDragId(null)
    if (!over || active.id === over.id) return

    const movedId = active.id as string
    const targetId = over.id as string
    const isMulti = selectedCards.has(movedId) && selectedCards.size > 1

    if (isMulti) {
      // Retire toutes les cartes sélectionnées puis les réinsère après la cible
      const sel = new Set(selectedCards)
      const selList = cards.filter(c => sel.has(getCardId(c)))
      const rest = cards.filter(c => !sel.has(getCardId(c)))
      const insertAfter = rest.findIndex(c => getCardId(c) === targetId)
      const pos = insertAfter === -1 ? rest.length : insertAfter + 1
      const newCards = [...rest.slice(0, pos), ...selList, ...rest.slice(pos)]
      setCards(newCards)
      saveGalleryOrder(newCards)
      setSelectedCards(new Set())
    } else {
      const movedIdx = cards.findIndex(c => getCardId(c) === movedId)
      const targetIdx = cards.findIndex(c => getCardId(c) === targetId)
      if (movedIdx === -1 || targetIdx === -1) return
      const newCards = arrayMove(cards, movedIdx, targetIdx)
      setCards(newCards)
      saveGalleryOrder(newCards)
    }
  }

  const grailSearchResults = useMemo(() => {
    if (grailSearchDebounced.trim().length === 0) return []
    const q = grailSearchDebounced.toLowerCase()
    return cards.filter(c => {
      if (grailCards.some(g => g.card_key === c.f)) return false
      return c.n.toLowerCase().includes(q) || c.v.toLowerCase().includes(q) ||
             c.s.toLowerCase().includes(q) || (c.t || '').toLowerCase().includes(q) ||
             (c.br || '').toLowerCase().includes(q)
    })
  }, [grailSearchDebounced, cards, grailCards])

  const gridRef = useRef<HTMLDivElement>(null)

  // Cascade d'apparition des toutes premieres cartes au tout premier affichage
  // de la grille (pas a chaque changement de filtre/tri ensuite).
  const [initialCascadeDone, setInitialCascadeDone] = useState(false)
  useEffect(() => {
    if (loaded && displayed.length > 0 && !initialCascadeDone) {
      const id = setTimeout(() => setInitialCascadeDone(true), 700)
      return () => clearTimeout(id)
    }
  }, [loaded, displayed.length, initialCascadeDone])

  // FLIP : quand le tri/filtre change l'ordre des cartes, on les fait glisser
  // vers leur nouvelle position au lieu d'un saut brut. Ignoré pendant un drag
  // (dnd-kit gère déjà ses propres transforms dans ce cas) et en reduced-motion.
  const prevCardRectsRef = useRef<Map<string, DOMRect>>(new Map())
  useLayoutEffect(() => {
    const container = gridRef.current
    if (!container || activeDragId) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // au-delà de deux pages (ou au doigt, où les cartes hors écran ne sont pas mises en page), mesurer toutes les cartes à chaque
    // chargement de la suite figeait le défilement : pas de glissement
    if (displayed.length > 48 || window.matchMedia('(pointer: coarse)').matches) {
      prevCardRectsRef.current = new Map()
      // hauteur de contenu moyenne des premières cartes (contain-intrinsic-size ne compte ni la marge intérieure ni le cadre). Une seule fois par
      // largeur de grille, et après l'affichage : mesurer tout de suite obligeait à mettre toute la page en page une fois de plus.
      if (!window.matchMedia('(pointer: coarse)').matches) return
      let timer: ReturnType<typeof setTimeout> | undefined
      const mesurer = () => {
        const largeur = String(container.clientWidth)
        if (container.dataset.cardHw === largeur) return
        const sample = Array.from(container.querySelectorAll<HTMLElement>('[data-card-id]')).slice(0, 6)
        sample.forEach(el => { el.style.contentVisibility = 'visible' })
        const heights = sample.map(el => { const s = getComputedStyle(el); return el.offsetHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth) }).filter(h => h > 40)
        sample.forEach(el => { el.style.contentVisibility = '' })
        if (heights.length) { container.style.setProperty('--card-h', `${Math.round(heights.reduce((a, b) => a + b, 0) / heights.length)}px`); container.dataset.cardHw = largeur }
      }
      const image = requestAnimationFrame(() => { timer = setTimeout(mesurer, 0) })   // juste après le premier affichage
      return () => { cancelAnimationFrame(image); clearTimeout(timer) }
    }
    const els = Array.from(container.querySelectorAll<HTMLElement>('[data-card-id]'))
    const newRects = new Map<string, DOMRect>()
    els.forEach(el => { const id = el.dataset.cardId; if (id) newRects.set(id, el.getBoundingClientRect()) })
    els.forEach(el => {
      const id = el.dataset.cardId
      if (!id) return
      const oldRect = prevCardRectsRef.current.get(id)
      const newRect = newRects.get(id)
      if (!oldRect || !newRect) return
      const dx = oldRect.left - newRect.left
      const dy = oldRect.top - newRect.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return
      el.style.transition = 'none'
      el.style.transform = `translate(${dx}px, ${dy}px)`
      requestAnimationFrame(() => {
        el.style.transition = 'transform 0.28s ease'
        el.style.transform = ''
      })
    })
    prevCardRectsRef.current = newRects
  }, [displayed, activeDragId])

  // Equipe de la carte : logo si l'equipe existe encore ; sinon (Seattle SuperSonics, New Jersey Nets...) un monogramme aux couleurs de l'equipe
  const teamBarColor = (name?: string | null): string | null => {
    const tm = getTeamByName(name)
    if (tm) return tm.color
    const nt = nationalTeam(name); if (nt) return nt.color
    const rt = raceTeam(name); if (rt) return rt.color
    const ti = teamInfo(name)
    if (!ti) return null
    const dark0 = (h: string) => { const n = parseInt(h.replace('#', '').slice(0, 6), 16); return ((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255) < 120 }
    return dark0(ti.primary) ? ti.secondary : ti.primary
  }
  const teamMark = (name?: string | null, size = 17, cls = 'gc-logo'): React.ReactNode => {
    const tm = getTeamByName(name)
    if (tm) return <span className={cls}><TeamBadge teamId={tm.id} size={size} /></span>
    const nt = nationalTeam(name)
    if (nt) return <span className={cls} title={nt.name}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={flagUrl(nt.code)} alt={nt.name} width={size} height={size} loading="lazy" style={{ width: size, height: size, objectFit: 'cover', borderRadius: '50%', display: 'block' }} /></span>
    const rt = raceTeam(name)
    if (rt) return <span className={cls} title={rt.name}><RaceLogo team={rt} size={size} /></span>
    const h = historicLogo(name)
    if (!h) return null
    if (h.src || h.base) return <span className={cls}><HistLogoImg src={h.src} base={h.base} name={name || ''} size={size} /></span>
    if (h.franchise) return <span className={cls} title={name || ''}><TeamBadge teamId={h.franchise} size={size} /></span>
    return null
  }

  const getTags = (d: Card) => (
    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', minHeight: 28 }}>
      {d.item_type && d.item_type !== 'card' && <span style={{ fontSize: 9, fontWeight: 900, padding: '3px 6px', borderRadius: 4, background: '#7b1fa2', color: 'white' }}>🏆 MÉMO</span>}
      <div style={{ flex: '1 1 0', minWidth: 0 }}>
        <CardTagBadges rc={d.rc} auto={d.auto} patch={d.patch} num={!!d.num} numText={d.num} size="md" />
      </div>
      {d.printing_plate && <span style={{ fontSize: 9, fontWeight: 900, padding: '3px 6px', borderRadius: 4, background: '#111827', color: 'white' }}>PLATE</span>}
    </div>
  )

  const accent = accentPreview ?? (profile?.couleur_bordure || '#003DA6')
  const favShown: string[] = favPreview ?? (Array.isArray(profile?.favorite_teams) ? profile.favorite_teams : [])

  const resolveColor = (c: string) => isGradient(c) ? c.match(/#[0-9a-fA-F]{6}/)?.[0] || accent : c
  const byPos = (a: string, b: string) => {
    const pa = tabSettings.get(a)?.position ?? 999
    const pb = tabSettings.get(b)?.position ?? 999
    return pa !== pb ? pa - pb : a.localeCompare(b)
  }
  const parentOf = (t: string) => tabSettings.get(t)?.parent || null
  // Union avec tabSettings (collection_tab_settings), pas juste les tags presents sur
  // des cartes : une collection videe de toutes ses cartes une a une (jamais supprimee
  // via le bouton dedie) restait definie en base mais invisible ici -- tout en restant
  // proposable dans le selecteur d'ajout de tag sur une carte (CollectionTagSelect, qui
  // lit collection_tab_settings). Union pour que les deux endroits restent coherents :
  // la collection reste visible (vide) et donc trouvable/supprimable depuis la galerie.
  const allDefinedTags = [...new Set([...collectionTags, ...tabSettings.keys()])]
  const isSub = (t: string) => { const p = parentOf(t); return !!p && allDefinedTags.includes(p) }
  const principals = allDefinedTags.filter(t => !isSub(t)).sort(byPos)
  const getChildren = (tag: string) => allDefinedTags.filter(t => parentOf(t) === tag).sort(byPos)
  const getDescendants = (tag: string): string[] => { const ch = getChildren(tag); return [...ch, ...ch.flatMap(c => getDescendants(c))] }
  const saveTabSetting = async (tag: string, patch: { color?: string; position?: number; parent?: string | null }) => {
    const cur = tabSettings.get(tag) || { color: accent, position: 0 }
    const next = { ...cur, ...patch }
    setTabSettings(prev => new Map(prev).set(tag, next))
    await supabase.from('collection_tab_settings').upsert({ user_id: userId, tag, color: next.color, position: next.position, parent: next.parent ?? null }, { onConflict: 'user_id,tag' })
  }
  const handleDragOver = (e: React.DragEvent, overTag: string) => {
    e.preventDefault()
    if (!draggedTag || draggedTag === overTag) return
    if (dragLastOverRef.current === overTag) return
    dragLastOverRef.current = overTag
    const dragParent = parentOf(draggedTag)
    const overParent = parentOf(overTag)
    const newMap = new Map(tabSettings)
    if (!dragParent && !overParent) {
      const order = principals.map(t => t)
      const fromIdx = order.indexOf(draggedTag)
      const toIdx = order.indexOf(overTag)
      if (fromIdx === -1 || toIdx === -1) return
      order.splice(fromIdx, 1)
      order.splice(toIdx, 0, draggedTag)
      order.forEach((tag, i) => {
        newMap.set(tag, { ...(newMap.get(tag) || { color: accent }), position: i })
      })
    } else if (dragParent && dragParent === overParent) {
      const siblings = getChildren(dragParent)
      const order = siblings.map(t => t)
      const fromIdx = order.indexOf(draggedTag)
      const toIdx = order.indexOf(overTag)
      if (fromIdx === -1 || toIdx === -1) return
      order.splice(fromIdx, 1)
      order.splice(toIdx, 0, draggedTag)
      order.forEach((tag, i) => {
        newMap.set(tag, { ...(newMap.get(tag) || { color: accent }), position: i })
      })
    } else {
      return
    }
    setTabSettings(newMap)
  }
  const handleDragEnd = async () => {
    dragLastOverRef.current = null
    if (!draggedTag) return
    const dragParent = parentOf(draggedTag)
    if (!dragParent) {
      const allUpdates = principals.map((tag, i) => ({
        user_id: userId, tag,
        color: tabSettings.get(tag)?.color || accent,
        position: tabSettings.get(tag)?.position ?? i,
      }))
      await supabase.from('collection_tab_settings').upsert(allUpdates, { onConflict: 'user_id,tag' })
    } else {
      const siblings = getChildren(dragParent)
      const allUpdates = siblings.map((tag, i) => ({
        user_id: userId, tag,
        color: tabSettings.get(tag)?.color || accent,
        position: tabSettings.get(tag)?.position ?? i,
        parent: dragParent,
      }))
      await supabase.from('collection_tab_settings').upsert(allUpdates, { onConflict: 'user_id,tag' })
    }
    setDraggedTag(null)
  }
  const renderTagPill = (tag: string, depth: number): React.ReactNode => {
    const settings = tabSettings.get(tag)
    const tabColor = settings?.color || accent
    const children = getChildren(tag)
    const hasChildren = children.length > 0
    const isActive = fCollectionTag === tag
    const isChildActive = children.includes(fCollectionTag)
    const highlighted = isActive || isChildActive
    const isDragging = draggedTag === tag
    const forbidden = new Set([tag, ...getDescendants(tag)])
    const candidates = allDefinedTags.filter(t => !forbidden.has(t))
    return (
      <div key={tag}>
        <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          <button
            className={highlighted ? 'gf-ch on' : 'gf-ch'}
            onClick={(e) => {
              e.stopPropagation()
              // Sur mobile le toucher sur le crayon ✎ arrive parfois sur le bouton lui-meme (la cible n'est pas le crayon) :
              // on regarde donc ou est tombe le doigt, et on ouvre le menu si c'est sur le crayon.
              const pen = (e.currentTarget as HTMLElement).querySelector('.gf-edit') as HTMLElement | null
              if (isOwner && pen) {
                const r = pen.getBoundingClientRect()
                if (e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8) {
                  setColorPickerUp((window.innerHeight - r.bottom) < r.top)
                  setColorPickerLeft(r.left < window.innerWidth * 0.5)
                  setColorPickerRect(r)
                  setColorPickerTag(colorPickerTag === tag ? null : tag)
                  setRenameValue(tag)
                  setDeleteTagConfirm(null)
                  return
                }
              }
              setFCollectionTag(isActive ? '' : tag)
              setColorPickerTag(null)
            }}
            draggable={isOwner}
            onDragStart={() => { dragLastOverRef.current = null; setDraggedTag(tag) }}
            onDragOver={(e) => handleDragOver(e, tag)}
            onDragEnd={handleDragEnd}
            style={{
              padding: depth > 0 ? '4px 9px' : '5px 10px', borderRadius: 20,
              cursor: isOwner && depth === 0 ? 'grab' : 'pointer',
              fontSize: depth > 0 ? 10 : 11, fontWeight: 700, transition: '0.15s',
              opacity: isDragging ? 0.4 : 1,
              background: highlighted ? tabColor : (dark ? '#2a2a2a' : '#f0f0f0'),
              color: highlighted ? 'white' : (dark ? '#ccc' : '#555'),
              border: `2px solid ${highlighted ? tabColor : resolveColor(tabColor) + '55'}`,
              display: 'inline-flex', alignItems: 'center', gap: 5,
            }}
          >
            {!highlighted && <span style={{ width: 8, height: 8, borderRadius: '50%', background: tabColor, flexShrink: 0 }} />}
            {tag}
            {hasChildren && depth === 0 && (
              <span style={{ fontSize: 9, opacity: 0.8, marginLeft: 1 }}>{isChildActive ? '▾' : '▸'}</span>
            )}
            {isOwner && (
              <span
                className="gf-edit"
                data-pen={tag}
                onClick={(e) => {
                  e.stopPropagation()
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
                  // Ouvre du cote (haut/bas) qui a le plus de place reelle, plutot qu'un
                  // seuil fixe sur la position de l'ancre -- sur une page courte (peu/pas
                  // de cartes, rien a scroller en dessous), l'ancien seuil choisissait
                  // quand meme "vers le bas" et le panneau (haut avec tous les themes
                  // equipe) depassait le bas de la fenetre sans moyen de l'atteindre.
                  setColorPickerUp((window.innerHeight - r.bottom) < r.top)
                  setColorPickerLeft(r.left < window.innerWidth * 0.5)
                  setColorPickerRect(r)
                  setColorPickerTag(colorPickerTag === tag ? null : tag)
                  setRenameValue(tag)
                  setDeleteTagConfirm(null)
                }}
                title={T('modifierCetteCollection')}
                style={{
                  width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
                  background: highlighted ? 'rgba(255,255,255,0.3)' : tabColor,
                  color: 'white', fontSize: 9, fontWeight: 900,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', lineHeight: 1, transition: 'background 0.15s',
                  marginLeft: 2,
                }}
              >✎</span>
            )}
          </button>
          {colorPickerTag === tag && colorPickerRect && (() => {
            // Largeur/position calculees en JS avec clamp explicite -- plutot
            // que de compter sur min()/calc() CSS (signale peu fiable sur
            // certaines WebView Android) : chiffres numeriques purs, comme
            // deja fait pour la loupe de l'outil de gradation.
            const popupWidth = Math.min(220, window.innerWidth - 16)
            const left = Math.max(8, Math.min(
              window.innerWidth - popupWidth - 8,
              colorPickerLeft ? colorPickerRect.left : colorPickerRect.right - popupWidth,
            ))
            // Bornee par l'espace reellement disponible du cote choisi (haut ou bas de
            // l'ancre), pas par une fraction fixe de la fenetre -- sinon sur une page
            // courte le panneau pouvait deborder sous le bord de la fenetre sans aucun
            // moyen (scroll page ou interne) de revoir/atteindre le bas du panneau.
            const popupMaxHeight = Math.max(160, (colorPickerUp ? colorPickerRect.top : window.innerHeight - colorPickerRect.bottom) - 20)
            return createPortal(
            <>
              {/* Overlay invisible pour fermer au clic exterieur */}
              <div onClick={() => setColorPickerTag(null)} style={{ position: 'fixed', inset: 0, zIndex: 99 }} />
              {/* Portale sur document.body : le conteneur des etiquettes a
                  `overflowX: auto` (donc overflowY implicitement clippe par la
                  spec CSS) -- une popup position:absolute a l'interieur etait
                  recoupee des qu'elle depassait, notamment sur mobile quand la
                  page elle-meme n'a pas assez de hauteur pour scroller (une
                  seule carte). fixed + coordonnees ecran + scroll interne. */}
              <div onClick={e => e.stopPropagation()} style={{
                position: 'fixed',
                left,
                ...(colorPickerUp ? { bottom: window.innerHeight - colorPickerRect.top + 6 } : { top: colorPickerRect.bottom + 6 }),
                background: dark ? '#1e1e1e' : 'white', borderRadius: 12, padding: 10, boxShadow: dark ? '0 8px 30px rgba(0,0,0,0.5)' : '0 8px 30px rgba(0,0,0,0.18)', border: dark ? '1px solid #333' : 'none', zIndex: 100000, width: popupWidth, maxWidth: popupWidth, maxHeight: popupMaxHeight, overflowY: 'auto', overflowX: 'hidden',
              }}>
              <input
                value={renameValue}
                onChange={e => setRenameValue(e.target.value)}
                onKeyDown={async e => {
                  if (e.key === 'Escape') { setColorPickerTag(null); return }
                  if (e.key !== 'Enter') return
                  const newName = renameValue.trim()
                  if (!newName || newName === tag) { setColorPickerTag(null); return }
                  await Promise.all([
                    supabase.from('card_collections').update({ collection: newName }).eq('user_id', uid).eq('collection', tag),
                    supabase.from('cartes_manuelles').update({ collection_tag: newName }).eq('user_id', uid).eq('collection_tag', tag),
                    supabase.from('carte_tags').update({ collection_tag: newName }).eq('user_id', uid).eq('collection_tag', tag),
                  ])
                  const cur = tabSettings.get(tag)
                  await supabase.from('collection_tab_settings').delete().eq('user_id', uid).eq('tag', tag)
                  if (cur) await supabase.from('collection_tab_settings').upsert({ user_id: userId, tag: newName, color: cur.color, position: cur.position, parent: cur.parent ?? null }, { onConflict: 'user_id,tag' })
                  await supabase.from('collection_tab_settings').update({ parent: newName }).eq('user_id', uid).eq('parent', tag)
                  setTabSettings(prev => {
                    const m = new Map(prev)
                    if (cur) m.set(newName, cur); m.delete(tag)
                    for (const [k, v] of m) if (v.parent === tag) m.set(k, { ...v, parent: newName })
                    return m
                  })
                  setCollectionTags(prev => [...new Set(prev.map(t => t === tag ? newName : t))].sort())
                  setCards(prev => prev.map(c => {
                    if (!(c.collections || []).includes(tag)) return c
                    const cols = [...new Set((c.collections || []).map(t => t === tag ? newName : t))]
                    return { ...c, collections: cols, collection_tag: cols[0] || '' }
                  }))
                  if (fCollectionTag === tag) setFCollectionTag(newName)
                  setColorPickerTag(null)
                }}
                style={{ width: '100%', marginBottom: 8, padding: '5px 10px', borderRadius: 8, border: `2.5px solid ${isGradient(tabColor) ? 'transparent' : tabColor}`, fontSize: 11, fontWeight: 700, color: dark ? '#eee' : '#333', textAlign: 'center', outline: 'none', boxSizing: 'border-box', fontFamily: 'Inter, sans-serif', background: dark ? '#2a2a2a' : 'white' }}
              />
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
                {TAB_COLORS.map(c => (
                  <button key={c} onClick={() => { saveTabSetting(tag, { color: c }); setColorPickerTag(null) }}
                    style={{ width: 20, height: 20, borderRadius: '50%', background: c, border: tabColor === c ? '2.5px solid #111' : '2px solid transparent', cursor: 'pointer', padding: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                ))}
              </div>
              <div style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#aaa', marginBottom: 5 }}>{T('degrades')}</div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
                {TAB_GRADIENTS.map(g => (
                  <button key={g.value} onClick={() => { saveTabSetting(tag, { color: g.value }); setColorPickerTag(null) }}
                    title={g.label}
                    style={{ width: 36, height: 20, borderRadius: 4, background: g.value, border: tabColor === g.value ? '2.5px solid #111' : '2px solid transparent', cursor: 'pointer', padding: 0 }} />
                ))}
              </div>
              <div style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#aaa', marginBottom: 5 }}>{T('themesEquipe')}</div>
              <div style={{ display: 'flex', gap: 3, marginBottom: 6 }}>
                {(['NBA', 'NHL', 'MLB', 'NFL'] as const).map(s => (
                  <button key={s} onClick={() => setTeamThemeSport(s)} style={{
                    fontSize: 8, fontWeight: 800, padding: '2px 6px', borderRadius: 4,
                    background: teamThemeSport === s ? '#003DA6' : (dark ? '#333' : '#eee'),
                    color: teamThemeSport === s ? 'white' : (dark ? '#aaa' : '#555'),
                    border: 'none', cursor: 'pointer',
                  }}>{s}</button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
                {TEAM_THEMES.filter(t => t.sport === teamThemeSport).map(t => (
                  <button key={t.label} onClick={() => { saveTabSetting(tag, { color: t.value }); setColorPickerTag(null) }}
                    title={t.label}
                    style={{ width: 44, height: 20, borderRadius: 4, background: t.value, border: tabColor === t.value ? '2.5px solid #111' : '2px solid transparent', cursor: 'pointer', padding: 0, position: 'relative', overflow: 'hidden' }}>
                    <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 6, fontWeight: 900, color: 'rgba(255,255,255,0.9)', textShadow: '0 1px 2px rgba(0,0,0,0.6)', letterSpacing: 0 }}>{t.label}</span>
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#aaa', marginBottom: 5 }}>Collection parente</div>
              <select
                value={parentOf(tag) || ''}
                onChange={e => saveTabSetting(tag, { parent: e.target.value || null })}
                style={{ width: '100%', marginBottom: 8, padding: '5px 8px', borderRadius: 8, border: dark ? '1.5px solid #444' : '1.5px solid #ddd', fontSize: 11, fontWeight: 700, color: dark ? '#eee' : '#333', background: dark ? '#2a2a2a' : 'white', outline: 'none', boxSizing: 'border-box' }}
              >
                <option value="">{T('aucunePrincipale')}</option>
                {candidates.map(p => (
                  <option key={p} value={p}>{T('dans', { v0: p })}</option>
                ))}
              </select>
              {/* Zone "supprimer" collee en bas du panneau : le panneau defile en interne, le bouton restait
                  hors de vue (en bas) sur les petits ecrans */}
              <div style={{ position: 'sticky', bottom: -10, margin: '0 -10px -10px', padding: '4px 10px 10px', background: dark ? '#1e1e1e' : 'white' }}>
              {deleteTagConfirm === tag ? (
                <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 8 }}>
                  <p style={{ fontSize: 10, color: '#e53935', fontWeight: 700, margin: '0 0 6px' }}>{T('supprimerLesCartesNe', { v0: tag })}</p>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={async () => {
                      await supabase.from('card_collections').delete().eq('user_id', uid).eq('collection', tag)
                      await supabase.from('cartes_manuelles').update({ collection_tag: null }).eq('user_id', uid).eq('collection_tag', tag)
                      await supabase.from('carte_tags').update({ collection_tag: null }).eq('user_id', uid).eq('collection_tag', tag)
                      await supabase.from('collection_tab_settings').delete().eq('user_id', uid).eq('tag', tag)
                      setTabSettings(prev => { const m = new Map(prev); m.delete(tag); return m })
                      setCollectionTags(prev => prev.filter(t => t !== tag))
                      setCards(prev => prev.map(c => {
                        if (!(c.collections || []).includes(tag)) return c
                        const cols = (c.collections || []).filter(t => t !== tag)
                        return { ...c, collections: cols, collection_tag: cols[0] || '' }
                      }))
                      if (fCollectionTag === tag) setFCollectionTag('')
                      setColorPickerTag(null); setDeleteTagConfirm(null)
                    }} style={{ flex: 1, background: '#e53935', color: 'white', border: 'none', borderRadius: 6, padding: '5px 0', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>
                      {T('confirmer')}
                    </button>
                    <button onClick={() => setDeleteTagConfirm(null)} style={{ flex: 1, background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#ccc' : '#555', border: 'none', borderRadius: 6, padding: '5px 0', fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
                      {T('annuler')}
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setDeleteTagConfirm(tag)} style={{ width: '100%', border: 'none', background: 'none', color: '#e53935', fontSize: 10, fontWeight: 700, cursor: 'pointer', paddingTop: 6, borderTop: '1px solid #f5f5f5', textAlign: 'left' }}>
                  {T('supprimerCetteCollection')}
                </button>
              )}
              </div>
              </div>
            </>,
            document.body,
          )
          })()}
        </div>
      </div>
    )
  }
  const activeParent = fCollectionTag
    ? principals.find(p => p === fCollectionTag || getChildren(p).includes(fCollectionTag))
    : null
  const activeChildren = activeParent ? getChildren(activeParent) : []
  const activeParentColor = activeParent ? resolveColor(tabSettings.get(activeParent)?.color || accent) : accent

  // Au-dela de 6 tags de collection, la rangee devient tres longue sur un profil
  // avec beaucoup de sous-collections -- on replie avec un "+N" plutot que de tout
  // afficher d'un coup, sauf si le tag actif est justement dans la partie repliee.
  const TAG_VISIBLE_LIMIT = 6
  const hiddenTagsCount = Math.max(0, principals.length - TAG_VISIBLE_LIMIT)
  const activeTagIsHidden = !!activeParent && principals.indexOf(activeParent) >= TAG_VISIBLE_LIMIT
  const tagsExpanded = showAllCollectionTags || hiddenTagsCount === 0 || activeTagIsHidden
  const visiblePrincipals = tagsExpanded ? principals : principals.slice(0, TAG_VISIBLE_LIMIT)

  const hasAdvancedActive = !!(fSport || fBrand || fYear || sortBy !== 'default')
  // ferme par defaut et ferme tant qu'on ne l'ouvre pas : un filtre avance actif n'ouvre plus le volet de force (le point • sur le bouton le signale)
  const advancedVisible = showAdvancedFilters

  const urlTheme = searchParams.get('theme')
  const savedTheme: GalleryThemeId | null = isGalleryTheme(profile?.galerie_theme) ? profile.galerie_theme : (isGalleryTheme(urlTheme) ? urlTheme : null)
  const teamColors = favoriteTeamColors(favShown)
  const shownTheme: GalleryThemeId | null = themePreview !== undefined ? themePreview : savedTheme
  const savedFrame: GalleryFrameId | null = isGalleryFrame(profile?.galerie_cadre) ? profile.galerie_cadre : null
  const shownFrame: GalleryFrameId | null = framePreview !== undefined ? framePreview : savedFrame
  const savedCardBg: GalleryCardBgId | null = isGalleryCardBg(profile?.galerie_fond_cartes) ? profile.galerie_fond_cartes : null
  const shownCardBg: GalleryCardBgId | null = cardBgPreview !== undefined ? cardBgPreview : savedCardBg
  const closeCustomizer = () => { setThemePicker(false); setThemePreview(undefined); setFramePreview(undefined); setCardBgPreview(undefined); setAccentPreview(undefined); setFavPreview(undefined) }
  const saveCustom = async () => {
    setThemeSaving(true)
    const patch = { couleur_bordure: accent, favorite_teams: favShown }
    // Chaque réglage vit dans sa propre colonne : si une migration manque, on retire les colonnes inconnues une à une et on enregistre le reste.
    const extra: Record<string, unknown> = { galerie_theme: shownTheme, galerie_cadre: shownFrame, galerie_fond_cartes: shownCardBg }
    const keys = ['galerie_fond_cartes', 'galerie_cadre', 'galerie_theme']
    let sent: Record<string, unknown> = { ...extra }
    let error: { message?: string } | null = null
    for (let i = 0; i <= keys.length; i++) {
      const r = await supabase.from('profiles').update({ ...patch, ...sent }).eq('id', userId)
      error = r.error
      if (!error) break
      const drop = keys[i]
      if (!drop) break
      const { [drop]: _removed, ...rest } = sent
      sent = rest
    }
    const themeSaved = 'galerie_theme' in sent, frameSaved = 'galerie_cadre' in sent, cardBgSaved = 'galerie_fond_cartes' in sent
    setThemeSaving(false)
    if (error) { toast.error(T('enregistrementImpossibleReessaie')); return }
    setProfile((p: any) => ({ ...p, ...patch, ...sent }))
    closeCustomizer()
    if (themeSaved && frameSaved && cardBgSaved) toast.success(T('galerieEnregistree')); else toast.error(T('couleurEtEquipesEnregistrees'))
  }

  const actionsBlock = (
                <div className="galerie-actions" style={{ display: 'flex', gap: 8, width: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>

                  {v2 && currentUser && currentUser !== userId && (
                    <Link href={`/messages?to=${userId}`} className="pv2-msg">{t('gallery_message')}</Link>
                  )}
  
                  {/* Boutons mode édition */}
                  {isOwner && editMode && (
                    <>
                      <button
                        onClick={() => {
                          const allIds = new Set(filtered.map(getCardId))
                          const allSelected = filtered.every(c => selectedCards.has(getCardId(c)))
                          setSelectedCards(allSelected ? new Set() : allIds)
                        }}
                        style={{ background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#ddd' : '#333', border: 'none', borderRadius: 10, padding: '12px 18px', fontWeight: 800, fontSize: 15, cursor: 'pointer', whiteSpace: 'nowrap' }}
                      >
                        {filtered.length > 0 && filtered.every(c => selectedCards.has(getCardId(c))) ? T('deselectionner') : T('toutSelectionner')}
                      </button>
                      <button
                        onClick={() => { setEditMode(false); setSelectedCards(new Set()) }}
                        className="btn-ajouter"
                        style={{ background: '#e74c3c', color: '#fff', border: 'none', borderRadius: 10, padding: '12px 28px', fontWeight: 800, fontSize: 15, cursor: 'pointer', textAlign: 'center', whiteSpace: 'nowrap' }}
                      >
                        {T('doneLbl')}
                      </button>
                    </>
                  )}
  
                  {/* Bouton "..." — actions secondaires */}
                  {!editMode && (
                    <div className="btn-menu" style={{ position: 'relative' }}>
                      <button
                        onClick={(e) => {
                          const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
                          setActionMenuUp(r.bottom > window.innerHeight * 0.55)
                          setActionMenuRect({ top: r.top, bottom: r.bottom, right: window.innerWidth - r.right })
                          setActionMenuOpen(v => !v)
                        }}
                        title={t('gallery_more_actions')}
                        aria-label={t('gallery_more_actions')}
                        style={{ background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#ddd' : '#333', border: 'none', borderRadius: 8, padding: '10px 14px', fontWeight: 700, fontSize: 18, cursor: 'pointer', lineHeight: 1 }}
                      >
                        <svg className="menu-dots" width="26" height="26" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true" style={{ display: 'block', margin: '0 auto' }}>
                          <circle cx="5" cy="13" r="2.4" /><circle cx="13" cy="13" r="2.4" /><circle cx="21" cy="13" r="2.4" />
                        </svg>
                      </button>
                      {actionMenuOpen && actionMenuRect && createPortal(
                        <>
                          {/* Overlay invisible pour fermer */}
                          <div onClick={() => setActionMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 99 }} />
                          {/* Portale sur document.body : le header a `overflow:hidden` (degrade
                              d'accent), donc un menu position:absolute a l'interieur serait
                              recoupe des qu'il deborde -- fixed + coordonnees ecran a la place. */}
                          <div style={{ position: 'fixed', ...(actionMenuUp ? { bottom: window.innerHeight - actionMenuRect.top + 6 } : { top: actionMenuRect.bottom + 6 }), right: actionMenuRect.right, background: dark ? '#1e1e1e' : '#fff', borderRadius: 12, boxShadow: dark ? '0 8px 32px rgba(0,0,0,0.5)' : '0 8px 32px rgba(0,0,0,0.15)', border: dark ? '1px solid #333' : 'none', padding: 6, zIndex: 100000, minWidth: 190, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {isOwner && (
                              <button onClick={() => { setEditMode(m => !m); setSelectedCards(new Set()); setActionMenuOpen(false) }}
                                style={{ background: 'none', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%' }}>
                                {editMode ? t('gallery_done') : t('gallery_privacy')}
                              </button>
                            )}
                            <button onClick={() => setShareSub(v => !v)} style={{ background: 'none', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%' }}>
                              {T('partager2', { v0: shareSub ? '▴' : '▾' })}
                            </button>
                            {shareSub && (<>
                              <button onClick={() => { setActionMenuOpen(false); setShareSub(false); setShareModalOpen(true) }} style={{ background: 'none', border: 'none', borderRadius: 8, padding: '7px 14px 7px 28px', fontWeight: 700, fontSize: 13, cursor: 'pointer', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%' }}>
                                {T('lienEtCarteCollectionneur')}
                              </button>
                              <button onClick={() => { setQrMode(m => !m); setQrSelected(new Map()); setActionMenuOpen(false); setShareSub(false) }} style={{ background: 'none', border: 'none', borderRadius: 8, padding: '7px 14px 7px 28px', fontWeight: 700, fontSize: 13, cursor: 'pointer', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%' }}>
                                ▦ {qrMode ? 'Quitter Multi-QR' : 'Multi-QR'}
                              </button>
                            </>)}
                            <button onClick={() => { setActionMenuOpen(false); router.push(`/galerie/${userId}/expo`) }}
                              style={{ background: 'none', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%' }}>
                              ⊞ Mode expo
                            </button>
                            <button onClick={() => { setActionMenuOpen(false); setExportOpen(true) }} disabled={!cards.length}
                              style={{ background: 'none', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, fontSize: 13, cursor: cards.length ? 'pointer' : 'not-allowed', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%', opacity: cards.length ? 1 : 0.5 }}>
                              {T('exportAssuranceDonnees')}
                            </button>
                            {isOwner && wrappedSeason && (
                              <button onClick={() => { setActionMenuOpen(false); setRecapOpen(true) }} disabled={!cards.length}
                                style={{ background: 'none', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, fontSize: 13, cursor: cards.length ? 'pointer' : 'not-allowed', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%', opacity: cards.length ? 1 : 0.5 }}>
                                {T('monAnneeEnCartes')}
                              </button>
                            )}
                            {currentUser && currentUser !== userId && (
                              <button className={v2 ? undefined : 'menu-mobile-only'} onClick={() => { setActionMenuOpen(false); router.push(`/comparer/${profile?.slug || userId}`) }}
                                style={{ background: 'none', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%' }}>
                                ⚖ Comparer
                              </button>
                            )}
                            {v2 && currentUser && currentUser !== userId && (
                              <div className="pv2-menu-report"><ReportButton reportedUserId={userId} context={T('galerieDe', { v0: profile?.display_name || userId })} /></div>
                            )}
                            {currentUser && currentUser !== userId && (
                              <button className="menu-mobile-only" onClick={() => { setActionMenuOpen(false); (document.querySelector('.report-wrap button') as HTMLElement | null)?.click() }}
                                style={{ background: 'none', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%' }}>
                                🚩 Signaler
                              </button>
                            )}
                            <button onClick={() => { setShowStats(s => !s); setActionMenuOpen(false) }}
                              style={{ background: 'none', border: 'none', borderRadius: 8, padding: '9px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer', textAlign: 'left', color: dark ? '#ddd' : '#333', width: '100%' }}>
                              📊 {showStats ? t('gallery_hide_stats') : t('gallery_show_stats')}
                            </button>
                          </div>
                        </>,
                        document.body
                      )}
                      <CollectorCard
                        userId={uid}
                        open={shareModalOpen}
                        onOpenChange={setShareModalOpen}
                        url={`/galerie/${profile?.slug || userId}?src=carte`}
                        displayName={profile?.display_name || t('gallery_default_collector')}
                        avatarUrl={profile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.display_name || 'U')}&background=003DA6&color=fff&size=128`}
                        accent={accent}
                        totalCards={cards.length}
                        isDonor={!!profile?.is_donor}
                      />
                    </div>
                  )}
  
                  {!isOwner && !editMode && (
                    <span className="follow-in-actions"><FollowButton targetUserId={userId} accent={accent} /></span>
                  )}
                  {isOwner && !editMode && (
                    <button type="button" onClick={() => setThemePicker(true)} title={T('choisirLeThemeDe')} aria-label={T('themeDeLaGalerie')} style={{ background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#ccc' : '#444', border: 'none', borderRadius: 10, padding: '12px 14px', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>🎨</button>
                  )}
                  {/* CTA principal */}
                  {isOwner && !editMode && (
                    <Link href={`/galerie/${userId}/ajouter`} className="btn-ajouter" style={{
                      background: `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 70%, black))`, color: 'white',
                      border: 'none', borderRadius: 10, padding: '12px 28px',
                      fontWeight: 800, fontSize: 15, cursor: 'pointer', boxShadow: `0 4px 14px ${accent}55`,
                      textDecoration: 'none', display: 'inline-block', textAlign: 'center', whiteSpace: 'nowrap',
                    }}>
                      + {t('gallery_add')}
                    </Link>
                  )}
                </div>
  )

  // Essai « carte de collectionneur » : équipe la plus présente et pièce la plus chère (sinon première du Grail Wall)
  const weekNew = cards.filter(c => c.created_at && Date.now() - new Date(c.created_at).getTime() < 7 * 86400000).length
  const pcSpec = (() => {
    const top = (key: (c: Card) => string, n: number) => {
      const m = new Map<string, number>()
      for (const c of cards) { const k = key(c); if (k) m.set(k, (m.get(k) ?? 0) + 1) }
      return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, count]) => ({ name, count, pct: Math.round((count / Math.max(cards.length, 1)) * 100) }))
    }
    // équipes et joueurs réunis : les 3 plus collectionnés
    const teams = [...top(c => c.t, 3).map(x => ({ ...x, kind: 'team' as const })), ...top(c => c.n, 3).map(x => ({ ...x, kind: 'player' as const }))]
      .sort((x, y) => y.count - x.count).slice(0, 3)
    if (!teams.length) return null
    const brand = top(c => c.br, 1)[0]
    const year = top(c => String(c.y || '').slice(0, 4), 1)[0]
    const oldest = cards.reduce((a, c) => { const y = parseInt(String(c.y || '').slice(0, 4)); return y > 1900 && (a === 0 || y < a) ? y : a }, 0)
    const lowNum = cards.filter(c => { const d = Number(String(c.num || '').split('/').pop()); return d > 0 && d <= 25 }).length
    const topTeam = top(c => c.t, 1)[0]
    const topPlayer = top(c => c.n, 1)[0]
    return { teams, brand, year, oldest, lowNum, topTeam, topPlayer }
  })()
  const grailWall = (isOwner || grailCards.length > 0) ? (() => {
            const GRAIL_MAX = 5
            const MEDALS = [
              { emoji: '', color: '#E8C25A', glow: '#E8C25A88', width: 152 },
              { emoji: '', color: '#E8C25A', glow: '#E8C25A88', width: 152 },
              { emoji: '', color: '#E8C25A', glow: '#E8C25A88', width: 152 },
              { emoji: '', color: '#E8C25A', glow: '#E8C25A88', width: 152 },
              { emoji: '', color: '#E8C25A', glow: '#E8C25A88', width: 152 },
            ]
            const grailItems = grailCards.map(g => grailMap.get(g.card_key)).filter(Boolean) as Card[]
            const grailLoading = grailCards.length > 0 && !cardsLoaded
            // uniquement les places occupees (ou en chargement) : pas de cadre vide, le reste se centre tout seul
            const podiumOrder = Array.from({ length: grailLoading ? grailCards.length : grailItems.length }, (_, i) => i).filter(i => i < GRAIL_MAX)
            const canAddGrail = isOwner && !grailLoading && grailItems.length < GRAIL_MAX
  
            const renderSlot = (i: number) => {
              const medal = MEDALS[i]
              if (i >= GRAIL_MAX) return null
  
              if (grailLoading && i < grailCards.length) {
                // photo déjà connue (envoyée avec la page) : même cadre et même taille que la carte définitive, rien ne bouge à son arrivée
                const early = initialGrailCards?.find(c => c.image_recto === grailCards[i].card_key)
                if (early) return (
                  <div key={`sk-${i}`} className={`grail-slot${i === Math.min(grailIdx, grailCards.length - 1) ? ' on' : ''}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div className="grail-gilded-col">
                      <div className="grail-wall-cursor grail-gilded">
                        <div className="grail-gilded-win">{renderCardImage({ f: early.image_recto, n: '', thumb: early.thumb, is_horizontal: early.is_horizontal })}</div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="grail-gilded-frame" src="/grail-frame-760.webp" alt="" draggable={false} />
                      </div>
                      <div className="grail-plaque">
                        <p className="grail-plaque-name">&nbsp;</p>
                        <p className="grail-plaque-var">&nbsp;</p>
                      </div>
                    </div>
                  </div>
                )
                return (
                  <div key={`sk-${i}`} style={{
                    width: medal.width, borderRadius: 12, aspectRatio: '2.5/3.5',
                    background: dark
                      ? 'linear-gradient(90deg,#2a2a2a 25%,#333 50%,#2a2a2a 75%)'
                      : 'linear-gradient(90deg,#f0f0f0 25%,#e4e4e4 50%,#f0f0f0 75%)',
                    backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite',
                  }} />
                )
              }
  
              const card = !grailLoading ? grailItems[i] : undefined
              if (card) {
                return (
                  <div key={i} className={`grail-slot${i === Math.min(grailIdx, grailItems.length - 1) ? ' on' : ''}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div className="grail-gilded-col">
                      <div onClick={() => setPopup(card)} role="button" tabIndex={0} aria-label={card.n}
                        onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); setPopup(card) } }}
                        className="grail-wall-cursor grail-gilded" style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                        onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-4px)')}
                        onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
                      >
                        {/* la carte, dans la fenêtre du cadre ; le cadre doré orné passe par-dessus */}
                        <div className="grail-gilded-win">
                          <CardLink slug={profile?.slug || userId} cardKey={card.f}>{renderCardImage(card)}</CardLink>
                        </div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="grail-gilded-frame" src="/grail-frame-760.webp" alt="" draggable={false} />
                        <div className="grail-gilded-del">
                        {isOwner && (
                          deleteGrailConfirm === card.f ? (
                            <div style={{ position: 'absolute', top: 4, right: 4, zIndex: 3, display: 'flex', gap: 2 }}>
                              <button onClick={async e => { e.stopPropagation(); await supabase.from('grail_cards').delete().eq('user_id', uid).eq('card_key', card.f); setGrailCards(prev => prev.filter(g => g.card_key !== card.f)); setDeleteGrailConfirm(null) }} aria-label={T('confirmerLaSuppression')} style={{ background: '#e74c3c', border: 'none', borderRadius: 4, width: 18, height: 18, color: 'white', fontSize: 9, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900 }}>✓</button>
                              <button onClick={e => { e.stopPropagation(); setDeleteGrailConfirm(null) }} aria-label={T('annuler')} style={{ background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: 4, width: 18, height: 18, color: 'white', fontSize: 9, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900 }}>✕</button>
                            </div>
                          ) : (
                            <button onClick={e => { e.stopPropagation(); setDeleteGrailConfirm(card.f) }} style={{
                              position: 'absolute', top: 4, right: 4, zIndex: 3,
                              background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%',
                              width: 20, height: 20, color: 'white', fontSize: 10, cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900,
                            }}>✕</button>
                          )
                        )}
                        </div>
                      </div>
                      {/* fiche dorée : nom et variation */}
                      <div className="grail-plaque">
                        <p className="grail-plaque-name">{card.n}</p>
                        <p className="grail-plaque-var">{card.v || card.s}</p>
                      </div>
                    </div>
                  </div>
                )
              }
  
              return null
            }
  
            return (
              <div ref={grailReveal.ref} className={grailReveal.className} data-pv2={v2 ? '1' : undefined} data-frame={frameTest || shownFrame || undefined} style={{ marginBottom: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: 18 }}>💎</span>
                  <span className="da-display on-deco" style={{ fontWeight: 900, fontSize: 24, color: dark ? '#eee' : '#121212', letterSpacing: 0.5 }}>Grail Wall</span>
                  <span className="on-deco-2" style={{ fontSize: 11, color: dark ? '#9aa6c0' : '#5b6478', fontWeight: 600 }}>— {t('gallery_jewels')}</span>
                </div>
  
                <div className="grail-museum"
                  onTouchStart={e => { grailTouch.current = e.touches[0].clientX }}
                  onTouchEnd={e => {
                    const x0 = grailTouch.current; grailTouch.current = null
                    if (x0 == null || grailItems.length < 2) return
                    const dx = e.changedTouches[0].clientX - x0
                    if (Math.abs(dx) > 45) setGrailIdx(i => (i + (dx < 0 ? 1 : -1) + grailItems.length) % grailItems.length)
                  }}>
                  {podiumOrder.map(i => renderSlot(i))}
                  {grailItems.length > 1 && (
                    <>
                      <button type="button" className="grail-arr l" aria-label={T('cartePrecedente')} onClick={() => setGrailIdx(i => (i - 1 + grailItems.length) % grailItems.length)}>‹</button>
                      <button type="button" className="grail-arr r" aria-label={T('carteSuivante')} onClick={() => setGrailIdx(i => (i + 1) % grailItems.length)}>›</button>
                      <div className="grail-count">{Math.min(grailIdx, grailItems.length - 1) + 1} / {grailItems.length}</div>
                    </>
                  )}
                  {canAddGrail && (
                    <button type="button" className={`grail-add${grailItems.length === 0 ? ' solo' : ''}`} title={t('gallery_choose_card')} aria-label={t('gallery_choose_card')} onClick={() => { setGrailPickerOpen(true); setGrailSearch('') }}>
                      + <span>{grailItems.length === 0 ? t('gallery_choose_card') : `${grailItems.length}/${GRAIL_MAX}`}</span>
                    </button>
                  )}
                </div>
  
                {/* Modal de recherche pour ajouter au grail */}
                {grailPickerOpen && createPortal(
                  <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
                    onClick={() => setGrailPickerOpen(false)}>
                    <div onClick={e => e.stopPropagation()} style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 16, padding: 20, width: '100%', maxWidth: 480, maxHeight: '80vh', display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <h3 style={{ margin: 0, fontWeight: 900, fontSize: 16, color: dark ? '#eee' : '#121212' }}>💎 {t('gallery_choose_card')}</h3>
                        <ModalCloseButton onClick={() => setGrailPickerOpen(false)} dark={dark} />
                      </div>
                      <input
                        autoFocus
                        value={grailSearch}
                        onChange={e => setGrailSearch(e.target.value)}
                        placeholder={t('gallery_search_collection')}
                        style={{ padding: '10px 14px', borderRadius: 8, border: dark ? '1px solid #444' : '1px solid #ddd', fontSize: 14, outline: 'none', background: dark ? '#2a2a2a' : 'white', color: dark ? '#eee' : '#111' }}
                      />
                      <div style={{ overflowY: 'auto', flex: 1 }}>
                        {grailSearch.trim().length === 0 ? (
                          <p style={{ color: '#bbb', textAlign: 'center', marginTop: 24, fontSize: 13 }}>
                            {t('gallery_type_hint')}
                          </p>
                        ) : grailSearchResults.length === 0 ? (
                          <p style={{ color: '#bbb', textAlign: 'center', marginTop: 24, fontSize: 13 }}>
                            {t('gallery_no_results')}
                          </p>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                            {grailSearchResults.map((card, i) => {
                              const tabColor = (card.collection_tag && tabSettings.get(card.collection_tag)?.color) || accent
                              return (
                                <div key={i} onClick={async () => {
                                  const pos = grailCards.length
                                  await supabase.from('grail_cards').upsert({ user_id: userId, card_key: card.f, position: pos }, { onConflict: 'user_id,card_key' })
                                  setGrailCards(prev => [...prev, { card_key: card.f, position: pos }])
                                  fireConfetti()
                                  if (grailCards.length + 1 >= 5) setGrailPickerOpen(false)
                                  setGrailSearch('')
                                }} style={{ cursor: 'pointer', ...coloredBorder(tabColor), borderRadius: 8, overflow: 'hidden', transition: '0.15s' }}
                                  onMouseEnter={e => { if (!isGradient(tabColor)) e.currentTarget.style.borderColor = tabColor }}
                                  onMouseLeave={e => { if (!isGradient(tabColor)) e.currentTarget.style.borderColor = tabColor + '55' }}
                                >
                                  {renderCardImage(card)}
                                  <div style={{ padding: '4px 6px', background: dark ? '#2a2a2a' : 'white' }}>
                                    <p style={{ fontWeight: 800, fontSize: 10, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{card.n}</p>
                                    <p style={{ fontSize: 9, color: '#999', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{card.s}</p>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>,
                  document.body
                )}
              </div>
            )
  })() : null

  return (
    <>
      <CardGrowEffect disabled={editMode || qrMode} />
      {tileMenu && (
        <ModalShell title={tileMenu.n} variant="sheet" maxWidth={520} onClose={() => setTileMenu(null)}>
          <div className="da-modal-menu">
            <button type="button" onClick={() => { const d = tileMenu; setTileMenu(null); setPopup(d) }}>{T('voirLaCarte')}</button>
            <button type="button" onClick={() => shareTile(tileMenu)}>{T('partager')}</button>
            {isOwner && tileMenu.isManuelle && tileMenu.id_manuelle && (
              <button type="button" onClick={() => { const d = tileMenu; setTileMenu(null); router.push(`/galerie/${userId}/editer/${d.id_manuelle}`) }}>{T('modifier')}</button>
            )}
            {isOwner && tileMenu.isManuelle && tileMenu.id_manuelle && (
              <button type="button" className="danger" onClick={() => { const d = tileMenu; setTileMenu(null); handleDeleteCard(d.id_manuelle as string, d.f) }}>{T('supprimerAnnulable')}</button>
            )}
          </div>
        </ModalShell>
      )}
      {/* Noël : fond spécial (ciel étoilé, collines enneigées, sapins) par-dessus le fond choisi, qui n'est pas touché et revient hors saison */}
      {noelSeason && themePreview === undefined
        ? <div className="gtheme-bg gtheme-layer gtheme-noel" data-gtheme="noel" data-tone="dark" aria-hidden="true" />
        : shownTheme && <div className={'gtheme-bg gtheme-layer' + (dark ? '' : ' light')} data-gtheme={shownTheme} data-tone={isLightTheme(shownTheme) ? 'light' : 'dark'} aria-hidden="true" style={shownTheme === 'equipe' && teamColors ? { background: teamBackground(teamColors) } : ballStyle(shownTheme)} />}
      {themePicker && isOwner && <GalleryCustomizer theme={shownTheme} onTheme={t => setThemePreview(t)} frame={shownFrame} onFrame={f => { setFrameTest(''); setFramePreview(f) }} cardBg={shownCardBg} onCardBg={setCardBgPreview} accent={accent} onAccent={setAccentPreview} favs={favShown} onFavs={setFavPreview} teamColors={teamColors} onSave={saveCustom} saving={themeSaving} onClose={closeCustomizer} name={profile?.display_name || ''} avatar={profile?.avatar_url} />}
      <div style={{ maxWidth: 'var(--page-max, 1400px)', margin: '0 auto', fontFamily: 'Inter, sans-serif', padding: '0 10px', paddingBottom: (editMode && isOwner && selectedCards.size > 0) || qrMode ? 80 : 0 }}>

        {usingOfflineCache && (
          <div style={{
            background: dark ? '#3a2e00' : '#fff8e1', border: `1px solid ${dark ? '#5a4600' : '#ffe082'}`,
            borderRadius: 10, padding: '10px 16px', marginBottom: 16, fontSize: 13, fontWeight: 600,
            color: dark ? '#ffd966' : '#8a6500', display: 'flex', alignItems: 'center', gap: 8,
          }}>
            {T('horsLigneAffichageDe')}
          </div>
        )}

        {/* Arrivée via le QR "carte de visite" (bouton Partager) — transforme une
            rencontre en personne en connexion sur l'app en pointant vers le
            bouton Suivre juste en dessous, plutôt que d'en dupliquer un ici. */}
        {!isOwner && searchParams.get('src') === 'carte' && (
          <div style={{
            background: `${accent}14`, border: `1px solid ${accent}33`, borderRadius: 12,
            padding: '10px 16px', marginBottom: 14, fontSize: 13, fontWeight: 600,
            color: dark ? '#ddd' : '#333', textAlign: 'center',
          }}>
            {t('gallery_met_banner').replace('{name}', profile?.display_name || t('gallery_default_collector'))}
          </div>
        )}

        {/* Header profil — degrade dans la couleur d'accent du collectionneur, concentre
            en bas a droite et qui s'estompe vers le haut a gauche. Calque plein format
            (pas juste une bande en haut) pour que le clip coincide avec le contour reel
            du header (coins arrondis) plutot que de couper au milieu du contenu. */}
        {frameBar && (
          <div className="frame-switcher" role="group" aria-label="Cadre du Grail Wall (essai)">
            {([['', 'Doré (actuel)'], ['bois', 'Bois'], ['noir', 'Noir'], ['neon', 'Néon'], ['chrome', 'Chrome'], ['musee', 'Musée'], ['boitier', 'Boîtier']] as const).map(([id, label]) => (
              <button key={id || 'or'} type="button" className={frameTest === id ? 'on' : ''} onClick={() => setFrameTest(id)}>{label}</button>
            ))}
          </div>
        )}
        {v2 && profile && <ProfileMiniBar userId={userId} name={profile.display_name || ''} avatar={profile.avatar_url} accent={accent} canFollow={!!currentUser && currentUser !== userId} />}
        <div className={'da-profile da-grain' + (cardMode ? ' pcard-mode' : '') + (v2 ? ' pv2' : '')} style={{ ['--da-accent' as any]: accent.startsWith('#') ? accent : '#003DA6', position: 'relative', background: dark ? '#1e1e1e' : 'white', borderRadius: 16, marginBottom: 20, boxShadow: 'var(--elevation-md)', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', inset: 0,
            background: `linear-gradient(to top left, ${accent}${dark ? '3d' : '2b'}, transparent 70%)`,
            pointerEvents: 'none',
          }} />
          <div className="header-row" style={{ position: 'relative', padding: '24px 30px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>

          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', flex: '1 1 300px' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              {/* L'anneau de niveau/XP entoure directement l'avatar (LevelBadge) au lieu
                  d'un pave separe a cote du nom -- une seule chose a regarder pour la
                  progression, et le badge chiffre remplace l'ancien "?" d'info. */}
              {!loaded && !profile ? (
                // Encore en train de charger (cold start reseau/session lent -- voir
                // init() plus haut, jusqu'a ~15s de retries) : un vrai indicateur de
                // chargement plutot que l'avatar/nom generique "Collectionneur", qui
                // a l'air d'un etat fini-mais-casse et pousse a un F5 manuel inutile
                // alors que la vraie donnee arrive presque toujours d'elle-meme.
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: dark ? '#333' : '#e5e7eb', animation: 'shimmer 1.4s ease-in-out infinite' }} />
              ) : profile?.id ? (
                <LevelBadge userId={profile.id} celebrateOnLevelUp={isOwner} accent={accent} avatarClassName="profile-avatar-halo">
                  <img
                    src={profile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.display_name || 'U')}&background=003DA6&color=fff&size=128`}
                    width={80} height={80}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                    alt={profile?.display_name || t('gallery_default_collector')}
                  />
                </LevelBadge>
              ) : (
                <img
                  src={profile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.display_name || 'U')}&background=003DA6&color=fff&size=128`}
                  className="profile-avatar-halo"
                  width={80} height={80}
                  style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: `3px solid ${accent}`, transition: 'box-shadow 0.2s', ['--avatar-accent' as any]: accent }}
                  alt={profile?.display_name || t('gallery_default_collector')}
                />
              )}
              <div style={{ position: 'absolute', bottom: 2, right: 2 }}>
                <OnlineIndicator lastSeen={profile?.last_seen} size={16} />
              </div>
            </div>
            <div style={{ minWidth: 200 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
                {!loaded && !profile ? (
                  <div style={{ width: 140, height: 24, borderRadius: 6, background: dark ? '#333' : '#e5e7eb', animation: 'shimmer 1.4s ease-in-out infinite' }} />
                ) : (
                  <h1 className={profile?.is_donor ? 'holo-name' : ''} style={{ fontSize: 24, fontWeight: 900, margin: 0, color: profile?.is_donor ? undefined : undefined }}>{profile?.display_name || t('gallery_default_collector')}</h1>
                )}
                <span className="rep-top" style={{ display: 'contents' }}><TradeReputation userId={userId} /></span>
                {profile?.titre_special === 'premier' && (
                  <FirstMemberBadge label={T('premierMembreInfo')} />
                )}
                {profile?.is_donor && (
                  <span className="sticker-holo" data-label="Donateur Ko-fi" style={{ fontSize: 26 }}>☕</span>
                )}
                {favShown.map((id: string) => {
                  const team = getTeamById(id)
                  return (
                    <span key={id} className="sticker-team" data-label={team?.name ?? id}>
                      <TeamBadge teamId={id} size={28} />
                    </span>
                  )
                })}
              </div>

              <div className={v2 ? 'pv2-row' : undefined} style={v2 ? undefined : { display: 'contents' }}>
                <FollowCounts userId={userId} onOpenList={setFollowModalTab} />
              </div>
              <span className="rep-under"><TradeReputation userId={userId} /></span>

              {profile?.bio && <BioText text={profile.bio} dark={dark} />}
              {v2 && (loaded || !!profile) && (
                <div className="pv2-meta">
                  {(percentile != null || profile?.stats_total != null) && <div><small>{T('v2Rank')}</small><b>{percentile != null ? `Top ${percentile} %` : '–'}</b></div>}
                  {profile?.created_at && <div><small>{T('v2Since')}</small><b>{new Date(profile.created_at).toLocaleDateString(currentLocale(), { month: 'long', year: 'numeric' })}</b></div>}
                  {(pcSpec?.topTeam || !loaded) && <div><small>{T('v2Team')}</small><b>{pcSpec?.topTeam ? getTeamById(pcSpec.topTeam.name)?.name ?? pcSpec.topTeam.name : '–'}</b></div>}
                  {(pcSpec?.topPlayer || !loaded) && <div><small>{T('v2Player')}</small><b>{pcSpec?.topPlayer?.name ?? '–'}</b></div>}
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                {profile?.instagram && (
                  <a href={`https://instagram.com/${profile.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
                    title={profile.instagram.startsWith('@') ? profile.instagram : `@${profile.instagram}`}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%', color: '#E1306C', background: dark ? '#2a1a20' : '#fce4ec', flexShrink: 0 }}>
                    <InstagramIcon size={15} />
                  </a>
                )}
                {profile?.twitter && (
                  <a href={`https://x.com/${profile.twitter.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
                    title={profile.twitter.startsWith('@') ? profile.twitter : `@${profile.twitter}`}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%', color: dark ? '#e0e0e0' : '#121212', background: dark ? '#1a1a1a' : '#f0f0f0', border: dark ? '1px solid #333' : 'none', flexShrink: 0 }}>
                    <XIcon size={13} />
                  </a>
                )}
                {profile?.discord && (
                  <button
                    type="button"
                    className="social-discord"
                    title={profile.discord}
                    aria-label={`${t('gallery_copy_discord')} : ${profile.discord}`}
                    onClick={() => {
                      navigator.clipboard.writeText(profile.discord).then(
                        () => toast.success(t('gallery_discord_copied')),
                        () => toast.error(t('gallery_discord_copy_failed'))
                      )
                    }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%', color: '#5865F2', background: dark ? '#1a1c33' : '#eef0ff', border: 'none', cursor: 'pointer', flexShrink: 0 }}>
                    <DiscordIcon size={15} />
                  </button>
                )}
                {currentUser && currentUser !== userId && (
                  <Link href={`/messages?to=${userId}`} style={{
                    display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700,
                    color: 'white', background: accent, padding: '5px 12px', borderRadius: 20, textDecoration: 'none'
                  }}>
                    {t('gallery_message')}
                  </Link>
                )}
                <span className="follow-top" style={{ display: 'contents' }}><FollowButton targetUserId={userId} accent={accent} /></span>
                {currentUser && currentUser !== userId && (
                  <span className="cmp-top" style={{ display: 'contents' }}><Link href={`/comparer/${profile?.slug || userId}`} className="da-cmp-link" title={T('voirCeQueVous')}>⚖ {'Comparer'}</Link></span>
                )}
                {currentUser && currentUser !== userId && (
                  <span className="report-wrap" style={{ display: 'contents' }}><ReportButton reportedUserId={userId} context={T('galerieDe', { v0: profile?.display_name || userId })} /></span>
                )}
              </div>
              {cardMode && loaded && (
                <ul className="pcard-info">
                  {percentile != null && <li><span>🏆</span>{T('pcTop', { n: percentile })}</li>}
                  {profile?.created_at && <li><span>📅</span>{T('pcSince', { d: new Date(profile.created_at).toLocaleDateString(currentLocale(), { month: 'long', year: 'numeric' }) })}</li>}
                </ul>
              )}
              {cardMode && actionsBlock}
            </div>
          </div>

          {cardMode && loaded && pcSpec && (
            <div className="pcard-boxes">
              {pcSpec && (
                <div className="pcard-box">
                  <h3>{T('pcSpecialty')}</h3>
                  {pcSpec.teams.map(tm => (
                    <div key={tm.name} className="pcard-row">
                      <b>{tm.kind === 'team' ? (getTeamById(tm.name)?.name ?? tm.name) : tm.name}</b><em>{tm.count} · {tm.pct} %</em>
                      <div className="pcard-bar"><i style={{ width: tm.pct + '%' }} /></div>
                    </div>
                  ))}
                  <div className="pcard-facts">
                    {pcSpec.brand && <span>{T('pcBrand')} <b>{pcSpec.brand.name}</b></span>}
                    {pcSpec.year && <span>{T('pcYear')} <b>{pcSpec.year.name}</b> ({pcSpec.year.count})</span>}
                    {pcSpec.oldest > 0 && <span>{T('pcOldest')} <b>{pcSpec.oldest}</b></span>}
                    {pcSpec.lowNum > 0 && <span>{T('pcLowNum')} <b>{pcSpec.lowNum}</b></span>}
                  </div>
                </div>
              )}
            </div>
          )}
          {cardMode && grailWall && <div className="pcard-grail">{grailWall}</div>}

          {(loaded || !!profile) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-end', flexShrink: 0, minWidth: 260, marginLeft: 'auto' }} className="header-stats-block">
              <div data-maxlen={Math.max(String(totalCount ?? '').length, String(rcCount ?? '').length, String(autoCount ?? '').length, String(patchCount ?? '').length, String(numCount ?? '').length)} style={{ display: 'flex', gap: 16, justifyContent: 'flex-end', width: '100%' }}>
                {[
                  { val: totalCount, label: t('gallery_cards'), flash: totalFlash },
                  { val: rcCount, label: 'RC', color: '#F97316', flash: rcFlash },
                  { val: autoCount, label: 'Auto', color: '#3B82F6', flash: autoFlash },
                  { val: patchCount, label: 'Patch', color: '#EF4444', flash: patchFlash },
                  { val: numCount, label: 'Num', color: '#A855F7', flash: numFlash },
                ].map(s => (
                  <div key={s.label} data-k={s.label} className={v2 ? 'pv2-st' : undefined} style={{ textAlign: 'center', minWidth: 45, cursor: v2 && s.label !== t('gallery_cards') ? 'pointer' : undefined }}
                    onClick={v2 && s.label !== t('gallery_cards') ? () => {
                      const k = s.label.toLowerCase() as 'rc' | 'auto' | 'patch' | 'num'
                      setActiveFilters((p: any) => ({ ...p, [k]: !p[k] }))
                      document.querySelector('.gf-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    } : undefined}>
                    {v2 && s.label === t('gallery_cards') && weekNew > 0 && <span className="pv2-new">+{weekNew} {T('v2Week')}</span>}
                    <div className={`da-num${s.flash ? ' stat-flash' : ''}`} style={{ fontSize: 30, fontWeight: 900, color: s.color || accent }}>{s.val}</div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#999', textTransform: 'uppercase' }}>{s.label}</div>
                  </div>
                ))}
              </div>

              {/* ligne réservée dès le départ : le classement arrive après 2 requêtes et poussait sinon les boutons et toute la grille vers le bas */}
              {profile?.stats_total != null && (
                <p style={{ fontSize: 11, fontWeight: 700, color: accent, margin: 0, textAlign: 'right', minHeight: 16, lineHeight: '16px' }}>
                  {percentile != null && <>🏆 {t('gallery_percentile').replace('{n}', String(percentile))}</>}
                </p>
              )}

              {!cardMode && <div style={{ display: 'contents', visibility: loaded ? 'visible' : 'hidden' }}>{actionsBlock}</div>}
              {/* Figurines bobblehead prêtes des joueurs des PCs (emplacement sous les boutons d'action) */}
              <PcBobbles pcs={profile?.pcs} ownerId={profile?.id || null} />
            </div>
          )}
          </div>
        </div>

        {/* Regle mobile pour l'en-tete (empile "..."/"+Ajouter" en colonne) --
            DOIT rester en dehors de tout conditionnel sur activeTab : l'en-tete
            est affiche sur tous les onglets, mais cette regle vivait avant dans
            le <style> du contenu de l'onglet "collection", donc elle disparaissait
            (et les boutons revenaient cote a cote) des qu'on changeait d'onglet. */}
        <style>{`
          @media (max-width: 768px) {
            .header-row { justify-content: center !important; }
            .header-stats-block { align-items: center !important; margin-left: 0 !important; width: auto !important; }
            .galerie-actions { flex-direction: column !important; align-items: stretch !important; }
            .galerie-actions .btn-ajouter { font-size: 17px !important; padding: 14px 20px !important; text-align: center; width: 100%; box-sizing: border-box; }
            .galerie-actions .btn-menu { width: 100%; }
            .galerie-actions .btn-menu > button { width: 100% !important; }
          }
        `}</style>

        {/* Stats de collection */}
        {showStats && loaded && (
          <CollectionStats cards={cards} accent={accent} totalValeur={isOwner ? Array.from(cardValues.values()).reduce((a, b) => a + b, 0) : undefined} />
        )}

        {/* Grail Wall — jusqu'a 5 cadres ; les places vides ne s'affichent pas, les cadres se centrent */}
        {!cardMode && grailWall}

        {isOwner && wrappedSeason && cards.length > 0 && (
          <button type="button" onClick={() => setRecapOpen(true)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', margin: '0 0 14px', padding: '14px 16px', border: 'none', cursor: 'pointer', color: '#fff', background: 'linear-gradient(135deg,#08102b,#1b2f78)', boxShadow: 'inset 0 0 0 2px #ffd84d' }}>
            <span style={{ fontSize: 28 }}>📅</span>
            <span style={{ flex: 1 }}><b style={{ display: 'block', fontSize: 15, color: '#ffd84d' }}>{T('tonAnneeEnCartes')}</b><span style={{ fontSize: 12, color: '#b8c4ff' }}>{T('uneVideoDe16', { v0: new Date().getFullYear() })}</span></span>
            <span style={{ fontWeight: 800, fontSize: 13, color: '#ffd84d' }}>{T('voir')}</span>
          </button>
        )}

        {/* Onglets Collection / Wishlist / Commentaires / Bibliothèque — scrollable sur mobile.
            L'onglet actif est indique par une pilule qui glisse (mesuree via refs) plutot
            que chaque bouton togglant independamment son propre fond. */}
        <div ref={tabBarRef} className="da-tabs" style={{ position: 'relative', display: 'flex', gap: 4, marginBottom: 16, background: dark ? '#2a2a2a' : '#f0f0f0', borderRadius: 10, padding: 4, maxWidth: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          {tabIndicator && (
            <div style={{
              position: 'absolute', top: 4, bottom: 4, left: tabIndicator.left, width: tabIndicator.width,
              background: dark ? '#121212' : 'white', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              transition: 'left 0.25s cubic-bezier(0.22,0.61,0.36,1), width 0.25s cubic-bezier(0.22,0.61,0.36,1)',
              pointerEvents: 'none',
            }} />
          )}
          {(['collection', 'library', 'objectifs', 'badges', 'comments', ...(isOwner ? ['likes'] as const : [])] as const).map(tab => (
            <button key={tab} ref={el => { if (el) tabBtnRefs.current[tab] = el }} className={activeTab === tab ? 'on' : ''} onClick={() => setActiveTab(tab as any)} style={{
              position: 'relative', zIndex: 1,
              padding: '8px 16px', border: 'none', borderRadius: 8, cursor: 'pointer', background: 'transparent',
              fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', flexShrink: 0,
              color: activeTab === tab ? accent : '#999',
              transition: 'color 0.15s',
            }}>
              {(tab === 'collection' ? 'Collection' : tab === 'library' ? t('gallery_tab_library') : tab === 'objectifs' ? t('gallery_tab_objectifs') : tab === 'badges' ? 'Badges' : tab === 'comments' ? t('gallery_tab_comments') : t('gallery_tab_liked')).replace(/^[^\p{L}\p{N}]+/u, '')}
            </button>
          ))}
        </div>

        {activeTab === 'badges' && (
          <div style={{ paddingBottom: 32 }}>
            <BadgeBox userId={profile?.id || userId} isOwner={isOwner} />
          </div>
        )}

        {activeTab === 'objectifs' && (
          <div>
            <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
              {(['pc', 'wishlist', ...(isOwner ? ['rainbow'] as const : [])] as const).map(sub => (
                <button key={sub} className={objectifsSubTab === sub ? undefined : 'on-deco'} onClick={() => setObjectifsSubTab(sub)} style={{
                  padding: '6px 16px', border: `1.5px solid ${objectifsSubTab === sub ? accent : (dark ? '#333' : '#e0e0e0')}`,
                  borderRadius: 20, cursor: 'pointer', fontWeight: 700, fontSize: 13,
                  background: objectifsSubTab === sub ? accent : 'transparent',
                  color: objectifsSubTab === sub ? 'white' : (dark ? '#888' : '#666'),
                  transition: '0.15s',
                }}>
                  {sub === 'pc' ? '⭐ PCs' : sub === 'wishlist' ? '🎯 Wishlist' : '🌈 Rainbows'}
                </button>
              ))}
            </div>
            {objectifsSubTab === 'pc' && <MesPCTab cards={cards} cardsLoaded={cardsLoaded} userId={userId} accent={accent} dark={dark} isOwner={isOwner} initialPCs={profile?.pcs} />}
            {objectifsSubTab === 'wishlist' && <PublicWishlist userId={userId} accent={accent} isOwner={isOwner} />}
            {objectifsSubTab === 'rainbow' && isOwner && <MesRainbows accent={accent} dark={dark} onOpen={img => { const match = cards.find(c => c.f === img || c.b === img); if (match) { setPopup(match); return true } return false }} />}
          </div>
        )}
        {activeTab === 'comments' && <GalerieComments galerieUserId={userId} accent={accent} isOwner={isOwner} />}
        {activeTab === 'likes' && isOwner && <LikedCards userId={userId} />}
        {activeTab === 'library' && <BinderLibrary userId={userId} isOwner={isOwner} accent={accent} initialBinderId={initialBinderId}
          exportCards={cards}
          cardValues={cardValues}
          profileName={profile?.display_name || ''}
          avatarUrl={profile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.display_name || 'U')}&background=003DA6&color=fff&size=128`}
          onOpenCard={(img) => {
            // Retrouve la carte complète de la collection par son image, pour ouvrir
            // le vrai Viewer3D de la galerie (toutes les infos + tags), pas une version minimale
            const match = cards.find(c => c.f === img || c.b === img)
            if (match) { setPopup(match); return true }
            return false
          }}
        />}

        {activeTab === 'collection' && <>
        {/* Panneau de filtres — non-sticky : plusieurs tentatives de le garder
            collé au scroll (position:sticky) ont chacune introduit un nouveau
            bug de rendu propre au WebView Android (barre trop haute, passait
            sous la barre de statut, cartes visibles au travers, puis un grand
            espace vide) sans pouvoir les déboguer en direct (natif only).
            Retour à un bloc simple et fiable — le gain de confort du sticky ne
            valait pas l'instabilité que ça causait. */}
        <div className="gf-panel" style={{ background: dark ? '#1e1e1e' : '#fff', padding: 10, borderRadius: 8, marginBottom: 15, border: dark ? '1px solid #333' : '1px solid #eee' }}>
          {cards.some(c => !!c.jeu) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
              {([['', t('gallery_all')], ['sport', '🏀 Sport'], ['tcg', '🎴 TCG'], ...TCG_GAMES.filter(g => cards.some(c => c.jeu === g.id)).map(g => [g.id, `${g.emoji} ${g.label}`] as [string, string])] as [string, string][]).map(([id, label]) => (
                <button key={id || 'all'} type="button" onClick={() => setFJeu(id)}
                  style={{ padding: '6px 12px', borderRadius: 16, cursor: 'pointer', fontWeight: 800, fontSize: 12, border: fJeu === id ? '2px solid transparent' : `2px solid ${dark ? '#444' : '#ddd'}`,
                    background: fJeu === id ? accent : 'transparent', color: fJeu === id ? '#fff' : (dark ? '#ddd' : '#444') }}>{label}</button>
              ))}
            </div>
          )}
          {fJeu && fJeu !== 'sport' && <TcgSetProgress cards={cards.filter(c => !!c.jeu && (fJeu === 'tcg' || c.jeu === fJeu))} accent={accent} dark={dark} />}
          <div className="gf-two" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 8, marginBottom: 10 }}>
            <div>
            <div style={{ position: 'relative' }}>
              {/* dès qu'on touche la recherche, le reste des cartes (au-delà de 1000) est demandé : il est souvent là avant la fin de la saisie */}
              <input ref={searchInputRef} defaultValue={searchInitial} onFocus={() => { void loadRestRef.current?.() }} onChange={e => {
                const typed = e.target.value
                setHasSearchText(!!typed)
                if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
                searchDebounceRef.current = setTimeout(() => startTransition(() => {
                  const parsed = parseNaturalQuery(typed)
                  const hints: string[] = []
                  setActiveFilters(p => (p.rc === parsed.rc && p.auto === parsed.auto && p.num === parsed.num && p.patch === parsed.patch ? p : { rc: parsed.rc, auto: parsed.auto, num: parsed.num, patch: parsed.patch }))
                  if (parsed.rc) hints.push('RC')
                  if (parsed.auto) hints.push('Auto')
                  if (parsed.patch) hints.push('Patch')
                  setFYear(parsed.year || ''); if (parsed.year) hints.push(parsed.year)
                  setNumMax(parsed.numMax); setNumMin(parsed.numMin)
                  if (parsed.num) hints.push(numHint(parsed.numMin, parsed.numMax) || t('gallery_numbered_hint'))
                  setNlpHint(p => (p.length === hints.length && p.every((x, i) => x === hints[i]) ? p : hints))
                  setSearch(parsed.text)
                  // sur écran tactile on attend la fin de la saisie : à 200 ms la recherche repartait entre deux lettres (6 calculs pour un mot)
                }), window.matchMedia('(pointer: coarse)').matches ? 400 : 200)
              }} placeholder={t('gallery_search')} aria-label={t('gallery_search_label')} style={{ width: '100%', boxSizing: 'border-box', paddingRight: !isApp && !hasSearchText ? 26 : undefined }} />
              {/* Indice de raccourci clavier "/" — desktop web uniquement, aucun sens sur natif (pas de clavier physique) */}
              {!isApp && !hasSearchText && (
                <kbd aria-hidden="true" style={{
                  position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none',
                  fontSize: 11, fontWeight: 700, color: dark ? '#777' : '#aaa', background: dark ? '#2a2a2a' : '#f0f0f0',
                  border: `1px solid ${dark ? '#444' : '#ddd'}`, borderRadius: 4, padding: '1px 6px', fontFamily: 'inherit',
                }}>/</kbd>
              )}
            </div>
              {hasSearchText && restExtra > 0 && (
                <p role="status" style={{ fontSize: 11, fontWeight: 700, color: dark ? '#bbb' : '#555', margin: '3px 0 0' }}>⏳ {T('rechercheComplete')}</p>
              )}
              {nlpHint.length > 0 && (
                <p style={{ fontSize: 10, color: dark ? '#999' : '#777', margin: '3px 0 0' }}>
                  {t('search_understood_as')} <strong style={{ color: dark ? `color-mix(in srgb, ${accent} 65%, white)` : accent }}>{nlpHint.join(' · ')}</strong>
                </p>
              )}
            </div>
            <div>
              <input value={fTeam} onChange={e => setFTeam(e.target.value)} placeholder={t('gallery_team_label')} aria-label={t('gallery_team_label')} list="gallery-teams" style={{ width: '100%', boxSizing: 'border-box' }} />
              <datalist id="gallery-teams">{teams.map(team => <option key={team} value={team} />)}</datalist>
            </div>
          </div>

          <div className="gf-g4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 5, marginBottom: 10 }}>
            {(['rc', 'auto', 'patch', 'num'] as const).map(k => (
              <button key={k} className={activeFilters[k] ? 'gf-b on' : 'gf-b'} data-k={k} onClick={() => toggleFilter(k)} style={{
                padding: '8px 2px', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 9, fontWeight: 800, textTransform: 'uppercase',
                background: activeFilters[k] ? TAG_COLORS[k] : (dark ? '#2a2a2a' : '#f0f0f0'), color: activeFilters[k] ? 'white' : (dark ? '#bbb' : '#333')
              }}>{activeFilters[k] && <span className="selection-check-pop">✓ </span>}{k === 'num' ? '# NUM' : k.toUpperCase()}</button>
            ))}
          </div>
          <div className="gf-g3" style={{ display: 'grid', gridTemplateColumns: isOwner ? 'repeat(3,1fr)' : 'repeat(2,1fr)', gap: 5, marginBottom: 10 }}>
            <button className={filterMemo ? 'gf-b on' : 'gf-b'} onClick={() => setFilterMemo(p => !p)} style={{
              padding: '8px 2px', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 9, fontWeight: 800, textTransform: 'uppercase',
              background: filterMemo ? '#7b1fa2' : (dark ? '#2a2a2a' : '#f0f0f0'), color: filterMemo ? 'white' : (dark ? '#bbb' : '#333')
            }}>{filterMemo && <span className="selection-check-pop">✓ </span>}🏆 {t('gallery_filter_memo')}</button>
            <button className={filterVente ? 'gf-b on' : 'gf-b'} onClick={() => setFilterVente(p => !p)} style={{
              padding: '8px 2px', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 9, fontWeight: 800, textTransform: 'uppercase',
              background: filterVente ? '#2e7d32' : (dark ? '#2a2a2a' : '#f0f0f0'), color: filterVente ? 'white' : (dark ? '#bbb' : '#333')
            }}>{filterVente && <span className="selection-check-pop">✓ </span>}🏷️ {t('gallery_filter_sale')}</button>
            {isOwner && (
              <button className={filterPrivate ? 'gf-b on' : 'gf-b'} onClick={() => setFilterPrivate(p => !p)} style={{
                padding: '8px 2px', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 9, fontWeight: 800, textTransform: 'uppercase',
                background: filterPrivate ? '#555' : (dark ? '#2a2a2a' : '#f0f0f0'), color: filterPrivate ? 'white' : (dark ? '#bbb' : '#333')
              }}>{filterPrivate && <span className="selection-check-pop">✓ </span>}🔒 {t('gallery_filter_private')}</button>
            )}
          </div>

          <button type="button" className={advancedVisible ? 'gf-adv open' : 'gf-adv'} onClick={() => setShowAdvancedFilters(v => !v)} style={{
            display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 11, fontWeight: 800, color: dark ? '#aaa' : '#666', padding: '4px 0', marginBottom: advancedVisible ? 10 : 0,
          }}>
            <span style={{ display: 'inline-block', transition: 'transform 0.2s', transform: advancedVisible ? 'rotate(90deg)' : 'none' }}>▶</span>
            {t('gallery_advanced_filters')}{hasAdvancedActive && !advancedVisible ? ' •' : ''}
          </button>

          {advancedVisible && <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 8, marginBottom: 10 }}>
            <div><label style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 3 }}>{lang === 'fr' ? 'Sport' : 'Sport'}</label>
              <select value={fSport} onChange={e => setFSport(e.target.value)}>
                <option value="">{t('gallery_all')}</option>
                {gallerySports.map(sp => <option key={sp} value={sp}>{SPORT_LABELS[sp]}</option>)}
              </select>
            </div>
            <div><label style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 3 }}>{t('gallery_collection_label')}</label>
              <input value={fBrand} onChange={e => setFBrand(e.target.value)} placeholder={t('gallery_all')} list="gallery-brands" style={{ width: '100%', boxSizing: 'border-box' }} />
              <datalist id="gallery-brands">{brands.map(brand => <option key={brand} value={brand} />)}</datalist>
            </div>
            <div><label style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 3 }}>{t('gallery_year_label')}</label>
              <select value={fYear} onChange={e => setFYear(e.target.value)}>
                <option value="">{t('gallery_all')}</option>{years.map(year => <option key={year}>{year}</option>)}
              </select></div>
          </div>
          <div>
            <label style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 3 }}>
              {t('gallery_sort_by')}
            </label>
            <select value={sortBy} onChange={e => { setSortBy(e.target.value as typeof sortBy); if (e.target.value === 'default') setSortBy2('none') }}
              style={{ background: sortBy !== 'default' ? (dark ? '#1a2240' : '#f0f4ff') : undefined, borderColor: sortBy !== 'default' ? '#003DA6' : undefined, color: sortBy !== 'default' ? (dark ? '#7aabf7' : '#003DA6') : undefined, fontWeight: sortBy !== 'default' ? 700 : undefined }}>
              <option value="default">{t('gallery_sort_default')}</option>
              <optgroup label={t('gallery_sort_player_group')}>
                <option value="n">{t('gallery_sort_player_az')}</option>
                <option value="n_desc">{t('gallery_sort_player_za')}</option>
              </optgroup>
              <optgroup label={t('gallery_sort_year_group')}>
                <option value="y">{t('gallery_sort_year_asc')}</option>
                <option value="y_desc">{t('gallery_sort_year_desc')}</option>
              </optgroup>
              <optgroup label={t('gallery_sort_team_group')}>
                <option value="t">{t('gallery_sort_team_az')}</option>
              </optgroup>
              <optgroup label={t('gallery_sort_brand_group')}>
                <option value="s">{t('gallery_sort_brand_az')}</option>
              </optgroup>
              <optgroup label={t('gallery_sort_num_group')}>
                <option value="num_asc">{t('gallery_sort_num_asc')}</option>
              </optgroup>
              <optgroup label={t('gallery_sort_cardnum_group')}>
                <option value="card_num_asc">{t('gallery_sort_cardnum_asc')}</option>
                <option value="card_num_desc">{t('gallery_sort_cardnum_desc')}</option>
              </optgroup>
              <optgroup label={t('gallery_sort_date_group')}>
                <option value="date_desc">{t('gallery_sort_newest')}</option>
                <option value="date_asc">{t('gallery_sort_oldest')}</option>
              </optgroup>
              {cardValues.size > 0 && <>
                <option value="valeur">{t('gallery_sort_value_desc')}</option>
                <option value="valeur_desc">{t('gallery_sort_value_asc')}</option>
              </>}
            </select>
            {sortBy !== 'default' && (
              <div style={{ marginTop: 8 }}>
                <label style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 3 }}>
                  {t('gallery_then_by')}
                </label>
                <select value={sortBy2} onChange={e => setSortBy2(e.target.value as typeof sortBy2)}
                  style={{ background: sortBy2 !== 'none' ? (dark ? '#1a2240' : '#f0f4ff') : undefined, borderColor: sortBy2 !== 'none' ? '#003DA6' : undefined, color: sortBy2 !== 'none' ? (dark ? '#7aabf7' : '#003DA6') : undefined, fontWeight: sortBy2 !== 'none' ? 700 : undefined }}>
                  <option value="none">{t('gallery_sort_none')}</option>
                  <optgroup label={t('gallery_sort_player_group')}>
                    <option value="n">{t('gallery_sort_player_az')}</option>
                    <option value="n_desc">{t('gallery_sort_player_za')}</option>
                  </optgroup>
                  <optgroup label={t('gallery_sort_year_group')}>
                    <option value="y">{t('gallery_sort_year_asc')}</option>
                    <option value="y_desc">{t('gallery_sort_year_desc')}</option>
                  </optgroup>
                  <optgroup label={t('gallery_sort_team_group')}>
                    <option value="t">{t('gallery_sort_team_az')}</option>
                  </optgroup>
                  <optgroup label={t('gallery_sort_brand_group')}>
                    <option value="s">{t('gallery_sort_brand_az')}</option>
                  </optgroup>
                  <optgroup label={t('gallery_sort_num_group')}>
                    <option value="num_asc">{t('gallery_sort_num_asc')}</option>
                  </optgroup>
                  <optgroup label={t('gallery_sort_cardnum_group')}>
                    <option value="card_num_asc">{t('gallery_sort_cardnum_asc')}</option>
                    <option value="card_num_desc">{t('gallery_sort_cardnum_desc')}</option>
                  </optgroup>
                  <optgroup label={t('gallery_sort_date_group')}>
                    <option value="date_desc">{t('gallery_sort_newest')}</option>
                    <option value="date_asc">{t('gallery_sort_oldest')}</option>
                  </optgroup>
                </select>
              </div>
            )}
            {teams.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <label style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 3 }}>
                  {t('gallery_team_first')}
                </label>
                <select value={pinTeam} onChange={e => setPinTeam(e.target.value)}
                  style={{ background: pinTeam ? (dark ? '#1a2240' : '#f0f4ff') : undefined, borderColor: pinTeam ? '#003DA6' : undefined, color: pinTeam ? (dark ? '#7aabf7' : '#003DA6') : undefined, fontWeight: pinTeam ? 700 : undefined }}>
                  <option value="">{t('gallery_no_team')}</option>
                  {teams.map(team => <option key={team} value={team}>{team}</option>)}
                </select>
              </div>
            )}
            {isOwner && sortBy !== 'default' && (
              <button onClick={applyCurrentSortAsDefault} title={T('sauvegarderCetOrdreEt')} style={{
                marginTop: 4, width: '100%', padding: '5px 8px', fontSize: 10, fontWeight: 800,
                background: '#003DA6', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer',
              }}>
                {t('gallery_fix_order')}
              </button>
            )}
          </div>
          </>}
          {allDefinedTags.length > 0 && (
            <div className="gf-cols" style={{ marginTop: 8 }} onClick={() => colorPickerTag && setColorPickerTag(null)}>
              <label className="gf-lbl" style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 5 }}>
                {t('gallery_my_collection')}
                {isOwner && <span style={{ fontSize: 8, color: '#bbb', marginLeft: 6, fontWeight: 600 }}>
                  {t('gallery_drag_reorder')}
                </span>}
              </label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <button className={!fCollectionTag ? 'gf-ch on' : 'gf-ch'} onClick={() => setFCollectionTag('')} style={{
                  padding: '5px 12px', border: 'none', borderRadius: 20, cursor: 'pointer',
                  fontSize: 11, fontWeight: 700,
                  background: !fCollectionTag ? accent : (dark ? '#2a2a2a' : '#f0f0f0'),
                  color: !fCollectionTag ? 'white' : (dark ? '#ccc' : '#555'),
                }}>
                  {t('gallery_all')}
                </button>
                {visiblePrincipals.map(tag => renderTagPill(tag, 0))}
                {hiddenTagsCount > 0 && !activeTagIsHidden && (
                  <button className="gf-ch" onClick={() => setShowAllCollectionTags(v => !v)} style={{
                    padding: '5px 12px', border: 'none', borderRadius: 20, cursor: 'pointer',
                    fontSize: 11, fontWeight: 700, background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#ccc' : '#555',
                  }}>
                    {showAllCollectionTags ? t('gallery_show_less') : `+${hiddenTagsCount}`}
                  </button>
                )}
                {isOwner && (
                  <button
                    className="gf-add"
                    onClick={async () => {
                      const name = prompt(t('gallery_new_collection_prompt'))?.trim()
                      if (!name || collectionTags.includes(name)) return
                      const position = principals.length
                      await supabase.from('collection_tab_settings').upsert({ user_id: userId, tag: name, color: accent, position }, { onConflict: 'user_id,tag' })
                      setTabSettings(prev => new Map(prev).set(name, { color: accent, position, parent: null }))
                      setCollectionTags(prev => [...prev, name].sort())
                      setFCollectionTag(name)
                    }}
                    title={t('gallery_new_collection_title')}
                    aria-label={t('gallery_new_collection_title')}
                    style={{
                      width: 26, height: 26, borderRadius: '50%', border: `2px dashed ${dark ? '#444' : '#ccc'}`,
                      background: 'none', color: dark ? '#888' : '#999', fontSize: 15, fontWeight: 900, lineHeight: 1,
                      cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}
                  >+</button>
                )}
              </div>
              {activeChildren.length > 0 && (
                <div className="gf-sub" style={{ marginTop: 6, paddingLeft: 10, borderLeft: `3px solid ${activeParentColor}`, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    onClick={() => setFCollectionTag(activeParent!)}
                    style={{
                      padding: '3px 9px', border: 'none', borderRadius: 20, cursor: 'pointer',
                      fontSize: 10, fontWeight: 700,
                      background: fCollectionTag === activeParent ? activeParentColor : (dark ? '#2a2a2a' : '#f0f0f0'),
                      color: fCollectionTag === activeParent ? 'white' : (dark ? '#ccc' : '#555'),
                    }}
                  >
                    {t('gallery_all')}
                  </button>
                  {activeChildren.map(child => renderTagPill(child, 1))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Aperçu statique (purement visuel, aucune interaction) pendant le chargement
            réel — voir fetchInitialPreview() dans page.tsx. Disparaît dès que `loaded`
            passe à true via le flux existant, inchangé, qui reste seul maître du jeu. */}
        {!loaded && (
          initialCards && initialCards.length > 0 ? (
            <div className="card-grid">
              {initialCards.map((c, i) => (
                <div key={c.id} className="card-item" style={{ borderRadius: 8, overflow: 'hidden', background: dark ? '#2a2a2a' : '#f0f0f0' }}>
                  <div style={{ width: '100%', aspectRatio: '2.5/3.5', overflow: 'hidden' }}>
                    <img src={c.thumb || c.image_recto} alt="" loading={i < 4 ? 'eager' : 'lazy'} decoding="async" style={c.is_horizontal
                      ? { width: '140%', height: '71.43%', marginLeft: '-20%', marginTop: '14.286%', transform: 'rotate(90deg)', objectFit: 'cover' }
                      : { width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ minHeight: 92 }} />{/* place du nom et de l'année : même hauteur que les vraies cartes */}
                </div>
              ))}
            </div>
          ) : (
            <div className="card-grid">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="card-item" style={{ borderRadius: 8, overflow: 'hidden', background: dark ? '#2a2a2a' : '#f0f0f0' }}>
                  <div style={{ width: '100%', aspectRatio: '2.5/3.5', background: dark ? 'linear-gradient(90deg, #2a2a2a 25%, #222 50%, #2a2a2a 75%)' : 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
                  <div style={{ padding: 8 }}>
                    <div style={{ height: 10, background: dark ? '#222' : '#e0e0e0', borderRadius: 4, marginBottom: 6, width: '80%' }} />
                    <div style={{ height: 8, background: dark ? '#252525' : '#e8e8e8', borderRadius: 4, width: '60%' }} />
                  </div>
                </div>
              ))}
              <style>{`@keyframes shimmer { 0%, 100% { opacity: 1 } 50% { opacity: 0.55 } }`}</style>
            </div>
          )
        )}

        <style>{`
          .card-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
          .card-item { flex: 0 0 calc(50% - 5px); max-width: calc(50% - 5px); }
          @media (max-width: 768px) {
            .header-row { justify-content: center !important; }
            .header-stats-block { align-items: center !important; margin-left: 0 !important; width: auto !important; }
            .galerie-actions { flex-direction: column !important; align-items: stretch !important; }
            .galerie-actions .btn-ajouter { font-size: 17px !important; padding: 14px 20px !important; text-align: center; width: 100%; box-sizing: border-box; }
            .galerie-actions .btn-menu { width: 100%; }
            .galerie-actions .btn-menu > button { width: 100% !important; }
          }
          @media (min-width: 900px) { .card-item { flex: 0 0 calc(20% - 10px); max-width: calc(20% - 10px); } }
          .card-grid-compact .card-item { flex: 0 0 calc(33.333% - 7px) !important; max-width: calc(33.333% - 7px) !important; }
          @media (min-width: 900px) { .card-grid-compact .card-item { flex: 0 0 calc(12.5% - 9px) !important; max-width: calc(12.5% - 9px) !important; } }
          /* grands écrans (1440p et plus) : 6 cartes par ligne (10 en compact) au lieu de 5 (8), sinon elles deviennent immenses */
          @media (min-width: 1900px) { .card-item { flex: 0 0 calc(16.666% - 10px); max-width: calc(16.666% - 10px); } .card-grid-compact .card-item { flex: 0 0 calc(10% - 9px) !important; max-width: calc(10% - 9px) !important; } }
          .card-grid-compact .card-item p { font-size: 10px !important; }

          .sticker-badge {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: default;
            line-height: 1;
            transition: transform 0.15s;
          }
          .sticker-badge:hover { transform: scale(1.15); }
          .sticker-badge::after {
            content: attr(data-label);
            position: absolute;
            bottom: calc(100% + 8px);
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0,0,0,0.82);
            color: white;
            font-size: 12px;
            font-weight: 700;
            padding: 4px 10px;
            border-radius: 8px;
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.15s;
            z-index: 20;
            font-family: inherit;
          }
          .sticker-badge:hover::after { opacity: 1; }

          .sticker-team {
            position: relative;
            display: inline-flex;
            cursor: default;
            transition: transform 0.15s;
          }
          .sticker-team:hover { transform: scale(1.15); }
          .sticker-team::after {
            content: attr(data-label);
            position: absolute;
            bottom: calc(100% + 8px);
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0,0,0,0.82);
            color: white;
            font-size: 12px;
            font-weight: 700;
            padding: 4px 10px;
            border-radius: 8px;
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.15s;
            z-index: 20;
            font-family: inherit;
          }
          .sticker-team:hover::after { opacity: 1; }

          .sticker-holo {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: default;
            line-height: 1;
            transition: transform 0.15s;
            isolation: isolate;
            text-shadow: 0 0 1px white;
          }
          .sticker-holo:hover { transform: scale(1.15); }
          .sticker-holo::after {
            content: attr(data-label);
            position: absolute;
            bottom: calc(100% + 8px);
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0,0,0,0.82);
            color: white;
            font-size: 12px;
            font-weight: 700;
            padding: 4px 10px;
            border-radius: 8px;
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.15s;
            z-index: 20;
            font-family: inherit;
          }
          .sticker-holo:hover::after { opacity: 1; }
          /* halo multicolore : animé par la carte graphique (avant : text-shadow redessiné à chaque image) */
          .sticker-holo::before {
            content: '';
            position: absolute;
            inset: -6px;
            border-radius: 50%;
            z-index: -1;
            pointer-events: none;
            background: radial-gradient(closest-side, rgba(255,107,107,.95) 20%, rgba(255,107,107,.55) 55%, rgba(255,107,107,0) 100%);
            will-change: filter;
            animation: holo-glow 3s linear infinite;
          }
          @keyframes holo-glow {
            from { filter: hue-rotate(0deg); }
            to   { filter: hue-rotate(360deg); }
          }
          .holo-name {
            background: linear-gradient(90deg,#ff0080,#ff8c00,#ffee00,#00e676,#00b0ff,#e040fb,#ff0080);
            background-size: 300% 100%;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            background-position: 30% 50%; /* fixe : le défilement redessinait le texte en continu */
          }
        `}</style>
        
        {mounted && undoBanner && createPortal(
          <div key={undoBanner.id + (undoBanner.ids ? undoBanner.ids.join(',') : '')} role="status" style={{ position: 'fixed', bottom: 'var(--bottom-nav-h, 0px)', left: 0, right: 0, zIndex: 10000, background: '#fff', color: '#06122e', borderTop: '3px solid #06122e', padding: '12px 24px 14px', fontSize: 13, fontWeight: 700, boxShadow: '0 -6px 24px rgba(0,0,0,0.35)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ flex: 1 }}>🗑️ {t('gallery_deleted_toast').replace('{nom}', undoBanner.nom)}</span>
              <button onClick={() => undoBanner.ids ? undoBulkDelete(undoBanner.ids) : undoDeleteCard(undoBanner.id)}
                style={{ background: 'transparent', color: '#06122e', border: '3px solid #06122e', borderRadius: 0, padding: '7px 16px', fontSize: 13, fontWeight: 800, cursor: 'pointer', flexShrink: 0, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {t('gallery_undo')}
              </button>
            </div>
            {/* compte à rebours : la barre se vide pendant le délai d'annulation */}
            <i aria-hidden="true" style={{ display: 'block', height: 4, marginTop: 10, background: '#06122e', animation: `undoShrink ${UNDO_DELETE_DELAY_MS}ms linear forwards` }} />
            <style>{`@keyframes undoShrink { from { width: 100%; } to { width: 0; } } @media (prefers-reduced-motion: reduce) { [role="status"] > i { animation: none !important; } }`}</style>
          </div>,
          document.body
        )}

        {mounted && editMode && isOwner && selectedCards.size > 0 && createPortal(
          <div style={{ position: 'fixed', bottom: 'var(--bottom-nav-h, 0px)', left: 0, right: 0, zIndex: 9999, display: 'flex', alignItems: 'center', gap: 10, background: '#003DA6', color: 'white', borderRadius: '12px 12px 0 0', padding: '12px 24px', fontSize: 13, fontWeight: 700, flexWrap: 'wrap', boxShadow: '0 -4px 24px rgba(0,61,166,0.35)' }}>
            <SelectionHand images={cards.filter(c => selectedCards.has(getCardId(c))).slice(-7).map(c => c.f)} />
            <span style={{ flex: '1 1 120px' }}>{T(selectedCards.size > 1 ? 'selCardsMany' : 'selCardsOne', { n: selectedCards.size })}</span>
            {/* Assigner collection tag en masse */}
            {showBulkNewTag ? (
              <>
              <input
                autoFocus
                value={bulkNewTag}
                onChange={e => setBulkNewTag(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Escape') { setShowBulkNewTag(false); setBulkNewTag(''); return }
                  if (e.key !== 'Enter') return
                  const tag = bulkNewTag.trim()
                  if (!tag) { setShowBulkNewTag(false); return }
                  await addSelectedToCollection(tag)
                  setBulkNewTag(''); setShowBulkNewTag(false)
                }}
                placeholder={t('gallery_col_name_placeholder')}
                style={{ background: 'white', border: 'none', borderRadius: 6, color: '#111', padding: '5px 10px', fontSize: 12, fontWeight: 700, flexShrink: 0, width: 180, outline: 'none' }}
              />
              <button
                onMouseDown={e => e.preventDefault()}
                onClick={() => { setShowBulkNewTag(false); setBulkNewTag('') }}
                style={{ background: 'rgba(255,255,255,0.25)', border: 'none', borderRadius: 4, color: 'white', padding: '4px 8px', fontSize: 11, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
              >✕</button>
              </>
            ) : (
              <>
                <select
                  value=""
                  onChange={async (e) => {
                    const tag = e.target.value
                    if (!tag) return
                    if (tag === '__new__') { setShowBulkNewTag(true); return }
                    await addSelectedToCollection(tag)
                  }}
                  style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 6, color: 'white', padding: '4px 8px', fontSize: 12, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
                >
                  <option value="" style={{ color: '#333' }}>{T('ajouterA')}</option>
                  <option value="__new__" style={{ color: '#003DA6', fontWeight: 900 }}>{T('creerUneNouvelle')}</option>
                  {collectionTags.map(tag => (
                    <option key={tag} value={tag} style={{ color: '#333' }}>{tag}</option>
                  ))}
                </select>
                {(() => {
                  const selCollections = [...new Set(
                    [...selectedCards].flatMap(id => {
                      const card = cards.find(c => (c.isManuelle ? c.id_manuelle : c.f) === id)
                      return card?.collections || []
                    })
                  )]
                  if (selCollections.length === 0) return null
                  return (
                    <select
                      value=""
                      onChange={async (e) => {
                        const tag = e.target.value
                        if (!tag) return
                        if (tag === '__all__') { await removeSelectedFromAllCollections(); return }
                        await removeSelectedFromCollection(tag)
                      }}
                      style={{ background: 'rgba(239,68,68,0.25)', border: '1px solid rgba(239,68,68,0.5)', borderRadius: 6, color: 'white', padding: '4px 8px', fontSize: 12, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
                    >
                      <option value="" style={{ color: '#333' }}>{T('retirerDe')}</option>
                      {selCollections.map(tag => (
                        <option key={tag} value={tag} style={{ color: '#333' }}>{tag}</option>
                      ))}
                      <option value="__all__" style={{ color: '#b91c1c', fontWeight: 900 }}>{T('toutesLesCollections')}</option>
                    </select>
                  )
                })()}
              </>
            )}
            <button
              onClick={() => {
                // selectedCards contient déjà des getCardId(d) (id_manuelle ou f,
                // voir toggleCardSelection) — matcher GalerieExport là-dessus
                // directement plutôt que sur la seule URL photo (deux cartes sans
                // photo, ou avec le même scan réutilisé, partageraient sinon la
                // même clé et se retrouveraient toutes les deux dans l'export).
                setExportSelectionKeys(new Set(selectedCards))
                setExportSelectionOpen(true)
              }}
              style={{ background: 'rgba(255,255,255,0.2)', border: '1.5px solid rgba(255,255,255,0.5)', borderRadius: 6, color: 'white', padding: '4px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}
            >
              📤 Partager
            </button>
            <button
              onClick={startBulkEdit}
              style={{ background: 'rgba(255,255,255,0.2)', border: '1.5px solid rgba(255,255,255,0.5)', borderRadius: 6, color: 'white', padding: '4px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}
            >
              ✏️ Modifier en groupe
            </button>
            {(() => {
              const sel = [...selectedCards].map(id => cards.find(c => c.isManuelle && c.id_manuelle === id)).filter((c): c is Card => !!c && !c.vendue)
              if (!sel.length) return null
              const allOn = sel.every(c => c.disponible_vente)
              return (
                <button onClick={() => bulkSetVente(!allOn)}
                  style={{ background: 'rgba(255,255,255,0.2)', border: '1.5px solid rgba(255,255,255,0.5)', borderRadius: 6, color: 'white', padding: '4px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {allOn ? T('bulkUnsell') : T('bulkSell')}
                </button>
              )
            })()}
            {[...selectedCards].some(id => cards.find(c => c.isManuelle && c.id_manuelle === id)) && (
              bulkDeleteConfirm ? (
                <>
                  <span style={{ flexShrink: 0 }}>{T('supprimerDefinitivement')}</span>
                  <button onClick={bulkDeleteSelected} aria-label={T('confirmerLaSuppressionGroupee')}
                    style={{ background: '#e74c3c', color: 'white', border: 'none', borderRadius: 6, padding: '4px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap' }}>
                    {T('confirmer2')}
                  </button>
                  <button onClick={() => setBulkDeleteConfirm(false)} aria-label={T('annulerLaSuppressionGroupee')}
                    style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 6, color: 'white', padding: '4px 10px', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
                    ✕
                  </button>
                </>
              ) : (
                <button onClick={() => setBulkDeleteConfirm(true)} aria-label={T('supprimerLesCartesSelectionnees')}
                  style={{ background: 'rgba(239,68,68,0.25)', border: '1.5px solid rgba(239,68,68,0.5)', borderRadius: 6, color: 'white', padding: '4px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {T('supprimer')}
                </button>
              )
            )}
            <button onClick={() => setSelectedCards(new Set())} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 6, color: 'white', padding: '4px 10px', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
              {T('deselectionner2')}
            </button>
          </div>,
          document.body
        )}

        <GalerieExport
          cards={cards}
          profileName={profile?.display_name || ''}
          avatarUrl={profile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.display_name || 'U')}&background=003DA6&color=fff&size=128`}
          accent={accent}
          lang={lang}
          cardValues={cardValues}
          isOwner={isOwner}
          open={exportOpen}
          onOpenChange={setExportOpen}
          hideTrigger
          renderStudio={isOwner ? () => {
        const ok = (c: Card) => /^https?:///.test(c.thumb || c.f)
        const fmt = (c: Card) => ({ f: c.f, n: c.n, y: c.y, s: c.s, t: c.t, thumb: c.thumb, rc: c.rc, auto: c.auto, patch: c.patch, num: c.num, g: c.g })
        const sel = cards.filter(c => selectedCards.has(getCardId(c)) && ok(c))
        // « plus précieuses » : d'abord les plus rares (1/1, puis /5, /10, /25…), à tirage égal les autos et patchs, puis la valeur estimée
        const tirage = (c: Card) => { const m = (c.num || '').trim().match(/\/(\d+)$/); return m ? parseInt(m[1]) : Infinity }
        const byValue = cards.filter(ok).sort((a, b) => (tirage(a) - tirage(b)) || ((b.auto ? 2 : 0) + (b.patch ? 1 : 0) - (a.auto ? 2 : 0) - (a.patch ? 1 : 0)) || ((cardValues.get(b.f) ?? 0) - (cardValues.get(a.f) ?? 0)))
        const recent = cards.filter(ok).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
        const rnd = cards.filter(ok).sort(() => Math.random() - 0.5)
        return <ExportStudio ownerName={profile?.display_name || ''} all={cards.filter(ok).map(fmt)} embedded onClose={() => setExportOpen(false)} pools={[
          { key: 'sel', label: T('mesCartesSelectionnees'), cards: sel.map(fmt) },
          { key: 'val', label: T('mesPlusPrecieuses'), cards: byValue.map(fmt) },
          { key: 'new', label: T('mesDernieresAjoutees'), cards: recent.map(fmt) },
          { key: 'rnd', label: T('auHasard'), cards: rnd.map(fmt) },
        ]} />
          } : undefined}
        />

        <GalerieExport
          cards={cards}
          profileName={profile?.display_name || ''}
          avatarUrl={profile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.display_name || 'U')}&background=003DA6&color=fff&size=128`}
          accent={accent}
          lang={lang}
          cardValues={cardValues}
          isOwner={isOwner}
          restrictToKeys={exportSelectionKeys}
          open={exportSelectionOpen}
          onOpenChange={setExportSelectionOpen}
          hideTrigger
        />

        {mounted && qrMode && createPortal(
          <div style={{ position: 'fixed', bottom: 'var(--bottom-nav-h, 0px)', left: 0, right: 0, zIndex: 9999, display: 'flex', alignItems: 'center', gap: 10, background: '#7c3aed', color: 'white', borderRadius: '12px 12px 0 0', padding: '12px 24px', fontSize: 13, fontWeight: 700, flexWrap: 'wrap', boxShadow: '0 -4px 24px rgba(124,58,237,0.35)' }}>
            <SelectionHand images={cards.filter(c => qrSelected.has(getCardId(c))).slice(-7).map(c => c.f)} />
            <span style={{ flex: '1 1 160px' }}>
              {qrSelected.size === 0
                ? T('cliqueSurDesCartes')
                : T(qrSelected.size > 1 ? 'selN' : 'selN1', { n: qrSelected.size })}
            </span>
            {qrSelected.size > 0 && (
              <button onClick={() => setQrSelected(new Map())}
                style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 6, color: 'white', padding: '4px 10px', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
                {T('deselectionnerTout')}
              </button>
            )}
            <button onClick={downloadQrCodes} disabled={qrSelected.size === 0 || qrDownloading}
              style={{ background: qrSelected.size > 0 && !qrDownloading ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)', border: '1.5px solid rgba(255,255,255,0.5)', borderRadius: 6, color: 'white', padding: '6px 14px', cursor: qrSelected.size > 0 && !qrDownloading ? 'pointer' : 'default', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
              {qrDownloading ? T('generation') : `⬇ ${T('download')}${qrSelected.size > 0 ? ` ${qrSelected.size} QR` : ''}`}
            </button>
            <button onClick={openSaleLabels} disabled={qrSelected.size === 0}
              style={{ background: qrSelected.size > 0 ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)', border: '1.5px solid rgba(255,255,255,0.5)', borderRadius: 6, color: 'white', padding: '6px 14px', cursor: qrSelected.size > 0 ? 'pointer' : 'default', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
              {T('etiquettesDeVente')}
            </button>
            <button onClick={() => { setQrMode(false); setQrSelected(new Map()) }}
              style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 6, color: 'white', padding: '4px 10px', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
              ✕ Quitter
            </button>
          </div>,
          document.body
        )}

        {activeTab === 'collection' && todoIds.length > 0 && (
          <div className="da-draft" role="status">
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{T(todoIds.length > 1 ? 'todoMany' : 'todoOne', { n: todoIds.length })}</b>
              <div className="da-draft-sub">{T('ajouteesEnLotSans')}</div>
            </div>
            <button type="button" className="da-confirm-btn primary" onClick={() => { const ids = todoIds.slice(0, 60); router.push(`/galerie/${userId}/editer/${ids[0]}${ids.length > 1 ? `?queue=${ids.join(',')}&qidx=0` : ''}`) }}>{T('completer')}</button>
          </div>
        )}
        {isOwner && activeTab === 'collection' && (
          <NameCleanup userId={userId} cards={cards} onApplied={(field, ids, value) => { const set = new Set(ids); setCards(prev => prev.map(c => c.id_manuelle && set.has(c.id_manuelle) ? (field === 'nom' ? { ...c, n: value } : { ...c, t: value }) : c)) }} />
        )}
        {resumeOffer && activeTab === 'collection' && viewMode === 'grid' && (
          <div className="da-draft" role="status">
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{T('reprendreOuTuT')}</b>
              <div className="da-draft-sub">{resumeOffer.card ? T('derniereCarteOuverte', { v0: resumeOffer.card }) : resumeOffer.n ? T('versLaCarteN', { v0: resumeOffer.n }) : T('plusBasDansTa')}</div>
            </div>
            <button type="button" className="da-confirm-btn primary" onClick={resumeNow}>Reprendre</button>
            <button type="button" className="da-confirm-btn" onClick={dismissResume} aria-label={T('nePlusProposer')}>✕</button>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginBottom: 10 }}>
          <button type="button" onClick={() => setViewMode('grid')} title={t('gallery_view_grid')} style={{
            border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
            background: viewMode === 'grid' ? accent : (dark ? '#2a2a2a' : '#f0f0f0'), color: viewMode === 'grid' ? 'white' : (dark ? '#ccc' : '#555'),
          }}>▦ {t('gallery_view_grid')}</button>
          <button type="button" onClick={() => setViewMode('timeline')} title={t('gallery_view_timeline')} style={{
            border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
            background: viewMode === 'timeline' ? accent : (dark ? '#2a2a2a' : '#f0f0f0'), color: viewMode === 'timeline' ? 'white' : (dark ? '#ccc' : '#555'),
          }}>📅 {t('gallery_view_timeline')}</button>
          <button type="button" className="da-story-btn" onClick={() => setStoryIdx(0)} title={T('defileTesCartesEn')} disabled={filtered.length === 0} style={{
            border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
            background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#ccc' : '#555',
          }}>{T('defile')}</button>
          {viewMode === 'grid' && (
            <button type="button" onClick={toggleCompactView} title="Vue compacte" style={{
              border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
              background: compactView ? accent : (dark ? '#2a2a2a' : '#f0f0f0'), color: compactView ? 'white' : (dark ? '#ccc' : '#555'),
            }}>▪▪▪ Compact</button>
          )}
        </div>

        {viewMode === 'timeline' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {timelineGroups.length === 0 && (
              <p style={{ color: '#999', textAlign: 'center', padding: 30 }}>{t('gallery_no_match_title')}</p>
            )}
            {timelineGroups.map(group => (
              <div key={group.key}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <span style={{ fontWeight: 900, fontSize: 14, color: dark ? '#eee' : '#121212' }}>{group.label}</span>
                  <span style={{ fontSize: 11, color: '#999', fontWeight: 700 }}>{group.cards.length} {t('gallery_cards')}</span>
                  <div style={{ flex: 1, height: 1, background: dark ? '#2a2a2a' : '#eee' }} />
                </div>
                <div className="film-strip">
                  {group.cards.map((c, fi) => (
                    <div key={getCardId(c)} className="film-frame">
                    <div onClick={() => setPopup(c)} role="button" tabIndex={0} aria-label={c.n}
                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPopup(c) } }}
                      style={{
                      width: '100%', cursor: 'pointer', overflow: 'hidden',
                      ...coloredBorder(cardTagColor(c)),
                    }}>
                      <CardLink slug={profile?.slug || userId} cardKey={c.f}>{renderCardImage(c)}</CardLink>
                    </div>
                    <div className="film-meta"><span>{String(fi + 1).padStart(2, '0')}A</span><span>{c.created_at ? new Date(c.created_at).toLocaleDateString(currentLocale(), { day: '2-digit', month: '2-digit' }) : ''}</span></div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {viewMode === 'grid' && activeTab === 'collection' && jumpKeys.length > 3 && !editMode && <JumpBar keys={jumpKeys} onJump={jumpTo} />}
        {viewMode === 'grid' && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={e => setActiveDragId(e.active.id as string)}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={displayed.map(getCardId)} strategy={rectSortingStrategy}>
          <div ref={el => { gridRef.current = el; cardGridReveal.ref.current = el }} className={`card-grid ${cardGridReveal.className}${compactView ? ' card-grid-compact' : ''}${gridCols ? ' card-grid-cols' : ''}`} data-cols={gridCols ?? undefined} data-cardbg={(noelSeason && cardBgPreview === undefined ? 'pain_epice' : shownCardBg) || undefined} style={{ ...(gridCols ? { '--cols': gridCols } : {}), '--cardbg-accent': accent } as React.CSSProperties} onTouchStart={gridTouchStart} onTouchMove={gridTouchMove}>
          {displayed.map((d, idx) => (
            <SortableCard
              key={getCardId(d)}
              id={getCardId(d)}
              disabled={!editMode || !isOwner || sortBy !== 'default'}
              className={`card-item${justAddedIds.has(getCardId(d)) ? ' card-just-added' : ''}${!initialCascadeDone && idx < 24 ? ' card-cascade-in' : ''}${numTier(d.num) !== 'std' ? ` gc-rare gc-${numTier(d.num)}` : ''}`}
              onLongPress={qrMode ? undefined : editMode && isOwner ? () => startPaintSelect(d) : () => { hapticTap(); setTileMenu(d) }}
              onPaintMove={handlePaintMove}
              onPaintEnd={handlePaintEnd}
              onClick={() => {
                if (qrMode) { toggleQrCard(d); return }
                if (editMode && isOwner) { toggleCardSelection(getCardId(d)); return }
                if (!editMode) setPopup(d)
              }}
              style={{
              ...(!initialCascadeDone && idx < 24 ? { animationDelay: `${idx * 25}ms` } : {}),
              borderRadius: 8, padding: 8,
              background: qrSelected.has(getCardId(d)) ? '#f5f3ff' : selectedCards.has(getCardId(d)) ? '#e8f0fe' : 'white',
              outline: qrSelected.has(getCardId(d)) ? '2px solid #7c3aed' : selectedCards.has(getCardId(d)) ? '2px solid #003DA6' : 'none',
              cursor: qrMode ? 'pointer' : (editMode && isOwner && sortBy === 'default' ? 'pointer' : editMode ? 'default' : 'pointer'),
              ...((privateCards.has(d.f) && isOwner)
                ? { border: '2px solid #e74c3c' }
                : coloredBorder(cardTagColor(d))),
              // couleur du cadre de la vignette, reprise par l'ombre décalée au survol (voir .card-item:hover dans da.css)
              ['--sticker' as string]: (privateCards.has(d.f) && isOwner) ? '#e74c3c' : (() => { const c = cardTagColor(d); return isGradient(c) ? (c.match(/#[0-9a-fA-F]{3,6}/)?.[0] || accent) : c })(),
              boxSizing: 'border-box',
              opacity: activeDragId === getCardId(d) ? 0.35 : privateCards.has(d.f) && isOwner ? 0.7 : 1,
              ...(activeDragId === getCardId(d) ? { outline: '2px dashed #003DA6', outlineOffset: -2, background: dark ? '#1a2b57' : '#eef4ff' } : {}),
              position: 'relative',
              transition: 'opacity 0.15s',
              overflow: 'visible',
            }}>
              {editMode && isOwner && selectedCards.has(getCardId(d)) && (
                <>
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,61,166,0.14)', zIndex: 1, borderRadius: 6, pointerEvents: 'none' }} />
                  <div className="selection-check-pop" style={{ position: 'absolute', top: 6, left: 6, background: '#003DA6', color: 'white', fontSize: 13, width: 22, height: 22, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3, fontWeight: 900, boxShadow: '0 2px 8px rgba(0,61,166,0.5)' }}>
                    ✓
                  </div>
                </>
              )}
              {qrMode && qrSelected.has(getCardId(d)) && (
                <div style={{ position: 'absolute', top: 6, left: 6, background: '#7c3aed', color: 'white', fontSize: 11, width: 22, height: 22, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3, fontWeight: 900 }}>
                  ▦
                </div>
              )}

              {/* Actions rapides au survol (ordinateur seulement, hors mode édition / QR) : partager, et modifier pour le propriétaire */}
              {!editMode && !qrMode && (
                <div className="da-tile-actions">
                  <button type="button" onClick={e => { e.stopPropagation(); shareCardNative(d) }} aria-label={T('partager3', { v0: d.n })}>{T('partager')}</button>
                  {isOwner && d.isManuelle && d.id_manuelle && (
                    <button type="button" onClick={e => { e.stopPropagation(); router.push(`/galerie/${userId}/editer/${d.id_manuelle}`) }} aria-label={T('modifier2', { v0: d.n })}>{T('modifier')}</button>
                  )}
                </div>
              )}

              {/* Actions du mode édition (Confidentialité + Suppression) */}
              {editMode && isOwner && (
                <div style={{ position: 'absolute', top: 4, left: 0, right: 0, zIndex: 2, display: 'flex', flexDirection: 'column', gap: 4, padding: '0 4px' }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={e => { e.stopPropagation(); togglePrivate(d.f) }} style={{
                      flex: 1, background: privateCards.has(d.f) ? '#e74c3c' : '#003DA6',
                      color: 'white', border: 'none', borderRadius: 6,
                      padding: '4px 4px', fontSize: 9, fontWeight: 900, cursor: 'pointer',
                    }}>
                      {privateCards.has(d.f) ? t('gallery_make_public') : t('gallery_make_private')}
                    </button>
                    {d.isManuelle && d.id_manuelle && (<>
                      <button onClick={e => { e.stopPropagation(); router.push(`/galerie/${userId}/editer/${d.id_manuelle}`) }} style={{
                        background: '#f59e0b', color: 'white', border: 'none', borderRadius: 6,
                        padding: '4px 6px', fontSize: 10, fontWeight: 900, cursor: 'pointer',
                      }} title={t('gallery_edit_card')}>
                        ✏️
                      </button>
                      <button onClick={e => { e.stopPropagation(); setDeleteCardConfirm(d.id_manuelle!) }} style={{
                        background: '#e74c3c', color: 'white', border: 'none', borderRadius: 6,
                        padding: '4px 6px', fontSize: 10, fontWeight: 900, cursor: 'pointer',
                      }} title={t('gallery_delete_card')}>
                        🗑️
                      </button>
                      {deleteCardConfirm === d.id_manuelle && <ConfirmDeleteCard image={d.f} name={d.n} onCancel={() => setDeleteCardConfirm(null)} onConfirm={() => { handleDeleteCard(d.id_manuelle!, d.f); setDeleteCardConfirm(null) }} />}
                    </>)}
                  </div>
                </div>
              )}
              {(() => {
                return <div className={`holo-light${numTier(d.num) !== 'std' ? ` halo halo-${numTier(d.num)}` : ''}`} style={{ width: '100%', marginBottom: 6 }}>
                <CardLink slug={profile?.slug || userId} cardKey={d.f}>{renderCardImage(d)}</CardLink>
                {!!currentUser && !isOwner && !qrMode && d.isManuelle && d.id_manuelle && d.disponible_vente && !d.vendue && !d.reservee && (
                  <LotButton className="lot-on-tile" sellerId={userId} sellerName={profile?.display_name || t('gallery_default_collector')} card={{ id: String(d.id_manuelle), nom: d.n, image: d.thumb || d.f, prix: d.prix_vente != null ? Number(d.prix_vente) : null }} />
                )}
                {(d.quantite || 1) > 1 && <span aria-label={`${d.quantite} exemplaires`} title={`${d.quantite} exemplaires`} style={{ position: 'absolute', right: 6, bottom: 6, zIndex: 5, background: '#2f6bff', color: '#fff', font: '800 12px system-ui', padding: '2px 7px', letterSpacing: '.04em', pointerEvents: 'none', boxShadow: '0 1px 4px rgba(0,0,0,.45)' }}>×{d.quantite}</span>}
                {(d.vendue || d.disponible_vente || (isOwner && privateCards.has(d.f))) && (
                  <div className="sash-clip" aria-hidden>
                    {isOwner && privateCards.has(d.f) && <i className="sash sash-tl" style={{ background: '#c0392b' }}>{t('gallery_private')}</i>}
                    {d.vendue
                      ? <i className="sash sash-tr" title={t('gallery_sold_badge')} style={{ background: '#8e2b22' }}>{t('gallery_sold_badge').toUpperCase()}</i>
                      : d.disponible_vente && (d.reservee
                        ? <i className="sash sash-tr" title={T('uneOffreAEte')} style={{ background: '#c98a12' }}>{T('reservee')}</i>
                        : <i className="sash sash-tr" title={t('gallery_for_sale_title')} style={{ background: '#1f9d55' }}>{t('gallery_for_sale_label')}</i>)}
                    {!d.vendue && d.disponible_vente && d.prix_vente != null && (
                      <PriceTag price={Number(d.prix_vente)} title={t('gallery_for_sale_title')} />
                    )}
                  </div>
                )}
              </div>
              })()}
              {(() => {
                // Carte multi-equipes (trade, college teammates...) : "Team A/Team B" --
                // meme separateur que guide-blocks/SetlistEmbedBlock.tsx. Medaillon de
                // chaque equipe (gauche/droite) + degrade des 2 couleurs au lieu d'une
                // seule (voir .gc-bot / .gc-med-r dans da.css).
                const cardTeams = [...new Set((d.t || '').split('/').map(s => s.trim()).filter(Boolean))]
                const barColor = teamBarColor(cardTeams[0] || null)
                const barColor2 = cardTeams[1] ? teamBarColor(cardTeams[1]) : null
                return (
                  <div className="gc-slot" style={{ ['--gt' as string]: barColor || 'transparent', ['--gt2' as string]: barColor2 || barColor || 'transparent' }}>
                    {barColor && <div className="gc-bar" style={{ background: barColor2 ? `linear-gradient(90deg, ${barColor}, ${barColor2})` : barColor }} />}
                    {barColor && teamMark(cardTeams[0], 24, 'gc-med')}
                    {barColor2 && teamMark(cardTeams[1], 24, 'gc-med gc-med-r')}
                    <AtoutsStrip rc={d.rc} auto={d.auto} patch={d.patch} num={d.num} memo={!!(d.item_type && d.item_type !== 'card')} plate={!!d.printing_plate} />
                  </div>
                )
              })()}
              {(() => {
                const cardTeams = [...new Set((d.t || '').split('/').map(s => s.trim()).filter(Boolean))]
                const gt = teamBarColor(cardTeams[0] || null) || 'transparent'
                const gt2 = cardTeams[1] ? (teamBarColor(cardTeams[1]) || gt) : gt
                return (
              <div className="gc-bot" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 4, marginTop: 4, ['--gt' as string]: gt, ['--gt2' as string]: gt2 }}>
                <div style={{ minWidth: 0 }}>
                  <p className="gc-name" style={{ margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="da-display" style={{ fontSize: 19, lineHeight: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.n}</span>
                  </p>
                  <p style={{ fontSize: 10, color: accent, fontWeight: 700, margin: '2px 0', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.v}</p>
                  <p style={{ fontSize: 10, color: '#999', marginTop: 2, display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.y} {d.br} {d.s}</span>
                  </p>
                  {isTcg(d.jeu) && (
                    <p style={{ margin: '3px 0 0', display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {d.card_number && <span style={TCG_PILL}>{d.card_number}</span>}
                      {d.rarete && <span style={{ ...TCG_PILL, background: getTcgGame(d.jeu)?.color || '#7a2bff', color: '#111' }}>{d.rarete}</span>}
                      {d.langue && <span style={TCG_PILL}>{d.langue}</span>}
                      {d.edition && <span style={{ ...TCG_PILL, background: '#e0a526', color: '#1a1200' }}>{d.edition}</span>}
                      {d.etat && <span style={{ ...TCG_PILL, background: '#1e9e57' }}>{d.etat}</span>}
                    </p>
                  )}
                </div>
                <div className="gc-right">
                {/* Boutons like + commentaires */}
                {!editMode && (() => {
                  const likeInfo = cardLikes.get(d.f) || { count: 0, liked: false }
                  return (
                  <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                    <button
                      onClick={async (e) => {
                        e.stopPropagation()
                        if (!currentUser) return
                        const isLiked = likeInfo.liked
                        setCardLikes(prev => {
                          const m = new Map(prev)
                          m.set(d.f, { count: likeInfo.count + (isLiked ? -1 : 1), liked: !isLiked })
                          return m
                        })
                        if (isLiked) {
                          await supabase.from('card_likes').delete().eq('card_key', d.f).eq('gallery_user_id', userId).eq('liker_user_id', currentUser)
                        } else {
                          await supabase.from('card_likes').upsert({ card_key: d.f, gallery_user_id: userId, liker_user_id: currentUser }, { onConflict: 'card_key,gallery_user_id,liker_user_id' })
                          // Notifier le propriétaire de la carte (pas soi-même)
                          if (currentUser !== userId) {
                            const { data: liker } = await supabase.from('profiles').select('display_name').eq('id', currentUser).single()
                            const likerName = liker?.display_name || 'Quelqu\'un'
                            const lien = d.id_manuelle ? `/s/${d.id_manuelle}` : await getCsvCardSharePath(userId, d.f)
                            // L'insert dans "notifications" se fait desormais cote serveur
                            // (api/like-notify), seul endroit capable de verifier les
                            // preferences de notification sans exposer la cle service-role.
                            const { data: { session } } = await supabase.auth.getSession()
                            if (session?.access_token) {
                              fetch('/api/like-notify', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                                body: JSON.stringify({ toUserId: userId, likerName, lien, cardKey: d.f }),
                              }).catch(() => {})
                            }
                          }
                        }
                      }}
                      title="J'aime"
                      style={{
                        background: 'none', border: 'none', cursor: currentUser ? 'pointer' : 'default',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1,
                        padding: '2px 4px', flexShrink: 0,
                      }}
                    >
                      <LikeFace liked={likeInfo.liked} count={likeInfo.count} layout="stack" heartSize={16} countStyle={{ fontSize: 9, fontWeight: 800, color: likeInfo.liked ? '#e53935' : '#bbb' }} />
                    </button>
                  </div>
                  )
                })()}
                </div>
              </div>
                )
              })()}
          </SortableCard>
          ))}
          </div>
          </SortableContext>
        </DndContext>
        )}

        {/* Scroll infini */}
        {loaded && (
          <div style={{ textAlign: 'center', padding: '20px 0', color: '#999', fontSize: 13 }}>
            {displayed.length < filtered.length ? (
              <div ref={loaderRef} style={{ padding: 20 }}>
                <div style={{ display: 'inline-block', width: 24, height: 24, border: '3px solid #eee', borderTopColor: '#003DA6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
              </div>
            ) : filtered.length > 0 ? (
              <p style={{ color: '#bbb', fontSize: 12 }}>{filtered.length} {t('gallery_total')}</p>
            ) : cards.length > 0 && filtered.length === 0 ? (
              <div style={{ padding: '60px 20px', textAlign: 'center' }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                <p style={{ fontWeight: 800, fontSize: 15, marginBottom: 8 }}>{t('gallery_no_match_title')}</p>
                <p style={{ color: '#999', fontSize: 13, marginBottom: 16 }}>{t('gallery_no_match_sub')}</p>
                <button onClick={() => { if (searchInputRef.current) searchInputRef.current.value = ''; setHasSearchText(false); setSearch(''); setFTeam(''); setFBrand(''); setFYear(''); setFCollectionTag(''); setPinTeam(''); setActiveFilters({ rc: false, auto: false, num: false, patch: false }); setFilterVente(false); setNumMax(null); setNumMin(null); setNlpHint([]) }} style={{ background: '#003DA6', color: 'white', padding: '10px 20px', borderRadius: 50, fontWeight: 800, fontSize: 13, border: 'none', cursor: 'pointer' }}>
                  {t('gallery_clear_filters')}
                </button>
              </div>
            ) : cards.length === 0 ? (
              <div className="scan-result-land">
                <EmptyState
                  icon={<EmptyGalleryIllustration />}
                  title={isOwner ? T('taGalerieEstVide') : 'Galerie vide'}
                  subtitle={isOwner ? T('ajouteTaPremiereCarte') : T('ceCollectionneurNA')}
                  action={isOwner ? (
                    <Link href={`/galerie/${userId}/ajouter`} style={{ background: '#003DA6', color: 'white', padding: '12px 24px', borderRadius: 50, fontWeight: 800, fontSize: 14, textDecoration: 'none', display: 'inline-block' }}>{T('ajouterUneCarte')}</Link>
                  ) : undefined}
                />
              </div>
            ) : null}
          </div>
        )}
        </>}
      </div>

      {followModalTab && (
        <FollowListModal
          userId={userId}
          initialTab={followModalTab}
          onClose={() => setFollowModalTab(null)}
          accent={accent}
        />
      )}

      {commentCard && (
        <CommentsModal
          title={commentCard.n}
          onClose={() => { setCommentCard(null); loadCommentCounts(userId) }}
          galerieUserId={userId}
          cardKey={commentCard.f}
          accent={accent}
          isOwner={isOwner}
          emptyLabel={T('soyezLePremierA')}
        />
      )}

      {recapOpen && isOwner && wrappedSeason && <YearRecap cards={cards} grails={grailCards.map(x => x.card_key)} ownerName={profile?.display_name || ''} onClose={() => setRecapOpen(false)} />}
      {storyIdx !== null && <Defile cards={filtered} startIndex={storyIdx} onClose={() => setStoryIdx(null)} onOpen={c => setPopup(c as Card)} />}

      {popup && randomTeamId && (
        <button onClick={rerollRandomTeamCard} disabled={rerolling} title={t('gallery_reroll_random_card')} style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 1000001,
          width: 56, height: 56, borderRadius: '50%', border: 'none',
          background: accent, color: 'white', fontSize: 24,
          cursor: rerolling ? 'wait' : 'pointer', boxShadow: '0 4px 20px rgba(0,0,0,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {rerolling ? '⏳' : '🎲'}
        </button>
      )}

      {popup && (
        <Viewer3D popup={popup} accent={accent} onClose={() => setPopup(null)} getTags={getTags} userId={userId} userSlug={profile?.slug || userId}
          isOwner={isOwner} currentUserId={currentUser ?? undefined}
          cardValue={cardValues.get(popup.f)}
          onValueSave={isOwner ? async (val) => {
            if (val == null) {
              await supabase.from('card_values').delete().eq('user_id', uid).eq('card_key', popup.f)
              setCardValues(prev => { const m = new Map(prev); m.delete(popup.f); return m })
            } else {
              await supabase.from('card_values').upsert({ user_id: userId, card_key: popup.f, valeur: val }, { onConflict: 'user_id,card_key' })
              setCardValues(prev => new Map(prev).set(popup.f, val))
            }
          } : undefined}
          onProposeTrade={!isOwner && currentUser && popup.id_manuelle ? () => setTradeCard(popup) : undefined}
          onPriceChange={(card, prix_vente) => {
            // un prix = la carte est aussi marquée disponible (même effet que le bouton Vente/Échange)
            const upd = (c: Card): Card => sameCard(c, card) ? { ...c, prix_vente, ...(prix_vente != null ? { disponible_vente: true } : {}) } : c
            setCards(prev => prev.map(upd))
            updatePopup(prev => prev ? upd(prev) : prev)
          }}
          onReservedChange={(card, reservee) => {
            setCards(prev => prev.map(c => sameCard(c, card) ? { ...c, reservee } : c))
            updatePopup(prev => prev && sameCard(prev, card) ? { ...prev, reservee } : prev)
          }}
          onVendueChange={(card, vendue) => {
            setCards(prev => prev.map(c => sameCard(c, card) ? { ...c, vendue } : c))
            updatePopup(prev => prev && sameCard(prev, card) ? { ...prev, vendue } : prev)
          }}
          onDisponibleVenteChange={(card, disponible_vente) => {
            // retirer Vente/Trade retire aussi le prix (l'étiquette n'a plus de sens)
            const upd = (c: Card): Card => sameCard(c, card) ? { ...c, disponible_vente, ...(disponible_vente ? {} : { prix_vente: null }) } : c
            setCards(prev => prev.map(upd))
            updatePopup(prev => prev ? upd(prev) : prev)
          }}
          onDeleteCard={isOwner && popup.id_manuelle ? () => {
            handleDeleteCard(popup.id_manuelle!, popup.f)
            setPopup(null)
          } : undefined}
          onNext={() => {
            if (!popup) return
            const idx = filtered.findIndex(c => c.f === popup.f)
            if (idx < filtered.length - 1) setPopup(filtered[idx + 1])
          }}
          onPrev={() => {
            if (!popup) return
            const idx = filtered.findIndex(c => c.f === popup.f)
            if (idx > 0) setPopup(filtered[idx - 1])
          }}
          onAddToMyGallery={!isOwner && currentUser ? async () => {
            if (addedCards.has(popup.f)) return 'duplicate'
            // "Déjà dans ma collection" doit exiger une correspondance exacte sur toutes
            // les infos de la carte, pas juste le nom + collection — sinon deux cartes du
            // même joueur mais d'année/marque/tirage différents se marquaient à tort comme
            // déjà possédées.
            let dupQuery = supabase.from('cartes_manuelles')
              .select('id').eq('user_id', currentUser).eq('nom', popup.n).eq('collection', popup.s || '')
              .eq('auto', !!popup.auto).eq('rc', !!popup.rc).eq('patch', !!popup.patch)
            if (popup.v) dupQuery = dupQuery.eq('variation', popup.v)
            else dupQuery = (dupQuery as any).is('variation', null)
            if (popup.y) dupQuery = dupQuery.eq('annee', popup.y)
            else dupQuery = (dupQuery as any).is('annee', null)
            if (popup.br) dupQuery = dupQuery.eq('marque', popup.br)
            else dupQuery = (dupQuery as any).is('marque', null)
            if (popup.num) dupQuery = dupQuery.eq('num', popup.num)
            else dupQuery = (dupQuery as any).is('num', null)
            const { data: existing } = await dupQuery.limit(1)
            if (existing && existing.length > 0) {
              setAddedCards(prev => new Set(prev).add(popup.f))
              return 'duplicate'
            }
            const verso = popup.b !== popup.f ? popup.b : null
            await supabase.from('cartes_manuelles').insert({
              user_id: currentUser,
              nom: popup.n || null, equipe: popup.t || null, annee: popup.y || null,
              marque: popup.br || null, collection: popup.s || null, variation: popup.v || null,
              num: popup.num || null, card_number: popup.card_number || null,
              auto: popup.auto, rc: popup.rc, patch: popup.patch, booklet: popup.booklet || false,
              grade: popup.g || 'Raw',
              image_recto: popup.f || null, image_verso: verso,
            })
            setAddedCards(prev => new Set(prev).add(popup.f))
            return 'added'
          } : undefined}
          initialAddState={addedCards.has(popup.f) ? 'added' : 'idle'}
          likeData={cardLikes.get(popup.f) || { count: 0, liked: false }}
          onLike={currentUser ? async () => {
            const likeInfo = cardLikes.get(popup.f) || { count: 0, liked: false }
            const isLiked = likeInfo.liked
            setCardLikes(prev => {
              const m = new Map(prev)
              m.set(popup.f, { count: likeInfo.count + (isLiked ? -1 : 1), liked: !isLiked })
              return m
            })
            if (isLiked) {
              await supabase.from('card_likes').delete().eq('card_key', popup.f).eq('gallery_user_id', userId).eq('liker_user_id', currentUser)
            } else {
              await supabase.from('card_likes').upsert({ card_key: popup.f, gallery_user_id: userId, liker_user_id: currentUser }, { onConflict: 'card_key,gallery_user_id,liker_user_id' })
              if (currentUser !== userId) {
                const { data: liker } = await supabase.from('profiles').select('display_name').eq('id', currentUser).single()
                const likerName = liker?.display_name || 'Quelqu\'un'
                const lien = popup.id_manuelle ? `/s/${popup.id_manuelle}` : await getCsvCardSharePath(userId, popup.f)
                // Voir commentaire plus haut dans ce fichier -- insert deplace cote serveur.
                const { data: { session } } = await supabase.auth.getSession()
                if (session?.access_token) {
                  fetch('/api/like-notify', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` }, body: JSON.stringify({ toUserId: userId, likerName, lien, cardKey: popup.f }) }).catch(() => {})
                }
              }
            }
          } : undefined}
          allCollectionTags={collectionTags}
          onCollectionsChange={(card, next) => {
            // Les écritures DB sont faites par CollectionMultiSelect ; on met à jour l'état local
            const cols = [...new Set(next)]
            setCards(prev => prev.map(c => c.f === card.f ? { ...c, collections: cols, collection_tag: cols[0] || '' } : c))
            updatePopup(prev => prev ? { ...prev, collections: cols, collection_tag: cols[0] || '' } : null)
            setCollectionTags(prev => [...new Set([...prev, ...cols])].sort())
          }}
        />
      )}

      {showBackToTop && activeTab !== 'library' /* le classeur a ses propres boutons en bas : la flèche les recouvrait */ && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          style={{
            position: 'fixed', bottom: `calc(88px + ${isApp ? NAV_TOTAL_HEIGHT_CSS : '0px'})`, right: 24, zIndex: 9000,
            width: 44, height: 44, borderRadius: '50%',
            background: accent, color: 'white', border: 'none',
            fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
            transition: 'opacity 0.2s',
          }}
          aria-label={T('retourEnHaut')}
        >↑</button>
      )}

      {tradeCard && tradeCard.id_manuelle && (
        <TradeModal
          targetCard={{
            id: tradeCard.id_manuelle,
            nom: tradeCard.n,
            annee: tradeCard.y,
            marque: tradeCard.br,
            image_recto: tradeCard.f,
          }}
          targetUserId={userId}
          targetUserName={profile?.display_name || t('gallery_default_collector')}
          onClose={() => setTradeCard(null)}
          onSuccess={() => { setTradeCard(null); setTradeSent(true) }}
        />
      )}

      {tradeSent && (
        <div
          onClick={() => setTradeSent(false)}
          style={{ position: 'fixed', bottom: 'calc(var(--bottom-nav-h, 0px) + 24px)', left: '50%', transform: 'translateX(-50%)', background: '#003DA6', color: '#fff', borderRadius: 50, padding: '12px 24px', fontWeight: 700, fontSize: 14, zIndex: 9999, cursor: 'pointer', boxShadow: '0 4px 20px rgba(0,0,61,0.3)' }}
        >
          {T('tradeSent')}
        </div>
      )}

      {showConversionBanner && loaded && !currentUser && (
        <div style={{
          position: 'fixed', bottom: 'var(--bottom-nav-h, 0px)', left: 0, right: 0, zIndex: 8500,
          background: dark ? '#0d1432' : 'white',
          borderTop: dark ? '1px solid rgba(0,120,255,0.2)' : '1px solid rgba(0,61,166,0.12)',
          padding: '14px 20px', paddingBottom: 'max(14px, var(--safe-area-inset-bottom, env(safe-area-inset-bottom)), 40px)',
          display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap',
          boxShadow: '0 -4px 24px rgba(0,0,0,0.12)',
        }}>
          <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: dark ? '#e8eeff' : '#0a2a6b', lineHeight: 1.4 }}>
            {lang === 'fr'
              ? T('creeTaGalerieGratuitement')
              : lang === 'de'
              ? "✦ Erstelle deine Galerie kostenlos — die KI erkennt deine Karten in 1 Foto."
              : "✦ Create your free gallery — AI identifies your cards in 1 photo."}
          </span>
          <Link
            href="/sinscrire"
            style={{
              background: '#003DA6', color: 'white', borderRadius: 10,
              padding: '10px 18px', fontWeight: 700, fontSize: 13, minHeight: 44, display: 'inline-flex', alignItems: 'center',
              textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0,
            }}
          >
            {t('gallery_get_started')}
          </Link>
          <button
            onClick={() => setShowConversionBanner(false)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: dark ? 'rgba(255,255,255,0.4)' : '#aab0c0',
              fontSize: 22, padding: '0 4px', flexShrink: 0, lineHeight: 1,
            }}
            aria-label={t('gallery_close')}
          >×</button>
        </div>
      )}
      {!!currentUser && !isOwner && <LotBar userId={currentUser} sellerId={userId} />}
    </>
  )
}