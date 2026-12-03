'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { fmtPrice } from '@/lib/marketplace'
import { isOpen, parsePrice, type Offer } from '@/lib/offers'
import { makeUseT } from '@/lib/i18nFeature'

import LotCards, { useOfferName } from '@/components/LotCards'

const useT = makeUseT({
  acceptee: ['Acceptée', 'Accepted', 'Angenommen', 'Aceptada', 'Accettata'],
  refusee: ['Refusée', 'Declined', 'Abgelehnt', 'Rechazada', 'Rifiutata'],
  retiree: ['Retirée', 'Withdrawn', 'Zurückgezogen', 'Retirada', 'Ritirata'],
  expiree: ['Expirée', 'Expired', 'Abgelaufen', 'Caducada', 'Scaduta'],
  propositionEnAttenteDe: ['Proposition en attente de réponse', 'Offer awaiting a reply', 'Angebot wartet auf Antwort', 'Propuesta a la espera de respuesta', 'Proposta in attesa di risposta'],
  propositionAAccepter: ['Proposition à accepter', 'Offer to accept', 'Angebot zum Annehmen', 'Propuesta por aceptar', 'Proposta da accettare'],
  contreOffreEnvoyee: ['Contre-offre envoyée', 'Counter-offer sent', 'Gegenangebot gesendet', 'Contraoferta enviada', 'Controfferta inviata'],
  contreOffreAAccepter: ['Contre-offre à accepter', 'Counter-offer to accept', 'Gegenangebot zum Annehmen', 'Contraoferta por aceptar', 'Controfferta da accettare'],
  offreATraiter: ['Offre à traiter', 'Offer to handle', 'Angebot zu bearbeiten', 'Oferta por gestionar', 'Offerta da gestire'],
  offreEnvoyee: ['Offre envoyée', 'Offer sent', 'Angebot gesendet', 'Oferta enviada', 'Offerta inviata'],
  aMisEnFavori: [' a mis en favori ', ' favorited ', ' hat favorisiert: ', ' ha marcado como favorita ', ' ha messo tra i preferiti '],
  avec: ['avec {n}', 'with {n}', 'mit {n}', 'con {n}', 'con {n}'],
  chez: ['chez {n}', 'from {n}', 'bei {n}', 'a {n}', 'da {n}'],
  indiqueUnPrixValide: ['Indique un prix valide.', 'Enter a valid price.', 'Gib einen gültigen Preis ein.', 'Indica un precio válido.', 'Indica un prezzo valido.'],
  tonPrixNePeut: ['Ton prix ne peut pas dépasser le prix affiché ({v0}).', 'Your price cannot exceed the listed price ({v0}).', 'Dein Preis darf den angezeigten Preis nicht überschreiten ({v0}).', 'Tu precio no puede superar el precio mostrado ({v0}).', 'Il tuo prezzo non può superare il prezzo indicato ({v0}).'],
  envoiImpossible: ['Envoi impossible.', 'Could not send.', 'Senden nicht möglich.', 'No se pudo enviar.', 'Invio non riuscito.'],
  propositionEnvoyeeA: ['Proposition envoyée à {v0}.', 'Offer sent to {v0}.', 'Angebot an {v0} gesendet.', 'Propuesta enviada a {v0}.', 'Proposta inviata a {v0}.'],
  connexionImpossibleReessaie: ['Connexion impossible. Réessaie.', 'Cannot connect. Try again.', 'Verbindung nicht möglich. Versuche es erneut.', 'No se puede conectar. Inténtalo de nuevo.', 'Impossibile connettersi. Riprova.'],
  interessesParTesCartes: ['⭐ Intéressés par tes cartes à vendre', '⭐ Interested in your cards for sale', '⭐ Interessiert an deinen Karten zum Verkauf', '⭐ Interesados en tus cartas en venta', '⭐ Interessati alle tue carte in vendita'],
  chargement: ['Chargement…', 'Loading…', 'Wird geladen…', 'Cargando…', 'Caricamento…'],
  personneNAMis: ['Personne n’a mis tes cartes à vendre en favori pour l’instant. Quand ce sera le cas, tu pourras leur proposer un prix ici.', 'Nobody has favorited your cards for sale yet. When someone does, you will be able to offer them a price here.', 'Noch hat niemand deine Karten zum Verkauf favorisiert. Sobald das passiert, kannst du ihnen hier einen Preis vorschlagen.', 'Nadie ha marcado aún tus cartas en venta como favoritas. Cuando ocurra, podrás proponerles un precio aquí.', 'Nessuno ha ancora messo tra i preferiti le tue carte in vendita. Quando succederà, potrai proporre loro un prezzo qui.'],
  tonPrix: ['{v0} · ton prix {v1}', '{v0} · your price {v1}', '{v0} · dein Preis {v1}', '{v0} · tu precio {v1}', '{v0} · il tuo prezzo {v1}'],
  tonPrix2: ['Ton prix €', 'Your price €', 'Dein Preis €', 'Tu precio €', 'Il tuo prezzo €'],
  prixProposeA: ['Prix proposé à {v0}', 'Price offered to {v0}', 'Dem Käufer {v0} vorgeschlagener Preis', 'Precio propuesto a {v0}', 'Prezzo proposto a {v0}'],
  envoi: ['Envoi…', 'Sending…', 'Wird gesendet…', 'Enviando…', 'Invio…'],
  proposerCePrix: ['Proposer ce prix', 'Offer this price', 'Diesen Preis vorschlagen', 'Proponer este precio', 'Proponi questo prezzo'],
  mesOffresDePrix: ['💶 Mes offres de prix', '💶 My price offers', '💶 Meine Preisangebote', '💶 Mis ofertas de precio', '💶 Le mie offerte di prezzo'],
  aucuneOffrePourL: ['Aucune offre pour l’instant. Sur une carte à vendre de l’onglet Annonces, le bouton « Faire une offre » te permet de proposer un prix.', 'No offers yet. On a card for sale in the Listings tab, the “Make an offer” button lets you offer a price.', 'Noch keine Angebote. Bei einer Karte zum Verkauf im Tab Anzeigen kannst du mit dem Button „Angebot machen“ einen Preis vorschlagen.', 'Aún no hay ofertas. En una carta en venta de la pestaña Anuncios, el botón «Hacer una oferta» te permite proponer un precio.', 'Ancora nessuna offerta. Su una carta in vendita nella scheda Annunci, il pulsante «Fai un’offerta» ti permette di proporre un prezzo.'],
  carte: ['Carte', 'Card', 'Karte', 'Carta', 'Carta'],
  prixAffiche: [' · prix affiché {v0}', ' · listed price {v0}', ' · angezeigter Preis {v0}', ' · precio mostrado {v0}', ' · prezzo indicato {v0}'],
  repondreVoir: ['Répondre / voir', 'Reply / view', 'Antworten / ansehen', 'Responder / ver', 'Rispondi / vedi'],
})
type TFn = ReturnType<typeof useT>

