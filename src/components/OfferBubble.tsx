'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { fmtPrice } from '@/lib/marketplace'
import { isOpen, hoursLeft, parsePrice, type Offer } from '@/lib/offers'
import { makeUseT } from '@/lib/i18nFeature'
import LotCards, { useOfferName } from '@/components/LotCards'

const useT = makeUseT({
  contreProposer: ['Contre-proposer', 'Counter-offer', 'Gegenangebot machen', 'Contraofertar', 'Fai una controfferta'],
  actionImpossible: ['Action impossible.', 'Action not possible.', 'Aktion nicht möglich.', 'Acción imposible.', 'Azione non possibile.'],
  stAccepted: ['✅ Acceptée', '✅ Accepted', '✅ Angenommen', '✅ Aceptada', '✅ Accettata'],
  stRefused: ['❌ Refusée', '❌ Declined', '❌ Abgelehnt', '❌ Rechazada', '❌ Rifiutata'],
  stCancelled: ['↩️ Retirée', '↩️ Withdrawn', '↩️ Zurückgezogen', '↩️ Retirada', '↩️ Ritirata'],
  stExpired: ['⌛ Expirée', '⌛ Expired', '⌛ Abgelaufen', '⌛ Caducada', '⌛ Scaduta'],
  stCountered: ['↔️ Contre-proposition', '↔️ Counter-offer', '↔️ Gegenangebot', '↔️ Contraoferta', '↔️ Controfferta'],
  stPending: ['⏳ En attente de réponse', '⏳ Awaiting a reply', '⏳ Wartet auf Antwort', '⏳ A la espera de respuesta', '⏳ In attesa di risposta'],
  atPrice: [' à {p}', ' at {p}', ' zu {p}', ' a {p}', ' a {p}'],
  offerLbl: ['Offre :', 'Offer:', 'Angebot:', 'Oferta:', 'Offerta:'],
  counterLbl: ['Contre-proposition :', 'Counter-offer:', 'Gegenangebot:', 'Contraoferta:', 'Controfferta:'],
  connexionImpossibleReessaie: ['Connexion impossible. Réessaie.', 'Cannot connect. Try again.', 'Verbindung nicht möglich. Versuche es erneut.', 'No se puede conectar. Inténtalo de nuevo.', 'Impossibile connettersi. Riprova.'],
  chargementDeLOffre: ['Chargement de l’offre…', 'Loading the offer…', 'Angebot wird geladen…', 'Cargando la oferta…', 'Caricamento dell’offerta…'],
  offreIndisponible: ['💶 Offre indisponible.', '💶 Offer unavailable.', '💶 Angebot nicht verfügbar.', '💶 Oferta no disponible.', '💶 Offerta non disponibile.'],
  offreDePrix: ['💶 Offre de prix', '💶 Price offer', '💶 Preisangebot', '💶 Oferta de precio', '💶 Offerta di prezzo'],
  carte: ['Carte', 'Card', 'Karte', 'Carta', 'Carta'],
  prixDemande: ['Prix demandé :', 'Asking price:', 'Wunschpreis:', 'Precio pedido:', 'Prezzo richiesto:'],
  expireDansH: ['Expire dans {v0} h', 'Expires in {v0} h', 'Läuft in {v0} Std. ab', 'Caduca en {v0} h', 'Scade tra {v0} h'],
  accepter: ['Accepter', 'Accept', 'Annehmen', 'Aceptar', 'Accetta'],
  refuser: ['Refuser', 'Decline', 'Ablehnen', 'Rechazar', 'Rifiuta'],
  tonPrix: ['Ton prix (€)', 'Your price (€)', 'Dein Preis (€)', 'Tu precio (€)', 'Il tuo prezzo (€)'],
  indiqueUnPrixValide: ['Indique un prix valide.', 'Enter a valid price.', 'Gib einen gültigen Preis ein.', 'Indica un precio válido.', 'Indica un prezzo valido.'],
  envoyer: ['Envoyer', 'Send', 'Senden', 'Enviar', 'Invia'],
  retirerMonOffre: ['Retirer mon offre', 'Withdraw my offer', 'Mein Angebot zurückziehen', 'Retirar mi oferta', 'Ritira la mia offerta'],
})
type TFn = ReturnType<typeof useT>

