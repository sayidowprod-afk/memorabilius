'use client'
import { readableAccent } from '@/lib/readableAccent'
import { useRef, useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '@/lib/LangContext'
import { saveOrShareFile } from '@/lib/saveOrShare'
import { toast } from '@/lib/toast'
import { supabase } from '@/lib/supabase'
import { SPORTS_TEAMS, teamLogoUrl, SPORT_LABELS, type Sport } from '@/lib/sportsTeams'

interface Card {
  f: string; b?: string; fHd?: string; bHd?: string; n: string; t: string; y: string
  br: string; s: string; v: string; num: string
  auto: boolean; rc: boolean; patch: boolean; g: string
  is_horizontal?: boolean
}
interface Props { card: Card; accent: string; onClose: () => void; ownerId?: string }

interface TeamTheme { key: string; label: string; color: string; logoUrl: string; group: Sport | 'custom' }
// Couleur par defaut pour les equipes "custom" de l'app (Federation de la
// Carte, etc.) -- ces teams n'ont pas de couleur en base, contrairement aux
// equipes sportives officielles (sportsTeams.ts).
const CUSTOM_TEAM_COLOR = '#003DA6'

// Résolution haute qualité pour l'impression / le partage grand format --
// une photo statique n'a pas le budget temps-réel de la vidéo (33ms/frame),
// donc on peut se permettre une résolution nettement plus élevée.
const PHOTO_FORMATS = {
  portrait: { w: 1600, h: 2312, label: 'Portrait', ratio: '10:14.4' },
  square:   { w: 1600, h: 1600, label: 'Carré',    ratio: '1:1' },
  story:    { w: 1600, h: 2844, label: 'Story',    ratio: '9:16' },
} as const
type PhotoFormat = keyof typeof PHOTO_FORMATS

// Mêmes couleurs proposées que l'export vidéo, choisissable indépendamment
// de la couleur de bordure du profil (qui ne sert que de valeur par défaut).
const ACCENT_PRESETS = ['#003DA6', '#E67E22', '#2E7D32', '#C0392B', '#7B1FA2', '#16A085', '#B8860B', '#E91E8C']

function truncate(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (!text || ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1)
  return t + '…'
}

// Reduit la taille de police par pas de 1px jusqu'a ce que le texte tienne
// dans maxW (ou que minSize soit atteint) -- avant, le nom du joueur gardait
// toujours sa taille de base et se faisait tronquer avec "…" des qu'il etait
// un peu long (ex: noms composes, doubles noms de famille), illisible pour
// rien alors qu'il aurait largement tenu en entier a une taille legerement
// plus petite. truncate() reste en tout dernier recours si meme minSize ne
// suffit pas (nom vraiment extreme).
function fitFontSize(
  ctx: CanvasRenderingContext2D, text: string, maxW: number,
  font: (size: number) => string, startSize: number, minSize: number,
): number {
  let size = startSize
  ctx.font = font(size)
  while (size > minSize && ctx.measureText(text).width > maxW) {
    size -= 1
    ctx.font = font(size)
  }
  return size
}

// Un <img crossOrigin="anonymous"> direct echoue en pratique aussi bien vers
// notre propre Supabase Storage (bloque cote CDN) que vers un hebergeur
// externe (cartes importees via CSV, ex: i.ibb.co, aucune garantie CORS) --
// constate : rendu de l'export totalement noir pour les cartes CSV, la
// promesse de chargement ne se resolvant jamais proprement. /api/proxy-image
// existe deja pour ce cas precis (deja utilise ici meme pour les logos
// d'equipe) : il recharge l'image cote serveur et la resert depuis notre
// propre domaine, donc plus aucun probleme de CORS cote client, et son
// propre timeout serveur (10s) garantit une reponse (succes ou erreur nette)
// au lieu d'un chargement qui ne se termine jamais.
const proxied = (src: string) => src.startsWith('/') ? src : `/api/proxy-image?url=${encodeURIComponent(src)}`

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise(resolve => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(img) // reste "cassee" (0x0) -- gere par l'appelant (voir drawImage plus bas)
    img.src = proxied(src)
  })

// La photo HD quand elle existe, sinon (ou si elle ne charge pas) la version normale
const loadBest = async (hd: string | undefined, std: string) => {
  if (hd) { const img = await loadImage(hd); if (img.naturalWidth) return img }
  return loadImage(std)
}

// Police "Surfquest" de la DA (gros titres/chiffres sur le site, voir da.css)
// -- chargee explicitement via FontFace : contrairement au CSS, un <canvas>
// n'attend pas qu'une police @font-face finisse de charger, le nom de la
// carte se dessinait donc avec la police de repli tant que le fichier
// n'etait pas deja en cache navigateur.
let surfquestPromise: Promise<void> | null = null
function loadSurfquest(): Promise<void> {
  if (surfquestPromise) return surfquestPromise
  surfquestPromise = (async () => {
    try {
      // la police « Surfquest » du site (da.css, aujourd'hui Thernaly) : on attend simplement son chargement, sans ajouter un second fichier du même nom
      // (qui aurait remplacé la police de tout le site après un export)
      await document.fonts.load('400 40px Surfquest')
    } catch {}
  })()
  return surfquestPromise
}

