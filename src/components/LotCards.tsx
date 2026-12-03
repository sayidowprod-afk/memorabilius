'use client'
// Détail des cartes d'une offre groupée (bulle de conversation, Échanges, Mes ventes) : le vendeur doit voir TOUTES les cartes du lot.
import { useState } from 'react'
import { fmtPrice } from '@/lib/marketplace'
import type { OfferCardSnapshot } from '@/lib/offers'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  show: ['Voir les {n} cartes ▾', 'See all {n} cards ▾', 'Alle {n} Karten ansehen ▾', 'Ver las {n} cartas ▾', 'Vedi le {n} carte ▾'],
  hide: ['Masquer les cartes ▴', 'Hide the cards ▴', 'Karten ausblenden ▴', 'Ocultar las cartas ▴', 'Nascondi le carte ▴'],
  lotOf: ['Lot de {n} cartes', 'Bundle of {n} cards', 'Paket mit {n} Karten', 'Lote de {n} cartas', 'Lotto di {n} carte'],
  noPrice: ['sans prix', 'no price', 'ohne Preis', 'sin precio', 'senza prezzo'],
})

/** Titre d'une offre : « Lot de n cartes » dans la langue du lecteur, sinon le nom de la carte. */
export function useOfferName() {
  const T = useT()
  return (card: OfferCardSnapshot | null | undefined, fallback: string) => card?.lot && card.lot.length > 1 ? T('lotOf', { n: card.lot.length }) : card?.nom || fallback
}

export default function LotCards({ cards }: { cards?: OfferCardSnapshot[] }) {
  const T = useT()
  const [open, setOpen] = useState(false)
  if (!cards || cards.length < 2) return null
  return (
    <div className="lot-cards">
      <button type="button" className="lot-cards-toggle" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? T('hide') : T('show', { n: cards.length })}</button>
      {open && (
        <ul>
          {cards.map(c => (
            <li key={c.id}>
              <a href={c.image || undefined} target="_blank" rel="noopener noreferrer">
                {c.thumb || c.image ? <img src={c.thumb || c.image || ''} alt="" loading="lazy" decoding="async" /> : <i />}
                <span>{c.nom}</span>
                <small>{c.prix != null ? fmtPrice(Number(c.prix)) : T('noPrice')}</small>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
