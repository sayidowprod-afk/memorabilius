'use client'
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { CARRIERS, disclaimer, validateShipmentInput, carrierAdvice, type Carrier, type DeliveryMode } from '@/lib/shipping'
import { fmtPrice } from '@/lib/marketplace'
import ModalShell from '@/components/ModalShell'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  ackToast: ['Coche la case pour confirmer que tu as compris que Memorabilius n’est pas responsable de la transaction.', 'Tick the box to confirm that you understand Memorabilius is not responsible for the transaction.', 'Hake das Kästchen an, um zu bestätigen, dass du verstanden hast, dass Memorabilius nicht für die Transaktion verantwortlich ist.', 'Marca la casilla para confirmar que entiendes que Memorabilius no es responsable de la transacción.', 'Spunta la casella per confermare di aver capito che Memorabilius non è responsabile della transazione.'],
  requestFail: ['Demande impossible.', 'Request not possible.', 'Anfrage nicht möglich.', 'Solicitud no posible.', 'Richiesta impossibile.'],
  requestSent: ['Demande envoyée au vendeur', 'Request sent to the seller', 'Anfrage an den Verkäufer gesendet', 'Solicitud enviada al vendedor', 'Richiesta inviata al venditore'],
  connFail: ['Connexion impossible. Réessaie.', 'Cannot connect. Try again.', 'Verbindung nicht möglich. Versuche es erneut.', 'No se puede conectar. Inténtalo de nuevo.', 'Impossibile connettersi. Riprova.'],
  title: ['📦 Organiser la livraison', '📦 Arrange the delivery', '📦 Lieferung organisieren', '📦 Organizar la entrega', '📦 Organizza la consegna'],
  sending: ['Envoi…', 'Sending…', 'Wird gesendet…', 'Enviando…', 'Invio…'],
  sendRequest: ['Envoyer la demande au vendeur', 'Send the request to the seller', 'Anfrage an den Verkäufer senden', 'Enviar la solicitud al vendedor', 'Invia la richiesta al venditore'],
  introA: ['À faire une fois d’accord avec ', 'To do once you have agreed with ', 'Erst machen, wenn du dich mit ', 'Para hacer una vez de acuerdo con ', 'Da fare una volta d’accordo con '],
  introB: ['. Le paiement et les frais d’envoi (à ta charge, à intégrer au prix convenu) se règlent entre vous, hors Memorabilius.', '. Payment and shipping costs (at your expense, to be included in the agreed price) are settled between you, outside Memorabilius.', ' geeinigt hast. Zahlung und Versandkosten (zu deinen Lasten, im vereinbarten Preis enthalten) regelt ihr untereinander, außerhalb von Memorabilius.', '. El pago y los gastos de envío (a tu cargo, a incluir en el precio acordado) se resuelven entre vosotros, fuera de Memorabilius.', '. Il pagamento e le spese di spedizione (a tuo carico, da includere nel prezzo concordato) si regolano tra voi, fuori da Memorabilius.'],
  step1: ['1 · Carte(s) achetée(s)', '1 · Card(s) bought', '1 · Gekaufte Karte(n)', '1 · Carta(s) comprada(s)', '1 · Carta/e acquistata/e'],
  loading: ['Chargement…', 'Loading…', 'Wird geladen…', 'Cargando…', 'Caricamento…'],
  noCards: ['Aucune carte « Vente/Trade » chez ce vendeur : décris ci-dessous ce que tu achètes.', 'No “Sale/Trade” card from this seller: describe below what you are buying.', 'Keine „Verkauf/Tausch“-Karte bei diesem Verkäufer: Beschreibe unten, was du kaufst.', 'Ninguna carta «Venta/Trade» de este vendedor: describe abajo lo que compras.', 'Nessuna carta «Vendita/Trade» presso questo venditore: descrivi qui sotto cosa acquisti.'],
  notePh: ['Autre carte / lot : décris-le (facultatif si tu as coché une carte)', 'Other card / lot: describe it (optional if you ticked a card)', 'Andere Karte / Lot: beschreibe sie (optional, wenn du eine Karte angehakt hast)', 'Otra carta / lote: descríbelo (opcional si marcaste una carta)', 'Altra carta / lotto: descrivilo (facoltativo se hai spuntato una carta)'],
  step2: ['2 · Transporteur', '2 · Carrier', '2 · Transporteur', '2 · Transportista', '2 · Corriere'],
  step3: ['3 · Livraison', '3 · Delivery', '3 · Lieferung', '3 · Entrega', '3 · Consegna'],
  modeHome: ['À domicile', 'Home delivery', 'Hauslieferung', 'A domicilio', 'A domicilio'],
  modeRelay: ['Point de retrait', 'Pickup point', 'Abholstelle', 'Punto de recogida', 'Punto di ritiro'],
  namePh: ['Nom et prénom du destinataire', 'Recipient’s full name', 'Vor- und Nachname des Empfängers', 'Nombre y apellidos del destinatario', 'Nome e cognome del destinatario'],
  addr1Ph: ['Adresse (numéro et rue)', 'Address (number and street)', 'Adresse (Nummer und Straße)', 'Dirección (número y calle)', 'Indirizzo (numero e via)'],
  addr2Ph: ['Complément (bâtiment, étage…) — facultatif', 'Additional info (building, floor…) — optional', 'Zusatz (Gebäude, Stockwerk…) — optional', 'Complemento (edificio, piso…) — opcional', 'Complemento (edificio, piano…) — facoltativo'],
  relayPh: ['Point relais choisi : nom, adresse, identifiant', 'Chosen pickup point: name, address, ID', 'Gewählte Abholstelle: Name, Adresse, Kennung', 'Punto de recogida elegido: nombre, dirección, identificador', 'Punto di ritiro scelto: nome, indirizzo, identificativo'],
  findPointA: ['Trouve un point près de chez toi sur', 'Find a point near you on', 'Finde eine Abholstelle in deiner Nähe auf', 'Encuentra un punto cerca de ti en', 'Trova un punto vicino a te sul'],
  findPointB: ['le site du transporteur ↗', 'the carrier’s website ↗', 'der Website des Transporteurs ↗', 'el sitio del transportista ↗', 'sito del corriere ↗'],
  findPointC: [', puis recopie son nom et son adresse.', ', then copy its name and address.', ', und kopiere dann seinen Namen und seine Adresse.', ', y copia después su nombre y su dirección.', ', poi copia il suo nome e il suo indirizzo.'],
  zipPh: ['Code postal', 'Postal code', 'Postleitzahl', 'Código postal', 'CAP'],
  cityPh: ['Ville', 'City', 'Stadt', 'Ciudad', 'Città'],
  phonePh: ['Téléphone (facultatif, utile pour le transporteur)', 'Phone (optional, useful for the carrier)', 'Telefon (optional, nützlich für den Transporteur)', 'Teléfono (opcional, útil para el transportista)', 'Telefono (facoltativo, utile per il corriere)'],
  franceOnly: ['France uniquement pour le moment.', 'France only for now.', 'Vorerst nur Frankreich.', 'Solo Francia por ahora.', 'Solo Francia per ora.'],
  remember: [' Mémoriser mon adresse sur cet appareil (pas sur nos serveurs)', ' Remember my address on this device (not on our servers)', ' Meine Adresse auf diesem Gerät speichern (nicht auf unseren Servern)', ' Recordar mi dirección en este dispositivo (no en nuestros servidores)', ' Memorizza il mio indirizzo su questo dispositivo (non sui nostri server)'],
  privacyA: ['🔒 Ton adresse n’est visible que par ', '🔒 Your address is only visible to ', '🔒 Deine Adresse ist nur für ', '🔒 Tu dirección solo es visible para ', '🔒 Il tuo indirizzo è visibile solo a '],
  privacyB: [' pour cette livraison, et elle est effacée 30 jours après la livraison.', ' for this delivery, and it is erased 30 days after delivery.', ' für diese Lieferung sichtbar und wird 30 Tage nach der Lieferung gelöscht.', ' para esta entrega, y se borra 30 días después de la entrega.', ' per questa consegna, e viene cancellato 30 giorni dopo la consegna.'],
  beforeContinue: ['Avant de continuer.', 'Before you continue.', 'Bevor du fortfährst.', 'Antes de continuar.', 'Prima di continuare.'],
  risks: [' Les cartes sont achetées et payées entre toi et le vendeur, à tes risques. ', ' The cards are bought and paid for between you and the seller, at your own risk. ', ' Die Karten werden zwischen dir und dem Verkäufer gekauft und bezahlt, auf dein Risiko. ', ' Las cartas se compran y se pagan entre tú y el vendedor, bajo tu propio riesgo. ', ' Le carte vengono acquistate e pagate tra te e il venditore, a tuo rischio. '],
  seeTerms: ['Voir les CGU ↗', 'View the Terms ↗', 'AGB ansehen ↗', 'Ver las condiciones ↗', 'Vedi i Termini ↗'],
  accept: [' J’ai compris et j’accepte', ' I understand and accept', ' Ich habe verstanden und akzeptiere', ' Lo he entendido y lo acepto', ' Ho capito e accetto'],
})

