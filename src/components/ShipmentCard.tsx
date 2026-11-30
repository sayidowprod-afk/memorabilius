'use client'
import ShipLabelPanel from '@/components/ShipLabelPanel'
import RelayPicker from '@/components/RelayPicker'
import { useState } from 'react'
import { CARRIERS, STATUS_LABEL, disclaimer, disclaimerShort, carrierAdvice, type Shipment } from '@/lib/shipping'
import { translate } from '@/lib/i18nFeature'
import { currentLang } from '@/lib/uiLocale'
import { fmtPrice } from '@/lib/marketplace'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  recipientTitle: ['Fiche destinataire', 'Recipient sheet', 'Empfängerblatt', 'Ficha del destinatario', 'Scheda destinatario'],
  dropTitle: ['Où déposer le colis', 'Where to drop off the parcel', 'Wo du das Paket abgibst', 'Dónde dejar el paquete', 'Dove lasciare il pacco'],
  dropHint: ['Cherche ton adresse pour voir les points de dépôt près de chez toi, avec leurs horaires.', 'Search your address to see drop-off points near you, with their opening hours.', 'Suche deine Adresse, um Abgabestellen in deiner Nähe mit Öffnungszeiten zu sehen.', 'Busca tu dirección para ver los puntos de entrega cerca de ti, con sus horarios.', 'Cerca il tuo indirizzo per vedere i punti di deposito vicino a te, con i loro orari.'],
  dropChosen: ['Dépôt : ', 'Drop-off: ', 'Abgabe: ', 'Depósito: ', 'Deposito: '],
  recipientH: ['DESTINATAIRE', 'RECIPIENT', 'EMPFÄNGER', 'DESTINATARIO', 'DESTINATARIO'],
  refMemo: ['Réf. Memorabilius {r}', 'Memorabilius ref. {r}', 'Memorabilius-Ref. {r}', 'Ref. Memorabilius {r}', 'Rif. Memorabilius {r}'],
  relayPoint: ['Point relais : {x}', 'Pickup point: {x}', 'Abholstelle: {x}', 'Punto de recogida: {x}', 'Punto di ritiro: {x}'],
  tel: ['Tél. {x}', 'Tel. {x}', 'Tel. {x}', 'Tel. {x}', 'Tel. {x}'],
  prepare: ['📦 Préparer l’envoi', '📦 Prepare the shipment', '📦 Sendung vorbereiten', '📦 Preparar el envío', '📦 Prepara la spedizione'],
  close: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  atHome: [' · à domicile', ' · home delivery', ' · Hauslieferung', ' · a domicilio', ' · a domicilio'],
  relayMode: [' · point relais / retrait', ' · pickup point', ' · Abholstelle', ' · punto de recogida', ' · punto di ritiro'],
  addressErased: ['Adresse effacée (données personnelles supprimées 30 jours après la livraison).', 'Address erased (personal data deleted 30 days after delivery).', 'Adresse gelöscht (personenbezogene Daten werden 30 Tage nach der Lieferung gelöscht).', 'Dirección borrada (datos personales eliminados 30 días después de la entrega).', 'Indirizzo cancellato (dati personali eliminati 30 giorni dopo la consegna).'],
  recipientLbl: ['Destinataire', 'Recipient', 'Empfänger', 'Destinatario', 'Destinatario'],
  copied: ['✓ Copié', '✓ Copied', '✓ Kopiert', '✓ Copiado', '✓ Copiato'],
  copyAddress: ['📋 Copier l’adresse', '📋 Copy the address', '📋 Adresse kopieren', '📋 Copiar la dirección', '📋 Copia l’indirizzo'],
  printSheet: ['🖨️ Imprimer la fiche', '🖨️ Print the sheet', '🖨️ Blatt drucken', '🖨️ Imprimir la ficha', '🖨️ Stampa la scheda'],
  howTo: ['Comment faire', 'How to do it', 'So geht’s', 'Cómo hacerlo', 'Come fare'],
  important: ['Important.', 'Important.', 'Wichtig.', 'Importante.', 'Importante.'],
  sendAfterPay: ['N’envoie la carte qu’une fois le paiement reçu, à tes propres risques.', 'Only send the card once the payment is received, at your own risk.', 'Sende die Karte erst, wenn die Zahlung eingegangen ist, auf eigenes Risiko.', 'Envía la carta solo cuando hayas recibido el pago, bajo tu propio riesgo.', 'Spedisci la carta solo dopo aver ricevuto il pagamento, a tuo rischio.'],
  trackingLabel: ['Numéro de suivi (une fois le colis déposé)', 'Tracking number (once the parcel is dropped off)', 'Sendungsnummer (sobald das Paket abgegeben ist)', 'Número de seguimiento (una vez dejado el paquete)', 'Numero di tracciamento (una volta consegnato il pacco)'],
  trackingPh: ['ex : 6A12345678901', 'e.g. 6A12345678901', 'z. B. 6A12345678901', 'ej.: 6A12345678901', 'es.: 6A12345678901'],
  saving: ['Enregistrement…', 'Saving…', 'Wird gespeichert…', 'Guardando…', 'Salvataggio…'],
  markShipped: ['✓ Marquer comme envoyé', '✓ Mark as shipped', '✓ Als versendet markieren', '✓ Marcar como enviado', '✓ Segna come spedito'],
  buyerNotified: ['L’acheteur est prévenu par message et notification. Tu peux marquer « envoyé » sans numéro et l’ajouter par message.', 'The buyer is notified by message and notification. You can mark it “shipped” without a number and add it by message.', 'Der Käufer wird per Nachricht und Benachrichtigung informiert. Du kannst „versendet“ ohne Nummer markieren und sie per Nachricht nachreichen.', 'Se avisa al comprador por mensaje y notificación. Puedes marcar «enviado» sin número y añadirlo por mensaje.', 'L’acquirente viene avvisato con un messaggio e una notifica. Puoi segnare «spedito» senza numero e aggiungerlo con un messaggio.'],
  delivery: ['📦 Livraison', '📦 Delivery', '📦 Lieferung', '📦 Entrega', '📦 Consegna'],
  homeSimple: ['à domicile', 'home delivery', 'Hauslieferung', 'a domicilio', 'a domicilio'],
  relaySimple: ['point relais / retrait', 'pickup point', 'Abholstelle', 'punto de recogida', 'punto di ritiro'],
  addressErased2: ['Adresse effacée (données supprimées 30 jours après la livraison).', 'Address erased (data deleted 30 days after delivery).', 'Adresse gelöscht (Daten werden 30 Tage nach der Lieferung gelöscht).', 'Dirección borrada (datos eliminados 30 días después de la entrega).', 'Indirizzo cancellato (dati eliminati 30 giorni dopo la consegna).'],
  tracking: ['Suivi :', 'Tracking:', 'Sendungsverfolgung:', 'Seguimiento:', 'Tracciamento:'],
  track: ['Suivre ↗', 'Track ↗', 'Verfolgen ↗', 'Seguir ↗', 'Segui ↗'],
  refuse: ['Refuser', 'Decline', 'Ablehnen', 'Rechazar', 'Rifiuta'],
  cancelRequest: ['Annuler la demande', 'Cancel the request', 'Anfrage abbrechen', 'Cancelar la solicitud', 'Annulla la richiesta'],
  received: ['✓ J’ai reçu la carte', '✓ I received the card', '✓ Ich habe die Karte erhalten', '✓ He recibido la carta', '✓ Ho ricevuto la carta'],
  shipCostBuyer: ['Frais d’envoi à la charge de l’acheteur : à convenir avec lui avant d’envoyer.', 'Shipping costs are paid by the buyer: agree on them with him before sending.', 'Die Versandkosten trägt der Käufer: Vereinbare sie vor dem Versand mit ihm.', 'Los gastos de envío corren a cargo del comprador: acuérdalos con él antes de enviar.', 'Le spese di spedizione sono a carico dell’acquirente: concordale con lui prima di spedire.'],
  payBetween: ['Paiement et frais d’envoi : à régler entre vous.', 'Payment and shipping costs: to be settled between you.', 'Zahlung und Versandkosten: unter euch zu regeln.', 'Pago y gastos de envío: a resolver entre vosotros.', 'Pagamento e spese di spedizione: da regolare tra voi.'],
})

