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
  titleLabel: ['Titre', 'Title', 'Titel', 'Título', 'Titolo'],
  titlePh: ['Facultatif : ex. Ma collection Iguodala', 'Optional: e.g. My Iguodala collection', 'Optional: z. B. Meine Iguodala-Sammlung', 'Opcional: ej. Mi colección de Iguodala', 'Facoltativo: es. La mia collezione Iguodala'],
  tabGrid: ['Image', 'Image', 'Bild', 'Imagen', 'Immagine'],
  tabStudio: ['Vidéo, carrousel', 'Video, carousel', 'Video, Karussell', 'Vídeo, carrusel', 'Video, carosello'],
  tabDocs: ['PDF, tableur', 'PDF, spreadsheet', 'PDF, Tabelle', 'PDF, hoja de cálculo', 'PDF, foglio'],
  docOptions: ['Contenu du document', 'Document content', 'Inhalt des Dokuments', 'Contenido del documento', 'Contenuto del documento'],
  docInfoHint: ['Chaque ligne reprend toutes les infos de la carte : joueur, équipe, année, marque, collection, variation, n° de carte, numérotation, grade, n° de certificat, RC / auto / patch, quantité et valeur estimée. Idéal pour un dossier d’assurance.', 'Each row has all the card info: player, team, year, brand, collection, variation, card number, numbering, grade, certificate number, RC / auto / patch, quantity and estimated value. Ideal for an insurance file.', 'Jede Zeile enthält alle Kartendaten: Spieler, Team, Jahr, Marke, Kollektion, Variation, Kartennummer, Nummerierung, Grading, Zertifikatsnummer, RC / Auto / Patch, Menge und geschätzten Wert. Ideal für eine Versicherungsakte.', 'Cada fila incluye todos los datos de la carta: jugador, equipo, año, marca, colección, variación, n.º de carta, numeración, grado, n.º de certificado, RC / auto / patch, cantidad y valor estimado. Ideal para un expediente de seguro.', 'Ogni riga riporta tutte le info della carta: giocatore, squadra, anno, marca, collezione, variante, n. carta, numerazione, grado, n. certificato, RC / auto / patch, quantità e valore stimato. Ideale per una pratica assicurativa.'],
  hdrBrand: ['Marque', 'Brand', 'Marke', 'Marca', 'Marca'],
  hdrCardNo: ['N° carte', 'Card #', 'Karten-Nr.', 'N.º carta', 'N. carta'],
  hdrCert: ['N° certificat', 'Cert. #', 'Zertifikat-Nr.', 'N.º certificado', 'N. certificato'],
  hdrQty: ['Qté', 'Qty', 'Menge', 'Cant.', 'Qtà'],
  pdfCollection: ['Collection', 'Collection', 'Sammlung', 'Colección', 'Collezione'],
  pdfTotalValue: ['Valeur totale : {v0} €', 'Total value: {v0} €', 'Gesamtwert: {v0} €', 'Valor total: {v0} €', 'Valore totale: {v0} €'],
  fmtPrint: ['Impression', 'Print', 'Druck', 'Impresión', 'Stampa'],
  bgDark: ['Sombre', 'Dark', 'Dunkel', 'Oscuro', 'Scuro'],
  bgLight: ['Clair', 'Light', 'Hell', 'Claro', 'Chiaro'],
  bgCustom: ['Perso', 'Custom', 'Eigene', 'Otro', 'Altro'],
  detailFull: ['Complet', 'Full', 'Komplett', 'Completo', 'Completo'],
  detailSimple: ['Simple', 'Simple', 'Einfach', 'Sencillo', 'Semplice'],
  detailPhotos: ['Photos seules', 'Photos only', 'Nur Fotos', 'Solo fotos', 'Solo foto'],
  customize: ['Personnaliser', 'Customize', 'Anpassen', 'Personalizar', 'Personalizza'],
  filterSort: ['Filtrer / trier', 'Filter / sort', 'Filtern / sortieren', 'Filtrar / ordenar', 'Filtra / ordina'],
  previewLoading: ['Aperçu…', 'Preview…', 'Vorschau…', 'Vista previa…', 'Anteprima…'],
  previewSimplified: ['Aperçu simplifié ({v0} cartes) : l\'image finale contient toutes les photos', 'Simplified preview ({v0} cards): the final image has all the photos', 'Vereinfachte Vorschau ({v0} Karten): das fertige Bild enthält alle Fotos', 'Vista previa simplificada ({v0} cartas): la imagen final incluye todas las fotos', 'Anteprima semplificata ({v0} carte): l\'immagine finale contiene tutte le foto'],
  tipBig: ['Beaucoup de cartes : le format A3 sera plus lisible.', 'Lots of cards: A3 will be easier to read.', 'Viele Karten: A3 ist besser lesbar.', 'Muchas cartas: el formato A3 se leerá mejor.', 'Molte carte: il formato A3 sarà più leggibile.'],
  otherExports: ['Autres exports (tableur, PDF, ZIP)', 'Other exports (spreadsheet, PDF, ZIP)', 'Weitere Exporte (Tabelle, PDF, ZIP)', 'Otras exportaciones (hoja de cálculo, PDF, ZIP)', 'Altre esportazioni (foglio, PDF, ZIP)'],
  exporteLeMemorabiliusFr: ['Exporté le {v0} · memorabilius.fr', 'Exported on {v0} · memorabilius.fr', 'Exportiert am {v0} · memorabilius.fr', 'Exportado el {v0} · memorabilius.fr', 'Esportato il {v0} · memorabilius.fr'],
})
type TFn = ReturnType<typeof useT>