export default function CardPhotoExport({ card, accent: accentProp, onClose, ownerId }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [pfmt, setPfmt] = useState<PhotoFormat>('portrait')
  const [side, setSide] = useState<'recto' | 'verso'>('recto')
  const [generating, setGenerating] = useState(false)
  // Couleur d'accent de la photo, choisissable indépendamment de la couleur
  // de bordure du profil (accentProp) qui ne sert que de valeur par défaut.
  const [accent, setAccent] = useState(accentProp)
  const { t } = useLang()

  const hasVerso = !!card.b && card.b !== card.f
  const logoImgs = useRef<{ dark?: HTMLImageElement; light?: HTMLImageElement }>({})
  const imgCache = useRef<{ f?: HTMLImageElement; b?: HTMLImageElement }>({})

  // Themes "equipe" (fond couleur pleine + logo) -- meme mecanisme que
  // CardVideoExport.tsx : equipes sportives favorites du proprietaire de la
  // carte + equipes app (ex. Federation de la Carte) dont il est membre.
  const [teamThemes, setTeamThemes] = useState<TeamTheme[]>([])
  const [teamTheme, setTeamThemeState] = useState<TeamTheme | null>(null)
  const [teamLogoImg, setTeamLogoImg] = useState<{ key: string; img: HTMLImageElement } | null>(null)
  const pickColor = (c: string) => { setTeamThemeState(null); setAccent(c) }
  const pickTeamTheme = (th: TeamTheme) => { setTeamThemeState(th); setAccent(th.color) }

  useEffect(() => {
    // Toutes les equipes sportives connues (pas seulement les favorites du
    // proprietaire) -- disponible tout de suite, sans ownerId.
    const sportThemes: TeamTheme[] = []
    for (const team of SPORTS_TEAMS) {
      const logo = teamLogoUrl(team)
      if (!logo) continue
      sportThemes.push({ key: `sport:${team.id}`, label: team.name, color: team.color, logoUrl: `/api/proxy-image?url=${encodeURIComponent(logo)}`, group: team.sport })
    }
    setTeamThemes(sportThemes)

    if (!ownerId) return
    let cancelled = false
    ;(async () => {
      const { data: memberships } = await supabase.from('team_members').select('teams(id, name, avatar_url)').eq('user_id', ownerId)
      if (cancelled) return
      const themes: TeamTheme[] = []
      for (const row of (memberships || []) as any[]) {
        const tm = row.teams
        if (!tm?.avatar_url) continue
        themes.push({ key: `custom:${tm.id}`, label: tm.name, color: CUSTOM_TEAM_COLOR, logoUrl: `/api/proxy-image?url=${encodeURIComponent(tm.avatar_url)}`, group: 'custom' })
      }
      setTeamThemes(prev => [...prev, ...themes])
    })()
    return () => { cancelled = true }
  }, [ownerId])

  useEffect(() => {
    if (!teamTheme || teamLogoImg?.key === teamTheme.key) return
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => { if (!cancelled) setTeamLogoImg({ key: teamTheme.key, img }) }
    img.src = teamTheme.logoUrl
    return () => { cancelled = true }
  }, [teamTheme, teamLogoImg])

  useEffect(() => {
    Promise.all([loadImage('/memorabilius-logo-white.png'), loadImage('/memorabilius-logo.png'), loadSurfquest()]).then(([dark, light]) => {
      logoImgs.current = { dark, light }
      draw()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Même identité visuelle que l'export vidéo (CardVideoExport) : fond épuré
  // à un seul halo + grain, logo en watermark permanent haut-gauche, carte
  // sans effet de lumière plaqué dessus (ni glow accent sur les bords, ni
  // ombre/reflet -- retirés là-bas après retour utilisateur, jamais
  // réintroduits ici), panneau infos flottant avec badges sobres et équipe
  // entre les badges et le nom.
  const draw = async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const { w, h } = PHOTO_FORMATS[pfmt]
    canvas.width = w; canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'

    const cache = imgCache.current
    let img: HTMLImageElement
    if (side === 'verso' && card.b) {
      if (!cache.b) cache.b = await loadBest(card.bHd, card.b)
      img = cache.b
    } else {
      if (!cache.f) cache.f = await loadBest(card.fHd, card.f)
      img = cache.f
    }

    const isDark = theme === 'dark'
    const ar = parseInt(accent.slice(1, 3), 16)
    const ag = parseInt(accent.slice(3, 5), 16)
    const ab = parseInt(accent.slice(5, 7), 16)

    const bgBase   = isDark ? '#06060f' : '#f5f0e8'
    const bgBot    = isDark ? '#0d0d22' : '#e8dfd0'
    const infoBg   = isDark ? '#08081a' : '#fdfaf6'
    const textMain = isDark ? '#ffffff' : '#111111'
    // DA site (da.css) : marine -> bleu electrique en mode sombre, cadre a
    // double filet blanc -- memes couleurs que .mb-hero / [data-theme=dark] body.
    const daLineColor = isDark ? 'rgba(255,255,255,0.85)' : 'rgba(0,61,166,0.85)'

    const logoImg = isDark ? logoImgs.current.dark : logoImgs.current.light
    const activeTeamLogo = teamTheme && teamLogoImg?.key === teamTheme.key ? teamLogoImg.img : null

    const paintGrain = (alpha: number) => {
      const noise = document.createElement('canvas')
      noise.width = 96; noise.height = 96
      const nctx = noise.getContext('2d')!
      const imgData = nctx.createImageData(96, 96)
      for (let i = 0; i < imgData.data.length; i += 4) {
        const v = Math.random() * 255
        imgData.data[i] = v; imgData.data[i + 1] = v; imgData.data[i + 2] = v
        imgData.data[i + 3] = alpha
      }
      nctx.putImageData(imgData, 0, 0)
      const grainPattern = ctx.createPattern(noise, 'repeat')
      if (grainPattern) { ctx.fillStyle = grainPattern; ctx.fillRect(0, 0, w, h) }
    }

    const aspect = h / w

    if (teamTheme) {
      // ── Thème équipe ── même traitement que CardVideoExport.tsx (voir ses
      // commentaires) : vrai logo d'équipe démesurément agrandi et recadré en
      // gros plan, flouté, grain, vignette marquée, composition entière
      // légèrement pivotée -- peint sur un canvas surdimensionné puis
      // pivoté/recadré pour ne jamais laisser de coin vide.
      const OVER = 1.5
      const ow = Math.ceil(w * OVER), oh = Math.ceil(h * OVER)
      const over = document.createElement('canvas')
      over.width = ow; over.height = oh
      const octxOver = over.getContext('2d')!

      octxOver.fillStyle = accent
      octxOver.fillRect(0, 0, ow, oh)

      // Angle fixe et toujours net (12deg), meme sens pour toutes les
      // equipes.
      const compositionAngle = 12

      if (activeTeamLogo && activeTeamLogo.naturalWidth > 0) {
        // Dimensionne le logo pour COUVRIR ENTIEREMENT le canvas
        // surdimensionne (comme background-size:cover), quel que soit son
        // ratio propre ou celui du format.
        const coverScale = Math.max(ow / activeTeamLogo.naturalWidth, oh / activeTeamLogo.naturalHeight) * 1.05
        const logoW = activeTeamLogo.naturalWidth * coverScale
        const logoH = activeTeamLogo.naturalHeight * coverScale
        const offsetX = ow / 2
        const offsetY = oh * 0.45

        // Flou diaphragme (glow diffus, comme la reference) + vraie lueur
        // coloree sur les contours.
        const glowColor = isDark ? '#ffffff' : accent
        octxOver.save()
        octxOver.shadowColor = glowColor
        octxOver.shadowBlur = w * 0.06
        octxOver.filter = `blur(${Math.round(w * 0.02)}px)`
        octxOver.globalAlpha = 0.95
        octxOver.drawImage(activeTeamLogo, offsetX - logoW / 2, offsetY - logoH / 2, logoW, logoH)
        octxOver.drawImage(activeTeamLogo, offsetX - logoW / 2, offsetY - logoH / 2, logoW, logoH)
        octxOver.restore()
      }

      // Vignette allegee -- la version precedente (0.55) etouffait le peu de
      // fond visible dans les fines marges autour de la carte.
      const vignette = octxOver.createRadialGradient(ow / 2, oh * 0.42, ow * 0.3, ow / 2, oh * 0.42, ow * 0.8)
      vignette.addColorStop(0, 'rgba(0,0,0,0)')
      vignette.addColorStop(1, 'rgba(0,0,0,0.28)')
      octxOver.fillStyle = vignette; octxOver.fillRect(0, 0, ow, oh)

      // Rotation de l'ensemble (fond + logo).
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.rotate(compositionAngle * Math.PI / 180)
      ctx.drawImage(over, -ow / 2, -oh / 2)
      ctx.restore()

      paintGrain(14)

      const bgGrad = ctx.createLinearGradient(0, 0, 0, h)
      bgGrad.addColorStop(0, 'rgba(0,0,0,0)'); bgGrad.addColorStop(1, 'rgba(0,0,0,0.22)')
      ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, w, h)
    } else if (isDark) {
      // ── Fond DA ── marine -> bleu electrique en diagonale (da.css, meme
      // degrade que la banniere d'accueil et le fond du site en mode sombre),
      // a la place de l'aplat neutre -- + halo accent et grain conserves
      // par-dessus pour la profondeur.
      const daGrad = ctx.createLinearGradient(0, 0, w * 0.75, h)
      daGrad.addColorStop(0, '#050912'); daGrad.addColorStop(0.5, '#08153b'); daGrad.addColorStop(1, '#003da6')
      ctx.fillStyle = daGrad; ctx.fillRect(0, 0, w, h)

      const haloT = Math.min(1, Math.max(0, (aspect - 1) / 0.6))
      const haloX = w * (0.62 + 0.20 * haloT)
      const haloY = h * (0.10 - 0.04 * haloT)
      const halo = ctx.createRadialGradient(haloX, haloY, 0, haloX, haloY, w * 1.3)
      halo.addColorStop(0, `rgba(${ar},${ag},${ab},0.22)`)
      halo.addColorStop(0.5, `rgba(${ar},${ag},${ab},0.05)`)
      halo.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h)

      const bgGrad2 = ctx.createLinearGradient(0, 0, 0, h)
      bgGrad2.addColorStop(0, 'rgba(0,0,0,0)'); bgGrad2.addColorStop(1, 'rgba(0,0,0,0.3)')
      ctx.fillStyle = bgGrad2; ctx.fillRect(0, 0, w, h)

      paintGrain(10)
    } else {
      // ── Fond ── un seul halo doux couleur accent + grain subtil, comme la vidéo
      // (au lieu des deux halos concurrents + vignette de l'ancienne version).
      ctx.fillStyle = bgBase; ctx.fillRect(0, 0, w, h)

      const haloT = Math.min(1, Math.max(0, (aspect - 1) / 0.6))
      const haloX = w * (0.62 + 0.20 * haloT)
      const haloY = h * (0.10 - 0.04 * haloT)
      const halo = ctx.createRadialGradient(haloX, haloY, 0, haloX, haloY, w * 1.3)
      halo.addColorStop(0, `rgba(${ar},${ag},${ab},${isDark ? 0.26 : 0.13})`)
      halo.addColorStop(0.5, `rgba(${ar},${ag},${ab},${isDark ? 0.06 : 0.04})`)
      halo.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h)

      const bgGrad = ctx.createLinearGradient(0, 0, 0, h)
      bgGrad.addColorStop(0, 'rgba(0,0,0,0)'); bgGrad.addColorStop(1, bgBot + '80')
      ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, w, h)

      paintGrain(isDark ? 10 : 14)
    }

    // ── Logo Memorabilius ── haut-gauche par défaut, bas centré sous le
    // panneau sur le thème équipe (voir plus bas, après le panneau infos).
    if (teamTheme) {
      // dessiné plus bas, en bas centré
    } else if (logoImg && logoImg.naturalWidth > 0) {
      const logoW = w * 0.24
      const logoH = logoW * (logoImg.naturalHeight / logoImg.naturalWidth)
      ctx.globalAlpha = isDark ? 0.62 : 0.75
      ctx.drawImage(logoImg, w * 0.055, h * 0.032, logoW, logoH)
      ctx.globalAlpha = 1
    } else {
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillStyle = isDark ? `rgba(${ar},${ag},${ab},0.7)` : `rgba(${ar},${ag},${ab},0.8)`
      ctx.font = `700 ${Math.round(w * 0.03)}px Inter, sans-serif`
      ctx.fillText('memorabilius.fr', w * 0.055, h * 0.032)
    }

    // ── Layout ────────────────────────────────────────────────────────────────
    // Hauteur du panneau infos calculée depuis le VRAI contenu de cette carte
    // (même correctif que CardVideoExport.tsx) -- l'ancienne heuristique par
    // aspect ratio ne suffisait plus dès que tous les champs optionnels sont
    // présents en même temps, coupant le bas du texte.
    const infoHT = Math.min(1, Math.max(0, (1.5 - aspect) / 0.5))
    // Marge basse agrandie sur le thème équipe (logo Memorabilius en bas
    // centré, voir plus bas) -- calculée ici pour que la hauteur du panneau
    // en tienne compte, pas seulement plus bas au moment de le dessiner.
    const PB = h * (teamTheme ? 0.075 : 0.022)
    // Panneau resserre (DA) : la carte doit dominer visuellement l'export --
    // paddings et tailles de police du panneau reduits par rapport a l'ancienne
    // version (0.14/0.09/0.24 -> 0.10/0.07/0.19), et le ratio carte/panneau
    // augmente en consequence plus bas (CARD_MAX_W/H).
    const measureContentH = (guessPanelH: number) => {
      let ch = guessPanelH * 0.10
      if (card.rc || card.auto || card.num || card.patch || (card.g && card.g !== 'Raw')) {
        ch += Math.round(w * 0.036) + Math.round(guessPanelH * 0.06)
      }
      if (card.t) ch += Math.round(w * 0.019) * 1.6
      ch += Math.round(w * 0.047) * 1.15
      if (card.v) ch += Math.round(w * 0.026) * 1.3
      const meta2c = [card.y, [card.br, card.s].filter(Boolean).join(' ')].filter(Boolean).join(' · ')
      if (meta2c) ch += Math.round(w * 0.019) * 1.4
      return ch + guessPanelH * 0.10
    }
    const guessPanelH = Math.round(h * (0.19 + 0.07 * infoHT)) - PB
    const INFO_H = Math.round(Math.max(h * (0.19 + 0.07 * infoHT), measureContentH(guessPanelH) + PB))
    const CARD_ZONE_H = h - INFO_H
    const CARD_MAX_W  = w * 0.86
    const CARD_MAX_H  = CARD_ZONE_H * 0.92
    const CARD_RATIO  = card.is_horizontal ? 2.5 / 3.5 : 3.5 / 2.5
    const cardW = Math.min(CARD_MAX_W, CARD_MAX_H / CARD_RATIO)
    const cardH = cardW * CARD_RATIO
    const cardCY = CARD_ZONE_H / 2
    const cardX = w / 2 - cardW / 2
    const cardTop = cardCY - cardH / 2

    // ── Spotlight (derrière la carte, ne touche jamais son image) ─────────────
    const spotR = cardW * 1.15
    const spot = ctx.createRadialGradient(w / 2, cardCY, 0, w / 2, cardCY, spotR)
    spot.addColorStop(0, `rgba(${ar},${ag},${ab},${isDark ? 0.24 : 0.13})`)
    spot.addColorStop(0.45, `rgba(${ar},${ag},${ab},${(isDark ? 0.24 : 0.13) * 0.25})`)
    spot.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = spot
    ctx.fillRect(w / 2 - spotR, cardCY - spotR, spotR * 2, spotR * 2)

    // Ni reflet au sol ni ombre portée : retirés de la vidéo (rendu peu
    // flatteur, rectangle plein visible sous la carte), jamais réintroduits
    // ici pour garder les deux exports cohérents. La carte flotte simplement
    // sur le fond.

    // ── Image de la carte ─────────────────────────────────────────────────────
    // Filet de securite : si les deux tentatives de chargement ont echoue
    // (image vraiment injoignable), img reste une image "cassee" (0x0) --
    // drawImage() leve alors une exception qui interromprait tout le reste du
    // dessin (badges, texte...). On saute juste l'image plutot que de tout
    // faire echouer silencieusement.
    if (img.naturalWidth > 0) ctx.drawImage(img, cardX, cardTop, cardW, cardH)
    else {
      ctx.fillStyle = isDark ? '#111122' : '#e5e0d5'
      ctx.fillRect(cardX, cardTop, cardW, cardH)
    }

    // ── Highlight du bord supérieur (lumière zénithale) -- seul effet de
    // lumière laissé directement sur l'image, discret et non coloré ──────────
    ctx.save()
    ctx.beginPath(); ctx.rect(cardX, cardTop, cardW, cardH); ctx.clip()
    const topH = ctx.createLinearGradient(0, cardTop, 0, cardTop + cardH * 0.13)
    topH.addColorStop(0, 'rgba(255,255,255,0.16)')
    topH.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = topH; ctx.fillRect(cardX, cardTop, cardW, cardH * 0.13)
    ctx.restore()

    // Liseré -- épaisseur minimum en px absolus, comme la vidéo (reste net
    // sur les formats haute résolution).
    ctx.lineWidth = Math.max(2, w * 0.0028)
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.strokeRect(cardX, cardTop, cardW, cardH)

    // ── Panneau infos flottant ── carte arrondie avec marge + ombre portée,
    // même traitement que la vidéo (au lieu de la bande plaquée aux bords de
    // l'ancienne version).
    const PM = w * 0.045
    const panelW = w - PM * 2
    // DA : panneau a angles droits + double filet (signature du site, voir
    // .section-title dans da.css) sur le fond marine/bleu par defaut -- garde
    // les coins arrondis sur le theme equipe (plein-cadre couleur, deja un
    // traitement distinct) et en mode clair (DA non definie pour ce cas).
    // Toujours le panneau arrondi (style historique de l'export, voulu par
    // l'utilisateur) -- une variante "carree + double filet" calquee sur la
    // nouvelle DA du site avait ete ajoutee ici pour les cartes sans theme
    // equipe detecte, changeant le rendu sans que ce soit demande pour
    // l'export. Desactivee : l'export garde le meme style pour toutes les
    // cartes, avec ou sans equipe/theme.
    const daSquare = false
    const panelRadius = Math.round(w * 0.055)
    const panelTop = h - INFO_H
    const panelH = (h - PB) - panelTop

    ctx.save()
    if (teamTheme) {
      // Lueur couleur équipe tout autour du panneau, comme la référence.
      ctx.shadowColor = accent
      ctx.shadowBlur = w * 0.05
      ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0
      ctx.beginPath(); ctx.roundRect(PM, panelTop, panelW, panelH, panelRadius)
      ctx.fillStyle = infoBg
      ctx.fill(); ctx.fill()
    } else {
      ctx.shadowColor = isDark ? 'rgba(0,0,0,0.4)' : 'rgba(60,50,30,0.18)'
      ctx.shadowBlur = w * 0.028
      ctx.shadowOffsetY = h * 0.006
      ctx.beginPath(); ctx.roundRect(PM, panelTop, panelW, panelH, panelRadius)
      ctx.fillStyle = infoBg
      ctx.fill()
    }
    ctx.restore()

    if (daSquare) {
      // Double filet : deux traits fins avec un ecart entre les deux, comme
      // le cadre des titres de section sur le site.
      const inset1 = w * 0.006, inset2 = w * 0.013
      ctx.lineWidth = Math.max(1.5, w * 0.0022)
      ctx.strokeStyle = daLineColor
      ctx.strokeRect(PM + inset1, panelTop + inset1, panelW - inset1 * 2, panelH - inset1 * 2)
      ctx.strokeRect(PM + inset2, panelTop + inset2, panelW - inset2 * 2, panelH - inset2 * 2)
    }

    ctx.save()
    ctx.beginPath(); ctx.roundRect(PM, panelTop, panelW, panelH, panelRadius); ctx.clip()

    ctx.textAlign = 'center'; ctx.textBaseline = 'top'
    const tx = w / 2

    // ── Badges ── pastilles isolees (style historique de l'export, voulu par
    // l'utilisateur) -- PAS le bandeau continu de la nouvelle DA du site
    // (AtoutsStrip.tsx), qui s'etait glisse ici par erreur.
    type BadgeEntry = { label: string; color: string }
    const tags: BadgeEntry[] = []
    if (card.rc) tags.push({ label: '★ RC', color: '#e67e22' })
    if (card.auto) tags.push({ label: 'AUTO', color: '#2e7d32' })
    if (card.num) {
      const m = card.num.trim().match(/\/(\d+)$/)
      const n = m ? parseInt(m[1]) : null
      const c = n === 1 ? '#b8860b' : n !== null && n <= 10 ? '#777' : n !== null && n <= 25 ? '#a0622e' : '#7b1fa2'
      tags.push({ label: card.num, color: c })
    }
    if (card.patch) tags.push({ label: 'PATCH', color: '#1565c0' })
    if (card.g && card.g !== 'Raw') tags.push({ label: card.g, color: accent })

    // Tout le bloc (badges + equipe + nom + variation + meta) est mis a
    // l'echelle pour remplir la hauteur du panneau, pas seulement centre --
    // avant, une carte avec peu de contenu (pas de badge, pas de variation,
    // ex: team card) gardait les memes tailles de police que le cas complet
    // et laissait un grand vide en haut/bas au lieu de remplir le cadre
    // (signale par l'utilisateur). Tailles de base calculees d'abord, puis
    // mises a l'echelle selon la place disponible (1x a 1.6x, jamais reduites
    // en dessous de la taille de base).
    const nameMaxWPre = panelW * 0.92
    const nameFontPre = (s: number) => `400 ${s}px Surfquest, Inter, sans-serif`
    const meta2 = [card.y, [card.br, card.s].filter(Boolean).join(' ')].filter(Boolean).join(' · ')

    const badgeH0 = Math.round(w * 0.040)
    const teamFs0 = Math.round(w * 0.019)
    const nameFsMax0 = Math.round(w * 0.047)
    const nameFsMin0 = Math.round(w * 0.028)
    const varFs0 = Math.round(w * 0.026)
    const metaFs0 = Math.round(w * 0.019)
    const nameFs0 = fitFontSize(ctx, card.n.toUpperCase(), nameMaxWPre, nameFontPre, nameFsMax0, nameFsMin0)
    const baseContentH =
      (tags.length > 0 ? badgeH0 + Math.round(panelH * 0.06) : 0) +
      (card.t ? teamFs0 * 1.6 : 0) +
      nameFs0 * 1.15 +
      (card.v ? varFs0 * 1.3 : 0) +
      (meta2 ? metaFs0 : 0)
    const availableH = panelH * 0.86
    const scale = Math.min(1.6, Math.max(1, availableH / Math.max(1, baseContentH)))

    const badgeFs  = Math.round(w * 0.024 * scale)
    const badgeH   = Math.round(badgeH0 * scale)
    const badgePad = Math.round(w * 0.022 * scale)
    const badgeR   = badgeH / 2
    const teamFs = Math.round(teamFs0 * scale)
    const varFs = Math.round(varFs0 * scale)
    const metaFs = Math.round(metaFs0 * scale)
    const nameFs = fitFontSize(ctx, card.n.toUpperCase(), nameMaxWPre, nameFontPre, Math.round(nameFsMax0 * scale), Math.round(nameFsMin0 * scale))

    const contentH =
      (tags.length > 0 ? badgeH + Math.round(panelH * 0.06) : 0) +
      (card.t ? teamFs * 1.6 : 0) +
      nameFs * 1.15 +
      (card.v ? varFs * 1.3 : 0) +
      (meta2 ? metaFs : 0)
    let ty = panelTop + Math.max(panelH * 0.06, (panelH - contentH) / 2)

    if (tags.length > 0) {
      ctx.font = `800 ${badgeFs}px Inter, sans-serif`
      const widths = tags.map(tg => ctx.measureText(tg.label).width + badgePad * 2)
      const gap = Math.round(w * 0.012)
      const totalW = widths.reduce((a, b) => a + b, 0) + gap * (tags.length - 1)
      let bx = tx - totalW / 2

      tags.forEach((tag, i) => {
        const bw = widths[i]
        const bcy = ty + badgeH / 2

        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'
        ctx.beginPath(); ctx.roundRect(bx, ty, bw, badgeH, badgeR); ctx.fill()
        ctx.strokeStyle = `${tag.color}55`
        ctx.lineWidth = 1
        ctx.stroke()

        ctx.fillStyle = tag.color
        ctx.textBaseline = 'middle'
        ctx.fillText(tag.label, bx + bw / 2, bcy + 0.5)
        ctx.textBaseline = 'top'
        bx += bw + gap
      })
      ty += badgeH + Math.round(panelH * 0.06)
    }

    // ── Équipe en eyebrow ── entre les badges et le nom.
    if (card.t) {
      ctx.fillStyle = readableAccent(accent, isDark)
      ctx.font = `800 ${teamFs}px Inter, sans-serif`
      ctx.fillText(truncate(ctx, card.t.toUpperCase(), panelW * 0.85), tx, ty)
      ty += teamFs * 1.6
    }

    // ── Nom ── police Surfquest (DA, gros titres du site) + capitales,
    // comme h1/.mb-hero-title dans da.css -- repli silencieux sur Inter si la
    // police n'a pas eu le temps de charger (meme famille que le bouton
    // "aucune police" du navigateur).
    ctx.fillStyle = textMain
    ctx.font = nameFontPre(nameFs)
    ctx.fillText(truncate(ctx, card.n.toUpperCase(), nameMaxWPre), tx, ty)
    ty += nameFs * 1.15

    if (card.v) {
      ctx.fillStyle = readableAccent(accent, isDark)
      ctx.font = `600 italic ${varFs}px Inter, sans-serif`
      ctx.fillText(truncate(ctx, card.v, panelW * 0.88), tx, ty)
      ty += varFs * 1.3
    }

    if (meta2) {
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.32)' : 'rgba(0,0,0,0.32)'
      ctx.font = `400 ${metaFs}px Inter, sans-serif`
      ctx.fillText(truncate(ctx, meta2, panelW * 0.85), tx, ty)
    }

    ctx.restore() // fin du clip panneau

    // ── Logo Memorabilius, bas centré (thème équipe uniquement) ──
    if (teamTheme && logoImg && logoImg.naturalWidth > 0) {
      const bLogoW = w * 0.20
      const bLogoH = bLogoW * (logoImg.naturalHeight / logoImg.naturalWidth)
      ctx.globalAlpha = 0.85
      ctx.drawImage(logoImg, w / 2 - bLogoW / 2, h - PB + (PB - bLogoH) / 2 - bLogoH * 0.1, bLogoW, bLogoH)
      ctx.globalAlpha = 1
    }
  }

  useEffect(() => { draw() }, [pfmt, theme, side, accent, teamTheme, teamLogoImg]) // eslint-disable-line react-hooks/exhaustive-deps

  const download = async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    setGenerating(true)
    try {
      const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', 0.95))
      // canvas.toBlob() renvoie silencieusement null si le canvas est "tainted"
      // (image chargée sans CORS correctement négocié) -- ce cas passait
      // jusqu'ici totalement inaperçu : ni erreur, ni message, le bouton
      // revenait juste à son état normal comme si de rien n'était.
      if (!blob) throw new Error('canvas-empty')
      await saveOrShareFile(blob, `${card.n.replace(/\s+/g, '_')}_memorabilius.jpg`)
    } catch (e) {
      // Detail technique ajoute au message (ex: "Timeout (partage)") -- seul
      // moyen de savoir a quelle etape ca echoue sans acces a Crashlytics.
      const detail = e instanceof Error ? e.message : String(e)
      toast.error(`${t('video_download_error')} (${detail})`)
    } finally { setGenerating(false) }
  }

  // ── Style iOS, identique à l'export vidéo : contrôles segmentés, fond
  // flouté "frosted glass", coins très arrondis -- au lieu de l'ancien
  // panneau sombre uni avec des chips isolées.
  const groupLabel: React.CSSProperties = {
    color: 'rgba(255,255,255,0.45)', fontSize: 11, fontWeight: 700,
    textTransform: 'uppercase', letterSpacing: 0.5, margin: '0 0 7px',
  }
  const segWrap: React.CSSProperties = {
    display: 'flex', background: 'rgba(255,255,255,0.07)', borderRadius: 12, padding: 3, gap: 2,
  }
  const segBtn = (active: boolean): React.CSSProperties => ({
    flex: 1, padding: '8px 6px', borderRadius: 9, border: 'none', cursor: 'pointer',
    fontWeight: 700, fontSize: 12.5, whiteSpace: 'nowrap',
    background: active ? 'rgba(255,255,255,0.16)' : 'transparent',
    color: active ? '#fff' : 'rgba(255,255,255,0.5)',
    boxShadow: active ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
    transition: 'background 0.15s, color 0.15s',
  })

  const { w, h } = PHOTO_FORMATS[pfmt]

  if (typeof document === 'undefined') return null
  return createPortal(
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 10000003, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: 'rgba(26,26,38,0.82)', backdropFilter: 'blur(28px) saturate(180%)', WebkitBackdropFilter: 'blur(28px) saturate(180%)',
        borderRadius: 28, padding: '26px 22px', maxWidth: 400, width: '100%', textAlign: 'center',
        border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
        maxHeight: '100%', overflowY: 'auto',
      }}>

        <h2 style={{ color: '#fff', fontWeight: 700, fontSize: 17, margin: '0 0 3px', letterSpacing: -0.2 }}>
          {t('photo_export_title')}
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, margin: '0 0 18px' }}>
          {card.n}{card.v ? ` · ${card.v}` : ''}
        </p>

        <canvas ref={canvasRef} width={w} height={h}
          style={{ width: '100%', maxWidth: 210, height: 'auto', borderRadius: 18, display: 'block', margin: '0 auto 20px', background: '#080818', boxShadow: '0 10px 34px rgba(0,0,0,0.4)' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20, textAlign: 'left' }}>
          <div>
            <p style={groupLabel}>Format</p>
            <div style={segWrap}>
              {(Object.entries(PHOTO_FORMATS) as [PhotoFormat, typeof PHOTO_FORMATS[PhotoFormat]][]).map(([key, f]) => (
                <button key={key} style={segBtn(pfmt === key)} onClick={() => setPfmt(key)}>
                  {f.label} <span style={{ opacity: 0.6 }}>{f.ratio}</span>
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <p style={groupLabel}>{t('video_theme')}</p>
              <div style={segWrap}>
                <button style={segBtn(theme === 'dark')} onClick={() => setTheme('dark')}>🌙 {t('video_dark')}</button>
                <button style={segBtn(theme === 'light')} onClick={() => setTheme('light')}>☀️ {t('video_light')}</button>
              </div>
            </div>
            {hasVerso && (
              <div style={{ flex: 1 }}>
                <p style={groupLabel}>{t('photo_export_side_recto')} / {t('photo_export_side_verso')}</p>
                <div style={segWrap}>
                  <button style={segBtn(side === 'recto')} onClick={() => setSide('recto')}>{t('photo_export_side_recto')}</button>
                  <button style={segBtn(side === 'verso')} onClick={() => setSide('verso')}>{t('photo_export_side_verso')}</button>
                </div>
              </div>
            )}
          </div>
          <div>
            <p style={groupLabel}>{t('video_accent')}</p>
            <div style={{ display: 'flex', gap: 9, alignItems: 'center', flexWrap: 'wrap' }}>
              {ACCENT_PRESETS.map(c => (
                <button key={c} onClick={() => setAccent(c)} aria-label={c} title={c} style={{
                  width: 24, height: 24, borderRadius: '50%', background: c, border: 'none', cursor: 'pointer', padding: 0,
                  boxShadow: accent.toLowerCase() === c.toLowerCase() ? `0 0 0 2px rgba(26,26,38,0.9), 0 0 0 4px ${c}` : 'none',
                }} />
              ))}
              <label title={t('video_accent_custom')} style={{
                width: 24, height: 24, borderRadius: '50%', position: 'relative', cursor: 'pointer', display: 'block',
                background: 'conic-gradient(from 0deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                boxShadow: !ACCENT_PRESETS.some(c => c.toLowerCase() === accent.toLowerCase()) ? '0 0 0 2px rgba(26,26,38,0.9), 0 0 0 4px #fff' : 'none',
              }}>
                <input type="color" value={accent} onChange={e => setAccent(e.target.value)}
                  style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', border: 'none', padding: 0, width: '100%', height: '100%' }} />
              </label>
            </div>
          </div>

          {teamThemes.length > 0 && (
            <div>
              <p style={groupLabel}>{t('video_team_theme')}</p>
              <select
                value={teamTheme?.key ?? ''}
                onChange={e => {
                  const th = teamThemes.find(x => x.key === e.target.value)
                  if (th) pickTeamTheme(th); else pickColor(accent)
                }}
                style={{
                  width: '100%', padding: '10px 12px', borderRadius: 10, fontSize: 13, fontWeight: 600,
                  background: 'rgba(255,255,255,0.07)', color: '#fff', border: '1px solid rgba(255,255,255,0.14)',
                }}
              >
                <option value="" style={{ color: '#000' }}>{t('video_team_theme_none')}</option>
                {(Object.entries(
                  teamThemes.reduce((acc: Record<string, TeamTheme[]>, th) => {
                    (acc[th.group] ||= []).push(th)
                    return acc
                  }, {})
                ) as [Sport | 'custom', TeamTheme[]][]).map(([group, list]) => (
                  <optgroup key={group} label={group === 'custom' ? t('video_team_theme_custom') : SPORT_LABELS[group]} style={{ color: '#000' }}>
                    {list.map(th => <option key={th.key} value={th.key} style={{ color: '#000' }}>{th.label}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button onClick={download} disabled={generating} style={{ background: generating ? 'rgba(46,125,50,0.5)' : '#2e7d32', color: '#fff', border: 'none', borderRadius: 14, padding: '14px', fontWeight: 700, cursor: generating ? 'default' : 'pointer', fontSize: 15, width: '100%' }}>
            {generating ? t('photo_export_generating') : `⬇ ${t('photo_export_download')}`}
          </button>
          <button onClick={onClose} style={{ background: 'none', color: 'rgba(255,255,255,0.5)', border: 'none', padding: '10px', fontWeight: 600, cursor: 'pointer', fontSize: 14, width: '100%' }}>
            {t('gallery_close')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
