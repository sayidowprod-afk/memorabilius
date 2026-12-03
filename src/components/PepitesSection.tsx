'use client'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { useLang } from '@/lib/LangContext'
import { useTheme } from '@/lib/ThemeContext'
import AtoutsStrip from '@/components/AtoutsStrip'

interface Card {
  img: string; name: string; variant: string; year: string
  brand: string; rc: boolean; auto: boolean; patch: boolean
  num: string; collector: string; userId: string; isHorizontal: boolean; thumb?: string
}

function PepiteCard({ card, eager }: { card: Card; eager: boolean; dark?: boolean }) {
  return (
    <Link href={`/galerie/${card.userId}?card=${encodeURIComponent(card.img)}`} draggable={false} className="pepite-tilt pepite-card" style={{
      flex: '0 0 auto', width: 'clamp(118px, 15vw, 190px)', textDecoration: 'none', display: 'block',
    }}>
      <div style={{ aspectRatio: '2.5/3.5', overflow: 'hidden', position: 'relative' }}>
        <img src={card.thumb || card.img} onError={e => { if (e.currentTarget.src !== card.img) e.currentTarget.src = card.img }} alt={card.name} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} draggable={false}
          style={card.isHorizontal ? { position: 'absolute', width: '140%', height: '71.43%', left: '-20%', top: '14.286%', transform: 'rotate(90deg)', objectFit: 'cover' } : { width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      </div>
      <div className="gc-slot"><AtoutsStrip rc={card.rc} auto={card.auto} patch={card.patch} num={card.num} /></div>
      <div className="pc-foot">
        <p className="pc-name da-display">{card.name}</p>
        <p className="pc-sub">{card.year} {card.brand}</p>
      </div>
    </Link>
  )
}

export default function PepitesSection({ cards }: { cards: Card[] }) {
  const { t } = useLang()
  const { dark } = useTheme()
  const trackRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(false)
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const drag = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false })

  // Défilement continu vers la gauche façon marquee : le rendu est dupliqué une
  // fois (list + list identique) et scrollLeft revient à 0 exactement à la moitié
  // du scrollWidth total — comme la seconde moitié est une copie pixel identique
  // de la première, ce reset est invisible, ce qui donne l'illusion d'une boucle
  // infinie plutôt qu'un aller-retour. Pause dès que l'utilisateur touche/drag.
  // La section reste montée en permanence sur la home — sans garde-fou,
  // cette boucle continuerait à tourner (et à consommer CPU/batterie) même
  // scrollée hors écran. Un IntersectionObserver coupe la RAF tant qu'elle
  // n'est pas visible et la relance dès qu'elle revient dans le viewport.
  useEffect(() => {
    if (cards.length === 0) return
    const track = trackRef.current
    if (!track) return
    let raf: number | null = null
    let visible = true
    // scrollLeft est arrondi a l'entier par certains navigateurs (zoom 100 %, ecrans non Retina) : ajouter 0.5 a chaque image etait aussitot perdu et la
    // rangee ne bougeait plus. On garde donc la position en flottant et on avance selon le temps ecoule (30 px/s).
    // Performance : lire scrollWidth / scrollLeft à chaque image obligeait le navigateur à recalculer toute la page (≈ 30 % du processeur sur un téléphone).
    // La largeur est mesurée une fois (et quand elle change), la position n'est relue qu'après une pause, et on n'écrit que quand elle bouge d'un pixel.
    let pos = 0
    let written = -1
    let resync = true
    let half = 0
    let last = performance.now()
    const measureWidth = () => { half = track.scrollWidth / 2 }
    const sizes = new ResizeObserver(measureWidth)
    sizes.observe(track)
    if (track.firstElementChild) sizes.observe(track.firstElementChild)

    const step = (now: number) => {
      const dt = Math.min(50, now - last)
      last = now
      if (pausedRef.current) resync = true
      else {
        if (resync) { measureWidth(); pos = track.scrollLeft; written = Math.floor(pos); resync = false } // l'utilisateur a fait glisser : on repart de la ou il est
        if (half > 0) {
          pos += dt * 0.03
          if (pos >= half) pos -= half
          const px = Math.floor(pos)
          if (px !== written) { track.scrollLeft = px; written = px }
        }
      }
      raf = visible ? requestAnimationFrame(step) : null
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && raf === null) { last = performance.now(); resync = true; raf = requestAnimationFrame(step) }
    }, { threshold: 0 })
    observer.observe(track)

    raf = requestAnimationFrame(step)
    return () => {
      if (raf !== null) cancelAnimationFrame(raf)
      observer.disconnect()
      sizes.disconnect()
    }
  }, [cards.length])

  if (cards.length === 0) return null

  const pause = () => {
    pausedRef.current = true
    if (resumeTimer.current) clearTimeout(resumeTimer.current)
  }
  const scheduleResume = () => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current)
    resumeTimer.current = setTimeout(() => { pausedRef.current = false }, 1200)
  }

  // Souris = pas de scroll tactile natif : sans ceci la rangée n'est ni
  // draggable ni cliquable-glissable à la souris, seulement au trackpad/tactile.
  const onMouseDown = (e: React.MouseEvent) => {
    const track = trackRef.current
    if (!track) return
    drag.current = { active: true, startX: e.clientX, startScrollLeft: track.scrollLeft, moved: false }
    pause()
    const onMove = (ev: MouseEvent) => {
      if (!drag.current.active || !track) return
      const dx = ev.clientX - drag.current.startX
      if (Math.abs(dx) > 3) drag.current.moved = true
      track.scrollLeft = drag.current.startScrollLeft - dx
    }
    const onUp = () => {
      drag.current.active = false
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      scheduleResume()
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  // Un vrai drag (déplacement > seuil) ne doit pas déclencher le lien de la carte.
  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved) {
      e.preventDefault()
      e.stopPropagation()
      drag.current.moved = false
    }
  }

  // Scroll horizontal volontaire (trackpad/molette inclinée) uniquement — un
  // scroll vertical normal de la page ne doit pas mettre la rangée en pause
  // juste parce que le curseur passe dessus.
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
    pause()
    scheduleResume()
  }

  return (
    <section style={{ margin: '28px 0 36px' }}>
      <h2 className="da-display da-h2" style={{ fontSize: 20, fontWeight: 900, margin: '0 0 16px', textAlign: 'center', color: dark ? '#fff' : '#121212' }}>
        {t('home_pepites')}
      </h2>
      <div
        ref={trackRef}
        onMouseDown={onMouseDown}
        onClickCapture={onClickCapture}
        onTouchStart={pause}
        onTouchEnd={scheduleResume}
        onWheel={onWheel}
        // Souris desktop : pause aussi au simple survol (pas de scroll tactile
        // natif au trackpad/molette a lire), sinon impossible de s'arreter sur
        // une carte pour lire son nom sans la faire glisser manuellement.
        onMouseEnter={pause}
        onMouseLeave={scheduleResume}
        className="pepites-track"
        style={{
          display: 'flex', gap: 10, overflowX: 'auto', overflowY: 'hidden', cursor: 'grab',
          width: '100vw', marginLeft: 'calc(-50vw + 50%)', marginRight: 'calc(-50vw + 50%)',
          padding: '10px 16px 16px',
        }}
      >
        {cards.map((card, i) => <PepiteCard key={`a-${i}`} card={card} eager={i === 0} />)}
        {cards.map((card, i) => <PepiteCard key={`b-${i}`} card={card} eager={false} />)}
      </div>
    </section>
  )
}