interface Card {
  f: string; b?: string; n: string; v: string; y: string; br: string; s: string; t: string
  rc: boolean; auto: boolean; patch: boolean; num: string; g: string; card_number?: string; beckett_designation?: string
  id_manuelle?: string
  cert_number?: string; quantite?: number | string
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
  // Propriétaire : contenu de l'onglet « Vidéo, carrousel, planche » (le studio), affiché dans la même fenêtre
  renderStudio?: () => React.ReactNode
}

const FORMATS = {
  a4:     { label: 'A4',    w: 1240, h: 1754 },
  a3:     { label: 'A3',    w: 1754, h: 2480 },
  square: { get label() { return translate(['Carré', 'Square', 'Quadrat', 'Cuadrado', 'Quadrato'], currentLang()) }, w: 1080, h: 1080 },
  story:  { label: 'Story', w: 1080, h: 1920 },
} as const
type FormatKey = keyof typeof FORMATS

type BgType = 'dark' | 'light' | 'site' | 'custom'
interface Options {
  format: FormatKey
  bgType: BgType
  bgColor: string
  showName: boolean
  showInfo: boolean
  showVariation: boolean
  showBadges: boolean
  beckett: boolean
  title: string
}

const CARD_RATIO = 3.5 / 2.5
const SCALE = 2       // résolution 2× pour la qualité
const GOLD = '#f5c84b'
// Dimensions de mise en page, proportionnelles à la largeur du format (un A3 a la même allure qu'un A4)
function metrics(w: number, story = false) {
  const u = w / 1080
  return { u, HEADER_H: Math.round(150 * u), FOOTER_H: story ? 0 : Math.round(52 * u), PAD: Math.round(30 * u), GAP: Math.round(14 * u), NAME_AREA: Math.round(84 * u), TOP: story ? Math.round(122 * u) : 0, BOT: story ? Math.round(64 * u) : 0 }
}

const PLACEHOLDER = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="300" height="420" fill="%23ddd"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23aaa" font-size="40">?</text></svg>'

// Les photos déjà chargées sont gardées : l'aperçu se redessine à chaque réglage sans tout retélécharger
const imgCache = new Map<string, Promise<HTMLImageElement>>()
function loadImg(src: string): Promise<HTMLImageElement> {
  const hit = imgCache.get(src)
  if (hit) return hit
  const p = new Promise<HTMLImageElement>(resolve => {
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
  if (imgCache.size > 400) imgCache.clear()
  imgCache.set(src, p)
  return p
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
function bestCols(n: number, availW: number, availH: number, textBelow: boolean, GAP: number, NAME_AREA: number, ratio: number): number {
  let bestC = 1, bestScore = 0
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c)
    const cardWest = (availW - GAP * (c - 1)) / c
    const nameH = textBelow ? Math.min(NAME_AREA, Math.max(20, Math.round(cardWest * 0.45))) : 0
    const cardHfromH = (availH - GAP * (r - 1) - nameH * r) / r
    if (cardHfromH <= 0) continue
    const cardW = Math.min(cardWest, cardHfromH / ratio)
    const cardH = cardW * ratio
    const gridH = r * (cardH + nameH) + GAP * (r - 1)
    // Solutions qui remplissent la hauteur scorent plein ; les autres sont pénalisées
    const fillRatio = Math.min(1, gridH / availH)
    const score = cardHfromH / ratio <= cardWest ? cardW : cardW * fillRatio
    if (score > bestScore) { bestScore = score; bestC = c }
  }
  return bestC
}

// Largeur estimée d'une carte pour un lot donné (sert à prévenir quand ça devient trop petit pour être lisible)
function estimateCardW(n: number, format: FormatKey, textBelow: boolean): number {
  const { w, h } = FORMATS[format]
  const m = metrics(w, format === 'story')
  const availW = w - m.PAD * 2, availH = h - m.TOP - m.BOT - m.HEADER_H - m.FOOTER_H - m.PAD * 2
  const cols = bestCols(Math.max(1, n), availW, availH, textBelow, m.GAP, m.NAME_AREA, CARD_RATIO)
  const rows = Math.ceil(Math.max(1, n) / cols)
  const cw = (availW - m.GAP * (cols - 1)) / cols
  const nameH = textBelow ? Math.min(m.NAME_AREA, Math.max(20, Math.round(cw * 0.45))) : 0
  return Math.min(cw, (availH - m.GAP * (rows - 1) - nameH * rows) / rows / CARD_RATIO) / m.u
}

let fontPromise: Promise<void> | null = null
async function loadFont() {
  if (!fontPromise) fontPromise = (async () => {
    try {
      const f = new FontFace('Inter', "url(https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiJ-Ek-_EeA.woff2)")
      await f.load(); document.fonts.add(f)
    } catch {}
    // police d'affichage du site (Thernaly, déclarée sous le nom « Surfquest » dans da.css)
    try { await document.fonts.load('700 40px Surfquest') } catch {}
  })()
  return fontPromise
}

function trunc(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1)
  return t + '…'
}

const CNT_ONE: [string, string, string, string, string] = ['{v0} carte', '{v0} card', '{v0} Karte', '{v0} carta', '{v0} carta']
const CNT_MANY: [string, string, string, string, string] = ['{v0} cartes', '{v0} cards', '{v0} Karten', '{v0} cartas', '{v0} carte']

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

