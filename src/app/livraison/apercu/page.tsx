'use client'
// Aperçu (développement seulement) : la carte de livraison dans la conversation, côté vendeur et côté acheteur, à chaque étape. Fausses données, rien n'est lu ni envoyé.
import { useState } from 'react'
import { notFound } from 'next/navigation'
import { useTheme } from '@/lib/ThemeContext'
import ShipmentCard, { ShipSheet } from '@/components/ShipmentCard'
import ShipLabelPanel from '@/components/ShipLabelPanel'
import type { Shipment } from '@/lib/shipping'

const base: Shipment = {
  id: 'demo0000-0000-0000-0000-000000000000', buyer_id: 'b', seller_id: 's',
  cards: [{ id: '1', nom: 'Patrick Ewing', annee: '2009-10', marque: 'Upper Deck', image: null, prix: 25 }, { id: '2', nom: 'Walt Frazier', annee: '2010', marque: 'Topps Heritage', image: null, prix: 12.5 }],
  note: null, declared_value: 37.5, carrier: 'mondial_relay', delivery_mode: 'relay', recipient_name: 'Prénom Nom',
  address_line1: null, address_line2: null, postal_code: '75004', city: 'Paris', country: 'FR', phone: '06 12 34 56 78', email: 'prenom@exemple.fr',
  relay_label: 'Tabac de la Mairie — 12 rue de Rivoli, 75004 Paris', relay_lat: 48.8558, relay_lng: 2.3577, status: 'requested', tracking_number: null,
  shipped_at: null, delivered_at: null, created_at: '2026-11-30T12:00:00Z', updated_at: '2026-11-30T12:00:00Z',
}

function EssaiBordereau() {
  const [state, setState] = useState<'idle' | 'busy' | { orderId: string; label: { url: string } | null; tracking: { trackingNumber: string | null; message: string | null } | null } | { error: string }>('idle')
  const go = async () => {
    setState('busy')
    try {
      const r = await fetch('/api/dev-boxtal-test', { method: 'POST' })
      const j = await r.json()
      setState(r.ok ? j : { error: j.error || 'Erreur' })
    } catch { setState({ error: 'Erreur réseau' }) }
  }
  return (
    <div style={{ border: '1.5px solid #3a4a8a', borderRadius: 10, padding: 14 }}>
      <div style={{ fontSize: 13, marginBottom: 8 }}>Crée une VRAIE commande de test chez Boxtal (serveur de test, fausses coordonnées, jamais facturée) et affiche le bordereau reçu.</div>
      <button onClick={go} disabled={state === 'busy'} style={{ padding: '10px 14px', borderRadius: 8, border: 'none', background: '#003DA6', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{state === 'busy' ? 'Création…' : 'Créer un bordereau de test'}</button>
      {typeof state === 'object' && 'error' in state && <div style={{ marginTop: 10, color: '#e74c3c' }}>{state.error}</div>}
      {typeof state === 'object' && 'orderId' in state && (
        <div style={{ marginTop: 10, fontSize: 13, lineHeight: 1.6 }}>
          Commande : <b>{state.orderId}</b><br />
          {state.label ? <a href={state.label.url} target="_blank" rel="noopener noreferrer" style={{ color: '#7aa7ff', fontWeight: 800 }}>Ouvrir le bordereau (PDF) ↗</a> : 'Bordereau pas encore prêt'}<br />
          Suivi : <b>{state.tracking?.trackingNumber || '—'}</b> · {state.tracking?.message || ''}
        </div>
      )}
    </div>
  )
}

export default function Apercu() {
  if (process.env.NODE_ENV === 'production') notFound()
  const { dark } = useTheme()
  const [sheet, setSheet] = useState(false)
  const none = () => {}
  const block = (title: string, children: React.ReactNode) => (
    <div style={{ marginBottom: 26 }}><div style={{ fontWeight: 800, margin: '0 0 8px', fontSize: 13, opacity: .7 }}>{title}</div>{children}</div>
  )
  return (
    <div style={{ maxWidth: 460, margin: '0 auto', padding: 16 }}>
      {block('VENDEUR — demande reçue', <ShipmentCard shipment={base} role="seller" dark={dark} busy={false} onAction={none} onOpenSheet={() => setSheet(true)} />)}
      {block('ACHETEUR — demande envoyée', <ShipmentCard shipment={base} role="buyer" dark={dark} busy={false} onAction={none} onOpenSheet={none} />)}
      {block('ACHETEUR — expédié', <ShipmentCard shipment={{ ...base, status: 'shipped', tracking_number: '12345678' }} role="buyer" dark={dark} busy={false} onAction={none} onOpenSheet={none} />)}
      {block('VENDEUR — livraison à domicile (Colissimo)', <ShipmentCard shipment={{ ...base, carrier: 'laposte_colissimo', delivery_mode: 'home', address_line1: '5 rue des Lilas', relay_label: null, relay_lat: null, relay_lng: null }} role="seller" dark={dark} busy={false} onAction={none} onOpenSheet={none} />)}
      {block('VENDEUR — bordereau automatique : 1. formulaire', <ShipLabelPanel shipment={base} dark={dark} onTracking={none} demo="form" />)}
      {block('VENDEUR — bordereau automatique : 2. en préparation', <ShipLabelPanel shipment={base} dark={dark} onTracking={none} demo="preparing" />)}
      {block('VENDEUR — bordereau automatique : 3. prêt', <ShipLabelPanel shipment={base} dark={dark} onTracking={none} demo="ready" />)}
      {block('BORDEREAU DE TEST RÉEL (serveur de test Boxtal)', <EssaiBordereau />)}
      {sheet && <ShipSheet shipment={base} dark={dark} busy={false} onClose={() => setSheet(false)} onShip={() => setSheet(false)} />}
    </div>
  )
}
