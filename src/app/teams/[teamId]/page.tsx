'use client'
import { toast } from '@/lib/toast'
import { useEffect, useState, useRef, use, useCallback } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { withTimeout } from '@/lib/withTimeout'
import { useLang, localeFor } from '@/lib/LangContext'
import { useTheme } from '@/lib/ThemeContext'
import LinkifiedText from '@/components/LinkifiedText'
import SkeletonBlock from '@/components/SkeletonBlock'
import EmptyState from '@/components/EmptyState'
import CardPicker from '@/components/CardPicker'
import OnlineIndicator from '@/components/OnlineIndicator'
import Breadcrumb from '@/components/Breadcrumb'
import { makeUseT } from '@/lib/i18nFeature'
import { currentLocale } from '@/lib/uiLocale'

const useT = makeUseT({
  sharedCard: ['🃏 Carte partagée', '🃏 Shared card', '🃏 Geteilte Karte', '🃏 Carta compartida', '🃏 Carta condivisa'],
  msgDeleted: ['Message supprimé', 'Message deleted', 'Nachricht gelöscht', 'Mensaje eliminado', 'Messaggio eliminato'],
  reply: ['Répondre', 'Reply', 'Antworten', 'Responder', 'Rispondi'],
  typingMany: ['sont en train d’écrire…', 'are typing…', 'schreiben…', 'están escribiendo…', 'stanno scrivendo…'],
  typingOne: ['est en train d’écrire…', 'is typing…', 'schreibt…', 'está escribiendo…', 'sta scrivendo…'],
})
type TFn = ReturnType<typeof useT>

const ACCENT = '#003DA6'
const EMOJIS = ['👍', '❤️', '🔥', '😂', '😮', '🏀', '💎', '🐐']

const DIR_BD = '1px solid rgba(120, 140, 200, 0.22)'

