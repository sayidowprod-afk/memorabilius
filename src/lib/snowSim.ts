// La neige du thème de Noël : mêmes flocons, qu'ils soient dessinés par un fil à part (snow.worker.ts) ou, à défaut, par la page.
export type SnowSize = { w: number; h: number; dpr: number }
export type SnowOpts = SnowSize & { small: boolean; native: boolean }
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
type Canvas = HTMLCanvasElement | OffscreenCanvas

export function createSnow(canvas: Canvas, opts: SnowOpts) {
  const x = canvas.getContext('2d') as Ctx | null
  if (!x) return null
  let { w, h } = opts
  const resize = (s: SnowSize) => { w = s.w; h = s.h; canvas.width = Math.round(s.w * s.dpr); canvas.height = Math.round(s.h * s.dpr); x.setTransform(s.dpr, 0, 0, s.dpr, 0, 0) }
  resize(opts)
  const { small, native } = opts // téléphone ou app : moins de flocons, plus fins, pas de gros flocons flous (ils font des taches sur un petit écran)
  const n = native ? 26 : small ? 34 : 120
  const flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: small ? 0.9 + Math.random() * 1.6 : 1.2 + Math.random() * 3, v: 28 + Math.random() * 52, a: Math.random() * Math.PI * 2, s: 0.4 + Math.random() * 0.9, o: 0.45 + Math.random() * 0.5 }))
  for (let i = 0; i < (small ? 0 : 12); i++) flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 4 + Math.random() * 3, v: 70 + Math.random() * 50, a: Math.random() * Math.PI * 2, s: 0.3 + Math.random() * 0.5, o: 0.18 + Math.random() * 0.14 }) // gros flocons flous au premier plan
  let t0 = 0
  const gap = small ? 1000 / 30 : 0 // 30 images par seconde sur petit écran (batterie)
  const draw = (now: number) => {
    if (t0 && now - t0 < gap - 2) return
    const dt = t0 ? Math.min(0.05, (now - t0) / 1000) : 0; t0 = now
    x.clearRect(0, 0, w, h)
    for (const f of flakes) {
      f.y += f.v * dt; f.a += f.s * dt; f.x += Math.sin(f.a) * 18 * dt
      if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w }
      x.beginPath(); x.fillStyle = `rgba(255,255,255,${f.o})`; x.arc(f.x, f.y, f.r, 0, Math.PI * 2); x.fill()
    }
  }
  return { draw, resize, pause: () => { t0 = 0 } }
}
