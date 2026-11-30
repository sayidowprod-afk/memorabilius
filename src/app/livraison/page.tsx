'use client'
// Page « Livraison » (acheteur) : une fois d'accord avec le vendeur par messages, on choisit les cartes, le transporteur, le point de retrait sur
// la carte et ses coordonnées. Tout est envoyé au vendeur dans la conversation. Aucun paiement : prix et frais d'envoi se règlent entre membres.
import { Suspense, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { useTheme } from '@/lib/ThemeContext'
import { CARRIERS, disclaimer, validateShipmentInput, carrierAdvice, type Carrier, type DeliveryMode } from '@/lib/shipping'
import { fmtPrice } from '@/lib/marketplace'
import RelayPicker, { type RelayChoice } from '@/components/RelayPicker'
import AddressAutocomplete from '@/components/AddressAutocomplete'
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
  phonePh: ['Téléphone (pour te prévenir de l’arrivée du colis)', 'Phone (to notify you when the parcel arrives)', 'Telefon (um dich über die Ankunft des Pakets zu informieren)', 'Teléfono (para avisarte de la llegada del paquete)', 'Telefono (per avvisarti dell’arrivo del pacco)'],
  emailPh: ['E-mail (pour le suivi du colis)', 'Email (for parcel tracking)', 'E-Mail (für die Sendungsverfolgung)', 'Correo electrónico (para el seguimiento del paquete)', 'E-mail (per il tracciamento del pacco)'],
  manualHint: ['Ton point n’est pas dans la liste ? Saisis-le à la main :', 'Your point is not in the list? Enter it by hand:', 'Deine Stelle ist nicht in der Liste? Gib sie von Hand ein:', '¿Tu punto no está en la lista? Escríbelo a mano:', 'Il tuo punto non è nell’elenco? Inseriscilo a mano:'],
  franceOnly: ['France uniquement pour le moment.', 'France only for now.', 'Vorerst nur Frankreich.', 'Solo Francia por ahora.', 'Solo Francia per ora.'],
  remember: [' Mémoriser mon adresse sur cet appareil (pas sur nos serveurs)', ' Remember my address on this device (not on our servers)', ' Meine Adresse auf diesem Gerät speichern (nicht auf unseren Servern)', ' Recordar mi dirección en este dispositivo (no en nuestros servidores)', ' Memorizza il mio indirizzo su questo dispositivo (non sui nostri server)'],
  privacyA: ['🔒 Ton adresse n’est visible que par ', '🔒 Your address is only visible to ', '🔒 Deine Adresse ist nur für ', '🔒 Tu dirección solo es visible para ', '🔒 Il tuo indirizzo è visibile solo a '],
  privacyB: [' pour cette livraison, et elle est effacée 30 jours après la livraison.', ' for this delivery, and it is erased 30 days after delivery.', ' für diese Lieferung sichtbar und wird 30 Tage nach der Lieferung gelöscht.', ' para esta entrega, y se borra 30 días después de la entrega.', ' per questa consegna, e viene cancellato 30 giorni dopo la consegna.'],
  beforeContinue: ['Avant de continuer.', 'Before you continue.', 'Bevor du fortfährst.', 'Antes de continuar.', 'Prima di continuare.'],
  risks: [' Les cartes sont achetées et payées entre toi et le vendeur, à tes risques. ', ' The cards are bought and paid for between you and the seller, at your own risk. ', ' Die Karten werden zwischen dir und dem Verkäufer gekauft und bezahlt, auf dein Risiko. ', ' Las cartas se compran y se pagan entre tú y el vendedor, bajo tu propio riesgo. ', ' Le carte vengono acquistate e pagate tra te e il venditore, a tuo rischio. '],
  seeTerms: ['Voir les CGU ↗', 'View the Terms ↗', 'AGB ansehen ↗', 'Ver las condiciones ↗', 'Vedi i Termini ↗'],
  accept: [' J’ai compris et j’accepte', ' I understand and accept', ' Ich habe verstanden und akzeptiere', ' Lo he entendido y lo acepto', ' Ho capito e accetto'],
  pageTitle: ['Livraison', 'Delivery', 'Lieferung', 'Entrega', 'Consegna'],
  back: ['Retour', 'Back', 'Zurück', 'Volver', 'Indietro'],
  forSeller: ['Achat auprès de', 'Purchase from', 'Kauf bei', 'Compra a', 'Acquisto da'],
  secCards: ['Cartes achetées', 'Cards bought', 'Gekaufte Karten', 'Cartas compradas', 'Carte acquistate'],
  secCarrier: ['Mode de livraison', 'Delivery method', 'Liefermethode', 'Modo de entrega', 'Metodo di consegna'],
  secPoint: ['Point de retrait', 'Pickup point', 'Abholstelle', 'Punto de recogida', 'Punto di ritiro'],
  secContact: ['Tes coordonnées', 'Your details', 'Deine Angaben', 'Tus datos', 'I tuoi dati'],
  secSummary: ['Récapitulatif', 'Summary', 'Zusammenfassung', 'Resumen', 'Riepilogo'],
  change: ['Modifier', 'Change', 'Ändern', 'Cambiar', 'Modifica'],
  noPointYet: ['Aucun point choisi pour le moment', 'No point chosen yet', 'Noch keine Abholstelle gewählt', 'Ningún punto elegido por ahora', 'Nessun punto scelto per ora'],
  cardsCount: ['{n} carte(s)', '{n} card(s)', '{n} Karte(n)', '{n} carta(s)', '{n} carta/e'],
  cardsTotal: ['Total des cartes', 'Cards total', 'Summe der Karten', 'Total de las cartas', 'Totale delle carte'],
  shippingLine: ['Frais d’envoi', 'Shipping cost', 'Versandkosten', 'Gastos de envío', 'Spese di spedizione'],
  shippingNote: ['À régler avec le vendeur, hors Memorabilius', 'To settle with the seller, outside Memorabilius', 'Mit dem Verkäufer zu klären, außerhalb von Memorabilius', 'A acordar con el vendedor, fuera de Memorabilius', 'Da concordare con il venditore, fuori da Memorabilius'],
  sendBtn: ['Envoyer au vendeur', 'Send to the seller', 'An den Verkäufer senden', 'Enviar al vendedor', 'Invia al venditore'],
  loginNeeded: ['Connecte-toi pour organiser une livraison.', 'Log in to arrange a delivery.', 'Melde dich an, um eine Lieferung zu organisieren.', 'Inicia sesión para organizar una entrega.', 'Accedi per organizzare una consegna.'],
  noSeller: ['Vendeur introuvable.', 'Seller not found.', 'Verkäufer nicht gefunden.', 'Vendedor no encontrado.', 'Venditore non trovato.'],
  homeOrRelay: ['Livraison', 'Delivery', 'Lieferung', 'Entrega', 'Consegna'],
})

