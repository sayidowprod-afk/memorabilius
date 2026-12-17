'use client'
// Choix du format d'une carte : 5 vignettes sur une ligne, dessinées à l'échelle réelle (standard, horizontale, slab, booklet vertical / horizontal).
// Un booklet = deux cartes côte à côte : « vertical » = 2 portraits (format standard + booklet), « horizontal » = 2 paysages (format horizontal + booklet).
import { useLang } from '@/lib/LangContext'

type Tile = { id: 'standard' | 'horizontal' | 'slab' | 'bv' | 'bh'; w: number; h: number; booklet: boolean; format: string; key: 'addcard_fmt_standard' | 'addcard_fmt_horizontal' | 'addcard_fmt_slab' | 'addcard_fmt_booklet_v' | 'addcard_fmt_booklet_h' }
const TILES: Tile[] = [
  { id: 'standard', w: 25, h: 35, booklet: false, format: 'standard', key: 'addcard_fmt_standard' },
  { id: 'horizontal', w: 35, h: 25, booklet: false, format: 'horizontal', key: 'addcard_fmt_horizontal' },
  { id: 'slab', w: 32, h: 53, booklet: false, format: 'slab', key: 'addcard_fmt_slab' },
  { id: 'bv', w: 50, h: 35, booklet: true, format: 'standard', key: 'addcard_fmt_booklet_v' },
  { id: 'bh', w: 70, h: 25, booklet: true, format: 'horizontal', key: 'addcard_fmt_booklet_h' },
]

function Sil({ tile }: { tile: Tile }) {
  const size = 48, k = size / Math.max(53, tile.w, tile.h), w = tile.w * k, h = tile.h * k, x0 = (size - w) / 2, y0 = (size - h) / 2
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }
  return (
    <svg className="fp-sil" viewBox={`0 0 ${size} ${size}`} aria-hidden>
      {tile.booklet
        ? [x0, x0 + (w - 2.5) / 2 + 2.5].map((x, i) => <rect key={i} x={x} y={y0} width={(w - 2.5) / 2} height={h} rx={2} {...common} />)
        : <rect x={x0} y={y0} width={w} height={h} rx={2.5} {...common} />}
      {tile.id === 'slab' && <rect x={x0 + 3} y={y0 + 9} width={w - 6} height={h - 12} rx={1.5} {...common} strokeWidth={1} />}
    </svg>
  )
}

export default function FormatPicker({ format, booklet, onChange }: { format: string; booklet: boolean; onChange: (format: string, booklet: boolean) => void }) {
  const { t } = useLang()
  const current = booklet ? (format === 'horizontal' ? 'bh' : 'bv') : (['standard', 'horizontal', 'slab'].includes(format) ? format : 'standard')
  return (
    <div className="fp-grid" role="radiogroup">
      {TILES.map(tile => {
        const on = current === tile.id
        return (
          <button key={tile.id} type="button" role="radio" aria-checked={on} className={`fp-tile${on ? ' on' : ''}${tile.booklet ? ' bk' : ''}`} onClick={() => onChange(tile.format, tile.booklet)}>
            <Sil tile={tile} />
            <span className="fp-label">{t(tile.key)}</span>
          </button>
        )
      })}
    </div>
  )
}
