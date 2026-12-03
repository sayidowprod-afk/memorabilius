'use client'
// Bouton « + Lot » posé sur une carte à vendre d'un autre membre (annonces de Trades, vignettes de sa galerie).
import { toast } from '@/lib/toast'
import { openLotWindow, toggleInLot, useInLot, type LotCard } from '@/lib/lotBasket'
import { MAX_LOT } from '@/lib/offers'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  add: ['+ Lot', '+ Bundle', '+ Paket', '+ Lote', '+ Lotto'],
  added: ['✓ Lot', '✓ Bundle', '✓ Paket', '✓ Lote', '✓ Lotto'],
  openAria: ['Composer un lot chez {s}', 'Build a bundle from {s}', 'Paket bei {s} zusammenstellen', 'Crear un lote de {s}', 'Componi un lotto da {s}'],
  addAria: ['Ajouter {n} au lot', 'Add {n} to the bundle', '{n} zum Paket hinzufügen', 'Añadir {n} al lote', 'Aggiungi {n} al lotto'],
  removeAria: ['Retirer {n} du lot', 'Remove {n} from the bundle', '{n} aus dem Paket entfernen', 'Quitar {n} del lote', 'Togli {n} dal lotto'],
  full: ['{n} cartes maximum par lot.', '{n} cards maximum per bundle.', 'Höchstens {n} Karten pro Paket.', 'Máximo {n} cartas por lote.', 'Massimo {n} carte per lotto.'],
})

export default function LotButton({ sellerId, sellerName, card, className = '', opens = false, onOpen }: {
  sellerId: string; sellerName: string; card: LotCard; className?: string
  opens?: boolean            // hors de sa galerie : ouvre toutes ses cartes à vendre avec celle-ci cochée (au lieu d'un simple ajout)
  onOpen?: () => void
}) {
  const T = useT()
  const on = useInLot(sellerId, card.id)
  return (
    <button type="button" className={`lot-btn${on ? ' on' : ''} ${className}`} aria-pressed={on} aria-label={opens ? T('openAria', { s: sellerName }) : T(on ? 'removeAria' : 'addAria', { n: card.nom })}
      onPointerDown={e => e.stopPropagation()}
      onClick={e => {
        e.preventDefault(); e.stopPropagation()
        const full = opens ? openLotWindow(sellerId, sellerName, card) === 'full' : toggleInLot(sellerId, sellerName, card) === 'full'
        if (full) toast.error(T('full', { n: MAX_LOT }))
        if (opens) onOpen?.()
      }}>
      {T(on ? 'added' : 'add')}
    </button>
  )
}
