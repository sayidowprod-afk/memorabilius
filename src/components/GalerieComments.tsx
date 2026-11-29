'use client'
import LikeFace from '@/components/LikeFace'
import MentionSuggest, { renderWithMentions } from '@/components/MentionSuggest'
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/lib/ThemeContext'
import { useLang } from '@/lib/LangContext'
import EmptyState from '@/components/EmptyState'
import RelTime from '@/components/RelTime'
import { currentLocale } from '@/lib/uiLocale'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  ceQueDisentSes: ['⭐ Ce que disent ses partenaires d’échange', '⭐ What their trading partners say', '⭐ Was seine Tauschpartner sagen', '⭐ Lo que dicen sus compañeros de intercambio', '⭐ Cosa dicono i suoi partner di scambio'],
  unMembre: ['Un membre', 'A member', 'Ein Mitglied', 'Un miembro', 'Un membro'],
})
type TFn = ReturnType<typeof useT>

const EMOJIS = [
  '😀','😂','🥰','😍','🤩','😎','🥳','🤯','😮','🔥',
  '👏','🙌','💪','👍','❤️','💎','✨','🏆','🎯','🃏',
  '🏀','⚽','🏈','⚾','🎾','🏒','🥊','🎱','🏅','🥇',
  '😤','💯','🤝','👀','😅','🤣','😭','🫡','🫶','🙏',
]

function EmojiPicker({ onPick, accent, dark }: { onPick: (e: string) => void; accent: string; dark: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const popupBg = dark ? '#2a2a2a' : 'white'
  const popupBorder = dark ? '#3a3a3a' : '#eee'
  const hoverBg = dark ? '#3a3a3a' : '#f5f5f5'

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen(o => !o)} style={{
        background: 'none', border: `1px solid ${popupBorder}`, borderRadius: 8,
        padding: '5px 10px', cursor: 'pointer', fontSize: 16, lineHeight: 1,
        color: open ? accent : (dark ? '#888' : '#aaa'),
      }} title="Emojis">😊</button>
      {open && (
        <div style={{
          position: 'absolute', bottom: '110%', right: 0, zIndex: 100,
          background: popupBg, borderRadius: 12, padding: 10,
          boxShadow: '0 8px 30px rgba(0,0,0,0.3)', border: `1px solid ${popupBorder}`,
          display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 2,
          width: 'min(280px, calc(100vw - 24px))',
        }}>
          {EMOJIS.map(e => (
            <button key={e} type="button" onClick={() => { onPick(e); setOpen(false) }} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 20, padding: '4px', borderRadius: 6, lineHeight: 1,
              transition: '0.1s',
            }}
            onMouseEnter={ev => (ev.currentTarget.style.background = hoverBg)}
            onMouseLeave={ev => (ev.currentTarget.style.background = 'none')}
            >{e}</button>
          ))}
        </div>
      )}
    </div>
  )
}

interface Profile { display_name: string; avatar_url: string | null; slug: string | null }
interface CommentRow {
  id: string; message: string; created_at: string
  author_id: string; parent_id: string | null
  profiles: Profile | null
}
interface Comment extends CommentRow {
  likes: number; liked: boolean; replies: Comment[]
}

const Avatar = ({ profile, accent, size = 36 }: { profile: Profile | null; accent: string; size?: number }) => (
  profile?.avatar_url
    ? <img src={profile.avatar_url} alt="" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
    : <div style={{ width: size, height: size, borderRadius: '50%', background: accent + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.44, flexShrink: 0 }}>👤</div>
)

