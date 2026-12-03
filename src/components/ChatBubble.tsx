'use client'
import { toast } from '@/lib/toast'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/lib/ThemeContext'
import { useIsAppUI } from '@/lib/useIsNative'
import { NAV_TOTAL_HEIGHT_CSS } from '@/lib/nativeLayout'
import { useLang, localeFor } from '@/lib/LangContext'
import { fireConfetti } from '@/components/Confetti'
import CardTagBadges from '@/components/CardTagBadges'
import ModalCloseButton from '@/components/ModalCloseButton'
import { TRADE_STATUS_COLOR, type TradeStatus } from '@/lib/tradeStatus'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  livraison: ['📦 Livraison', '📦 Delivery', '📦 Lieferung', '📦 Entrega', '📦 Consegna'],
  livraisonVoirLesDetails: ['📦 Livraison — voir les détails dans Messages', '📦 Delivery — see the details in Messages', '📦 Lieferung – Details in den Nachrichten ansehen', '📦 Entrega: ver los detalles en Mensajes', '📦 Consegna: vedi i dettagli in Messaggi'],
})
type TFn = ReturnType<typeof useT>

const IMG_PREFIX = '[[img]]'
const isImageMsg = (c: string) => typeof c === 'string' && c.startsWith(IMG_PREFIX)
const imgUrlOf = (c: string) => c.slice(IMG_PREFIX.length)

const TRADE_PREFIX = '[[trade_offer:'
const isShipmentMsg = (c: string) => typeof c === 'string' && c.startsWith('[[shipment:') && c.endsWith(']]')
const isTradeMsg = (c: string) => typeof c === 'string' && c.startsWith(TRADE_PREFIX)
const tradeIdOf = (c: string) => c.slice(TRADE_PREFIX.length, -2)


