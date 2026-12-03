import { NextRequest, NextResponse } from 'next/server'
import { sendPushToUser, isChannelAllowed } from '@/lib/pushNotify'
import { commentReceivedTitle, normalizePushLang } from '@/lib/pushTranslations'
import { createServerServiceClient } from '@/lib/supabaseServer'

const supabaseAdmin = createServerServiceClient()

// Texte de la cloche, dans la langue du destinataire. Il est composé ici à partir du commentaire enregistré : avant, le navigateur
// envoyait le destinataire, le texte et le lien, donc un membre pouvait envoyer à n'importe qui le message de son choix.
const BELL = {
  fr: { anon: 'Quelqu\'un', reply: 'a répondu à votre commentaire', card: 'a commenté votre carte', binder: 'a commenté votre classeur', gallery: 'a commenté votre galerie' },
  en: { anon: 'Someone', reply: 'replied to your comment', card: 'commented on your card', binder: 'commented on your binder', gallery: 'commented on your gallery' },
  es: { anon: 'Alguien', reply: 'ha respondido a tu comentario', card: 'ha comentado tu carta', binder: 'ha comentado tu archivador', gallery: 'ha comentado tu galería' },
  de: { anon: 'Jemand', reply: 'hat auf deinen Kommentar geantwortet', card: 'hat deine Karte kommentiert', binder: 'hat deinen Ordner kommentiert', gallery: 'hat deine Galerie kommentiert' },
  it: { anon: 'Qualcuno', reply: 'ha risposto al tuo commento', card: 'ha commentato la tua carta', binder: 'ha commentato il tuo raccoglitore', gallery: 'ha commentato la tua galleria' },
}

export async function POST(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: { user } } = await supabaseAdmin.auth.getUser(token)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { commentId } = await req.json().catch(() => ({}))
  if (!commentId) return NextResponse.json({ ok: false })

  // Verification + marquage atomiques (voir message-notify) : le commentaire doit exister, appartenir a l'appelant, et ne pas
  // avoir deja notifie (un rejeu de l'appel spammait autant de push identiques).
  const { data: comment } = await supabaseAdmin
    .from('galerie_comments')
    .update({ notified_push_at: new Date().toISOString() })
    .eq('id', commentId).eq('author_id', user.id).is('notified_push_at', null)
    .select('id, message, galerie_user_id, parent_id, card_key, binder_id')
    .maybeSingle()
  if (!comment) return NextResponse.json({ error: 'No recent comment found' }, { status: 403 })

  // Destinataire déduit du commentaire : l'auteur du commentaire parent (réponse), sinon le propriétaire du classeur ou de la galerie.
  let targetUserId: string | null = comment.galerie_user_id
  if (comment.parent_id) {
    const { data: parent } = await supabaseAdmin.from('galerie_comments').select('author_id').eq('id', comment.parent_id).maybeSingle()
    targetUserId = parent?.author_id ?? null
  } else if (comment.binder_id) {
    const { data: binder } = await supabaseAdmin.from('binders').select('user_id').eq('id', comment.binder_id).maybeSingle()
    targetUserId = binder?.user_id ?? null
  }
  if (!targetUserId || targetUserId === user.id) return NextResponse.json({ ok: true })

  const lien = comment.binder_id ? `/galerie/${comment.galerie_user_id}?tab=library&binder=${encodeURIComponent(comment.binder_id)}`
    : comment.card_key ? `/galerie/${comment.galerie_user_id}?card=${encodeURIComponent(comment.card_key)}`
    : `/galerie/${comment.galerie_user_id}?tab=comments`

  const [{ data: recipientProfile }, { data: me }] = await Promise.all([
    supabaseAdmin.from('profiles').select('preferred_lang').eq('id', targetUserId).single(),
    supabaseAdmin.from('profiles').select('display_name').eq('id', user.id).maybeSingle(),
  ])
  const lang = normalizePushLang(recipientProfile?.preferred_lang)
  const words = BELL[recipientProfile?.preferred_lang as keyof typeof BELL] || BELL.fr
  const body = String(comment.message || '')

  // Notif "in-app" (cloche) : ici, seul endroit capable de verifier la preference "communaute" sans exposer la cle service.
  if (await isChannelAllowed(targetUserId, 'community')) {
    const kind = comment.parent_id ? words.reply : comment.binder_id ? words.binder : comment.card_key ? words.card : words.gallery
    const message = `${me?.display_name || words.anon} ${kind} : "${body.slice(0, 60)}${body.length > 60 ? '…' : ''}"`
    await supabaseAdmin.from('notifications').insert({ user_id: targetUserId, type: 'comment', lu: false, message, lien })
  }

  await sendPushToUser(targetUserId, {
    title: commentReceivedTitle(lang),
    body: body.slice(0, 120),
    url: lien,
    channelId: 'community',
  })

  return NextResponse.json({ ok: true })
}
