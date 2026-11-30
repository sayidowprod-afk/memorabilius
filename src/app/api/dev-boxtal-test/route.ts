import { NextRequest, NextResponse } from 'next/server'
import { labelsEnabled, boxtalIsSandbox, createOrder, getLabel, getTracking, frenchMobile } from '@/lib/boxtalShipping'

// Bordereau de TEST sur le serveur de test de Boxtal (jamais facturé), sans rien lire ni écrire dans la base. Développement seulement.
// POST sans corps : commande d'essai avec de fausses coordonnées. POST avec { from, to, relayCode, dropoffCode, value } : commande avec ces coordonnées
// (utilisée par le simulateur /livraison/simulation). GET ?order=… : relit le bordereau et le suivi.
const off = () => process.env.NODE_ENV === 'production' || !labelsEnabled() || !boxtalIsSandbox()
const str = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '')

export async function POST(req: NextRequest) {
  if (off()) return NextResponse.json({ error: 'Indisponible.' }, { status: 404 })
  const b = (await req.json().catch(() => null)) as Record<string, Record<string, unknown> | string | number | undefined> | null
  let input
  if (b && b.from && b.to) {
    const f = b.from as Record<string, unknown>, t = b.to as Record<string, unknown>
    const fromPhone = frenchMobile(str(f.phone, 20)), toPhone = frenchMobile(str(t.phone, 20))
    if (!fromPhone) return NextResponse.json({ error: 'Ton numéro doit être un mobile français (06 ou 07).' }, { status: 400 })
    if (!toPhone) return NextResponse.json({ error: 'Le numéro de l’acheteur doit être un mobile français (06 ou 07).' }, { status: 400 })
    if (!/^[A-Za-z0-9-]{2,20}$/.test(str(b.relayCode, 20))) return NextResponse.json({ error: 'Le point relais de l’acheteur n’a pas de code : il doit le choisir sur la carte.' }, { status: 400 })
    const dropRaw = str(b.dropoffCode, 20)
    input = {
      from: { firstName: str(f.firstName, 40), lastName: str(f.lastName, 40), email: str(f.email, 120), phone: fromPhone, street: str(f.street, 120), postalCode: str(f.postalCode, 5), city: str(f.city, 60) },
      to: { firstName: str(t.firstName, 40) || 'Client', lastName: str(t.lastName, 40) || 'Client', email: str(t.email, 120), phone: toPhone, street: str(t.street, 120) || 'Point relais', postalCode: str(t.postalCode, 5), city: str(t.city, 60) },
      relayCode: str(b.relayCode, 20), dropoffCode: /^[A-Za-z0-9-]{2,20}$/.test(dropRaw) ? dropRaw : undefined, value: Number(b.value) || 1,
    }
  } else {
    input = {
      from: { firstName: 'Jean', lastName: 'Vendeur', email: 'vendeur@example.com', phone: '33612345678', street: '10 rue de Rivoli', postalCode: '75004', city: 'Paris' },
      to: { firstName: 'Paul', lastName: 'Acheteur', email: 'acheteur@example.com', phone: '33698765432', street: '10 RUE DU COLLEGE', postalCode: '59300', city: 'VALENCIENNES' },
      relayCode: '78866', value: 37.5,
    }
  }
  const created = await createOrder(input)
  if (!created.ok) return NextResponse.json({ error: created.error }, { status: 422 })
  let label = null
  for (let i = 0; i < 6 && !label; i++) { label = await getLabel(created.id); if (!label) await new Promise(r => setTimeout(r, 2500)) }
  const tracking = await getTracking(created.id)
  return NextResponse.json({ orderId: created.id, label, tracking })
}

export async function GET(req: NextRequest) {
  if (off()) return NextResponse.json({ error: 'Indisponible.' }, { status: 404 })
  const id = req.nextUrl.searchParams.get('order') || ''
  if (!/^[A-Za-z0-9]{6,40}$/.test(id)) return NextResponse.json({ error: 'Commande invalide.' }, { status: 400 })
  const [label, tracking] = await Promise.all([getLabel(id), getTracking(id)])
  return NextResponse.json({ orderId: id, label, tracking })
}
