'use client'
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { BobbleFig } from '@/lib/bobbleheadsServer'

// Bobblehead d'un joueur : tête de face posée sur un corps aux couleurs de son équipe. La tête oscille autour de son menton
// (ressort amorti, mêmes réglages que la page d'essai) au survol, au clic ou au toucher, et se remet à bouger d'elle-même de temps en temps.
// Hauteur totale identique pour tous les joueurs (haut de la tête → chaussures).
// Corps d'équipe : la couleur de peau du corps est ramenée à celle de la tête et le numéro est écrit dessus (même rendu que la page de contrôle des têtes).

const EAR_T = 224      // largeur d'oreille à oreille de départ (px)
const SPAN_T = 190     // largeur des épaules de départ (px)
const OVERLAP = 42     // recouvrement du menton sur le haut du corps (px)
const FIG_T = 560      // hauteur totale de référence (px) : la figurine est ensuite mise à l'échelle de `height`
const SPRING_K = 95, SPRING_C = 3.4   // ressort de la tête
const STEP_MS = 1000 / 30             // un point du mouvement toutes les 33 ms (le navigateur lisse entre deux)

const loadImg = (src: string) => new Promise<HTMLImageElement | null>(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src })

// Une figurine de galerie fait au plus ~150 px : composer le maillot à 320 px de haut suffit (3 à 5 fois moins de points à traiter).
// Les grandes figurines (fiche joueur, jeux) gardent la taille d'origine.
const PETIT = 320

// Chaque maillot n'est composé qu'UNE fois par visite, puis réutilisé. Avant : refait à chaque rafraîchissement de la rangée (arrivée de chaque
// « top % »…), soit des dizaines de passages point par point : plusieurs secondes de blocage sur une galerie à 8 figurines.
const composed = new Map<string, Promise<string | null>>()
let file: Promise<unknown> = Promise.resolve()   // un maillot à la fois, en rendant la main entre deux
function bodyImage(fig: BobbleFig, petit: boolean): Promise<string | null> {
  const k = compoKey(fig, petit)
  let p = composed.get(k)
  if (!p) {
    p = maillotGarde(k).then(deja => {
      if (deja) return URL.createObjectURL(deja)
      const tour = file.then(() => new Promise(r => setTimeout(r, 0))).then(() => composeBody(fig, petit))
      file = tour.catch(() => null)
      return tour.then(m => { if (!m) return null; if (m.complet) garderMaillot(k, m.image); return URL.createObjectURL(m.image) })
    }).catch(() => null)
    composed.set(k, p)
    p.then(u => { if (!u) composed.delete(k) })
  }
  return p
}
const compoKey = (fig: BobbleFig, petit: boolean) => JSON.stringify([fig.body.src, fig.body.num, fig.body.numFill, fig.body.numStroke, fig.body.numCfg, fig.head.skin, petit])

// Maillot déjà composé lors d'une visite précédente : repris sur l'appareil, sans recalcul ni téléchargement du corps.
// La clé contient la version des images ; changer le chiffre du nom si le dessin ci-dessous change.
const GARDE = 'mb-maillots-1'
const adresseGarde = (k: string) => `/__maillot/${encodeURIComponent(k)}`
async function maillotGarde(k: string): Promise<Blob | null> {
  try { const r = await (await caches.open(GARDE)).match(adresseGarde(k)); return r ? await r.blob() : null } catch { return null }
}
async function garderMaillot(k: string, image: Blob) {
  try {
    const c = await caches.open(GARDE)
    if ((await c.keys()).length >= 150) await caches.delete(GARDE)
    await (await caches.open(GARDE)).put(adresseGarde(k), new Response(image, { headers: { 'content-type': 'image/png' } }))
  } catch { /* stockage indisponible ou plein : recomposé la prochaine fois */ }
}

