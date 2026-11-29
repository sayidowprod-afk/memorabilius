import { PACK_CARDS } from '@/lib/packs'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  cards: ['{n} CARTES', '{n} CARDS', '{n} KARTEN', '{n} CARTAS', '{n} CARTE'],
  rare: ['1 RARE GARANTIE', '1 RARE GUARANTEED', '1 SELTENE GARANTIERT', '1 RARA GARANTIZADA', '1 RARA GARANTITA'],
})

// Visuel du pack (image générée, fond détouré) + textes en HTML : « 6 cartes » reste net et traduisible.
// Dessiné 2 fois dans la fenêtre d'ouverture (bande du haut et corps), découpées par le même bord déchiré.
export function PackArt() {
  const T = useT()
  return (
    <div className="pk-art-img">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/packs/pack-classic.webp?v=1" alt="" draggable={false} />
      <div className="lbl-bot"><em>{T('cards', { n: PACK_CARDS })}</em><small>{T('rare')}</small></div>
      <div className="sheen"><i /></div>
    </div>
  )
}
