'use client'
import { useRef, useCallback, useEffect, useState } from 'react'
import { useTheme } from '@/lib/ThemeContext'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  couvertureArriere: ['Couverture arrière', 'Back cover', 'Rückseite des Covers', 'Contraportada', 'Quarta di copertina'],
  glisserScrollPourZoomer: ['Glisser · Scroll pour zoomer · Double-clic pour reset', 'Drag · Scroll to zoom · Double-click to reset', 'Ziehen · Scrollen zum Zoomen · Doppelklick zum Zurücksetzen', 'Arrastrar · Rueda para hacer zoom · Doble clic para restablecer', 'Trascina · Scorri per zoomare · Doppio clic per reimpostare'],
  fermer: ['📕 Fermer', '📕 Close', '📕 Schließen', '📕 Cerrar', '📕 Chiudi'],
  ouvrir: ['📖 Ouvrir', '📖 Open', '📖 Öffnen', '📖 Abrir', '📖 Apri'],
})
type TFn = ReturnType<typeof useT>

// Couleur dominante d'une image (échantillon 32×32, classes de 4 bits par canaux, sans blanc ni noir purs) ; null si l'image n'est pas lisible (CORS, erreur)
function dominantColor(url: string): Promise<[number, number, number] | null> {
  return new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = 32; c.height = 32
        const ctx = c.getContext('2d'); if (!ctx) return resolve(null)
        ctx.drawImage(img, 0, 0, 32, 32)
        const d = ctx.getImageData(0, 0, 32, 32).data
        const bins = new Map<number, { n: number; r: number; g: number; b: number }>()
        for (let i = 0; i < d.length; i += 4) {
          const R = d[i], G = d[i + 1], B = d[i + 2]
          const mx = Math.max(R, G, B), mn = Math.min(R, G, B)
          if (mx < 28 || mn > 232) continue
          const k = ((R >> 4) << 8) | ((G >> 4) << 4) | (B >> 4)
          const w = 1 + (mx - mn) / 64 // les couleurs vives pèsent plus que les gris
          const e = bins.get(k) ?? { n: 0, r: 0, g: 0, b: 0 }
          e.n += w; e.r += R * w; e.g += G * w; e.b += B * w; bins.set(k, e)
        }
        let best: { n: number; r: number; g: number; b: number } | null = null
        for (const e of bins.values()) if (!best || e.n > best.n) best = e
        resolve(best ? [Math.round(best.r / best.n), Math.round(best.g / best.n), Math.round(best.b / best.n)] : null)
      } catch { resolve(null) }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
}
const rgb = (c: [number, number, number], k = 1) => `rgb(${Math.round(c[0] * k)}, ${Math.round(c[1] * k)}, ${Math.round(c[2] * k)})`

interface Props {
  frontCover: string
  backCover: string
  interiorLeft?: string
  interiorRight?: string
  accent: string
  horizontal?: boolean // couverture en paysage (sinon portrait)
  patch?: boolean // booklet patch : plus épais (comme les cartes patch)
}

