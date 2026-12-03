import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { awardXP, checkAndAwardBadgeXP, xpForCard } from '@/lib/xp'
import { recalcAndSaveUserStats } from '@/lib/recalcStats'
import { createServerServiceClient } from '@/lib/supabaseServer'

const cardAddedPostSchema = z.object({
  userId: z.string().uuid(),
  rc: z.boolean().optional(),
  auto: z.boolean().optional(),
  patch: z.boolean().optional(),
  num: z.boolean().optional(),
  // ajout en lot : `defer` compte la carte (mois + XP) sans recalcul ; `finalize` fait le recalcul et les badges sans compter de carte
  defer: z.boolean().optional(),
  finalize: z.boolean().optional(),
})
const cardAddedDeleteSchema = z.object({
  userId: z.string().uuid(),
  cardId: z.string().min(1),
  createdAt: z.string().nullable().optional(),
})

const supabase = createServerServiceClient()

// POST : incrémente lors d'un ajout manuel
// DELETE : décrémente lors d'une suppression (uniquement si la carte a été ajoutée ce mois-ci)
// Maintient monthly_additions + stats_total + stats_rc/auto/patch/num en sync temps réel.

async function verifyOwner(req: NextRequest, userId: string) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return false
  const { data: { user } } = await supabase.auth.getUser(token)
  return !!user && user.id === userId
}

export async function POST(req: NextRequest) {
  try {
    const parsed = cardAddedPostSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
    const { userId, rc = false, auto = false, patch = false, num = false, defer = false, finalize = false } = parsed.data
    if (!(await verifyOwner(req, userId))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const month = new Date().toISOString().slice(0, 7)

    // Increment atomique (RPC) plutot que lecture-modification-ecriture --
    // deux ajouts rapproches pour le meme utilisateur pouvaient sinon lire la
    // meme valeur et en perdre un silencieusement (meme classe de bug que
    // increment_stats, deja corrige de la meme facon).
    if (!finalize) {
      await supabase.rpc('increment_monthly_additions', { p_user_id: userId, p_month: month, p_delta: 1 })
      if (defer) {
        await awardXP(supabase, userId, 'card_added', xpForCard({ rc, auto, patch, num }))
        return NextResponse.json({ ok: true })
      }
    }

    // Recompte complet plutot qu'un increment delta -- un delta qui echoue
    // silencieusement (timeout, erreur reseau cote client sur ce fetch fire-
    // and-forget) cree une derive permanente entre le vrai nombre de cartes
    // et stats_total, jamais corrigee toute seule. Un recompte est
    // auto-reparant : meme si CET appel echoue, le prochain ajout/suppression
    // ou le cron nightly remet le bon chiffre.
    const { data: profile } = await supabase.from('profiles').select('lien_csv').eq('id', userId).single()
    const recalc = await recalcAndSaveUserStats(supabase, userId, profile?.lien_csv, { csvTimeoutMs: 8000 })
    if ('error' in recalc) console.error('[card-added POST] recalc failed:', recalc.error)

    if (!finalize) await awardXP(supabase, userId, 'card_added', xpForCard({ rc, auto, patch, num }))
    await checkAndAwardBadgeXP(supabase, userId)

    // total renvoye pour permettre au client de detecter un jalon rond
    // (100e/500e/1000e carte) sans requete supplementaire.
    return NextResponse.json({ ok: true, total: 'stats' in recalc ? recalc.stats.total : undefined })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const parsed = cardAddedDeleteSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ error: 'Missing params' }, { status: 400 })
    const { userId, createdAt } = parsed.data
    if (!(await verifyOwner(req, userId))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const month = new Date().toISOString().slice(0, 7)
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()

    // createdAt vient du caller (etat local, avant suppression) plutot que
    // d'un fetch serveur ici -- la carte a deja ete supprimee de
    // cartes_manuelles au moment ou ce endpoint est appele (voir GalerieClient),
    // donc un SELECT par id ne la trouverait plus.
    if (createdAt && createdAt >= startOfMonth) {
      await supabase.rpc('increment_monthly_additions', { p_user_id: userId, p_month: month, p_delta: -1 })
    }

    // Recompte complet plutot qu'un decrement delta -- voir le meme
    // commentaire dans POST. Le caller (GalerieClient) attend que la carte
    // soit bien supprimee de cartes_manuelles avant d'appeler ce endpoint,
    // donc le recompte ci-dessous ne la voit plus.
    const { data: profile } = await supabase.from('profiles').select('lien_csv').eq('id', userId).single()
    const recalc = await recalcAndSaveUserStats(supabase, userId, profile?.lien_csv, { csvTimeoutMs: 8000 })
    if ('error' in recalc) console.error('[card-added DELETE] recalc failed:', recalc.error)

    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
