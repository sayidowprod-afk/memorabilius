import { NextRequest, NextResponse } from 'next/server'
import { createServerServiceClient } from '@/lib/supabaseServer'

// Export RGPD (droit a la portabilite) : renvoie un JSON de toutes les
// donnees personnelles de l'utilisateur connecte. Service role car certaines
// tables (messages recus) referencent l'utilisateur sans que ses propres
// policies RLS ne couvrent la lecture "recu par moi" dans tous les cas.
const supabaseAdmin = createServerServiceClient()

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: { user } } = await supabaseAdmin.auth.getUser(token)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = user.id

  const [profile, cards, wishlist, badges, sentMessages, receivedMessages, binders, privateNotes] = await Promise.all([
    supabaseAdmin.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabaseAdmin.from('cartes_manuelles').select('*').eq('user_id', userId),
    supabaseAdmin.from('wishlist').select('*').eq('user_id', userId),
    supabaseAdmin.from('badges').select('*').eq('user_id', userId),
    supabaseAdmin.from('messages').select('*').eq('from_user_id', userId),
    supabaseAdmin.from('messages').select('*').eq('to_user_id', userId),
    supabaseAdmin.from('binders').select('*').eq('user_id', userId),
    supabaseAdmin.from('cartes_notes_privees').select('card_id, note').eq('user_id', userId),
  ])
  const notes = new Map((privateNotes.data || []).map(n => [n.card_id, n.note]))

  const exportPayload = {
    export_date: new Date().toISOString(),
    account_email: user.email,
    profile: profile.data,
    cartes: (cards.data || []).map(c => notes.has(c.id) ? { ...c, notes_perso: notes.get(c.id) } : c),
    wishlist: wishlist.data || [],
    badges: badges.data || [],
    messages_envoyes: sentMessages.data || [],
    messages_recus: receivedMessages.data || [],
    classeurs: binders.data || [],
  }

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="memorabilius-mes-donnees.json"`,
    },
  })
}
