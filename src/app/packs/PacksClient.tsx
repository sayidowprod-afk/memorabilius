'use client'
/* eslint-disable @next/next/no-img-element */
// Pack du jour : on déchire le haut du pack (glisser), puis les cartes sortent l'une derrière l'autre : touche pour retourner, touche encore pour passer à la suivante.
// À la fin, résumé avec wishlist / lien vers le set pour chaque carte.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { PACK_CHANCE, PACK_CARDS, PACK_MAX, PITY_LIMIT, RARITY_COLOR, type PackCard, type Rarity } from '@/lib/packs'
import { usePacksT, rarityKey, ruleKey, sportKey, apiError } from '@/lib/packsI18n'
import { useLang, localeFor } from '@/lib/LangContext'
import { PackArt } from '@/components/PackArt'
import MemberCard from '@/components/MemberCard'
import ShareToDiscord from '@/components/ShareToDiscord'
import { SPORT_LABEL, THEME_NAME, packTheme } from '@/lib/packs'
import { makePoster } from '@/lib/packPoster'
import { sndTear, sndOpen, sndFlip, sndThrow, sndRarity, soundOn, setSound } from '@/lib/packSounds'
import dynamic from 'next/dynamic'
const PackTrade = dynamic(() => import('@/components/PackTrade'), { ssr: false })
const PackHistory = dynamic(() => import('@/components/PackHistory'), { ssr: false })
import './packs.css'
import './packs-v2.css'

type State = { stock: number; next: string | null; max: number; canFree: boolean; pity: number; opened: number; info: { total: number; rarity: Record<string, number> }; dev?: boolean; bonus?: Record<string, number>; dupes?: number; dupesPerPack?: number; sports?: string[]; weekend?: boolean; everyMin?: number }
type Phase = 'idle' | 'tearing' | 'deck' | 'summary'

export const nice = (s: string) => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\bRc\b/, 'RC')
export const isPatch = (v: string | null) => !!v && /(patch|jersey|relic|memorabilia|swatch|fabric|remnant|woven|logoman)/i.test(v)

// compte à rebours jusqu'au prochain pack (mm:ss)
function countdown(next: string | null, now: number): string {
  if (!next) return ''
  const sec = Math.max(0, Math.ceil((new Date(next).getTime() - now) / 1000))
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
}

// Photo de carte : une photo horizontale est tournée d'un quart de tour pour remplir le cadre vertical
export function CardImg({ src }: { src: string }) {
  const [rot, setRot] = useState(false)
  return <img className={rot ? 'rot' : ''} src={src} alt="" onLoad={e => { const i = e.currentTarget; setRot(i.naturalWidth > i.naturalHeight * 1.05) }} />
}

// beaucoup de noms de sets commencent déjà par l'année : on ne l'écrit pas deux fois
export const setLabel = (year: number | null, set: string | null) => (set && year && set.startsWith(String(year)) ? set : [year, set].filter(Boolean).join(' '))

export const hasPatch = (c: { patch?: boolean; variation: string | null }) => !!c.patch || isPatch(c.variation)
export function Pills({ c }: { c: PackCard }) {
  const patch = hasPatch(c)
  return (
    <span className="pk-pills">
      {c.rc && <i className="rc">RC</i>}
      {c.auto && <i className="au">AUTO</i>}
      {patch && <i className="pa">PATCH</i>}
      {c.run ? <i className="pn">/{c.run}</i> : null}
      {c.variation && <i className="pv">{nice(c.variation)}</i>}
      {!c.rc && !c.auto && !patch && !c.run && !c.variation && <i className="pb">BASE</i>}
    </span>
  )
}

const STRIP = 36   // hauteur (px) de la bande qu'on déchire
// Bord déchiré irrégulier, identique pour la bande du haut et le corps : ils s'emboîtent exactement
const TEAR: [number, number][] = Array.from({ length: 63 }, (_, i) => [Math.min(250, i * 4), 36] as [number, number])   // ligne de coupe droite
const TEAR_BAND = `polygon(${TEAR.map(([x, y]) => `${x}px ${y - 2}px`).join(', ')}, ${[...TEAR].reverse().map(([x, y]) => `${x}px ${y + 3}px`).join(', ')})`
const TEAR_TOP = `polygon(0 0, 250px 0, ${[...TEAR].reverse().map(([x, y]) => `${x}px ${y}px`).join(', ')})`
const TEAR_BODY = `polygon(${TEAR.map(([x, y]) => `${x}px ${y}px`).join(', ')}, 250px 380px, 0 380px)`