export default function BookletViewer({ frontCover, backCover, interiorLeft, interiorRight, accent, horizontal, patch }: Props) {
  const T = useT()
  const { dark } = useTheme()
  const [open, setOpen] = useState(false)
  const [edgeCols, setEdgeCols] = useState<{ f: [number, number, number] | null; b: [number, number, number] | null }>({ f: null, b: null })
  useEffect(() => {
    let off = false
    Promise.all([dominantColor(frontCover), dominantColor(backCover)]).then(([f, b]) => { if (!off) setEdgeCols({ f, b }) })
    return () => { off = true }
  }, [frontCover, backCover])

  const rotX = useRef(0)
  const rotY = useRef(0)
  const scale = useRef(1)
  const isDragging = useRef(false)
  const lastX = useRef(0)
  const lastY = useRef(0)
  const lastTap = useRef(0)
  const cardRef = useRef<HTMLDivElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const zoneRef = useRef<HTMLDivElement>(null)
  const fit = useRef(1)
  const rafRef = useRef<number>(0)
  const touch1 = useRef({ x: 0, y: 0 })
  const lastDist = useRef(0)

  const applyTransform = useCallback(() => {
    if (cardRef.current) cardRef.current.style.transform = `rotateX(${rotX.current}deg) rotateY(${rotY.current}deg)`
    if (wrapRef.current) wrapRef.current.style.transform = `scale(${scale.current * fit.current})`
  }, [])

  const reset = useCallback(() => {
    rotX.current = 0; rotY.current = 0; scale.current = 1
    applyTransform()
  }, [applyTransform])

  // reduit le booklet pour qu'il tienne dans la zone (telephone : ferme 300-420 px, ouvert jusqu'a 848 px)
  const fullW = (open ? (horizontal ? 848 : 608) : (horizontal ? 420 : 300))
  useEffect(() => {
    const el = zoneRef.current
    if (!el) return
    const calc = () => { fit.current = Math.min(1, Math.max(0.3, Math.min((el.clientWidth - 32) / fullW, (el.clientHeight - 72) / (horizontal ? 300 : 420)))); applyTransform() }
    calc()
    const ro = new ResizeObserver(calc); ro.observe(el)
    return () => ro.disconnect()
  }, [fullW, horizontal, applyTransform])

  useEffect(() => { reset() }, [open, reset])

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault(); isDragging.current = true
    lastX.current = e.clientX; lastY.current = e.clientY
  }, [])

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging.current) return
    e.preventDefault()
    rotY.current += (e.clientX - lastX.current) * 0.4
    rotX.current -= (e.clientY - lastY.current) * 0.4
    lastX.current = e.clientX; lastY.current = e.clientY
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(applyTransform)
  }, [applyTransform])

  const onMouseUp = useCallback(() => { isDragging.current = false }, [])

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    scale.current = Math.min(Math.max(0.5, scale.current - e.deltaY * 0.001), 4)
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(applyTransform)
  }, [applyTransform])

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    if (e.touches.length === 1) {
      touch1.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      const now = Date.now()
      if (now - lastTap.current < 300) reset()
      lastTap.current = now
    } else if (e.touches.length === 2) {
      lastDist.current = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
    }
  }, [reset])

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    if (e.touches.length === 1) {
      rotY.current += (e.touches[0].clientX - touch1.current.x) * 0.4
      rotX.current -= (e.touches[0].clientY - touch1.current.y) * 0.4
      touch1.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(applyTransform)
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
      scale.current = Math.min(Math.max(0.5, scale.current * (dist / lastDist.current)), 4)
      lastDist.current = dist
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(applyTransform)
    }
  }, [applyTransform])

  useEffect(() => {
    const prevent = (e: Event) => { if (isDragging.current) e.preventDefault() }
    document.addEventListener('selectstart', prevent)
    document.addEventListener('mouseup', () => { isDragging.current = false })
    return () => { document.removeEventListener('selectstart', prevent); cancelAnimationFrame(rafRef.current) }
  }, [])

  const shadow = '0 20px 60px rgba(0,0,0,0.35)'
  // Tranches : crème partout, sauf la tranche gauche (dos) qui prend les couleurs dominantes des couvertures (arrière → avant) ; à défaut, crème
  const CREAM = '#f4f1e6'
  const fc = edgeCols.f, bc = edgeCols.b
  const mid: [number, number, number] | null = fc && bc ? [(fc[0] + bc[0]) / 2, (fc[1] + bc[1]) / 2, (fc[2] + bc[2]) / 2] : (fc ?? bc)
  const colFront = fc ? rgb(fc, 0.9) : (bc ? rgb(bc, 0.9) : CREAM)
  const colBack = bc ? rgb(bc, 0.9) : colFront
  const colMid = mid ? rgb(mid, 0.9) : CREAM
  const edgeBg = (i: number) => i === 0 && !open ? `linear-gradient(to right, ${colBack}, ${colFront})` : CREAM
  const zoneBg = dark ? '#111' : '#f8f8f8'

  // Dimensions : fermé = carte portrait, ouvert = double page paysage
  const closedW = horizontal ? 420 : 300, closedH = horizontal ? 300 : 420
  const half = (patch ? 6 : 3) * (open ? 1 : 2) // ouvert = épaisseur d'une carte (6 px si patch, 3 sinon), fermé = 2 fois ça ; demi-épaisseur : mêmes faces avant/arrière décalées + 4 tranches que les cartes de la galerie
  const openW = closedW * 2 + 8, openH = closedH // ouvert : deux cartes entieres cote a cote

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      <div
        ref={zoneRef}
        style={{ flex: 1, minHeight: 360, borderRadius: 14, overflow: 'hidden', background: `radial-gradient(circle at 50% 45%, ${dark ? 'rgba(47,107,255,.22)' : 'rgba(0,61,166,.10)'} 0%, ${zoneBg} 72%)`, paddingBottom: 28, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: 2000, cursor: 'grab', userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none', position: 'relative' }}
        onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
        onDoubleClick={reset} onWheel={onWheel}
        onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={() => { isDragging.current = false }}
      >
        <div ref={wrapRef} style={{ willChange: 'transform' }}>
          <div ref={cardRef} style={{ willChange: 'transform', transformStyle: 'preserve-3d', position: 'relative', width: open ? openW : closedW, height: open ? openH : closedH }}>

            {/* Tranches et doublure : l'épaisseur du carton, comme les autres cartes (pas de vide entre les faces à la rotation) */}
            {[
              { left: -half, top: 0, bottom: 0, width: half * 2, transform: 'rotateY(-90deg)' },
              { right: -half, top: 0, bottom: 0, width: half * 2, transform: 'rotateY(90deg)' },
              { left: 0, right: 0, top: -half, height: half * 2, transform: 'rotateX(90deg)' },
              { left: 0, right: 0, bottom: -half, height: half * 2, transform: 'rotateX(-90deg)' },
            ].map((e, i) => <div key={i} style={{ position: 'absolute', ...e, transformOrigin: 'center center', background: edgeBg(i), backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }} />)}
            <div style={{ position: 'absolute', inset: 0, background: CREAM, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: `translateZ(${-half}px)` }} />
            <div style={{ position: 'absolute', inset: 0, background: CREAM, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: `rotateY(180deg) translateZ(${-half}px)` }} />

            {open && interiorLeft && interiorRight ? (<>
              {/* Face avant ouverte : pages intérieures (uploadées en paysage — pas de rotation) */}
              <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: `translateZ(${half}px)`, boxShadow: shadow, display: 'flex' }}>
                <div style={{ width: '50%', height: '100%', overflow: 'hidden', position: 'relative', background: '#fff' }}>
                  <img src={interiorLeft} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} alt="Page gauche" />
                  <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 16, background: 'linear-gradient(to right, transparent, rgba(0,0,0,0.22))' }} />
                </div>
                {/* Reliure */}
                <div style={{ width: 8, flexShrink: 0, background: 'linear-gradient(to right, #444, #aaa, #444)' }} />
                <div style={{ width: 'calc(50% - 4px)', height: '100%', overflow: 'hidden', position: 'relative', background: '#fff' }}>
                  <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 16, background: 'linear-gradient(to left, transparent, rgba(0,0,0,0.12))' }} />
                  <img src={interiorRight} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} alt="Page droite" />
                </div>
              </div>
              {/* Face arrière ouverte : couvertures portrait → rotations pour paysage */}
              <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: `rotateY(180deg) translateZ(${half}px)`, boxShadow: shadow, display: 'flex' }}>
                <div style={{ width: '50%', height: '100%', overflow: 'hidden', position: 'relative' }}>
                  <img src={backCover} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} alt={T('couvertureArriere')} />
                </div>
                <div style={{ width: 8, flexShrink: 0, background: 'linear-gradient(to right, #444, #aaa, #444)' }} />
                <div style={{ width: 'calc(50% - 4px)', height: '100%', overflow: 'hidden', position: 'relative' }}>
                  <img src={frontCover} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} alt="Couverture avant" />
                </div>
              </div>
            </>) : (<>
              {/* Face avant fermée : couverture avant */}
              <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: `translateZ(${half}px)`, boxShadow: shadow, overflow: 'hidden' }}>
                <img src={frontCover} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} alt="Couverture avant" />
              </div>
              {/* Face arrière fermée : couverture arrière */}
              <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: `rotateY(180deg) translateZ(${half}px)`, boxShadow: shadow, overflow: 'hidden' }}>
                <img src={backCover} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} alt={T('couvertureArriere')} />
              </div>
            </>)}

          </div>
        </div>

        <p style={{ position: 'absolute', bottom: 8, left: 12, right: 12, textAlign: 'center', margin: 0, fontSize: 10, color: dark ? '#8d9ac9' : '#667', pointerEvents: 'none' }}>
          {T('glisserScrollPourZoomer')}
        </p>
      </div>

      {interiorLeft && interiorRight && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 16px', borderTop: `1px solid ${dark ? '#2a2a2a' : '#eee'}` }}>
          <button
            onClick={() => setOpen(o => !o)}
            style={{ background: open ? accent : (dark ? '#333' : '#f0f0f0'), color: open ? 'white' : (dark ? '#eee' : '#333'), border: 'none', borderRadius: 20, padding: '8px 24px', fontWeight: 800, fontSize: 13, cursor: 'pointer', transition: '0.2s' }}
          >
            {open ? T('fermer') : T('ouvrir')}
          </button>
        </div>
      )}
    </div>
  )
}