export type ShipmentAction = 'ship' | 'received' | 'cancel'

const STATUS_COLOR: Record<Shipment['status'], string> = { requested: '#e67e22', shipped: '#003DA6', delivered: '#27ae60', cancelled: '#999' }

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))

export function addressLines(s: Shipment): string[] {
  const lines: string[] = []
  if (s.recipient_name) lines.push(s.recipient_name)
  if (s.delivery_mode === 'relay' && s.relay_label) lines.push(translate(['Point relais : {x}', 'Pickup point: {x}', 'Abholstelle: {x}', 'Punto de recogida: {x}', 'Punto di ritiro: {x}'], currentLang(), { x: s.relay_label }))
  if (s.address_line1) lines.push(s.address_line1)
  if (s.address_line2) lines.push(s.address_line2)
  if (s.postal_code || s.city) lines.push(`${s.postal_code || ''} ${s.city || ''}`.trim())
  if (s.phone) lines.push(translate(['Tél. {x}', 'Tel. {x}', 'Tel. {x}', 'Tel. {x}', 'Tel. {x}'], currentLang(), { x: s.phone }))
  if (s.email) lines.push(s.email)
  return lines
}

// Fiche destinataire imprimable (pour écrire à la main sur une enveloppe ou aider à saisir l'envoi chez le transporteur).
function printRecipient(s: Shipment) {
  const w = window.open('', '_blank', 'width=640,height=700')
  if (!w) return
  const lines = addressLines(s).map(l => `<div>${esc(l)}</div>`).join('')
  w.document.write(`<!doctype html><html lang="${currentLang()}"><head><meta charset="utf-8"><title>${translate(['Fiche destinataire', 'Recipient sheet', 'Empfängerblatt', 'Ficha del destinatario', 'Scheda destinatario'], currentLang())}</title>
<style>body{font-family:system-ui,sans-serif;padding:32px;color:#111}h1{font-size:14px;color:#666;margin:0 0 18px;font-weight:600}
.box{border:2px solid #111;padding:22px 26px;font-size:20px;line-height:1.55;max-width:420px}.ref{margin-top:18px;font-size:12px;color:#777}</style></head>
<body><h1>${translate(['DESTINATAIRE', 'RECIPIENT', 'EMPFÄNGER', 'DESTINATARIO', 'DESTINATARIO'], currentLang())} — ${esc(CARRIERS[s.carrier].label)}</h1><div class="box">${lines}</div>
<div class="ref">${esc(translate(['Réf. Memorabilius {r}', 'Memorabilius ref. {r}', 'Memorabilius-Ref. {r}', 'Ref. Memorabilius {r}', 'Rif. Memorabilius {r}'], currentLang(), { r: s.id.slice(0, 8) }))}</div><script>window.onload=function(){window.print()}<\/script></body></html>`)
  w.document.close()
}

