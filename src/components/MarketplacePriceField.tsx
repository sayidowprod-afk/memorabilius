'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/lib/ThemeContext'
import { toast } from '@/lib/toast'
import { parsePrice } from '@/lib/marketplace'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  sales1: ['vente', 'sale', 'Verkauf', 'venta', 'vendita'],
  salesN: ['ventes', 'sales', 'Verkäufe', 'ventas', 'vendite'],
  listing1: ['annonce', 'listing', 'Anzeige', 'anuncio', 'annuncio'],
  listingN: ['annonces', 'listings', 'Anzeigen', 'anuncios', 'annunci'],
  rangeLine: ['({n} {w} · de {a} € à {b} €)', '({n} {w} · from {a} € to {b} €)', '({n} {w} · von {a} € bis {b} €)', '({n} {w} · de {a} € a {b} €)', '({n} {w} · da {a} € a {b} €)'],
  prixRetire: ['Prix retiré', 'Price removed', 'Preis entfernt', 'Precio retirado', 'Prezzo rimosso'],
  prixPublicEnregistreEtiquette: ['Prix public enregistré : étiquette ajoutée sur la carte', 'Public price saved: label added to the card', 'Öffentlicher Preis gespeichert: Etikett auf der Karte hinzugefügt', 'Precio público guardado: etiqueta añadida a la carta', 'Prezzo pubblico salvato: etichetta aggiunta alla carta'],
  prixPriveEnregistreToi: ['Prix privé enregistré (toi seul le vois)', 'Private price saved (only you can see it)', 'Privater Preis gespeichert (nur du siehst ihn)', 'Precio privado guardado (solo tú lo ves)', 'Prezzo privato salvato (solo tu lo vedi)'],
  reservationLeveeLaCarte: ['Réservation levée : la carte peut de nouveau recevoir des offres', 'Reservation lifted: the card can receive offers again', 'Reservierung aufgehoben: Die Karte kann wieder Angebote erhalten', 'Reserva levantada: la carta puede volver a recibir ofertas', 'Riserva tolta: la carta può di nuovo ricevere offerte'],
  prixDeLaCarte: ['🏷️ Prix de la carte', '🏷️ Card price', '🏷️ Preis der Karte', '🏷️ Precio de la carta', '🏷️ Prezzo della carta'],
  visibiliteDuPrix: ['Visibilité du prix', 'Price visibility', 'Sichtbarkeit des Preises', 'Visibilidad del precio', 'Visibilità del prezzo'],
  prive: ['🔒 Privé', '🔒 Private', '🔒 Privat', '🔒 Privado', '🔒 Privato'],
  publicLePrixEst: ['Public : le prix est affiché sur la carte et elle passe en Vente/Trade.', 'Public: the price is shown on the card and it becomes For sale/Trade.', 'Öffentlich: Der Preis wird auf der Karte angezeigt und sie wird zu Verkauf/Tausch.', 'Público: el precio se muestra en la carta y pasa a Venta/Trade.', 'Pubblico: il prezzo viene mostrato sulla carta e passa a Vendita/Trade.'],
  priveSeulToiVois: ['Privé : seul toi vois ce prix (valeur de ta collection), rien n’est affiché sur la carte.', 'Private: only you see this price (your collection’s value), nothing is shown on the card.', 'Privat: Nur du siehst diesen Preis (Wert deiner Sammlung), auf der Karte wird nichts angezeigt.', 'Privado: solo tú ves este precio (valor de tu colección), no se muestra nada en la carta.', 'Privato: solo tu vedi questo prezzo (valore della tua collezione), non viene mostrato nulla sulla carta.'],
  reserveeUneOffreA: ['🔒 Réservée : une offre a été acceptée pour cette carte.', '🔒 Reserved: an offer has been accepted for this card.', '🔒 Reserviert: Für diese Karte wurde ein Angebot angenommen.', '🔒 Reservada: se ha aceptado una oferta por esta carta.', '🔒 Riservata: è stata accettata un’offerta per questa carta.'],
  leverLaReservation: ['Lever la réservation', 'Lift the reservation', 'Reservierung aufheben', 'Levantar la reserva', 'Togli la riserva'],
  mettreAJour: ['Mettre à jour', 'Update', 'Aktualisieren', 'Actualizar', 'Aggiorna'],
  ajouterLePrix: ['Ajouter le prix', 'Add the price', 'Preis hinzufügen', 'Añadir el precio', 'Aggiungi il prezzo'],
  retirer: ['Retirer', 'Remove', 'Entfernen', 'Quitar', 'Rimuovi'],
  prixConseille: ['💡 Prix conseillé', '💡 Suggested price', '💡 Empfohlener Preis', '💡 Precio aconsejado', '💡 Prezzo consigliato'],
  pasAssezDAnnonces: ['Pas assez d’annonces ou de ventes trouvées pour cette carte : fixe ton prix à la main.', 'Not enough listings or sales found for this card: set your price by hand.', 'Nicht genug Anzeigen oder Verkäufe für diese Karte gefunden: Lege deinen Preis von Hand fest.', 'No se han encontrado suficientes anuncios o ventas para esta carta: fija tu precio a mano.', 'Non sono stati trovati abbastanza annunci o vendite per questa carta: fissa il prezzo a mano.'],
  medianeDesVentesRecentes: ['Médiane des ventes récentes', 'Median of recent sales', 'Median der letzten Verkäufe', 'Mediana de las ventas recientes', 'Mediana delle vendite recenti'],
  medianeDesAnnoncesEn: ['Médiane des annonces en cours', 'Median of ongoing listings', 'Median der laufenden Anzeigen', 'Mediana de los anuncios en curso', 'Mediana degli annunci in corso'],
  ceSontDesPrix: ['Ce sont des prix demandés par des vendeurs, pas des ventes conclues : vise un peu en dessous pour vendre vite.', 'These are asking prices from sellers, not completed sales: aim a little below to sell quickly.', 'Das sind Wunschpreise von Verkäufern, keine abgeschlossenen Verkäufe: Peile etwas darunter an, um schnell zu verkaufen.', 'Son precios pedidos por vendedores, no ventas concluidas: apunta un poco por debajo para vender rápido.', 'Sono prezzi richiesti dai venditori, non vendite concluse: punta un po’ sotto per vendere in fretta.'],
})
type TFn = ReturnType<typeof useT>