export default function ChatBubble() {
  const { t, lang } = useLang()
  const T = useT()
  const STATUS_LABEL: Record<string, string> = {
    pending: t('chat_status_pending'),
    accepted: t('chat_status_accepted'),
    refused: t('chat_status_refused'),
    cancelled: t('chat_status_cancelled'),
  }
  const { dark } = useTheme()
  const isApp = useIsAppUI()
  // La page /messages a deja sa propre UI complete (et son propre canal
  // Realtime) pour la meme donnee -- pas besoin du widget flottant en plus
  // dessus, ca evite un abonnement Realtime + refetch redondant a chaque
  // message recu pendant que l'utilisateur est deja sur /messages.
  const pathname = usePathname()
  const onMessagesPage = pathname === '/messages'
  // Sur l'app native, la bottom bar prend la place du bas d'écran.
  const navOffset = isApp ? NAV_TOTAL_HEIGHT_CSS : '0px'
  const [userId, setUserId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [conversations, setConversations] = useState<any[]>([])
  const [profiles, setProfiles] = useState<Record<string, any>>({})
  const [activeConv, setActiveConv] = useState<string | null>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [tradeOffersMap, setTradeOffersMap] = useState<Record<string, any>>({})
  const [newMsg, setNewMsg] = useState('')
  const [uploadingImg, setUploadingImg] = useState(false)
  const [expandedOffer, setExpandedOffer] = useState<any | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const chatScrollRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const openRef = useRef(false)
  const activeConvRef = useRef<string | null>(null)

  const bg = dark ? '#222' : 'white'
  const border = dark ? '#333' : '#f0f0f0'
  const textMain = dark ? '#fff' : '#121212'
  const textMuted = dark ? '#888' : '#999'

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) { setUserId(data.user.id); loadUnread(data.user.id) }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null
      setUserId(prev => {
        if (uid && uid !== prev) loadUnread(uid)
        return uid
      })
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => { openRef.current = open }, [open])
  useEffect(() => { activeConvRef.current = activeConv }, [activeConv])

  useEffect(() => {
    if (!userId || onMessagesPage) return
    const channel = supabase.channel(`chat-bubble-${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `to_user_id=eq.${userId}` },
        () => {
          loadUnread(userId)
          if (openRef.current && activeConvRef.current) {
            loadMessages(activeConvRef.current)
          } else if (openRef.current) {
            loadConversations(userId)
          }
        })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [userId, onMessagesPage])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    // Les photos de messages n'ont pas de taille reservee avant chargement
    // (voir <img> de la bulle photo, maxWidth seul) -- le scroll ci-dessus
    // s'execute donc souvent avant qu'elles finissent de charger. On recolle
    // en bas a chaque agrandissement du conteneur pendant une courte fenetre.
    const container = chatScrollRef.current
    if (!container) return
    const observer = new ResizeObserver(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'auto' })
    })
    observer.observe(container)
    const timeout = setTimeout(() => observer.disconnect(), 1500)
    return () => { observer.disconnect(); clearTimeout(timeout) }
  }, [messages])

  const loadUnread = async (uid: string) => {
    const { count } = await supabase.from('messages').select('*', { count: 'exact', head: true }).eq('to_user_id', uid).eq('lu', false)
    setUnread(count || 0)
  }

  const loadConversations = async (uid: string) => {
    const { data } = await supabase
      .from('messages')
      .select('from_user_id, to_user_id, contenu, created_at, lu')
      .or(`from_user_id.eq.${uid},to_user_id.eq.${uid}`)
      .order('created_at', { ascending: false })
    if (!data) return
    const convMap: Record<string, any> = {}
    for (const msg of data) {
      const otherId = msg.from_user_id === uid ? msg.to_user_id : msg.from_user_id
      if (!convMap[otherId]) convMap[otherId] = {
        lastMsg: isShipmentMsg(msg.contenu) ? T('livraison') : isTradeMsg(msg.contenu) ? t('chat_trade_offer_label') : msg.contenu,
        date: msg.created_at, unread: 0,
      }
      if (!msg.lu && msg.to_user_id === uid) convMap[otherId].unread++
    }
    const ids = Object.keys(convMap)
    if (ids.length > 0) {
      const { data: profs } = await supabase.from('profiles').select('id, display_name, avatar_url').in('id', ids)
      const profMap: Record<string, any> = {}
      profs?.forEach(p => { profMap[p.id] = p })
      setProfiles(prev => ({ ...prev, ...profMap }))
    }
    setConversations(Object.entries(convMap).map(([id, v]) => ({ id, ...v })))
  }

  const loadMessages = async (otherId: string) => {
    if (!userId) return
    const { data } = await supabase
      .from('messages')
      .select('*')
      .or(`and(from_user_id.eq.${userId},to_user_id.eq.${otherId}),and(from_user_id.eq.${otherId},to_user_id.eq.${userId})`)
      .order('created_at', { ascending: true })
    setMessages(data || [])

    const offerIds = [...new Set((data || [])
      .filter((m: any) => isTradeMsg(m.contenu))
      .map((m: any) => tradeIdOf(m.contenu))
    )]
    if (offerIds.length > 0) {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        const res = await fetch('/api/trades', { headers: { Authorization: `Bearer ${session.access_token}` } })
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

    await supabase.from('messages').update({ lu: true }).eq('to_user_id', userId).eq('from_user_id', otherId)
    loadUnread(userId)
  }

  const toggleOpen = () => {
    const next = !open
    setOpen(next)
    if (next && userId) loadConversations(userId)
  }

  const selectConv = (id: string) => {
    setActiveConv(id)
    loadMessages(id)
  }

  const notifyRecipient = async (messageId: string) => {
    if (!userId || !activeConv) return
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.access_token) {
      const senderName = profiles[userId]?.display_name || t('chat_someone')
      fetch('/api/message-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
        body: JSON.stringify({ toUserId: activeConv, senderName, messageId }),
      }).catch(() => {})
    }
  }

  const sendMessage = async () => {
    if (!newMsg.trim() || !userId || !activeConv) return
    const content = newMsg.trim()
    setNewMsg('')
    const { data: inserted } = await supabase.from('messages').insert({ from_user_id: userId, to_user_id: activeConv, contenu: content }).select('id').single()
    loadMessages(activeConv)
    loadConversations(userId)
    if (inserted) notifyRecipient(inserted.id)
  }

  // Réduit l'image (max 1400px, JPEG 0.82) avant l'upload pour limiter le poids
  const downscaleImage = (file: File): Promise<Blob> => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const scale = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(1, Math.round(img.naturalWidth * scale))
      const h = Math.max(1, Math.round(img.naturalHeight * scale))
      const c = document.createElement('canvas'); c.width = w; c.height = h
      c.getContext('2d')!.drawImage(img, 0, 0, w, h)
      c.toBlob(b => { c.width = 0; b ? resolve(b) : reject(new Error('blob')) }, 'image/jpeg', 0.82)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')) }
    img.src = url
  })

  const sendImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length || !userId || !activeConv) return
    setUploadingImg(true)
    try {
      let lastInsertedId: string | null = null
      for (const file of files) {
        const blob = await downscaleImage(file)
        const path = `chat/${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
        const up = new File([blob], 'chat.jpg', { type: 'image/jpeg' })
        const { error } = await supabase.storage.from('avatars').upload(path, up, { upsert: true })
        if (error) { toast.error(t('chat_error_send_image') + error.message); continue }
        const { data } = supabase.storage.from('avatars').getPublicUrl(path)
        const { data: inserted } = await supabase.from('messages').insert({ from_user_id: userId, to_user_id: activeConv, contenu: IMG_PREFIX + data.publicUrl }).select('id').single()
        if (inserted) lastInsertedId = inserted.id
      }
      loadMessages(activeConv)
      loadConversations(userId)
      if (lastInsertedId) notifyRecipient(lastInsertedId)
    } catch {
      toast.error(t('chat_error_image_unreadable'))
    } finally {
      setUploadingImg(false)
    }
  }

  // Sur l'app native, l'accès au chat passe par l'icône de la topbar → /messages,
  // pas par la bulle flottante (qui reste pour le web/PWA).
  if (!userId || isApp || onMessagesPage) return null

  return (
    <>
      {/* Bulle flottante */}
      <button
        data-floating
        onClick={toggleOpen}
        style={{
          position: 'fixed', bottom: `calc(24px + ${navOffset} + var(--lot-bar-h, 0px))`, right: 24, zIndex: 9500,
          height: 52, borderRadius: !open && unread > 0 ? 26 : '50%',
          width: !open && unread > 0 ? 'auto' : 52,
          padding: !open && unread > 0 ? '0 18px' : '0',
          background: '#003DA6', color: 'white', border: 'none',
          fontSize: !open && unread > 0 ? 13 : 22, fontWeight: 800,
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          boxShadow: '0 4px 16px rgba(0,61,166,0.4)',
          transition: 'all 0.2s', whiteSpace: 'nowrap',
        }}
        title={t('chat_messages_title')}
      >
        {open ? '✕' : (unread > 0 ? <>{t('chat_new_message')}</> : '💬')}
      </button>

      {/* Panneau */}
      {open && (
        <div style={{
          position: 'fixed', bottom: `calc(88px + ${navOffset} + var(--lot-bar-h, 0px))`, right: 16, zIndex: 9500,
          width: 'min(320px, calc(100vw - 32px))', height: 440, maxHeight: `calc(100vh - 120px - ${navOffset})`,
          background: bg, borderRadius: 16, boxShadow: '0 8px 40px rgba(0,0,0,0.3)',
          border: `1px solid ${border}`, display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
          {!activeConv ? (
            <>
              <div style={{ padding: '14px 16px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0, fontWeight: 900, fontSize: 15, color: textMain }}>{t('chat_messages_title')}</h3>
                <Link href="/messages" style={{ fontSize: 11, color: '#003DA6', fontWeight: 700, textDecoration: 'none' }} onClick={() => setOpen(false)}>{t('chat_open_full')}</Link>
              </div>
              <div style={{ overflowY: 'auto', flex: 1 }}>
                {conversations.length === 0 && (
                  <p style={{ padding: 20, color: textMuted, fontSize: 13, textAlign: 'center' }}>{t('chat_no_conversations')}</p>
                )}
                {conversations.map(conv => (
                  <div key={conv.id} onClick={() => selectConv(conv.id)} style={{
                    padding: '10px 14px', cursor: 'pointer', borderBottom: `1px solid ${border}`,
                    display: 'flex', alignItems: 'center', gap: 10,
                  }}>
                    <img loading="lazy" src={profiles[conv.id]?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profiles[conv.id]?.display_name || 'U')}&background=003DA6&color=fff`}
                      style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} alt="" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 800, fontSize: 12, margin: 0, color: textMain, display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profiles[conv.id]?.display_name || '...'}</span>
                        {conv.unread > 0 && <span style={{ background: '#003DA6', color: 'white', borderRadius: '50%', width: 16, height: 16, fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, flexShrink: 0 }}>{conv.unread}</span>}
                      </p>
                      <p style={{ fontSize: 10, color: textMuted, margin: '2px 0 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{isImageMsg(conv.lastMsg) ? t('chat_photo') : conv.lastMsg}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div style={{ padding: '10px 14px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: 8 }}>
                <button onClick={() => setActiveConv(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#003DA6', padding: 0 }}>←</button>
                <Link href={`/galerie/${activeConv}`} onClick={() => setOpen(false)} title={t('chat_view_gallery')}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', flex: 1, minWidth: 0 }}>
                  <img loading="lazy" src={profiles[activeConv]?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profiles[activeConv]?.display_name || 'U')}&background=003DA6&color=fff`}
                    style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} alt="" />
                  <span style={{ fontWeight: 800, fontSize: 13, color: textMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profiles[activeConv]?.display_name}</span>
                </Link>
              </div>
              <div ref={chatScrollRef} style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {messages.map(msg => {
                  const isMe = msg.from_user_id === userId

                  const ts = (() => {
                    const d = new Date(msg.created_at)
                    const today = new Date()
                    const time = d.toLocaleTimeString(localeFor(lang), { hour: '2-digit', minute: '2-digit' })
                    if (d.toDateString() === today.toDateString()) return time
                    return `${d.toLocaleDateString(localeFor(lang), { day: '2-digit', month: '2-digit' })} ${time}`
                  })()

                  // ── Livraison : détail et actions dans la page Messages ──
                  if (isShipmentMsg(msg.contenu)) {
                    return (
                      <div key={msg.id} style={{ display: 'flex', justifyContent: 'center', margin: '4px 0' }}>
                        <a href={`/messages?to=${activeConv}`} style={{ fontSize: 12, fontWeight: 700, color: '#003DA6', background: dark ? '#1e2a3a' : '#f0f4ff', border: `1px solid ${dark ? '#2a3a5a' : '#c5d5ff'}`, borderRadius: 12, padding: '8px 12px', textDecoration: 'none' }}>
                          {T('livraisonVoirLesDetails')}
                        </a>
                      </div>
                    )
                  }

                  // ── Bulle trade offer ──
                  if (isTradeMsg(msg.contenu)) {
                    const offer = tradeOffersMap[tradeIdOf(msg.contenu)]
                    const isSender = offer?.sender_id === userId
                    const isPending = offer?.status === 'pending'
                    const actOnOffer = async (action: 'accept' | 'refuse' | 'cancel') => {
                      const { data: { session } } = await supabase.auth.getSession()
                      if (!session || !offer) return
                      const res = await fetch(`/api/trades/${offer.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
                        body: JSON.stringify({ action }),
                      })
                      if (res.ok && action === 'accept') fireConfetti()
                      if (userId) loadMessages(activeConv!)
                    }
                    return (
                      <div key={msg.id} style={{ width: '100%' }}>
                        <div style={{
                          background: dark ? '#1e2a3a' : '#f0f4ff',
                          border: `1.5px solid ${dark ? '#2a3a5a' : '#c5d5ff'}`,
                          borderRadius: 10, padding: 10,
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span style={{ fontSize: 11, fontWeight: 800, color: '#003DA6' }}>{t('chat_trade_offer_label')}</span>
                            {offer && <span style={{ fontSize: 10, fontWeight: 700, color: TRADE_STATUS_COLOR[offer.status as TradeStatus]?.color || '#555' }}>{STATUS_LABEL[offer.status] || offer.status}</span>}
                          </div>
                          {offer ? (
                            <>
                              <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}>
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: 9, color: textMuted, fontWeight: 700, textTransform: 'uppercase', marginBottom: 3 }}>{isSender ? t('chat_you_offer') : t('chat_they_offer')}</div>
                                  <div style={{ display: 'flex', gap: 3 }}>
                                    {offer.offered_cards.slice(0, 3).map((c: any, i: number) => {
                                      const img = c.image_recto || c.card_image
                                      const href = img ? `/galerie/${offer.sender_id}?card=${encodeURIComponent(img)}` : null
                                      return (
                                        <a key={i} href={href || undefined} target="_blank" rel="noopener noreferrer"
                                          style={{ width: 28, height: 40, background: '#0d1a30', borderRadius: 3, overflow: 'hidden', flexShrink: 0, display: 'block', cursor: href ? 'pointer' : 'default', textDecoration: 'none' }}>
                                          {img && <img loading="lazy" src={img} alt={c.nom || ''} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                                        </a>
                                      )
                                    })}
                                    {offer.offered_cards.length > 3 && <span style={{ fontSize: 9, color: textMuted, alignSelf: 'center' }}>+{offer.offered_cards.length - 3}</span>}
                                  </div>
                                  {offer.offered_cards[0]?.nom && (
                                    <a href={`https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent([offer.offered_cards[0].nom, offer.offered_cards[0].annee, offer.offered_cards[0].marque, offer.offered_cards[0].rc ? 'RC' : '', offer.offered_cards[0].auto ? 'AUTO' : '', offer.offered_cards[0].patch ? 'PATCH' : ''].filter(Boolean).join(' '))}`}
                                      target="_blank" rel="noopener noreferrer"
                                      style={{ fontSize: 8, color: '#0064d2', marginTop: 3, display: 'block', fontWeight: 700 }}>eBay →</a>
                                  )}
                                </div>
                                <span style={{ color: textMuted, fontSize: 14, flexShrink: 0 }}>⇄</span>
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: 9, color: textMuted, fontWeight: 700, textTransform: 'uppercase', marginBottom: 3 }}>{isSender ? t('chat_you_request') : t('chat_they_request')}</div>
                                  <div style={{ display: 'flex', gap: 3 }}>
                                    {offer.requested_cards.slice(0, 3).map((c: any, i: number) => {
                                      const img = c.image_recto || c.card_image
                                      const href = img ? `/galerie/${offer.receiver_id}?card=${encodeURIComponent(img)}` : null
                                      return (
                                        <a key={i} href={href || undefined} target="_blank" rel="noopener noreferrer"
                                          style={{ width: 28, height: 40, background: '#0d1a30', borderRadius: 3, overflow: 'hidden', flexShrink: 0, display: 'block', cursor: href ? 'pointer' : 'default', textDecoration: 'none' }}>
                                          {img && <img loading="lazy" src={img} alt={c.nom || ''} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                                        </a>
                                      )
                                    })}
                                    {offer.requested_cards.length > 3 && <span style={{ fontSize: 9, color: textMuted, alignSelf: 'center' }}>+{offer.requested_cards.length - 3}</span>}
                                  </div>
                                  {offer.requested_cards[0]?.nom && (
                                    <a href={`https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent([offer.requested_cards[0].nom, offer.requested_cards[0].annee, offer.requested_cards[0].marque, offer.requested_cards[0].rc ? 'RC' : '', offer.requested_cards[0].auto ? 'AUTO' : '', offer.requested_cards[0].patch ? 'PATCH' : ''].filter(Boolean).join(' '))}`}
                                      target="_blank" rel="noopener noreferrer"
                                      style={{ fontSize: 8, color: '#0064d2', marginTop: 3, display: 'block', fontWeight: 700 }}>eBay →</a>
                                  )}
                                </div>
                              </div>
                              <button onClick={() => setExpandedOffer(offer)} style={{
                                width: '100%', background: 'none', border: `1px solid ${dark ? '#2a3a5a' : '#c5d5ff'}`,
                                borderRadius: 6, padding: '4px', fontWeight: 700, fontSize: 9.5, cursor: 'pointer',
                                color: '#003DA6', marginTop: 2,
                              }}>{t('messages_trade_view_all')}</button>
                              {isPending && (
                                <div style={{ display: 'flex', gap: 5, marginTop: 4 }}>
                                  {!isSender && (
                                    <>
                                      <button onClick={() => actOnOffer('accept')} style={{ flex: 1, background: '#003DA6', color: '#fff', border: 'none', borderRadius: 6, padding: '5px 0', fontWeight: 800, fontSize: 10, cursor: 'pointer' }}>{t('chat_accept')}</button>
                                      <button onClick={() => actOnOffer('refuse')} style={{ flex: 1, background: 'none', border: `1px solid ${border}`, borderRadius: 6, padding: '5px 0', fontWeight: 700, fontSize: 10, cursor: 'pointer', color: textMain }}>{t('chat_decline')}</button>
                                    </>
                                  )}
                                  {isSender && (
                                    <button onClick={() => actOnOffer('cancel')} style={{ background: 'none', border: `1px solid ${border}`, borderRadius: 6, padding: '5px 10px', fontWeight: 700, fontSize: 10, cursor: 'pointer', color: '#888' }}>{t('chat_cancel_offer')}</button>
                                  )}
                                </div>
                              )}
                            </>
                          ) : (
                            <div style={{ fontSize: 11, color: textMuted }}>{t('chat_loading')}</div>
                          )}
                          <div style={{ fontSize: 9, color: textMuted, marginTop: 5, textAlign: 'right' }}>{ts}</div>
                        </div>
                      </div>
                    )
                  }

                  return (
                    <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                      {isImageMsg(msg.contenu) ? (
                        <a href={imgUrlOf(msg.contenu)} target="_blank" rel="noopener noreferrer">
                          <img loading="lazy" src={imgUrlOf(msg.contenu)} alt="photo" style={{ maxWidth: 140, borderRadius: 10, display: 'block' }} />
                        </a>
                      ) : (
                        <div style={{
                          maxWidth: '75%', padding: '7px 11px', borderRadius: isMe ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
                          background: isMe ? '#003DA6' : (dark ? '#333' : '#f0f0f0'),
                          color: isMe ? 'white' : textMain, fontSize: 12, lineHeight: 1.4,
                        }}>{msg.contenu}</div>
                      )}
                      <span style={{ fontSize: 9, color: textMuted, marginTop: 2 }}>{ts}</span>
                    </div>
                  )
                })}
                <div ref={bottomRef} />
              </div>
              <div style={{ padding: 10, borderTop: `1px solid ${border}`, display: 'flex', gap: 8, alignItems: 'center' }}>
                <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={sendImages} />
                <button onClick={() => fileRef.current?.click()} disabled={uploadingImg}
                  title={t('chat_send_image_title')}
                  style={{ background: dark ? '#333' : '#f0f0f0', color: dark ? '#ddd' : '#555', border: 'none', borderRadius: 8, padding: '0 10px', height: 32, fontSize: 15, cursor: uploadingImg ? 'wait' : 'pointer', flexShrink: 0 }}>
                  {uploadingImg ? '…' : '📷'}
                </button>
                <input
                  value={newMsg}
                  onChange={e => setNewMsg(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  placeholder={t('chat_write_placeholder')}
                  style={{ flex: 1, fontSize: 12, padding: '8px 10px', borderRadius: 8, border: `1px solid ${border}`, background: dark ? '#2a2a2a' : 'white', color: textMain, outline: 'none' }}
                />
                <button onClick={sendMessage} style={{ background: '#003DA6', color: 'white', border: 'none', borderRadius: 8, padding: '0 12px', height: 32, fontWeight: 700, fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>➤</button>
              </div>
            </>
          )}
        </div>
      )}

      {expandedOffer && createPortal(
        <div onClick={() => setExpandedOffer(null)} className="modal-glass-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: bg, color: textMain, borderRadius: 18, padding: 20, width: '100%', maxWidth: 420, maxHeight: '85vh', overflowY: 'auto', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>{t('chat_trade_offer_label')}</h3>
              <ModalCloseButton onClick={() => setExpandedOffer(null)} dark={dark} />
            </div>
            {([
              { label: expandedOffer.sender_id === userId ? t('chat_you_offer') : t('chat_they_offer'), cards: expandedOffer.offered_cards, ownerId: expandedOffer.sender_id },
              { label: expandedOffer.sender_id === userId ? t('chat_you_request') : t('chat_they_request'), cards: expandedOffer.requested_cards, ownerId: expandedOffer.receiver_id },
            ] as const).map((section, si) => (
              <div key={si}>
                <div style={{ fontSize: 10, fontWeight: 800, color: textMuted, textTransform: 'uppercase', marginBottom: 8 }}>
                  {section.label} ({section.cards.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {section.cards.map((c: any, i: number) => {
                    const img = c.image_recto || c.card_image
                    const href = img ? `/galerie/${section.ownerId}?card=${encodeURIComponent(img)}` : null
                    return (
                      <a key={i} href={href || undefined} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', gap: 10, alignItems: 'center', textDecoration: 'none', color: textMain, background: dark ? '#2a2a2a' : '#f7f7f7', borderRadius: 10, padding: 8 }}>
                        <div style={{ width: 38, height: 52, background: '#0d1a30', borderRadius: 5, overflow: 'hidden', flexShrink: 0 }}>
                          {img && <img loading="lazy" src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom || '—'}</div>
                          <div style={{ fontSize: 10, color: textMuted }}>{[c.annee, c.marque].filter(Boolean).join(' · ')}</div>
                          {(c.rc || c.auto || c.patch) && <div style={{ display: 'flex', gap: 4, marginTop: 3 }}>
                            <CardTagBadges rc={c.rc} auto={c.auto} patch={c.patch} size="xs" />
                          </div>}
                        </div>
                      </a>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