export default function TeamPage({ params }: { params: Promise<{ teamId: string }> }) {
  const T = useT()
  const { teamId } = use(params)
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t, lang } = useLang()
  const { dark } = useTheme()

  const [team, setTeam] = useState<any>(null)
  const [members, setMembers] = useState<any[]>([])
  const [membersStats, setMembersStats] = useState<any[]>([])
  const [messages, setMessages] = useState<any[]>([])
  const [msgReactions, setMsgReactions] = useState<Record<number, { emoji: string; count: number; mine: boolean; names: string[] }[]>>({})
  const [posts, setPosts] = useState<any[]>([])
  const [postReactions, setPostReactions] = useState<Record<number, { emoji: string; count: number; mine: boolean; names: string[] }[]>>({})
  const [candidatures, setCandidatures] = useState<any[]>([])
  const [galerieCards, setGalerieCards] = useState<any[]>([])
  const [currentUser, setCurrentUser] = useState<string | null>(null)
  const [isMember, setIsMember] = useState(false)
  const [isChef, setIsChef] = useState(false)
  // Distinct de isChef (fondateur OU admin) : seul le fondateur peut editer
  // la team cote base (policy RLS "Modifier sa team" -> auth.uid()=created_by
  // uniquement) -- le lien "Modifier" ne doit etre visible qu'a lui, sinon un
  // admin non-fondateur voit un lien qui echoue silencieusement.
  const [isFounder, setIsFounder] = useState(false)
  const [hasCandidature, setHasCandidature] = useState(false)
  const [hof, setHof] = useState<{ user_id: string; image: string; nom: string; annee: string | null; card_key: string | null }[]>([])
  const [showHofPicker, setShowHofPicker] = useState(false)
  const [hofError, setHofError] = useState('')
  const [activeTab, setActiveTab] = useState<'feed' | 'membres' | 'galerie' | 'hof' | 'chat' | 'candidatures'>('feed')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [leaveConfirm, setLeaveConfirm] = useState(false)
  const [leavePending, setLeavePending] = useState(false)
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [deletePostConfirm, setDeletePostConfirm] = useState<number | null>(null)
  const [excludeConfirm, setExcludeConfirm] = useState<string | null>(null)
  const [galerieLimit, setGalerieLimit] = useState(48)

  // Ouvre directement l'onglet candidatures quand on arrive depuis la notification
  // "nouvelle candidature" envoyée au chef — sinon le lien renvoie sur "feed" et la
  // demande reste aussi invisible qu'avant.
  useEffect(() => {
    if (searchParams.get('tab') === 'candidatures') setActiveTab('candidatures')
  }, [])

  const shareTeam = () => {
    const url = `${window.location.origin}/teams/${teamId}`
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const [randomBinderLoading, setRandomBinderLoading] = useState(false)
  const [randomCardLoading, setRandomCardLoading] = useState(false)

  const randomTeamBinder = async () => {
    if (randomBinderLoading || !members.length) return
    setRandomBinderLoading(true)
    try {
      const memberIds = members.map((m: any) => m.user_id)
      const { data } = await supabase
        .from('binders')
        .select('id, user_id')
        .in('user_id', memberIds)
        .neq('is_public', false)
        .gte('page_count', 1)
      if (!data?.length) { toast.error(t('teams_no_random_binder')); return }
      const pick = data[Math.floor(Math.random() * data.length)]
      router.push(`/galerie/${pick.user_id}?tab=library&binder=${pick.id}`)
    } finally {
      setRandomBinderLoading(false)
    }
  }

  const randomTeamCard = async () => {
    if (randomCardLoading || !members.length) return
    setRandomCardLoading(true)
    try {
      const res = await fetch(`/api/random-team-card?teamId=${teamId}`)
      if (!res.ok) { toast.error(t('teams_no_random_card')); return }
      const { userId, imageUrl } = await res.json()
      // random=1 + rerollTeam= (pas team=, deja pris par le filtre "equipe" de
      // la galerie) : signale a GalerieClient qu'on vient de ce flux, pour
      // afficher le bouton flottant "re-randomiser" (voir la meme route
      // /api/random-team-card reutilisee la-bas).
      router.push(`/galerie/${userId}?card=${encodeURIComponent(imageUrl)}&random=1&rerollTeam=${teamId}`)
    } finally {
      setRandomCardLoading(false)
    }
  }

  // Chat
  const [newMsg, setNewMsg] = useState('')
  const [showEmojiForMsg, setShowEmojiForMsg] = useState<number | null>(null)
  const [showCardPicker, setShowCardPicker] = useState(false)
  const [myCards, setMyCards] = useState<any[]>([])
  const [pendingCard, setPendingCard] = useState<any | null>(null)
  const [replyingTo, setReplyingTo] = useState<any | null>(null)
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({})
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const typingStopTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const lastTypingSentRef = useRef(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Posts
  const [newPost, setNewPost] = useState('')
  const [postCards, setPostCards] = useState<any[]>([])
  const [showPostCardPicker, setShowPostCardPicker] = useState(false)
  const [showEmojiForPost, setShowEmojiForPost] = useState<number | null>(null)
  const [comments, setComments] = useState<Record<number, any[]>>({})
  const [showComments, setShowComments] = useState<Record<number, boolean>>({})
  const [newComment, setNewComment] = useState<Record<number, string>>({})

  useEffect(() => { init() }, [teamId])
  useEffect(() => () => { if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current) }, [])
  // L'onglet Chat n'est monte que quand actif ({activeTab === 'chat' && ...}
  // plus bas) -- si les messages arrivent AVANT que l'utilisateur clique sur
  // l'onglet, cet effet se declenchait sur un ref encore null (no-op) et ne se
  // redeclenchait jamais au changement d'onglet (le tableau `messages` ne
  // change pas), laissant le chat fraichement monte scrolle tout en haut
  // (premiers messages) au lieu du bas. `activeTab` en dependance corrige ca ;
  // 'auto' au lieu de 'smooth' pour un positionnement initial instantane.
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'auto' }) }, [messages, activeTab])

  const init = async () => {
    // try/finally + withTimeout : voir withTimeout.ts -- evite que la page se
    // bloque sur son skeleton pour toujours en cas de rejet ou de requete qui
    // ne resout jamais.
    try {
      await withTimeout((async () => {
        const { data: { user } } = await supabase.auth.getUser()
        setCurrentUser(user?.id || null)

        const { data: teamData } = await supabase.from('teams').select('*').eq('id', parseInt(teamId)).single()
        if (!teamData) { router.push('/teams'); return }
        setTeam(teamData)

        const { data: m } = await supabase.from('team_members')
          .select('*, profiles(id, display_name, avatar_url, lien_csv, couleur_bordure, is_donor, last_seen)')
          .eq('team_id', parseInt(teamId))
        setMembers(m || [])

        const isMem = m?.some((x: any) => x.user_id === user?.id) || false
        setIsMember(isMem)
        const isFounder = user?.id === teamData.created_by
        const isAdmin = m?.some((x: any) => x.user_id === user?.id && (x.role === 'admin' || x.role === 'chef')) || false
        setIsChef(isFounder || isAdmin)
        setIsFounder(isFounder)

        loadMembersStats(m || [])
        loadPosts(user?.id || null)
        loadGalerie(m || [])

        if (isMem) {
          loadMessages(user?.id || null)
          if (user) loadMyCards(user.id)
        }

        if (isFounder || isAdmin) {
          const { data: cands } = await supabase.from('team_candidatures')
            .select('*, profiles(id, display_name, avatar_url, lien_csv)')
            .eq('team_id', parseInt(teamId)).eq('statut', 'en_attente')
          setCandidatures(cands || [])
        }

        if (user) {
          const { data: cand } = await supabase.from('team_candidatures')
            .select('id').eq('team_id', parseInt(teamId)).eq('user_id', user.id).single()
          setHasCandidature(!!cand)
        }
      })(), 8000, undefined)
    } finally {
      setLoading(false)
    }
  }

  const loadMessages = async (uid: string | null) => {
    const { data: msgs } = await supabase.from('team_messages')
      .select('*, profiles!team_messages_user_id_fkey(id, display_name, avatar_url, last_seen)')
      .eq('team_id', parseInt(teamId))
      .order('created_at', { ascending: true })
    setMessages(msgs || [])

    // Réactions
    if (msgs?.length) {
      const ids = msgs.map((m: any) => m.id)
      const { data: reacts } = await supabase.from('team_message_reactions')
        .select('*').in('message_id', ids)
      const names = await loadReactorNames(reacts || [])
      buildReactions(reacts || [], ids, uid, names, setMsgReactions)
    }
  }

  // Les tables de réactions n'ont pas de FK vers profiles → on résout les noms séparément
  const loadReactorNames = async (reacts: any[]): Promise<Record<string, string>> => {
    const userIds = [...new Set(reacts.map(r => r.user_id))]
    if (!userIds.length) return {}
    const { data: profs } = await supabase.from('profiles').select('id, display_name').in('id', userIds)
    return Object.fromEntries((profs || []).map((p: any) => [p.id, p.display_name || 'Quelqu\'un']))
  }

  const loadPosts = async (uid: string | null) => {
    const { data: ps } = await supabase.from('team_posts')
      .select('*')
      .eq('team_id', parseInt(teamId))
      .order('created_at', { ascending: false })
    if (!ps?.length) { setPosts([]); return }

    // Charger les profils des auteurs séparément
    const userIds = [...new Set(ps.map((p: any) => p.user_id))]
    const { data: profs } = await supabase.from('profiles')
      .select('id, display_name, avatar_url').in('id', userIds)
    const profMap = Object.fromEntries((profs || []).map((p: any) => [p.id, p]))
    const postsWithProfiles = ps.map((p: any) => ({ ...p, profiles: profMap[p.user_id] || null }))

    // Compter les commentaires
    const { data: counts } = await supabase.from('team_post_comments')
      .select('post_id').in('post_id', ps.map((p: any) => p.id))
    const countMap: Record<number, number> = {}
    for (const c of counts || []) countMap[c.post_id] = (countMap[c.post_id] || 0) + 1

    setPosts(postsWithProfiles.map((p: any) => ({ ...p, commentCount: countMap[p.id] || 0 })))

    const ids = ps.map((p: any) => p.id)
    const { data: reacts } = await supabase.from('team_post_reactions')
      .select('*').in('post_id', ids)
    const names = await loadReactorNames(reacts || [])
    buildPostReactions(reacts || [], ids, uid, names)
  }

  const loadGalerie = async (membersList: any[]) => {
    const memberIds = membersList.map((m: any) => m.user_id)
    if (!memberIds.length) return
    const { data } = await supabase.from('cartes_manuelles')
      .select('id, nom, annee, marque, image_recto, user_id, profiles(display_name, avatar_url)')
      .in('user_id', memberIds)
      .order('created_at', { ascending: false })
      .limit(200)
    const shuffled = (data || []).sort(() => Math.random() - 0.5)
    setGalerieCards(shuffled)
    setGalerieLimit(48)
    const { data: h } = await supabase.from('team_hof').select('user_id, image, nom, annee, card_key').eq('team_id', parseInt(teamId))
    setHof(h || [])
  }

  const loadMyCards = async (uid: string) => {
    const { data, error } = await supabase.from('cartes_manuelles')
      .select('id, nom, annee, marque, image_recto')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(100)
    setMyCards(data || [])
  }

  const loadMembersStats = async (membersList: any[]) => {
    if (!membersList.length) return
    const ids = membersList.map((m: any) => m.profiles?.id).filter(Boolean)
    if (!ids.length) return
    const { data: profiles } = await supabase.from('profiles')
      .select('id, stats_total, stats_rc, stats_auto, stats_num, stats_patch, display_name, avatar_url, couleur_bordure, is_donor')
      .in('id', ids)
    const statsMap = Object.fromEntries((profiles || []).map((p: any) => [p.id, p]))
    const result = membersList
      .map((m: any) => {
        const profile = m.profiles
        if (!profile) return null
        const p = statsMap[profile.id] || {}
        return { ...profile, stats: { total: p.stats_total || 0, rc: p.stats_rc || 0, auto: p.stats_auto || 0, num: p.stats_num || 0, patch: p.stats_patch || 0 } }
      })
      .filter(Boolean)
      .sort((a: any, b: any) => (b.stats?.total || 0) - (a.stats?.total || 0))
    setMembersStats(result)
  }

  function buildReactions(reacts: any[], ids: number[], uid: string | null, names: Record<string, string>, setter: any) {
    const map: Record<number, { emoji: string; count: number; mine: boolean; names: string[] }[]> = {}
    for (const id of ids) {
      const rForMsg = reacts.filter(r => r.message_id === id)
      const byEmoji: Record<string, { count: number; mine: boolean; names: string[] }> = {}
      for (const r of rForMsg) {
        if (!byEmoji[r.emoji]) byEmoji[r.emoji] = { count: 0, mine: false, names: [] }
        byEmoji[r.emoji].count++
        if (r.user_id === uid) byEmoji[r.emoji].mine = true
        byEmoji[r.emoji].names.push(names[r.user_id] || 'Quelqu\'un')
      }
      map[id] = Object.entries(byEmoji).map(([emoji, v]) => ({ emoji, ...v }))
    }
    setter(map)
  }

  function buildPostReactions(reacts: any[], ids: number[], uid: string | null, names: Record<string, string>) {
    const map: Record<number, { emoji: string; count: number; mine: boolean; names: string[] }[]> = {}
    for (const id of ids) {
      const rForPost = reacts.filter(r => r.post_id === id)
      const byEmoji: Record<string, { count: number; mine: boolean; names: string[] }> = {}
      for (const r of rForPost) {
        if (!byEmoji[r.emoji]) byEmoji[r.emoji] = { count: 0, mine: false, names: [] }
        byEmoji[r.emoji].count++
        if (r.user_id === uid) byEmoji[r.emoji].mine = true
        byEmoji[r.emoji].names.push(names[r.user_id] || 'Quelqu\'un')
      }
      map[id] = Object.entries(byEmoji).map(([emoji, v]) => ({ emoji, ...v }))
    }
    setPostReactions(map)
  }

  // Realtime chat
  useEffect(() => {
    if (!isMember) return
    const channel = supabase.channel(`team-chat-${teamId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'team_messages', filter: `team_id=eq.${teamId}` },
        async (payload) => {
          const { data } = await supabase.from('team_messages')
            .select('*, profiles!team_messages_user_id_fkey(id, display_name, avatar_url, last_seen)')
            .eq('id', payload.new.id).single()
          if (data) setMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data])
        })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [isMember, teamId])

  // Indicateur "en train d'écrire" -- meme principe que messages/page.tsx mais
  // en broadcast de groupe (canal partage par toute la team, pas une paire) :
  // chaque frappeur est garde individuellement avec son propre timeout pour
  // gerer plusieurs personnes qui écrivent en meme temps.
  useEffect(() => {
    setTypingUsers({})
    Object.values(typingStopTimers.current).forEach(clearTimeout)
    typingStopTimers.current = {}
    if (!isMember || !currentUser) { typingChannelRef.current = null; return }
    const channel = supabase.channel(`typing:team-${teamId}`)
      .on('broadcast', { event: 'typing' }, (payload: any) => {
        const { from, name } = payload.payload || {}
        if (!from || from === currentUser) return
        setTypingUsers(prev => ({ ...prev, [from]: name || 'Quelqu\'un' }))
        if (typingStopTimers.current[from]) clearTimeout(typingStopTimers.current[from])
        typingStopTimers.current[from] = setTimeout(() => {
          setTypingUsers(prev => { const next = { ...prev }; delete next[from]; return next })
        }, 2500)
      })
      .subscribe()
    typingChannelRef.current = channel
    return () => {
      supabase.removeChannel(channel)
      typingChannelRef.current = null
      Object.values(typingStopTimers.current).forEach(clearTimeout)
      typingStopTimers.current = {}
    }
  }, [isMember, currentUser, teamId])

  const notifyTeamTyping = () => {
    if (!currentUser || !typingChannelRef.current) return
    const now = Date.now()
    if (now - lastTypingSentRef.current < 2000) return
    lastTypingSentRef.current = now
    const myName = members.find((x: any) => x.user_id === currentUser)?.profiles?.display_name || 'Quelqu\'un'
    typingChannelRef.current.send({ type: 'broadcast', event: 'typing', payload: { from: currentUser, name: myName } })
  }

  const sendMessage = async () => {
    if ((!newMsg.trim() && !pendingCard) || !currentUser) return
    // Ajout optimiste local plutot que de dependre entierement du canal
    // realtime pour que l'expediteur voie son PROPRE message -- si le temps
    // reel a le moindre souci (config, latence, connexion), l'envoi paraissait
    // silencieusement ne "rien faire" pour la personne qui vient d'ecrire.
    // Garde anti-doublon (par id) des deux cotes au cas ou le canal renvoie
    // aussi cette meme ligne.
    const { data, error } = await supabase.from('team_messages').insert({
      team_id: parseInt(teamId),
      user_id: currentUser,
      contenu: newMsg.trim(),
      card_key: pendingCard?.card_key || null,
      card_user_id: pendingCard ? currentUser : null,
      reply_to_id: replyingTo?.id || null,
    }).select('*, profiles!team_messages_user_id_fkey(id, display_name, avatar_url)').single()
    if (error) { toast.error(t('teams_err_send')); return }
    if (data) setMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data])
    setNewMsg('')
    setPendingCard(null)
    setReplyingTo(null)
  }

  const toggleMsgReaction = async (msgId: number, emoji: string) => {
    if (!currentUser) return
    const existing = msgReactions[msgId]?.find(r => r.emoji === emoji && r.mine)
    if (existing) {
      const { error } = await supabase.from('team_message_reactions').delete()
        .eq('message_id', msgId).eq('user_id', currentUser).eq('emoji', emoji)
      if (error) { console.error('[toggleMsgReaction delete]', error); return }
    } else {
      // insert simple plutôt qu'upsert : évite de dépendre d'une contrainte
      // unique (message_id,user_id,emoji) qui peut ne pas exister en DB
      const { error } = await supabase.from('team_message_reactions').insert(
        { message_id: msgId, user_id: currentUser, emoji }
      )
      if (error && error.code !== '23505') { console.error('[toggleMsgReaction insert]', error); toast.error(t('teams_err_prefix') + error.message); return }
    }
    const myName = members.find((x: any) => x.user_id === currentUser)?.profiles?.display_name || 'Vous'
    setMsgReactions(prev => {
      const cur = prev[msgId] || []
      const updated = existing
        ? cur.map(r => r.emoji === emoji ? { ...r, count: r.count - 1, mine: false, names: r.names.filter(n => n !== myName) } : r).filter(r => r.count > 0)
        : cur.find(r => r.emoji === emoji)
          ? cur.map(r => r.emoji === emoji ? { ...r, count: r.count + 1, mine: true, names: [...r.names, myName] } : r)
          : [...cur, { emoji, count: 1, mine: true, names: [myName] }]
      return { ...prev, [msgId]: updated }
    })
    setShowEmojiForMsg(null)
  }

  const createPost = async () => {
    if ((!newPost.trim() && !postCards.length) || !currentUser) return
    const { error } = await supabase.from('team_posts').insert({
      team_id: parseInt(teamId),
      user_id: currentUser,
      content: newPost.trim() || null,
      card_ids: postCards.map(c => c.id),
    })
    if (error) { toast.error(t('teams_err_prefix') + error.message); return }
    setNewPost('')
    setPostCards([])
    loadPosts(currentUser)
  }

  const togglePostReaction = async (postId: number, emoji: string) => {
    if (!currentUser) return
    const existing = postReactions[postId]?.find(r => r.emoji === emoji && r.mine)
    if (existing) {
      const { error } = await supabase.from('team_post_reactions').delete()
        .eq('post_id', postId).eq('user_id', currentUser).eq('emoji', emoji)
      if (error) { console.error('[togglePostReaction delete]', error); return }
    } else {
      // insert simple plutôt qu'upsert : évite de dépendre d'une contrainte
      // unique (post_id,user_id,emoji) qui peut ne pas exister en DB
      const { error } = await supabase.from('team_post_reactions').insert(
        { post_id: postId, user_id: currentUser, emoji }
      )
      if (error && error.code !== '23505') { console.error('[togglePostReaction insert]', error); toast.error(t('teams_err_prefix') + error.message); return }
    }
    const myName = members.find((x: any) => x.user_id === currentUser)?.profiles?.display_name || 'Vous'
    setPostReactions(prev => {
      const cur = prev[postId] || []
      const updated = existing
        ? cur.map(r => r.emoji === emoji ? { ...r, count: r.count - 1, mine: false, names: r.names.filter(n => n !== myName) } : r).filter(r => r.count > 0)
        : cur.find(r => r.emoji === emoji)
          ? cur.map(r => r.emoji === emoji ? { ...r, count: r.count + 1, mine: true, names: [...r.names, myName] } : r)
          : [...cur, { emoji, count: 1, mine: true, names: [myName] }]
      return { ...prev, [postId]: updated }
    })
    setShowEmojiForPost(null)
  }

  const deletePost = async (postId: number) => {
    await supabase.from('team_posts').delete().eq('id', postId).eq('user_id', currentUser)
    setPosts(prev => prev.filter(p => p.id !== postId))
  }

  const enrichWithProfiles = async (rows: any[]) => {
    if (!rows.length) return rows
    const uids = [...new Set(rows.map(r => r.user_id))]
    const { data: profs } = await supabase.from('profiles').select('id, display_name, avatar_url').in('id', uids)
    const map = Object.fromEntries((profs || []).map(p => [p.id, p]))
    return rows.map(r => ({ ...r, profiles: map[r.user_id] || null }))
  }

  const loadComments = async (postId: number) => {
    const { data } = await supabase.from('team_post_comments')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
    const enriched = await enrichWithProfiles(data || [])
    setComments(prev => ({ ...prev, [postId]: enriched }))
    setShowComments(prev => ({ ...prev, [postId]: true }))
  }

  const addComment = async (postId: number) => {
    const content = newComment[postId]?.trim()
    if (!content || !currentUser) return
    const { data, error } = await supabase.from('team_post_comments').insert({
      post_id: postId, user_id: currentUser, content
    }).select('*').single()
    if (error) { console.error('[addComment]', error); toast.error(t('teams_err_comment')); return }
    if (data) {
      const [enriched] = await enrichWithProfiles([data])
      setComments(prev => ({ ...prev, [postId]: [...(prev[postId] || []), enriched] }))
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, commentCount: (p.commentCount || 0) + 1 } : p))
    }
    setNewComment(prev => ({ ...prev, [postId]: '' }))
  }

  const deleteComment = async (postId: number, commentId: number) => {
    await supabase.from('team_post_comments').delete().eq('id', commentId).eq('user_id', currentUser)
    setComments(prev => ({ ...prev, [postId]: (prev[postId] || []).filter(c => c.id !== commentId) }))
  }

  const postuler = async () => {
    if (!currentUser) { router.push('/connexion'); return }
    // Passe par le serveur (service role) : un candidat déjà refusé (ou parti après avoir
    // été accepté) laisse une ligne team_candidatures non "en_attente" en base, et sa
    // suppression exige un DELETE qu'aucune policy RLS n'autorise côté client (testé —
    // le DELETE réussit silencieusement sans rien supprimer, l'INSERT échoue ensuite).
    const { data: { session } } = await supabase.auth.getSession()
    const r = await fetch('/api/team-join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ teamId: parseInt(teamId) }),
    })
    if (r.ok) {
      setHasCandidature(true)
    } else {
      const { error } = await r.json().catch(() => ({ error: 'Erreur inconnue' }))
      toast.error(t('teams_err_prefix') + error)
    }
  }

  const accepterCandidature = async (cand: any) => {
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/team-accept', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
      body: JSON.stringify({ candidatureId: cand.id, teamId: parseInt(teamId), userId: cand.user_id, action: 'accept' }) })
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: 'Erreur inconnue' }))
      toast.error(t('teams_err_accept_prefix') + error)
      return
    }
    setCandidatures(prev => prev.filter(c => c.id !== cand.id))
    init()
  }

  const refuserCandidature = async (cand: any) => {
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/team-accept', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
      body: JSON.stringify({ candidatureId: cand.id, teamId: parseInt(teamId), userId: cand.user_id, action: 'refuse' }) })
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: 'Erreur inconnue' }))
      toast.error(t('teams_err_prefix') + error)
      return
    }
    setCandidatures(prev => prev.filter(c => c.id !== cand.id))
  }

  const totalStats = membersStats.reduce((acc, m) => ({
    total: acc.total + (m.stats?.total || 0), rc: acc.rc + (m.stats?.rc || 0),
    auto: acc.auto + (m.stats?.auto || 0), num: acc.num + (m.stats?.num || 0), patch: acc.patch + (m.stats?.patch || 0),
  }), { total: 0, rc: 0, auto: 0, num: 0, patch: 0 })

  const timeAgo = (d: string) => {
    const diff = Date.now() - new Date(d).getTime()
    const m = Math.floor(diff / 60000)
    if (m < 1) return t('teams_just_now')
    if (m < 60) return `${m}min`
    const h = Math.floor(m / 60)
    if (h < 24) return `${h}h`
    return `${Math.floor(h / 24)}j`
  }

  if (loading) return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 16px' }}>
      <SkeletonBlock style={{ height: 120, borderRadius: 16, marginBottom: 20 }} />
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {Array.from({ length: 3 }).map((_, i) => <SkeletonBlock key={i} style={{ height: 32, width: 90, borderRadius: 20 }} />)}
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <SkeletonBlock key={i} style={{ height: 80, borderRadius: 12, marginBottom: 14 }} />
      ))}
    </div>
  )

  const tabs = [
    { key: 'feed', label: '📰 Feed' },
    { key: 'membres', label: `👥 ${t('teams_members')} (${members.length})` },
    { key: 'galerie', label: '🖼️ Galerie' },
    { key: 'hof', label: '🏆 Hall of fame' },
    ...(isMember ? [{ key: 'chat', label: '💬 Chat' }] : []),
    ...(isChef ? [{ key: 'candidatures', label: `📋 Candidatures (${candidatures.length})` }] : []),
  ]

  return (
    <div style={{ maxWidth: 'var(--page-max, 1000px)', margin: '0 auto', padding: '24px 16px', fontFamily: 'Inter, sans-serif' }}
      onClick={() => { setShowEmojiForMsg(null); setShowEmojiForPost(null) }}>
      <style>{`
        .holo-name {
          background: linear-gradient(90deg,#ff0080,#ff8c00,#ffee00,#00e676,#00b0ff,#e040fb,#ff0080);
          background-size: 300% 100%;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: holo-text 10s linear infinite;
        }
        @keyframes holo-text {
          0%   { background-position: 0% 50%; }
          100% { background-position: 300% 50%; }
        }
        @media (max-width: 600px) {
          .holo-name { animation: none; background-position: 30% 50%; }
        }
        /* Sur mobile, la description (longueur variable, jusqu'a plusieurs lignes)
           et le bloc stats se chevauchaient quand ils se retrouvaient cote a cote
           sur la meme ligne flex -- chacun prend toute la largeur sur sa propre
           ligne plutot que de se disputer l'espace horizontal. */
        @media (max-width: 640px) {
          .team-header-row { align-items: flex-start !important; }
          .team-header-text { flex-basis: 100% !important; min-width: 100% !important; order: 1; }
          .team-header-stats { flex-basis: 100% !important; order: 2; }
          /* Les boutons (classeur/carte aléatoire, partager, rejoindre...) restaient
             sur une seule ligne non wrappée : au-dela de 3-4 boutons, les derniers
             (dont "Rejoindre") sortaient de l'ecran sur mobile, invisibles et
             inaccessibles. Prend toute la largeur et wrap sur plusieurs lignes. */
          .team-header-actions { flex-basis: 100% !important; order: 3; }
        }
      `}</style>

      <Breadcrumb items={[{ label: t('teams_title'), href: '/teams' }, { label: team.name }]} />

      {/* Header — meme traitement que le header de profil galerie : degrade
          d'accent en bas a droite, plutot qu'un aplat uni. */}
      <div className="da-profile da-grain da-team" style={{ ['--da-accent' as string]: ACCENT, position: 'relative', overflow: 'hidden', marginBottom: 20 }}>
        <div className="team-header-row header-row" style={{ position: 'relative', padding: 28, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          {team.avatar_url
            ? <img src={team.avatar_url} style={{ width: 70, height: 70, borderRadius: '50%', objectFit: 'cover', border: `3px solid ${ACCENT}`, flexShrink: 0 }} alt={team.name} />
            : <div style={{ width: 70, height: 70, borderRadius: '50%', background: ACCENT, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 900, color: 'white', flexShrink: 0 }}>{team.name.charAt(0).toUpperCase()}</div>
          }
          <div className="team-header-text" style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ fontWeight: 900, fontSize: 24, margin: 0 }}>{team.name}</h1>
              {isFounder && <Link href={`/teams/${teamId}/editer`} style={{ background: 'var(--bg3, #f0f0f0)', color: 'var(--text2, #444)', padding: '4px 12px', borderRadius: 6, fontWeight: 700, fontSize: 12, textDecoration: 'none' }}>{t('teams_modify')}</Link>}
            </div>
            {team.description && <p style={{ color: 'var(--text2, #666)', fontSize: 14, margin: '4px 0 0', wordBreak: 'break-word' }}>{team.description}</p>}
            <p style={{ color: 'var(--text3, #999)', fontSize: 12, margin: '4px 0 0' }}>{members.length} membre{members.length > 1 ? 's' : ''}</p>
          </div>
          <div className="header-stats-block" style={{ order: 2 }}>
            <div className="team-header-stats" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {[{ val: totalStats.total, label: 'Cartes' }, { val: totalStats.rc, label: 'RC' }, { val: totalStats.auto, label: 'Auto' }].map(s => (
                <div key={s.label} style={{ textAlign: 'center' }}>
                  <div className="da-num">{s.val}</div>
                  <div style={{ textTransform: 'uppercase', fontWeight: 700 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="team-header-actions" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button onClick={randomTeamBinder} disabled={randomBinderLoading} style={{ background: 'var(--bg3, #f0f0f0)', color: 'var(--text2, #555)', border: 'none', borderRadius: 8, padding: '8px 14px', fontWeight: 700, cursor: randomBinderLoading ? 'wait' : 'pointer', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              {randomBinderLoading ? '⏳' : '🎲'} {t('teams_random_binder')}
            </button>
            <button onClick={randomTeamCard} disabled={randomCardLoading} style={{ background: 'var(--bg3, #f0f0f0)', color: 'var(--text2, #555)', border: 'none', borderRadius: 8, padding: '8px 14px', fontWeight: 700, cursor: randomCardLoading ? 'wait' : 'pointer', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              {randomCardLoading ? '⏳' : '🃏'} {t('teams_random_card')}
            </button>
            <button onClick={shareTeam} style={{ background: copied ? '#e8f5e9' : 'var(--bg3, #f0f0f0)', color: copied ? '#2e7d32' : 'var(--text2, #555)', border: 'none', borderRadius: 8, padding: '8px 14px', fontWeight: 700, cursor: 'pointer', fontSize: 13, transition: 'all 0.2s', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              {copied ? <><span className="selection-check-pop">✓</span> {t('teams_copied')}</> : t('teams_share')}
            </button>
            {!isMember && !hasCandidature && currentUser && (
              <button onClick={postuler} className="team-join" style={{ background: ACCENT, color: 'white', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 700, cursor: 'pointer' }}>{t('teams_join')}</button>
            )}
            {hasCandidature && !isMember && <span style={{ background: '#fff3e0', color: '#e67e22', padding: '10px 16px', borderRadius: 8, fontWeight: 700, fontSize: 13 }}>⏳ En attente</span>}
            {isMember && <span style={{ color: '#fff', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>✓ Membre</span>}
            {isMember && !isChef && (
              leavePending ? (
                // Delai de grace avant l'action reelle (contrairement a avant, qui
                // supprimait immediatement) -- meme logique que l'undo de suppression
                // de carte dans la galerie, pour une action tout aussi difficile a
                // annuler une fois faite (il faut refaire une demande d'adhesion).
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#e74c3c', fontWeight: 700 }}>{t('teams_leave_confirm')}</span>
                  <button onClick={() => {
                    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current)
                    setLeavePending(false)
                  }} style={{ background: 'var(--bg3, #f0f0f0)', color: 'var(--text2, #333)', border: 'none', borderRadius: 6, padding: '5px 10px', fontWeight: 700, cursor: 'pointer', fontSize: 12 }}>Annuler</button>
                </div>
              ) : leaveConfirm ? (
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#e74c3c', fontWeight: 700 }}>{t('teams_leave_confirm')}</span>
                  <button onClick={() => {
                    setLeaveConfirm(false)
                    setLeavePending(true)
                    leaveTimerRef.current = setTimeout(async () => {
                      await supabase.from('team_members').delete().eq('team_id', parseInt(teamId)).eq('user_id', currentUser)
                      router.push('/teams')
                    }, 5000)
                  }} style={{ background: '#e74c3c', color: 'white', border: 'none', borderRadius: 6, padding: '5px 10px', fontWeight: 700, cursor: 'pointer', fontSize: 12 }}>Oui</button>
                  <button onClick={() => setLeaveConfirm(false)} style={{ background: 'var(--bg3, #f0f0f0)', color: 'var(--text2, #333)', border: 'none', borderRadius: 6, padding: '5px 10px', fontWeight: 700, cursor: 'pointer', fontSize: 12 }}>Non</button>
                </div>
              ) : (
                <button onClick={() => setLeaveConfirm(true)} style={{ background: '#fff5f5', color: '#e74c3c', border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>{t('teams_leave')}</button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Onglets */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, flexWrap: 'wrap' }}>
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key as any)} style={{
            padding: '10px 18px', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13,
            background: activeTab === tab.key ? ACCENT : 'var(--bg3, #f0f0f0)',
            color: activeTab === tab.key ? 'white' : 'var(--text2, #333)',
          }}>{tab.label}</button>
        ))}
      </div>

      {/* ── FEED ── */}
      {activeTab === 'feed' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Créer un post */}
          {isMember && (
            <div style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 16, padding: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
              <textarea value={newPost} onChange={e => setNewPost(e.target.value)}
                placeholder="Partagez quelque chose avec votre team..."
                style={{ width: '100%', border: '1.5px solid var(--border, #e0e0e0)', borderRadius: 10, padding: '12px 14px', fontSize: 14, resize: 'none', outline: 'none', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box', minHeight: 80 }} />
              {postCards.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '8px 0' }}>
                  {postCards.map(c => (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', background: dark ? '#1a2233' : '#f5f8ff', borderRadius: 8 }}>
                      {c.image_recto && <img loading="lazy" src={c.image_recto} style={{ height: 40, borderRadius: 4, objectFit: 'cover' }} alt="" />}
                      <span style={{ fontSize: 12, fontWeight: 700, maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom}</span>
                      <button onClick={() => setPostCards(prev => prev.filter(x => x.id !== c.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e74c3c', fontWeight: 700, fontSize: 14, padding: 0 }}>✕</button>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 10, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {EMOJIS.map(e => (
                    <button key={e} onClick={() => setNewPost(p => p + e)}
                      style={{ fontSize: 18, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 3px', borderRadius: 6 }}
                      onMouseEnter={ev => (ev.currentTarget as HTMLButtonElement).style.background = 'var(--bg3, #f0f0f0)'}
                      onMouseLeave={ev => (ev.currentTarget as HTMLButtonElement).style.background = 'none'}>{e}</button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={e => { e.stopPropagation(); setShowPostCardPicker(v => !v) }}
                    style={{ background: '#f0f4ff', color: ACCENT, border: 'none', borderRadius: 8, padding: '8px 14px', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>
                    🃏 Carte
                  </button>
                  <button onClick={createPost}
                    style={{ background: ACCENT, color: 'white', border: 'none', borderRadius: 8, padding: '8px 20px', fontWeight: 700, cursor: 'pointer' }}>
                    Publier
                  </button>
                </div>
              </div>
              {showPostCardPicker && (
                <div onClick={e => e.stopPropagation()} style={{ marginTop: 10, maxHeight: 200, overflowY: 'auto' }}>
                  {myCards.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text3, #bbb)', padding: 20, fontSize: 13 }}>{t('teams_no_cards_found')}</p>}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: 6 }}>
                  {myCards.map(c => (
                    <div key={c.id} onClick={() => { setPostCards(prev => prev.find(x => x.id === c.id) ? prev : [...prev, c]); setShowPostCardPicker(false) }}
                      style={{ cursor: 'pointer', borderRadius: 6, overflow: 'hidden', border: '2px solid transparent', transition: 'border-color 0.15s', background: 'var(--bg3, #f0f0f0)', aspectRatio: '2.5/3.5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.borderColor = ACCENT}
                      onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.borderColor = 'transparent'}>
                      {c.image_recto
                        ? <img loading="lazy" src={c.image_recto} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={c.nom} />
                        : <span style={{ fontSize: 10, color: 'var(--text3, #999)', textAlign: 'center', padding: 4 }}>{c.nom}</span>}
                    </div>
                  ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Liste des posts */}
          {posts.length === 0 && <EmptyState icon="📰" title="Aucun post pour l'instant." />}
          {posts.map(post => (
            <div key={post.id} style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 16, padding: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <img loading="lazy" src={post.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.profiles?.display_name || 'U')}&background=003DA6&color=fff`}
                  style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover' }} alt="" />
                <div style={{ flex: 1 }}>
                  <Link href={`/galerie/${post.user_id}`} style={{ fontWeight: 800, color: 'var(--text, #111)', textDecoration: 'none', fontSize: 14 }}>{post.profiles?.display_name || 'Membre'}</Link>
                  <div style={{ fontSize: 11, color: 'var(--text3, #bbb)' }}>{timeAgo(post.created_at)}</div>
                </div>
                {post.user_id === currentUser && (
                  deletePostConfirm === post.id ? (
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <button onClick={() => { deletePost(post.id); setDeletePostConfirm(null) }} style={{ background: '#e74c3c', color: 'white', border: 'none', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>Oui</button>
                      <button onClick={() => setDeletePostConfirm(null)} style={{ background: 'var(--bg3, #f0f0f0)', color: 'var(--text2, #333)', border: 'none', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontSize: 11 }}>Non</button>
                    </div>
                  ) : (
                    <button onClick={() => setDeletePostConfirm(post.id)} aria-label="Supprimer la publication" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e74c3c', fontSize: 16, padding: 4 }}>🗑️</button>
                  )
                )}
              </div>
              {/* Contenu */}
              {post.content && <p style={{ fontSize: 15, color: 'var(--text, #222)', margin: '0 0 12px', lineHeight: 1.6 }}><LinkifiedText text={post.content} /></p>}
              {post.card_ids?.length > 0 && <PostCardsPreview cardIds={post.card_ids} userId={post.user_id} />}
              {post.card_key && post.card_user_id && !post.card_ids?.length && <CardPreview cardKey={post.card_key} userId={post.card_user_id} />}
              {/* Réactions */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
                {(postReactions[post.id] || []).map(r => (
                  <button key={r.emoji} onClick={e => { e.stopPropagation(); togglePostReaction(post.id, r.emoji) }}
                    title={r.names.join(', ')}
                    style={{ padding: '4px 10px', borderRadius: 20, border: `1.5px solid ${r.mine ? ACCENT : 'var(--border, #e0e0e0)'}`, background: r.mine ? '#f0f4ff' : 'var(--card-bg, #fff)', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: r.mine ? ACCENT : 'var(--text2, #333)' }}>
                    {r.emoji} {r.count}
                  </button>
                ))}
                {isMember && (
                  <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
                    <button onClick={() => setShowEmojiForPost(showEmojiForPost === post.id ? null : post.id)}
                      style={{ padding: '4px 10px', borderRadius: 20, border: '1.5px solid var(--border, #e0e0e0)', background: 'var(--card-bg, #fff)', cursor: 'pointer', fontSize: 13, color: 'var(--text3, #999)' }}>
                      + 😊
                    </button>
                    {showEmojiForPost === post.id && (
                      <div style={{ position: 'absolute', bottom: 36, left: 0, background: 'var(--card-bg, #fff)', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.15)', padding: 8, display: 'flex', gap: 4, zIndex: 100 }}>
                        {EMOJIS.map(e => (
                          <button key={e} onClick={() => togglePostReaction(post.id, e)}
                            style={{ fontSize: 20, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px', borderRadius: 6 }}
                            onMouseEnter={ev => (ev.currentTarget as HTMLButtonElement).style.background = 'var(--bg3, #f0f0f0)'}
                            onMouseLeave={ev => (ev.currentTarget as HTMLButtonElement).style.background = 'none'}>{e}</button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {/* Bouton commentaires */}
                <button onClick={() => showComments[post.id] ? setShowComments(p => ({ ...p, [post.id]: false })) : loadComments(post.id)}
                  style={{ marginLeft: 'auto', padding: '4px 10px', borderRadius: 20, border: '1.5px solid var(--border, #e0e0e0)', background: 'var(--card-bg, #fff)', cursor: 'pointer', fontSize: 12, color: 'var(--text2, #666)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  💬 {post.commentCount ?? 0}
                </button>
              </div>
              {/* Section commentaires */}
              {showComments[post.id] && (
                <div style={{ marginTop: 16, borderTop: '1px solid var(--border, #f0f0f0)', paddingTop: 16 }}>
                  {(comments[post.id] || []).map(c => (
                    <div key={c.id} style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'flex-start' }}>
                      <img loading="lazy" src={c.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.profiles?.display_name || 'U')}&background=003DA6&color=fff`}
                        style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} alt="" />
                      <div style={{ flex: 1, background: dark ? '#1a2233' : '#f5f7ff', borderRadius: 10, padding: '8px 12px' }}>
                        <span style={{ fontWeight: 800, fontSize: 12, color: ACCENT }}>{c.profiles?.display_name || 'Membre'}</span>
                        <span style={{ fontSize: 11, color: 'var(--text3, #bbb)', marginLeft: 8 }}>{timeAgo(c.created_at)}</span>
                        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text, #222)' }}>{c.content}</p>
                      </div>
                      {c.user_id === currentUser && (
                        <button onClick={() => deleteComment(post.id, c.id)} aria-label="Supprimer le commentaire" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ccc', fontSize: 12, padding: 2, flexShrink: 0 }}>✕</button>
                      )}
                    </div>
                  ))}
                  {isMember && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <input value={newComment[post.id] || ''} onChange={e => setNewComment(p => ({ ...p, [post.id]: e.target.value }))}
                        onKeyDown={e => e.key === 'Enter' && addComment(post.id)}
                        placeholder="Ajouter un commentaire..."
                        style={{ flex: 1, border: '1.5px solid var(--border, #e0e0e0)', borderRadius: 20, padding: '8px 14px', fontSize: 13, outline: 'none', fontFamily: 'Inter, sans-serif' }} />
                      <button onClick={() => addComment(post.id)}
                        style={{ background: ACCENT, color: 'white', border: 'none', borderRadius: 20, padding: '8px 16px', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>
                        Envoyer
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── MEMBRES ── */}
      {activeTab === 'membres' && (
        <div style={{ background: 'transparent', borderRadius: 0, overflow: 'hidden', border: `1px solid ${dark ? 'rgba(255,255,255,0.28)' : '#06122e'}` }}>
          {/* overflowX:auto sur ce wrapper interne — le tableau (9 colonnes) dépasse
              largement un écran mobile ; avant, l'overflow:hidden du conteneur externe
              rognait les colonnes de droite (RC/Auto/Patch/Num/Actions) au lieu de
              permettre le scroll horizontal. */}
          <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
            <thead><tr>
              {['#', t('teams_collector'), t('teams_role'), 'Cartes', 'RC', 'Auto', 'Patch', 'Num', ...(isChef ? ['Actions'] : [])].map(h => (
                <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: dark ? '#fff' : '#06122e', borderBottom: `2px solid ${dark ? '#fff' : '#06122e'}`, background: 'transparent' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {membersStats.map((m, i) => {
                const memberData = members.find((x: any) => x.user_id === m.id)
                const role = m.id === team.created_by ? 'chef' : (memberData?.role || 'member')
                return (
                  <tr key={m.id} className={m.is_donor ? 'dir-row dir-donor' : 'dir-row'}>
                    <td style={{ padding: '12px 16px', borderBottom: DIR_BD, width: 52 }}>
                      <span className="da-display" style={{ fontSize: 28, lineHeight: 1, color: i === 0 ? '#ffd54a' : i === 1 ? '#c9d1e0' : i === 2 ? '#e0925a' : (dark ? 'rgba(255,255,255,0.4)' : 'rgba(6,18,46,0.4)') }}>{i + 1}</span>
                    </td>
                    <td style={{ padding: '12px 16px', borderBottom: DIR_BD }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ position: 'relative', flexShrink: 0 }}>
                          <img loading="lazy" src={m.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(m.display_name || 'U')}&background=003DA6&color=fff`}
                            style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${m.couleur_bordure || ACCENT}` }} alt="" />
                          <span style={{ position: 'absolute', bottom: -1, right: -1 }}><OnlineIndicator lastSeen={m.last_seen} size={11} /></span>
                        </div>
                        <Link href={`/galerie/${m.id}`} className={m.is_donor ? 'da-display dir-name holo-name' : 'da-display dir-name'} style={{ fontSize: 28, lineHeight: 1, color: m.is_donor ? undefined : (dark ? '#fff' : '#06122e'), textDecoration: 'none', overflowWrap: 'anywhere' }}>{m.display_name}</Link>
                        {m.is_donor && <span title="Donateur Ko-fi" style={{ fontSize: 16, lineHeight: 1, color: '#ffd54a' }}>☕</span>}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', borderBottom: DIR_BD }}>
                      {role === 'chef' && <span className="dir-sq" style={{ color: '#ffd54a' }}>👑 Chef</span>}
                      {role === 'admin' && <span className="dir-sq" style={{ color: dark ? '#4cd37b' : '#1f8a45' }}>⭐ Admin</span>}
                      {role === 'member' && <span className="dir-sq" style={{ color: dark ? 'rgba(255,255,255,0.55)' : 'rgba(6,18,46,0.55)' }}>Membre</span>}
                    </td>
                    {[m.stats?.total, m.stats?.rc, m.stats?.auto, m.stats?.patch, m.stats?.num].map((val, vi) => (
                      <td key={vi} style={{ padding: '12px 16px', borderBottom: DIR_BD }}>
                        <span className="da-display dir-num" style={{ fontSize: 28, lineHeight: 1, color: vi === 0 ? (dark ? '#fff' : '#06122e') : (dark ? ['', '#F97316', '#3B82F6', '#EF4444', '#A855F7'] : ['', '#ea580c', '#2563eb', '#dc2626', '#9333ea'])[vi] }}>{(val || 0).toLocaleString(currentLocale())}</span>
                      </td>
                    ))}
                    {isChef && (
                      <td style={{ padding: '12px 16px', borderBottom: DIR_BD }}>
                        {role !== 'chef' && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={async () => {
                              const newRole = role === 'admin' ? 'member' : 'admin'
                              await supabase.from('team_members').update({ role: newRole }).eq('team_id', parseInt(teamId)).eq('user_id', m.id)
                              init()
                            }} className="dir-act" style={{ color: role === 'admin' ? '#ff8a8d' : (dark ? '#4cd37b' : '#1f8a45'), padding: '5px 10px', fontSize: 10 }}>
                              {role === 'admin' ? t('teams_demote') : t('teams_promote')}
                            </button>
                            {excludeConfirm === m.id ? (
                              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                                <button onClick={async () => {
                                  await supabase.from('team_members').delete().eq('team_id', parseInt(teamId)).eq('user_id', m.id)
                                  setExcludeConfirm(null)
                                  init()
                                }} className="dir-act" style={{ color: '#ff8a8d', padding: '4px 8px', fontSize: 10 }}>Oui</button>
                                <button onClick={() => setExcludeConfirm(null)} className="dir-act" style={{ color: dark ? '#fff' : '#06122e', padding: '4px 8px', fontSize: 10 }}>Non</button>
                              </div>
                            ) : (
                              <button onClick={() => setExcludeConfirm(m.id)} className="dir-act" style={{ color: '#ff8a8d', padding: '5px 10px', fontSize: 10 }} title={`${t('teams_exclude_aria')} ${m.display_name}`}>🚫</button>
                            )}
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* ── GALERIE COMMUNE ── */}
      {activeTab === 'galerie' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
            {galerieCards.length === 0 && <p style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--text3, #bbb)', padding: 60 }}>{t('teams_no_cards_found')}</p>}
            {galerieCards.slice(0, galerieLimit).map(card => (
              <Link key={card.id} href={`/galerie/${card.user_id}`} style={{ textDecoration: 'none' }}>
                <div style={{ borderRadius: 10, overflow: 'hidden', background: 'var(--card-bg, #fff)', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', transition: 'transform 0.15s, box-shadow 0.15s' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 6px 20px rgba(0,0,0,0.14)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = 'none'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)' }}>
                  {card.image_recto
                    ? <img loading="lazy" src={card.image_recto} style={{ width: '100%', aspectRatio: '2.5/3.5', objectFit: 'cover', display: 'block' }} alt={card.nom} />
                    : <div style={{ width: '100%', aspectRatio: '2.5/3.5', background: 'linear-gradient(135deg, #f0f4ff, #e8eef8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: ACCENT, textAlign: 'center' }}>{card.nom}</span>
                      </div>
                  }
                  <div style={{ padding: '6px 8px' }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text, #111)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.nom}</div>
                    <div style={{ fontSize: 10, color: 'var(--text3, #999)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <img loading="lazy" src={card.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(card.profiles?.display_name || 'U')}&background=003DA6&color=fff&size=20`}
                        style={{ width: 14, height: 14, borderRadius: '50%' }} alt="" />
                      {card.profiles?.display_name}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {galerieLimit < galerieCards.length && (
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <button onClick={() => setGalerieLimit(l => l + 48)} style={{ background: ACCENT, color: 'white', border: 'none', borderRadius: 20, padding: '10px 24px', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>
                {t('teams_load_more')} ({galerieCards.length - galerieLimit} {t('teams_remaining')})
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── HALL OF FAME : une place par membre ── */}
      {activeTab === 'hof' && (
        <div className="hof">
          <div className="hof-eyebrow">Hall of fame</div>
          <p className="hof-help">Chaque membre a une place et y expose la carte de sa collection dont il est le plus fier.</p>
          {hofError && <p className="hof-err">{hofError}</p>}
          <div className="hof-wall">
            {members.map((m: any) => {
              const e = hof.find(x => x.user_id === m.user_id)
              const mine = m.user_id === currentUser
              const who = m.profiles?.display_name || '—'
              return (
                <div key={m.user_id} className="hof-slot">
                  {e ? (
                    <Link href={`/galerie/${m.user_id}`} className="hof-item">
                      <img loading="lazy" src={e.image} alt={e.nom} />
                    </Link>
                  ) : (
                    <div className={'hof-empty' + (mine ? ' mine' : '')} onClick={mine ? () => setShowHofPicker(true) : undefined}>{mine ? '+ Choisir ma carte' : 'Place libre'}</div>
                  )}
                  <span className="hof-who">{who}</span>
                  {e && <span className="hof-nom">{[e.annee, e.nom].filter(Boolean).join(' · ')}</span>}
                  {mine && e && (
                    <span className="hof-actions">
                      <button type="button" onClick={() => setShowHofPicker(true)}>Changer</button>
                      <button type="button" onClick={async () => {
                        const { error } = await supabase.from('team_hof').delete().eq('team_id', parseInt(teamId)).eq('user_id', m.user_id)
                        if (error) setHofError('Impossible de retirer la carte.')
                        else setHof(prev => prev.filter(x => x.user_id !== m.user_id))
                      }}>Retirer</button>
                    </span>
                  )}
                </div>
              )
            })}
          </div>
          {showHofPicker && currentUser && (
            <CardPicker
              userId={currentUser}
              onClose={() => setShowHofPicker(false)}
              onSelect={async card => {
                setShowHofPicker(false)
                setHofError('')
                const row = { team_id: parseInt(teamId), user_id: currentUser, card_key: card.key, image: card.img, nom: card.nom, annee: card.year || null }
                const { error } = await supabase.from('team_hof').upsert(row, { onConflict: 'team_id,user_id' })
                if (error) setHofError(isMember ? 'Enregistrement impossible pour le moment.' : 'Rejoins la team pour avoir une place.')
                else setHof(prev => [...prev.filter(x => x.user_id !== currentUser), { user_id: currentUser, image: card.img, nom: card.nom, annee: card.year || null, card_key: card.key }])
              }}
            />
          )}
        </div>
      )}

      {/* ── CHAT ── */}
      {activeTab === 'chat' && isMember && (
        <div style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 16, boxShadow: '0 4px 20px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', height: 560 }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border, #f0f0f0)', fontWeight: 800, fontSize: 15 }}>💬 Chat en direct</div>
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text3, #bbb)', marginTop: 40 }}>{t('teams_no_message')}</p>}
            {messages.map(msg => {
              const isMe = msg.user_id === currentUser
              const repliedMsg = msg.reply_to_id ? messages.find(m => m.id === msg.reply_to_id) : null
              return (
                <div key={msg.id} id={`team-msg-${msg.id}`} style={{ display: 'flex', gap: 8, flexDirection: isMe ? 'row-reverse' : 'row', alignItems: 'flex-end' }}>
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <img loading="lazy" src={msg.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(msg.profiles?.display_name || 'U')}&background=003DA6&color=fff`}
                      style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} alt="" />
                    <span style={{ position: 'absolute', bottom: -1, right: -1 }}><OnlineIndicator lastSeen={msg.profiles?.last_seen} size={9} /></span>
                  </div>
                  <div style={{ maxWidth: '72%' }}>
                    {!isMe && <p style={{ fontSize: 11, color: 'var(--text3, #999)', margin: '0 0 3px', fontWeight: 700 }}>{msg.profiles?.display_name}</p>}
                    {msg.reply_to_id && (
                      <div onClick={() => document.getElementById(`team-msg-${msg.reply_to_id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                        style={{ borderLeft: `3px solid ${ACCENT}`, background: 'var(--bg3, #f5f5f5)', borderRadius: '6px 6px 0 0', padding: '4px 10px', marginBottom: -4, cursor: 'pointer', opacity: 0.85 }}>
                        <p style={{ fontSize: 10, fontWeight: 700, color: ACCENT, margin: 0 }}>↩ {repliedMsg?.profiles?.display_name || '...'}</p>
                        <p style={{ fontSize: 11, color: 'var(--text3, #999)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {repliedMsg ? (repliedMsg.contenu || T('sharedCard')) : T('msgDeleted')}
                        </p>
                      </div>
                    )}
                    <div style={{ background: isMe ? ACCENT : 'var(--bg3, #f0f0f0)', color: isMe ? 'white' : 'var(--text, #121212)', padding: '10px 14px', borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px', fontSize: 14, lineHeight: 1.5 }}>
                      {msg.contenu && <LinkifiedText text={msg.contenu} />}
                      {msg.card_key && msg.card_user_id && <CardPreview cardKey={msg.card_key} userId={msg.card_user_id} compact />}
                    </div>
                    {/* Réactions sur messages */}
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4, justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                      {(msgReactions[msg.id] || []).map(r => (
                        <button key={r.emoji} onClick={e => { e.stopPropagation(); toggleMsgReaction(msg.id, r.emoji) }}
                          title={r.names.join(', ')}
                          style={{ padding: '2px 8px', borderRadius: 12, border: `1.5px solid ${r.mine ? ACCENT : 'var(--border, #e0e0e0)'}`, background: r.mine ? '#f0f4ff' : 'var(--card-bg, #fff)', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
                          {r.emoji} {r.count}
                        </button>
                      ))}
                      <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
                        <button onClick={() => setShowEmojiForMsg(showEmojiForMsg === msg.id ? null : msg.id)}
                          style={{ padding: '2px 6px', borderRadius: 12, border: '1.5px solid var(--border, #e0e0e0)', background: 'var(--card-bg, #fff)', cursor: 'pointer', fontSize: 11, color: 'var(--text3, #bbb)' }}>+</button>
                        {showEmojiForMsg === msg.id && (
                          <div style={{ position: 'absolute', bottom: 28, left: isMe ? 'auto' : 0, right: isMe ? 0 : 'auto', background: 'var(--card-bg, #fff)', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.15)', padding: 6, display: 'flex', gap: 2, zIndex: 100 }}>
                            {EMOJIS.map(e => (
                              <button key={e} onClick={() => toggleMsgReaction(msg.id, e)}
                                style={{ fontSize: 18, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 3px', borderRadius: 4 }}
                                onMouseEnter={ev => (ev.currentTarget as HTMLButtonElement).style.background = 'var(--bg3, #f0f0f0)'}
                                onMouseLeave={ev => (ev.currentTarget as HTMLButtonElement).style.background = 'none'}>{e}</button>
                            ))}
                          </div>
                        )}
                      </div>
                      <button onClick={e => { e.stopPropagation(); setReplyingTo(msg) }}
                        style={{ padding: '2px 6px', borderRadius: 12, border: '1.5px solid var(--border, #e0e0e0)', background: 'var(--card-bg, #fff)', cursor: 'pointer', fontSize: 11, color: 'var(--text3, #bbb)' }}
                        title={T('reply')}>↩</button>
                    </div>
                    <p style={{ fontSize: 10, color: 'var(--text3, #bbb)', margin: '2px 0 0', textAlign: isMe ? 'right' : 'left' }}>
                      {new Date(msg.created_at).toLocaleTimeString(localeFor(lang), { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              )
            })}
            <div ref={messagesEndRef} />
          </div>
          {Object.keys(typingUsers).length > 0 && (
            <p style={{ padding: '2px 20px', margin: 0, fontSize: 11, fontStyle: 'italic', color: 'var(--text3, #999)' }}>
              {Object.values(typingUsers).join(', ')} {Object.keys(typingUsers).length > 1 ? T('typingMany') : T('typingOne')}
            </p>
          )}
          {/* Réponse en cours */}
          {replyingTo && (
            <div style={{ padding: '6px 16px', background: dark ? '#1a2233' : '#f5f8ff', display: 'flex', alignItems: 'center', gap: 8, borderTop: dark ? '1px solid #2a3548' : '1px solid #e8eef8' }}>
              <span style={{ fontSize: 12, color: ACCENT, flexShrink: 0 }}>↩</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: ACCENT, margin: 0 }}>{replyingTo.profiles?.display_name}</p>
                <p style={{ fontSize: 12, color: 'var(--text3, #999)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {replyingTo.contenu || T('sharedCard')}
                </p>
              </div>
              <button onClick={() => setReplyingTo(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e74c3c', fontWeight: 700 }}>✕</button>
            </div>
          )}
          {/* Carte en attente */}
          {pendingCard && (
            <div style={{ padding: '6px 16px', background: dark ? '#1a2233' : '#f5f8ff', display: 'flex', alignItems: 'center', gap: 8, borderTop: dark ? '1px solid #2a3548' : '1px solid #e8eef8' }}>
              {pendingCard.image_recto && <img loading="lazy" src={pendingCard.image_recto} style={{ height: 40, borderRadius: 4 }} alt="" />}
              <span style={{ fontSize: 13, fontWeight: 700, flex: 1 }}>{pendingCard.nom}</span>
              <button onClick={() => setPendingCard(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e74c3c', fontWeight: 700 }}>✕</button>
            </div>
          )}
          {/* Card picker -- remplace l'ancienne grille inline (limitee aux 100
              dernieres cartes manuelles, pas de cartes CSV, pas de recherche)
              par le selecteur partage du site (recherche/filtres, CSV incluses). */}
          {showCardPicker && currentUser && (
            <CardPicker
              userId={currentUser}
              onSelect={card => {
                // card.key est la convention deja utilisee partout ailleurs
                // (id_manuelle||f) pour ce que CardPreview doit chercher --
                // l'ancien code posait pendingCard=c (la ligne brute
                // cartes_manuelles, sans champ card_key du tout), donc
                // card_key etait toujours null a l'envoi et la carte
                // disparaissait silencieusement du message.
                setPendingCard({ card_key: card.key, image_recto: card.img, nom: card.nom })
                setShowCardPicker(false)
              }}
              onClose={() => setShowCardPicker(false)}
            />
          )}
          <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border, #f0f0f0)', display: 'flex', gap: 8, alignItems: 'center' }}>
            <button onClick={() => setShowCardPicker(!showCardPicker)}
              style={{ background: '#f0f4ff', color: ACCENT, border: 'none', borderRadius: 8, padding: '10px 12px', fontWeight: 700, cursor: 'pointer', fontSize: 18, flexShrink: 0 }}>🃏</button>
            <input value={newMsg} onChange={e => { setNewMsg(e.target.value); notifyTeamTyping() }}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              onFocus={e => {
                // Le bloc chat a une hauteur fixe (560px) dans le flux normal de
                // la page -- l'ouverture du clavier (mobile/app) reduit la zone
                // visible sans que rien ne recadre la vue, laissant l'input hors
                // champ tant qu'on ne scrolle pas la page a la main. Le delai
                // laisse le temps a l'animation du clavier de se terminer avant
                // de calculer la position a atteindre.
                const el = e.currentTarget
                setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)
              }}
              placeholder="Votre message..." style={{ flex: 1, padding: '10px 14px', border: '1.5px solid var(--border, #e0e0e0)', borderRadius: 8, fontSize: 14, outline: 'none' }} />
            <button onClick={sendMessage} style={{ background: ACCENT, color: 'white', border: 'none', borderRadius: 8, padding: '10px 18px', fontWeight: 700, cursor: 'pointer' }}>{t('teams_send')}</button>
          </div>
        </div>
      )}

      {/* ── CANDIDATURES ── */}
      {activeTab === 'candidatures' && isChef && (
        <div style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 16, boxShadow: '0 4px 20px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border, #f0f0f0)', fontWeight: 800 }}>📋 Candidatures en attente</div>
          {candidatures.length === 0
            ? <p style={{ textAlign: 'center', padding: 40, color: 'var(--text3, #bbb)' }}>{t('teams_no_candidatures')}</p>
            : candidatures.map(cand => (
              <div key={cand.id} style={{ padding: '16px 20px', borderBottom: '1px solid var(--border, #f5f5f5)', display: 'flex', alignItems: 'center', gap: 16 }}>
                <img loading="lazy" src={cand.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(cand.profiles?.display_name || 'U')}&background=003DA6&color=fff`}
                  style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} alt="" />
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 800, margin: 0 }}>{cand.profiles?.display_name}</p>
                  <p style={{ fontSize: 12, color: 'var(--text3, #999)', margin: '2px 0 0' }}>
                    {new Date(cand.created_at).toLocaleDateString(localeFor(lang))}
                    {cand.profiles?.id && <Link href={`/galerie/${cand.profiles.id}`} style={{ color: ACCENT, marginLeft: 10, fontWeight: 700, textDecoration: 'none' }}>Voir sa galerie →</Link>}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => accepterCandidature(cand)} style={{ background: '#e8f5e9', color: '#2e7d32', border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>✓ Accepter</button>
                  <button onClick={() => refuserCandidature(cand)} style={{ background: '#fff5f5', color: '#e74c3c', border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>✗ Refuser</button>
                </div>
              </div>
            ))
          }
        </div>
      )}
    </div>
  )
}

// ── Aperçu plusieurs cartes dans un post ──────────────────────────────────
function PostCardsPreview({ cardIds, userId }: { cardIds: number[]; userId: string }) {
  const [cards, setCards] = useState<any[]>([])
  useEffect(() => {
    supabase.from('cartes_manuelles').select('id, nom, image_recto, annee, marque')
      .in('id', cardIds)
      .then(({ data }) => setCards(data || []))
  }, [cardIds.join(',')])

  if (!cards.length) return null
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(cards.length, 4)}, 1fr)`, gap: 8, marginTop: 10 }}>
      {cards.map(c => (
        <Link key={c.id} href={`/galerie/${userId}`} style={{ textDecoration: 'none' }}>
          <div style={{ borderRadius: 8, overflow: 'hidden', background: 'var(--bg3, #f0f0f0)', aspectRatio: '2.5/3.5' }}>
            {c.image_recto
              ? <img loading="lazy" src={c.image_recto} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={c.nom} />
              : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#003DA6', textAlign: 'center' }}>{c.nom}</span>
                </div>}
          </div>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text2, #333)', marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom}</div>
        </Link>
      ))}
    </div>
  )
}

// ── Composant aperçu carte ─────────────────────────────────────────────────
function CardPreview({ cardKey, userId, compact }: { cardKey: string; userId: string; compact?: boolean }) {
  const [card, setCard] = useState<any>(null)
  useEffect(() => {
    // cartes_manuelles n'a pas de colonne "card_key" -- la convention utilisee
    // partout ailleurs sur le site (voir GalerieClient, id_manuelle||f) est que
    // card_key EST l'URL image_recto. Cette requete cherchait une colonne
    // inexistante et ne renvoyait donc jamais rien : la carte partagee restait
    // invisible silencieusement apres l'envoi.
    supabase.from('cartes_manuelles').select('nom, image_recto, annee, marque')
      .eq('image_recto', cardKey).eq('user_id', userId).single()
      .then(({ data }) => setCard(data))
  }, [cardKey, userId])

  if (!card) return null
  // /galerie/[userId]?card=<image_recto> ouvre directement le Viewer3D de
  // cette carte precise dans la galerie de son proprietaire (meme mecanisme
  // que la redirection SSR /galerie/[userId]/[cardSlug], voir
  // CardPublicPage.tsx) -- un lien classique (au lieu d'un <a target="_blank">
  // vers l'image brute) reste dans la navigation in-app plutot que de sortir
  // vers le navigateur systeme sur l'app Android.
  return (
    <Link href={`/galerie/${userId}?card=${encodeURIComponent(card.image_recto || '')}`} style={{ textDecoration: 'none', display: 'block', marginTop: compact ? 6 : 10 }}>
      <div style={{ background: 'rgba(0,0,0,0.06)', borderRadius: 8, padding: 8, display: 'flex', gap: 10, alignItems: 'center' }}>
        {card.image_recto && <img loading="lazy" src={card.image_recto} style={{ height: compact ? 48 : 64, borderRadius: 4, objectFit: 'cover' }} alt="" />}
        <div>
          <div style={{ fontWeight: 800, fontSize: 13 }}>{card.nom}</div>
          <div style={{ fontSize: 11, opacity: 0.7 }}>{card.annee} · {card.marque}</div>
        </div>
      </div>
    </Link>
  )
}
