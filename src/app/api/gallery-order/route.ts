import { NextRequest, NextResponse } from 'next/server'
import { createServerServiceClient } from '@/lib/supabaseServer'

// Enregistre l'ordre personnalisé de la galerie du membre connecté : une position par carte (cartes_manuelles.position, valeurs négatives),
// au lieu de la grande liste gardée dans profiles.gallery_order. POST { ids: [id de chaque carte, dans l'ordre voulu] }.
// Nécessite la migration 20261207_gallery_positions.sql ; sans elle, la réponse est une erreur et la galerie retombe sur l'ancien enregistrement.
export const maxDuration = 30
const sb = createServerServiceClient()
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: { user } } = await sb.auth.getUser(token)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: { ids?: unknown } = {}
  try { body = await req.json() } catch { /* corps vide */ }
  const raw = Array.isArray(body.ids) ? body.ids : []
  if (raw.length > 50000) return NextResponse.json({ error: 'Trop de cartes' }, { status: 413 })
  const seen = new Set<string>()
  const ids = raw.filter((x): x is string => typeof x === 'string' && UUID.test(x) && !seen.has(x) && !!seen.add(x))
  if (!ids.length) return NextResponse.json({ error: 'Aucune carte' }, { status: 400 })
  const { error } = await sb.rpc('set_gallery_order', { p_user: user.id, p_ids: ids })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  // le profil ne garde qu'un marqueur : la galerie sait ainsi que l'ordre est dans les positions
  await sb.from('profiles').update({ gallery_order: ['_pos'] }).eq('id', user.id)
  return NextResponse.json({ ok: true, cards: ids.length })
}
