'use client'
import { teamList, hasTeam } from '@/lib/cardTeams'
import { useState, useMemo, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { saveOrShareFile } from '@/lib/saveOrShare'
import { useLang, localeFor, type Lang } from '@/lib/LangContext'
import { numTier, numShort, mix, rgba, TAG_BASE } from '@/lib/cardTags'
import { makeUseT, translate } from '@/lib/i18nFeature'
import { currentLang } from '@/lib/uiLocale'

const useT = makeUseT({
  carre: ['Carré', 'Square', 'Quadrat', 'Cuadrado', 'Quadrato'],
  exporteLeMemorabiliusFr: ['Exporté le {v0} · memorabilius.fr', 'Exported on {v0} · memorabilius.fr', 'Exportiert am {v0} · memorabilius.fr', 'Exportado el {v0} · memorabilius.fr', 'Esportato il {v0} · memorabilius.fr'],
})
type TFn = ReturnType<typeof useT>

interface Card {
  f: string; b?: string; n: string; v: string; y: string; br: string; s: string; t: string
  rc: boolean; auto: boolean; patch: boolean; num: string; g: string; card_number?: string; beckett_designation?: string
  id_manuelle?: string
}
interface Props {
  cards: Card[]
  profileName: string
  avatarUrl: string
  accent: string
  lang: Lang
  cardValues?: Map<string, number>
  isOwner?: boolean
  // Pré-restreint la liste à un sous-ensemble (ex: sélection multiple en cours
  // dans la galerie) — l'utilisateur peut toujours affiner avec les filtres du
  // popup par-dessus, mais démarre sur exactement ce lot plutôt que tout.
  restrictToKeys?: Set<string> | null
  // Contrôle externe de l'ouverture (ex: bouton "Partager la sélection" dans
  // la barre d'actions groupées) — sans ces props, le composant gère son état
  // d'ouverture lui-même via son propre bouton.
  open?: boolean
  onOpenChange?: (open: boolean) => void
  hideTrigger?: boolean
}

const FORMATS = {
  a4:     { label: 'A4',    w: 1240, h: 1754 },
  a3:     { label: 'A3',    w: 1754, h: 2480 },
  square: { get label() { return translate(['Carré', 'Square', 'Quadrat', 'Cuadrado', 'Quadrato'], currentLang()) }, w: 1080, h: 1080 },
  story:  { label: 'Story', w: 1080, h: 1920 },
} as const
type FormatKey = keyof typeof FORMATS

interface Options {
  format: FormatKey
  bgType: 'white' | 'black' | 'custom'
  bgColor: string
  showName: boolean
  showInfo: boolean
  showVariation: boolean
  showBadges: boolean
  beckett: boolean
}

const CARD_RATIO = 3.5 / 2.5
const HEADER_H = 90
const FOOTER_H = 34
const PAD = 22
const GAP = 10
const NAME_AREA = 62  // badges + nom + variation + info
const SCALE = 2       // résolution 2× pour la qualité

const PLACEHOLDER = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="300" height="420" fill="%23ddd"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23aaa" font-size="40">?</text></svg>'

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => {
      const img2 = new Image()
      img2.onload = () => resolve(img2)
      img2.onerror = () => { const fb = new Image(); fb.onload = () => resolve(fb); fb.src = PLACEHOLDER }
      img2.src = src
    }
    img.src = src
  })
}

async function loadImgs(srcs: string[], limit = 20): Promise<HTMLImageElement[]> {
  const out: HTMLImageElement[] = new Array(srcs.length)
  let i = 0
  async function worker() {
    while (i < srcs.length) { const idx = i++; out[idx] = await loadImg(srcs[idx]) }
  }
  await Promise.all(Array.from({ length: Math.min(limit, srcs.length) }, worker))
  return out
}

// Trouve le nb de colonnes qui maximise la taille des cartes tout en remplissant la hauteur.
// Les solutions width-constrained (hauteur non remplie) sont pénalisées par leur taux de remplissage.
function bestCols(n: number, availW: number, availH: number, textBelow: boolean): number {
  let bestC = 1, bestScore = 0
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c)
    const cardWest = (availW - GAP * (c - 1)) / c
    const nameH = textBelow ? Math.min(NAME_AREA, Math.max(20, Math.round(cardWest * 0.45))) : 0
    const cardHfromH = (availH - GAP * (r - 1) - nameH * r) / r
    if (cardHfromH <= 0) continue
    const cardW = Math.min(cardWest, cardHfromH / CARD_RATIO)
    const cardH = cardW * CARD_RATIO
    const gridH = r * (cardH + nameH) + GAP * (r - 1)
    // Solutions qui remplissent la hauteur scorent plein ; les autres sont pénalisées
    const fillRatio = Math.min(1, gridH / availH)
    const score = cardHfromH / CARD_RATIO <= cardWest ? cardW : cardW * fillRatio
    if (score > bestScore) { bestScore = score; bestC = c }
  }
  return bestC
}

let fontPromise: Promise<void> | null = null
async function loadFont() {
  if (!fontPromise) fontPromise = (async () => {
    try {
      const f = new FontFace('Inter', "url(https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiJ-Ek-_EeA.woff2)")
      await f.load(); document.fonts.add(f)
    } catch {}
  })()
  return fontPromise
}

function trunc(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1)
  return t + '…'
}

