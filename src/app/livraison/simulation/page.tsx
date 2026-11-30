'use client'
// Simulateur de livraison (développement seulement) : on passe la commande comme acheteur (/livraison?demo=1&sim=1), puis on voit la suite côté vendeur
// (bordereau de TEST réel chez Boxtal) et côté acheteur, avec les messages et notifications qui seraient envoyés. Rien n'est lu ni écrit dans la base.
import { useEffect, useState } from 'react'
import { notFound } from 'next/navigation'
import { useTheme } from '@/lib/ThemeContext'
import ShipmentCard, { ShipSheet, type ShipmentAction } from '@/components/ShipmentCard'
import { shipmentPush } from '@/lib/pushTranslations'
import type { Shipment } from '@/lib/shipping'

interface Saved {
  input: { carrier: Shipment['carrier']; deliveryMode: Shipment['delivery_mode']; note: string; recipientName: string; addressLine1: string; addressLine2: string; postalCode: string; city: string; phone: string; email: string; relayLabel: string; relayLat: number | null; relayLng: number | null }
  cards: { id: string; nom: string; annee: string | null; marque: string | null; image_recto: string | null; prix_vente: number | null }[]
  declared: number | null
  sellerName: string
}
type Role = 'buyer' | 'seller'
interface Msg { from: Role; text: string }
interface Notif { to: Role; title: string; body: string }