// `fast` : cases grises à la place des photos (aperçu d'un très gros lot, sans télécharger toutes les photos)
async function renderCanvas(cards: Card[], profileName: string, avatarUrl: string, accentIn: string, lang: Lang, opts: Options, scale: number, fast = false): Promise<HTMLCanvasElement> {
  await loadFont()
  const accent = /^#[0-9a-f]{6}$/i.test(accentIn) ? accentIn : '#003DA6'

  const { w, h } = FORMATS[opts.format]
  const story = opts.format === 'story'
  const { u, HEADER_H, FOOTER_H, PAD, GAP, NAME_AREA, TOP, BOT } = metrics(w, story)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  const lum = (hex: string) => { const n = parseInt(hex.replace('#', ''), 16); return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) }
  const isDark = opts.bgType !== 'light' && (opts.bgType !== 'custom' || lum(opts.bgColor) < 140)
  const textColor = isDark ? '#ffffff' : '#14161f'
  const subColor = isDark ? 'rgba(255,255,255,0.58)' : 'rgba(0,0,0,0.48)'
  const varColor = isDark ? mix(accent, 0.55) : accent
  const FONT = 'Inter, Arial, sans-serif'
  const DISPLAY = 'Surfquest, Inter, Arial, sans-serif'

  // Photos chargées d'abord : la case s'adapte aux vraies proportions des cartes (portrait, paysage, mélange -> médiane)
  const images = fast ? [] : await loadImgs(cards.map(c => c.f))
  const isLand = (im?: HTMLImageElement) => !!im && im.naturalWidth > im.naturalHeight * 1.05   // carte photographiée à l'horizontale
  const ratios = images.filter(im => im && im.naturalWidth).map(im => isLand(im) ? im.naturalWidth / im.naturalHeight : im.naturalHeight / im.naturalWidth).sort((a, b) => a - b)
  const ratio = ratios.length ? clamp(ratios[Math.floor(ratios.length / 2)], 1.0, 1.8) : CARD_RATIO

  const title = (opts.title || '').trim()
  const hasText = opts.showName || opts.showInfo || opts.showVariation
  const hasBelow = hasText || opts.showBadges
  const availW = w - PAD * 2
  const availH = h - TOP - BOT - HEADER_H - FOOTER_H - PAD * 2
  const cols = bestCols(cards.length, availW, availH, hasBelow, GAP, NAME_AREA, ratio)
  const rows = Math.ceil(cards.length / cols)
  // nameH proportionnel à la largeur de carte (même formule que bestCols)
  const cardWfromW = (availW - GAP * (cols - 1)) / cols
  const nameH = hasBelow ? Math.min(NAME_AREA, Math.max(20, Math.round(cardWfromW * 0.45))) : 0
  // Taille des cartes : contrainte la plus restrictive entre largeur et hauteur
  const cardHfromH = (availH - GAP * (rows - 1) - nameH * rows) / rows
  const cardW = Math.floor(Math.min(cardWfromW, cardHfromH / ratio))
  const cardH = Math.floor(cardW * ratio)
  // Grille centrée dans les deux dimensions
  const gridW = cols * cardW + GAP * (cols - 1)
  const gridH = rows * (cardH + nameH) + GAP * (rows - 1)
  const gridX = PAD + Math.round((availW - gridW) / 2)
  const gridY = (story ? TOP : HEADER_H) + PAD + Math.round((availH - gridH) / 2)

  // ── Fond ──
  if (opts.bgType === 'site') {
    const g = ctx.createLinearGradient(0, 0, w * 0.4, h)
    g.addColorStop(0, '#07104a'); g.addColorStop(0.55, '#0c2080'); g.addColorStop(1, '#1a3bb0')
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    const glow = ctx.createRadialGradient(w * 0.85, h, 0, w * 0.85, h, h * 0.7)
    glow.addColorStop(0, 'rgba(245,200,75,0.30)'); glow.addColorStop(1, 'rgba(245,200,75,0)')
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h)
  } else if (opts.bgType === 'dark') {
    ctx.fillStyle = '#0d1022'; ctx.fillRect(0, 0, w, h)
    const g1 = ctx.createRadialGradient(w * 0.2, HEADER_H, 0, w * 0.2, HEADER_H, h * 0.6)
    g1.addColorStop(0, 'rgba(70,110,230,0.22)'); g1.addColorStop(1, 'rgba(70,110,230,0)')
    ctx.fillStyle = g1; ctx.fillRect(0, 0, w, h)
    const g2 = ctx.createRadialGradient(w * 0.9, h, 0, w * 0.9, h, h * 0.55)
    g2.addColorStop(0, 'rgba(245,200,75,0.13)'); g2.addColorStop(1, 'rgba(245,200,75,0)')
    ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h)
  } else if (opts.bgType === 'light') {
    ctx.fillStyle = '#f6f3ec'; ctx.fillRect(0, 0, w, h)
  } else {
    ctx.fillStyle = opts.bgColor; ctx.fillRect(0, 0, w, h)
  }
  // grain de points très discret
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)'
  const spacing = Math.round(18 * u)
  for (let dy = spacing; dy < h; dy += spacing)
    for (let dx = spacing; dx < w; dx += spacing)
      ctx.fillRect(dx, dy, 1.5 * u, 1.5 * u)

  let nameRight = PAD
  // ── En-tête : directement sur le fond (pas de bandeau), comme la fiche de galerie du site ──
  ctx.save(); ctx.translate(0, story ? h - BOT - HEADER_H : 0)
  const cy = (HEADER_H - 3 * u) / 2
  const avS = Math.round(HEADER_H * 0.7)
  const avX = PAD + avS / 2
  try {
    const av = await loadImg(avatarUrl)
    ctx.save(); ctx.beginPath(); ctx.arc(avX, cy, avS / 2, 0, Math.PI * 2); ctx.clip()
    ctx.drawImage(av, PAD, cy - avS / 2, avS, avS); ctx.restore()
  } catch {}
  ctx.strokeStyle = isDark ? GOLD : '#b8860b'; ctx.lineWidth = 3 * u
  ctx.beginPath(); ctx.arc(avX, cy, avS / 2, 0, Math.PI * 2); ctx.stroke()

  const tx = PAD + avS + 26 * u
  ctx.textBaseline = 'middle'
  // pseudo
  ctx.fillStyle = textColor; ctx.font = `700 ${Math.round(HEADER_H * 0.38)}px ${DISPLAY}`
  const nameShown = trunc(ctx, profileName.toUpperCase(), w - tx - PAD - 250 * u)
  ctx.fillText(nameShown, tx, HEADER_H * 0.27)
  nameRight = tx + ctx.measureText(nameShown).width
  // stats : gros chiffre + petit libellé + soulignement de couleur (même code que les stats du site)
  const statsDef: [number, string, string][] = [
    [cards.length, translate(['CARTES', 'CARDS', 'KARTEN', 'CARTAS', 'CARTE'], lang), isDark ? '#ffffff' : '#14161f'],
    [cards.filter(c => c.rc).length, 'RC', TAG_BASE.rc],
    [cards.filter(c => c.auto).length, 'AUTO', TAG_BASE.auto],
    [cards.filter(c => c.patch).length, 'PATCH', TAG_BASE.patch],
    [cards.filter(c => c.num).length, 'NUM', TAG_BASE.num],
  ]
  let sx = tx
  statsDef.forEach(([n, label, col], i) => {
    if (i > 0 && !n) return
    ctx.font = `700 ${Math.round(HEADER_H * 0.27)}px ${DISPLAY}`
    const nTxt = String(n), nW = ctx.measureText(nTxt).width
    ctx.fillStyle = textColor; ctx.fillText(nTxt, sx, HEADER_H * 0.58)
    ctx.font = `800 ${Math.round(HEADER_H * 0.085)}px ${FONT}`
    const lW = ctx.measureText(label).width
    ctx.fillStyle = subColor; ctx.fillText(label, sx, HEADER_H * 0.75)
    const bw = Math.max(nW, lW)
    ctx.fillStyle = col; ctx.fillRect(sx, HEADER_H * 0.83, bw, 3 * u)
    sx += bw + 34 * u
  })
  // filet doré qui s'estompe sous l'en-tête
  const rule = ctx.createLinearGradient(PAD, 0, w - PAD, 0)
  rule.addColorStop(0, isDark ? 'rgba(245,200,75,0.9)' : 'rgba(184,134,11,0.9)'); rule.addColorStop(1, 'rgba(245,200,75,0)')
  ctx.fillStyle = rule; ctx.fillRect(PAD, story ? 0 : HEADER_H - 2 * u, w - PAD * 2, 2 * u)
  ctx.restore()
  // logo du site (haut à droite) et titre facultatif sur la même ligne, à la même taille
  const lh = story ? Math.round(42 * u) : Math.round(HEADER_H * 0.3)
  const ly = story ? Math.round(52 * u) : Math.round(HEADER_H * 0.2 - lh / 2) + 8 * u
  let lw = Math.round(lh * 4.5)
  try {
    const logo = await loadImg(isDark ? '/memorabilius-logo-white.png' : '/memorabilius-logo.png')
    lw = Math.round(lh * (logo.naturalWidth / Math.max(1, logo.naturalHeight)))
    ctx.drawImage(logo, w - PAD - lw, ly, lw, lh)
  } catch {}
  if (title) {
    const right = w - PAD - lw - 24 * u
    const cx = story ? w / 2 : (nameRight + 24 * u + right) / 2
    const maxW = story ? 2 * (right - w / 2) : right - (nameRight + 24 * u)
    let tfs = Math.round(lh * 1.25)
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.font = `700 ${tfs}px ${DISPLAY}`
    while (tfs > 10 && ctx.measureText(title.toUpperCase()).width > maxW) { tfs -= 1; ctx.font = `700 ${tfs}px ${DISPLAY}` }
    ctx.fillStyle = textColor
    ctx.fillText(title.toUpperCase(), cx, ly + lh / 2 + 1 * u)
    ctx.textAlign = 'left'
  }


  // Tailles de texte proportionnelles à la carte, plafonnées
  const tagH   = clamp(Math.round(cardW * 0.075), 9, 16 * u)
  const tagFont = Math.round(tagH * 0.7)
  const nameFs = clamp(Math.round(cardW * 0.092), 9, 21 * u)
  const varFs  = clamp(Math.round(cardW * 0.078), 8, 17 * u)
  const infoFs = clamp(Math.round(cardW * 0.066), 7, 14 * u)
  const lineGap = Math.max(2, Math.round(3 * u))

  const lastRowCount = cards.length % cols || cols
  const lastRowOffset = lastRowCount < cols ? ((cols - lastRowCount) * (cardW + GAP)) / 2 : 0

  cards.forEach((card, i) => {
    const col = i % cols, row = Math.floor(i / cols)
    const isLastRow = row === rows - 1
    const x = Math.round(gridX + col * (cardW + GAP) + (isLastRow ? lastRowOffset : 0))
    const y = Math.round(gridY + row * (cardH + nameH + GAP))

    // Image : jamais déformée (une photo paysage ou un scan de travers garde ses proportions), coins arrondis et ombre
    const img = images[i]
    const land = isLand(img)
    const ir = img && img.naturalHeight ? (land ? img.naturalHeight / img.naturalWidth : img.naturalWidth / img.naturalHeight) : cardW / cardH
    let dw = cardW, dh = cardH
    if (ir > cardW / cardH) dh = cardW / ir; else dw = cardH * ir
    const dx = x + (cardW - dw) / 2, dy = y + cardH - dh
    ctx.save()
    ctx.shadowColor = isDark ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.24)'; ctx.shadowBlur = 14 * u; ctx.shadowOffsetY = 5 * u
    ctx.fillStyle = img ? '#ffffff' : (isDark ? '#1c2140' : '#dcd8cf'); ctx.fillRect(dx, dy, dw, dh)
    ctx.restore()
    if (img) {
      if (land) { ctx.save(); ctx.translate(dx + dw / 2, dy + dh / 2); ctx.rotate(Math.PI / 2); ctx.drawImage(img, -dh / 2, -dw / 2, dh, dw); ctx.restore() }
      else ctx.drawImage(img, dx, dy, dw, dh)
    }
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.10)'; ctx.lineWidth = 1 * u
    ctx.strokeRect(dx + 0.5, dy + 0.5, dw - 1, dh - 1)

    if (!hasBelow) return

    // Zone sous la carte
    let lineY = y + cardH + Math.round(6 * u)
    const tX = dx + 2 * u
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
        const avail = Math.max(cardW, dw) - 4 * u
        const gap = Math.round(4 * u)
        let pillH = Math.max(14, Math.round(tagH * 1.5))
        const setFont = (ph: number) => { ctx.font = `900 ${Math.max(7, Math.round(ph * 0.5))}px ${FONT}` }
        const measure = (ph: number) => { setFont(ph); return items.reduce((a, it) => a + ctx.measureText(it.text).width + ph * 0.9 + gap, 0) }
        const total = measure(pillH)
        if (total > avail) pillH = Math.max(11, Math.floor(pillH * (avail / total)))   // tout reste sur la ligne
        setFont(pillH)
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        let tagX = tX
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
          if (tagX + tw <= dx + Math.max(cardW, dw)) {
            ctx.fillStyle = accent
            ctx.beginPath(); ctx.roundRect(tagX, lineY + (pillH - tagH) / 2, tw, tagH, 3); ctx.fill()
            ctx.fillStyle = '#fff'
            ctx.fillText(grade, tagX + tw / 2, lineY + pillH / 2 + 0.5)
          }
        }
        ctx.textAlign = 'start'; ctx.textBaseline = 'top'
        lineY += pillH + lineGap
      }
    }

    if (opts.showName && card.n) {
      ctx.fillStyle = textColor; ctx.font = `700 ${nameFs}px ${FONT}`
      ctx.fillText(trunc(ctx, card.n, cardW - 4 * u), tX, lineY)
      lineY += nameFs + lineGap
    }
    if (opts.showVariation && card.v) {
      ctx.fillStyle = varColor; ctx.font = `500 ${varFs}px ${FONT}`
      ctx.fillText(trunc(ctx, card.v, cardW - 4 * u), tX, lineY)
      lineY += varFs + lineGap
    }
    if (opts.showInfo && (card.y || card.br)) {
      ctx.fillStyle = subColor; ctx.font = `400 ${infoFs}px ${FONT}`
      ctx.fillText(trunc(ctx, [card.y, card.br].filter(Boolean).join(' · '), cardW - 4 * u), tX, lineY)
    }
  })

  // ── Pied de page (posts et formats papier) ──
  if (!story) {
  ctx.fillStyle = isDark ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.05)'
  ctx.fillRect(0, h - BOT - FOOTER_H, w, FOOTER_H)
  ctx.fillStyle = isDark ? GOLD : '#5a5f73'
  ctx.font = `700 ${Math.round(FOOTER_H * 0.5)}px ${DISPLAY}`
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'
  ctx.fillText('MEMORABILIUS.FR', w / 2, h - BOT - FOOTER_H / 2 + 1 * u); ctx.textAlign = 'left'
  }

  return canvas
}

