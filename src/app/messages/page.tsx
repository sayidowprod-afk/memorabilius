'use client'
import { toast } from '@/lib/toast'
import { useEffect, useState, useRef, Suspense, Fragment } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { withTimeout } from '@/lib/withTimeout'
import { useLang, localeFor } from '@/lib/LangContext'
import { useTheme } from '@/lib/ThemeContext'
import LinkifiedText from '@/components/LinkifiedText'
import MessageExtras from '@/components/MessageExtras'
import OnlineIndicator from '@/components/OnlineIndicator'
import ReportButton from '@/components/ReportButton'
import { onlineStatusColor } from '@/lib/onlineStatus'
import { useIsNative, useIsAppUI } from '@/lib/useIsNative'
import { NAV_TOTAL_HEIGHT_CSS } from '@/lib/nativeLayout'
import { takeStagedShare, updateShareTargets } from '@/lib/shareBridge'
import { fireConfetti } from '@/components/Confetti'
import CardTagBadges from '@/components/CardTagBadges'
import ModalCloseButton from '@/components/ModalCloseButton'
import CardPicker from '@/components/CardPicker'
import { TRADE_STATUS_COLOR, type TradeStatus } from '@/lib/tradeStatus'
import ShipmentBubble from '@/components/ShipmentBubble'
import ShipmentRequestModal from '@/components/ShipmentRequestModal'
import { isShipmentMsg, shipmentIdOf } from '@/lib/shipping'
import { isOfferMsg, offerIdOf } from '@/lib/offers'
import OfferBubble from '@/components/OfferBubble'
import SwipeAction from '@/components/SwipeAction'
import { dayLabel, dayKey } from '@/lib/relativeTime'
import OfferModal from '@/components/OfferModal'
import { askConfirm } from '@/components/ConfirmHost'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  hier: ['Hier', 'Yesterday', 'Gestern', 'Ayer', 'Ieri'],
  carte: ['🃏 Carte', '🃏 Card', '🃏 Karte', '🃏 Carta', '🃏 Carta'],
  offreDePrix: ['💶 Offre de prix', '💶 Price offer', '💶 Preisangebot', '💶 Oferta de precio', '💶 Offerta di prezzo'],
  offreDEchange: ['🔄 Offre d’échange', '🔄 Trade offer', '🔄 Tauschangebot', '🔄 Oferta de intercambio', '🔄 Offerta di scambio'],
  livraison: ['📦 Livraison', '📦 Delivery', '📦 Lieferung', '📦 Entrega', '📦 Consegna'],
  supprimerCetteConversationElle: ['Supprimer cette conversation ? Elle disparaîtra de ta liste (l\'autre personne la garde). Elle réapparaîtra si cette personne t\'écrit de nouveau.', 'Delete this conversation? It will disappear from your list (the other person keeps it). It will reappear if this person writes to you again.', 'Diese Unterhaltung löschen? Sie verschwindet aus deiner Liste (die andere Person behält sie). Sie erscheint wieder, wenn diese Person dir erneut schreibt.', '¿Eliminar esta conversación? Desaparecerá de tu lista (la otra persona la conserva). Reaparecerá si esta persona te vuelve a escribir.', 'Eliminare questa conversazione? Sparirà dalla tua lista (l’altra persona la conserva). Riapparirà se questa persona ti scrive di nuovo.'],
  supprimer: ['Supprimer', 'Delete', 'Löschen', 'Eliminar', 'Elimina'],
  impossibleDeSupprimerLa: ['Impossible de supprimer la conversation pour le moment.', 'Could not delete the conversation right now.', 'Die Unterhaltung kann gerade nicht gelöscht werden.', 'No se puede eliminar la conversación por ahora.', 'Impossibile eliminare la conversazione per il momento.'],
  debloquerCetUtilisateurIl: ['Débloquer cet utilisateur ? Il pourra de nouveau t\'envoyer des messages.', 'Unblock this user? They will be able to send you messages again.', 'Diesen Nutzer entsperren? Er kann dir wieder Nachrichten senden.', '¿Desbloquear a este usuario? Podrá volver a enviarte mensajes.', 'Sbloccare questo utente? Potrà di nuovo inviarti messaggi.'],
  bloquerCetUtilisateurIl: ['Bloquer cet utilisateur ? Il ne pourra plus t\'envoyer de messages.', 'Block this user? They will no longer be able to send you messages.', 'Diesen Nutzer blockieren? Er kann dir keine Nachrichten mehr senden.', '¿Bloquear a este usuario? Ya no podrá enviarte mensajes.', 'Bloccare questo utente? Non potrà più inviarti messaggi.'],
  debloquer: ['Débloquer', 'Unblock', 'Entsperren', 'Desbloquear', 'Sblocca'],
  offre: ['💶 Offre', '💶 Offer', '💶 Angebot', '💶 Oferta', '💶 Offerta'],
  ceMessageNA: ['Ce message n\'a pas pu être envoyé', 'This message could not be sent', 'Diese Nachricht konnte nicht gesendet werden', 'No se pudo enviar este mensaje', 'Impossibile inviare questo messaggio'],
  erreurEnvoi: ['Erreur envoi : ', 'Send error: ', 'Fehler beim Senden: ', 'Error al enviar: ', 'Errore di invio: '],
  erreurUpload: ['Erreur upload : ', 'Upload error: ', 'Fehler beim Hochladen: ', 'Error al subir: ', 'Errore di caricamento: '],
  erreur: ['Erreur : ', 'Error: ', 'Fehler: ', 'Error: ', 'Errore: '],
  envoiImpossible: ['envoi impossible', 'could not send', 'Senden nicht möglich', 'no se pudo enviar', 'invio impossibile'],
  nouvelleConversation: ['Nouvelle conversation', 'New conversation', 'Neue Unterhaltung', 'Nueva conversación', 'Nuova conversazione'],
  chercherUnMessageOu: ['🔍 Chercher un message ou un membre', '🔍 Search a message or a member', '🔍 Nachricht oder Mitglied suchen', '🔍 Buscar un mensaje o un miembro', '🔍 Cerca un messaggio o un membro'],
  chercherDansLesMessages: ['Chercher dans les messages', 'Search in messages', 'In Nachrichten suchen', 'Buscar en los mensajes', 'Cerca nei messaggi'],
  rechercherUnUtilisateur: ['Rechercher un utilisateur…', 'Search for a user…', 'Nutzer suchen…', 'Buscar un usuario…', 'Cerca un utente…'],
  dansLesMessages: ['Dans les messages ({v0}{v1})', 'In messages ({v0}{v1})', 'In Nachrichten ({v0}{v1})', 'En los mensajes ({v0}{v1})', 'Nei messaggi ({v0}{v1})'],
  aucunResultatPour: ['Aucun résultat pour « {v0} ».', 'No results for “{v0}”.', 'Keine Ergebnisse für „{v0}“.', 'Ningún resultado para «{v0}».', 'Nessun risultato per «{v0}».'],
  masquer: ['Masquer', 'Hide', 'Ausblenden', 'Ocultar', 'Nascondi'],
  voirLaGalerie: ['Voir la galerie', 'View the gallery', 'Galerie ansehen', 'Ver la galería', 'Vedi la galleria'],
  supprimerLaConversation: ['Supprimer la conversation', 'Delete the conversation', 'Unterhaltung löschen', 'Eliminar la conversación', 'Elimina la conversazione'],
  faireUneOffreDe: ['Faire une offre de prix', 'Make a price offer', 'Preisangebot machen', 'Hacer una oferta de precio', 'Fai un’offerta di prezzo'],
  organiserLaLivraisonD: ['Organiser la livraison d\'une carte', 'Arrange the delivery of a card', 'Die Lieferung einer Karte organisieren', 'Organizar el envío de una carta', 'Organizza la consegna di una carta'],
  organiserLaLivraison: ['Organiser la livraison', 'Arrange the delivery', 'Lieferung organisieren', 'Organizar el envío', 'Organizza la consegna'],
  rechercherDansLaConversation: ['Rechercher dans la conversation', 'Search in the conversation', 'In der Unterhaltung suchen', 'Buscar en la conversación', 'Cerca nella conversazione'],
  conversationAvec: ['Conversation avec {v0}', 'Conversation with {v0}', 'Unterhaltung mit {v0}', 'Conversación con {v0}', 'Conversazione con {v0}'],
  tuAsBloqueCet: ['🚫 Tu as bloqué cet utilisateur — il ne peut plus t\'envoyer de messages', '🚫 You blocked this user — they can no longer send you messages', '🚫 Du hast diesen Nutzer blockiert – er kann dir keine Nachrichten mehr senden', '🚫 Has bloqueado a este usuario: ya no puede enviarte mensajes', '🚫 Hai bloccato questo utente: non può più inviarti messaggi'],
  rechercherDansLaConversation2: ['Rechercher dans la conversation…', 'Search in the conversation…', 'In der Unterhaltung suchen…', 'Buscar en la conversación…', 'Cerca nella conversazione…'],
  aucunResultat: ['Aucun résultat', 'No results', 'Keine Ergebnisse', 'Sin resultados', 'Nessun risultato'],
  resultatPrecedent: ['Résultat précédent', 'Previous result', 'Voriges Ergebnis', 'Resultado anterior', 'Risultato precedente'],
  resultatSuivant: ['Résultat suivant', 'Next result', 'Nächstes Ergebnis', 'Resultado siguiente', 'Risultato successivo'],
  tuOffres: ['Tu offres', 'You offer', 'Du bietest', 'Tú ofreces', 'Tu offri'],
  ilElleOffre: ['Il/elle offre', 'They offer', 'Er/sie bietet', 'Él/ella ofrece', 'Lui/lei offre'],
  tuDemandes: ['Tu demandes', 'You ask for', 'Du suchst', 'Tú pides', 'Tu chiedi'],
  accepter: ['✓ Accepter', '✓ Accept', '✓ Annehmen', '✓ Aceptar', '✓ Accetta'],
  refuser: ['✕ Refuser', '✕ Decline', '✕ Ablehnen', '✕ Rechazar', '✕ Rifiuta'],
  annulerLOffre: ['Annuler l\'offre', 'Cancel the offer', 'Angebot abbrechen', 'Cancelar la oferta', 'Annulla l’offerta'],
  chargementDeLOffre: ['Chargement de l\'offre…', 'Loading the offer…', 'Angebot wird geladen…', 'Cargando la oferta…', 'Caricamento dell’offerta…'],
  offre2: ['📤 Offre', '📤 Offer', '📤 Angebot', '📤 Oferta', '📤 Offerta'],
  repondreACeMessage: ['Répondre à ce message', 'Reply to this message', 'Auf diese Nachricht antworten', 'Responder a este mensaje', 'Rispondi a questo messaggio'],
  repondre: ['Répondre', 'Reply', 'Antworten', 'Responder', 'Rispondi'],
  repondre2: ['↩ Répondre', '↩ Reply', '↩ Antworten', '↩ Responder', '↩ Rispondi'],
  reponseA: ['Réponse à {v0}', 'Reply to {v0}', 'Antwort an {v0}', 'Respuesta a {v0}', 'Risposta a {v0}'],
  annulerLaReponse: ['Annuler la réponse', 'Cancel the reply', 'Antwort abbrechen', 'Cancelar la respuesta', 'Annulla la risposta'],
  envoyerUnePhoto: ['Envoyer une photo', 'Send a photo', 'Foto senden', 'Enviar una foto', 'Invia una foto'],
  partagerUneCarte: ['Partager une carte', 'Share a card', 'Karte teilen', 'Compartir una carta', 'Condividi una carta'],
  utilisateurBloque: ['Utilisateur bloqué', 'User blocked', 'Nutzer blockiert', 'Usuario bloqueado', 'Utente bloccato'],
  envoyerUnCUr: ['Envoyer un cœur', 'Send a heart', 'Herz senden', 'Enviar un corazón', 'Invia un cuore'],
  ceMembre: ['ce membre', 'this member', 'dieses Mitglied', 'este miembro', 'questo membro'],
})
type TFn = ReturnType<typeof useT>