const copy = async (text: string) => { try { await navigator.clipboard.writeText(text) } catch { /* presse-papiers indisponible */ } }

// ── Fiche « Préparer l'envoi » (vendeur) ─────────────────────────────────────────────────────────────────────────────
export function ShipSheet({ shipment: s, dark, busy, onClose, onShip, simulate, hideLabel }: {
  shipment: Shipment; dark: boolean; busy: boolean; onClose: () => void; onShip: (tracking: string) => void; simulate?: boolean; hideLabel?: boolean
}) {
  const T = useT()
  const [tracking, setTracking] = useState('')
  const [copied, setCopied] = useState(false)
  const [drop, setDrop] = useState<{ label: string; code: string } | null>(null)
  const c = CARRIERS[s.carrier]
  const lines = addressLines(s)
  const bg = dark ? '#16202e' : '#fff', text = dark ? '#eee' : '#1a1a1a', sub = dark ? '#9aa7b8' : '#666', border = dark ? '#2a3a5a' : '#d6def2'
  const btn: React.CSSProperties = { padding: '9px 14px', borderRadius: 8, border: `1px solid ${border}`, background: 'transparent', color: text, fontWeight: 700, fontSize: 13, cursor: 'pointer' }
  const advice = carrierAdvice(s.declared_value)
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: bg, color: text, borderRadius: 14, width: '100%', maxWidth: 520, maxHeight: '92vh', overflowY: 'auto', padding: 20, boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <b style={{ fontSize: 16 }}>{T('prepare')}</b>
          <button onClick={onClose} aria-label={T('close')} style={{ ...btn, padding: '4px 10px' }}>✕</button>
        </div>
        <div style={{ fontSize: 13, color: sub, marginBottom: 14 }}>{c.label}{s.delivery_mode === 'relay' ? T('relayMode') : T('atHome')}</div>

        <div style={{ border: `1.5px solid ${border}`, borderRadius: 10, padding: 14, marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: sub, marginBottom: 6 }}>{T('recipientLbl')}</div>
          {lines.length ? lines.map((l, i) => <div key={i} style={{ fontSize: 15, fontWeight: i === 0 ? 800 : 500, lineHeight: 1.5 }}>{l}</div>)
            : <div style={{ fontSize: 13, color: sub }}>{T('addressErased')}</div>}
          {s.delivery_mode === 'relay' && s.relay_lat != null && s.relay_lng != null && (
          <div style={{ marginTop: 6 }}><a href={`https://www.openstreetmap.org/?mlat=${s.relay_lat}&mlon=${s.relay_lng}#map=17/${s.relay_lat}/${s.relay_lng}`} target="_blank" rel="noopener noreferrer" style={{ color: dark ? '#7aa7ff' : '#003DA6', fontWeight: 700 }}>{translate(['Voir le point sur la carte ↗', 'View the point on the map ↗', 'Stelle auf der Karte ansehen ↗', 'Ver el punto en el mapa ↗', 'Vedi il punto sulla mappa ↗'], currentLang())}</a></div>
        )}
          {lines.length > 0 && (
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button style={btn} onClick={async () => { await copy(lines.join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1800) }}>{copied ? T('copied') : T('copyAddress')}</button>
              <button style={btn} onClick={() => printRecipient(s)}>{T('printSheet')}</button>
            </div>
          )}
        </div>

        {s.carrier !== 'laposte_lettre_suivie' && (
          <div style={{ border: `1.5px solid ${border}`, borderRadius: 10, padding: 14, marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: sub, marginBottom: 4 }}>{T('dropTitle')}</div>
            <p style={{ fontSize: 12.5, color: sub, margin: '0 0 2px' }}>{T('dropHint')}</p>
            <RelayPicker carrier={s.carrier} dark={dark} chosen={drop ? { lat: 0, lng: 0 } : null}
              onChoose={r => { const code = (r.label.match(/\(([A-Za-z0-9-]+)\)\s*$/) || [])[1]; setDrop({ label: r.label, code: code || '' }) }} />
            {drop && <div style={{ fontSize: 12.5, marginTop: 8 }}>{T('dropChosen')}<b>{drop.label}</b></div>}
          </div>
        )}

        {!hideLabel && s.carrier === 'mondial_relay' && s.delivery_mode === 'relay' && <ShipLabelPanel shipment={s} dark={dark} onTracking={setTracking} simulate={simulate} dropoff={drop && drop.code ? drop : null} />}

        {advice && <div style={{ fontSize: 12.5, background: dark ? '#2a2417' : '#fff7e0', border: '1px solid #f0d58a', borderRadius: 8, padding: '8px 12px', marginBottom: 14 }}>💡 {advice}</div>}

        <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: sub, marginBottom: 6 }}>{T('howTo')}</div>
        <ol style={{ margin: '0 0 12px', paddingLeft: 20, fontSize: 13.5, lineHeight: 1.55 }}>
          {c.steps.map((st, i) => <li key={i} style={{ marginBottom: 4 }}>{st}</li>)}
        </ol>
        <a href={c.createUrl} target="_blank" rel="noopener noreferrer"
          style={{ display: 'inline-block', ...btn, textDecoration: 'none', background: '#003DA6', color: '#fff', border: 'none', marginBottom: 16 }}>
          {c.createLabel} ↗
        </a>

        <div style={{ fontSize: 12, lineHeight: 1.5, background: dark ? '#2a2417' : '#fff7e0', border: '1px solid #f0d58a', borderRadius: 8, padding: '9px 12px', marginBottom: 14 }}>
          ⚠️ <b>{T('important')}</b> {disclaimer()}{' '}{T('sendAfterPay')}
        </div>

        <div style={{ borderTop: `1px solid ${border}`, paddingTop: 14 }}>
          <label style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: sub, display: 'block', marginBottom: 6 }}>{T('trackingLabel')}</label>
          <input value={tracking} onChange={e => setTracking(e.target.value)} placeholder={T('trackingPh')}
            style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${border}`, background: dark ? '#0f1824' : '#fff', color: text, fontSize: 14 }} />
          <button disabled={busy} onClick={() => onShip(tracking.trim())}
            style={{ ...btn, width: '100%', marginTop: 10, background: '#27ae60', color: '#fff', border: 'none', opacity: busy ? 0.6 : 1 }}>
            {busy ? T('saving') : T('markShipped')}
          </button>
          <div style={{ fontSize: 11.5, color: sub, marginTop: 8 }}>{T('buyerNotified')}</div>
        </div>
      </div>
    </div>
  )
}

// ── Bulle de livraison dans la conversation ──────────────────────────────────────────────────────────────────────────
export default function ShipmentCard({ shipment: s, role, dark, busy, onAction, onOpenSheet }: {
  shipment: Shipment; role: 'buyer' | 'seller'; dark: boolean; busy: boolean
  onAction: (a: ShipmentAction) => void; onOpenSheet: () => void
}) {
  const T = useT()
  const c = CARRIERS[s.carrier]
  const lines = addressLines(s)
  const bg = dark ? '#1e2a3a' : '#f0f4ff', border = dark ? '#2a3a5a' : '#c5d5ff', text = dark ? '#eee' : '#1a1a1a', sub = dark ? '#9aa7b8' : '#666'
  const btn: React.CSSProperties = { padding: '8px 14px', borderRadius: 8, border: 'none', fontWeight: 800, fontSize: 13, cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1 }
  return (
    <div style={{ background: bg, border: `1.5px solid ${border}`, borderRadius: 14, padding: 14, width: '100%', maxWidth: 420, color: text, boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 12, fontWeight: 800, color: dark ? '#7aa7ff' : '#003DA6' }}>{T('delivery')}</span>
        <span style={{ fontSize: 11, fontWeight: 800, color: dark && s.status === 'shipped' ? '#7aa7ff' : STATUS_COLOR[s.status] }}>{STATUS_LABEL[s.status]}</span>
      </div>

      {s.cards.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
          {s.cards.slice(0, 6).map(card => (
            <div key={card.id} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {/* Pas d'arrondi sur la carte elle-même */}
              {card.image
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={card.image} alt="" style={{ width: 34, height: 48, objectFit: 'cover', borderRadius: 0, flexShrink: 0 }} />
                : <div style={{ width: 34, height: 48, background: dark ? '#0f1824' : '#dde4f5', flexShrink: 0 }} />}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.25 }}>{card.nom}</div>
                <div style={{ fontSize: 11.5, color: sub }}>{[card.annee, card.marque].filter(Boolean).join(' · ')}</div>
              </div>
              {card.prix != null && <div style={{ fontSize: 13, fontWeight: 800 }}>{fmtPrice(card.prix)}</div>}
            </div>
          ))}
        </div>
      )}
      {s.note && <div style={{ fontSize: 12.5, color: sub, marginBottom: 10, fontStyle: 'italic' }}>« {s.note} »</div>}

      <div style={{ fontSize: 13, marginBottom: 4 }}><b>{c.label}</b> · {s.delivery_mode === 'relay' ? T('relaySimple') : T('homeSimple')}</div>
      <div style={{ fontSize: 12.5, color: sub, lineHeight: 1.5, marginBottom: 10 }}>
        {lines.length ? lines.map((l, i) => <div key={i}>{l}</div>) : <i>{T('addressErased2')}</i>}
        {s.delivery_mode === 'relay' && s.relay_lat != null && s.relay_lng != null && (
          <div><a href={`https://www.openstreetmap.org/?mlat=${s.relay_lat}&mlon=${s.relay_lng}#map=17/${s.relay_lat}/${s.relay_lng}`} target="_blank" rel="noopener noreferrer" style={{ color: dark ? '#7aa7ff' : '#003DA6', fontWeight: 700 }}>{translate(['Voir le point sur la carte ↗', 'View the point on the map ↗', 'Stelle auf der Karte ansehen ↗', 'Ver el punto en el mapa ↗', 'Vedi il punto sulla mappa ↗'], currentLang())}</a></div>
        )}
      </div>

      {s.tracking_number && (
        <div style={{ fontSize: 13, marginBottom: 10 }}>
          {T('tracking')} <b>{s.tracking_number}</b>{' '}
          <a href={c.trackUrl(s.tracking_number, s.postal_code)} target="_blank" rel="noopener noreferrer" style={{ color: dark ? '#7aa7ff' : '#003DA6', fontWeight: 700 }}>{T('track')}</a>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {role === 'seller' && s.status === 'requested' && (
          <>
            <button style={{ ...btn, background: '#003DA6', color: '#fff' }} disabled={busy} onClick={onOpenSheet}>{T('prepare')}</button>
            <button style={{ ...btn, background: 'transparent', color: sub, border: `1px solid ${border}` }} disabled={busy} onClick={() => onAction('cancel')}>{T('refuse')}</button>
          </>
        )}
        {role === 'buyer' && s.status === 'requested' && (
          <button style={{ ...btn, background: 'transparent', color: sub, border: `1px solid ${border}` }} disabled={busy} onClick={() => onAction('cancel')}>{T('cancelRequest')}</button>
        )}
        {role === 'buyer' && s.status === 'shipped' && (
          <button style={{ ...btn, background: '#27ae60', color: '#fff' }} disabled={busy} onClick={() => onAction('received')}>{T('received')}</button>
        )}
      </div>
      {role === 'seller' && s.status === 'requested' && <div style={{ fontSize: 11.5, color: sub, marginTop: 8 }}>{T('shipCostBuyer')}</div>}
      <div style={{ fontSize: 11, color: sub, marginTop: 8 }}>{disclaimerShort()} {T('payBetween')}</div>
    </div>
  )
}
