import { NextRequest, NextResponse } from 'next/server'
import { createServerServiceClient } from '@/lib/supabaseServer'

// Parties du jour d'un membre connecté, partagées entre ses appareils (joueur mystère, carte du jour grattée).
// GET  ?kind=jj&days=2026-11-28,2026-11-27 → { rows: [{ day, data }] }
// POST { kind, day, data } → enregistre (remplace) l'état de ce jour.
// Table user_daily_state (migration 20261206). Si elle n'existe pas encore : réponses vides, jamais d'erreur visible (le site garde l'état dans le navigateur).
export const dynamic = 'force-dynamic'
const sb = createServerServiceClient()
const KINDS = new Set(['jj', 'jj-stats', 'cdj'])
const DAY = /^(\d{4}-\d{1,2}-\d{1,2}|all)$/
const NO_STORE = { 'Cache-Control': 'no-store' }

async function userOf(req: NextRequest): Promise<string | null> {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user } } = await sb.auth.getUser(token)
  return user?.id || null
}

export async function GET(req: NextRequest) {
  const uid = await userOf(req)
  if (!uid) return NextResponse.json({ rows: [] }, { headers: NO_STORE })
  const kind = req.nextUrl.searchParams.get('kind') || ''
  const days = (req.nextUrl.searchParams.get('days') || '').split(',').map(s => s.trim()).filter(d => DAY.test(d)).slice(0, 10)
  if (!KINDS.has(kind) || !days.length) return NextResponse.json({ rows: [] }, { headers: NO_STORE })
  const { data, error } = await sb.from('user_daily_state').select('day, data').eq('user_id', uid).eq('kind', kind).in('day', days)
  if (error) return NextResponse.json({ rows: [] }, { headers: NO_STORE })
  return NextResponse.json({ rows: data || [] }, { headers: NO_STORE })
}

export async function POST(req: NextRequest) {
  const uid = await userOf(req)
  if (!uid) return NextResponse.json({ ok: false }, { status: 401 })
  let body: { kind?: unknown; day?: unknown; data?: unknown } = {}
  try { body = await req.json() } catch { /* corps vide */ }
  const kind = typeof body.kind === 'string' ? body.kind : '', day = typeof body.day === 'string' ? body.day : ''
  if (!KINDS.has(kind) || !DAY.test(day) || !body.data || typeof body.data !== 'object') return NextResponse.json({ ok: false }, { status: 400 })
  if (JSON.stringify(body.data).length > 3000) return NextResponse.json({ ok: false }, { status: 413 })
  const { error } = await sb.from('user_daily_state').upsert({ user_id: uid, kind, day, data: body.data, updated_at: new Date().toISOString() })
  return NextResponse.json({ ok: !error }, { headers: NO_STORE })
}
