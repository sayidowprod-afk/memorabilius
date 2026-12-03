// Neige dessinée hors du fil principal : la page n'a plus rien à recalculer pour elle.
import { createSnow, type SnowOpts, type SnowSize } from './snowSim'

type Msg = { type: 'start'; canvas: OffscreenCanvas; opts: SnowOpts } | { type: 'resize'; size: SnowSize } | { type: 'visible'; value: boolean }

const scope = self as unknown as { onmessage: ((e: MessageEvent<Msg>) => void) | null; requestAnimationFrame?: (cb: (t: number) => void) => number }
const next = (cb: (t: number) => void) => scope.requestAnimationFrame ? scope.requestAnimationFrame(cb) : setTimeout(() => cb(performance.now()), 33)

let snow: ReturnType<typeof createSnow> = null
let running = false
let turn = 0
const run = () => {
  const mine = ++turn
  const tick = (now: number) => { if (mine !== turn || !running || !snow) return; snow.draw(now); next(tick) }
  next(tick)
}

scope.onmessage = e => {
  const m = e.data
  if (m.type === 'start') { snow = createSnow(m.canvas, m.opts); running = true; run() }
  else if (m.type === 'resize') snow?.resize(m.size)
  else if (m.type === 'visible') { running = m.value; if (running) { snow?.pause(); run() } }
}