async function generate(cards: Card[], profileName: string, avatarUrl: string, accent: string, lang: Lang, opts: Options): Promise<Blob> {
  await loadFont()

  const { w, h } = FORMATS[opts.format]
  const canvas = document.createElement('canvas')
  // Résolution 2× pour la qualité
  canvas.width = w * SCALE; canvas.height = h * SCALE
  const ctx = canvas.getContext('2d')!
  ctx.scale(SCALE, SCALE)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  const bg = opts.bgType === 'white' ? '#ffffff' : opts.bgType === 'black' ? '#111111' : opts.bgColor
  const isDark = opts.bgType === 'black' || (opts.bgType === 'custom' && parseInt(opts.bgColor.replace('#', ''), 16) < 0x999999 * 3)
  const textColor = isDark ? '#ffffff' : '#111111'
  const subColor = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.38)'
  const FONT = 'Inter, Arial, sans-serif'

  const hasText = opts.showName || opts.showInfo || opts.showVariation
  const hasBelow = hasText || opts.showBadges
  const availW = w - PAD * 2
  const availH = h - HEADER_H - FOOTER_H - PAD * 2
  const cols = bestCols(cards.length, availW, availH, hasBelow)
  const rows = Math.ceil(cards.length / cols)
  // nameH proportionnel à la largeur de carte (même formule que bestCols)
  const cardWfromW = (availW - GAP * (cols - 1)) / cols
  const nameH = hasBelow ? Math.min(NAME_AREA, Math.max(20, Math.round(cardWfromW * 0.45))) : 0
  // Taille des cartes : contrainte la plus restrictive entre largeur et hauteur
  const cardHfromH = (availH - GAP * (rows - 1) - nameH * rows) / rows
  const cardW = Math.floor(Math.min(cardWfromW, cardHfromH / CARD_RATIO))
  const cardH = Math.floor(cardW * CARD_RATIO)
  // Grille centrée dans les deux dimensions
  const gridW = cols * cardW + GAP * (cols - 1)
  const gridH = rows * (cardH + nameH) + GAP * (rows - 1)
  const gridX = PAD + Math.round((availW - gridW) / 2)
  const gridY = HEADER_H + PAD + Math.round((availH - gridH) / 2)
  const vGap = GAP

  // Fond
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h)

  // Fond texturé : grille de points subtils
  if (true) {
    const dotColor = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'
    const spacing = 18
    ctx.fillStyle = dotColor
    for (let dy = spacing; dy < h; dy += spacing)
      for (let dx = spacing; dx < w; dx += spacing)
        ctx.fillRect(dx, dy, 1.5, 1.5)
  }

  // Header gradient
  const grad = ctx.createLinearGradient(0, 0, w, HEADER_H)
  const accentDark = accent + 'cc' // version plus sombre via opacité
  grad.addColorStop(0, accent)
  grad.addColorStop(1, accentDark)
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, HEADER_H)
  // Légère ligne de séparation en bas du header
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, HEADER_H - 2, w, 2)

  const avS = Math.round(HEADER_H * 0.62)
  const avX = PAD + avS / 2, avY = HEADER_H / 2
  try {
    const av = await loadImg(avatarUrl)
    ctx.save(); ctx.beginPath(); ctx.arc(avX, avY, avS / 2, 0, Math.PI * 2); ctx.clip()
    ctx.drawImage(av, PAD, avY - avS / 2, avS, avS); ctx.restore()
  } catch {}
  const tx = PAD + avS + 12
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(HEADER_H * 0.27)}px ${FONT}`
  ctx.fillText(profileName, tx, avY - HEADER_H * 0.12)

  // Stats RC / AUTO / PATCH
  const rcCount = cards.filter(c => c.rc).length
  const autoCount = cards.filter(c => c.auto).length
  const patchCount = cards.filter(c => c.patch).length
  const numCount = cards.filter(c => c.num).length
  const statParts = [
    `${cards.length} carte${cards.length > 1 ? 's' : ''}`,
    rcCount ? `${rcCount} RC` : '',
    autoCount ? `${autoCount} AUTO` : '',
    patchCount ? `${patchCount} PATCH` : '',
    numCount ? `${numCount} #NUM` : '',
  ].filter(Boolean).join(' · ')
  ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.font = `400 ${Math.round(HEADER_H * 0.155)}px ${FONT}`
  ctx.fillText(statParts, tx, avY + HEADER_H * 0.16)

  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = `400 ${Math.round(HEADER_H * 0.14)}px ${FONT}`
  ctx.fillText(new Date().toLocaleDateString(localeFor(lang)), w - PAD, avY)
  ctx.textAlign = 'left'

  const images = await loadImgs(cards.map(c => c.f))

  // Tailles de texte proportionnelles à la carte, plafonnées
  const tagH   = Math.min(14, Math.max(9,  Math.round(cardW * 0.075)))
  const tagFont = Math.round(tagH * 0.7)
  const nameFs = Math.min(13, Math.max(8,  Math.round(cardW * 0.085)))
  const varFs  = Math.min(11, Math.max(7,  Math.round(cardW * 0.072)))
  const infoFs = Math.min(10, Math.max(6,  Math.round(cardW * 0.062)))

  const lastRowCount = cards.length % cols || cols
  const lastRowOffset = lastRowCount < cols ? ((cols - lastRowCount) * (cardW + GAP)) / 2 : 0

  cards.forEach((card, i) => {
    const col = i % cols, row = Math.floor(i / cols)
    const isLastRow = row === rows - 1
    const x = Math.round(gridX + col * (cardW + GAP) + (isLastRow ? lastRowOffset : 0))
    const y = Math.round(gridY + row * (cardH + nameH + vGap))

    // Image carte
    ctx.shadowColor = 'rgba(0,0,0,0.15)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2
    ctx.drawImage(images[i], x, y, cardW, cardH)
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0

    if (!hasBelow) return

    // Zone sous la carte
    let lineY = y + cardH + 4
    ctx.textBaseline = 'top'

    // Badges (sous la carte, comme la galerie) : etiquettes "teintees" RC / AUTO / tirage / PATCH
    if (opts.showBadges) {
      const items: { kind: 'rc' | 'auto' | 'patch' | 'num'; text: string; num?: string }[] = []
      if (card.rc) items.push({ kind: 'rc', text: 'RC' })
      if (card.auto) items.push({ kind: 'auto', text: 'AUTO' })
      if (card.num) items.push({ kind: 'num', text: numShort(card.num) || 'NUM', num: card.num })
      if (card.patch) items.push({ kind: 'patch', text: 'PATCH' })
      const grade = card.g && card.g !== 'Raw' ? card.g : ''
      if (items.length || grade) {
        const avail = cardW - 4
        const gap = 3
        let pillH = Math.max(14, Math.round(tagH * 1.5))
        const setFont = (ph: number) => { ctx.font = `900 ${Math.max(7, Math.round(ph * 0.5))}px ${FONT}` }
        const measure = (ph: number) => { setFont(ph); return items.reduce((a, it) => a + ctx.measureText(it.text).width + ph * 0.9 + gap, 0) }
        const total = measure(pillH)
        if (total > avail) pillH = Math.max(11, Math.floor(pillH * (avail / total)))   // tout reste sur la ligne
        setFont(pillH)
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        let tagX = x + 2
        items.forEach(it => {
          const w = Math.round(ctx.measureText(it.text).width + pillH * 0.9)
          const r = Math.round(pillH * 0.28)
          const tier = it.kind === 'num' ? numTier(it.num) : 'std'
          if (tier !== 'std') {
            const stops = tier === 'gold' ? ['#b8860b', '#ffd700', '#fffacd', '#ffd700', '#b8860b'] : tier === 'silver' ? ['#555555', '#c0c0c0', '#ffffff', '#c0c0c0', '#555555'] : ['#6d3a00', '#cd7f32', '#f5cba7', '#cd7f32', '#6d3a00']
            const g = ctx.createLinearGradient(tagX, lineY, tagX + w, lineY + pillH)
            stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
            ctx.fillStyle = g
            ctx.beginPath(); ctx.roundRect(tagX, lineY, w, pillH, r); ctx.fill()
            ctx.fillStyle = tier === 'gold' ? '#3d2800' : tier === 'silver' ? '#111111' : '#ffffff'
          } else {
            const c = TAG_BASE[it.kind]
            ctx.fillStyle = rgba(c, isDark ? 0.32 : 0.18)
            ctx.beginPath(); ctx.roundRect(tagX, lineY, w, pillH, r); ctx.fill()
            ctx.strokeStyle = rgba(c, 0.85); ctx.lineWidth = 1
            ctx.beginPath(); ctx.roundRect(tagX + 0.5, lineY + 0.5, w - 1, pillH - 1, r); ctx.stroke()
            ctx.fillStyle = isDark ? mix(c, 0.7) : mix(c, -0.3)
          }
          ctx.fillText(it.text, tagX + w / 2, lineY + pillH / 2 + 0.5)
          tagX += w + gap
        })
        if (grade) {
          ctx.font = `700 ${tagFont}px ${FONT}`
          const tw = ctx.measureText(grade).width + tagFont + 2
          if (tagX + tw <= x + cardW) {
            ctx.fillStyle = accent
            ctx.beginPath(); ctx.roundRect(tagX, lineY + (pillH - tagH) / 2, tw, tagH, 3); ctx.fill()
            ctx.fillStyle = '#fff'
            ctx.fillText(grade, tagX + tw / 2, lineY + pillH / 2 + 0.5)
          }
        }
        ctx.textAlign = 'start'; ctx.textBaseline = 'top'
        lineY += pillH + 3
      }
    }

    if (opts.showName && card.n) {
      ctx.fillStyle = textColor; ctx.font = `700 ${nameFs}px ${FONT}`
      ctx.fillText(trunc(ctx, card.n, cardW - 4), x + 2, lineY)
      lineY += nameFs + 2
    }
    if (opts.showVariation && card.v) {
      ctx.fillStyle = accent; ctx.font = `400 ${varFs}px ${FONT}`
      ctx.fillText(trunc(ctx, card.v, cardW - 4), x + 2, lineY)
      lineY += varFs + 2
    }
    if (opts.showInfo && (card.y || card.br)) {
      ctx.fillStyle = subColor; ctx.font = `400 ${infoFs}px ${FONT}`
      ctx.fillText(trunc(ctx, [card.y, card.br].filter(Boolean).join(' · '), cardW - 4), x + 2, lineY)
    }
  })

  // Footer
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)'
  ctx.fillRect(0, h - FOOTER_H, w, FOOTER_H)
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.22)'
  ctx.font = `400 ${Math.round(FOOTER_H * 0.38)}px ${FONT}`
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'
  ctx.fillText('memorabilius.fr', w / 2, h - FOOTER_H / 2); ctx.textAlign = 'left'

  return new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(), 'image/jpeg', 0.95))
}