// Corps d'équipe → image finale (peau teintée + numéro). « complet » = logo et police bien chargés : seul ce résultat est gardé.
async function composeBody(fig: BobbleFig, petit: boolean): Promise<{ image: Blob; complet: boolean } | null> {
  let complet = true
  const b = fig.body, img = await loadImg(b.src); if (!img) return null
  const echelle = petit ? Math.min(1, PETIT / img.naturalHeight) : 1
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * echelle); c.height = Math.round(img.naturalHeight * echelle)
  const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return null
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, 0, 0, c.width, c.height)
  const skin = fig.head.skin
  if (skin) {
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data
    const ci = (Math.round(c.height * 0.25) * c.width + Math.round(c.width * 0.5)) * 4, jr = px[ci], jg = px[ci + 1], jb = px[ci + 2]
    const isSkin = (i: number, y: number) => {
      if (px[i + 3] < 40 || y > c.height * 0.8) return false
      const r = px[i], gg = px[i + 1], bl = px[i + 2], mx = Math.max(r, gg, bl), mn = Math.min(r, gg, bl)
      if (mx - mn < 28 || r < gg || r < bl) return false
      if (Math.abs(r - jr) + Math.abs(gg - jg) + Math.abs(bl - jb) < 90) return false
      const h = (60 * (((gg - bl) / (mx - mn)) % 6) + 360) % 360, sat = (mx - mn) / mx
      return h >= 10 && h <= 34 && sat >= 0.3 && sat <= 0.72
    }
    let sum = 0
    const peau: number[] = []   // repérée une seule fois (avant : deux passages complets)
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; if (isSkin(i, y)) { sum += 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]; peau.push(i) } }
    const avg = peau.length ? sum / peau.length : 100
    for (const i of peau) {
      const k = (0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]) / avg
      px[i] = Math.min(255, skin[0] * k); px[i + 1] = Math.min(255, skin[1] * k); px[i + 2] = Math.min(255, skin[2] * k)
    }
    g.putImageData(d, 0, 0)
  }
  const cfg = b.numCfg
  // logo posé sur le maillot (réglé dans l'outil des maillots)
  if (cfg?.logo?.file) {
    const li = await loadImg(`/bobbleheads/logos/${cfg.logo.file}`)
    if (li) { const lw = c.width * (cfg.logo.w || 0.3), lh = lw * li.naturalHeight / li.naturalWidth; g.drawImage(li, c.width / 2 + c.width * (cfg.logo.x || 0) - lw / 2, c.height * (cfg.logo.y || 0.1), lw, lh) }
    else complet = false
  }
  if (b.num && !cfg?.hide) {
    let fam = 'Surfquest, Impact, sans-serif', weight = '400'
    if (cfg?.fontFamily && cfg.fontFile) {
      try { const ff = new FontFace(cfg.fontFamily, `url(/bobbleheads/fonts/${cfg.fontFile})`); await ff.load(); document.fonts.add(ff); fam = `'${cfg.fontFamily}', Impact, sans-serif`; weight = cfg.fontW || '400' } catch { complet = false /* police par défaut */ }
    } else if (cfg?.font === 'serif') { fam = 'Georgia, serif'; weight = '900' }
    else { try { if (!(await document.fonts.load('100px Surfquest')).length) complet = false } catch { complet = false /* police par défaut */ } }
    const custom = cfg?.y !== undefined
    const fs = custom ? c.height * (cfg!.size || 0.14) * (b.num.length > 1 ? 1 : 1.1) : c.height * (b.num.length > 1 ? 0.21 : 0.24)
    g.font = `${weight} ${fs}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round'
    g.lineWidth = custom && cfg?.sw !== undefined ? fs * cfg.sw : Math.max(2, fs * 0.1)
    const nx = custom ? c.width / 2 + c.width * (cfg?.x || 0) : c.width / 2 + c.width * 0.035 / 2, ny = c.height * (custom ? cfg!.y! : 0.155)
    g.strokeStyle = b.numStroke || '#000'; if (g.lineWidth > 0) g.strokeText(b.num, nx, ny)
    g.fillStyle = b.numFill || '#fff'; g.fillText(b.num, nx, ny)
  }
  // encodage hors du fil principal (toDataURL bloquait l'écran)
  return new Promise(res => c.toBlob(bl => res(bl ? { image: bl, complet } : null), 'image/png'))
}

export default function BobbleHero({ fig, name, height = 430 }: { fig: BobbleFig; name: string; height?: number }) {
  const headRef = useRef<HTMLDivElement>(null)
  const swing = useRef<{ anim: Animation; states: [number, number][] } | null>(null)
  const [bodySrc, setBodySrc] = useState<string | null>(fig.body.team ? null : fig.body.src)

  // Secousse : le mouvement du ressort (accélération = -k·angle - c·vitesse, angle en degrés) est calculé d'un coup puis joué par le
  // navigateur hors du fil principal. Avant, un minuteur de 16 ms par figurine tournait sans arrêt, même hors écran : sur téléphone,
  // une galerie avec plusieurs figurines occupait la moitié du processeur en permanence.
  const bump = useCallback((power: number) => {
    const el = headRef.current
    if (!el || typeof el.animate !== 'function') return
    try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return } catch { /* rien */ }
    const cur = swing.current
    let [a, w] = cur && cur.anim.playState === 'running' ? cur.states[Math.min(cur.states.length - 1, Math.floor(Number(cur.anim.currentTime || 0) / STEP_MS))] : [0, 0]
    w += (Math.random() < 0.5 ? -1 : 1) * power
    const states: [number, number][] = [[a, w]]
    const dt = STEP_MS / 1000
    while (states.length < 240 && (states.length < 8 || Math.abs(a) > 0.08 || Math.abs(w) > 0.8)) {
      for (let i = 0; i < 2; i++) { w += (-SPRING_K * a - SPRING_C * w) * dt / 2; a += w * dt / 2 }
      states.push([a, w])
    }
    states.push([0, 0])
    const frames = states.map(([x]) => ({ transform: `translateX(${(Math.sin(x * Math.PI / 180) * 14).toFixed(2)}px) rotate(${x.toFixed(2)}deg)` }))
    cur?.anim.cancel()
    swing.current = { anim: el.animate(frames, { duration: (states.length - 1) * STEP_MS, easing: 'linear' }), states }
  }, [])

  useEffect(() => {
    // petites secousses régulières pour que la figurine reste vivante, seulement quand on la voit
    let seen = true
    let io: IntersectionObserver | null = null
    try { io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting }); if (headRef.current) io.observe(headRef.current) } catch { /* toujours visible */ }
    const lite = document.documentElement.hasAttribute('data-lite')
    const idle = setInterval(() => { if (seen && !document.hidden && !lite) bump(38) }, 3600)
    const first = setTimeout(() => bump(160), 400) // petite impulsion à l'arrivée
    return () => { io?.disconnect(); clearInterval(idle); clearTimeout(first); swing.current?.anim.cancel() }
  }, [bump])

  // mêmes calculs que la page d'essai, à l'échelle FIG_T puis ramenés à `height`
  const hs0 = EAR_T / fig.head.ear
  const bs0 = SPAN_T / fig.body.span
  const total0 = fig.head.h * hs0 + fig.body.h * bs0 - OVERLAP
  const f = (FIG_T / total0) * (height / FIG_T)
  const headW = fig.head.w * hs0 * f
  const bodyH = fig.body.h * bs0 * f
  const headH = fig.head.h * hs0 * f
  const bodyW = fig.body.w * bs0 * f
  const overlap = OVERLAP * f
  const lift = 8 * (height / FIG_T)
  const stageW = Math.max(headW, bodyW) + 40

  const petit = typeof window !== 'undefined' && bodyH * Math.min(3, window.devicePixelRatio || 1) <= PETIT
  const cle = fig.body.team ? compoKey(fig, petit) : fig.body.src   // « fig » est un nouvel objet à chaque affichage : on compare son contenu
  useEffect(() => {
    if (!fig.body.team) { setBodySrc(fig.body.src); return }
    let off = false
    bodyImage(fig, petit).then(u => { if (!off) setBodySrc(u || fig.body.src) })
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle])

  return (
    <div
      role="img" aria-label={`Bobblehead de ${name}`}
      onMouseEnter={() => bump(70)} onClick={() => bump(240)} onTouchStart={() => bump(240)}
      style={{ position: 'relative', width: stageW, height, flexShrink: 0, cursor: 'pointer', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
    >
      {/* ombre très douce sous les chaussures (pas de socle) */}
      <div aria-hidden style={{ position: 'absolute', left: '50%', bottom: 0, transform: 'translateX(-50%)', width: 210 * (height / FIG_T), height: 22 * (height / FIG_T), borderRadius: '50%', background: 'rgba(0,0,0,.38)', filter: 'blur(9px)', zIndex: 1 }} />
      {bodySrc && <img src={bodySrc} alt="" draggable={false} width={bodyW} height={bodyH}
        style={{ position: 'absolute', left: '50%', bottom: lift, transform: 'translateX(-50%)', zIndex: 2, height: bodyH, width: bodyW, contentVisibility: 'visible', display: 'block', filter: 'drop-shadow(0 10px 10px rgba(0,0,0,.35))', background: 'none', animation: 'none' }} />}
      <div ref={headRef} style={{ position: 'absolute', left: '50%', bottom: bodyH + lift - overlap, marginLeft: -headW / 2, width: headW, transformOrigin: '50% 88%', zIndex: 4, willChange: 'transform' }}>
        <img srcSet={fig.headSet} sizes={fig.headSet ? `${Math.ceil(headW)}px` : undefined} src={fig.headSrc} alt="" draggable={false} width={headW} height={headH}
          style={{ width: headW, height: headH, contentVisibility: 'visible', display: 'block', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.35))', background: 'none', animation: 'none' }} />
      </div>
    </div>
  )
}