async function generate(cards: Card[], profileName: string, avatarUrl: string, accent: string, lang: Lang, opts: Options): Promise<Blob> {
  const canvas = await renderCanvas(cards, profileName, avatarUrl, accent, lang, opts, SCALE)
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
export default function GalerieExport({ cards: allCards, profileName, avatarUrl, accent, cardValues = new Map(), isOwner = false, restrictToKeys = null, open: openProp, onOpenChange, hideTrigger = false, renderStudio }: Props) {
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
  const [tab, setTab] = useState<'grid' | 'studio' | 'docs'>('grid')
  useEffect(() => { if (!open) setTab('grid') }, [open])
  const [mounted, setMounted] = useState(false)
  const [tableWithPhotos, setTableWithPhotos] = useState(false)

  const [opts, setOpts] = useState<Options>({ format: 'square', bgType: 'dark', bgColor: '#1a1a2e', showName: true, showInfo: true, showVariation: true, showBadges: true, beckett: false, title: '' })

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
    const headers = [t('export_hdr_player'),t('export_hdr_team'),t('export_hdr_year'),T('hdrBrand'),t('export_hdr_collection'),t('export_hdr_variation'),T('hdrCardNo'),t('export_hdr_numbering'),t('export_hdr_grade'),T('hdrCert'),'RC','Auto','Patch',T('hdrQty'),
      ...(hasValues ? [t('export_hdr_value')] : []),
      ...(opts.beckett ? [t('export_hdr_beckett')] : []),
    ]
    const rows = filtered.map(c => [
      c.n, c.t, c.y, c.br, c.s, c.v, c.card_number || '', c.num, c.g, c.cert_number || '',
      c.rc ? t('export_hdr_yes') : t('export_hdr_no'),
      c.auto ? t('export_hdr_yes') : t('export_hdr_no'),
      c.patch ? t('export_hdr_yes') : t('export_hdr_no'),
      String(c.quantite ?? 1),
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
        ...(withPhotos ? [{ header: '', key: '_photo' as const, w: 28 }] : []),
        { header: t('export_hdr_player'),     key: 'n',     w: 33 },
        { header: t('export_hdr_team'),       key: 't',     w: 22 },
        { header: t('export_hdr_year'),       key: 'y',     w: 15 },
        { header: T('hdrBrand'),              key: 'br',    w: 19 },
        { header: t('export_hdr_collection'), key: 's',     w: 29 },
        { header: t('export_hdr_variation'),  key: 'v',     w: 28 },
        { header: T('hdrCardNo'),             key: 'card_number', w: 17 },
        { header: 'Num.',                     key: 'num',   w: 16 },
        { header: t('export_hdr_grade'),      key: 'g',     w: 11 },
        { header: T('hdrCert'),               key: 'cert_number', w: 17 },
        { header: 'RC',         key: 'rc',   w: 8,  align: 'center' },
        { header: 'Auto',       key: 'auto', w: 9,  align: 'center' },
        { header: 'Patch',      key: 'patch',w: 10, align: 'center' },
        { header: T('hdrQty'),  key: 'quantite', w: 8, align: 'center' },
        ...(hasPdfValues ? [{ header: `${t('export_hdr_value_short')} €`, key: '_valeur' as const, w: 16, align: 'right' as const }] : []),
        ...(opts.beckett ? [{ header: t('export_hdr_beckett'), key: '_beckett' as const, w: 44 }] : []),
      ]
      const usableW = PW - ML - MR
      // Étirer la dernière colonne texte pour remplir (ou réduire si débordement)
      const fixedW = cols.filter(c => c.key === '_photo').reduce((s, c) => s + c.w, 0)
      let totalW = cols.reduce((s, c) => s + c.w, 0)
      if (totalW > usableW) {
        const scale = (usableW - fixedW) / (totalW - fixedW)
        cols.forEach(c => { if (c.key !== '_photo') c.w = Math.floor(c.w * scale * 10) / 10 })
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
      const FS       = 7.5     // font-size pt
      const LINE_H   = 4.0    // mm entre lignes de texte
      const ROW_PAD  = 1.6    // mm padding haut/bas dans chaque ligne
      const COL_H    = 9      // hauteur entête colonnes (2 lignes possibles)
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
          const txt = typeof raw === 'boolean' ? '' : String(raw ?? '')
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
          doc.text(`${profileName} — ${T('pdfCollection')} (${translate(filtered.length > 1 ? CNT_MANY : CNT_ONE, lang).replace('{v0}', String(filtered.length))})`, ML, y + 5)
          doc.setFont(FONT, 'normal'); doc.setFontSize(7); doc.setTextColor(150)
          const sub = [T('exporteLeMemorabiliusFr', { v0: new Date().toLocaleDateString(localeFor(lang)) }),
            hasPdfValues ? T('pdfTotalValue', { v0: totalValue.toLocaleString(localeFor(lang), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }) : '']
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
            const hl = (doc.splitTextToSize(col.header, col.w - 2) as string[]).slice(0, 2)
            const top = y + COL_H / 2 - ((hl.length - 1) * 3.2) / 2 + 1.1
            hl.forEach((ln, li) => doc.text(ln, tx, top + li * 3.2, { align: col.align ?? 'left' }))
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
        if (i % 2 === 1) { doc.setFillColor(226, 231, 243); doc.rect(ML, y, usableW, rowH, 'F') }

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
              doc.setFillColor(r, g, b)
              doc.circle(cx + col.w / 2, midY - 1, 1.4, 'F')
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
            const startY = withPhotos ? y + (rowH - lines.length * LINE_H) / 2 + FS * 0.35 + 0.4 : topY
            lines.forEach((line, li) => {
              doc.text(line, cx + 1.5, startY + li * LINE_H)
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

  const hasBelow = opts.showName || opts.showInfo || opts.showVariation || opts.showBadges
  const detailMode: 'full' | 'simple' | 'photos' | 'custom' =
    opts.showName && opts.showInfo && opts.showVariation && opts.showBadges ? 'full'
    : opts.showName && opts.showBadges && !opts.showInfo && !opts.showVariation ? 'simple'
    : !hasBelow ? 'photos' : 'custom'
  const setDetail = (m: 'full' | 'simple' | 'photos') => setOpts(o => ({
    ...o, showName: m !== 'photos', showBadges: m !== 'photos', showInfo: m === 'full', showVariation: m === 'full',
  }))
  const tooSmall = filtered.length > 1 && opts.format !== 'a3' && estimateCardW(filtered.length, opts.format, hasBelow) < 95

  // Aperçu en direct : redessiné (petit) quelques instants après chaque réglage
  const [preview, setPreview] = useState<string | null>(null)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [showCustom, setShowCustom] = useState(false)
  const FAST_ABOVE = 100
  useEffect(() => {
    if (!open || !mounted || tab !== 'grid') return
    if (!filtered.length) { setPreview(null); setPreviewBusy(false); return }
    let cancelled = false
    setPreviewBusy(true)
    const id = setTimeout(async () => {
      try {
        const fm = FORMATS[opts.format]
        const cv = await renderCanvas(filtered.length > FAST_ABOVE ? filtered.slice(0, 100) : filtered, profileName, avatarUrl, accent, lang, opts, 640 / Math.max(fm.w, fm.h), filtered.length > FAST_ABOVE)
        if (!cancelled) setPreview(cv.toDataURL('image/jpeg', 0.82))
      } catch {} finally { if (!cancelled) setPreviewBusy(false) }
    }, 250)
    return () => { cancelled = true; clearTimeout(id) }
  }, [open, mounted, tab, filtered, opts, profileName, avatarUrl, accent, lang])

  const fmtSub: Record<FormatKey, string> = {
    square: 'Post', story: 'Story',
    a4: T('fmtPrint'), a3: T('fmtPrint'),
  }
  const bgChoices: { k: BgType; label: string; swatch: string }[] = [
    { k: 'dark', label: T('bgDark'), swatch: '#0d1022' },
    { k: 'light', label: T('bgLight'), swatch: '#f6f3ec' },
    { k: 'site', label: 'Memorabilius', swatch: 'linear-gradient(135deg,#07104a,#1a3bb0)' },
  ]
  const chip = (on: boolean): React.CSSProperties => ({
    border: `2px solid ${on ? '#003DA6' : '#e8e8ee'}`, borderRadius: 10, background: on ? '#f0f4ff' : '#fafafa',
    color: on ? '#003DA6' : '#555', cursor: 'pointer', transition: '0.15s', fontWeight: 700,
  })
  const SelStyle: React.CSSProperties = { padding: '7px 8px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 12, outline: 'none' }

  const cardsSection = (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: '#222' }}>
                  {filtered.length} / {cards.length} <span style={{ fontWeight: 600, color: '#777' }}>{filtered.length > 1 ? t('export_cards_selected_other') : t('export_cards_selected_one')}</span>
                </span>
                <button onClick={() => setShowFilters(v => !v)} style={{ ...chip(showFilters || activeFilters > 0), padding: '7px 12px', fontSize: 12 }}>
                  {T('filterSort')}{activeFilters ? ` · ${activeFilters}` : ''} {showFilters ? '▴' : '▾'}
                </button>
              </div>
              {showFilters && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder={t('export_player_placeholder')}
                    style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 13, outline: 'none' }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                    <select value={fTeam} onChange={e => setFTeam(e.target.value)} style={SelStyle}>
                      <option value="">{t('export_team')}</option>
                      {teams.map(tm => <option key={tm}>{tm}</option>)}
                    </select>
                    <select value={fBrand} onChange={e => setFBrand(e.target.value)} style={SelStyle}>
                      <option value="">{t('export_brand')}</option>
                      {brands.map(b => <option key={b}>{b}</option>)}
                    </select>
                    <select value={fYear} onChange={e => setFYear(e.target.value)} style={SelStyle}>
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <select value={sortField} onChange={e => setSortField(e.target.value as any)} style={{ ...SelStyle, flex: 1 }}>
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
              )}
            </div>

  )

  const modal = open && mounted ? createPortal(
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, paddingTop: 'calc(16px + var(--safe-top))', paddingBottom: 'calc(16px + var(--bottom-nav-h, 0px))' }}
      onClick={e => { if (e.target === e.currentTarget) setOpen(false) }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 440, maxHeight: '100%', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', overflow: 'hidden' }}>

        {/* En-tête */}
        <div style={{ padding: '14px 20px 12px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <span style={{ fontWeight: 800, fontSize: 16 }}>📸 {t('export_title')}</span>
          <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#bbb', lineHeight: 1 }}>×</button>
        </div>

        {(renderStudio || isOwner) && (
          <div style={{ display: 'flex', gap: 6, padding: '10px 20px 10px', flexShrink: 0 }}>
            <button type="button" onClick={() => setTab('grid')} style={{ ...chip(tab === 'grid'), padding: '8px 4px', fontSize: 12, flex: 1 }}>{T('tabGrid')}</button>
            {renderStudio && <button type="button" onClick={() => setTab('studio')} style={{ ...chip(tab === 'studio'), padding: '8px 4px', fontSize: 12, flex: 1 }}>{T('tabStudio')}</button>}
            {isOwner && <button type="button" onClick={() => setTab('docs')} style={{ ...chip(tab === 'docs'), padding: '8px 4px', fontSize: 12, flex: 1 }}>{T('tabDocs')}</button>}
          </div>
        )}

        {tab === 'studio' && renderStudio ? (
          <div style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>{renderStudio()}</div>
        ) : tab === 'docs' && isOwner ? (<>
          <div style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              {cardsSection}
              <div>
                <span style={SL}>{T('docOptions')}</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <Toggle on={tableWithPhotos} onChange={setTableWithPhotos} label={t('export_include_photos')} />
                  <Toggle on={opts.beckett} onChange={v => set('beckett', v)} label={t('export_beckett_designation')} />
                </div>
              </div>
              <p style={{ fontSize: 12, color: '#888', lineHeight: 1.55, margin: 0 }}>{T('docInfoHint')}</p>
            </div>
          </div>
          <div style={{ padding: '12px 20px', borderTop: '1px solid #f0f0f0', background: '#fff', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button onClick={() => exportPdfTable(tableWithPhotos)} disabled={!filtered.length || exportingPdf}
              style={{ background: !filtered.length || exportingPdf ? '#ccc' : '#003DA6', color: '#fff', border: 'none', borderRadius: 10, padding: '14px', fontWeight: 800, fontSize: 15, cursor: filtered.length && !exportingPdf ? 'pointer' : 'not-allowed', width: '100%' }}>
              {exportingPdf ? t('export_pdf_generating') : `${t('export_pdf_table')} (${filtered.length} ${t('export_cards_unit')})`}
            </button>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button onClick={exportCSV} disabled={!filtered.length}
                style={{ ...chip(false), padding: '11px 8px', fontSize: 13, opacity: filtered.length ? 1 : 0.5 }}>📊 CSV / Excel</button>
              <button onClick={exportZip} disabled={!filtered.length || exportingZip}
                style={{ ...chip(false), padding: '11px 8px', fontSize: 13, opacity: filtered.length ? 1 : 0.5 }}>
                {exportingZip ? `${t('export_zip_in_progress')} ${zipProgress}%` : '🗜️ ZIP'}
              </button>
            </div>
          </div>
        </>) : (<>
        <div style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
          {/* Aperçu */}
          <div style={{ background: '#eef0f6', padding: 14, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 220, position: 'relative' }}>
            {preview
              ? <img src={preview} alt="" style={{ maxWidth: '100%', maxHeight: 'min(46vh, 380px)', borderRadius: 6, boxShadow: '0 6px 22px rgba(0,0,0,0.28)', opacity: previewBusy ? 0.55 : 1, transition: 'opacity .15s' }} />
              : <span style={{ fontSize: 13, color: '#8a90a6' }}>{filtered.length ? T('previewLoading') : '—'}</span>}
            {previewBusy && preview && <span style={{ position: 'absolute', top: 10, right: 12, fontSize: 11, fontWeight: 700, color: '#6b7390' }}>…</span>}
          </div>
          {filtered.length > FAST_ABOVE && (
            <p style={{ fontSize: 11, color: '#8a90a6', margin: '6px 20px 0', textAlign: 'center' }}>{T('previewSimplified', { v0: String(filtered.length) })}</p>
          )}

          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>

            {cardsSection}

            {/* Titre */}
            <div>
              <span style={SL}>{T('titleLabel')}</span>
              <input value={opts.title} maxLength={40} onChange={e => set('title', e.target.value)} placeholder={T('titlePh')}
                style={{ width: '100%', boxSizing: 'border-box', padding: '9px 10px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 13, outline: 'none' }} />
            </div>

            {/* Format */}
            <div>
              <span style={SL}>Format</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6 }}>
                {(Object.entries(FORMATS) as [FormatKey, { label: string }][]).map(([key, f]) => (
                  <button key={key} onClick={() => set('format', key)} style={{ ...chip(opts.format === key), padding: '8px 2px', lineHeight: 1.25 }}>
                    <span style={{ display: 'block', fontSize: 13 }}>{key === 'square' ? t('export_format_square') : f.label}</span>
                    <span style={{ display: 'block', fontSize: 10, fontWeight: 600, opacity: 0.65 }}>{fmtSub[key]}</span>
                  </button>
                ))}
              </div>
              {tooSmall && <p style={{ fontSize: 12, color: '#b45309', margin: '8px 0 0' }}>💡 {T('tipBig')}</p>}
            </div>

            {/* Fond */}
            <div>
              <span style={SL}>{t('export_background')}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6 }}>
                {bgChoices.map(b => (
                  <button key={b.k} onClick={() => set('bgType', b.k)} style={{ ...chip(opts.bgType === b.k), padding: '8px 2px', fontSize: 11 }}>
                    <span style={{ display: 'block', width: 26, height: 26, borderRadius: '50%', background: b.swatch, border: '1px solid rgba(0,0,0,0.15)', margin: '0 auto 5px' }} />
                    {b.label}
                  </button>
                ))}
                <label style={{ ...chip(opts.bgType === 'custom'), padding: '8px 2px', fontSize: 11, textAlign: 'center', position: 'relative', display: 'block' }}>
                  <span style={{ display: 'block', width: 26, height: 26, borderRadius: '50%', background: opts.bgType === 'custom' ? opts.bgColor : 'conic-gradient(#f44,#fc4,#4c4,#4cf,#84f,#f44)', border: '1px solid rgba(0,0,0,0.15)', margin: '0 auto 5px' }} />
                  {T('bgCustom')}
                  <input type="color" value={opts.bgColor} onChange={e => setOpts(o => ({ ...o, bgColor: e.target.value, bgType: 'custom' }))}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                </label>
              </div>
            </div>

            {/* Détails */}
            <div>
              <span style={SL}>{t('export_display_options')}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
                {([['full', T('detailFull')], ['simple', T('detailSimple')], ['photos', T('detailPhotos')]] as const).map(([k, label]) => (
                  <button key={k} onClick={() => { setDetail(k); setShowCustom(false) }} style={{ ...chip(detailMode === k), padding: '9px 4px', fontSize: 12 }}>{label}</button>
                ))}
              </div>
              <button onClick={() => setShowCustom(v => !v)} style={{ background: 'none', border: 'none', color: '#003DA6', fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: '8px 0 0' }}>
                {T('customize')}{detailMode === 'custom' ? ' ✓' : ''} {showCustom ? '▴' : '▾'}
              </button>
              {showCustom && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                  <Toggle on={opts.showName} onChange={v => set('showName', v)} label={t('export_player_name')} />
                  <Toggle on={opts.showVariation} onChange={v => set('showVariation', v)} label={t('export_variation')} />
                  <Toggle on={opts.showInfo} onChange={v => set('showInfo', v)} label={t('export_year_brand')} />
                  <Toggle on={opts.showBadges} onChange={v => set('showBadges', v)} label="RC · AUTO · PATCH · Grade" />
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Bouton principal, toujours visible */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid #f0f0f0', background: '#fff', flexShrink: 0 }}>
          <button onClick={handleExport} disabled={exporting || filtered.length === 0}
            style={{ background: exporting || !filtered.length ? '#ccc' : '#003DA6', color: '#fff', border: 'none', borderRadius: 10, padding: '14px', fontWeight: 800, fontSize: 15, cursor: exporting || !filtered.length ? 'not-allowed' : 'pointer', width: '100%', transition: '0.2s' }}>
            {exporting ? t('export_generating') : `⬇️ ${t('export_download_image')} (${filtered.length} ${t('export_cards_unit')})`}
          </button>
        </div>
        </>)}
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