// Hauteur réelle de MobileTopBar (safe-area-top + paddings 10px + logo 20px)
const TOPBAR_HEIGHT_CSS = 'calc(var(--safe-area-inset-top, env(safe-area-inset-top)) + 40px)'

// Préfixe marqueur pour les messages contenant une image (évite une migration de schéma)
const IMG_PREFIX = '[[img]]'
const isImageMsg = (c: string) => typeof c === 'string' && c.startsWith(IMG_PREFIX)
const imgUrlOf = (c: string) => c.slice(IMG_PREFIX.length)

// Préfixe marqueur pour les offres d'échange intégrées au chat
const TRADE_OFFER_PREFIX = '[[trade_offer:'
const isTradeOfferMsg = (c: string) => typeof c === 'string' && c.startsWith(TRADE_OFFER_PREFIX)
const tradeOfferIdOf = (c: string) => c.slice(TRADE_OFFER_PREFIX.length, -2)

// Préfixe marqueur pour une carte partagée depuis la collection -- les infos
// (image, nom...) sont embarquées directement dans le message plutot que
// stockees en base (pas de colonnes card_key/card_user_id sur `messages`,
// contrairement a team_messages -- et ce dernier a justement un bug ou ce
// systeme de reference ne fonctionne pas, voir CardPreview cote team).
const CARD_PREFIX = '[[card]]'
const isCardMsg = (c: string) => typeof c === 'string' && c.startsWith(CARD_PREFIX)
const cardDataOf = (c: string): { img: string; nom: string; annee?: string; marque?: string } | null => {
  try { return JSON.parse(c.slice(CARD_PREFIX.length)) } catch { return null }
}

// Réduit une image à 1200px max et l'encode en JPEG pour limiter le poids
function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const max = 1200
      let { width, height } = img
      if (width > max || height > max) {
        if (width >= height) { height = Math.round((height * max) / width); width = max }
        else { width = Math.round((width * max) / height); height = max }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width; canvas.height = height
      canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('compression échouée'))), 'image/jpeg', 0.85)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image illisible')) }
    img.src = url
  })
}

