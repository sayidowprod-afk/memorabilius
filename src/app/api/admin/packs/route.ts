import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { createServerServiceClient } from '@/lib/supabaseServer'

// État du jeu des packs et demande de mise à jour. La reconstruction elle-même tourne dans la base (tâche planifiée) :
// elle est trop longue pour une requête web.
export const dynamic = 'force-dynamic'
const admin = createServerServiceClient()

export async function GET(req: NextRequest) {
  if (!await requireAdmin(admin, req.headers.get('authorization'))) return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  const { data, error } = await admin.from('pack_state').select('info, requested_at, tried_at, rebuilt_at, duration_ms, last_error').maybeSingle()
  if (error || !data) return NextResponse.json({ installed: false })
  const refus = await admin.from('profiles').select('id', { count: 'exact', head: true }).eq('packs_refus', true)
  return NextResponse.json({ installed: true, ...data, refus: refus.count || 0 })
}

export async function POST(req: NextRequest) {
  if (!await requireAdmin(admin, req.headers.get('authorization'))) return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  const { error } = await admin.rpc('pack_request_rebuild')
  if (error) return NextResponse.json({ error: 'La demande n’a pas pu être enregistrée.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