// Onglet « Offres de prix » d'Échanges :
//  1) les membres qui ont mis en favori une de mes cartes à vendre (je peux leur proposer un prix) ;
//  2) toutes mes offres, reçues et envoyées, avec leur état. Aucun paiement sur le site : une offre acceptée se poursuit en messages.
type Interested = { buyerId: string; buyerName: string; buyerAvatar: string | null; at: string; card: { id: string; nom: string; annee?: string | null; marque?: string | null; image?: string | null; prix: number } }
type Row = Offer & { otherName: string; otherId: string; mineAsSeller: boolean }

const card: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', border: '1px solid var(--border, #ddd)', background: 'var(--bg2, rgba(255,255,255,.04))' }
const sub: React.CSSProperties = { color: 'var(--text2, #888)', fontSize: 12 }

async function authHeaders() {
  const { data: { session } } = await supabase.auth.getSession()
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token ?? ''}` }
}

function statusOf(o: Offer, seller: boolean, T: TFn): { label: string; color: string } {
  const sellerStarted = (o.card as { initiator?: string })?.initiator === 'seller'
  if (o.status === 'accepted') return { label: T('acceptee'), color: '#1e9e57' }
  if (o.status === 'refused') return { label: T('refusee'), color: '#e74c3c' }
  if (o.status === 'cancelled') return { label: T('retiree'), color: '#888' }
  if (!isOpen(o)) return { label: T('expiree'), color: '#888' }
  if (o.status === 'countered') return { label: sellerStarted ? (seller ? T('propositionEnAttenteDe') : T('propositionAAccepter')) : (seller ? T('contreOffreEnvoyee') : T('contreOffreAAccepter')), color: '#fdb927' }
  return { label: seller ? T('offreATraiter') : T('offreEnvoyee'), color: '#7dc4ff' }
}

export default function PriceOffersTab({ userId }: { userId: string }) {
  const T = useT()
  const offerName = useOfferName()
  const [interested, setInterested] = useState<Interested[] | null>(null)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [prices, setPrices] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/offers/interested', { headers: await authHeaders() }).then(x => x.json())
      setInterested(Array.isArray(r?.interested) ? r.interested : [])
    } catch { setInterested([]) }
    const { data } = await supabase.from('offers').select('*').or(`buyer_id.eq.${userId},seller_id.eq.${userId}`).order('created_at', { ascending: false }).limit(60)
    const offers = (data as Offer[]) || []
    const ids = [...new Set(offers.map(o => (o.buyer_id === userId ? o.seller_id : o.buyer_id)))]
    const { data: profs } = ids.length ? await supabase.from('profiles').select('id, display_name').in('id', ids) : { data: [] as { id: string; display_name: string }[] }
    const names = new Map((profs || []).map(p => [p.id, p.display_name]))
    setRows(offers.map(o => { const other = o.buyer_id === userId ? o.seller_id : o.buyer_id; return { ...o, otherId: other, otherName: names.get(other) || 'Membre', mineAsSeller: o.seller_id === userId } }))
  }, [userId])
  useEffect(() => { load() }, [load])

  const propose = async (it: Interested) => {
    const key = `${it.buyerId}:${it.card.id}`, p = parsePrice(prices[key])
    if (p == null) { toast.error(T('indiqueUnPrixValide')); return }
    if (p > it.card.prix) { toast.error(T('tonPrixNePeut', { v0: fmtPrice(it.card.prix) })); return }
    setBusy(key)
    try {
      const res = await fetch('/api/offers/propose', { method: 'POST', headers: await authHeaders(), body: JSON.stringify({ buyerId: it.buyerId, cardId: it.card.id, price: p }) })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) toast.error(j.error || T('envoiImpossible'))
      else { toast.success(T('propositionEnvoyeeA', { v0: it.buyerName })); await load() }
    } catch { toast.error(T('connexionImpossibleReessaie')) }
    setBusy(null)
  }

  const H = ({ children }: { children: React.ReactNode }) => <div style={{ fontWeight: 800, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', margin: '4px 0 10px', color: 'var(--text2, #888)' }}>{children}</div>

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <section>
        <H>{T('interessesParTesCartes')}</H>
        {interested === null ? <div style={sub}>{T('chargement')}</div> : interested.length === 0 ? (
          <div style={sub}>{T('personneNAMis')}</div>
        ) : (
          <div style={{ display: 'grid', gap: 8 }}>
            {interested.map(it => {
              const key = `${it.buyerId}:${it.card.id}`
              return (
                <div key={key} style={{ ...card, flexWrap: 'wrap' }}>
                  {it.card.image /* eslint-disable-next-line @next/next/no-img-element */ ? <img src={it.card.image} alt="" loading="lazy" decoding="async" style={{ width: 34, height: 48, objectFit: 'cover' }} /> : <div style={{ width: 34, height: 48, background: 'var(--bg3, #17214a)' }} />}
                  <div style={{ flex: '1 1 160px', minWidth: 0, fontSize: 13, lineHeight: 1.35 }}>
                    <b>{it.buyerName}</b>{T('aMisEnFavori')}<b>{it.card.nom}</b>
                    <div style={sub}>{T('tonPrix', { v0: [it.card.annee, it.card.marque].filter(Boolean).join(' · '), v1: fmtPrice(it.card.prix) })}</div>
                  </div>
                  <input inputMode="decimal" value={prices[key] ?? ''} onChange={e => setPrices(v => ({ ...v, [key]: e.target.value }))} placeholder={T('tonPrix2')} aria-label={T('prixProposeA', { v0: it.buyerName })} style={{ width: 96, minHeight: 0, padding: '8px 10px' }} />
                  <button type="button" disabled={busy === key} onClick={() => propose(it)} className="btn-main btn-primary" style={{ whiteSpace: 'nowrap' }}>{busy === key ? T('envoi') : T('proposerCePrix')}</button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section>
        <H>{T('mesOffresDePrix')}</H>
        {rows === null ? <div style={sub}>{T('chargement')}</div> : rows.length === 0 ? (
          <div style={sub}>{T('aucuneOffrePourL')}</div>
        ) : (
          <div style={{ display: 'grid', gap: 8 }}>
            {rows.map(o => {
              const st = statusOf(o, o.mineAsSeller, T), shown = o.status === 'countered' && o.counter_price != null ? o.counter_price : o.price
              return (
                <div key={o.id} style={{ ...card, flexWrap: 'wrap' }}>
                  {o.card?.image /* eslint-disable-next-line @next/next/no-img-element */ ? <img src={o.card.image} alt="" loading="lazy" decoding="async" style={{ width: 34, height: 48, objectFit: 'cover' }} /> : <div style={{ width: 34, height: 48, background: 'var(--bg3, #17214a)' }} />}
                  <div style={{ flex: '1 1 170px', minWidth: 0, fontSize: 13, lineHeight: 1.35 }}>
                    <b>{offerName(o.card, T('carte'))}</b>
                    <div style={sub}>{T(o.mineAsSeller ? 'avec' : 'chez', { n: o.otherName })}{o.card?.prix != null ? T('prixAffiche', { v0: fmtPrice(Number(o.card.prix)) }) : ''}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 900, fontSize: 16 }}>{fmtPrice(Number(shown))}</div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: st.color }}>{st.label}</div>
                  </div>
                  <Link href={`/messages?to=${o.otherId}`} className="da-confirm-btn" style={{ textDecoration: 'none', whiteSpace: 'nowrap' }}>{T('repondreVoir')}</Link>
                  {!!o.card?.lot && <div style={{ flexBasis: '100%' }}><LotCards cards={o.card.lot} /></div>}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