export default function PacksClient({ demoCards, overlay, onClose }: { demoCards?: PackCard[]; overlay?: boolean; onClose?: () => void } = {}) {
  const T = usePacksT()
  const { lang } = useLang()
  const fmt = (n: number) => n.toLocaleString(localeFor(lang))
  const sportName = (sp: string) => { const k = sportKey(sp); return k ? T(k) : (SPORT_LABEL[sp] || sp) }
  const [token, setToken] = useState<string | null>(null)
  const [uid, setUid] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [st, setSt] = useState<State | null>(null)
  const [err, setErr] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [cards, setCards] = useState<PackCard[]>([])
  const [idx, setIdx] = useState(0)
  const [up, setUp] = useState(false)          // la carte du dessus est retournée
  const [leaving, setLeaving] = useState(false)
  const [flash, setFlash] = useState<Rarity | null>(null)
  const [pityHit, setPityHit] = useState(false)
  const [wished, setWished] = useState<Set<number>>(new Set())
  const [now, setNow] = useState(() => Date.now())
  const [tear, setTear] = useState(0)          // 0..1 : avancement de la déchirure
  const [torn, setTorn] = useState(false)
  const drag = useRef<{ x0: number; w: number; side: 'l' | 'r'; moved: boolean } | null>(null)
  const [tearSide, setTearSide] = useState<'l' | 'r'>('l')   // côté où le doigt commence : le rabat se soulève depuis ce côté
  const tearing = useRef(false)
  const tearTick = useRef(0)
  const [tilt, setTilt] = useState({ rx: 4, ry: -6, gx: 30, gy: 20 })
  useEffect(() => {
    const on = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null || drag.current) return
      const gx = Math.max(-25, Math.min(25, e.gamma)), by = Math.max(-25, Math.min(25, e.beta - 40))
      setTilt({ rx: 4 - by * 0.5, ry: -6 + gx * 0.7, gx: 50 + gx * 2, gy: 40 - by * 2 })
    }
    window.addEventListener('deviceorientation', on)
    return () => window.removeEventListener('deviceorientation', on)
  }, [])
  const [k, setK] = useState(1)           // taille du pack : il remplit l'écran
  const [odds, setOdds] = useState(false)   // fenêtre des probabilités
  const [posterBusy, setPosterBusy] = useState(false)
  async function sharePoster() {
    if (posterBusy || !cards.length) return
    setPosterBusy(true)
    try {
      let pseudo = T('anon')
      if (uid && uid !== 'demo') { const { data } = await supabase.from('profiles').select('display_name').eq('id', uid).maybeSingle(); if (data?.display_name) pseudo = data.display_name as string }
      const blob = await makePoster(cards, pseudo, lang); if (!blob) return
      const file = new File([blob], 'mon-tirage-memorabilius.png', { type: 'image/png' })
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
      if (nav.canShare?.({ files: [file] })) { try { await nav.share({ files: [file], title: T('posterShareTitle') }); return } catch { /* annulé : on télécharge */ } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove()
    } finally { setPosterBusy(false) }
  }
  const [mode, setMode] = useState<string>('hour')            // 'hour' = pack de la réserve ; sinon thème d'un pack bonus (doublons)
  const [tradeOpen, setTradeOpen] = useState(false)
  const [snd, setSnd] = useState(true)
  const [amb, setAmb] = useState<Rarity | 0>(0)   // ambiance : rareté de la meilleure carte du tirage (lumière dès l'ouverture)
  useEffect(() => { setSnd(soundOn()) }, [])
  const [hist, setHist] = useState(false)   // « Mes cartes tirées » ouvert depuis la fenêtre du pack
  const [sel, setSel] = useState<PackCard | null>(null)   // carte ouverte en grand depuis le résumé
  useEffect(() => {
    if (!overlay) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (sel) setSel(null); else if (odds) setOdds(false); else onClose?.() } }
    window.addEventListener('keydown', key)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key) }
  }, [overlay, onClose, odds, sel])
  useEffect(() => {
    const fit = () => setK(Math.max(0.55, Math.min(1.6, (window.innerHeight - 390 - (document.body.classList.contains('native-bottom-nav') ? 64 : 0)) / 380, (window.innerWidth * 0.8) / 250)))
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit)
  }, [])

  useEffect(() => {
    if (demoCards) { setToken('demo'); setUid('demo'); setReady(true); setSt({ stock: 7, next: new Date(Date.now() + 1500000).toISOString(), max: 10, canFree: true, pity: 3, opened: 12, dev: true, info: { total: 3940, rarity: { 1: 2100, 2: 900, 3: 600, 4: 300, 5: 40 } } }); return }
    supabase.auth.getSession().then(({ data }) => { setToken(data.session?.access_token || null); setUid(data.session?.user?.id || null); setReady(true) })
  }, [])
  const load = useCallback(async (t: string) => {
    try {
      const r = await fetch('/api/packs', { headers: { Authorization: 'Bearer ' + t } })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setErr(j.error || T('loadFail', { n: r.status })); return }
      setErr(''); setSt(j as State)
    } catch { setErr(T('netFail')) }
  }, [T])
  useEffect(() => { if (token && !demoCards) void load(token) }, [token, load, demoCards])
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])
  // le prochain pack vient d'arriver : on relit la réserve
  useEffect(() => { if (token && !demoCards && st?.next && new Date(st.next).getTime() <= now && !st.canFree) void load(token) }, [now, st, token, load, demoCards])

  useEffect(() => { if (mode !== 'hour' && !(st?.bonus?.[mode])) setMode('hour') }, [st, mode])
  const reset = () => { setAmb(0); setSel(null); setPhase('idle'); setCards([]); setIdx(0); setUp(false); setLeaving(false); setTear(0); setTorn(false); tearing.current = false }

  // la déchirure est allée au bout : on demande le tirage, puis les cartes sortent
  async function finishTear() {
    if (!token || tearing.current) return
    tearing.current = true
    setErr(''); setTear(1); setTorn(true); setPhase('tearing')
    try { navigator.vibrate?.(40) } catch { /* pas de vibration */ }
    sndTear(0.5)
    const started = Date.now()
    if (demoCards) { await new Promise(res => setTimeout(res, 900)); setCards(demoCards); setAmb(demoCards.reduce((m: number, c) => Math.max(m, c.rarity), 1) as Rarity); sndOpen(); setIdx(0); setUp(false); setPhase('deck'); return }
    const r = await fetch('/api/packs', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(mode === 'hour' ? { action: 'open' } : { action: 'open', bonus: mode }) }).catch(() => null)
    const j = r ? await r.json().catch(() => ({})) : {}
    await new Promise(res => setTimeout(res, Math.max(0, 900 - (Date.now() - started))))
    // la réserve est relue AVANT d'afficher l'erreur : la relecture efface le message, qui disparaissait aussitôt
    if (!r?.ok) { reset(); await load(token); setErr(j.error || T(r ? 'drawFail' : 'netFail')); return }
    const got = j.cards as PackCard[]
    const bestR = got.reduce((m: number, c) => Math.max(m, c.rarity), 1) as Rarity
    setAmb(bestR); sndOpen()
    if (bestR >= 4) { try { navigator.vibrate?.([40, 60, 40, 60, 90]) } catch { /* pas de vibration */ } }
    setCards(got); setIdx(0); setUp(false); setPityHit(!!j.pityHit); setWished(new Set()); setPhase('deck')
    void load(token)
  }
  // bouton « Ouvrir » : la déchirure se fait toute seule
  function autoTear() {
    if (phase !== 'idle' || tearing.current) return
    const t0 = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 900)
      const p = Math.min(1, t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 + Math.sin(t * 38) * .012 * (1 - t))   // départ lent, accélération, petits à-coups
      setTear(p)
      if (Math.floor(p * 12) !== Math.floor(tearTick.current * 12)) { try { navigator.vibrate?.(6) } catch { /* pas de vibration */ } }
      tearTick.current = p
      if (p < 1) requestAnimationFrame(step); else void finishTear()
    }
    requestAnimationFrame(step)
  }
  function onTearDown(e: React.PointerEvent<HTMLDivElement>) {
    if (phase !== 'idle' || !(st?.canFree || mode !== 'hour')) return
    const rc = e.currentTarget.getBoundingClientRect(), w = rc.width
    const side: 'l' | 'r' = (e.clientX - rc.left) / w > 0.5 ? 'r' : 'l'
    setTearSide(side)
    drag.current = { x0: e.clientX, w, side, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onTearMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return
    const p = Math.max(0, Math.min(1, ((drag.current.side === 'l' ? e.clientX - drag.current.x0 : drag.current.x0 - e.clientX) / (drag.current.w * 0.9))))
    if (Math.floor(p * 12) !== Math.floor(tearTick.current * 12)) { try { navigator.vibrate?.(6) } catch { /* pas de vibration */ } }   // petit « cran » à chaque centimètre déchiré
    tearTick.current = p
    if (p > 0.04) drag.current.moved = true
    setTear(p)
  }
  function onTearUp() {
    if (!drag.current) return
    const moved = drag.current.moved
    drag.current = null
    if (tear > 0.82) void finishTear()
    else if (!moved) autoTear()                          // simple toucher (le doigt n'a pas bougé) : le pack se tranche tout seul
    else setTear(0)                                      // on est revenu en arrière ou pas assez loin : le pack se referme, rien ne s'ouvre                                      // pas assez loin : le pack se referme
  }

  // cartes : on prend la carte du dessus avec le doigt. Un toucher la retourne ; une fois retournée, on la lance d'un geste (ou un toucher) pour voir la suivante.
  const [off, setOff] = useState({ x: 0, y: 0 })
  const [grab, setGrab] = useState(false)
  const [fly, setFly] = useState<{ x: number; y: number; r: number } | null>(null)
  const [shine, setShine] = useState({ gx: 50, gy: 30, rx: 0, ry: 0 })
  const start = useRef<{ x: number; y: number } | null>(null)

  function reveal() {
    const c = cards[idx]; if (!c || up) return
    setUp(true)
    sndFlip(); setTimeout(() => sndRarity(c.rarity), 160)
    if (c.rarity >= 4) { setFlash(c.rarity); setTimeout(() => setFlash(null), 1000) }
    try { navigator.vibrate?.(c.rarity >= 4 ? [30, 40, 60] : 15) } catch { /* pas de vibration */ }
  }
  function throwAway(dx: number, dy: number) {
    if (leaving) return
    const n = Math.hypot(dx, dy) || 1
    setLeaving(true); setGrab(false); sndThrow()
    setFly({ x: (dx / n) * 700, y: (dy / n) * 700 - 120, r: dx * 0.12 })
    setTimeout(() => {
      setLeaving(false); setUp(false); setFly(null); setOff({ x: 0, y: 0 })
      if (idx + 1 >= cards.length) setPhase('summary'); else setIdx(idx + 1)
    }, 360)
  }
  function onCardDown(e: React.PointerEvent<HTMLDivElement>) {
    if (leaving) return
    start.current = { x: e.clientX, y: e.clientY }; setGrab(true)
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* capture impossible */ }
  }
  function onCardMove(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height
    setShine({ gx: px * 100, gy: py * 100, rx: (0.5 - py) * 14, ry: (px - 0.5) * 18 })
    if (!start.current || leaving) return
    setOff({ x: e.clientX - start.current.x, y: e.clientY - start.current.y })
  }
  function onCardUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!start.current) return
    const dx = e.clientX - start.current.x, dy = e.clientY - start.current.y
    start.current = null; setGrab(false)
    const d = Math.hypot(dx, dy)
    if (d < 10) { setOff({ x: 0, y: 0 }); if (!up) reveal(); else throwAway(0.4, -1); return }   // simple toucher
    if (!up) { reveal(); setOff({ x: 0, y: 0 }); return }                                          // on tire une carte face cachée : elle se retourne
    if (d > 90) throwAway(dx, dy); else setOff({ x: 0, y: 0 })                                   // lancée assez fort : elle part, sinon elle revient
  }
  const lastCard = cards.length > 0 && idx === cards.length - 1
  // clavier : espace, entrée ou flèche droite retournent la carte, puis passent à la suivante
  useEffect(() => {
    if (phase !== 'deck') return
    const key = (e: KeyboardEvent) => {
      if (odds || hist || tradeOpen || !['Enter', ' ', 'ArrowRight'].includes(e.key)) return
      if ((e.target as HTMLElement | null)?.closest?.('button, a, input, select, textarea, [role=button]')) return
      e.preventDefault()
      if (!up) reveal(); else throwAway(0.4, -1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const best = useMemo(() => cards.reduce((m: number, c) => Math.max(m, c.rarity), 0), [cards])

  async function toWishlist(c: PackCard) {
    if (!uid || wished.has(c.id)) return
    setWished(w => new Set(w).add(c.id))
    const { data: ex } = await supabase.from('wishlist').select('id').eq('user_id', uid).eq('nom', c.player).eq('collection', c.set || '').eq('variation', c.variation || '').limit(1)
    if (ex && ex.length) return
    const { error } = await supabase.from('wishlist').insert({
      user_id: uid, nom: c.player, annee: c.year ? String(c.year) : '', marque: c.brand || '', collection: c.set || '', variation: c.variation || '',
      num: '', rc: c.rc, auto: c.auto, patch: hasPatch(c), notes: [c.number ? `#${c.number}` : '', c.team || ''].filter(Boolean).join(' · '),
    })
    if (error) setWished(w => { const n = new Set(w); n.delete(c.id); return n })
  }

  const total = st?.info.total || 0
  const pct = (r: Rarity) => st?.info.rarity[String(r)] ? fmt(st.info.rarity[String(r)]) : '0'
  const x = tear * 100
  const current = cards[idx]

  return (
    <div className={'pk pk-full' + (overlay ? ' pk-overlay' : '') + (phase === 'summary' ? ' pk-scroll' : '')} style={{ ['--k' as string]: k }}>
      {overlay && <button type="button" className="pk-x" onClick={() => onClose?.()} aria-label={T('close')}>✕</button>}
      <div className="pk-spot" aria-hidden />
      {amb >= 3 && phase !== 'idle' && <div className={'pk-amb r' + amb} style={{ ['--rc' as string]: RARITY_COLOR[amb as Rarity] }} aria-hidden />}
      {token && <button type="button" className="pk-snd" aria-label={snd ? T('soundOff') : T('soundOn')} onClick={() => { const v = !snd; setSnd(v); setSound(v) }}>{snd ? '🔊' : '🔇'}</button>}

      {ready && !token && <div className="pk-box pk-login"><p>{T('loginToOpen')}</p><Link className="pk-btn fill" href="/connexion">{T('login')}</Link></div>}
      {err && <div className="pk-err pk-float">{apiError(T, err)}</div>}
      {token && !st && !err && <div className="pk-loading">{T('coming')}</div>}

      {token && st && (phase === 'idle' || phase === 'tearing') && (
        <section className="pk-stage2">
          <div className="pk-stock">
            <b>{T('stockLine', { a: st.stock, b: st.max })}</b>
            {st.stock < st.max && st.next && <span>{T('nextLine', { t: countdown(st.next, now) })}</span>}
            {st.weekend && <em>{T('weekendShort', { n: st.everyMin || 30 })}</em>}
          </div>

          <div className={'pk-packbox' + ((st.canFree || mode !== 'hour') ? '' : ' wait')} style={{ width: 250 * k, height: 380 * k }}>
            <div
              className={'pk-packwrap' + (torn ? ' torn side-' + tearSide : '') + (!(st.canFree || mode !== 'hour') ? ' used' : '')}
              style={{ ['--rx' as string]: `${tilt.rx}deg`, ['--ry' as string]: `${tilt.ry}deg`, ['--gx' as string]: `${tilt.gx}%`, ['--gy' as string]: `${tilt.gy}%`, transform: `scale(${k})`, transformOrigin: '0 0' }}
              onPointerMove={e => { if (drag.current || torn) return; const r = e.currentTarget.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; setTilt({ rx: 4 + (0.5 - py) * 16, ry: -6 + (px - 0.5) * 22, gx: px * 100, gy: py * 100 }) }}
              onPointerLeave={() => setTilt({ rx: 4, ry: -6, gx: 30, gy: 20 })}
            >
              <div className="pk-glow" />
              <div className="pk-pack">
                {torn && <div className="pk-risers"><i /><i /><i /><i /></div>}
                <div className="pk-p body" style={{ clipPath: TEAR_BODY }}><PackArt /></div>
                {(() => {
                  const w = Math.min(250, 250 * tear), ang = 42 * Math.pow(tear, 1.15)
                  const torn1 = tearSide === 'l' ? `polygon(0px 0px, ${w}px 0px, ${w}px ${STRIP}px, 0px ${STRIP}px)` : `polygon(${250 - w}px 0px, 250px 0px, 250px ${STRIP}px, ${250 - w}px ${STRIP}px)`
                  const rest = tearSide === 'l' ? `polygon(${w}px 0px, 250px 0px, 250px ${STRIP}px, ${w}px ${STRIP}px)` : `polygon(0px 0px, ${250 - w}px 0px, ${250 - w}px ${STRIP}px, 0px ${STRIP}px)`
                  return (<>
                    <div className="pk-p top" style={{ clipPath: tear > 0 && !torn ? rest : TEAR_TOP }}><PackArt /></div>
                    {tear > 0 && !torn && <div className="pk-p top lift" style={{ clipPath: torn1, transform: `rotate(${(tearSide === 'l' ? 1 : -1) * ang}deg)`, transformOrigin: `${tearSide === 'l' ? w : 250 - w}px ${STRIP}px` }}><PackArt /></div>}
                  </>)
                })()}
                <div className="pk-glare" />
                {tear > 0 && !torn && (() => { const w = 232 * tear; return (
                  <div className="pk-cutline" style={{ width: `${w}px`, [tearSide === 'l' ? 'left' : 'right']: 9, top: STRIP - 2 }}>
                  </div>) })()}
                {torn && <div className="pk-cutflash" style={{ top: STRIP - 3 }} />}
                {phase === 'idle' && (st.canFree || mode !== 'hour') && (
                  <div className="pk-grab" role="button" tabIndex={0} aria-label={T('openAria')} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); autoTear() } }}
                    onPointerDown={onTearDown} onPointerMove={onTearMove} onPointerUp={onTearUp} onPointerCancel={onTearUp} style={{ height: STRIP + 6 }}>
                    <span style={{ opacity: tear > 0.05 ? 0 : 1 }}>{T('slide')}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          {Object.entries(st.bonus || {}).some(([, n]) => n > 0) && (
            <div className="pk-modes">
              <button type="button" className={mode === 'hour' ? 'on' : ''} onClick={() => setMode('hour')} disabled={!st.canFree && !st.dev}>{T('hourPack')}</button>
              {Object.entries(st.bonus || {}).filter(([, n]) => n > 0).map(([sp, n]) => (
                <button key={sp} type="button" className={mode === sp ? 'on bonus' : 'bonus'} onClick={() => setMode(sp)}>{sportName(sp)} ×{n}</button>
              ))}
            </div>
          )}
          <div className="pk-floor" aria-hidden />
          {(st.canFree || mode !== 'hour')
            ? phase === 'idle' && <button type="button" className="pk-open" onClick={autoTear}>{T('openBtn')}</button>
            : <div className="pk-caption">{T('noStock')}<b>{T('nextArrives', { t: countdown(st.next, now) })}</b></div>}
          {phase === 'idle' && mode === 'hour' && <p className="pk-garantie">{PITY_LIMIT - st.pity <= 1 ? T('pityNext') : T('pityIn', { n: PITY_LIMIT - st.pity })}</p>}
          {st.dev && <small className="pk-dev">{T('devMode')}</small>}
        </section>
      )}

        {phase === 'deck' && current && (
          <section className="pk-deck-stage" style={{ ['--rc' as string]: RARITY_COLOR[current.rarity] }}>
            <div className={'pk-aura r' + current.rarity + (up ? ' on' : '')} />
            <div className="pk-prog" role="img" aria-label={`${idx + 1} / ${cards.length}`}>{cards.map((c, i) => <i key={c.id} className={i < idx || (i === idx && up) ? 'vu' : i === idx ? 'ici' : ''} style={{ ['--c' as string]: RARITY_COLOR[c.rarity] }} />)}</div>
            <div className="pk-scene">
              <div className={'pk-deck' + (idx === 0 ? ' emerge' : '')}>
                {cards.slice(idx + 1, idx + 5).reverse().map((c, k, arr) => {
                  const depth = arr.length - k   // 1 = juste derrière la carte du dessus
                  const near = depth === 1
                  const pull = Math.min(1, Math.hypot(off.x, off.y) / 180)
                  const seed = (c.id % 7) - 3
                  return (
                    <div key={c.id} className={'pk-behind r' + c.rarity} style={{ transform: `translate(${depth * 5 + seed}px, ${depth * -5}px) rotate(${depth * 1.2 + seed * 0.4}deg) scale(${near ? 0.95 + pull * 0.05 : 1})`, zIndex: 10 - depth, ['--rc' as string]: RARITY_COLOR[c.rarity] }}>
                      <span className="pk-face back"><b>M</b></span>
                    </div>
                  )
                })}
                <div
                  key={current.id}
                  role="button"
                  tabIndex={0}
                  className={'pk-card top' + (up ? ' on' : '') + (grab ? ' grab' : '') + ' r' + current.rarity + (lastCard && current.rarity >= 4 ? ' slow' : '')}
                  style={{
                    ['--rc' as string]: RARITY_COLOR[current.rarity], ['--gx' as string]: `${shine.gx}%`, ['--gy' as string]: `${shine.gy}%`,
                    transform: fly ? `translate(${fly.x}px, ${fly.y}px) rotate(${fly.r}deg)` : `translate(${off.x}px, ${off.y}px) rotate(${off.x * 0.06}deg) rotateX(${grab ? shine.rx : 0}deg) rotateY(${grab ? shine.ry : 0}deg)`,
                    transition: fly ? 'transform .36s ease-in, opacity .36s ease-in' : grab ? 'none' : 'transform .3s cubic-bezier(.2,.9,.3,1)',
                    opacity: fly ? 0 : 1,
                  }}
                  onPointerDown={onCardDown}
                  onPointerMove={onCardMove}
                  onPointerUp={onCardUp}
                  onPointerCancel={() => { start.current = null; setGrab(false); setOff({ x: 0, y: 0 }) }}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!up) reveal(); else throwAway(0.4, -1) } }}
                  aria-label={up ? T('nextCard') : T('flipCard')}
                >
                  <span className={'pk-face back hint r' + current.rarity}><b>M</b></span>
                  <span className={'pk-face front' + (current.member ? ' membre' : '')}>
                    <span className="pk-art">{current.member ? <MemberCard name={current.player} img={current.img} info={current.member} /> : <CardImg src={current.img} />}</span>
                    {current.rarity >= 3 && <span className={'pk-foil r' + current.rarity} />}
                    <span className="pk-tag">{T(rarityKey(current.rarity))}</span>
                    <span className="pk-corner">
                      {current.isNew && <i className="nw">{T('isNew')}</i>}{!current.isNew && (current.owned || 0) > 0 && <i className="dp">×{(current.owned || 0) + 1}</i>}
                      {current.rc && <i className="rc">RC</i>}
                      {current.auto && <i className="au">AUTO</i>}
                      {hasPatch(current) && <i className="pa">PATCH</i>}{current.run ? <i className="pn">/{current.run}</i> : null}
                    </span>
                  </span>
                </div>
              </div>
            </div>
            <div className={'pk-now' + (up ? ' show' : '')}>
              {up && (
                <>
              <span className={'pk-rar' + (current.rarity >= 4 ? ' hi' : '')}>{T(rarityKey(current.rarity))}</span>
              <b>{current.player}</b>
              <small>{[current.team, current.number ? `#${current.number}` : ''].filter(Boolean).join(' · ')}</small>
              <small>{setLabel(current.year, current.set)}</small>
              {!current.member && <Pills c={current} />}
              {<div className="pk-acts">
                {current.member
                  ? <Link href={`/galerie/${current.member.id}`}>{T('mGallery')}</Link>
                  : <button type="button" className={wished.has(current.id) ? 'on' : ''} onClick={() => void toWishlist(current)}>{wished.has(current.id) ? T('inWish') : T('wish')}</button>}
                {current.setId > 0 && <Link href={`/setlist/${current.setId}`}>{T('seeSet')}</Link>}
                {current.rarity >= 4 && <ShareToDiscord entryId={current.id} />}
              </div>}
              {current.credit && !current.member && <small className="cr">{T('photoCredit', { c: current.credit })}</small>}
                </>
              )}
            </div>
            <div className="pk-hint">{idx === 0 ? (up ? T('hintNext') : T('hintFlip')) : ''}</div>
            <button type="button" className="pk-skip" onClick={() => setPhase('summary')}>{T('seeAll')}</button>
          </section>
        )}

        {phase === 'summary' && (
          <section className="pk-reveal pk-wrap pk-sumwrap">
            <div className="pk-sum-titre">
              <b>{best >= 4 ? T('whatDraw') : T('yourDraw')}</b>
              <span>{[cards.some(c => c.isNew) ? T('recapNew', { n: cards.filter(c => c.isNew).length }) : '', T('touchDetail')].filter(Boolean).join(' · ')}</span>
            </div>
            {pityHit && <div className="pk-note">{T('pity', { n: PITY_LIMIT })}</div>}
            <div className="pk-sum">
              {cards.map(c => (
                <button key={c.id} type="button" className={'ph-card' + (c.member ? ' membre' : '')} style={{ ['--rc' as string]: RARITY_COLOR[c.rarity] }} onClick={() => setSel(c)}>
                  <span className="ph-art">{c.member ? <MemberCard name={c.player} img={c.img} info={c.member} /> : <CardImg src={c.img} />}</span>
                  <span className="ph-corner">{c.isNew && <i className="nw">{T('isNew')}</i>}{!c.isNew && (c.owned || 0) > 0 && <i className="dp">×{(c.owned || 0) + 1}</i>}</span>
                  <span className="ph-name">{c.player}</span>
                  <span className="ph-rar">{T(rarityKey(c.rarity))}</span>
                </button>
              ))}
            </div>
            <div className="pk-sum-foot">
              {(st?.canFree || st?.dev)
                ? <button type="button" className="pk-open" onClick={reset}>{T('nextPack')}{st && !st.dev ? ` (${st.stock})` : ''}</button>
                : <button type="button" className="pk-open" onClick={() => { reset(); if (overlay) onClose?.() }}>{T('close')}</button>}
              <button type="button" className="pk-lien" disabled={posterBusy} onClick={() => void sharePoster()}>{posterBusy ? T('creating') : T('sharePoster')}</button>
            </div>
          </section>
        )}
        {phase === 'summary' && sel && (
          <div className="ph-detail pk-fiche" role="dialog" aria-modal="true" aria-label={sel.player} onClick={e => { if (e.target === e.currentTarget) setSel(null) }}>
            <div className="ph-detail-card" style={{ ['--rc' as string]: RARITY_COLOR[sel.rarity] }}>
              <button type="button" className="ph-x" onClick={() => setSel(null)} aria-label={T('close')}>✕</button>
              <div className={'ph-big' + (sel.member ? ' membre' : '')}><span className="ph-art">{sel.member ? <MemberCard name={sel.player} img={sel.img} info={sel.member} /> : <CardImg src={sel.img} />}</span></div>
              <div className="ph-info">
                <span className="pk-rar">{T(rarityKey(sel.rarity))}</span>
                <b className="da-display">{sel.player}</b>
                <small>{[sel.team, sel.number ? `#${sel.number}` : ''].filter(Boolean).join(' · ')}</small>
                <small>{setLabel(sel.year, sel.set)}</small>
                {!sel.member && <Pills c={sel} />}
                <div className="pk-acts">
                  {sel.member
                    ? <Link href={`/galerie/${sel.member.id}`}>{T('mGallery')}</Link>
                    : <button type="button" className={wished.has(sel.id) ? 'on' : ''} onClick={() => void toWishlist(sel)}>{wished.has(sel.id) ? T('inWish') : T('wish')}</button>}
                  {sel.setId > 0 && <Link href={`/setlist/${sel.setId}`}>{T('seeSet')}</Link>}
                  {sel.rarity >= 4 && <ShareToDiscord entryId={sel.id} />}
                </div>
                {sel.credit && !sel.member && <small className="cr">{T('photoCredit', { c: sel.credit })}</small>}
              </div>
            </div>
          </div>
        )}

      {phase !== 'deck' && phase !== 'summary' && <div className="pk-bottombar">
        {token && <button type="button" className="pk-odds-btn" onClick={() => setHist(true)}>{T('myCards')}</button>}
        {token && <button type="button" className="pk-odds-btn trade" onClick={() => setTradeOpen(true)}>{T('dupes')}{st && (st.dupes || 0) >= (st.dupesPerPack || 15) ? ' ●' : ''}</button>}
        <button type="button" className="pk-odds-btn" onClick={() => setOdds(true)}>{T('oddsBtn')}</button>
      </div>}
      {tradeOpen && <PackTrade onClose={() => setTradeOpen(false)} onChanged={() => { if (token) void load(token) }} />}
      {hist && <PackHistory onClose={() => setHist(false)} />}
      {odds && (
        <div className="pk-modal" role="dialog" aria-modal="true" aria-label={T('oddsTitle')} onClick={e => { if (e.target === e.currentTarget) setOdds(false) }}>
          <div className="pk-modal-card pk-odds">
            <button type="button" className="pk-modal-x" onClick={() => setOdds(false)} aria-label={T('close')}>✕</button>
            <h2>{T('oddsTitle')}</h2>
          <p>{T('oddsIntro')}</p>
          <div className="pk-table">
            {([1, 2, 3, 4, 5] as Rarity[]).map(r => (
              <div key={r} style={{ ['--rc' as string]: RARITY_COLOR[r] }}>
                <i /><b>{T(rarityKey(r))}<em>{T(ruleKey(r))}</em></b>
                <span>{r === 1 ? '' : '≈ '}{PACK_CHANCE[r]} %</span>
                <small>{r >= 4 ? T('oddsOne', { n: Math.round(100 / PACK_CHANCE[r]) }) : ''}</small>
              </div>
            ))}
          </div>
          <ul>
            <li>{T('oddsPack', { n: PACK_CARDS })}</li>
            <li>{T('odds2', { n: PITY_LIMIT })}</li>
            <li>{T('odds6')}</li>
            <li>{T('odds4')}</li>
          </ul>
            <small className="pk-note-total">{total ? T('totalGame', { n: fmt(total) }) : ''} · {T('perPack', { n: PACK_CARDS })}</small>
          </div>
        </div>
      )}
      {flash && <div className="pk-flash" style={{ ['--rc' as string]: RARITY_COLOR[flash] }} />}
    </div>
  )
}