// ─── Toggle ────────────────────────────────────────────────────────────────────
function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#333' }}>
      <div onClick={() => onChange(!on)} style={{ width: 36, height: 20, borderRadius: 10, background: on ? '#003DA6' : '#ddd', position: 'relative', transition: '0.2s', flexShrink: 0 }}>
        <div style={{ position: 'absolute', top: 2, left: on ? 18 : 2, width: 16, height: 16, borderRadius: '50%', background: '#fff', transition: '0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
      </div>
      {label}
    </label>
  )
}

const SL: React.CSSProperties = { fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: '#888', marginBottom: 8, display: 'block' }

// ─── Main ──────────────────────────────────────────────────────────────────────
export default function GalerieExport({ cards: allCards, profileName, avatarUrl, accent, cardValues = new Map(), isOwner = false, restrictToKeys = null, open: openProp, onOpenChange, hideTrigger = false }: Props) {
  const T = useT()
  const { lang, t } = useLang()
  const [openInternal, setOpenInternal] = useState(false)
  const isControlled = openProp !== undefined
  const open = isControlled ? openProp : openInternal
  const setOpen = (v: boolean) => { onOpenChange?.(v); if (!isControlled) setOpenInternal(v) }
  // id_manuelle || f (jamais juste f) : deux cartes différentes peuvent
  // partager la même photo (pas de photo uploadée -> même image par défaut,
  // ou un scan réutilisé), ce qui ferait matcher/partager la mauvaise carte
  // si on ne filtrait que par URL de photo.
  const cards = restrictToKeys ? allCards.filter(c => restrictToKeys.has(c.id_manuelle || c.f)) : allCards
  const [exporting, setExporting] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [tableWithPhotos, setTableWithPhotos] = useState(false)

  const [opts, setOpts] = useState<Options>({ format: 'a4', bgType: 'white', bgColor: '#1a1a2e', showName: true, showInfo: true, showVariation: true, showBadges: true, beckett: false })

  // Filtres internes au popup
  const [search, setSearch] = useState('')
  const [fTeam, setFTeam] = useState('')
  const [fBrand, setFBrand] = useState('')
  const [fYear, setFYear] = useState('')
  const [fRc, setFRc] = useState(false)
  const [fAuto, setFAuto] = useState(false)
  const [fPatch, setFPatch] = useState(false)
  const [fNum, setFNum] = useState(false)

  // Tri
  const [sortField, setSortField] = useState<'n' | 'y' | 't' | 's' | 'g' | '_value'>('n')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  useEffect(() => { setMounted(true) }, [])

  const teams = useMemo(() => teamList(cards.map(c => c.t)), [cards])
  const brands = useMemo(() => [...new Set(cards.map(c => c.s).filter(Boolean))].sort(), [cards])
  const years = useMemo(() => [...new Set(cards.map(c => c.y).filter(Boolean))].sort(), [cards])

  const filtered = useMemo(() => {
    const list = cards.filter(c =>
      c.n.toLowerCase().includes(search.toLowerCase()) &&
      (!fTeam || hasTeam(c.t, fTeam)) &&
      (!fBrand || c.s === fBrand) &&
      (!fYear || c.y === fYear) &&
      (!fRc || c.rc) && (!fAuto || c.auto) && (!fPatch || c.patch) && (!fNum || c.num !== '')
    )
    return [...list].sort((a, b) => {
      let va: string | number = ''
      let vb: string | number = ''
      if (sortField === '_value') {
        va = cardValues.get(a.f) ?? -1
        vb = cardValues.get(b.f) ?? -1
      } else {
        va = (a[sortField] || '').toLowerCase()
        vb = (b[sortField] || '').toLowerCase()
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1
      if (va > vb) return sortDir === 'asc' ? 1 : -1
      return 0
    })
  }, [cards, search, fTeam, fBrand, fYear, fRc, fAuto, fPatch, fNum, sortField, sortDir, cardValues])

  const set = <K extends keyof Options>(k: K, v: Options[K]) => setOpts(o => ({ ...o, [k]: v }))

  // ── Export CSV ─────────────────────────────────────────────────────────────
  const beckettDesig = (c: Card) =>
    c.beckett_designation ||
    [c.y, c.br, c.s, c.v, c.card_number ? `#${c.card_number}` : '', c.n].filter(Boolean).join(' ')

  const exportCSV = async () => {
    const hasValues = filtered.some(c => cardValues.has(c.f))
    const headers = [t('export_hdr_player'),t('export_hdr_team'),t('export_hdr_year'),t('export_hdr_collection'),t('export_hdr_variation'),t('export_hdr_numbering'),t('export_hdr_grade'),'RC','Auto','Patch',
      ...(hasValues ? [t('export_hdr_value')] : []),
      ...(opts.beckett ? [t('export_hdr_beckett')] : []),
    ]
    const rows = filtered.map(c => [
      c.n, c.t, c.y, c.s, c.v, c.num, c.g,
      c.rc ? t('export_hdr_yes') : t('export_hdr_no'),
      c.auto ? t('export_hdr_yes') : t('export_hdr_no'),
      c.patch ? t('export_hdr_yes') : t('export_hdr_no'),
      ...(hasValues ? [cardValues.has(c.f) ? String(cardValues.get(c.f)) : ''] : []),
      ...(opts.beckett ? [beckettDesig(c)] : []),
    ])
    const csvStr = 'sep=,\r\n' + [headers, ...rows]
      .map(r => r.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n')
    // UTF-16 LE + BOM (FF FE) — Excel respecte toujours ce BOM quelle que soit la locale
    const buf = new ArrayBuffer(2 + csvStr.length * 2)
    const view = new DataView(buf)
    view.setUint8(0, 0xFF); view.setUint8(1, 0xFE)
    for (let i = 0; i < csvStr.length; i++) view.setUint16(2 + i * 2, csvStr.charCodeAt(i), true)
    const blob = new Blob([buf], { type: 'text/csv;charset=utf-16le' })
    await saveOrShareFile(blob, `${profileName.replace(/\s+/g, '_')}_collection.csv`)
  }

  // ── Export ZIP images ──────────────────────────────────────────────────────
  const [exportingZip, setExportingZip] = useState(false)
  const [zipProgress, setZipProgress] = useState(0)

  const exportZip = async () => {
    if (!filtered.length) return
    setExportingZip(true)
    setZipProgress(0)
    try {
      const { default: JSZip } = await import('jszip')
      const zip = new JSZip()

      const toSlug = (s: string) => (s || 'carte').replace(/[^a-z0-9]/gi, '_').slice(0, 40)

      let done = 0
      const total = filtered.reduce((n, c) => n + 1 + (c.b ? 1 : 0), 0)

      await Promise.all(filtered.map(async (card, i) => {
        const slug = `${String(i + 1).padStart(3, '0')}_${toSlug(card.n)}`
        const fetchImg = async (url: string, filename: string) => {
          try {
            const res = await fetch(url)
            const blob = await res.blob()
            zip.file(filename, blob)
          } catch {}
          done++
          setZipProgress(Math.round((done / total) * 100))
        }
        await fetchImg(card.f, `${slug}_recto.jpg`)
        if (card.b) await fetchImg(card.b, `${slug}_verso.jpg`)
      }))

      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 3 } })
      await saveOrShareFile(blob, `${profileName.replace(/\s+/g, '_')}_images.zip`)
    } finally {
      setExportingZip(false)
      setZipProgress(0)
    }
  }

  // ── Export PDF tableau (jsPDF, téléchargement direct) ─────────────────────
  const [exportingPdf, setExportingPdf] = useState(false)

  const exportPdfTable = async (withPhotos: boolean) => {
    if (!filtered.length) return
    setExportingPdf(true)
    try {
      const { default: jsPDF } = await import('jspdf')

      // A4 paysage : 297 × 210 mm (plus large = plus de place par colonne)
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
      const PW = 297, PH = 210
      const ML = 10, MR = 10

      const hasPdfValues = filtered.some(c => cardValues.has(c.f))
      const totalValue = hasPdfValues
        ? filtered.reduce((s, c) => s + (cardValues.get(c.f) ?? 0), 0)
        : 0

      // Colonnes (mm)
      type Col = { header: string; key: keyof Card | '_photo' | '_valeur' | '_beckett'; w: number; align?: 'center' | 'right' }
      const cols: Col[] = [
        ...(withPhotos ? [{ header: '', key: '_photo' as const, w: 27 }] : []),
        { header: t('export_hdr_player'),     key: 'n',     w: 42 },
        { header: t('export_hdr_team'),    key: 't',     w: 28 },
        { header: t('export_hdr_year'),     key: 'y',     w: 16 },
        { header: t('export_hdr_collection'), key: 's',    w: 48 },
        { header: t('export_hdr_variation'),  key: 'v',    w: 44 },
        { header: 'Num.',       key: 'num',  w: 18 },
        { header: t('export_hdr_grade'),      key: 'g',    w: 16 },
        { header: 'RC',         key: 'rc',   w: 9,  align: 'center' },
        { header: 'Auto',       key: 'auto', w: 9,  align: 'center' },
        { header: 'Patch',      key: 'patch',w: 9,  align: 'center' },
        ...(hasPdfValues ? [{ header: `${t('export_hdr_value_short')} €`, key: '_valeur' as const, w: 20, align: 'right' as const }] : []),
        ...(opts.beckett ? [{ header: t('export_hdr_beckett'), key: '_beckett' as const, w: 55 }] : []),
      ]
      const usableW = PW - ML - MR
      // Étirer la dernière colonne texte pour remplir (ou réduire si débordement)
      let totalW = cols.reduce((s, c) => s + c.w, 0)
      if (totalW > usableW) {
        const scale = usableW / totalW
        cols.forEach(c => { c.w = Math.floor(c.w * scale) })
        totalW = cols.reduce((s, c) => s + c.w, 0)
      }
      cols[cols.length - 1].w += usableW - totalW

      // Charger les images si besoin (recto + verso)
      let cardImgs: (HTMLImageElement | null)[] = []
      let cardImgsVerso: (HTMLImageElement | null)[] = []
      if (withPhotos) {
        ;[cardImgs, cardImgsVerso] = await Promise.all([
          loadImgs(filtered.map(c => c.f)),
          loadImgs(filtered.map(c => c.b ?? '').filter(Boolean)),
        ])
      }

      const toDataUrl = (img: HTMLImageElement, w = 60, h = 84): string => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h
        cv.getContext('2d')!.drawImage(img, 0, 0, w, h)
        return cv.toDataURL('image/jpeg', 0.8)
      }

      const FONT     = 'helvetica'
      const FS       = 7       // font-size pt
      const LINE_H   = 3.8    // mm entre lignes de texte
      const ROW_PAD  = 1.6    // mm padding haut/bas dans chaque ligne
      const COL_H    = 7      // hauteur entête colonnes
      const HEADER_H = 14

      // Pré-calcul des lignes wrappées et hauteurs de ligne
      doc.setFont(FONT, 'normal'); doc.setFontSize(FS)
      type RowMeta = { wrapped: string[][]; h: number }
      const SKIP = new Set(['_photo', '_valeur', 'rc', 'auto', 'patch'])
      const rowMeta: RowMeta[] = filtered.map(card => {
        const wrapped = cols.map(col => {
          if (SKIP.has(col.key)) return []
          if (col.key === '_beckett') {
            const txt = beckettDesig(card)
            return txt ? doc.splitTextToSize(txt, col.w - 3) as string[] : []
          }
          const raw = card[col.key as keyof Card]
          const txt = typeof raw === 'boolean' ? '' : (raw || '')
          return txt ? doc.splitTextToSize(txt, col.w - 3) as string[] : []
        })
        const maxLines = Math.max(1, ...wrapped.map(l => l.length))
        const h = withPhotos
          ? Math.max(18, maxLines * LINE_H + ROW_PAD * 2)
          : maxLines * LINE_H + ROW_PAD * 2
        return { wrapped, h }
      })

      let pageNum = 0, y = 0

      const newPage = () => {
        if (pageNum > 0) doc.addPage()
        pageNum++; y = 8

        if (pageNum === 1) {
          doc.setFont(FONT, 'bold'); doc.setFontSize(13); doc.setTextColor(20, 20, 20)
          doc.text(`${profileName} — Collection (${filtered.length} carte${filtered.length > 1 ? 's' : ''})`, ML, y + 5)
          doc.setFont(FONT, 'normal'); doc.setFontSize(7); doc.setTextColor(150)
          const sub = [T('exporteLeMemorabiliusFr', { v0: new Date().toLocaleDateString(localeFor(lang)) }),
            hasPdfValues ? `Valeur totale : ${totalValue.toLocaleString(localeFor(lang), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €` : '']
            .filter(Boolean).join('   ·   ')
          doc.text(sub, ML, y + 10)
          y += HEADER_H
        }

        // En-tête colonnes
        doc.setFillColor(0, 61, 166)
        doc.rect(ML, y, usableW, COL_H, 'F')
        doc.setFont(FONT, 'bold'); doc.setFontSize(7); doc.setTextColor(255, 255, 255)
        let cx = ML
        cols.forEach(col => {
          if (col.header) {
            const tx = col.align === 'center' ? cx + col.w / 2 : col.align === 'right' ? cx + col.w - 1.5 : cx + 1.5
            doc.text(col.header, tx, y + COL_H / 2 + 2.2, { align: col.align ?? 'left' })
          }
          cx += col.w
        })
        y += COL_H
      }

      newPage()
      doc.setFont(FONT, 'normal'); doc.setFontSize(FS)

      filtered.forEach((card, i) => {
        const { wrapped, h: rowH } = rowMeta[i]
        if (y + rowH > PH - 8) newPage()

        // Fond alterné
        if (i % 2 === 1) { doc.setFillColor(247, 249, 252); doc.rect(ML, y, usableW, rowH, 'F') }

        doc.setFont(FONT, 'normal'); doc.setTextColor(30, 30, 30)
        const midY = y + rowH / 2 + 2      // centre vertical (cellules courtes)
        const topY = y + ROW_PAD + FS * 0.35  // baseline 1ère ligne (cellules multi-lignes)
        let cx = ML

        cols.forEach((col, ci) => {
          if (col.key === '_photo') {
            const imgH = rowH - 1.5
            const imgW = imgH * (2.5 / 3.5)
            const recto = cardImgs[i]
            if (recto) {
              try { doc.addImage(toDataUrl(recto), 'JPEG', cx + 0.5, y + 0.8, imgW, imgH) } catch {}
            }
            const verso = cardImgsVerso[i]
            if (verso) {
              try { doc.addImage(toDataUrl(verso), 'JPEG', cx + imgW + 1.5, y + 0.8, imgW, imgH) } catch {}
            }
          } else if (col.key === 'rc' || col.key === 'auto' || col.key === 'patch') {
            if (card[col.key as 'rc' | 'auto' | 'patch']) {
              const [r, g, b] = col.key === 'rc' ? [180, 80, 10] : col.key === 'auto' ? [30, 130, 30] : [20, 90, 190]
              doc.setTextColor(r, g, b); doc.setFont(FONT, 'bold')
              doc.text('✓', cx + col.w / 2, midY, { align: 'center' })
              doc.setFont(FONT, 'normal'); doc.setTextColor(30, 30, 30)
            }
          } else if (col.key === '_valeur') {
            const v = cardValues.get(card.f)
            if (v !== undefined) {
              doc.setFont(FONT, 'bold')
              doc.text(v.toLocaleString(localeFor(lang), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €',
                cx + col.w - 1.5, midY, { align: 'right' })
              doc.setFont(FONT, 'normal')
            }
          } else {
            // Texte avec retour à la ligne — aucune troncature
            const lines = wrapped[ci]
            lines.forEach((line, li) => {
              doc.text(line, cx + 1.5, topY + li * LINE_H)
            })
          }
          cx += col.w
        })

        doc.setDrawColor(220, 220, 220); doc.setLineWidth(0.2)
        doc.line(ML, y + rowH, ML + usableW, y + rowH)
        y += rowH
      })

      // Numéros de page
      const totalPages = doc.getNumberOfPages()
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p)
        doc.setFont(FONT, 'normal'); doc.setFontSize(7); doc.setTextColor(180)
        doc.text(`${p} / ${totalPages}`, PW - MR, PH - 5, { align: 'right' })
      }

      await saveOrShareFile(doc.output('blob'), `${profileName.replace(/\s+/g, '_')}_collection.pdf`)
    } finally {
      setExportingPdf(false)
    }
  }

  const handleExport = async () => {
    if (!filtered.length) return
    setExporting(true)
    try {
      const blob = await generate(filtered, profileName, avatarUrl, accent, lang, opts)
      await saveOrShareFile(blob, `${profileName.replace(/\s+/g, '_')}_${opts.format}.jpg`)
    } finally { setExporting(false) }
  }

  const activeFilters = [fRc, fAuto, fPatch, fNum].filter(Boolean).length + [search, fTeam, fBrand, fYear].filter(Boolean).length

  const modal = open && mounted ? createPortal(
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, paddingTop: 'calc(16px + var(--safe-top))', paddingBottom: 'calc(16px + var(--bottom-nav-h, 0px))' }}
      onClick={e => { if (e.target === e.currentTarget) setOpen(false) }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 420, maxHeight: '100%', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>

        {/* Header */}
        <div style={{ padding: '16px 20px 12px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
          <span style={{ fontWeight: 800, fontSize: 16 }}>📸 {t('export_title')}</span>
          <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#bbb', lineHeight: 1 }}>×</button>
        </div>

        <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Filtres */}
          <div>
            <span style={SL}>{t('export_card_selection')}{activeFilters ? ` · ${activeFilters} ${activeFilters > 1 ? t('export_filter_other') : t('export_filter_one')}` : ''}</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder={t('export_player_placeholder')}
                style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 13, outline: 'none' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                <select value={fTeam} onChange={e => setFTeam(e.target.value)} style={{ padding: '7px 8px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 12, outline: 'none' }}>
                  <option value="">{t('export_team')}</option>
                  {teams.map(tm => <option key={tm}>{tm}</option>)}
                </select>
                <select value={fBrand} onChange={e => setFBrand(e.target.value)} style={{ padding: '7px 8px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 12, outline: 'none' }}>
                  <option value="">{t('export_brand')}</option>
                  {brands.map(b => <option key={b}>{b}</option>)}
                </select>
                <select value={fYear} onChange={e => setFYear(e.target.value)} style={{ padding: '7px 8px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 12, outline: 'none' }}>
                  <option value="">{t('export_year')}</option>
                  {years.map(y => <option key={y}>{y}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 5 }}>
                {([['RC', fRc, setFRc, '#F97316'], ['AUTO', fAuto, setFAuto, '#3B82F6'], ['PATCH', fPatch, setFPatch, '#EF4444'], ['# NUM', fNum, setFNum, '#A855F7']] as const).map(([label, val, setter, color]) => (
                  <button key={label} onClick={() => (setter as any)(!val)}
                    style={{ padding: '7px 2px', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 10, fontWeight: 800, textTransform: 'uppercase', background: val ? color : '#f0f0f0', color: val ? 'white' : '#555', transition: '0.15s' }}>
                    {label}
                  </button>
                ))}
              </div>
              {/* Tri */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <select value={sortField} onChange={e => setSortField(e.target.value as any)}
                  style={{ flex: 1, padding: '7px 8px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 12, outline: 'none' }}>
                  <option value="n">{t('export_sort_player')}</option>
                  <option value="y">{t('export_sort_year')}</option>
                  <option value="t">{t('export_sort_team')}</option>
                  <option value="s">{t('export_sort_set')}</option>
                  <option value="g">{t('export_sort_grade')}</option>
                  {cardValues.size > 0 && <option value="_value">{t('export_sort_value')}</option>}
                </select>
                <button onClick={() => setSortDir(d => d === 'asc' ? 'desc' : 'asc')}
                  style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fafafa', fontSize: 13, cursor: 'pointer', fontWeight: 700, color: '#555' }}>
                  {sortDir === 'asc' ? '↑' : '↓'}
                </button>
              </div>
            </div>
            <p style={{ fontSize: 12, color: '#999', margin: '8px 0 0', textAlign: 'center' }}>
              {filtered.length} / {cards.length} {filtered.length > 1 ? t('export_cards_selected_other') : t('export_cards_selected_one')}
            </p>
          </div>

          <div style={{ height: 1, background: '#f0f0f0' }} />

          {/* Format */}
          <div>
            <span style={SL}>Format</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6 }}>
              {(Object.entries(FORMATS) as [FormatKey, { label: string }][]).map(([key, f]) => (
                <button key={key} onClick={() => set('format', key)}
                  style={{ padding: '8px 4px', border: `2px solid ${opts.format === key ? '#003DA6' : '#eee'}`, borderRadius: 8, background: opts.format === key ? '#f0f4ff' : '#fafafa', fontWeight: 700, fontSize: 12, color: opts.format === key ? '#003DA6' : '#555', cursor: 'pointer', transition: '0.15s' }}>
                  {key === 'square' ? t('export_format_square') : f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Fond */}
          <div>
            <span style={SL}>{t('export_background')}</span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {(['white', 'black'] as const).map(bg => (
                <button key={bg} onClick={() => set('bgType', bg)}
                  style={{ flex: 1, padding: '8px', border: `2px solid ${opts.bgType === bg ? '#003DA6' : '#eee'}`, borderRadius: 8, background: bg === 'white' ? '#fff' : '#111', color: bg === 'white' ? '#333' : '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer', transition: '0.15s' }}>
                  {bg === 'white' ? t('export_bg_white') : t('export_bg_black')}
                </button>
              ))}
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <button onClick={() => set('bgType', 'custom')}
                  style={{ width: 42, height: 38, border: `2px solid ${opts.bgType === 'custom' ? '#003DA6' : '#eee'}`, borderRadius: 8, background: opts.bgColor, cursor: 'pointer' }}
                  title={t('export_custom_color')}>🎨</button>
                {opts.bgType === 'custom' && (
                  <input type="color" value={opts.bgColor} onChange={e => set('bgColor', e.target.value)}
                    style={{ position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, border: 'none', cursor: 'pointer', borderRadius: 4, padding: 0 }} />
                )}
              </div>
            </div>
          </div>

          {/* Infos */}
          <div>
            <span style={SL}>{t('export_display_options')}</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Toggle on={opts.showName} onChange={v => set('showName', v)} label={t('export_player_name')} />
              <Toggle on={opts.showVariation} onChange={v => set('showVariation', v)} label={t('export_variation')} />
              <Toggle on={opts.showInfo} onChange={v => set('showInfo', v)} label={t('export_year_brand')} />
              <Toggle on={opts.showBadges} onChange={v => set('showBadges', v)} label="RC · AUTO · PATCH · Grade" />
            </div>
          </div>

          {/* CTA galerie image */}
          <button onClick={handleExport} disabled={exporting || filtered.length === 0}
            style={{ background: exporting || !filtered.length ? '#ccc' : '#003DA6', color: '#fff', border: 'none', borderRadius: 10, padding: '14px', fontWeight: 800, fontSize: 15, cursor: exporting || !filtered.length ? 'not-allowed' : 'pointer', width: '100%', transition: '0.2s' }}>
            {exporting ? t('export_generating') : `⬇️ ${t('export_download_image')} (${filtered.length} ${t('export_cards_unit')})`}
          </button>

          {isOwner && <div style={{ height: 1, background: '#f0f0f0' }} />}

          {/* Export tableur — visible uniquement par le propriétaire */}
          {isOwner && <div>
            <span style={SL}>{t('export_spreadsheet_list')}</span>
            <Toggle on={tableWithPhotos} onChange={setTableWithPhotos}
              label={t('export_include_photos')} />
            <div style={{ marginTop: 8 }}>
              <Toggle on={opts.beckett} onChange={v => set('beckett', v)}
                label={t('export_beckett_designation')} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
              <button onClick={exportCSV} disabled={!filtered.length}
                style={{ padding: '12px 8px', border: '2px solid #ddd', borderRadius: 10, background: '#fafafa', color: '#333', fontWeight: 700, fontSize: 13, cursor: filtered.length ? 'pointer' : 'not-allowed', transition: '0.15s', opacity: filtered.length ? 1 : 0.5 }}>
                📊 CSV / Excel
              </button>
              <button onClick={() => exportPdfTable(tableWithPhotos)} disabled={!filtered.length || exportingPdf}
                style={{ padding: '12px 8px', border: '2px solid #003DA6', borderRadius: 10, background: exportingPdf ? '#e8eeff' : '#f0f4ff', color: '#003DA6', fontWeight: 700, fontSize: 13, cursor: filtered.length && !exportingPdf ? 'pointer' : 'not-allowed', transition: '0.15s', opacity: filtered.length ? 1 : 0.5 }}>
                {exportingPdf ? t('export_pdf_generating') : t('export_pdf_table')}
              </button>
            </div>
            <button onClick={exportZip} disabled={!filtered.length || exportingZip}
              style={{ marginTop: 8, width: '100%', padding: '12px 8px', border: '2px solid #27ae60', borderRadius: 10, background: exportingZip ? '#eafaf1' : '#f0faf4', color: '#1a7a45', fontWeight: 700, fontSize: 13, cursor: filtered.length && !exportingZip ? 'pointer' : 'not-allowed', transition: '0.15s', opacity: filtered.length ? 1 : 0.5 }}>
              {exportingZip ? `${t('export_zip_in_progress')} ${zipProgress}%` : `${t('export_zip_download')} — ${filtered.length} ${t('export_cards_unit')}`}
            </button>
            <p style={{ fontSize: 11, color: '#aaa', marginTop: 8, lineHeight: 1.5 }}>
              {t('export_hint')}
            </p>
          </div>}
        </div>
      </div>
    </div>,
    document.body
  ) : null

  return (
    <>
      {!hideTrigger && (
        <button onClick={() => setOpen(true)} disabled={!allCards.length}
          style={{ background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, fontSize: 13, cursor: !allCards.length ? 'not-allowed' : 'pointer', flex: '1 1 auto', textAlign: 'center', minWidth: 100 }}>
          📸 {t('export_button')}
        </button>
      )}
      {modal}
    </>
  )
}