export default function Simulation() {
  if (process.env.NODE_ENV === 'production') notFound()
  const { dark } = useTheme()
  const [saved, setSaved] = useState<Saved | null | undefined>(undefined)
  const [s, setS] = useState<Shipment | null>(null)
  const [viewer, setViewer] = useState<Role>('seller')
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [notifs, setNotifs] = useState<Notif[]>([])
  const [sheet, setSheet] = useState(false)
  const [auto, setAuto] = useState(false) // bordereau automatique Boxtal (en réserve) : désactivé par défaut, comme en ligne

  useEffect(() => {
    let sv: Saved | null = null
    try { sv = JSON.parse(localStorage.getItem('sim_shipment') || 'null') } catch { sv = null }
    setSaved(sv)
    if (!sv) return
    const v = sv.input, now = new Date().toISOString()
    setS({
      id: 'sim00000-0000-0000-0000-000000000000', buyer_id: 'buyer', seller_id: 'seller',
      cards: sv.cards.map(c => ({ id: c.id, nom: c.nom, annee: c.annee, marque: c.marque, image: c.image_recto, prix: c.prix_vente })),
      note: v.note || null, declared_value: sv.declared, carrier: v.carrier, delivery_mode: v.deliveryMode, recipient_name: v.recipientName,
      address_line1: v.addressLine1 || null, address_line2: v.addressLine2 || null, postal_code: v.postalCode, city: v.city, country: 'FR',
      phone: v.phone, email: v.email, relay_label: v.relayLabel || null, relay_lat: v.relayLat, relay_lng: v.relayLng,
      status: 'requested', tracking_number: null, shipped_at: null, delivered_at: null, created_at: now, updated_at: now,
    })
    const p = shipmentPush('fr', 'requested', v.recipientName || 'L’acheteur')
    setNotifs([{ to: 'seller', ...p }])
  }, [])

  if (saved === undefined) return null
  if (!saved || !s) {
    return (
      <div style={{ maxWidth: 520, margin: '40px auto', padding: 16, textAlign: 'center' }}>
        <h1 style={{ fontSize: 22 }}>Simulateur de livraison</h1>
        <p style={{ opacity: .8 }}>Commence par passer une commande comme acheteur : remplis la page de livraison, puis tu arriveras ici côté vendeur.</p>
        <a href="/livraison?demo=1&sim=1" style={{ display: 'inline-block', padding: '12px 18px', borderRadius: 10, background: '#003DA6', color: '#fff', fontWeight: 800, textDecoration: 'none' }}>Passer une commande test →</a>
        <div style={{ margin: '14px 0 6px', opacity: .7, fontSize: 13 }}>ou</div>
        <button onClick={() => {
          try { localStorage.setItem('sim_shipment', JSON.stringify({ input: { carrier: 'mondial_relay', deliveryMode: 'relay', note: '', recipientName: 'Paul Acheteur', addressLine1: '', addressLine2: '', postalCode: '59300', city: 'VALENCIENNES', phone: '06 98 76 54 32', email: 'acheteur@example.com', relayLabel: 'IRISH COFFEE — 10 RUE DU COLLEGE, 59300 VALENCIENNES (78866)', relayLat: 50.36, relayLng: 3.52 }, cards: [{ id: '1', nom: 'Patrick Ewing', annee: '2009-10', marque: 'Upper Deck', image_recto: null, prix_vente: 25 }, { id: '2', nom: 'Walt Frazier', annee: '2010', marque: 'Topps Heritage', image_recto: null, prix_vente: 12.5 }], declared: 37.5, sellerName: 'Chapi - KnicksTogether' })) } catch { /* ignore */ }
          location.reload()
        }} style={{ padding: '11px 16px', borderRadius: 10, border: '1.5px solid #3a4a8a', background: 'transparent', color: 'inherit', fontWeight: 800, cursor: 'pointer' }}>Voir directement avec une commande d’exemple</button>
      </div>
    )
  }

  const sellerName = saved.sellerName || 'Le vendeur'
  const buyerName = saved.input.recipientName || 'L’acheteur'
  const addNotif = (to: Role, ev: 'requested' | 'shipped' | 'delivered' | 'cancelled', actor: string) => setNotifs(n => [...n, { to, ...shipmentPush('fr', ev, actor) }])
  const stamp = () => new Date().toISOString()

  const ship = (tracking: string) => {
    setS(x => x && { ...x, status: 'shipped', tracking_number: tracking || null, shipped_at: stamp() })
    setMsgs(m => [...m, { from: 'seller', text: `🚚 J'ai expédié ta carte !${tracking ? ` Numéro de suivi : ${tracking}` : ''}` }])
    addNotif('buyer', 'shipped', sellerName)
    setSheet(false); setViewer('buyer')
  }
  const act = (a: ShipmentAction) => {
    if (a === 'received') {
      setS(x => x && { ...x, status: 'delivered', delivered_at: stamp() })
      setMsgs(m => [...m, { from: 'buyer', text: '✅ Bien reçu, merci !' }]); addNotif('seller', 'delivered', buyerName)
    } else if (a === 'cancel') {
      setS(x => x && { ...x, status: 'cancelled' })
      setMsgs(m => [...m, { from: viewer, text: '❌ Demande de livraison annulée.' }]); addNotif(viewer === 'buyer' ? 'seller' : 'buyer', 'cancelled', viewer === 'buyer' ? buyerName : sellerName)
    }
  }
  const restart = () => { try { localStorage.removeItem('sim_shipment') } catch { /* ignore */ } location.href = '/livraison?demo=1&sim=1' }

  const hint: Record<Shipment['status'], string> = {
    requested: 'Étape 2 : le vendeur a reçu la demande. Ouvre « Préparer l’envoi », crée le bordereau de test, puis « Marquer comme expédié ».',
    shipped: 'Étape 3 : l’acheteur voit le colis expédié avec son suivi. Il confirme la réception quand il l’a.',
    delivered: 'Terminé : l’acheteur a confirmé. Les cartes passeraient en « vendue » dans la galerie du vendeur.',
    cancelled: 'La demande a été annulée avant l’expédition.',
  }
  const border = dark ? '#2a3a5a' : '#d6def2', sub = dark ? '#9aa7b8' : '#666'
  const tab = (r: Role, label: string) => (
    <button onClick={() => setViewer(r)} style={{ flex: 1, padding: '10px 8px', border: 0, cursor: 'pointer', fontWeight: 800, fontSize: 14, background: viewer === r ? '#003DA6' : 'transparent', color: viewer === r ? '#fff' : 'inherit' }}>{label}</button>
  )

  return (
    <div style={{ maxWidth: 520, margin: '0 auto', padding: 16 }}>
      <h1 style={{ fontSize: 20, margin: '0 0 4px' }}>Simulateur de livraison</h1>
      <p style={{ fontSize: 12.5, color: sub, margin: '0 0 12px' }}>Simulation locale : rien n’est enregistré ni envoyé. Seul le bordereau est une vraie commande de test chez Boxtal (jamais facturée).</p>

      <div style={{ background: dark ? '#1c2b44' : '#eaf0ff', border: `1px solid ${border}`, borderRadius: 10, padding: '10px 12px', fontSize: 13.5, marginBottom: 12 }}>{hint[s.status]}</div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: sub, marginBottom: 12, cursor: 'pointer' }}><input type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} />Montrer aussi le bordereau automatique Boxtal (en réserve, serveur de test)</label>

      <div style={{ display: 'flex', border: `1.5px solid ${border}`, borderRadius: 10, overflow: 'hidden', marginBottom: 14 }}>
        {tab('buyer', `Vue acheteur (${buyerName})`)}{tab('seller', `Vue vendeur (${sellerName})`)}
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        <ShipmentCard shipment={s} role={viewer} dark={dark} busy={false} onAction={act} onOpenSheet={() => setSheet(true)} />
        {msgs.map((m, i) => (
          <div key={i} style={{ alignSelf: m.from === viewer ? 'end' : 'start', justifySelf: m.from === viewer ? 'end' : 'start', maxWidth: '80%', padding: '9px 12px', borderRadius: 12, background: m.from === viewer ? '#003DA6' : (dark ? '#1e2a3a' : '#eee'), color: m.from === viewer ? '#fff' : 'inherit', fontSize: 14 }}>
            <small style={{ display: 'block', opacity: .7, fontSize: 11 }}>{m.from === 'buyer' ? buyerName : sellerName}</small>{m.text}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18, border: `1px solid ${border}`, borderRadius: 10, padding: 12 }}>
        <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 6 }}>🔔 Notifications envoyées (cloche et push)</div>
        {notifs.map((n, i) => (
          <div key={i} style={{ fontSize: 13, padding: '6px 0', borderTop: i ? `1px solid ${border}` : 0 }}>
            <span style={{ color: sub }}>→ {n.to === 'seller' ? `Vendeur (${sellerName})` : `Acheteur (${buyerName})`} · </span><b>{n.title}</b> — {n.body}
          </div>
        ))}
      </div>

      <button onClick={restart} style={{ marginTop: 16, padding: '10px 14px', borderRadius: 8, border: `1px solid ${border}`, background: 'transparent', color: 'inherit', fontWeight: 700, cursor: 'pointer' }}>↺ Recommencer une commande test</button>

      {sheet && <ShipSheet shipment={s} dark={dark} busy={false} onClose={() => setSheet(false)} onShip={ship} simulate hideLabel={!auto} />}
    </div>
  )
}
