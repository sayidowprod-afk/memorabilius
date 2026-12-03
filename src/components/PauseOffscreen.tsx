'use client'
// Les animations sans fin (bandeaux défilants, reflets, noms brillants…) continuaient hors de l'écran et faisaient recalculer
// l'affichage en permanence. Elles sont mises en pause tant qu'on ne les voit pas : aucun changement visible.
import { useEffect } from 'react'

const ANIMATED = '.da-ticker, .gs-seg, .cdj, .mb-live-dot, .pt, .grail-museum, .sticker-holo, .first-member, .pk-art-img'

export default function PauseOffscreen() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const seen = new WeakSet<Element>()
    const io = new IntersectionObserver(entries => {
      for (const e of entries) e.target.toggleAttribute('data-asleep', !e.isIntersecting)
    }, { rootMargin: '120px' })
    const scan = () => document.querySelectorAll(ANIMATED).forEach(el => { if (!seen.has(el)) { seen.add(el); io.observe(el) } })
    // les éléments arrivent au fil des chargements : nouveau passage au plus deux fois par seconde
    let timer: ReturnType<typeof setTimeout> | null = null
    const mo = new MutationObserver(() => { if (!timer) timer = setTimeout(() => { timer = null; scan() }, 500) })
    mo.observe(document.body, { childList: true, subtree: true })
    scan()
    return () => { mo.disconnect(); io.disconnect(); if (timer) clearTimeout(timer) }
  }, [])
  return null
}
