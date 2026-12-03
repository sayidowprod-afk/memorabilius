'use client'
import { encodeMp4 } from '@/lib/encodeMp4'
import { readableAccent } from '@/lib/readableAccent'
import { useRef, useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Capacitor } from '@capacitor/core'
import { useLang } from '@/lib/LangContext'
import { saveOrShareFile } from '@/lib/saveOrShare'
import { toast } from '@/lib/toast'
import { supabase } from '@/lib/supabase'
import { SPORTS_TEAMS, teamLogoUrl, SPORT_LABELS, type Sport } from '@/lib/sportsTeams'

// Couleur par defaut pour les equipes "custom" de l'app (Fedération de la
// Carte, etc.) -- ces teams n'ont pas de couleur en base, contrairement aux
// equipes sportives officielles (sportsTeams.ts).
const CUSTOM_TEAM_COLOR = '#003DA6'

interface Card {
  f: string; b: string; fHd?: string; bHd?: string; n: string; t: string; y: string
  br: string; s: string; v: string; num: string
  auto: boolean; rc: boolean; patch: boolean; g: string
  is_horizontal?: boolean
}
interface Props { card: Card; accent: string; onClose: () => void; ownerId?: string }

interface TeamTheme { key: string; label: string; color: string; logoUrl: string; group: Sport | 'custom' }

const IS_MOBILE = typeof window !== 'undefined' && window.innerWidth < 768
const VIDEO_FORMATS = {
  default: { w: 900,  h: 1300, label: 'Défaut',  ratio: '9:13' },
  reel:    { w: 1080, h: 1920, label: 'Reel',    ratio: '9:16' },
  square:  { w: 1080, h: 1080, label: 'Carré',   ratio: '1:1'  },
} as const
type VideoFormat = keyof typeof VIDEO_FORMATS

// Couleurs proposées pour l'accent de la vidéo -- indépendant de la couleur de
// bordure du profil (déjà passée en `accent`), pour permettre un choix ponctuel
// sans aller changer un réglage de profil.
const ACCENT_PRESETS = ['#003DA6', '#E67E22', '#2E7D32', '#C0392B', '#7B1FA2', '#16A085', '#B8860B', '#E91E8C']

// Réutilise les derniers réglages choisis (format/thème/codec) d'un export à
// l'autre -- exporter plusieurs cartes à la suite repartait sinon à chaque
// fois des valeurs par défaut. Pas la couleur d'accent : elle reste liée à la
// carte du moment (valeur par défaut = sa propre couleur de bordure).
const PREFS_KEY = 'memorabilius:video-export-prefs'
type VideoPrefs = { vfmt: VideoFormat; theme: 'dark' | 'light'; codec: 'webm' | 'mp4' }
function loadPrefs(): Partial<VideoPrefs> {
  if (typeof window === 'undefined') return {}
  try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') } catch { return {} }
}
function savePrefs(prefs: VideoPrefs) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)) } catch {}
}

// Mémorise la dernière couleur d'accent choisie, par carte (clé = son image
// recto, déjà utilisée comme identifiant stable ailleurs dans ce fichier) --
// utile pour réexporter plus tard la même carte avec le même réglage, sans
// affecter la couleur par défaut des autres cartes (qui reste leur couleur de
// bordure de profil). Capé à 60 entrées pour ne pas grossir indéfiniment.
const ACCENT_MEMORY_KEY = 'memorabilius:video-export-accents'
function loadCardAccent(cardKey: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    const map = JSON.parse(localStorage.getItem(ACCENT_MEMORY_KEY) || '{}')
    return map[cardKey] ?? null
  } catch { return null }
}
function saveCardAccent(cardKey: string, color: string) {
  try {
    const map = JSON.parse(localStorage.getItem(ACCENT_MEMORY_KEY) || '{}')
    map[cardKey] = color
    const keys = Object.keys(map)
    if (keys.length > 60) delete map[keys[0]]
    localStorage.setItem(ACCENT_MEMORY_KEY, JSON.stringify(map))
  } catch {}
}


function truncate(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (!text || ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1)
  return t + '…'
}

// Reduit la taille de police par pas de 1px jusqu'a ce que le texte tienne
// dans maxW (ou que minSize soit atteint) -- avant, le nom du joueur gardait
// toujours sa taille de base et se faisait tronquer avec "…" des qu'il etait
// un peu long, illisible pour rien alors qu'il aurait tenu en entier a une
// taille legerement plus petite. Appele dans le bloc pre-rendu/cache du
// panneau (pas par frame), aucun cout de perf. truncate() reste en tout
// dernier recours si meme minSize ne suffit pas.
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