// Bulle « Offre » d'une conversation : charge l'offre (lecture réservée à l'acheteur et au vendeur par la RLS), puis exécute les actions
// via /api/offers/[id]. `refreshKey` change à chaque nouveau message pour recharger le statut.
export default function OfferBubble({ id, userId, dark, refreshKey }: { id: string; userId: string; dark: boolean; refreshKey: number }) {
  const T = useT()
  const offerName = useOfferName()
  const [o, setO] = useState<Offer | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [counter, setCounter] = useState('')
  const [counterOpen, setCounterOpen] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('offers').select('*').eq('id', id).maybeSingle()
    setO((data as Offer | null) ?? null)
  }, [id])
  useEffect(() => { load() }, [load, refreshKey])

  const act = async (action: 'accept' | 'refuse' | 'counter' | 'cancel', price?: number) => {
    setBusy(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch(`/api/offers/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token ?? ''}` }, body: JSON.stringify({ action, price }) })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) toast.error(json.error || T('actionImpossible'))
      else setCounterOpen(false)
    } catch { toast.error(T('connexionImpossibleReessaie')) }
    setBusy(false)
    load()
  }

  const bg = dark ? '#16202e' : '#fff', fg = dark ? '#e8ecf3' : '#111', sub = dark ? '#9aa6bb' : '#666', border = dark ? '#2c3a52' : '#dde2ee'
  if (o === undefined) return <div style={{ fontSize: 12, color: '#999', textAlign: 'center' }}>{T('chargementDeLOffre')}</div>
  if (o === null) return <div style={{ fontSize: 12, color: '#999', textAlign: 'center' }}>{T('offreIndisponible')}</div>

  const isSeller = o.seller_id === userId
  const open = isOpen(o)
  const expired = !open && (o.status === 'pending' || o.status === 'countered')
  const myTurn = open && ((o.status === 'pending' && isSeller) || (o.status === 'countered' && !isSeller))
  const finalPrice = o.status === 'countered' || (o.status === 'accepted' && o.counter_price != null) ? o.counter_price : o.price
  const label = o.status === 'accepted' ? T('stAccepted') : o.status === 'refused' ? T('stRefused') : o.status === 'cancelled' ? T('stCancelled') : expired ? T('stExpired') : o.status === 'countered' ? T('stCountered') : T('stPending')
  const color = o.status === 'accepted' ? '#1f9d55' : o.status === 'refused' || o.status === 'cancelled' || expired ? '#b42318' : '#c27c00'
  const btn: React.CSSProperties = { padding: '8px 12px', fontWeight: 800, fontSize: 12.5, border: '2px solid', cursor: 'pointer', letterSpacing: '.04em', textTransform: 'uppercase' }

  return (
    <div style={{ background: bg, color: fg, border: `2px solid ${border}`, padding: 12, maxWidth: 340, width: '100%' }}>
      <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.1em', textTransform: 'uppercase', color: sub }}>{T('offreDePrix')}</div>
      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
        {o.card?.image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={o.card.image} alt="" style={{ width: 46, height: 64, objectFit: 'cover', flex: 'none' }} />
          : <div style={{ width: 46, height: 64, background: dark ? '#0f1824' : '#dde4f5', flex: 'none' }} />}
        <div style={{ minWidth: 0, fontSize: 13, lineHeight: 1.4 }}>
          <b>{offerName(o.card, T('carte'))}</b>
          <div style={{ color: sub, fontSize: 12 }}>{[o.card?.annee, o.card?.marque].filter(Boolean).join(' · ')}</div>
          <div style={{ marginTop: 4 }}>
            {o.card?.prix != null && <span style={{ color: sub }}>{T('prixDemande')} <s>{fmtPrice(Number(o.card.prix))}</s><br /></span>}
            {T('offerLbl')} <b>{fmtPrice(Number(o.price))}</b>
            {o.counter_price != null && <><br />{T('counterLbl')} <b>{fmtPrice(Number(o.counter_price))}</b></>}
          </div>
        </div>
      </div>
      <LotCards cards={o.card?.lot} />
      {o.message && <div style={{ fontSize: 12.5, marginTop: 8, color: sub, fontStyle: 'italic' }}>« {o.message} »</div>}
      <div style={{ marginTop: 8, fontSize: 13, fontWeight: 800, color }}>{label}{o.status === 'accepted' ? T('atPrice', { p: fmtPrice(Number(finalPrice)) }) : ''}</div>
      {open && <div style={{ fontSize: 11.5, color: sub }}>{T('expireDansH', { v0: hoursLeft(o.expires_at) })}</div>}

      {myTurn && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <button type="button" disabled={busy} onClick={() => act('accept')} style={{ ...btn, background: '#1f9d55', borderColor: '#1f9d55', color: '#fff' }}>{T('accepter')}</button>
          {isSeller && <button type="button" disabled={busy} onClick={() => setCounterOpen(v => !v)} style={{ ...btn, background: 'transparent', borderColor: border, color: fg }}>{T('contreProposer')}</button>}
          <button type="button" disabled={busy} onClick={() => act('refuse')} style={{ ...btn, background: '#b42318', borderColor: '#b42318', color: '#fff' }}>{T('refuser')}</button>
        </div>
      )}
      {myTurn && isSeller && counterOpen && (
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input inputMode="decimal" value={counter} onChange={e => setCounter(e.target.value)} placeholder={T('tonPrix')} style={{ flex: 1, minWidth: 0, padding: '8px 10px', border: `1.5px solid ${border}`, background: dark ? '#0f1824' : '#fff', color: fg }} />
          <button type="button" disabled={busy} onClick={() => { const p = parsePrice(counter); if (p == null) { toast.error(T('indiqueUnPrixValide')); return } act('counter', p) }} style={{ ...btn, background: '#003DA6', borderColor: '#003DA6', color: '#fff' }}>{T('envoyer')}</button>
        </div>
      )}
      {open && !isSeller && (
        <div style={{ marginTop: 10 }}>
          <button type="button" disabled={busy} onClick={() => act('cancel')} style={{ ...btn, background: 'transparent', borderColor: border, color: sub }}>{T('retirerMonOffre')}</button>
        </div>
      )}
    </div>
  )
}
