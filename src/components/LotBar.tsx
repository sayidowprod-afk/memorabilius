'use client'
// Barre du bas « n cartes chez X · Faire une offre » : suit le lot en cours (voir lib/lotBasket.ts).
// Dans la galerie d'un membre : son lot seulement. Dans Trades : le dernier modifié, avec le choix des autres.
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import OfferModal from '@/components/OfferModal'
import { closeLotWindow, openLotWindow, setLot, useLotRequest, useLots, type LotCard } from '@/lib/lotBasket'
import { fmtPrice } from '@/lib/marketplace'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  one: ['1 carte chez {s}', '1 card from {s}', '1 Karte von {s}', '1 carta de {s}', '1 carta da {s}'],
  many: ['{n} cartes chez {s}', '{n} cards from {s}', '{n} Karten von {s}', '{n} cartas de {s}', '{n} carte da {s}'],
  asking: ['Prix demandé : {v}', 'Asking price: {v}', 'Wunschpreis: {v}', 'Precio pedido: {v}', 'Prezzo richiesto: {v}'],
  partly: ['Prix affichés : {v} · {n} sans prix', 'Listed prices: {v} · {n} without price', 'Angezeigte Preise: {v} · {n} ohne Preis', 'Precios visibles: {v} · {n} sin precio', 'Prezzi indicati: {v} · {n} senza prezzo'],
  noPrice: ['Sans prix affiché : propose le tien', 'No listed price: offer yours', 'Ohne Preisangabe: schlage deinen vor', 'Sin precio: propón el tuyo', 'Senza prezzo: proponi il tuo'],
  offer: ['Faire une offre', 'Make an offer', 'Angebot machen', 'Hacer una oferta', 'Fai un’offerta'],
  empty: ['Vider', 'Clear', 'Leeren', 'Vaciar', 'Svuota'],
  others: ['Autres lots en cours', 'Other bundles in progress', 'Weitere offene Pakete', 'Otros lotes en curso', 'Altri lotti in corso'],
  barAria: ['Lot en cours', 'Bundle in progress', 'Paket in Arbeit', 'Lote en curso', 'Lotto in corso'],
})

export default function LotBar({ userId, sellerId }: { userId: string | null; sellerId?: string }) {
  const T = useT()
  const lots = useLots()
  const [chosen, setChosen] = useState<string | null>(null)   // vendeur choisi parmi plusieurs lots
  const request = useLotRequest()
  const openFor = userId && request && request.sellerId !== userId && (!sellerId || request.sellerId === sellerId) ? request : null
  useEffect(() => closeLotWindow, [])   // la fenêtre ne suit pas d'une page à l'autre
  const mine = lots.filter(l => l.sellerId !== userId && (!sellerId || l.sellerId === sellerId))
  const lot = mine.find(l => l.sellerId === chosen) || mine[0]
  const shown = !!userId && !!lot

  // les boutons flottants (retour en haut) passent au-dessus de la barre
  const [bar, setBar] = useState<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!bar) return
    const set = () => document.documentElement.style.setProperty('--lot-bar-h', bar.offsetHeight + 'px')
    const obs = new ResizeObserver(set); obs.observe(bar); set()
    return () => { obs.disconnect(); document.documentElement.style.removeProperty('--lot-bar-h') }
  }, [bar])

  const sync = useCallback((cards: LotCard[]) => { if (openFor) setLot(openFor.sellerId, openFor.sellerName, cards) }, [openFor])

  const priced = lot?.cards.filter(c => c.prix != null) || []
  const total = Math.round(priced.reduce((s, c) => s + Number(c.prix), 0) * 100) / 100
  const missing = (lot?.cards.length || 0) - priced.length

  return (
    <>
      {shown && <div aria-hidden style={{ height: 'var(--lot-bar-h, 0px)' }} />}
      {shown && createPortal(
        <div ref={setBar} className="lot-bar" role="region" aria-label={T('barAria')}>
          {mine.length > 1 && (
            <div className="lot-bar-others" aria-label={T('others')}>
              {mine.map(l => <button key={l.sellerId} type="button" className={l.sellerId === lot.sellerId ? 'on' : ''} onClick={() => setChosen(l.sellerId)}>{l.sellerName} ({l.cards.length})</button>)}
            </div>
          )}
          <div className="lot-bar-row">
            <div className="lot-bar-thumbs" aria-hidden>
              {lot.cards.slice(-5).map(c => c.image ? <img key={c.id} src={c.image} alt="" /> : <i key={c.id} />)}
            </div>
            <div className="lot-bar-txt">
              <b>{T(lot.cards.length > 1 ? 'many' : 'one', { n: lot.cards.length, s: lot.sellerName })}</b>
              <small>{!priced.length ? T('noPrice') : missing ? T('partly', { v: fmtPrice(total), n: missing }) : T('asking', { v: fmtPrice(total) })}</small>
            </div>
            <button type="button" className="lot-bar-clear" onClick={() => setLot(lot.sellerId, lot.sellerName, [])}>{T('empty')}</button>
            <button type="button" className="lot-bar-go" onClick={() => openLotWindow(lot.sellerId, lot.sellerName)}>{T('offer')}</button>
          </div>
        </div>, document.body)}
      {openFor && (
        <OfferModal key={openFor.sellerId} sellerId={openFor.sellerId} sellerName={openFor.sellerName} presetCardIds={lots.find(l => l.sellerId === openFor.sellerId)?.cards.map(c => c.id)} onSelection={sync}
          onClose={closeLotWindow} onCreated={() => { setLot(openFor.sellerId, openFor.sellerName, []); closeLotWindow() }} />
      )}
    </>
  )
}