function CommentItem({
  comment, accent, currentUserId, isOwner, onDelete, onLike, onReply, depth = 0, dark, t, lang, justPostedId
}: {
  comment: Comment; accent: string; currentUserId: string | null
  isOwner: boolean; onDelete: (id: string) => void
  onLike: (id: string, liked: boolean) => void
  onReply: (parentId: string, message: string) => void
  depth?: number; dark: boolean; t: (k: any) => string; lang: string; justPostedId?: string | null
}) {
  const [replyOpen, setReplyOpen] = useState(false)
  const [replyMsg, setReplyMsg] = useState('')
  const [sending, setSending] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  const send = async () => {
    if (!replyMsg.trim()) return
    setSending(true)
    await onReply(comment.id, replyMsg.trim())
    setReplyMsg('')
    setReplyOpen(false)
    setSending(false)
  }

  const bg = dark ? '#333333' : 'white'
  const border = dark ? '#444' : '#f0f0f0'
  const textMain = dark ? '#ffffff' : '#333'
  const textBody = dark ? '#e0e0e0' : '#444'
  const textMuted = dark ? '#999' : '#bbb'

  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <Link href={`/galerie/${comment.profiles?.slug || comment.author_id}`}>
        <Avatar profile={comment.profiles} accent={accent} size={depth > 0 ? 28 : 36} />
      </Link>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className={comment.id === justPostedId ? 'comment-just-posted' : undefined} style={{
          background: bg, borderRadius: 12, padding: '10px 14px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.1)', border: `1px solid ${border}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link href={`/galerie/${comment.profiles?.slug || comment.author_id}`} style={{ fontWeight: 800, fontSize: 13, color: textMain, textDecoration: 'none' }}>
                {comment.profiles?.display_name || 'Collectionneur'}
              </Link>
              <span style={{ fontSize: 11, color: textMuted }}><RelTime iso={comment.created_at} /></span>
            </div>
            {(isOwner || currentUserId === comment.author_id) && (
              deleteConfirm ? (
                <span style={{ display: 'flex', gap: 4 }}>
                  <button onClick={() => onDelete(comment.id)} aria-label={t('comments_delete_confirm_yes')} style={{ background: '#e74c3c', color: 'white', border: 'none', borderRadius: 5, padding: '2px 7px', cursor: 'pointer', fontSize: 11, fontWeight: 800 }}>✓</button>
                  <button onClick={() => setDeleteConfirm(false)} aria-label={t('comments_delete_confirm_no')} style={{ background: 'none', border: `1px solid ${border}`, borderRadius: 5, padding: '2px 7px', cursor: 'pointer', fontSize: 11, color: textMuted }}>✕</button>
                </span>
              ) : (
                <button onClick={() => setDeleteConfirm(true)} title={t('comments_delete_title')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textMuted, fontSize: 14, padding: '0 2px', lineHeight: 1 }}>✕</button>
              )
            )}
          </div>
          <p style={{ margin: 0, fontSize: 14, color: textBody, lineHeight: 1.5, wordBreak: 'break-word' }}>{renderWithMentions(comment.message, '#2f6bff')}</p>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 12, marginTop: 4, paddingLeft: 4 }}>
          <button onClick={() => currentUserId && onLike(comment.id, comment.liked)} style={{
            background: 'none', border: 'none', cursor: currentUserId ? 'pointer' : 'default',
            display: 'flex', alignItems: 'center', gap: 4,
            fontSize: 12, fontWeight: 700,
            color: comment.liked ? '#e74c3c' : textMuted,
            padding: 0,
          }}>
            <LikeFace liked={comment.liked} count={comment.likes} layout="inline" heartSize={12} />
          </button>
          {currentUserId && depth === 0 && (
            <button onClick={() => setReplyOpen(!replyOpen)} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 12, fontWeight: 700, color: replyOpen ? accent : textMuted, padding: 0,
            }}>
              {t('comments_reply')}
            </button>
          )}
        </div>

        {/* Formulaire réponse */}
        {replyOpen && (
          <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <input
              autoFocus
              value={replyMsg}
              onChange={e => setReplyMsg(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); send() } if (e.key === 'Escape') setReplyOpen(false) }}
              placeholder={t('comments_reply_placeholder')}
              maxLength={500}
              style={{
                flex: 1, border: `1px solid ${border}`, borderRadius: 8, padding: '8px 12px',
                fontSize: 13, fontFamily: 'Inter, sans-serif', outline: 'none',
                background: bg, color: textMain,
              }}
            />
            <button onClick={send} disabled={sending || !replyMsg.trim()} style={{
              background: replyMsg.trim() ? accent : '#555', color: 'white', border: 'none',
              borderRadius: 8, padding: '8px 14px', fontWeight: 800, fontSize: 12, cursor: replyMsg.trim() ? 'pointer' : 'default', flexShrink: 0,
            }}>↩</button>
          </div>
        )}

        {/* Réponses */}
        {comment.replies.length > 0 && (
          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {comment.replies.map(reply => (
              <CommentItem key={reply.id} comment={reply} accent={accent} currentUserId={currentUserId}
                isOwner={isOwner} onDelete={onDelete} onLike={onLike} onReply={onReply} depth={1} dark={dark} t={t} lang={lang} justPostedId={justPostedId} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function GalerieComments({ galerieUserId, accent, isOwner, cardKey, binderId, notifyUserId, emptyLabel }: {
  galerieUserId: string; accent: string; isOwner: boolean
  cardKey?: string; binderId?: number; notifyUserId?: string; emptyLabel?: string
}) {
  const T = useT()
  const [comments, setComments] = useState<Comment[]>([])
  // 966 : avis positifs (4-5 étoiles avec un mot) laissés après des échanges terminés, affichés en vitrine sur les commentaires de la galerie
  const [praise, setPraise] = useState<{ id: string; rating: number; comment: string; created_at: string; profile: Profile | null }[]>([])
  const [message, setMessage] = useState('')
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [caret, setCaret] = useState(0)
  const [justPostedId, setJustPostedId] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { dark } = useTheme()
  const { t, lang } = useLang()

  const bg = dark ? '#333333' : 'white'
  const border = dark ? '#444' : '#f0f0f0'
  const textMain = dark ? '#ffffff' : '#333'
  const textMuted = dark ? '#999' : '#bbb'

  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current
    if (!el) { setMessage(m => m + emoji); return }
    const start = el.selectionStart ?? message.length
    const end = el.selectionEnd ?? message.length
    const next = message.slice(0, start) + emoji + message.slice(end)
    setMessage(next)
    setTimeout(() => { el.focus(); el.setSelectionRange(start + emoji.length, start + emoji.length) }, 0)
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id || null))
    load()
  }, [galerieUserId, cardKey, binderId])

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    const uid = user?.id || null

    let query = supabase.from('galerie_comments')
      .select('id, message, created_at, author_id, parent_id')
      .order('created_at', { ascending: true })
    if (binderId) query = query.eq('binder_id', binderId)
    else if (cardKey) query = query.eq('galerie_user_id', galerieUserId).eq('card_key', cardKey)
    else query = query.eq('galerie_user_id', galerieUserId).is('card_key', null).is('binder_id', null)

    if (!binderId && !cardKey) {
      supabase.from('trade_reviews').select('id, rating, comment, created_at, reviewer_id')
        .eq('reviewed_id', galerieUserId).gte('rating', 4).not('comment', 'is', null).order('created_at', { ascending: false }).limit(12)
        .then(async ({ data: rv }) => {
          const list = (rv || []).filter((r: any) => String(r.comment || '').trim().length > 2).slice(0, 6)
          if (!list.length) { setPraise([]); return }
          const { data: ps } = await supabase.from('profiles').select('id, display_name, avatar_url, slug').in('id', [...new Set(list.map((r: any) => r.reviewer_id))])
          const pm = new Map((ps || []).map((p: any) => [p.id, p as Profile]))
          setPraise(list.map((r: any) => ({ id: r.id, rating: r.rating, comment: String(r.comment).trim(), created_at: r.created_at, profile: pm.get(r.reviewer_id) || null })))
        })
    }

    const { data: rows } = await query
    if (!rows) return

    // Scope aux commentaires de CE fil -- l'ancienne version chargeait tous
    // les likes de tout le site a chaque ouverture d'un fil (aucun filtre),
    // cout croissant avec le total site-wide plutot qu'avec le fil affiche.
    const commentIds = rows.map((r: any) => r.id)
    const { data: likes } = commentIds.length
      ? await supabase.from('galerie_comment_likes').select('comment_id, user_id').in('comment_id', commentIds)
      : { data: [] as { comment_id: string; user_id: string }[] }

    // Fetch profiles separately
    const authorIds = [...new Set(rows.map((r: any) => r.author_id))]
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url, slug')
      .in('id', authorIds)
    const profileMap = new Map((profilesData || []).map((p: any) => [p.id, p]))

    const likesByComment = new Map<string, { count: number; liked: boolean }>()
    for (const l of likes || []) {
      const e = likesByComment.get(l.comment_id) || { count: 0, liked: false }
      e.count++
      if (l.user_id === uid) e.liked = true
      likesByComment.set(l.comment_id, e)
    }

    const allComments: Comment[] = rows.map((r: any) => ({
      ...r,
      profiles: profileMap.get(r.author_id) || null,
      likes: likesByComment.get(r.id)?.count || 0,
      liked: likesByComment.get(r.id)?.liked || false,
      replies: [],
    }))

    const map = new Map(allComments.map(c => [c.id, c]))
    const roots: Comment[] = []
    for (const c of allComments) {
      if (c.parent_id && map.has(c.parent_id)) map.get(c.parent_id)!.replies.push(c)
      else if (!c.parent_id) roots.push(c)
    }
    setComments(roots.reverse())
  }

  const getMyName = async () => {
    if (!currentUserId) return 'Quelqu\'un'
    const { data } = await supabase.from('profiles').select('display_name').eq('id', currentUserId).single()
    return data?.display_name || 'Quelqu\'un'
  }

  // Renvoie directement sur la carte/le classeur commenté, pas juste l'onglet commentaires général
  const commentLink = () => {
    if (binderId) return `/galerie/${galerieUserId}?tab=library&binder=${binderId}`
    if (cardKey) return `/galerie/${galerieUserId}?card=${encodeURIComponent(cardKey)}`
    return `/galerie/${galerieUserId}?tab=comments`
  }

  const sendCommentPush = async (targetUserId: string, msg: string, lien: string, commentId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      fetch('/api/comment-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
        body: JSON.stringify({ targetUserId, message: msg, lien, commentId }),
      }).catch(() => {})
    } catch {}
  }

  const send = async () => {
    if (!message.trim() || !currentUserId) return
    setSending(true)
    const { data: inserted } = await supabase.from('galerie_comments').insert({
      galerie_user_id: galerieUserId, author_id: currentUserId, message: message.trim(),
      card_key: cardKey || null, binder_id: binderId || null,
    }).select('id').single()
    if (inserted) {
      setJustPostedId(inserted.id)
      setTimeout(() => setJustPostedId(null), 1800)
    }
    // Notifier le propriétaire (pas si c'est lui qui commente)
    const target = notifyUserId ?? galerieUserId
    if (currentUserId !== target && inserted) {
      const name = await getMyName()
      const what = binderId ? 'votre classeur' : cardKey ? 'votre carte' : 'votre galerie'
      const msg = `${name} a commenté ${what} : "${message.trim().slice(0, 60)}${message.length > 60 ? '…' : ''}"`
      const lien = commentLink()
      // L'insert dans "notifications" se fait desormais cote serveur (voir
      // comment-notify), seul endroit capable de verifier les preferences.
      sendCommentPush(target, msg, lien, inserted.id)
    }
    // 897 : membres @mentionnés (notification), sans attendre
    if (inserted && /@[\p{L}\p{N}_.-]{2,30}/u.test(message)) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) fetch('/api/mention-notify', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ message: message.trim(), lien: commentLink() }) }).catch(() => {})
      })
    }
    setMessage('')
    setSending(false)
    load()
  }

  const handleDelete = async (id: string) => {
    await supabase.from('galerie_comments').delete().eq('id', id)
    load()
  }

  const handleLike = async (id: string, liked: boolean) => {
    if (!currentUserId) return
    if (liked) await supabase.from('galerie_comment_likes').delete().eq('comment_id', id).eq('user_id', currentUserId)
    else await supabase.from('galerie_comment_likes').insert({ comment_id: id, user_id: currentUserId })
    setComments(prev => {
      const toggle = (cs: Comment[]): Comment[] => cs.map(c => {
        if (c.id === id) return { ...c, liked: !liked, likes: c.likes + (liked ? -1 : 1) }
        return { ...c, replies: toggle(c.replies) }
      })
      return toggle(prev)
    })
  }

  const handleReply = async (parentId: string, msg: string) => {
    if (!currentUserId) return
    const { data: inserted } = await supabase.from('galerie_comments').insert({
      galerie_user_id: galerieUserId, author_id: currentUserId, message: msg, parent_id: parentId,
      card_key: cardKey || null, binder_id: binderId || null,
    }).select('id').single()
    if (inserted) {
      setJustPostedId(inserted.id)
      setTimeout(() => setJustPostedId(null), 1800)
    }
    // Notifier l'auteur du commentaire parent (pas si c'est soi-même)
    const parentComment = comments.find(c => c.id === parentId) || comments.flatMap(c => c.replies).find(c => c.id === parentId)
    if (parentComment && parentComment.author_id !== currentUserId && inserted) {
      const name = await getMyName()
      const notifMsg = `${name} a répondu à votre commentaire : "${msg.slice(0, 60)}${msg.length > 60 ? '…' : ''}"`
      const lien = commentLink()
      // Voir commentaire plus haut dans ce fichier -- insert deplace cote serveur.
      sendCommentPush(parentComment.author_id, notifMsg, lien, inserted.id)
    }
    load()
  }

  return (
    <div style={{ paddingBottom: 20 }}>
      {currentUserId && (
        <div style={{ marginBottom: 20, background: bg, borderRadius: 14, padding: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.1)', border: `1px solid ${border}` }}>
          <div style={{ position: 'relative' }}>
          <textarea
            ref={textareaRef}
            value={message}
            onChange={e => { setMessage(e.target.value); setCaret(e.target.selectionStart ?? e.target.value.length) }}
            onKeyUp={e => setCaret((e.target as HTMLTextAreaElement).selectionStart ?? 0)}
            onClick={e => setCaret((e.target as HTMLTextAreaElement).selectionStart ?? 0)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder={t('comments_placeholder')}
            maxLength={500}
            rows={3}
            style={{
              width: '100%', border: `1px solid ${border}`, borderRadius: 10, padding: '10px 14px',
              fontSize: 14, fontFamily: 'Inter, sans-serif', resize: 'vertical',
              outline: 'none', boxSizing: 'border-box',
              background: dark ? '#2a2a2a' : 'white', color: textMain,
            }}
          />
          <MentionSuggest value={message} caret={caret} dark={dark} border={border} onPick={(next, at) => { setMessage(next); setCaret(at); setTimeout(() => { const el = textareaRef.current; if (el) { el.focus(); el.setSelectionRange(at, at) } }, 0) }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <EmojiPicker onPick={insertEmoji} accent={accent} dark={dark} />
              <span style={{ fontSize: 11, color: textMuted }}>{message.length}/500</span>
            </div>
            <button onClick={send} disabled={sending || !message.trim()} style={{
              background: message.trim() ? accent : (dark ? '#444' : '#ddd'), color: 'white', border: 'none',
              borderRadius: 8, padding: '8px 20px', fontWeight: 800, fontSize: 13, cursor: message.trim() ? 'pointer' : 'default',
            }}>
              {sending ? t('comments_sending') : t('comments_send')}
            </button>
          </div>
        </div>
      )}

      {!currentUserId && (
        <div style={{ textAlign: 'center', padding: '20px', marginBottom: 20, background: dark ? '#2a2a2a' : '#f8f8f8', borderRadius: 12 }}>
          <span style={{ fontSize: 13, color: textMuted }}>
            <Link href="/connexion" style={{ color: accent, fontWeight: 700 }}>{t('login_btn')}</Link> {t('comments_login_text')}
          </span>
        </div>
      )}

      {praise.length > 0 && (
        <div style={{ marginBottom: 20, background: dark ? '#1f2a1f' : '#f1faf3', border: `1px solid ${dark ? '#2d4a33' : '#cfe9d6'}`, borderRadius: 14, padding: '14px 16px' }}>
          <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 10, color: dark ? '#7fd69a' : '#1f7a3f' }}>{T('ceQueDisentSes')}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {praise.map(p => (
              <div key={p.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <Avatar profile={p.profile} accent={accent} size={30} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, color: textMain, lineHeight: 1.4, overflowWrap: 'anywhere' }}>« {p.comment} »</div>
                  <div style={{ fontSize: 11, color: textMuted, marginTop: 2 }}>
                    <span style={{ color: '#e0a526' }}>{'★'.repeat(p.rating)}</span>{' '}
                    {p.profile ? (p.profile.slug ? <Link href={`/galerie/${p.profile.slug}`} style={{ color: 'inherit', fontWeight: 700 }}>{p.profile.display_name}</Link> : <b>{p.profile.display_name}</b>) : T('unMembre')} · échange du {new Date(p.created_at).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'long' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {comments.length === 0 ? (
        <EmptyState icon="💬" title={t('comments_empty')} subtitle={emptyLabel || t('comments_empty_gallery')} compact />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {comments.map(c => (
            <CommentItem key={c.id} comment={c} accent={accent} currentUserId={currentUserId}
              isOwner={isOwner} onDelete={handleDelete} onLike={handleLike} onReply={handleReply} dark={dark} t={t} lang={lang} justPostedId={justPostedId} />
          ))}
        </div>
      )}
    </div>
  )
}