interface SellerCard { id: string; nom: string; annee: string | null; marque: string | null; image_recto: string | null; prix_vente: number | null }

const ADDR_KEY = (uid: string) => `ship_addr_v1_${uid}`

function Page() {
  const router = useRouter()
  const sp = useSearchParams()
  // ?demo=1 (développement seulement) : page avec de fausses données, rien n'est lu ni envoyé, pour juger l'aspect sur son propre compte.
  const demo = process.env.NODE_ENV !== 'production' && sp.get('demo') === '1'
  const sellerId = demo ? 'demo' : (sp.get('to') || '')
  const { dark } = useTheme()
  const T = useT()

  const [uid, setUid] = useState<string | null | undefined>(undefined)
  const [sellerName, setSellerName] = useState('')
  const [sellerAvatar, setSellerAvatar] = useState<string | null>(null)
  const [cards, setCards] = useState<SellerCard[] | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [note, setNote] = useState('')
  const [carrier, setCarrier] = useState<Carrier>('mondial_relay')
  const [mode, setMode] = useState<DeliveryMode>('relay')
  const [f, setF] = useState({ recipientName: '', addressLine1: '', addressLine2: '', postalCode: '', city: '', phone: '', email: '', relayLabel: '' })
  const [relayPos, setRelayPos] = useState<{ lat: number; lng: number } | null>(null)
  const [changing, setChanging] = useState(true)
  const [remember, setRemember] = useState(true)
  const [ack, setAck] = useState(false)
  const [busy, setBusy] = useState(false)

  // La barre du bas de l'app est masquée sur cette page (le bouton d'envoi reste visible en bas).
  useEffect(() => { document.body.classList.add('modal-fullscreen-active'); return () => document.body.classList.remove('modal-fullscreen-active') }, [])

  useEffect(() => {
    if (demo) {
      setUid('demo'); setSellerName('Chapi - KnicksTogether')
      setCards([
        { id: '1', nom: 'Patrick Ewing', annee: '2009-10', marque: 'Upper Deck', image_recto: null, prix_vente: 25 },
        { id: '2', nom: 'Walt Frazier', annee: '2010', marque: 'Topps Heritage', image_recto: null, prix_vente: 12.5 },
        { id: '3', nom: 'Jerian Grant', annee: '2015-16', marque: 'Panini Luxe', image_recto: null, prix_vente: null },
      ])
      return
    }
    let off = false
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (off) return
      setUid(user?.id ?? null)
      if (!user || !sellerId) return
      try { const saved = JSON.parse(localStorage.getItem(ADDR_KEY(user.id)) || 'null'); if (saved) setF(prev => ({ ...prev, ...saved, relayLabel: '' })) } catch { /* ignore */ }
      const [{ data: prof }, { data }] = await Promise.all([
        supabase.from('profiles').select('display_name, avatar_url').eq('id', sellerId).maybeSingle(),
        supabase.from('cartes_manuelles').select('id, nom, annee, marque, image_recto, prix_vente')
          .eq('user_id', sellerId).eq('disponible_vente', true).or('vendue.is.null,vendue.eq.false')
          .order('created_at', { ascending: false }).limit(200),
      ])
      if (off) return
      setSellerName(prof?.display_name || ''); setSellerAvatar(prof?.avatar_url || null)
      setCards((data as SellerCard[]) || [])
    })()
    return () => { off = true }
  }, [sellerId, demo])

  const chooseCarrier = (c: Carrier) => {
    setCarrier(c); setRelayPos(null); setF(p => ({ ...p, relayLabel: '' })); setChanging(true)
    if (!CARRIERS[c].modes.includes(mode)) setMode(CARRIERS[c].modes[0])
    else if (c === 'mondial_relay') setMode('relay')
  }

  const declared = useMemo(() => {
    const p = (cards || []).filter(c => picked.has(c.id) && c.prix_vente != null).map(c => Number(c.prix_vente))
    return p.length ? p.reduce((a, b) => a + b, 0) : null
  }, [cards, picked])

  const input = { sellerId, cardIds: [...picked], note, carrier, deliveryMode: mode, ...f, relayLat: relayPos?.lat ?? null, relayLng: relayPos?.lng ?? null }
  const ready = validateShipmentInput(input).ok && ack

  const submit = async () => {
    if (demo) {
      const check = validateShipmentInput(input)
      if (!check.ok) { toast.error(check.error); return }
      // ?sim=1 : la demande n'est pas envoyée, elle ouvre le simulateur (vue vendeur) avec ces coordonnées.
      if (sp.get('sim') === '1') {
        try { localStorage.setItem('sim_shipment', JSON.stringify({ input, cards: (cards || []).filter(c => picked.has(c.id)), declared, sellerName })) } catch { /* ignore */ }
        router.push('/livraison/simulation')
        return
      }
      toast.success('Aperçu : rien n’est envoyé.'); return
    }
    if (!ack) { toast.error(T('ackToast')); return }
    const check = validateShipmentInput(input)
    if (!check.ok) { toast.error(check.error); return }
    setBusy(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/shipments', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token ?? ''}` }, body: JSON.stringify(input),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(json.error || T('requestFail')); setBusy(false); return }
      if (uid) {
        try {
          if (remember) localStorage.setItem(ADDR_KEY(uid), JSON.stringify({ recipientName: f.recipientName, addressLine1: f.addressLine1, addressLine2: f.addressLine2, postalCode: f.postalCode, city: f.city, phone: f.phone, email: f.email }))
          else localStorage.removeItem(ADDR_KEY(uid))
        } catch { /* ignore */ }
      }
      toast.success(T('requestSent'))
      router.push(`/messages?to=${sellerId}`)
    } catch { toast.error(T('connFail')); setBusy(false) }
  }

  const advice = carrierAdvice(declared)
  const c = CARRIERS[carrier]

  if (uid === null) return <div className="lv-page"><div className="lv-card" style={{ textAlign: 'center' }}>{T('loginNeeded')}<br /><a href="/connexion" style={{ color: 'var(--accent, #003DA6)', fontWeight: 800 }}>{'→'}</a></div></div>
  if (!sellerId) return <div className="lv-page"><div className="lv-card">{T('noSeller')}</div></div>

  return (
    <div className="lv-page">
      <header className="lv-top">
        <button type="button" onClick={() => router.back()} aria-label={T('back')} className="lv-back">‹</button>
        <h1>{T('pageTitle')}</h1>
        <span style={{ width: 40 }} />
      </header>

      <div className="lv-wrap">
        <div className="lv-seller">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sellerAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(sellerName || 'U')}&background=003DA6&color=fff&size=96`} alt="" width={40} height={40} />
          <div><small>{T('forSeller')}</small><b>{sellerName || '…'}</b></div>
        </div>

        <section className="lv-card">
          <h2>{T('secCards')}</h2>
          {cards === null ? <p className="lv-muted">{T('loading')}</p> : cards.length === 0 ? <p className="lv-muted">{T('noCards')}</p> : (
            <div className="lv-list">
              {cards.map(cd => (
                <label key={cd.id} className="lv-row">
                  {cd.image_recto
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={cd.image_recto} alt="" className="lv-thumb" />
                    : <span className="lv-thumb" />}
                  <span className="lv-grow"><b>{cd.nom}</b><small>{[cd.annee, cd.marque].filter(Boolean).join(' · ')}</small></span>
                  {cd.prix_vente != null && <b className="lv-price">{fmtPrice(Number(cd.prix_vente))}</b>}
                  <input type="checkbox" className="lv-check" checked={picked.has(cd.id)}
                    onChange={() => setPicked(p => { const n = new Set(p); if (n.has(cd.id)) n.delete(cd.id); else n.add(cd.id); return n })} />
                </label>
              ))}
            </div>
          )}
          <input className="lv-input" style={{ marginTop: 10 }} value={note} onChange={e => setNote(e.target.value)} placeholder={T('notePh')} />
        </section>

        <section className="lv-card">
          <h2>{T('secCarrier')}</h2>
          <div className="lv-list">
            {(Object.keys(CARRIERS) as Carrier[]).map(k => (
              <label key={k} className="lv-row">
                <span className="lv-grow"><b>{CARRIERS[k].label}</b><small>{CARRIERS[k].hint}</small></span>
                <input type="radio" name="carrier" className="lv-radio" checked={carrier === k} onChange={() => chooseCarrier(k)} />
              </label>
            ))}
          </div>
          {advice && <p className="lv-tip">{advice}</p>}
          {c.modes.length > 1 && (
            <div className="lv-seg">
              {c.modes.map(m => (
                <button key={m} type="button" className={mode === m ? 'on' : ''} onClick={() => { setMode(m); setRelayPos(null); setF(p => ({ ...p, relayLabel: '' })); setChanging(true) }}>
                  {m === 'home' ? T('modeHome') : T('modeRelay')}
                </button>
              ))}
            </div>
          )}
        </section>

        {mode === 'relay' && (
          <section className="lv-card">
            <h2>{T('secPoint')}</h2>
            {f.relayLabel && !changing ? (
              <div className="lv-picked">
                <div className="lv-grow"><b>{f.relayLabel}</b></div>
                <button type="button" className="lv-link" onClick={() => setChanging(true)}>{T('change')}</button>
              </div>
            ) : (
              <>
                <RelayPicker carrier={carrier} dark={dark} chosen={relayPos}
                  onChoose={(r: RelayChoice) => { setRelayPos({ lat: r.lat, lng: r.lng }); setF(prev => ({ ...prev, relayLabel: r.label, postalCode: r.postalCode || prev.postalCode, city: r.city || prev.city })); setChanging(false) }} />
                <p className="lv-muted" style={{ margin: '14px 0 6px', fontWeight: 700 }}>{T('manualHint')}</p>
                <input className="lv-input" value={f.relayLabel} onChange={e => { setRelayPos(null); setF({ ...f, relayLabel: e.target.value }) }} placeholder={T('relayPh')} />
                <p className="lv-muted" style={{ marginTop: 6 }}>
                  {T('findPointA')}{' '}<a href={c.findUrl ?? c.createUrl} target="_blank" rel="noopener noreferrer" className="lv-a">{T('findPointB')}</a>{T('findPointC')}
                </p>
              </>
            )}
            {!f.relayLabel && !changing && <p className="lv-muted">{T('noPointYet')}</p>}
          </section>
        )}

        <section className="lv-card">
          <h2>{T('secContact')}</h2>
          <input className="lv-input" value={f.recipientName} onChange={e => setF({ ...f, recipientName: e.target.value })} placeholder={T('namePh')} autoComplete="name" />
          {mode === 'home' && (
            <>
              <AddressAutocomplete locate value={f.addressLine1} onChange={v => setF(p => ({ ...p, addressLine1: v }))} dark={dark} placeholder={T('addr1Ph')} className="lv-input"
                onPick={x => setF(p => ({ ...p, addressLine1: x.street, postalCode: x.postalCode || p.postalCode, city: x.city || p.city }))} />
              <input className="lv-input" value={f.addressLine2} onChange={e => setF({ ...f, addressLine2: e.target.value })} placeholder={T('addr2Ph')} autoComplete="address-line2" />
            </>
          )}
          <div className="lv-two">
            <input className="lv-input" value={f.postalCode} onChange={e => setF({ ...f, postalCode: e.target.value })} placeholder={T('zipPh')} inputMode="numeric" autoComplete="postal-code" style={{ flex: '0 0 130px' }} />
            <input className="lv-input" value={f.city} onChange={e => setF({ ...f, city: e.target.value })} placeholder={T('cityPh')} autoComplete="address-level2" />
          </div>
          <input className="lv-input" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} placeholder={T('phonePh')} inputMode="tel" autoComplete="tel" />
          <input className="lv-input" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} placeholder={T('emailPh')} inputMode="email" autoComplete="email" />
          <p className="lv-muted" style={{ marginTop: 8 }}>{T('franceOnly')}</p>
          <label className="lv-inline"><input type="checkbox" className="lv-check" checked={remember} onChange={e => setRemember(e.target.checked)} />{T('remember')}</label>
          <p className="lv-muted" style={{ marginTop: 8 }}>{T('privacyA')}{sellerName}{T('privacyB')}</p>
        </section>

        <section className="lv-card">
          <h2>{T('secSummary')}</h2>
          <div className="lv-sum"><span>{c.label}</span><b>{mode === 'relay' ? T('modeRelay') : T('modeHome')}</b></div>
          <div className="lv-sum"><span>{T('cardsCount', { n: picked.size })}</span><b>{declared != null ? fmtPrice(declared) : '—'}</b></div>
          <div className="lv-sum"><span>{T('shippingLine')}</span><b className="lv-muted" style={{ fontWeight: 600, textAlign: 'right' }}>{T('shippingNote')}</b></div>
          <div className="lv-warn">
            ⚠️ <b>{T('beforeContinue')}</b> {disclaimer()}{T('risks')}<a href="/cgu" target="_blank" rel="noopener noreferrer" className="lv-a">{T('seeTerms')}</a>
            <label className="lv-inline" style={{ marginTop: 10, fontWeight: 700 }}><input type="checkbox" className="lv-check" checked={ack} onChange={e => setAck(e.target.checked)} />{T('accept')}</label>
          </div>
        </section>
      </div>

      <div className="lv-cta">
        <button type="button" onClick={submit} disabled={busy || !ready}>{busy ? T('sending') : T('sendBtn')}</button>
      </div>
    </div>
  )
}

export default function LivraisonPage() {
  return <Suspense fallback={null}><Page /></Suspense>
}
