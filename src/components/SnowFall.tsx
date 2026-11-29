'use client'
// Neige légère pendant le thème de Noël (html[data-season="noel"]) : un seul canvas fixe, sans interaction, arrêté si l'onglet est caché
// ou si l'appareil demande de réduire les animations.
import { useEffect, useRef } from 'react'

export default function SnowFall() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = document.documentElement
    if (el.getAttribute('data-season') !== 'noel') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current; if (!c) return
    const x = c.getContext('2d'); if (!x) return
    let w = 0, h = 0, raf = 0, t0 = performance.now()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => { w = window.innerWidth; h = window.innerHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0) }
    resize(); window.addEventListener('resize', resize)
    const native = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
    const small = w < 700 // téléphone ou app : moins de flocons, plus fins, pas de gros flocons flous (ils font des taches sur un petit écran)
    const n = native ? 26 : small ? 34 : 120
    const flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: small ? 0.9 + Math.random() * 1.6 : 1.2 + Math.random() * 3, v: 28 + Math.random() * 52, a: Math.random() * Math.PI * 2, s: 0.4 + Math.random() * 0.9, o: 0.45 + Math.random() * 0.5 }))
    for (let i = 0; i < (small ? 0 : 12); i++) flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 4 + Math.random() * 3, v: 70 + Math.random() * 50, a: Math.random() * Math.PI * 2, s: 0.3 + Math.random() * 0.5, o: 0.18 + Math.random() * 0.14 }) // gros flocons flous au premier plan
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - t0) / 1000); t0 = now
      x.clearRect(0, 0, w, h)
      for (const f of flakes) {
        f.y += f.v * dt; f.a += f.s * dt; f.x += Math.sin(f.a) * 18 * dt
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w }
        x.beginPath(); x.fillStyle = `rgba(255,255,255,${f.o})`; x.arc(f.x, f.y, f.r, 0, Math.PI * 2); x.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden) { t0 = performance.now(); raf = requestAnimationFrame(tick) } }
    document.addEventListener('visibilitychange', onVis)
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', onVis) }
  }, [])
  return <canvas ref={ref} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }} />
}
