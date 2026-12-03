'use client'
// Fenêtre d'une annonce (Trades) : les autres cartes à vendre du même membre, à parcourir ou à ajouter au lot, et l'accès à toutes ses cartes.
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import LotButton from '@/components/LotButton'
import { useLots } from '@/lib/lotBasket'
import { fmtPrice } from '@/lib/marketplace'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  title: ['Les autres cartes à vendre de {s}', '{s}’s other cards for sale', 'Weitere Verkaufskarten von {s}', 'Otras cartas en venta de {s}', 'Altre carte in vendita di {s}'],
  all: ['Voir ses {n} cartes à vendre et composer un lot', 'See all {n} cards for sale and build a bundle', 'Alle {n} Verkaufskarten ansehen und ein Paket zusammenstellen', 'Ver sus {n} cartas en venta y crear un lote', 'Vedi le sue {n} carte in vendita e componi un lotto'],
  inLot: [' · {n} dans le lot', ' · {n} in the bundle', ' · {n} im Paket', ' · {n} en el lote', ' · {n} nel lotto'],
  view: ['Voir {n}', 'View {n}', '{n} ansehen', 'Ver {n}', 'Vedi {n}'],
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any

export default function SellerMore({ sellerId, sellerName, currentId, viewerId, select, onView, onCompose }: {
  sellerId: string; sellerName: string
  currentId: string | null            // carte affichée dans la fenêtre (pas répétée ici)
  viewerId: string | null             // sans membre connecté : on parcourt seulement
  select: string                      // colonnes attendues par la fenêtre d'annonce
  onView: (row: Row) => void
  onCompose: () => void
}) {
  const T = useT()
  const [data, setData] = useState<{ seller: string; rows: Row[]; count: number } | null>(null)
  const lot = useLots().find(l => l.sellerId === sellerId)

  useEffect(() => {
    let off = false
    ;(async () => {
      const [{ data: rows, count }, { data: hidden }] = await Promise.all([
        supabase.from('cartes_manuelles').select(select, { count: 'exact' })
          .eq('user_id', sellerId).eq('disponible_vente', true).not('vendue', 'is', true).not('reservee', 'is', true)
          .order('created_at', { ascending: false }).limit(16),
        supabase.from('cartes_privees').select('card_key').eq('user_id', sellerId),
      ])
      if (off) return
      const keys = new Set((hidden || []).map(h => h.card_key))
      setData({ seller: sellerId, rows: ((rows || []) as Row[]).filter(r => !r.image_recto || !keys.has(r.image_recto)), count: count || 0 })
    })()
    return () => { off = true }
  }, [sellerId, select])

  if (!data || data.seller !== sellerId || !data.count) return null
  const others = data.rows.filter(r => String(r.id) !== currentId)
  const canAct = !!viewerId && viewerId !== sellerId

  return (
    <section className="seller-more">
      {others.length > 0 && (<>
        <h4>{T('title', { s: sellerName })}</h4>
        <ul>
          {others.map(r => (
            <li key={r.id}>
              <button type="button" className="sm-card" onClick={() => onView(r)} title={[r.nom, r.annee, r.marque].filter(Boolean).join(' · ')} aria-label={T('view', { n: r.nom || '' })}>
                {r.image_recto_thumb || r.image_recto ? <img src={r.image_recto_thumb || r.image_recto} alt="" loading="lazy" decoding="async" /> : <i />}
                <small>{r.prix_vente != null ? fmtPrice(Number(r.prix_vente)) : ' '}</small>
              </button>
              {canAct && <LotButton className="sm-add" sellerId={sellerId} sellerName={sellerName} card={{ id: String(r.id), nom: r.nom, image: r.image_recto_thumb || r.image_recto, prix: r.prix_vente != null ? Number(r.prix_vente) : null }} />}
            </li>
          ))}
        </ul>
      </>)}
      {canAct && <button type="button" className="sm-all" onClick={onCompose}>{T('all', { n: data.count })}{lot ? T('inLot', { n: lot.cards.length }) : ''}</button>}
    </section>
  )
}
