'use client'
// Neige légère pendant le thème de Noël (html[data-season="noel"]) : un seul canvas fixe, sans interaction, arrêté si l'onglet est caché
// ou si l'appareil demande de réduire les animations.
// Performance : elle est dessinée dans un fil à part (OffscreenCanvas). Dessinée par la page, elle l'obligeait à recalculer aussi tous les bandeaux
// des cartes à chaque image : environ la moitié du processeur d'un téléphone sur une galerie immobile. Sur un appareil trop ancien : 20 images/s.
import { useEffect, useRef } from 'react'
import { createSnow, type SnowSize } from '@/lib/snowSim'

export default function SnowFall() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = document.documentElement
    if (el.getAttribute('data-season') !== 'noel' || el.hasAttribute('data-lite')) return // mode léger (petit appareil) : pas de neige
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const host = ref.current; if (!host) return
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'width:100%;height:100%;display:block'
    host.appendChild(canvas)

    const native = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
    const small = native || window.innerWidth < 700
    const size = (): SnowSize => ({ w: window.innerWidth, h: window.innerHeight, dpr: Math.min(window.devicePixelRatio || 1, 2) })
    const opts = { ...size(), small, native }
    let stop: () => void

    let worker: Worker | null = null
    if (typeof canvas.transferControlToOffscreen === 'function') {
      try { worker = new Worker(new URL('../lib/snow.worker.ts', import.meta.url)) } catch { worker = null }
    }
    if (worker) {
      const w = worker
      const off = canvas.transferControlToOffscreen()
      w.postMessage({ type: 'start', canvas: off, opts }, [off])
      const onResize = () => w.postMessage({ type: 'resize', size: size() })
      const onVis = () => w.postMessage({ type: 'visible', value: !document.hidden })
      window.addEventListener('resize', onResize); document.addEventListener('visibilitychange', onVis)
      stop = () => { window.removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', onVis); w.terminate() }
    } else {
      const snow = createSnow(canvas, opts)
      let timer: ReturnType<typeof setTimeout>, raf = 0
      const tick = (now: number) => { snow?.draw(now); timer = setTimeout(() => { raf = requestAnimationFrame(tick) }, 45) }
      const halt = () => { clearTimeout(timer); cancelAnimationFrame(raf) }
      const onResize = () => snow?.resize(size())
      const onVis = () => { halt(); if (!document.hidden) { snow?.pause(); raf = requestAnimationFrame(tick) } }
      window.addEventListener('resize', onResize); document.addEventListener('visibilitychange', onVis)
      raf = requestAnimationFrame(tick)
      stop = () => { halt(); window.removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', onVis) }
    }
    return () => { stop(); canvas.remove() }
  }, [])
  return <div ref={ref} aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }} />
}
