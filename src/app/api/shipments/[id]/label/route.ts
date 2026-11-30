import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin, getUserFromRequest } from '@/lib/shipmentServer'
import { labelsEnabled, boxtalIsSandbox, createOrder, getLabel, getTracking, frenchMobile } from '@/lib/boxtalShipping'

export const maxDuration = 45

// Bordereau automatique Mondial Relay (Boxtal) pour une livraison en point relais.
//  GET  : état du bordereau (activé ? commande faite ? PDF et suivi prêts ?) — vendeur ; l'acheteur ne voit que le suivi.
//  POST : le VENDEUR indique son nom, ses coordonnées et son adresse ; la commande est passée chez Boxtal, le PDF arrive en quelques secondes.
async function load(req: NextRequest, id: string) {
  const user = await getUserFromRequest(req)
  if (!user) return { error: NextResponse.json({ error: 'Non connecté.' }, { status: 401 }) }
  const { data: s } = await supabaseAdmin.from('shipments').select('*').eq('id', id).maybeSingle()
  if (!s || (s.buyer_id !== user.id && s.seller_id !== user.id)) return { error: NextResponse.json({ error: 'Livraison introuvable.' }, { status: 404 }) }
  return { user, s, isSeller: s.seller_id === user.id }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const r = await load(req, id)
    if ('error' in r) return r.error
    const { s, isSeller } = r
    const eligible = s.carrier === 'mondial_relay' && s.delivery_mode === 'relay'
    if (!labelsEnabled() || !eligible) return NextResponse.json({ enabled: false })
    const sandbox = boxtalIsSandbox()
    if (!s.boxtal_order_id) return NextResponse.json({ enabled: true, sandbox, ordered: false, canOrder: isSeller && s.status === 'requested' })
    const [label, tracking] = await Promise.all([isSeller ? getLabel(s.boxtal_order_id) : null, getTracking(s.boxtal_order_id)])
    return NextResponse.json({ enabled: true, sandbox, ordered: true, label, tracking })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const r = await load(req, id)
    if ('error' in r) return r.error
    const { s, isSeller } = r
    if (!labelsEnabled()) return NextResponse.json({ error: 'Bordereau automatique non activé.' }, { status: 503 })
    if (!isSeller) return NextResponse.json({ error: 'Seul le vendeur crée le bordereau.' }, { status: 403 })
    if (s.carrier !== 'mondial_relay' || s.delivery_mode !== 'relay') return NextResponse.json({ error: 'Bordereau disponible pour Mondial Relay en point relais.' }, { status: 400 })
    if (s.status !== 'requested') return NextResponse.json({ error: 'Cette demande n’est plus en attente.' }, { status: 409 })
    if (s.boxtal_order_id) return NextResponse.json({ error: 'Le bordereau est déjà créé.' }, { status: 409 })

    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>
    const from = { firstName: clean(b.firstName, 40), lastName: clean(b.lastName, 40), email: clean(b.email, 120), phone: clean(b.phone, 20), street: clean(b.street, 120), postalCode: clean(b.postalCode, 5), city: clean(b.city, 60) }
    if (from.firstName.length < 2 || from.lastName.length < 2) return NextResponse.json({ error: 'Indique ton prénom et ton nom.' }, { status: 400 })
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(from.email)) return NextResponse.json({ error: 'E-mail non valide.' }, { status: 400 })
    const dropoffRaw = clean(b.dropoffCode, 20)
    const dropoffCode = /^[A-Za-z0-9-]{2,20}$/.test(dropoffRaw) ? dropoffRaw : undefined
    const fromPhone = frenchMobile(from.phone)
    if (!fromPhone) return NextResponse.json({ error: 'Numéro de mobile français requis (06 ou 07).' }, { status: 400 })
    if (from.street.length < 3 || !/^\d{5}$/.test(from.postalCode) || from.city.length < 2) return NextResponse.json({ error: 'Adresse incomplète.' }, { status: 400 })

    // Le destinataire (acheteur) et son point relais viennent de la demande de livraison.
    const label = String(s.relay_label || '')
    const relayCode = (label.match(/\(([A-Za-z0-9-]+)\)\s*$/) || [])[1]
    if (!relayCode) return NextResponse.json({ error: 'Le point relais de l’acheteur n’a pas de code : il doit le choisir sur la carte.' }, { status: 400 })
    const toPhone = frenchMobile(String(s.phone || ''))
    if (!toPhone || !s.email) return NextResponse.json({ error: 'Coordonnées de l’acheteur incomplètes (mobile et e-mail).' }, { status: 400 })
    const [toFirst, ...toRest] = String(s.recipient_name || '').trim().split(/\s+/)
    const street = (label.split(' — ')[1] || '').split(',')[0].trim() || 'Point relais'

    const created = await createOrder({
      from: { ...from, phone: fromPhone },
      to: { firstName: toFirst || 'Client', lastName: toRest.join(' ') || toFirst || 'Client', email: String(s.email), phone: toPhone, street, postalCode: String(s.postal_code || ''), city: String(s.city || '') },
      relayCode, dropoffCode, value: Number(s.declared_value) || 1,
    })
    if (!created.ok) return NextResponse.json({ error: created.error }, { status: 422 })
    await supabaseAdmin.from('shipments').update({ boxtal_order_id: created.id, updated_at: new Date().toISOString() }).eq('id', id)
    return NextResponse.json({ ok: true, orderId: created.id })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