// Carte décrite pour chercher sa cote (mêmes paramètres que CardValueModule / /api/ebay-sold).
export type PriceSuggestCard = { name: string; set?: string; year?: string; num?: string; variant?: string; rc?: boolean; auto?: boolean; patch?: boolean; grade?: string; img?: string }
type Suggestion = { median: number; min: number; max: number; n: number; source: 'sold' | 'active' }

// Prix d'une carte « Vente/Trade » dans le viewer 3D (propriétaire) -- affiché en étiquette sur la carte.
// `suggest` : bouton « Prix conseillé » (médiane des ventes eBay récentes, à défaut des annonces en cours), à la demande
// pour ne pas consommer le quota eBay à chaque ouverture.
// Prix unique avec un interrupteur Public / Privé :
//  - Public : prix affiché sur la carte (prix_vente) et carte marquée « Vente/Trade » ;
//  - Privé  : visible par toi seul (pas d'étiquette).
// Dans les deux cas le montant est aussi enregistré comme valeur estimée (card_values, via onValueSave), qui alimente les statistiques.
export default function MarketplacePriceField({ cardId, price, privateValue, forSale, onValueSave, onSaved, suggest, reserved, onReleased }: {
  cardId: string
  price?: number | null            // prix public (prix_vente)
  privateValue?: number | null     // valeur estimée privée (card_values)
  forSale?: boolean                // carte marquée Vente/Trade
  onValueSave?: (val: number | null) => void | Promise<void>
  onSaved: (price: number | null) => void
  suggest?: PriceSuggestCard
  reserved?: boolean          // carte réservée (offre acceptée) : le vendeur peut lever la réservation
  onReleased?: () => void
}) {
  const T = useT()
  const { dark } = useTheme()
  const current = price ?? privateValue ?? null
  const [mode, setMode] = useState<'public' | 'private'>(price != null || forSale ? 'public' : 'private')
  const [value, setValue] = useState(current != null ? String(current) : '')
  const [busy, setBusy] = useState(false)
  const [sug, setSug] = useState<null | 'loading' | 'none' | Suggestion>(null)

  useEffect(() => { setMode(price != null || forSale ? 'public' : 'private') }, [cardId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setValue(current != null ? String(current) : ''); setSug(null) }, [cardId, price, privateValue]) // eslint-disable-line react-hooks/exhaustive-deps

  const parsed = parsePrice(value)
  const valid = parsed !== null

  const askSuggestion = async () => {
    if (!suggest?.name) return
    setSug('loading')
    try {
      const params = new URLSearchParams({ name: suggest.name })
      if (suggest.set) params.set('set', suggest.set)
      if (suggest.year) params.set('year', suggest.year)
      if (suggest.num) params.set('num', suggest.num)
      if (suggest.variant) params.set('variant', suggest.variant)
      if (suggest.rc) params.set('rc', 'true')
      if (suggest.auto) params.set('auto', 'true')
      if (suggest.patch) params.set('patch', 'true')
      if (suggest.grade) params.set('grade', suggest.grade)
      if (suggest.img) params.set('img', suggest.img)
      const json = await (await fetch(`/api/ebay-sold?${params.toString()}`)).json()
      const pool: Array<{ price: number }> = json.priceSource === 'sold' ? json.sold : json.priceSource === 'active' ? json.active : []
      if (!pool?.length || !(json.median > 0)) { setSug('none'); return }
      setSug({ median: Math.round(json.median), min: Math.round(json.min), max: Math.round(json.max), n: pool.length, source: json.priceSource })
    } catch { setSug('none') }
  }

  const save = async (next: number | null, m: 'public' | 'private' = mode) => {
    setBusy(true)
    // Public : mettre un prix marque aussi la carte « Vente/Trade » (même effet que le bouton). Privé : on retire seulement l'étiquette publique.
    const patch = m === 'public'
      ? (next === null ? { prix_vente: null } : { prix_vente: next, disponible_vente: true })
      : (price != null ? { prix_vente: null } : null)
    if (patch) {
      const { error } = await supabase.from('cartes_manuelles').update(patch).eq('id', cardId)
      if (error) { setBusy(false); toast.error(error.message); return }
    }
    try { await onValueSave?.(next) } catch { /* la valeur privée est secondaire */ }
    setBusy(false)
    toast.success(next === null ? T('prixRetire') : m === 'public' ? T('prixPublicEnregistreEtiquette') : T('prixPriveEnregistreToi'))
    if (m === 'public' || price != null) onSaved(m === 'public' ? next : null)
    // prévient les membres dont la wishlist attend cette carte à ce prix (prix cible) ; sans effet si personne n'est concerné
    if (next !== null && m === 'public') {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) fetch('/api/wishlist-price-alert', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ cardId }) }).catch(() => {})
      })
    }
  }

  const release = async () => {
    setBusy(true)
    const { error } = await supabase.from('cartes_manuelles').update({ reservee: false }).eq('id', cardId)
    setBusy(false)
    if (error) { toast.error(error.message); return }
    toast.success(T('reservationLeveeLaCarte'))
    onReleased?.()
  }

  // Bascule Public/Privé : si un montant existe déjà, il est appliqué tout de suite dans le nouveau mode
  const switchMode = async (m: 'public' | 'private') => {
    if (m === mode || busy) return
    setMode(m)
    if (current != null) await save(current, m)
  }

  const border = dark ? '#3a3a3a' : '#d8dde8'
  return (
    <div style={{ gridColumn: '1 / -1', border: `1px solid ${border}`, borderRadius: 10, padding: 12, background: dark ? '#1c1c1c' : '#f7f9fd' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: dark ? '#ddd' : '#333', flex: 1 }}>{T('prixDeLaCarte')}</div>
        <div role="group" aria-label={T('visibiliteDuPrix')} style={{ display: 'flex', border: '2px solid #003DA6' }}>
          {([['public', '🌐 Public'], ['private', T('prive')]] as const).map(([k, label]) => (
            <button key={k} type="button" disabled={busy} aria-pressed={mode === k} onClick={() => switchMode(k)}
              style={{ padding: '5px 12px', border: 'none', fontWeight: 800, fontSize: 12, cursor: 'pointer', background: mode === k ? '#003DA6' : 'transparent', color: mode === k ? '#fff' : (dark ? '#ddd' : '#003DA6') }}>{label}</button>
          ))}
        </div>
      </div>
      <div style={{ fontSize: 11, marginBottom: 8, color: dark ? '#aaa' : '#666' }}>
        {mode === 'public' ? T('publicLePrixEst') : T('priveSeulToiVois')}
      </div>
      {reserved && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10, padding: '8px 10px', border: '2px solid #c98a12', background: dark ? '#2a2000' : '#fff6dc', fontSize: 12, fontWeight: 700, color: dark ? '#ffd98a' : '#7a4f00' }}>
          <span style={{ flex: '1 1 160px' }}>{T('reserveeUneOffreA')}</span>
          <button type="button" disabled={busy} onClick={release} style={{ border: '2px solid currentColor', background: 'transparent', color: 'inherit', padding: '4px 10px', fontWeight: 800, fontSize: 11, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '.05em' }}>{T('leverLaReservation')}</button>
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 110px', minWidth: 100 }}>
          <input
            type="text" inputMode="decimal" value={value} placeholder="ex : 25"
            onChange={e => setValue(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && valid && !busy) save(parsed) }}
            style={{ width: '100%', boxSizing: 'border-box', padding: '10px 28px 10px 12px', borderRadius: 8, border: `1px solid ${border}`, background: dark ? '#2a2a2a' : '#fff', color: dark ? '#eee' : '#222', fontSize: 15, fontWeight: 700 }}
          />
          <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: dark ? '#aaa' : '#777' }}>€</span>
        </div>
        <button type="button" disabled={!valid || busy} onClick={() => save(parsed)}
          style={{ padding: '10px 14px', borderRadius: 8, border: 'none', background: '#003DA6', color: '#fff', fontWeight: 800, fontSize: 13, cursor: !valid || busy ? 'default' : 'pointer', opacity: !valid || busy ? 0.5 : 1 }}>
          {current != null ? T('mettreAJour') : T('ajouterLePrix')}
        </button>
        {current != null && (
          <button type="button" disabled={busy} onClick={() => save(null)}
            style={{ padding: '10px 14px', borderRadius: 8, border: `1px solid ${border}`, background: 'transparent', color: dark ? '#ddd' : '#555', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            {T('retirer')}
          </button>
        )}
        {suggest?.name && (
          <button type="button" disabled={sug === 'loading'} onClick={askSuggestion}
            style={{ padding: '10px 14px', borderRadius: 8, border: `1px solid ${border}`, background: 'transparent', color: dark ? '#ddd' : '#555', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            {sug === 'loading' ? 'Recherche…' : T('prixConseille')}
          </button>
        )}
      </div>
      {sug === 'none' && <div style={{ marginTop: 8, fontSize: 12, color: dark ? '#aaa' : '#666' }}>{T('pasAssezDAnnonces')}</div>}
      {sug && typeof sug === 'object' && (
        <div style={{ marginTop: 8, fontSize: 12, lineHeight: 1.5, color: dark ? '#ddd' : '#333' }}>
          <b>{sug.source === 'sold' ? T('medianeDesVentesRecentes') : T('medianeDesAnnoncesEn')} : {sug.median} €</b>{' '}
          <span style={{ color: dark ? '#aaa' : '#666' }}>{T('rangeLine', { n: sug.n, w: sug.source === 'sold' ? T(sug.n > 1 ? 'salesN' : 'sales1') : T(sug.n > 1 ? 'listingN' : 'listing1'), a: sug.min, b: sug.max })}</span>
          {sug.source === 'active' && <div style={{ color: dark ? '#aaa' : '#666' }}>{T('ceSontDesPrix')}</div>}
          <div style={{ marginTop: 6 }}>
            <button type="button" onClick={() => setValue(String(sug.median))}
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #003DA6', background: 'transparent', color: '#003DA6', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
              Utiliser {sug.median} €
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