export default function CardVideoExport({ card, accent: accentProp, onClose, ownerId }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [recording, setRecording] = useState(false)
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState(false)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [recordError, setRecordError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [sharing, setSharing] = useState(false)
  // Partage direct dispo uniquement web/PWA (l'app native partage déjà via le
  // bouton Télécharger) et si le navigateur supporte le partage de fichiers.
  const [canShareFiles, setCanShareFiles] = useState(false)
  useEffect(() => {
    setCanShareFiles(!Capacitor.isNativePlatform() && typeof navigator !== 'undefined' && !!navigator.share)
  }, [])
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadPrefs().theme ?? 'dark')
  const [codec, setCodec] = useState<'webm' | 'mp4'>(() => loadPrefs().codec ?? 'webm')
  const [outExt, setOutExt] = useState<'webm' | 'mp4' | null>(null)   // format réellement produit (MP4 en rendu image par image, sinon celui choisi)
  const [vfmt, setVfmt] = useState<VideoFormat>(() => loadPrefs().vfmt ?? 'default')
  // Couleur d'accent de la video, choisissable independamment de la couleur de
  // bordure du profil (accentProp) qui ne sert que de valeur par defaut --
  // sauf si cette carte precise a deja ete exportee avec une autre couleur,
  // auquel cas on repart de ce dernier choix.
  const [accent, setAccentState] = useState(() => loadCardAccent(card.f) ?? accentProp)
  const setAccent = (color: string) => { setAccentState(color); saveCardAccent(card.f, color) }

  // Themes "equipe" (fond couleur pleine + logo, voir drawFrame) : equipes
  // sportives favorites du proprietaire de la carte + equipes app (ex.
  // Federation de la Carte) dont il est membre. Charges une seule fois --
  // ownerId ne change jamais pour un export donne.
  const [teamThemes, setTeamThemes] = useState<TeamTheme[]>([])
  const [teamTheme, setTeamThemeState] = useState<TeamTheme | null>(null)
  const [teamSport, setTeamSport] = useState<Sport | 'custom' | null>(null)   // sport dont on affiche les équipes (choix en deux temps : sport puis équipe)
  const [teamLogoImg, setTeamLogoImg] = useState<{ key: string; img: HTMLImageElement } | null>(null)
  const pickColor = (c: string) => { setTeamThemeState(null); setAccent(c) }
  const pickTeamTheme = (th: TeamTheme) => { setTeamThemeState(th); setAccent(th.color) }

  useEffect(() => {
    // Toutes les equipes sportives connues (pas seulement les favorites du
    // proprietaire de la carte -- demande explicite : n'importe quelle
    // equipe doit pouvoir etre choisie, la selection n'a pas a refleter le
    // profil). Disponible immediatement, pas besoin d'ownerId pour cette
    // partie -- seules les equipes app (custom) restent scopees a l'owner.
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
      const customThemes: TeamTheme[] = []
      for (const row of (memberships || []) as any[]) {
        const tm = row.teams
        if (!tm?.avatar_url) continue
        customThemes.push({ key: `custom:${tm.id}`, label: tm.name, color: CUSTOM_TEAM_COLOR, logoUrl: `/api/proxy-image?url=${encodeURIComponent(tm.avatar_url)}`, group: 'custom' })
      }
      setTeamThemes(prev => [...prev, ...customThemes])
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
  const { t, lang } = useLang()
  const fmtLabel = (key: VideoFormat) =>
    key === 'default' ? t('video_format_default') : key === 'square' ? t('video_format_square') : VIDEO_FORMATS[key].label

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768
  const DURATION = 6000
  const FPS = isMobile ? 30 : 60
  // Le rendu par frame (dégradés, shadowBlur, reflet) est du travail CPU pur sur canvas 2D,
  // pas accéléré GPU sur la plupart des mobiles — à pleine résolution (jusqu'à 1080x1920) ça
  // ne tient pas le budget de 33ms/frame et produit une vidéo saccadée (frames dupliquées par
  // captureStream pendant que le dessin traîne). Réduire la résolution interne sur mobile
  // réduit le coût de la plupart des opérations proportionnellement à la surface.
  const MOBILE_RES_SCALE = 0.62
  const scaledDims = (fmt: VideoFormat) => {
    const { w, h } = VIDEO_FORMATS[fmt]
    if (!isMobile) return { w, h }
    return { w: Math.round(w * MOBILE_RES_SCALE), h: Math.round(h * MOBILE_RES_SCALE) }
  }
  const themeRef = useRef(theme)
  const vfmtRef = useRef(vfmt)
  themeRef.current = theme
  vfmtRef.current = vfmt

  useEffect(() => { savePrefs({ vfmt, theme, codec }) }, [vfmt, theme, codec])

  const previewImgs = useRef<{ f?: HTMLImageElement; b?: HTMLImageElement }>({})
  const logoImgs = useRef<{ dark?: HTMLImageElement; light?: HTMLImageElement }>({})
  const bgCache = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null)
  // Zone infos (badges, nom, variation, équipe, logo) + ombre de carte : rien
  // dedans ne dépend de `p` (progression d'animation) sauf la ligne accent en
  // pointillé -- tout le reste était pourtant redessiné (dégradés, shadowBlur,
  // texte) à chaque frame en pure perte. Pré-rendu une fois par export/thème/
  // format, puis simplement collé (drawImage) à chaque frame.
  const infoCache = useRef<{ key: string; canvas: HTMLCanvasElement; top: number } | null>(null)

  useEffect(() => {
    const load = (src: string) => new Promise<HTMLImageElement>(r => {
      const i = new Image(); i.onload = () => r(i); i.onerror = () => r(i); i.src = src
    })
    Promise.all([load('/memorabilius-logo-white.png'), load('/memorabilius-logo.png'), loadSurfquest()]).then(([dark, light]) => {
      logoImgs.current = { dark, light }
    })
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const { w, h } = scaledDims(vfmt)
    canvas.width = w; canvas.height = h
    if (recording) return
    let cancelled = false
    const paint = (fImg: HTMLImageElement, bImg: HTMLImageElement) => {
      if (cancelled) return
      const ctx = canvas.getContext('2d')!
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
      drawFrame(ctx, fImg, bImg, 0.1)
    }
    const cached = previewImgs.current
    if (cached.f && cached.b) { paint(cached.f, cached.b) }
    else {
      Promise.all([loadBest(card.fHd, card.f), loadBest(card.b ? card.bHd : card.fHd, card.b || card.f)]).then(([f, b]) => {
        previewImgs.current = { f, b }
        paint(f, b)
      })
    }
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vfmt, theme, recording, accent, teamTheme, teamLogoImg])

  // Un <img crossOrigin="anonymous"> direct echoue en pratique aussi bien vers
  // notre propre Supabase Storage (bloque cote CDN) que vers un hebergeur
  // externe (cartes importees via CSV, aucune garantie CORS) -- constate :
  // export video totalement noir pour les cartes CSV. /api/proxy-image (deja
  // utilise ici pour les logos d'equipe) recharge l'image cote serveur et la
  // resert depuis notre propre domaine, donc plus de probleme CORS cote
  // client, et son timeout serveur garantit une reponse nette au lieu d'un
  // chargement qui ne se termine jamais.
  const loadImage = (src: string): Promise<HTMLImageElement> =>
    new Promise(resolve => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => resolve(img)
      img.src = src.startsWith('/') ? src : `/api/proxy-image?url=${encodeURIComponent(src)}`
    })

  // La photo HD quand elle existe, sinon (ou si elle ne charge pas) la version normale
  const loadBest = async (hd: string | undefined, std: string) => {
    if (hd) { const img = await loadImage(hd); if (img.naturalWidth) return img }
    return loadImage(std)
  }

  const drawFrame = (ctx: CanvasRenderingContext2D, frontImg: HTMLImageElement, backImg: HTMLImageElement, p: number, holdT = 0) => {
    const W = ctx.canvas.width
    const H = ctx.canvas.height
    const isDark = themeRef.current === 'dark'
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

    // ── Fond statique mis en cache ────────────────────────────────────────────
    const activeTeamLogo = teamTheme && teamLogoImg?.key === teamTheme.key ? teamLogoImg.img : null
    const bgKey = `${W}x${H}-${isDark}-${accent}-${teamTheme?.key ?? 'none'}-${!!activeTeamLogo}`
    if (!bgCache.current || bgCache.current.key !== bgKey) {
      const oc = document.createElement('canvas')
      oc.width = W; oc.height = H
      const octx = oc.getContext('2d')!

      // Grain subtil -- un dégradé/aplat plat pouvait faire "généré numériquement",
      // un léger bruit (quelques % d'opacité, imperceptible individuellement)
      // donne un rendu plus proche d'un print premium. Tuile 96×96 générée une
      // fois puis répétée -- coût négligeable vu que tout ceci est déjà en cache.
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
        const grainPattern = octx.createPattern(noise, 'repeat')
        if (grainPattern) { octx.fillStyle = grainPattern; octx.fillRect(0, 0, W, H) }
      }

      if (teamTheme) {
        // ── Thème équipe ── (reference exacte fournie : logo COMPLET et
        // RECONNAISSABLE, pas un fragment flouté a l'extreme -- l'ancienne
        // version zoomait beaucoup trop et floutait tout au point de rendre
        // le logo illisible) : fond couleur equipe, logo entier cale vers le
        // haut du cadre avec une vraie LUEUR coloree sur ses contours (pas un
        // flou applique a toute l'image), grain, vignette legere. Toute la
        // composition (fond + logo) est legerement pivotee. Peint sur un
        // canvas surdimensionne (1.5x) puis pivote/recadre pour ne jamais
        // laisser de coin vide.
        const OVER = 1.5
        const ow = Math.ceil(W * OVER), oh = Math.ceil(H * OVER)
        const over = document.createElement('canvas')
        over.width = ow; over.height = oh
        const octxOver = over.getContext('2d')!

        octxOver.fillStyle = accent
        octxOver.fillRect(0, 0, ow, oh)

        // Angle fixe et toujours net (12deg), meme sens pour toutes les
        // equipes -- un choix de direction coherent plutot qu'un hash qui
        // pouvait retomber preseque a 0 ou changer de sens de façon
        // imprevisible d'une equipe a l'autre.
        const compositionAngle = 12

        if (activeTeamLogo && activeTeamLogo.naturalWidth > 0) {
          // Dimensionne le logo pour COUVRIR ENTIEREMENT le canvas
          // surdimensionne (comme background-size:cover en CSS), quel que
          // soit son ratio propre ou celui du format (Portrait/Carre/Reel) --
          // remplace les fractions fixes precedentes qui donnaient un
          // resultat different et casse selon le format.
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
          octxOver.shadowBlur = W * 0.06
          octxOver.filter = `blur(${Math.round(W * 0.02)}px)`
          octxOver.globalAlpha = 0.95
          octxOver.drawImage(activeTeamLogo, offsetX - logoW / 2, offsetY - logoH / 2, logoW, logoH)
          octxOver.drawImage(activeTeamLogo, offsetX - logoW / 2, offsetY - logoH / 2, logoW, logoH)
          octxOver.restore()
        }

        // Vignette legere seulement.
        const vignette = octxOver.createRadialGradient(ow / 2, oh * 0.42, ow * 0.3, ow / 2, oh * 0.42, ow * 0.8)
        vignette.addColorStop(0, 'rgba(0,0,0,0)')
        vignette.addColorStop(1, 'rgba(0,0,0,0.28)')
        octxOver.fillStyle = vignette; octxOver.fillRect(0, 0, ow, oh)

        // Rotation de l'ensemble (fond + logo), pas juste le logo.
        octx.save()
        octx.translate(W / 2, H / 2)
        octx.rotate(compositionAngle * Math.PI / 180)
        octx.drawImage(over, -ow / 2, -oh / 2)
        octx.restore()

        paintGrain(14)

        // Transition douce vers la zone infos, même intention que le fond par défaut.
        const bgGrad = octx.createLinearGradient(0, 0, 0, H)
        bgGrad.addColorStop(0, 'rgba(0,0,0,0)'); bgGrad.addColorStop(1, 'rgba(0,0,0,0.22)')
        octx.fillStyle = bgGrad; octx.fillRect(0, 0, W, H)
      } else if (isDark) {
        // ── Fond DA ── marine -> bleu electrique en diagonale (da.css, meme
        // degrade que la banniere d'accueil et le fond du site en mode
        // sombre), a la place de l'aplat neutre -- + halo accent et grain
        // conserves par-dessus pour la profondeur.
        const daGrad = octx.createLinearGradient(0, 0, W * 0.75, H)
        daGrad.addColorStop(0, '#050912'); daGrad.addColorStop(0.5, '#08153b'); daGrad.addColorStop(1, '#003da6')
        octx.fillStyle = daGrad; octx.fillRect(0, 0, W, H)

        const aspect = H / W
        const haloT = Math.min(1, Math.max(0, (aspect - 1) / 0.6))
        const haloX = W * (0.62 + 0.20 * haloT)
        const haloY = H * (0.10 - 0.04 * haloT)
        const halo = octx.createRadialGradient(haloX, haloY, 0, haloX, haloY, W * 1.3)
        halo.addColorStop(0, `rgba(${ar},${ag},${ab},0.22)`)
        halo.addColorStop(0.5, `rgba(${ar},${ag},${ab},0.05)`)
        halo.addColorStop(1, 'rgba(0,0,0,0)')
        octx.fillStyle = halo; octx.fillRect(0, 0, W, H)

        const bgGrad2 = octx.createLinearGradient(0, 0, 0, H)
        bgGrad2.addColorStop(0, 'rgba(0,0,0,0)'); bgGrad2.addColorStop(1, 'rgba(0,0,0,0.3)')
        octx.fillStyle = bgGrad2; octx.fillRect(0, 0, W, H)

        paintGrain(10)
      } else {
        octx.fillStyle = bgBase; octx.fillRect(0, 0, W, H)

        // Un seul halo doux, couleur accent -- fond épuré façon page produit, au
        // lieu de deux halos de teintes concurrentes + vignette qui chargeaient
        // visuellement la composition. Position adaptée au format : un halo calé
        // dans le coin haut-droit (pensé pour les formats hauts 9:13/9:16) cadrait
        // mal le carré 1:1, beaucoup moins haut -- se rapproche du centre-haut
        // quand le cadre s'aplatit.
        const aspect = H / W
        const haloT = Math.min(1, Math.max(0, (aspect - 1) / 0.6)) // 0 = carré, 1 = format haut
        const haloX = W * (0.62 + 0.20 * haloT)
        const haloY = H * (0.10 - 0.04 * haloT)
        const halo = octx.createRadialGradient(haloX, haloY, 0, haloX, haloY, W * 1.3)
        halo.addColorStop(0, `rgba(${ar},${ag},${ab},${isDark ? 0.26 : 0.13})`)
        halo.addColorStop(0.5, `rgba(${ar},${ag},${ab},${isDark ? 0.06 : 0.04})`)
        halo.addColorStop(1, 'rgba(0,0,0,0)')
        octx.fillStyle = halo; octx.fillRect(0, 0, W, H)

        // Dégradé vertical vers le bas -- transition douce vers la zone infos
        const bgGrad = octx.createLinearGradient(0, 0, 0, H)
        bgGrad.addColorStop(0, 'rgba(0,0,0,0)'); bgGrad.addColorStop(1, bgBot + '80')
        octx.fillStyle = bgGrad; octx.fillRect(0, 0, W, H)

        paintGrain(isDark ? 10 : 14)
      }

      bgCache.current = { key: bgKey, canvas: oc }
    }
    ctx.drawImage(bgCache.current.canvas, 0, 0)

    // ── Zone de sécurité format Reel (9:16) ── les Reels/Stories s'affichent
    // sous l'UI native de l'appli (barre de progression, boutons de réaction)
    // qui recouvre le haut et le bas de l'écran -- une marge purement calquée
    // sur le format Défaut (moins extrême, 9:13) plaçait logo/panneau trop
    // près des bords sur ce format précis. Marge additionnelle seulement pour
    // les formats très hauts (aspect > 1.6, en pratique : Reel uniquement).
    const aspect0     = H / W
    const isReelish   = aspect0 > 1.6
    const safeTopExtra    = isReelish ? H * 0.035 : 0
    const safeBottomExtra = isReelish ? H * 0.045 : 0

    // ── Logo Memorabilius (watermark) ── en haut du cadre par défaut, léger
    // souffle (échelle) au même rythme que le zoom/rebond de la carte. Sur le
    // thème équipe, déplacé en bas centré sous le panneau infos (voir plus
    // bas dans cette fonction) -- comme sur la référence -- donc pas dessiné
    // ici dans ce cas.
    const logoPulse = 1 + 0.035 * Math.sin(p * Math.PI * 2)
    if (teamTheme) {
      // dessiné plus bas, en bas centré
    } else if (logoImg && logoImg.naturalWidth > 0) {
      const logoW = W * 0.24 * logoPulse
      const logoH = logoW * (logoImg.naturalHeight / logoImg.naturalWidth)
      const lx = W * 0.055, ly = H * 0.032 + safeTopExtra
      ctx.save()
      ctx.globalAlpha = isDark ? 0.62 : 0.75
      ctx.translate(lx, ly)
      ctx.drawImage(logoImg, 0, 0, logoW, logoH)
      ctx.restore()
    } else {
      ctx.save()
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillStyle = isDark ? `rgba(${ar},${ag},${ab},0.7)` : `rgba(${ar},${ag},${ab},0.8)`
      ctx.font = `700 ${Math.round(W * 0.03 * logoPulse)}px Inter, sans-serif`
      ctx.fillText('memorabilius.fr', W * 0.055, H * 0.032 + safeTopExtra)
      ctx.restore()
    }

    // ── Layout ────────────────────────────────────────────────────────────────
    // Hauteur du panneau infos calculée depuis le VRAI contenu de cette carte,
    // pas depuis une fraction fixe du format -- l'ancienne heuristique par
    // aspect ratio (0.19 a 0.27 * H) ne suffisait plus des que tous les champs
    // optionnels sont presents en meme temps (equipe + nom + variation + annee/
    // marque/collection sur une carte avec badges), le bas du texte se
    // retrouvait coupe par le clip arrondi du panneau. Mesure en 2 passes :
    // un premier gabarit (meme formule qu'avant) sert a estimer les marges
    // proportionnelles au panneau, puis le panneau est agrandi si le contenu
    // reel depasse ce gabarit.
    const infoHT = Math.min(1, Math.max(0, (1.5 - aspect0) / 0.5))
    // Marge basse -- le panneau flotte, ne touche pas le bord. Agrandie sur le
    // thème équipe pour laisser la place au logo Memorabilius en bas centré,
    // sous le panneau plutôt qu'en haut à gauche (voir plus bas et plus haut).
    const PB = H * (teamTheme ? 0.075 : 0.022) + safeBottomExtra
    // Panneau resserre (DA) : la carte doit dominer visuellement l'export --
    // paddings et tailles de police du panneau reduits par rapport a l'ancienne
    // version (0.14/0.09/0.24 -> 0.10/0.07/0.19), et le ratio carte/panneau
    // augmente en consequence plus bas (CARD_MAX_W/H).
    const measureContentH = (guessPanelH: number) => {
      let h = guessPanelH * 0.10 // topPad, meme formule que ty de depart plus bas
      if (card.rc || card.auto || card.num || card.patch) {
        h += Math.round(W * 0.036) + Math.round(guessPanelH * 0.06)
      }
      if (card.t) h += Math.round(W * 0.019) * 1.6
      h += Math.round(W * 0.047) * 1.15
      if (card.v) h += Math.round(W * 0.026) * 1.3
      const meta2 = [card.y, [card.br, card.s].filter(Boolean).join(' ')].filter(Boolean).join(' · ')
      if (meta2) h += Math.round(W * 0.019) * 1.4
      return h + guessPanelH * 0.10 // bottomPad, marge de securite symetrique
    }
    const guessPanelH = Math.round(H * (0.19 + 0.07 * infoHT)) - PB
    const INFO_H = Math.round(Math.max(H * (0.19 + 0.07 * infoHT), measureContentH(guessPanelH) + PB))
    const CARD_ZONE_H = H - INFO_H
    const CARD_MAX_W  = W * 0.86
    const CARD_MAX_H  = CARD_ZONE_H * 0.92
    // Ratio hauteur/largeur -- inversé pour une carte à l'horizontale (plus large que
    // haute). Jusqu'ici toujours calculé en portrait quelle que soit l'orientation
    // réelle de la carte, ce qui écrasait/rétrécissait les cartes horizontales dans
    // leur cadre au lieu de les afficher pleine largeur (signalé : "mauvais format").
    const CARD_RATIO  = card.is_horizontal ? 2.5 / 3.5 : 3.5 / 2.5
    const BASE_W = Math.min(CARD_MAX_W, CARD_MAX_H / CARD_RATIO)
    const BASE_H = BASE_W * CARD_RATIO
    const CARD_CY = CARD_ZONE_H / 2

    // ── Animation de la carte ─────────────────────────────────────────────────
    const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
    const seg = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)))
    let rot: number
    if (p < 0.32)      rot = 0
    else if (p < 0.48) rot = Math.PI * easeInOut(seg(p, 0.32, 0.48))
    else if (p < 0.70) rot = Math.PI
    else if (p < 0.84) rot = Math.PI + Math.PI * easeInOut(seg(p, 0.70, 0.84))
    else               rot = 0

    const scaleX   = Math.cos(rot)
    const absScale = Math.abs(scaleX)
    const showBack = scaleX < 0
    const face     = showBack ? backImg : frontImg
    const bob      = Math.sin(p * Math.PI * 2) * H * 0.006
    const zoom     = 1 + 0.03 * Math.sin(p * Math.PI * 2)
    // ── Entrée en fondu/zoom — la carte apparaissait déjà en place dès la 1ère
    // frame, maintenant un léger zoom-in + fondu sur les ~350 premières ms.
    const introT     = Math.min(1, p / 0.06)
    const introEase  = easeInOut(introT)
    const introScale = 0.85 + 0.15 * introEase
    const introAlpha = introEase
    const cardW    = BASE_W * absScale * zoom * introScale
    const cardH    = BASE_H * zoom * introScale
    const cardCY   = CARD_CY + bob
    const cardX    = W / 2 - cardW / 2
    const cardTop  = cardCY - cardH / 2
    // ── Spotlight animé — suit la carte pendant le flip ───────────────────────
    const pulse  = 1 + 0.08 * Math.sin(p * Math.PI * 3)
    const spotR  = BASE_W * 1.15 * pulse
    const spotX  = W / 2 + Math.sin(rot) * BASE_W * 0.18
    const spotA0 = isDark ? 0.24 : 0.13
    const spot   = ctx.createRadialGradient(spotX, CARD_CY, 0, spotX, CARD_CY, spotR)
    spot.addColorStop(0, `rgba(${ar},${ag},${ab},${spotA0})`)
    spot.addColorStop(0.45, `rgba(${ar},${ag},${ab},${spotA0 * 0.25})`)
    spot.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = spot
    ctx.fillRect(spotX - spotR, CARD_CY - spotR, spotR * 2, spotR * 2)

    // ── Sortie vers un vrai écran de fin ── jusqu'ici la vidéo se contentait de
    // geler sur sa dernière frame pendant le palier (HOLD) avec juste un petit
    // pop de logo + CTA text superposés dessus. Maintenant carte et panneau
    // s'estompent progressivement et laissent place à un écran dédié (logo +
    // accroche), au lieu de rester figés à l'écran jusqu'à la coupe.
    const endFadeOut = holdT > 0 ? easeInOut(Math.min(1, Math.max(0, (holdT - 0.45) / 0.4))) : 0
    const endFadeIn  = holdT > 0 ? easeInOut(Math.min(1, Math.max(0, (holdT - 0.55) / 0.35))) : 0

    if (cardW > 2) {
      ctx.globalAlpha = introAlpha * (1 - endFadeOut)

      // Ni reflet au sol ni ombre portée sous la carte -- toutes les deux ont
      // produit un rendu peu flatteur (rectangle plein visible) : le reflet avait
      // un vrai bug (dégradé de fondu qui s'arrêtait sur une couleur opaque sans
      // jamais retomber à transparent), et l'ombre (deux tentatives, shadowBlur
      // recalculé chaque frame puis sprite pré-rendu redimensionné) n'a pas
      // convaincu non plus une fois corrigée. La carte flotte simplement sur le
      // fond, sans effet d'ancrage dédié.

      // ── Image de la carte ─────────────────────────────────────────────────
      ctx.drawImage(face, cardX, cardTop, cardW, cardH)

      // ── Gloss blanc diagonal — détail fin, sauté sur mobile (perf) ────────
      ctx.save()
      ctx.beginPath(); ctx.rect(cardX, cardTop, cardW, cardH); ctx.clip()
      if (!IS_MOBILE) {
        const sweep  = ((p * 1.6) % 1) * 2 - 0.5
        const sw0    = cardX + sweep * cardW - cardW * 0.30
        const sw1    = cardX + sweep * cardW + cardW * 0.30
        const sweepA = 0.20 * absScale
        const gloss = ctx.createLinearGradient(sw0, cardTop, sw1, cardTop + cardH)
        gloss.addColorStop(0,   'rgba(255,255,255,0)')
        gloss.addColorStop(0.5, `rgba(255,255,255,${sweepA})`)
        gloss.addColorStop(1,   'rgba(255,255,255,0)')
        ctx.fillStyle = gloss
        ctx.fillRect(cardX, cardTop, cardW, cardH)
      }

      // Le rim light (glow accent plaqué sur les bords de la carte) a été
      // retiré : teinté directement sur les pixels de la carte, il en
      // dénaturait les couleurs réelles -- signalé comme gênant. Le spotlight
      // derrière la carte (plus bas, dessiné avant l'image) reste le seul
      // effet de lumière colorée, et ne touche jamais l'image elle-même.

      // ── Highlight du bord supérieur (lumière zénithale) ───────────────────
      const topH = ctx.createLinearGradient(0, cardTop, 0, cardTop + cardH * 0.13)
      topH.addColorStop(0, `rgba(255,255,255,${0.16 * absScale})`)
      topH.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = topH; ctx.fillRect(cardX, cardTop, cardW, cardH * 0.13)

      ctx.restore() // fin du clip gloss

      // ── Liseré lumineux (bord de la carte) ── épaisseur minimum en px absolus
      // (pas seulement proportionnelle à W) : sur les formats haute résolution
      // (Reel/Carré, 1080px) un trait purement proportionnel au format Défaut
      // (900px) paraissait plus fin à l'écran une fois affiché à taille réelle.
      ctx.lineWidth = Math.max(2, W * 0.0028)
      ctx.strokeStyle = `rgba(255,255,255,${0.16 + 0.24 * (1 - absScale)})`
      ctx.strokeRect(cardX, cardTop, cardW, cardH)

      // ── Éclat de tranche avec aberration chromatique — sauté sur mobile (perf) ──
      if (absScale < 0.28 && !IS_MOBILE) {
        const glint   = 1 - absScale / 0.28
        const edgeX   = W / 2
        const glintW  = Math.max(8, cardW * 2 + 16)
        const gg = ctx.createLinearGradient(edgeX - glintW / 2, 0, edgeX + glintW / 2, 0)
        gg.addColorStop(0,    'rgba(255,255,255,0)')
        // Frange chromatique RGB autour de l'éclat central
        gg.addColorStop(0.35, `rgba(${ar},${Math.min(255, ag + 40)},255,${0.30 * glint})`)
        gg.addColorStop(0.48, `rgba(255,255,255,${0.70 * glint})`)
        gg.addColorStop(0.52, `rgba(255,255,255,${0.70 * glint})`)
        gg.addColorStop(0.65, `rgba(255,${Math.min(255, ag + 40)},${ab},${0.30 * glint})`)
        gg.addColorStop(1,    'rgba(255,255,255,0)')
        ctx.fillStyle = gg
        ctx.fillRect(edgeX - glintW / 2, cardTop, glintW, cardH)
      }
      ctx.globalAlpha = 1
    }

    // ── Panneau infos flottant ── carte arrondie avec marge autour (pas une bande
    // collée aux bords) + ombre portée, façon widget iOS. Contenu (fond, badges,
    // nom, variation, équipe, meta, logo) pré-rendu une fois par export/thème/
    // format/couleur -- rien dedans ne dépend de `p`, ce serait sinon refait
    // identique à chaque frame (dégradés, shadowBlur des badges, plusieurs
    // fillText avec changement de police) en pure perte.
    const PM = W * 0.045          // marge horizontale du panneau
    const panelW = W - PM * 2
    // DA : panneau a angles droits + double filet (signature du site, voir
    // .section-title dans da.css) sur le fond marine/bleu par defaut -- garde
    // les coins arrondis sur le theme equipe (plein-cadre couleur, deja un
    // traitement distinct) et en mode clair (DA non definie pour ce cas).
    // Toujours le panneau arrondi (style historique de l'export, voulu par
    // l'utilisateur) -- voir CardPhotoExport.tsx pour le detail : la variante
    // "carree + double filet" (nouvelle DA du site) desactivee ici aussi.
    const daSquare = false
    const panelRadius = Math.round(W * 0.055)
    const panelTop = H - INFO_H
    const panelH = (H - PB) - panelTop
    const infoCacheKey = `${W}x${H}-${isDark}-${accent}`
    if (!infoCache.current || infoCache.current.key !== infoCacheKey) {
      const ic = document.createElement('canvas')
      ic.width = Math.ceil(panelW)
      ic.height = Math.ceil(panelH)
      const ictx = ic.getContext('2d')!

      ictx.save()
      ictx.beginPath(); ictx.roundRect(0, 0, panelW, panelH, panelRadius); ictx.clip()
      ictx.fillStyle = infoBg
      ictx.fillRect(0, 0, panelW, panelH)
      ictx.restore()

      if (daSquare) {
        // Double filet : deux traits fins avec un ecart entre les deux, comme
        // le cadre des titres de section sur le site.
        const inset1 = W * 0.006, inset2 = W * 0.013
        ictx.lineWidth = Math.max(1.5, W * 0.0022)
        ictx.strokeStyle = daLineColor
        ictx.strokeRect(inset1, inset1, panelW - inset1 * 2, panelH - inset1 * 2)
        ictx.strokeRect(inset2, inset2, panelW - inset2 * 2, panelH - inset2 * 2)
      }

      ictx.save()
      ictx.beginPath(); ictx.roundRect(0, 0, panelW, panelH, panelRadius); ictx.clip()

      ictx.textAlign = 'center'; ictx.textBaseline = 'top'
      const tx = panelW / 2

      // ── Badges ── pastilles isolees (style historique de l'export, voulu
      // par l'utilisateur) -- PAS le bandeau continu de la nouvelle DA du
      // site (AtoutsStrip.tsx), qui s'etait glisse ici par erreur.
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

      // Tout le bloc est mis a l'echelle pour remplir la hauteur du panneau
      // (1x a 1.6x, jamais reduit) -- voir CardPhotoExport.tsx pour le detail.
      const nameMaxWPre = panelW * 0.92
      const nameFontPre = (s: number) => `400 ${s}px Surfquest, Inter, sans-serif`
      const meta2 = [card.y, [card.br, card.s].filter(Boolean).join(' ')].filter(Boolean).join(' · ')

      const badgeH0 = Math.round(W * 0.040)
      const teamFs0 = Math.round(W * 0.019)
      const nameFsMax0 = Math.round(W * 0.047)
      const nameFsMin0 = Math.round(W * 0.028)
      const varFs0 = Math.round(W * 0.026)
      const metaFs0 = Math.round(W * 0.019)
      const nameFs0 = fitFontSize(ictx, card.n.toUpperCase(), nameMaxWPre, nameFontPre, nameFsMax0, nameFsMin0)
      const baseContentH =
        (tags.length > 0 ? badgeH0 + Math.round(panelH * 0.06) : 0) +
        (card.t ? teamFs0 * 1.6 : 0) +
        nameFs0 * 1.15 +
        (card.v ? varFs0 * 1.3 : 0) +
        (meta2 ? metaFs0 : 0)
      const availableH = panelH * 0.86
      const scale = Math.min(1.6, Math.max(1, availableH / Math.max(1, baseContentH)))

      const badgeFs  = Math.round(W * 0.024 * scale)
      const badgeH   = Math.round(badgeH0 * scale)
      const badgePad = Math.round(W * 0.022 * scale)
      const badgeR   = badgeH / 2
      const teamFs = Math.round(teamFs0 * scale)
      const varFs = Math.round(varFs0 * scale)
      const metaFs = Math.round(metaFs0 * scale)
      const nameFs = fitFontSize(ictx, card.n.toUpperCase(), nameMaxWPre, nameFontPre, Math.round(nameFsMax0 * scale), Math.round(nameFsMin0 * scale))

      const contentH =
        (tags.length > 0 ? badgeH + Math.round(panelH * 0.06) : 0) +
        (card.t ? teamFs * 1.6 : 0) +
        nameFs * 1.15 +
        (card.v ? varFs * 1.3 : 0) +
        (meta2 ? metaFs : 0)
      let ty = Math.max(panelH * 0.06, (panelH - contentH) / 2)

      if (tags.length > 0) {
        ictx.font = `800 ${badgeFs}px Inter, sans-serif`
        const widths = tags.map(tg => ictx.measureText(tg.label).width + badgePad * 2)
        const gap = Math.round(W * 0.012)
        const totalW = widths.reduce((a, b) => a + b, 0) + gap * (tags.length - 1)
        let bx = tx - totalW / 2

        tags.forEach((tag, i) => {
          const bw = widths[i]
          const bcy = ty + badgeH / 2

          ictx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'
          ictx.beginPath(); ictx.roundRect(bx, ty, bw, badgeH, badgeR); ictx.fill()
          ictx.strokeStyle = `${tag.color}55`
          ictx.lineWidth = 1
          ictx.stroke()

          ictx.fillStyle = tag.color
          ictx.textBaseline = 'middle'
          ictx.fillText(tag.label, bx + bw / 2, bcy + 0.5)
          ictx.textBaseline = 'top'
          bx += bw + gap
        })
        ty += badgeH + Math.round(panelH * 0.06)
      }

      // ── Équipe en eyebrow ── déplacé entre les badges et le nom du joueur
      // (au lieu d'ouvrir la section, tout en haut) : le nom reste le premier
      // élément de plus haute hiérarchie visuelle, l'équipe l'introduit juste
      // avant sans passer devant les badges.
      if (card.t) {
        ictx.fillStyle = readableAccent(accent, isDark)
        ictx.font = `800 ${teamFs}px Inter, sans-serif`
        ictx.fillText(truncate(ictx, card.t.toUpperCase(), panelW * 0.85), tx, ty)
        ty += teamFs * 1.6
      }

      // ── Nom du joueur ── police Surfquest (DA, gros titres du site) +
      // capitales, comme h1/.mb-hero-title dans da.css -- repli silencieux
      // sur Inter si la police n'a pas eu le temps de charger.
      ictx.fillStyle = textMain
      ictx.font = nameFontPre(nameFs)
      ictx.fillText(truncate(ictx, card.n.toUpperCase(), nameMaxWPre), tx, ty)
      ty += nameFs * 1.15

      // ── Variation ─────────────────────────────────────────────────────────────
      if (card.v) {
        ictx.fillStyle = readableAccent(accent, isDark)
        ictx.font = `600 italic ${varFs}px Inter, sans-serif`
        ictx.fillText(truncate(ictx, card.v, panelW * 0.88), tx, ty)
        ty += varFs * 1.3
      }

      // ── Année · Marque · Collection ───────────────────────────────────────────
      if (meta2) {
        ictx.fillStyle = isDark ? 'rgba(255,255,255,0.32)' : 'rgba(0,0,0,0.32)'
        ictx.font = `400 ${metaFs}px Inter, sans-serif`
        ictx.fillText(truncate(ictx, meta2, panelW * 0.85), tx, ty)
      }

      ictx.restore()

      infoCache.current = { key: infoCacheKey, canvas: ic, top: panelTop }
    }

    // Entrée du panneau légèrement décalée après celle de la carte (qui finit
    // vers p=0.06) -- au lieu d'arriver d'un bloc en même temps, ça donne un
    // peu de rythme à l'ouverture (carte, puis badges/nom juste après).
    const panelIntroT = Math.min(1, Math.max(0, (p - 0.03) / 0.08))
    const panelIntroAlpha = easeInOut(panelIntroT) * (1 - endFadeOut)

    // Le rebond du panneau au moment du flip (squash vertical amorti) a été
    // retiré -- signalé comme pas agréable visuellement, revenu à un panneau
    // qui ne bouge plus une fois son entrée terminée.
    ctx.save()
    ctx.globalAlpha = panelIntroAlpha
    const panelY = panelTop + (1 - panelIntroAlpha) * H * 0.02
    if (teamTheme) {
      // Lueur couleur equipe tout autour du panneau (comme la reference),
      // plutot que le liseré fin en haut de l'ancienne version.
      ctx.shadowColor = accent
      ctx.shadowBlur = W * 0.05
      ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0
      ctx.drawImage(infoCache.current.canvas, PM, panelY)
      ctx.drawImage(infoCache.current.canvas, PM, panelY)
    } else {
      ctx.shadowColor = isDark ? 'rgba(0,0,0,0.4)' : 'rgba(60,50,30,0.18)'
      ctx.shadowBlur = W * 0.028
      ctx.shadowOffsetY = H * 0.006
      ctx.drawImage(infoCache.current.canvas, PM, panelY)
    }
    ctx.restore()

    // ── Logo Memorabilius, bas centré (thème équipe uniquement) ── comme sur
    // la référence : petit, sous le panneau, pas en haut à gauche.
    if (teamTheme && logoImg && logoImg.naturalWidth > 0) {
      const bLogoW = W * 0.20
      const bLogoH = bLogoW * (logoImg.naturalHeight / logoImg.naturalWidth)
      ctx.save()
      ctx.globalAlpha = panelIntroAlpha * 0.85
      ctx.drawImage(logoImg, W / 2 - bLogoW / 2, H - PB + (PB - bLogoH) / 2 - bLogoH * 0.1, bLogoW, bLogoH)
      ctx.restore()
    }

    // ── Écran de fin ── simple fondu du logo + accroche, superposés au fond
    // déjà en place, une fois carte et panneau estompés. Les versions
    // précédentes (fond assombri, halo pulsé, rebond du logo, séparateur)
    // ont été jugées pas belles / pas fluides -- revenu à quelque chose de
    // volontairement sobre : un seul fondu net, sans animation de plus.
    if (endFadeIn > 0 && logoImg && logoImg.naturalWidth > 0) {
      const cx = W / 2
      const cy = CARD_ZONE_H * 0.46
      const logoW = W * 0.30
      const logoH = logoW * (logoImg.naturalHeight / logoImg.naturalWidth)

      ctx.save()
      ctx.globalAlpha = endFadeIn
      ctx.drawImage(logoImg, cx - logoW / 2, cy - logoH / 2, logoW, logoH)

      ctx.textAlign = 'center'; ctx.textBaseline = 'top'
      ctx.fillStyle = accent
      ctx.font = `700 ${Math.round(W * 0.024)}px Inter, sans-serif`
      ctx.fillText(t('video_cta'), cx, cy + logoH / 2 + H * 0.028)
      ctx.restore()
    }
  }

  const startRecording = async () => {
    // Petit retour haptique au lancement (mobile uniquement, no-op ailleurs) --
    // cohérent avec le reste du design "app native" du composant.
    try { navigator.vibrate?.(15) } catch {}
    const canvas = canvasRef.current
    if (!canvas) return
    const { w, h } = scaledDims(vfmtRef.current)
    canvas.width = w; canvas.height = h

    setRecording(true); setProgress(0); setDone(false); setVideoUrl(null); setRecordError(null); setOutExt(null)
    const ctx = canvas.getContext('2d')!
    const [frontImg, backImg] = await Promise.all([loadBest(card.fHd, card.f), loadBest(card.b ? card.bHd : card.fHd, card.b || card.f)])

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    const mimeType =
      codec === 'mp4' && MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9'
      : 'video/webm'
    // 700ms ne laissait quasiment aucun temps réel à l'écran de fin (fondu de
    // sortie de la carte + apparition du logo se chevauchaient sur ~350-400ms
    // à peine avant la coupe) -- signalé comme brusque. Palier bien plus long
    // pour que chaque étape (carte qui s'estompe, logo qui rebondit, texte qui
    // suit) ait le temps de se voir, avec un vrai temps de pause à la fin.
    const HOLD = 2200
    const totalSecs = (DURATION + HOLD + 300) / 1000
    // Rendu image par image (WebCodecs, MP4) : toujours 60 images/s et pleine résolution, quel que soit l'appareil (il met seulement plus ou moins de temps à le fabriquer).
    // Repli sur l'ancien enregistrement en temps réel si le navigateur ne sait pas encoder.
    try {
      const full = VIDEO_FORMATS[vfmtRef.current]
      canvas.width = full.w; canvas.height = full.h
      const off = await encodeMp4({
        canvas, fps: 60, dur: totalSecs, bitrate: Math.min(Math.floor((14.9 * 8_000_000) / totalSecs / 1.5), Math.max(3_000_000, Math.round(full.w * full.h * 14))),   // même plafond de poids qu'avant (partage facile)
        draw: tt => {
          const elapsed = tt * 1000
          const p = Math.min(elapsed / DURATION, 1)
          const holdT = Math.min(1, Math.max(0, elapsed - DURATION) / 300)
          drawFrame(ctx, frontImg, backImg, p >= 1 ? 0.999 : p, holdT)
        },
        onProgress: (_m, r) => setProgress(Math.round(Math.min(r, 1) * 100)),
      })
      if (off && 'blob' in off) {
        setOutExt('mp4'); setVideoUrl(URL.createObjectURL(off.blob)); setDone(true); setRecording(false)
        return
      }
    } catch (e) { console.warn('[CardVideoExport] rendu image par image indisponible, repli sur l\'enregistrement en direct', e) }
    canvas.width = w; canvas.height = h
    const sizeCap = Math.floor((14.9 * 8_000_000) / totalSecs / 1.5)
    const pixels = w * h
    const qualityBitrate = Math.round(pixels * (isMobile ? 9 : 14))
    const stream = canvas.captureStream(FPS)
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: Math.min(sizeCap, Math.max(3_000_000, qualityBitrate)),
    })
    // Historique (voir commits 45b466e5/0809fbbf/7d147b6b, 30 aout) : un remplacement de
    // requestAnimationFrame par setTimeout (pour contourner rAF mis en pause quand l'app passe
    // en arrière-plan) avait cassé le dessin lui-même (vidéo figée sur sa 1ère image) et a été
    // révert le jour même. Une tentative ulterieure de suspendre l'enregistrement via
    // MediaRecorder.pause()/resume() a elle aussi échoué en pratique (échecs reproduits même
    // sans mise en arrière-plan visible) -- combo pause/resume + canvas.captureStream() visiblement
    // pas assez fiable sur ce pipeline. On revient donc à rAF seul, identique à la version qui a
    // fonctionné des mois, et on se contente de DETECTER un enregistrement rate (voir plus bas)
    // au lieu d'essayer de le faire reprendre.
    let recorderErrored = false
    recorder.onerror = (e: any) => {
      recorderErrored = true
      console.error('[CardVideoExport] MediaRecorder error', e?.error || e)
    }

    const chunks: Blob[] = []
    recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data) }
    const stopped = new Promise<void>(resolve => {
      recorder.onstop = () => {
        const totalBytes = chunks.reduce((sum, c) => sum + c.size, 0)
        // Un enregistrement qui n'a capté aucune frame (ex: app passee en arriere-plan) produit
        // un blob quasi vide -- seuil bas (2 Ko) pour ne rejeter que ce cas-la, pas une video
        // reelle mais fortement compressee (contenu peu changeant peut legitimement descendre
        // a quelques Ko/s selon l'encodeur).
        if (totalBytes < 2_000 || recorderErrored) {
          setRecording(false)
          setRecordError(t('video_record_error'))
          resolve(); return
        }
        setVideoUrl(URL.createObjectURL(new Blob(chunks, { type: mimeType })))
        setDone(true); setRecording(false)
        resolve()
      }
    })
    recorder.start()

    const frameInterval = 1000 / FPS
    const start = performance.now()
    let lastDraw = -1
    await new Promise<void>(resolve => {
      const tick = (now: number) => {
        if (lastDraw < 0 || now - lastDraw >= frameInterval - 1) {
          lastDraw = now
          const elapsed = now - start
          const p = Math.min(elapsed / DURATION, 1)
          const holdT = Math.min(1, Math.max(0, elapsed - DURATION) / 300)
          drawFrame(ctx, frontImg, backImg, p >= 1 ? 0.999 : p, holdT)
          setProgress(Math.round(Math.min(elapsed / (DURATION + HOLD), 1) * 100))
          if (elapsed >= DURATION + HOLD) { resolve(); return }
        }
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    await new Promise(r => setTimeout(r, 200))
    recorder.stop()
    await stopped
  }

  const download = async () => {
    if (!videoUrl || downloading) return
    setDownloading(true)
    try {
      const blob = await (await fetch(videoUrl)).blob()
      if (blob.size < 2_000) throw new Error('empty-blob')
      // Timeout d'écriture natif plus large que le défaut (15s, calibré pour de petits
      // PDF/images) -- une vidéo de plusieurs Mo peut légitimement prendre plus longtemps
      // à écrire sur un appareil bas de gamme, un timeout trop court la faisait échouer
      // silencieusement avant que l'écriture n'ait fini.
      await saveOrShareFile(blob, `${card.n.replace(/\s+/g, '_')}_memorabilius.${outExt ?? codec}`, { timeoutMs: 45000 })
    } catch (e) {
      // Le detail technique (ex: "Timeout (partage)") est ajoute au message --
      // sans acces a Crashlytics, c'est le seul moyen pour un utilisateur qui
      // signale le bug de nous dire A QUELLE ETAPE precise ca echoue.
      const detail = e instanceof Error ? e.message : String(e)
      toast.error(`${t('video_download_error')} (${detail})`)
    } finally {
      setDownloading(false)
    }
  }

  // Partage direct (Web Share API) -- sur le web/PWA, "Télécharger" ne fait
  // que déposer le fichier dans les téléchargements ; sur mobile, la plupart
  // des navigateurs supportent le partage de fichiers directement (Instagram,
  // Messages, etc.) sans repasser par la galerie. Sur l'app native, le bouton
  // Télécharger ouvre déjà la feuille de partage Capacitor -- ce bouton reste
  // donc réservé au web pour ne pas dupliquer la même action deux fois.
  const shareVideo = async () => {
    if (!videoUrl || sharing) return
    setSharing(true)
    try {
      const blob = await (await fetch(videoUrl)).blob()
      if (blob.size < 2_000) throw new Error('empty-blob')
      const file = new File([blob], `${card.n.replace(/\s+/g, '_')}_memorabilius.${outExt ?? codec}`, { type: blob.type })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: card.n })
      } else {
        await navigator.share({ title: card.n })
      }
    } catch (e) {
      if ((e as any)?.name !== 'AbortError') toast.error(t('video_download_error'))
    } finally {
      setSharing(false)
    }
  }

  // ── Style façon iOS : contrôles segmentés (une barre neutre, pas une pilule par
  // option), fond flouté "frosted glass", coins très arrondis, boutons pleine
  // largeur empilés. L'accent est réservé à l'action principale / la barre de
  // progression / le choix de couleur lui-même, pas aux contrôles segmentés
  // (plus sobre, plus proche d'un vrai contrôle système).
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

  const { w, h } = scaledDims(vfmt)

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
          {t('video_export_title')}
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, margin: '0 0 18px' }}>
          {card.n}{card.v ? ` · ${card.v}` : ''}
        </p>

        <canvas ref={canvasRef} width={w} height={h}
          style={{ width: '100%', maxWidth: 210, height: 'auto', borderRadius: 18, display: 'block', margin: '0 auto 20px', background: '#080818', boxShadow: '0 10px 34px rgba(0,0,0,0.4)' }} />

        {!recording && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20, textAlign: 'left' }}>
            <div>
              <p style={groupLabel}>Format</p>
              <div style={segWrap}>
                {(Object.entries(VIDEO_FORMATS) as [VideoFormat, typeof VIDEO_FORMATS[VideoFormat]][]).map(([key, f]) => (
                  <button key={key} style={segBtn(vfmt === key)} onClick={() => setVfmt(key)}>
                    {fmtLabel(key)} <span style={{ opacity: 0.6 }}>{f.ratio}</span>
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
              <div style={{ flex: 1 }}>
                <p style={groupLabel}>Codec</p>
                <div style={segWrap}>
                  <button style={segBtn(codec === 'webm')} onClick={() => setCodec('webm')}>WebM</button>
                  <button style={segBtn(codec === 'mp4')} onClick={() => setCodec('mp4')}>MP4</button>
                </div>
              </div>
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

            {teamThemes.length > 0 && (() => {
              // choix en deux temps : d'abord le sport (ou « Aucun » / « Mes équipes »), puis la liste de ses équipes avec leur logo
              const groups = (Object.keys(SPORT_LABELS) as Sport[]).filter(g => teamThemes.some(x => x.group === g))
              const all: (Sport | 'custom')[] = teamThemes.some(x => x.group === 'custom') ? [...groups, 'custom'] : groups
              const shown = teamSport ? teamThemes.filter(x => x.group === teamSport) : []
              const chip = (on: boolean): React.CSSProperties => ({
                padding: '7px 12px', borderRadius: 99, fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
                background: on ? accent : 'rgba(255,255,255,0.07)', color: '#fff', border: `1px solid ${on ? accent : 'rgba(255,255,255,0.14)'}`,
              })
              return (
                <div>
                  <p style={groupLabel}>{t('video_team_theme')}</p>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button type="button" style={chip(!teamTheme && !teamSport)} onClick={() => { setTeamSport(null); pickColor(accent) }}>{t('video_team_theme_none')}</button>
                    {all.map(g => (
                      <button key={g} type="button" style={chip(teamSport === g)} onClick={() => setTeamSport(g)}>
                        {g === 'custom' ? t('video_team_theme_custom') : SPORT_LABELS[g]}{teamTheme?.group === g ? ' ✓' : ''}
                      </button>
                    ))}
                  </div>
                  {teamSport && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 6, marginTop: 10, maxHeight: 190, overflowY: 'auto', padding: 2 }}>
                      {shown.map(th => {
                        const on = teamTheme?.key === th.key
                        return (
                          <button key={th.key} type="button" onClick={() => pickTeamTheme(th)} title={th.label} style={{
                            display: 'flex', alignItems: 'center', gap: 8, padding: '7px 9px', borderRadius: 10, cursor: 'pointer', textAlign: 'left', minWidth: 0,
                            background: on ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)', color: '#fff', fontSize: 12, fontWeight: 600,
                            border: `1.5px solid ${on ? th.color : 'rgba(255,255,255,0.12)'}`,
                          }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={th.logoUrl} alt="" width={24} height={24} loading="lazy" style={{ width: 24, height: 24, objectFit: 'contain', flexShrink: 0 }} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{th.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })()}
          </div>
        )}

        {recording && (
          <div style={{ margin: '4px 0 20px' }}>
            <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 99, height: 6, overflow: 'hidden' }}>
              <div style={{ background: `linear-gradient(90deg, ${accent}, color-mix(in srgb, ${accent} 60%, white))`, height: '100%', width: `${progress}%`, transition: 'width 0.1s linear', borderRadius: 99 }} />
            </div>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 8 }}>{progress}%</p>
          </div>
        )}

        {recordError && (
          <p style={{ color: '#f39c12', fontSize: 12, margin: '0 0 14px', lineHeight: 1.5 }}>
            ⚠️ {recordError}
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {!recording && !done && (
            <button onClick={startRecording} style={{ background: accent, color: '#fff', border: 'none', borderRadius: 14, padding: '14px', fontWeight: 700, cursor: 'pointer', fontSize: 15, width: '100%' }}>
              {recordError ? t('video_redo') : t('video_generate')}
            </button>
          )}
          {done && videoUrl && (
            <>
              <button onClick={download} disabled={downloading} style={{ background: '#2e7d32', color: '#fff', border: 'none', borderRadius: 14, padding: '14px', fontWeight: 700, cursor: downloading ? 'default' : 'pointer', fontSize: 15, width: '100%', opacity: downloading ? 0.6 : 1 }}>
                {downloading ? `⏳ ${t('video_downloading')}` : `${t('video_download')} (.${outExt ?? codec})`}
              </button>
              {canShareFiles && (
                <button onClick={shareVideo} disabled={sharing} style={{ background: 'rgba(255,255,255,0.09)', color: '#fff', border: 'none', borderRadius: 14, padding: '13px', fontWeight: 600, cursor: sharing ? 'default' : 'pointer', fontSize: 14, width: '100%', opacity: sharing ? 0.6 : 1 }}>
                  {sharing ? `⏳ ${t('video_downloading')}` : `↗ ${t('video_share')}`}
                </button>
              )}
              <button onClick={startRecording} style={{ background: 'rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.85)', border: 'none', borderRadius: 14, padding: '13px', fontWeight: 600, cursor: 'pointer', fontSize: 14, width: '100%' }}>
                {t('video_redo')}
              </button>
            </>
          )}
          <button onClick={onClose} style={{ background: 'none', color: 'rgba(255,255,255,0.5)', border: 'none', padding: '10px', fontWeight: 600, cursor: 'pointer', fontSize: 14, width: '100%' }}>
            {t('gallery_close')}
          </button>
        </div>

        {done && (outExt ?? codec) === 'webm' && (
          <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: 11, marginTop: 12, lineHeight: 1.5 }}>
            💡 {t('video_convert_hint')}
          </p>
        )}
      </div>
    </div>,
    document.body
  )
}
