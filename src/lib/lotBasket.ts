'use client'
// Lot en cours de préparation chez un vendeur (boutons « + Lot » dans Trades et dans sa galerie) : gardé sur cet appareil, un lot par vendeur.
// Rien n'est réservé ni envoyé tant que l'offre n'est pas faite ; le serveur revérifie chaque carte à ce moment-là.
import { useSyncExternalStore } from 'react'
import { MAX_LOT } from '@/lib/offers'

export type LotCard = { id: string; nom: string; image: string | null; prix: number | null }
export type Lot = { sellerId: string; sellerName: string; cards: LotCard[]; at: number }

const KEY = 'mb_lots_v1'
const TTL = 14 * 86400000
const NONE: Lot[] = []
let cache: Lot[] | null = null
const listeners = new Set<() => void>()

function read(): Lot[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((l: Lot) => l && l.sellerId && Array.isArray(l.cards) && l.cards.length && Date.now() - l.at < TTL) : NONE
  } catch { return NONE }
}
const get = () => (cache ??= read())
function save(lots: Lot[]) {
  cache = lots
  try { localStorage.setItem(KEY, JSON.stringify(lots)) } catch { /* stockage indisponible : le lot reste en mémoire */ }
  listeners.forEach(f => f())
}
function subscribe(f: () => void) {
  listeners.add(f)
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; f() } }
  window.addEventListener('storage', onStorage)
  return () => { listeners.delete(f); window.removeEventListener('storage', onStorage) }
}

/** Remplace le contenu du lot d'un vendeur (lot vide = supprimé). Le dernier lot modifié passe en tête. */
export function setLot(sellerId: string, sellerName: string, cards: LotCard[]) {
  const others = get().filter(l => l.sellerId !== sellerId)
  save(cards.length ? [{ sellerId, sellerName, cards: cards.slice(0, MAX_LOT), at: Date.now() }, ...others] : others)
}

export function toggleInLot(sellerId: string, sellerName: string, card: LotCard): 'added' | 'removed' | 'full' {
  const cards = get().find(l => l.sellerId === sellerId)?.cards || []
  if (cards.some(c => c.id === card.id)) { setLot(sellerId, sellerName, cards.filter(c => c.id !== card.id)); return 'removed' }
  if (cards.length >= MAX_LOT) return 'full'
  setLot(sellerId, sellerName, [...cards, card])
  return 'added'
}

// ── Fenêtre « toutes ses cartes à vendre » : demandée par un bouton, affichée par la barre du lot (LotBar) ──
export type LotRequest = { sellerId: string; sellerName: string }
let request: LotRequest | null = null
function ask(r: LotRequest | null) { request = r; listeners.forEach(f => f()) }
export const closeLotWindow = () => ask(null)
/** Ouvre les cartes à vendre du membre, avec son lot déjà coché (et `card`, ajoutée au passage). */
export function openLotWindow(sellerId: string, sellerName: string, card?: LotCard): 'ok' | 'full' {
  const cards = get().find(l => l.sellerId === sellerId)?.cards || []
  const missing = !!card && !cards.some(c => c.id === card.id)
  if (missing && cards.length < MAX_LOT) setLot(sellerId, sellerName, [...cards, card!])
  ask({ sellerId, sellerName })
  return missing && cards.length >= MAX_LOT ? 'full' : 'ok'
}
export const useLotRequest = () => useSyncExternalStore(subscribe, () => request, () => null)

export const useLots = () => useSyncExternalStore(subscribe, get, () => NONE)
export const useInLot = (sellerId: string, cardId: string) =>
  useSyncExternalStore(subscribe, () => !!get().find(l => l.sellerId === sellerId)?.cards.some(c => c.id === cardId), () => false)