function MessagesContent() {
  const T = useT()
  const { t, lang } = useLang()
  const { dark } = useTheme()
  const isNative = useIsNative()
  const isApp = useIsAppUI()
  const router = useRouter()
  const searchParams = useSearchParams()
  const toParam = searchParams.get('to')
  const tradeParam = searchParams.get('trade')
  // trade_id en DB est integer (table trades) — les cartes galerie ont un UUID : ignorer
  // Seuls les identifiants 100 % numeriques sont valides : parseInt("4f2c9e...") renvoyait 4 pour un UUID
  // d'echange (trade_offers), d'ou l'erreur "messages_trade_id_fkey" a l'envoi.
  const tradeIdInt = tradeParam && /^\d+$/.test(tradeParam) ? parseInt(tradeParam, 10) : null
  const tradeIdForMsg = (tradeIdInt !== null && !isNaN(tradeIdInt)) ? tradeIdInt : null

  const [userId, setUserId] = useState<string | null>(null)
  const [conversations, setConversations] = useState<any[]>([])
  const [activeConv, setActiveConv] = useState<string | null>(toParam)
  const [messages, setMessages] = useState<any[]>([])
  // Recherche dans la conversation ouverte (liée à la conversation : changer de conversation la ferme)
  const [convSearch, setConvSearch] = useState<{ conv: string; q: string } | null>(null)
  // Recherche dans TOUTES les conversations : se fait dans les messages déjà chargés pour la liste (aucune requête de plus)
  const [listQuery, setListQuery] = useState('')
  const msgIndex = useRef<{ other: string; text: string; at: string; mine: boolean }[]>([])
  const [hitIdx, setHitIdx] = useState(0)
  const [newMsg, setNewMsg] = useState('')
  const [shipModal, setShipModal] = useState(false) // demande de livraison (acheteur -> vendeur)
  const [offerModal, setOfferModal] = useState(false) // offre de prix (acheteur -> vendeur)

  // Brouillon par conversation : un message long tape puis perdu (changement
  // de conversation, fermeture accidentelle) est frustrant a retaper.
  // La cle inclut l'id de l'utilisateur courant (pas juste l'autre personne)
  // -- sinon, sur un appareil/navigateur partage, le brouillon d'un compte
  // reapparaissait pre-rempli pour un autre compte qui ouvrirait la meme
  // conversation (meme id de contact).
  useEffect(() => {
    if (!activeConv || !userId) return
    if (newMsg) return // ne pas ecraser un prefill deja en cours (ex: partage de carte)
    try {
      const draft = localStorage.getItem(`msg_draft_${userId}_${activeConv}`)
      if (draft) setNewMsg(draft)
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConv, userId])
  useEffect(() => {
    if (!activeConv || !userId) return
    try {
      if (newMsg) localStorage.setItem(`msg_draft_${userId}_${activeConv}`, newMsg)
      else localStorage.removeItem(`msg_draft_${userId}_${activeConv}`)
    } catch {}
  }, [activeConv, userId, newMsg])
  const [profiles, setProfiles] = useState<Record<string, any>>({})
  const [tradesMap, setTradesMap] = useState<Record<number, any>>({})
  const [tradeOffersMap, setTradeOffersMap] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [contextTrade, setContextTrade] = useState<any>(null)
  const [newConvOpen, setNewConvOpen] = useState(false)
  const [newConvSearch, setNewConvSearch] = useState('')
  const [newConvResults, setNewConvResults] = useState<any[]>([])
  const [uploading, setUploading] = useState(false)
  const [showCardPicker, setShowCardPicker] = useState(false)
  const [reactionPickerFor, setReactionPickerFor] = useState<string | null>(null)
  // Message auquel on est en train de répondre (citation affichée au-dessus du champ de saisie)
  const [replyTo, setReplyTo] = useState<any | null>(null)
  const replyActive = replyTo && (replyTo.from_user_id === activeConv || replyTo.to_user_id === activeConv) ? replyTo : null
  const quoteLabel = (m: any) => isImageMsg(m.contenu) ? '📷 Photo' : isCardMsg(m.contenu) ? T('carte') : isOfferMsg(m.contenu) ? T('offreDePrix') : isTradeOfferMsg(m.contenu) ? T('offreDEchange') : isShipmentMsg(m.contenu) ? T('livraison') : String(m.contenu || '').slice(0, 90)
  const [expandedOffer, setExpandedOffer] = useState<any | null>(null)
  const [otherTyping, setOtherTyping] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const chatScrollRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const activeConvRef = useRef<string | null>(null)
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const typingStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastTypingSentRef = useRef(0)
  activeConvRef.current = activeConv

  const REACTIONS = ['❤️', '😂', '😮', '😢', '👍', '🔥']

  const setReaction = async (messageId: string, emoji: string | null) => {
    setReactionPickerFor(null)
    await supabase.from('messages').update({ reaction: emoji }).eq('id', messageId)
    if (userId && activeConv) loadMessages(userId, activeConv)
  }

  const toggleHeartReaction = (msg: any) => {
    setReaction(msg.id, msg.reaction === '❤️' ? null : '❤️')
  }

  const startLongPress = (messageId: string) => {
    pressTimer.current = setTimeout(() => setReactionPickerFor(messageId), 380)
  }
  const cancelLongPress = () => {
    if (pressTimer.current) { clearTimeout(pressTimer.current); pressTimer.current = null }
  }

  const bg = dark ? '#1a1a1a' : 'white'
  const bgPanel = dark ? '#222' : 'white'
  const bgHover = dark ? '#2a2a2a' : '#f0f4ff'
  const border = dark ? '#333' : '#f0f0f0'
  const textMain = dark ? '#fff' : '#121212'
  const textMuted = dark ? '#888' : '#999'
  const bubbleThemBg = dark ? '#262626' : '#efefef'
  const bubbleThemText = dark ? '#fff' : '#121212'

  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    // try/finally + withTimeout autour de TOUT le chargement initial : un
    // rejet ou une requete qui ne resout jamais (n'importe laquelle des
    // etapes ci-dessous) ne doit jamais laisser la page Messages bloquee sur
    // son skeleton pour toujours -- voir withTimeout.ts.
    (async () => {
      try {
        await withTimeout((async () => {
          const { data: { session } } = await supabase.auth.getSession()
          if (!session) { router.replace('/connexion'); return }
          const data = { user: session.user }
          setUserId(data.user.id)
          await loadConversations(data.user.id)
          if (toParam) loadMessages(data.user.id, toParam)
          if (tradeParam) {
            const { data: tr } = await supabase.from('trade_offers').select('*').eq('id', tradeParam).single()
            if (tr) setContextTrade(tr)
          }
          const { data: blocked } = await supabase.from('blocked_users').select('blocked_id').eq('blocker_id', data.user.id)
          setBlockedIds(new Set((blocked || []).map(b => b.blocked_id)))
        })(), 8000, undefined)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  // « Supprimer » une conversation = la masquer pour soi : l'autre personne garde tout, rien n'est effacé en base.
  const hideConversation = async (otherId: string) => {
    if (!userId) return
    if (!(await askConfirm(T('supprimerCetteConversationElle'), { danger: true, confirmLabel: T('supprimer') }))) return
    const { error } = await supabase.rpc('hide_conversation', { p_other: otherId })
    if (error) { alert(T('impossibleDeSupprimerLa')); return }
    // les messages déjà reçus ne doivent plus compter comme non lus (pastille de la barre de navigation)
    await supabase.from('messages').update({ lu: true }).eq('to_user_id', userId).eq('from_user_id', otherId).eq('lu', false)
    setConversations(prev => prev.filter(c => c.id !== otherId))
    setActiveConv(null)
    setMessages([])
  }

  const toggleBlock = async (otherId: string) => {
    if (!userId) return
    const isBlocked = blockedIds.has(otherId)
    if (!(await askConfirm(isBlocked
      ? T('debloquerCetUtilisateurIl')
      : T('bloquerCetUtilisateurIl'),
      { danger: !isBlocked, confirmLabel: isBlocked ? T('debloquer') : 'Bloquer', title: isBlocked ? T('debloquer') : 'Bloquer' }
    ))) return
    if (isBlocked) {
      await supabase.from('blocked_users').delete().eq('blocker_id', userId).eq('blocked_id', otherId)
      setBlockedIds(prev => { const s = new Set(prev); s.delete(otherId); return s })
    } else {
      await supabase.from('blocked_users').insert({ blocker_id: userId, blocked_id: otherId })
      setBlockedIds(prev => new Set(prev).add(otherId))
    }
  }

  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`messages-user:${userId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
      }, (payload: any) => {
        const msg = payload.new
        if (!msg) return
        if (msg.to_user_id !== userId && msg.from_user_id !== userId) return
        loadConversations(userId)
        const conv = activeConvRef.current
        if (conv) loadMessages(userId, conv)
      })
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'messages',
      }, (payload: any) => {
        // Réactions et accusés de lecture arrivent en UPDATE — on rafraîchit
        // juste la conversation ouverte pour les refléter en direct.
        const msg = payload.new
        if (!msg) return
        if (msg.to_user_id !== userId && msg.from_user_id !== userId) return
        const conv = activeConvRef.current
        if (conv) loadMessages(userId, conv)
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [userId])

  // Indicateur "en train d'écrire" — canal broadcast partagé entre les 2
  // participants d'une conversation (nom derive des deux ids, tries pour que
  // les deux cotes calculent le meme nom). Pas de persistance en base : un
  // event ephemere, comme les indicateurs de frappe habituels.
  useEffect(() => {
    setOtherTyping(false)
    if (typingStopTimer.current) clearTimeout(typingStopTimer.current)
    if (!userId || !activeConv) { typingChannelRef.current = null; return }
    const pairKey = [userId, activeConv].sort().join('-')
    const channel = supabase.channel(`typing:${pairKey}`)
      .on('broadcast', { event: 'typing' }, (payload: any) => {
        if (payload.payload?.from !== activeConv) return
        setOtherTyping(true)
        if (typingStopTimer.current) clearTimeout(typingStopTimer.current)
        typingStopTimer.current = setTimeout(() => setOtherTyping(false), 2500)
      })
      .subscribe()
    typingChannelRef.current = channel
    return () => {
      supabase.removeChannel(channel)
      typingChannelRef.current = null
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current)
    }
  }, [userId, activeConv])

  const notifyTyping = () => {
    if (!userId || !typingChannelRef.current) return
    const now = Date.now()
    if (now - lastTypingSentRef.current < 2000) return
    lastTypingSentRef.current = now
    typingChannelRef.current.send({ type: 'broadcast', event: 'typing', payload: { from: userId } })
  }

  const lastMsgKeyRef = useRef<string | null>(null)
  useEffect(() => {
    // messages est remplace par une NOUVELLE reference a chaque loadMessages(),
    // meme quand rien n'a change pour le fil affiche (une reaction/accuse de
    // lecture sur un autre message, un evenement realtime parasite) -- sans
    // garde, ca redeclenchait un scroll-to-bottom a chaque fois et ramenait
    // l'utilisateur en bas alors qu'il essayait de remonter dans l'historique.
    // On ne scrolle que quand le DERNIER message a reellement change (nouveau
    // message ajoute, ou changement de conversation).
    const last = messages[messages.length - 1]
    const key = last ? `${activeConv}:${last.id}` : activeConv
    if (key === lastMsgKeyRef.current) return
    lastMsgKeyRef.current = key
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })

    // Les photos des messages n'ont pas de taille reservee avant chargement
    // (voir <img> de la bulle photo) -- le scroll ci-dessus s'execute donc
    // souvent avant qu'elles finissent de charger, et la position "bas"
    // calculee a ce moment-la ne l'est plus une fois l'image en place. On
    // recolle en bas a chaque agrandissement du conteneur pendant une courte
    // fenetre apres l'ouverture/le nouveau message, sans jamais interferer
    // avec un scroll manuel de l'utilisateur au-dela de cette fenetre.
    const container = chatScrollRef.current
    if (!container) return
    const observer = new ResizeObserver(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'auto' })
    })
    observer.observe(container)
    const timeout = setTimeout(() => observer.disconnect(), 1500)
    return () => { observer.disconnect(); clearTimeout(timeout) }
  }, [messages, activeConv])

  // Chat bord à bord façon Insta sur l'app native : on retire le padding du
  // <main> autour, la topbar et la bottom bar (hors de <main>) restent visibles.
  useEffect(() => {
    if (!isApp) return
    document.body.classList.add('msg-fullscreen')
    return () => { document.body.classList.remove('msg-fullscreen') }
  }, [isApp])

  // .msg-page reservait toujours la hauteur de la bottom nav (NAV_TOTAL_HEIGHT_CSS)
  // dans son calc(100dvh - ...) -- or MobileBottomNav se cache des que le clavier
  // s'ouvre (voir MobileBottomNav.tsx), liberant cet espace. Sans s'en rendre compte
  // ici aussi, .msg-page restait calcule comme si la nav etait toujours la : un
  // grand vide inutile apparaissait au clavier ouvert, a la place de la nav
  // desormais absente.
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  useEffect(() => {
    if (!isNative) return
    let removeShow: (() => void) | undefined
    let removeHide: (() => void) | undefined
    import('@capacitor/keyboard').then(({ Keyboard }) => {
      Keyboard.addListener('keyboardWillShow', () => setKeyboardOpen(true)).then(l => { removeShow = () => l.remove() })
      Keyboard.addListener('keyboardWillHide', () => setKeyboardOpen(false)).then(l => { removeHide = () => l.remove() })
    }).catch(() => {})
    return () => { removeShow?.(); removeHide?.() }
  }, [isNative])

  const loadConversations = async (uid: string) => {
    const { data } = await supabase
      .from('messages')
      .select('from_user_id, to_user_id, contenu, created_at, lu')
      .or(`from_user_id.eq.${uid},to_user_id.eq.${uid}`)
      .order('created_at', { ascending: false })

    if (!data) return
    // Conversations masquées par l'utilisateur : seuls les messages POSTÉRIEURS au masquage comptent
    // (la conversation réapparaît si l'autre écrit de nouveau).
    const { data: hid } = await supabase.from('hidden_conversations').select('other_id, hidden_at').eq('user_id', uid)
    const hiddenAt = new Map<string, number>((hid || []).map((h: any) => [h.other_id, Date.parse(h.hidden_at)]))
    const convMap: Record<string, any> = {}
    const index: { other: string; text: string; at: string; mine: boolean }[] = []
    for (const msg of data) {
      const otherId = msg.from_user_id === uid ? msg.to_user_id : msg.from_user_id
      const hAt = hiddenAt.get(otherId)
      if (hAt !== undefined && Date.parse(msg.created_at) <= hAt) continue
      if (typeof msg.contenu === 'string' && !isOfferMsg(msg.contenu) && !isShipmentMsg(msg.contenu) && !isTradeOfferMsg(msg.contenu) && !isImageMsg(msg.contenu)) index.push({ other: otherId, text: msg.contenu, at: msg.created_at, mine: msg.from_user_id === uid })
      const lastMsgDisplay = isOfferMsg(msg.contenu) ? T('offre') : isShipmentMsg(msg.contenu) ? T('livraison') : isTradeOfferMsg(msg.contenu) ? t('messages_trade_offer') : isImageMsg(msg.contenu) ? t('chat_photo') : isCardMsg(msg.contenu) ? `🃏 ${cardDataOf(msg.contenu)?.nom || ''}` : msg.contenu
      if (!convMap[otherId]) convMap[otherId] = { lastMsg: lastMsgDisplay, date: msg.created_at, unread: 0 }
      if (!msg.lu && msg.to_user_id === uid) convMap[otherId].unread++
    }
    const ids = Object.keys(convMap)
    if (ids.length > 0) {
      const { data: profs } = await supabase.from('profiles').select('id, display_name, avatar_url, last_seen').in('id', ids)
      const profMap: Record<string, any> = {}
      profs?.forEach(p => { profMap[p.id] = p })
      setProfiles(profMap)
    }
    msgIndex.current = index
    setConversations(Object.entries(convMap).map(([id, v]) => ({ id, ...v })))
  }

  const loadMessages = async (uid: string, otherId: string) => {
    const { data: hrow } = await supabase.from('hidden_conversations').select('hidden_at').eq('user_id', uid).eq('other_id', otherId).maybeSingle()
    let q = supabase
      .from('messages')
      .select('*')
      .or(`and(from_user_id.eq.${uid},to_user_id.eq.${otherId}),and(from_user_id.eq.${otherId},to_user_id.eq.${uid})`)
    if (hrow?.hidden_at) q = q.gt('created_at', hrow.hidden_at)
    const { data } = await q.order('created_at', { ascending: true })
    setMessages(data || [])

    // Charger les trades (forum) référencés dans les messages
    const tradeIds = [...new Set((data || []).map((m: any) => m.trade_id).filter(Boolean))] as number[]
    if (tradeIds.length > 0) {
      const { data: trades } = await supabase.from('trades').select('id, titre, type, image_url, joueur').in('id', tradeIds)
      const map: Record<number, any> = {}
      trades?.forEach(tr => { map[tr.id] = tr })
      setTradesMap(map)
    }

    // Charger les trade_offers référencées dans les messages via l'API (enrichit les cartes manuelles)
    const offerIds = [...new Set((data || [])
      .filter((m: any) => isTradeOfferMsg(m.contenu))
      .map((m: any) => tradeOfferIdOf(m.contenu))
    )]
    if (offerIds.length > 0) {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        const res = await fetch(`/api/trades?ids=${offerIds.join(',')}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
        if (res.ok) {
          const json = await res.json()
          const oMap: Record<string, any> = {}
          for (const t of (json.trades || [])) {
            if (offerIds.includes(t.id)) oMap[t.id] = t
          }
          setTradeOffersMap(oMap)
        }
      }
    }

    // .eq('lu', false) est essentiel : sans lui, cet UPDATE touchait TOUS les
    // messages a chaque appel de loadMessages(), meme deja lus -- declenchant
    // un evenement realtime UPDATE, qui relance loadMessages() plus bas (voir
    // l'abonnement postgres_changes), qui remarque tout comme lu, qui
    // redeclenche l'evenement... boucle infinie de re-rendus, vue comme un
    // defilement erratique/un chat qui "revient sans arret".
    await supabase.from('messages').update({ lu: true }).eq('to_user_id', uid).eq('from_user_id', otherId).eq('lu', false)
    if (!profiles[otherId]) {
      const { data: p } = await supabase.from('profiles').select('id, display_name, avatar_url, last_seen').eq('id', otherId).single()
      if (p) setProfiles(prev => ({ ...prev, [otherId]: p }))
    }
  }

  // Protege contre le double-envoi (double-tap/double-clic avant que
  // setNewMsg('') n'ait pu s'appliquer, notamment sur mobile).
  const sendingRef = useRef(false)

  // Insere un message ; si l'echange lie n'existe pas (cle etrangere, code 23503), on reessaie sans trade_id
  // plutot que de bloquer l'envoi.
  const insertMessage = async (contenu: string, replyToId?: string | null) => {
    const base = { from_user_id: userId, to_user_id: activeConv, contenu }
    const withReply = replyToId ? { ...base, reply_to_id: replyToId } : base
    let res = await supabase.from('messages').insert({ ...withReply, trade_id: tradeIdForMsg }).select('id').single()
    if (res.error?.code === '23503' && tradeIdForMsg !== null) {
      res = await supabase.from('messages').insert({ ...withReply, trade_id: null }).select('id').single()
    }
    // Colonne reply_to_id pas encore créée (migration non passée) : on envoie quand même le message, sans citation
    if (res.error && replyToId && (res.error.code === 'PGRST204' || res.error.code === '42703' || /reply_to_id/.test(res.error.message || ''))) {
      res = await supabase.from('messages').insert({ ...base, trade_id: tradeIdForMsg }).select('id').single()
    }
    return res
  }

  const sendMessage = async (contentOverride?: string) => {
    const content = (contentOverride ?? newMsg).trim()
    if (!content || !userId || !activeConv || sendingRef.current) return
    sendingRef.current = true
    const { data: inserted, error } = await insertMessage(content, contentOverride ? null : replyActive?.id)
    sendingRef.current = false
    if (error) {
      // RLS rejette l'insert si le destinataire nous a bloques (voir migration
      // 20260913_blocked_users.sql) -- message clair plutot que l'erreur
      // Postgres brute "new row violates row-level security policy".
      if (error.code === '42501') toast.error(T('ceMessageNA'))
      else toast.error(T('erreurEnvoi') + error.message)
      return
    }
    setNewMsg('')
    if (!contentOverride) setReplyTo(null)
    loadMessages(userId, activeConv)
    loadConversations(userId)
    // Push notification au destinataire
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.access_token && inserted) {
      const senderName = profiles[userId]?.display_name || 'Quelqu\'un'
      fetch('/api/message-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
        body: JSON.stringify({ toUserId: activeConv, senderName, messageId: inserted.id }),
      }).catch(() => {})
    }
  }

  const sendPhotos = async (files: File[]) => {
    if (!userId || !activeConv || !files.length) return
    setUploading(true)
    try {
      for (const file of files) {
        const blob = await compressImage(file)
        const path = `messages/${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
        const { error } = await supabase.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg' })
        if (error) { toast.error(T('erreurUpload') + error.message); continue }
        const { data } = supabase.storage.from('avatars').getPublicUrl(path)
        await insertMessage(IMG_PREFIX + data.publicUrl)
      }
      loadMessages(userId, activeConv)
      loadConversations(userId)
    } catch (e: any) {
      toast.error(T('erreur') + (e?.message || T('envoiImpossible')))
    } finally {
      setUploading(false)
    }
  }

  const selectConv = (id: string) => {
    setActiveConv(id)
    if (userId) loadMessages(userId, id)
  }

  // La page reste montée quand on y revient via router.push('/messages?to=...') (partage
  // direct depuis une autre app, notification) pendant qu'elle est déjà ouverte — seul
  // ?to= change alors, pas la route elle-même, donc rien d'autre ne réagissait à ce
  // changement (activeConv n'était initialisé qu'une fois via useState). Sans ça, un
  // partage vers un contact précis pendant que Messages est déjà ouvert ne faisait rien.
  useEffect(() => {
    if (!userId || !toParam || toParam === activeConv) return
    selectConv(toParam)
  }, [toParam, userId])

  // Reçu d'une autre app via ShareBridgePlugin (voir NativeInit.tsx qui redirige ici) —
  // consommé une seule fois dès qu'une conversation est ouverte (soit d'entrée si un
  // contact précis était visé, soit dès que l'utilisateur en choisit une sinon).
  useEffect(() => {
    if (!userId || !activeConv) return
    const share = takeStagedShare()
    if (!share) return
    ;(async () => {
      if (share.imagePath) {
        try {
          const res = await fetch(share.imagePath)
          const blob = await res.blob()
          await sendPhotos([new File([blob], 'shared.jpg', { type: blob.type || 'image/jpeg' })])
        } catch {}
      }
      if (share.text) setNewMsg(share.text)
    })()
  }, [userId, activeConv])

  // Republie les contacts récents comme cibles de Partage direct Android à chaque
  // changement de la liste de conversations (voir ShareBridgePlugin.java).
  useEffect(() => {
    if (!isNative || conversations.length === 0) return
    updateShareTargets(conversations.slice(0, 4).map(c => ({
      id: c.id,
      name: profiles[c.id]?.display_name || 'Collectionneur',
      avatarUrl: profiles[c.id]?.avatar_url || undefined,
    })))
  }, [conversations, profiles, isNative])

  const searchNewConv = async (q: string) => {
    setNewConvSearch(q)
    if (q.trim().length < 2) { setNewConvResults([]); return }
    const { data } = await supabase.from('profiles').select('id, display_name, avatar_url').ilike('display_name', `%${q}%`).neq('id', userId).eq('is_demo', false).limit(8)
    setNewConvResults(data || [])
  }

  const startConv = (otherId: string, profile: any) => {
    setProfiles(prev => ({ ...prev, [otherId]: profile }))
    setActiveConv(otherId)
    if (userId) loadMessages(userId, otherId)
    setNewConvOpen(false)
    setNewConvSearch('')
    setNewConvResults([])
  }

  const fmtConvDate = (iso: string) => {
    if (!iso) return ''
    const d = new Date(iso)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000)
    if (diffDays === 0) return d.toLocaleTimeString(localeFor(lang), { hour: '2-digit', minute: '2-digit' })
    if (diffDays === 1) return T('hier')
    if (diffDays < 7) return d.toLocaleDateString(localeFor(lang), { weekday: 'short' })
    return d.toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'short' })
  }

  if (loading) return (
    <div style={{ maxWidth: 1000, margin: '20px auto', padding: '0 10px', display: 'flex', gap: 20, height: 'calc(100vh - 120px)' }}>
      <div style={{ width: 280, background: dark ? '#222' : 'white', borderRadius: 16, overflow: 'hidden' }}>
        {[1,2,3,4].map(i => (
          <div key={i} style={{ padding: '14px 16px', display: 'flex', gap: 12, borderBottom: `1px solid ${dark ? '#333' : '#f0f0f0'}` }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: dark ? '#333' : '#eee', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ height: 13, background: dark ? '#333' : '#eee', borderRadius: 4, marginBottom: 6, width: '60%' }} />
              <div style={{ height: 11, background: dark ? '#2a2a2a' : '#f5f5f5', borderRadius: 4, width: '85%' }} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ flex: 1, background: dark ? '#222' : 'white', borderRadius: 16 }} />
      <style>{`@keyframes pulse { from{opacity:1} to{opacity:.5} } div[style*="background: #eee"],div[style*="background: #333"],div[style*="background: #2a2a2a"],div[style*="background: #f5f5f5"]{ animation: pulse 1.4s ease infinite alternate }`}</style>
    </div>
  )

  return (
    <div className="msg-page" style={{ maxWidth: 1000, margin: '20px auto', fontFamily: 'Inter, sans-serif', height: 'calc(100vh - 120px)', display: 'flex', gap: 20, padding: '0 10px' }}>
      <style>{`
        .msg-back { display: none; }
        @media (max-width: 599px) {
          .msg-back { display: inline-block !important; }
          .msg-layout { flex-direction: column !important; height: calc(100vh - 80px) !important; gap: 0 !important; }
          .msg-list { width: 100% !important; display: ${activeConv ? 'none' : 'flex'} !important; border-radius: 12px 12px 0 0 !important; }
          .msg-chat { display: ${activeConv ? 'flex' : 'none'} !important; border-radius: 0 0 12px 12px !important; }
          .msg-avatar-ring { width: 52px !important; height: 52px !important; }
        }
        ${isApp ? `
          /* App native : chat bord à bord, topbar/bottombar restent visibles au-dessus/dessous.
             Clavier ouvert -> MobileBottomNav se cache, donc on ne soustrait plus sa hauteur
             (sinon un vide correspondant a la nav desormais absente apparaissait). */
          .msg-page { margin: 0 !important; padding: 0 !important; max-width: none !important; height: calc(100dvh - ${TOPBAR_HEIGHT_CSS}${keyboardOpen ? '' : ` - ${NAV_TOTAL_HEIGHT_CSS}`}) !important; }
          .msg-layout { max-width: none !important; margin: 0 !important; gap: 0 !important; height: 100% !important; }
          .msg-list, .msg-chat { border-radius: 0 !important; box-shadow: none !important; }
        ` : ''}
      `}</style>

      <div className="msg-layout" style={{ maxWidth: 1000, width: '100%', margin: '0 auto', height: 'calc(100vh - 120px)', display: 'flex', gap: 20 }}>

        {/* Liste conversations */}
        <div className="msg-list da-panel" style={{ width: 300, background: bgPanel, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div className="msg-list-header" style={{ padding: '16px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <h2 style={{ fontWeight: 900, fontSize: 22, margin: 0, color: textMain }}>{t('messages_title')}</h2>
            <button onClick={() => setNewConvOpen(v => !v)} title={T('nouvelleConversation')} style={{
              background: newConvOpen ? '#003DA6' : 'none', border: 'none', color: newConvOpen ? 'white' : (dark ? '#eee' : '#222'),
              width: 34, height: 34, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </button>
          </div>
          {conversations.length > 0 && (
            <div style={{ padding: '8px 12px', borderBottom: `1px solid ${border}` }}>
              <input value={listQuery} onChange={e => setListQuery(e.target.value)} placeholder={T('chercherUnMessageOu')} aria-label={T('chercherDansLesMessages')}
                style={{ width: '100%', fontSize: 13, background: dark ? '#2a2a2a' : undefined, color: dark ? '#fff' : undefined, borderColor: dark ? '#444' : undefined }} />
            </div>
          )}
          {newConvOpen && (
            <div style={{ padding: '10px 12px', borderBottom: `1px solid ${border}` }}>
              <input
                autoFocus
                value={newConvSearch}
                onChange={e => searchNewConv(e.target.value)}
                placeholder={T('rechercherUnUtilisateur')}
                style={{ width: '100%', fontSize: 13, background: dark ? '#2a2a2a' : undefined, color: dark ? '#fff' : undefined, borderColor: dark ? '#444' : undefined }}
              />
              {newConvResults.map(p => (
                <div key={p.id} onClick={() => startConv(p.id, p)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 4px', cursor: 'pointer', borderRadius: 8 }}
                  onMouseEnter={e => (e.currentTarget.style.background = bgHover)}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <img loading="lazy" src={p.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.display_name || 'U')}&background=003DA6&color=fff`} style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} alt="" />
                  <span style={{ fontSize: 13, fontWeight: 700, color: textMain }}>{p.display_name}</span>
                </div>
              ))}
              {newConvSearch.length >= 2 && newConvResults.length === 0 && (
                <p style={{ fontSize: 12, color: textMuted, padding: '6px 4px', margin: 0 }}>{t('gallery_no_results')}</p>
              )}
            </div>
          )}
          <div data-no-ptr="true" style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
            {conversations.length === 0 && (
              <div style={{ padding: '32px 20px', textAlign: 'center' }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>💬</div>
                <p style={{ color: textMuted, fontSize: 13, marginBottom: 14 }}>{t('messages_none')}</p>
                <Link href="/annuaire" style={{ display: 'inline-block', background: '#003DA6', color: 'white', borderRadius: 20, padding: '9px 18px', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>
                  {t('messages_find_collectors')}
                </Link>
              </div>
            )}
            {listQuery.trim() !== '' && (() => {
              const fold = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
              const q = fold(listQuery.trim())
              const people = conversations.filter(c => fold(profiles[c.id]?.display_name || '').includes(q))
              const hits = msgIndex.current.filter(m => fold(m.text).includes(q)).slice(0, 30)
              const snippet = (text: string) => {
                const i = fold(text).indexOf(q)
                const a = Math.max(0, i - 24), b = Math.min(text.length, i + q.length + 40)
                return <>{a > 0 ? '…' : ''}{text.slice(a, i)}<b style={{ color: textMain, background: dark ? '#3a4a8a' : '#ffe99a' }}>{text.slice(i, i + q.length)}</b>{text.slice(i + q.length, b)}{b < text.length ? '…' : ''}</>
              }
              const nameOf = (id: string) => profiles[id]?.display_name || '…'
              return (
                <div>
                  {people.length > 0 && <div style={{ padding: '8px 16px 2px', fontSize: 11, fontWeight: 800, color: textMuted, textTransform: 'uppercase', letterSpacing: '.06em' }}>Membres</div>}
                  {people.map(c => <div key={'p' + c.id} onClick={() => { selectConv(c.id); setListQuery('') }} style={{ padding: '9px 16px', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: textMain }}>{nameOf(c.id)}</div>)}
                  {hits.length > 0 && <div style={{ padding: '8px 16px 2px', fontSize: 11, fontWeight: 800, color: textMuted, textTransform: 'uppercase', letterSpacing: '.06em' }}>{T('dansLesMessages', { v0: hits.length, v1: hits.length === 30 ? '+' : '' })}</div>}
                  {hits.map((m, i) => (
                    <div key={'m' + i} onClick={() => { selectConv(m.other); setHitIdx(0); setConvSearch({ conv: m.other, q: listQuery.trim() }) }} style={{ padding: '8px 16px', cursor: 'pointer', borderTop: `1px solid ${border}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}><span style={{ fontSize: 12, fontWeight: 800, color: textMain }}>{m.mine ? 'Toi → ' : ''}{nameOf(m.other)}</span><span style={{ fontSize: 10, color: textMuted, flexShrink: 0 }}>{fmtConvDate(m.at)}</span></div>
                      <div style={{ fontSize: 12, color: textMuted, overflowWrap: 'anywhere' }}>{snippet(m.text)}</div>
                    </div>
                  ))}
                  {people.length === 0 && hits.length === 0 && <p style={{ fontSize: 13, color: textMuted, padding: '16px', margin: 0 }}>{T('aucunResultatPour', { v0: listQuery.trim() })}</p>}
                </div>
              )
            })()}
            {listQuery.trim() === '' && conversations.map(conv => (
              <SwipeAction key={conv.id} direction="left" reveal={{ label: T('masquer'), onClick: () => hideConversation(conv.id) }} style={{ background: bgPanel }}>
              <div onClick={() => selectConv(conv.id)} style={{
                width: '100%', boxSizing: 'border-box', padding: '10px 16px', cursor: 'pointer',
                background: activeConv === conv.id ? bgHover : 'transparent',
                display: 'flex', alignItems: 'center', gap: 14,
              }}>
                <div className="msg-avatar-ring" style={{ position: 'relative', flexShrink: 0, width: 46, height: 46 }}>
                  <img loading="lazy" src={profiles[conv.id]?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profiles[conv.id]?.display_name || 'U')}&background=003DA6&color=fff`}
                    style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', boxShadow: onlineStatusColor(profiles[conv.id]?.last_seen) ? `0 0 0 2px ${onlineStatusColor(profiles[conv.id]?.last_seen)}` : undefined }} alt="" />
                  <span style={{ position: 'absolute', bottom: 0, right: 0 }}>
                    <OnlineIndicator lastSeen={profiles[conv.id]?.last_seen} size={12} />
                  </span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontWeight: conv.unread > 0 ? 900 : 700, fontSize: 13, color: textMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profiles[conv.id]?.display_name || '...'}</span>
                    <span style={{ fontSize: 10, color: conv.unread > 0 ? '#003DA6' : textMuted, fontWeight: conv.unread > 0 ? 800 : 400, flexShrink: 0 }}>{fmtConvDate(conv.date)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                    <p style={{ fontSize: 12, color: conv.unread > 0 ? textMain : textMuted, fontWeight: conv.unread > 0 ? 700 : 400, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>{isImageMsg(conv.lastMsg) ? '📷 Photo' : conv.lastMsg}</p>
                    {conv.unread > 0 && <span style={{ background: '#003DA6', color: 'white', borderRadius: '50%', width: 9, height: 9, flexShrink: 0, marginLeft: 6 }} />}
                  </div>
                </div>
              </div>
              </SwipeAction>
            ))}
          </div>
        </div>

        {/* Zone messages */}
        <div className="msg-chat da-panel" style={{ flex: 1, background: bgPanel, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {!activeConv ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: textMuted }}>
              <p>{t('messages_select')}</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="msg-chat-header" style={{ padding: '12px 16px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
                <button onClick={() => setActiveConv(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#003DA6', padding: '0 8px 0 0', fontWeight: 700 }} className="msg-back">←</button>
                <div
                  onClick={() => router.push(`/galerie/${activeConv}`)}
                  title={T('voirLaGalerie')}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <img src={profiles[activeConv]?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profiles[activeConv]?.display_name || 'U')}&background=003DA6&color=fff`}
                      style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', boxShadow: onlineStatusColor(profiles[activeConv]?.last_seen) ? `0 0 0 2px ${onlineStatusColor(profiles[activeConv]?.last_seen)}` : undefined }} alt="" />
                    <span style={{ position: 'absolute', bottom: -1, right: -1 }}>
                      <OnlineIndicator lastSeen={profiles[activeConv]?.last_seen} size={11} />
                    </span>
                  </div>
                  <div>
                    <p style={{ fontWeight: 800, fontSize: 14, margin: 0, color: textMain, textDecoration: 'underline', textDecorationColor: 'transparent', transition: 'text-decoration-color 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.textDecorationColor = textMain)}
                      onMouseLeave={e => (e.currentTarget.style.textDecorationColor = 'transparent')}
                    >{profiles[activeConv]?.display_name}</p>
                    {contextTrade && <p style={{ fontSize: 11, color: '#003DA6', margin: 0 }}>Re: {contextTrade.titre}</p>}
                  </div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    onClick={() => hideConversation(activeConv)}
                    title={T('supprimerLaConversation')}
                    aria-label={T('supprimerLaConversation')}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%',
                      background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#aaa' : '#666',
                      border: 'none', cursor: 'pointer', fontSize: 14,
                    }}
                  >🗑️</button>
                  <button
                    onClick={() => setOfferModal(true)}
                    title={T('faireUneOffreDe')}
                    aria-label={T('faireUneOffreDe')}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%',
                      background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#aaa' : '#666',
                      border: 'none', cursor: 'pointer', fontSize: 14,
                    }}
                  >💶</button>
                  <button
                    onClick={() => setShipModal(true)}
                    title={T('organiserLaLivraisonD')}
                    aria-label={T('organiserLaLivraison')}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%',
                      background: dark ? '#2a2a2a' : '#f0f0f0', color: dark ? '#aaa' : '#666',
                      border: 'none', cursor: 'pointer', fontSize: 14,
                    }}
                  >📦</button>
                  <button
                    onClick={() => { setHitIdx(0); setConvSearch(cur => cur && cur.conv === activeConv ? null : { conv: activeConv, q: '' }) }}
                    title={T('rechercherDansLaConversation')} aria-label={T('rechercherDansLaConversation')}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%',
                      background: convSearch?.conv === activeConv ? '#003DA6' : (dark ? '#2a2a2a' : '#f0f0f0'),
                      color: convSearch?.conv === activeConv ? 'white' : (dark ? '#aaa' : '#666'),
                      border: 'none', cursor: 'pointer', fontSize: 14,
                    }}
                  >🔍</button>
                  <button
                    onClick={() => toggleBlock(activeConv)}
                    title={blockedIds.has(activeConv) ? T('debloquer') : 'Bloquer cet utilisateur'}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%',
                      background: blockedIds.has(activeConv) ? '#e74c3c' : (dark ? '#2a2a2a' : '#f0f0f0'),
                      color: blockedIds.has(activeConv) ? 'white' : (dark ? '#aaa' : '#666'),
                      border: 'none', cursor: 'pointer', fontSize: 14,
                    }}
                  >🚫</button>
                  <ReportButton reportedUserId={activeConv} context={T('conversationAvec', { v0: profiles[activeConv]?.display_name || activeConv })} compact />
                </div>
              </div>
              {blockedIds.has(activeConv) && (
                <div style={{ padding: '8px 16px', background: dark ? '#3a1a1a' : '#fdecea', color: dark ? '#ff8a80' : '#b71c1c', fontSize: 12, fontWeight: 700, textAlign: 'center' }}>
                  {T('tuAsBloqueCet')}
                </div>
              )}

              {convSearch && convSearch.conv === activeConv && (() => {
                const sq = convSearch.q.trim().toLowerCase()
                const hits = sq ? messages.filter(m => typeof m.contenu === 'string' && m.contenu.toLowerCase().includes(sq)).length : 0
                const jump = (dir: number) => {
                  if (!hits) return
                  const next = (hitIdx + dir + hits) % hits
                  setHitIdx(next)
                  const els = chatScrollRef.current?.querySelectorAll('[data-hit="1"]')
                  els?.[next]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                }
                return (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '8px 16px', borderBottom: `1px solid ${dark ? '#2a2a2a' : '#eee'}` }}>
                    <input autoFocus value={convSearch.q} placeholder={T('rechercherDansLaConversation2')} aria-label={T('rechercherDansLaConversation')}
                      onChange={e => { setHitIdx(0); setConvSearch({ conv: activeConv, q: e.target.value }) }}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); jump(e.shiftKey ? -1 : 1) } else if (e.key === 'Escape') setConvSearch(null) }}
                      style={{ flex: 1, minWidth: 0 }} />
                    <span style={{ fontSize: 13, color: dark ? '#b6bfdf' : '#555', whiteSpace: 'nowrap' }}>{sq ? (hits ? `${Math.min(hitIdx + 1, hits)} / ${hits}` : T('aucunResultat')) : ''}</span>
                    <button type="button" onClick={() => jump(-1)} disabled={!hits} aria-label={T('resultatPrecedent')} style={{ cursor: hits ? 'pointer' : 'default' }}>↑</button>
                    <button type="button" onClick={() => jump(1)} disabled={!hits} aria-label={T('resultatSuivant')} style={{ cursor: hits ? 'pointer' : 'default' }}>↓</button>
                  </div>
                )
              })()}

              {/* Messages -- data-no-ptr : cette liste scrolle dans son propre conteneur,
                  pas la fenetre (window.scrollY reste a 0), donc PullToRefresh
                  confondait systematiquement "remonter dans l'historique" avec un
                  tirer-pour-rafraichir et rechargeait l'app en plein milieu. */}
              <div ref={chatScrollRef} data-no-ptr="true" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {messages.map((msg, msgIdx) => {
                  // 269 · séparateur de jour, bulles d'un même expéditeur regroupées (une seule heure pour la série)
                  const prevMsg = msgIdx > 0 ? messages[msgIdx - 1] : null
                  const nextMsg = msgIdx < messages.length - 1 ? messages[msgIdx + 1] : null
                  const dayLabelText = !prevMsg || dayKey(prevMsg.created_at) !== dayKey(msg.created_at) ? dayLabel(msg.created_at, localeFor(lang)) : null
                  const plain = (m: any) => !isOfferMsg(m.contenu) && !isShipmentMsg(m.contenu) && !isTradeOfferMsg(m.contenu)
                  const sameGroup = (a: any, b: any) => !!a && !!b && plain(a) && plain(b) && a.from_user_id === b.from_user_id && dayKey(a.created_at) === dayKey(b.created_at) && Math.abs(new Date(b.created_at).getTime() - new Date(a.created_at).getTime()) < 5 * 60000
                  const groupedWithPrev = sameGroup(prevMsg, msg)
                  const hideTime = sameGroup(msg, nextMsg)
                  const renderMsg = () => {
                  const isMe = msg.from_user_id === userId
                  const linkedTrade = msg.trade_id ? tradesMap[msg.trade_id] : null

                  // ── Bulle offre de prix (acheteur/vendeur) ──
                  if (isOfferMsg(msg.contenu) && userId) {
                    return (
                      <div key={msg.id} style={{ display: 'flex', justifyContent: 'center', margin: '4px 0' }}>
                        <OfferBubble id={offerIdOf(msg.contenu)} userId={userId} dark={dark} refreshKey={messages.length} />
                      </div>
                    )
                  }

                  // ── Bulle livraison (acheteur/vendeur) ──
                  if (isShipmentMsg(msg.contenu) && userId) {
                    return (
                      <div key={msg.id} style={{ display: 'flex', justifyContent: 'center', margin: '4px 0' }}>
                        <ShipmentBubble id={shipmentIdOf(msg.contenu)} userId={userId} dark={dark} refreshKey={messages.length} />
                      </div>
                    )
                  }

                  // ── Bulle offre d'échange ──
                  if (isTradeOfferMsg(msg.contenu)) {
                    const offer = tradeOffersMap[tradeOfferIdOf(msg.contenu)]
                    const isSender = offer?.sender_id === userId
                    const isPending = offer?.status === 'pending'
                    const statusLabels: Record<string, string> = { pending: t('echanges_status_pending'), accepted: `${t('echanges_status_accepted')} ✓`, refused: t('echanges_status_refused'), cancelled: t('echanges_status_cancelled') }
                    const actOnOffer = async (action: 'accept' | 'refuse' | 'cancel') => {
                      const { data: { session } } = await supabase.auth.getSession()
                      if (!session) return
                      const res = await fetch(`/api/trades/${offer.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
                        body: JSON.stringify({ action }),
                      })
                      if (res.ok && action === 'accept') fireConfetti()
                      if (userId) loadMessages(userId, activeConv!)
                    }
                    return (
                      <div key={msg.id} style={{ display: 'flex', justifyContent: 'center', margin: '4px 0' }}>
                        <div style={{ background: dark ? '#1e2a3a' : '#f0f4ff', border: `1.5px solid ${dark ? '#2a3a5a' : '#c5d5ff'}`, borderRadius: 14, padding: 14, width: '100%', maxWidth: 420 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                            <span style={{ fontSize: 12, fontWeight: 800, color: '#003DA6' }}>{t('messages_trade_offer')}</span>
                            {offer && <span style={{ fontSize: 11, fontWeight: 700, color: TRADE_STATUS_COLOR[offer.status as TradeStatus]?.color || '#555' }}>{statusLabels[offer.status] || offer.status}</span>}
                          </div>
                          {offer ? (
                            <>
                              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                                {/* Cartes offertes */}
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: 10, fontWeight: 700, color: textMuted, textTransform: 'uppercase', marginBottom: 4 }}>
                                    {isSender ? T('tuOffres') : T('ilElleOffre')}
                                  </div>
                                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                    {offer.offered_cards.slice(0, 4).map((c: any, i: number) => {
                                      const img = c.image_recto || c.card_image
                                      const href = img ? `/galerie/${offer.sender_id}?card=${encodeURIComponent(img)}` : null
                                      const ebayQ = [c.nom, c.annee, c.marque, c.rc ? 'RC' : '', c.auto ? 'AUTO' : '', c.patch ? 'PATCH' : ''].filter(Boolean).join(' ')
                                      return (
                                        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                                          <a href={href || undefined} target="_blank" rel="noopener noreferrer"
                                            style={{ width: 40, height: 56, background: '#0d1a30', borderRadius: 4, overflow: 'hidden', flexShrink: 0, display: 'block', cursor: href ? 'pointer' : 'default', textDecoration: 'none' }}>
                                            {img && <img loading="lazy" src={img} alt={c.nom || ''} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                                          </a>
                                          {c.nom && <a href={`https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent(ebayQ)}&LH_Sold=1&LH_Complete=1`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 9, color: '#0064d2', fontWeight: 700, textDecoration: 'none' }}>eBay</a>}
                                        </div>
                                      )
                                    })}
                                    {offer.offered_cards.length > 4 && <span style={{ fontSize: 11, color: textMuted, alignSelf: 'center' }}>+{offer.offered_cards.length - 4}</span>}
                                  </div>
                                </div>
                                <span style={{ color: textMuted, fontSize: 18, flexShrink: 0 }}>⇄</span>
                                {/* Cartes demandées */}
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: 10, fontWeight: 700, color: textMuted, textTransform: 'uppercase', marginBottom: 4 }}>
                                    {isSender ? T('tuDemandes') : 'Il/elle demande'}
                                  </div>
                                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                    {offer.requested_cards.slice(0, 4).map((c: any, i: number) => {
                                      const img = c.image_recto || c.card_image
                                      const href = img ? `/galerie/${offer.receiver_id}?card=${encodeURIComponent(img)}` : null
                                      const ebayQ = [c.nom, c.annee, c.marque, c.rc ? 'RC' : '', c.auto ? 'AUTO' : '', c.patch ? 'PATCH' : ''].filter(Boolean).join(' ')
                                      return (
                                        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                                          <a href={href || undefined} target="_blank" rel="noopener noreferrer"
                                            style={{ width: 40, height: 56, background: '#0d1a30', borderRadius: 4, overflow: 'hidden', flexShrink: 0, display: 'block', cursor: href ? 'pointer' : 'default', textDecoration: 'none' }}>
                                            {img && <img loading="lazy" src={img} alt={c.nom || ''} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                                          </a>
                                          {c.nom && <a href={`https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent(ebayQ)}&LH_Sold=1&LH_Complete=1`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 9, color: '#0064d2', fontWeight: 700, textDecoration: 'none' }}>eBay</a>}
                                        </div>
                                      )
                                    })}
                                    {offer.requested_cards.length > 4 && <span style={{ fontSize: 11, color: textMuted, alignSelf: 'center' }}>+{offer.requested_cards.length - 4}</span>}
                                  </div>
                                </div>
                              </div>
                              <button onClick={() => setExpandedOffer(offer)} style={{
                                width: '100%', background: 'none', border: `1.5px solid ${dark ? '#2a3a5a' : '#c5d5ff'}`,
                                borderRadius: 8, padding: '6px', fontWeight: 700, fontSize: 11.5, cursor: 'pointer',
                                color: '#003DA6', marginBottom: 10,
                              }}>{t('messages_trade_view_all')}</button>
                              {offer.message && <div style={{ fontSize: 12, color: textMuted, marginBottom: 10, fontStyle: 'italic' }}>"{offer.message}"</div>}
                              {isPending && (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  {!isSender && (
                                    <>
                                      <button onClick={() => actOnOffer('accept')} style={{ flex: 1, background: '#003DA6', color: '#fff', border: 'none', borderRadius: 8, padding: '8px', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>{T('accepter')}</button>
                                      <button onClick={() => actOnOffer('refuse')} style={{ flex: 1, background: 'none', border: '1.5px solid #ccc', borderRadius: 8, padding: '8px', fontWeight: 700, fontSize: 12, cursor: 'pointer', color: textMain }}>{T('refuser')}</button>
                                    </>
                                  )}
                                  {isSender && (
                                    <button onClick={() => actOnOffer('cancel')} style={{ background: 'none', border: '1.5px solid #ccc', borderRadius: 8, padding: '7px 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer', color: '#888' }}>{T('annulerLOffre')}</button>
                                  )}
                                </div>
                              )}
                            </>
                          ) : (
                            <div style={{ color: textMuted, fontSize: 13 }}>{T('chargementDeLOffre')}</div>
                          )}
                          <div style={{ fontSize: 10, color: textMuted, marginTop: 8, textAlign: 'right' }}>
                            {new Date(msg.created_at).toLocaleTimeString(localeFor(lang), { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    )
                  }

                  return (
                    <SwipeAction key={msg.id} direction="right" icon="↩" onTrigger={() => { setReplyTo(msg); setReactionPickerFor(null) }} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginTop: groupedWithPrev ? -8 : 0 }}>
                      <div style={{ maxWidth: '75%', display: 'flex', flexDirection: 'column', gap: 4, alignItems: isMe ? 'flex-end' : 'flex-start' }}>

                        {/* Carte trade forum attachée */}
                        {linkedTrade && (
                          <a href={`/trades`} style={{ textDecoration: 'none', display: 'block', background: dark ? '#2a3a2a' : '#e8f5e9', border: `1px solid ${dark ? '#3a5a3a' : '#c8e6c9'}`, borderRadius: 10, overflow: 'hidden', width: 220 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px' }}>
                              {linkedTrade.image_url && (
                                <img loading="lazy" src={linkedTrade.image_url} alt={linkedTrade.titre} style={{ width: 40, height: 56, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />
                              )}
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 9, fontWeight: 900, textTransform: 'uppercase', color: linkedTrade.type === 'offre' ? '#2e7d32' : '#1976d2', marginBottom: 2 }}>
                                  {linkedTrade.type === 'offre' ? T('offre2') : '📥 Recherche'}
                                </div>
                                <div style={{ fontSize: 12, fontWeight: 800, color: textMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{linkedTrade.titre}</div>
                                {linkedTrade.joueur && <div style={{ fontSize: 10, color: textMuted, marginTop: 2 }}>{linkedTrade.joueur}</div>}
                              </div>
                            </div>
                          </a>
                        )}

                        {/* Bulle de message — double-tap = ❤️, appui long = choix d'émoji */}
                        <div
                          style={{ position: 'relative' }}
                          onDoubleClick={() => toggleHeartReaction(msg)}
                          onTouchStart={() => startLongPress(msg.id)}
                          onTouchEnd={cancelLongPress}
                          onTouchMove={cancelLongPress}
                          onMouseDown={() => startLongPress(msg.id)}
                          onMouseUp={cancelLongPress}
                          onMouseLeave={cancelLongPress}
                        >
                          {isImageMsg(msg.contenu) ? (
                            <a href={imgUrlOf(msg.contenu)} target="_blank" rel="noopener noreferrer" style={{ display: 'block' }}>
                              <img loading="lazy" src={imgUrlOf(msg.contenu)} alt="photo"
                                style={{ maxWidth: 220, maxHeight: 280, borderRadius: 16, display: 'block', objectFit: 'cover' }} />
                            </a>
                          ) : isCardMsg(msg.contenu) ? (() => {
                            const card = cardDataOf(msg.contenu)
                            if (!card) return null
                            return (
                              <div style={{ background: dark ? '#262626' : '#efefef', borderRadius: 16, padding: 10, display: 'flex', gap: 10, alignItems: 'center', width: 220, boxSizing: 'border-box' }}>
                                {card.img && <img loading="lazy" src={card.img} alt={card.nom} style={{ width: 44, height: 62, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />}
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 800, fontSize: 13, color: bubbleThemText, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.nom}</div>
                                  {(card.annee || card.marque) && <div style={{ fontSize: 11, color: textMuted, marginTop: 2 }}>{[card.annee, card.marque].filter(Boolean).join(' · ')}</div>}
                                </div>
                              </div>
                            )
                          })() : (
                            <div style={{
                              padding: '10px 14px', borderRadius: isMe ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                              background: isMe ? 'linear-gradient(135deg,#1a56db,#003DA6)' : bubbleThemBg,
                              color: isMe ? 'white' : bubbleThemText,
                              fontSize: 14, lineHeight: 1.45, userSelect: 'none',
                            }}>
                              {(() => {
                                const quoted = msg.reply_to_id ? messages.find((m: any) => m.id === msg.reply_to_id) : null
                                if (!quoted) return null
                                return (
                                  <div style={{ borderLeft: `3px solid ${isMe ? 'rgba(255,255,255,.7)' : '#003DA6'}`, background: isMe ? 'rgba(255,255,255,.14)' : (dark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.05)'), padding: '4px 8px', marginBottom: 6, fontSize: 12, lineHeight: 1.35, opacity: .95 }}>
                                    <div style={{ fontWeight: 800 }}>{quoted.from_user_id === userId ? 'Toi' : (profiles[quoted.from_user_id]?.display_name || 'Message')}</div>
                                    <div style={{ overflowWrap: 'anywhere' }}>{quoteLabel(quoted)}</div>
                                  </div>
                                )
                              })()}
                              {(() => {
                                const sq = convSearch && convSearch.conv === activeConv ? convSearch.q.trim() : ''
                                const txt: string = typeof msg.contenu === 'string' ? msg.contenu : ''
                                const i = sq ? txt.toLowerCase().indexOf(sq.toLowerCase()) : -1
                                if (i < 0) return <p style={{ margin: 0 }}><LinkifiedText text={msg.contenu} /></p>
                                const parts: React.ReactNode[] = []
                                let from = 0, at = i, k = 0
                                while (at >= 0) {
                                  if (at > from) parts.push(txt.slice(from, at))
                                  parts.push(<mark key={k++} style={{ background: '#f5c542', color: '#111', padding: '0 1px' }}>{txt.slice(at, at + sq.length)}</mark>)
                                  from = at + sq.length
                                  at = txt.toLowerCase().indexOf(sq.toLowerCase(), from)
                                }
                                if (from < txt.length) parts.push(txt.slice(from))
                                return <p data-hit="1" style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{parts}</p>
                              })()}
                              {!isMe && typeof msg.contenu === 'string' && !msg.contenu.startsWith('[[') && <MessageExtras text={msg.contenu} lang={lang} dark={dark} />}
                            </div>
                          )}

                          {msg.reaction && (
                            <span style={{
                              position: 'absolute', bottom: -10, [isMe ? 'left' : 'right']: -6,
                              background: dark ? '#1a1a1a' : 'white', borderRadius: '50%',
                              width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 13, boxShadow: '0 1px 4px rgba(0,0,0,.25)',
                            } as React.CSSProperties}>
                              {msg.reaction}
                            </span>
                          )}

                          {reactionPickerFor === msg.id && (
                            <div style={{
                              position: 'absolute', bottom: '100%', marginBottom: 8, [isMe ? 'right' : 'left']: 0,
                              background: dark ? '#2a2a2a' : 'white', borderRadius: 24, padding: '6px 8px',
                              display: 'flex', gap: 4, boxShadow: '0 4px 16px rgba(0,0,0,.3)', zIndex: 30,
                            } as React.CSSProperties}>
                              {REACTIONS.map(emoji => (
                                <button key={emoji} onClick={() => setReaction(msg.id, msg.reaction === emoji ? null : emoji)}
                                  style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', padding: 3, lineHeight: 1 }}>
                                  {emoji}
                                </button>
                              ))}
                              <button onClick={() => { setReplyTo(msg); setReactionPickerFor(null) }} aria-label={T('repondreACeMessage')} title={T('repondre')}
                                style={{ background: 'none', border: 'none', borderLeft: `1px solid ${dark ? '#444' : '#ddd'}`, marginLeft: 2, paddingLeft: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', color: dark ? '#ddd' : '#333', whiteSpace: 'nowrap' }}>
                                {T('repondre2')}
                              </button>
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {!hideTime && (
                            <span style={{ fontSize: 10, color: textMuted }}>
                              {new Date(msg.created_at).toLocaleTimeString(localeFor(lang), { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                          {isMe && msg.lu && msgIdx === messages.length - 1 && (
                            <span style={{ fontSize: 10, color: textMuted, fontStyle: 'italic' }}>{t('messages_seen')}</span>
                          )}
                        </div>
                      </div>
                    </SwipeAction>
                  )
                  }
                  return (
                    <Fragment key={msg.id}>
                      {dayLabelText && (
                        <div role="separator" style={{ alignSelf: 'center', margin: '6px 0 2px', padding: '3px 12px', fontSize: 12, fontWeight: 700, color: textMuted, background: dark ? '#2a2a2a' : '#f0f0f0' }}>{dayLabelText}</div>
                      )}
                      {renderMsg()}
                    </Fragment>
                  )
                })}
                {reactionPickerFor && (
                  <div onClick={() => setReactionPickerFor(null)} style={{ position: 'fixed', inset: 0, zIndex: 20 }} />
                )}
                {otherTyping && (
                  <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <div style={{ padding: '10px 14px', borderRadius: '20px 20px 20px 4px', background: bubbleThemBg, display: 'flex', gap: 4, alignItems: 'center' }}>
                      {[0, 1, 2].map(i => (
                        <span key={i} className="typing-dot" style={{ animationDelay: `${i * 0.15}s`, background: bubbleThemText }} />
                      ))}
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {replyActive && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', borderTop: `1px solid ${border}`, fontSize: 13 }}>
                  <div style={{ flex: 1, minWidth: 0, borderLeft: '3px solid #003DA6', paddingLeft: 8 }}>
                    <div style={{ fontWeight: 800, fontSize: 12 }}>{T('reponseA', { v0: replyActive.from_user_id === userId ? 'toi-même' : (profiles[replyActive.from_user_id]?.display_name || 'ce message') })}</div>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: textMuted }}>{quoteLabel(replyActive)}</div>
                  </div>
                  <button type="button" onClick={() => setReplyTo(null)} aria-label={T('annulerLaReponse')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: textMuted, width: 32, height: 32 }}>✕</button>
                </div>
              )}

              {/* Input façon Insta : pill avec icône appareil photo intégrée + bouton cœur d'envoi rapide */}
              <div style={{ padding: '10px 16px', paddingBottom: 'max(10px, var(--safe-area-inset-bottom, env(safe-area-inset-bottom)))', borderTop: `1px solid ${border}`, display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  multiple
                  onChange={e => { const files = Array.from(e.target.files || []); if (files.length) sendPhotos(files); e.target.value = '' }}
                />
                <div style={{
                  flex: 1, display: 'flex', alignItems: 'center', gap: 6,
                  background: dark ? '#262626' : '#efefef', borderRadius: 24, padding: '4px 6px 4px 6px',
                }}>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    title={T('envoyerUnePhoto')}
                    aria-label={T('envoyerUnePhoto')}
                    style={{
                      background: 'none', border: 'none', color: dark ? '#eee' : '#333',
                      width: 32, height: 32, borderRadius: '50%', fontSize: 17, cursor: uploading ? 'default' : 'pointer',
                      flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >{uploading ? '…' : '📷'}</button>
                  <button
                    onClick={() => setShowCardPicker(true)}
                    title={T('partagerUneCarte')}
                    aria-label={T('partagerUneCarte')}
                    style={{
                      background: 'none', border: 'none', color: dark ? '#eee' : '#333',
                      width: 32, height: 32, borderRadius: '50%', fontSize: 16, cursor: 'pointer',
                      flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >🃏</button>
                  <input
                    value={newMsg}
                    onChange={e => { setNewMsg(e.target.value); notifyTyping() }}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    placeholder={activeConv && blockedIds.has(activeConv) ? T('utilisateurBloque') : t('messages_placeholder')}
                    disabled={!!activeConv && blockedIds.has(activeConv)}
                    style={{
                      flex: 1, background: 'transparent', color: dark ? '#fff' : '#121212',
                      border: 'none', outline: 'none', fontSize: 14, padding: '6px 2px',
                    }}
                  />
                </div>
                {newMsg.trim() ? (
                  <button onClick={() => sendMessage()} disabled={!!activeConv && blockedIds.has(activeConv)} style={{
                    background: '#003DA6', color: 'white', border: 'none', flexShrink: 0,
                    width: 40, height: 40, borderRadius: '50%', fontSize: 16, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>➤</button>
                ) : (
                  <button onClick={() => sendMessage('❤️')} disabled={!!activeConv && blockedIds.has(activeConv)} title={T('envoyerUnCUr')} style={{
                    background: 'none', border: 'none', flexShrink: 0,
                    width: 40, height: 40, borderRadius: '50%', fontSize: 22, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>❤️</button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {offerModal && activeConv && userId && (
        <OfferModal sellerId={activeConv} sellerName={profiles[activeConv]?.display_name || T('ceMembre')} dark={dark}
          onClose={() => setOfferModal(false)} onCreated={() => { setOfferModal(false); loadMessages(userId, activeConv) }} />
      )}
      {shipModal && activeConv && userId && (
        <ShipmentRequestModal sellerId={activeConv} sellerName={profiles[activeConv]?.display_name || T('ceMembre')} dark={dark}
          onClose={() => setShipModal(false)} onCreated={() => { setShipModal(false); loadMessages(userId, activeConv) }} />
      )}
      {showCardPicker && userId && (
        <CardPicker
          userId={userId}
          onSelect={card => {
            setShowCardPicker(false)
            sendMessage(CARD_PREFIX + JSON.stringify({ img: card.img, nom: card.nom, annee: card.year, marque: card.brand }))
          }}
          onClose={() => setShowCardPicker(false)}
        />
      )}

      {expandedOffer && createPortal(
        <div onClick={() => setExpandedOffer(null)} className="modal-glass-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: bgPanel, color: textMain, borderRadius: 18, padding: 20, width: '100%', maxWidth: 480, maxHeight: '85vh', overflowY: 'auto', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>{t('messages_trade_offer')}</h3>
              <ModalCloseButton onClick={() => setExpandedOffer(null)} dark={dark} />
            </div>
            {([
              { label: expandedOffer.sender_id === userId ? T('tuOffres') : T('ilElleOffre'), cards: expandedOffer.offered_cards, ownerId: expandedOffer.sender_id },
              { label: expandedOffer.sender_id === userId ? T('tuDemandes') : 'Il/elle demande', cards: expandedOffer.requested_cards, ownerId: expandedOffer.receiver_id },
            ] as const).map((section, si) => (
              <div key={si}>
                <div style={{ fontSize: 11, fontWeight: 800, color: textMuted, textTransform: 'uppercase', marginBottom: 8 }}>
                  {section.label} ({section.cards.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {section.cards.map((c: any, i: number) => {
                    const img = c.image_recto || c.card_image
                    const href = img ? `/galerie/${section.ownerId}?card=${encodeURIComponent(img)}` : null
                    return (
                      <a key={i} href={href || undefined} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', gap: 10, alignItems: 'center', textDecoration: 'none', color: textMain, background: dark ? '#262626' : '#f7f7f7', borderRadius: 10, padding: 8 }}>
                        <div style={{ width: 42, height: 58, background: '#0d1a30', borderRadius: 5, overflow: 'hidden', flexShrink: 0 }}>
                          {img && <img loading="lazy" src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom || '—'}</div>
                          <div style={{ fontSize: 11, color: textMuted }}>{[c.annee, c.marque].filter(Boolean).join(' · ')}</div>
                          {(c.rc || c.auto || c.patch) && <div style={{ display: 'flex', gap: 4, marginTop: 3 }}>
                            <CardTagBadges rc={c.rc} auto={c.auto} patch={c.patch} size="sm" />
                          </div>}
                        </div>
                      </a>
                    )
                  })}
                </div>
              </div>
            ))}
            {expandedOffer.message && <div style={{ fontSize: 13, color: textMuted, fontStyle: 'italic' }}>"{expandedOffer.message}"</div>}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

export default function Messages() {
  return (
    <Suspense fallback={<p style={{ textAlign: 'center', padding: 60, color: '#bbb' }}>Chargement...</p>}>
      <MessagesContent />
    </Suspense>
  )
}