interface SellerCard { id: string; nom: string; annee: string | null; marque: string | null; image_recto: string | null; prix_vente: number | null }

const CHK: React.CSSProperties = { width: 16, height: 16, flex: 'none', margin: 0, padding: 0, accentColor: '#003DA6' }

const ADDR_KEY = (uid: string) => `ship_addr_v1_${uid}`

// Demande de livraison (acheteur) : une fois d'accord avec le vendeur par messages, on choisit la ou les cartes, le transporteur
// (La Poste / Mondial Relay) et l'adresse. Aucun paiement : prix et frais d'envoi se règlent entre membres, hors site.
export default function ShipmentRequestModal({ sellerId, sellerName, dark, onClose, onCreated }: {
  sellerId: string; sellerName: string; dark: boolean; onClose: () => void; onCreated: () => void
}) {
  const [cards, setCards] = useState<SellerCard[] | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [note, setNote] = useState('')
  const [carrier, setCarrier] = useState<Carrier>('laposte_colissimo')
  const [mode, setMode] = useState<DeliveryMode>('home')
  const [f, setF] = useState({ recipientName: '', addressLine1: '', addressLine2: '', postalCode: '', city: '', phone: '', relayLabel: '' })
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const T = useT()
  const [ack, setAck] = useState(false)
  const [uid, setUid] = useState<string | null>(null)

  // Cartes du vendeur disponibles (galerie publique) + adresse mémorisée sur cet appareil.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { data } = await supabase.from('cartes_manuelles')
        .select('id, nom, annee, marque, image_recto, prix_vente')
        .eq('user_id', sellerId).eq('disponible_vente', true).or('vendue.is.null,vendue.eq.false')
        .order('created_at', { ascending: false }).limit(200)
      if (!cancelled) setCards((data as SellerCard[]) || [])
      const { data: { user } } = await supabase.auth.getUser()
      if (user && !cancelled) {
        setUid(user.id)
        try { const saved = JSON.parse(localStorage.getItem(ADDR_KEY(user.id)) || 'null'); if (saved) setF(prev => ({ ...prev, ...saved })) } catch { /* ignore */ }
      }
    })()
    return () => { cancelled = true }
  }, [sellerId])

  const chooseCarrier = (c: Carrier) => {
    setCarrier(c)
    if (!CARRIERS[c].modes.includes(mode)) setMode(CARRIERS[c].modes[0])
  }

  const declared = useMemo(() => {
    const p = (cards || []).filter(c => picked.has(c.id) && c.prix_vente != null).map(c => Number(c.prix_vente))
    return p.length ? p.reduce((a, b) => a + b, 0) : null
  }, [cards, picked])

  const submit = async () => {
    if (!ack) { toast.error(T('ackToast')); return }
    const input = { sellerId, cardIds: [...picked], note, carrier, deliveryMode: mode, ...f }
    const check = validateShipmentInput(input)
    if (!check.ok) { toast.error(check.error); return }
    setBusy(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/shipments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token ?? ''}` },
        body: JSON.stringify(input),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(json.error || T('requestFail')); setBusy(false); return }
      if (uid) {
        try {
          if (remember) localStorage.setItem(ADDR_KEY(uid), JSON.stringify({ recipientName: f.recipientName, addressLine1: f.addressLine1, addressLine2: f.addressLine2, postalCode: f.postalCode, city: f.city, phone: f.phone }))
          else localStorage.removeItem(ADDR_KEY(uid))
        } catch { /* ignore */ }
      }
      toast.success(T('requestSent'))
      onCreated()
    } catch { toast.error(T('connFail')) }
    setBusy(false)
  }

  const bg = dark ? '#16202e' : '#fff', text = dark ? '#eee' : '#1a1a1a', sub = dark ? '#9aa7b8' : '#666', border = dark ? '#2a3a5a' : '#d6def2'
  const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${border}`, background: dark ? '#0f1824' : '#fff', color: text, fontSize: 14 }
  const label: React.CSSProperties = { fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: sub, display: 'block', margin: '12px 0 5px' }
  const advice = carrierAdvice(declared)

  return (
    <ModalShell title={T('title')} onClose={onClose} maxWidth={560}
      footer={
        <button onClick={submit} disabled={busy || !ack} className="btn-main btn-primary" style={{ opacity: busy || !ack ? 0.5 : 1 }}>
          {busy ? T('sending') : T('sendRequest')}
        </button>
      }>
        <p style={{ fontSize: 12.5, color: sub, margin: '8px 0 0', lineHeight: 1.5 }}>
          {T('introA')}<b>{sellerName}</b>{T('introB')}
        </p>

        <span style={label}>{T('step1')}</span>
        {cards === null ? <div style={{ fontSize: 13, color: sub }}>{T('loading')}</div> : cards.length === 0 ? (
          <div style={{ fontSize: 13, color: sub }}>{T('noCards')}</div>
        ) : (
          <div style={{ border: `1.5px solid ${border}`, borderRadius: 10, maxHeight: 210, overflowY: 'auto', overflowX: 'hidden' }}>
            {cards.map(c => (
              <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 10px', borderBottom: `1px solid ${border}`, cursor: 'pointer' }}>
                <input style={CHK} type="checkbox" checked={picked.has(c.id)} onChange={() => setPicked(p => { const n = new Set(p); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n })} />
                {c.image_recto
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={c.image_recto} alt="" style={{ width: 28, height: 40, objectFit: 'cover', borderRadius: 0 }} />
                  : <div style={{ width: 28, height: 40, background: dark ? '#0f1824' : '#dde4f5' }} />}
                <span style={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: 1.3 }}><b>{c.nom}</b><br /><span style={{ color: sub, fontSize: 11.5 }}>{[c.annee, c.marque].filter(Boolean).join(' · ')}</span></span>
                {c.prix_vente != null && <b style={{ fontSize: 13 }}>{fmtPrice(Number(c.prix_vente))}</b>}
              </label>
            ))}
          </div>
        )}
        <input value={note} onChange={e => setNote(e.target.value)} placeholder={T('notePh')} style={{ ...inp, marginTop: 8 }} />

        <span style={label}>{T('step2')}</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {(Object.keys(CARRIERS) as Carrier[]).map(c => (
            <label key={c} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '9px 12px', borderRadius: 10, cursor: 'pointer', border: `1.5px solid ${carrier === c ? '#003DA6' : border}`, background: carrier === c ? (dark ? '#1b2c4d' : '#f0f4ff') : 'transparent' }}>
              <input type="radio" name="carrier" checked={carrier === c} onChange={() => chooseCarrier(c)} style={{ ...CHK, marginTop: 3 }} />
              <span style={{ fontSize: 13.5 }}><b>{CARRIERS[c].label}</b><br /><span style={{ color: sub, fontSize: 12 }}>{CARRIERS[c].hint}</span></span>
            </label>
          ))}
        </div>
        {advice && <div style={{ fontSize: 12.5, marginTop: 8, color: sub }}>💡 {advice}</div>}

        <span style={label}>{T('step3')}</span>
        {CARRIERS[carrier].modes.length > 1 && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            {CARRIERS[carrier].modes.map(m => (
              <button key={m} type="button" onClick={() => setMode(m)} style={{ flex: 1, padding: '9px 10px', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer', border: `1.5px solid ${mode === m ? '#003DA6' : border}`, background: mode === m ? '#003DA6' : 'transparent', color: mode === m ? '#fff' : text }}>
                {m === 'home' ? T('modeHome') : T('modeRelay')}
              </button>
            ))}
          </div>
        )}
        <input value={f.recipientName} onChange={e => setF({ ...f, recipientName: e.target.value })} placeholder={T('namePh')} autoComplete="name" style={inp} />
        {mode === 'home' ? (
          <>
            <input value={f.addressLine1} onChange={e => setF({ ...f, addressLine1: e.target.value })} placeholder={T('addr1Ph')} autoComplete="address-line1" style={{ ...inp, marginTop: 8 }} />
            <input value={f.addressLine2} onChange={e => setF({ ...f, addressLine2: e.target.value })} placeholder={T('addr2Ph')} autoComplete="address-line2" style={{ ...inp, marginTop: 8 }} />
          </>
        ) : (
          <>
            <input value={f.relayLabel} onChange={e => setF({ ...f, relayLabel: e.target.value })} placeholder={T('relayPh')} style={{ ...inp, marginTop: 8 }} />
            <div style={{ fontSize: 11.5, color: sub, marginTop: 4 }}>
              {T('findPointA')}{' '}
              <a href={CARRIERS[carrier].createUrl} target="_blank" rel="noopener noreferrer" style={{ color: dark ? '#7aa7ff' : '#003DA6', fontWeight: 700 }}>{T('findPointB')}</a>{T('findPointC')}
            </div>
          </>
        )}
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input value={f.postalCode} onChange={e => setF({ ...f, postalCode: e.target.value })} placeholder={T('zipPh')} inputMode="numeric" autoComplete="postal-code" style={{ ...inp, flex: '0 0 120px' }} />
          <input value={f.city} onChange={e => setF({ ...f, city: e.target.value })} placeholder={T('cityPh')} autoComplete="address-level2" style={{ ...inp, flex: 1 }} />
        </div>
        <input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} placeholder={T('phonePh')} inputMode="tel" autoComplete="tel" style={{ ...inp, marginTop: 8 }} />
        <div style={{ fontSize: 11.5, color: sub, marginTop: 6 }}>{T('franceOnly')}</div>

        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12.5, marginTop: 12, cursor: 'pointer' }}>
          <input style={CHK} type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />{T('remember')}
        </label>
        <div style={{ fontSize: 11.5, color: sub, marginTop: 8, lineHeight: 1.5 }}>
          {T('privacyA')}{sellerName}{T('privacyB')}
        </div>

        <div style={{ marginTop: 14, fontSize: 12, lineHeight: 1.5, background: dark ? '#2a2417' : '#fff7e0', border: '1px solid #f0d58a', borderRadius: 8, padding: '10px 12px' }}>
          ⚠️ <b>{T('beforeContinue')}</b> {disclaimer()}{T('risks')}<a href="/cgu" target="_blank" rel="noopener noreferrer" style={{ color: dark ? '#7aa7ff' : '#003DA6', fontWeight: 700 }}>{T('seeTerms')}</a>
          <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 8, cursor: 'pointer', fontWeight: 700 }}>
            <input style={{ ...CHK, marginTop: 2 }} type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} />{T('accept')}
          </label>
        </div>
    </ModalShell>
  )
}
