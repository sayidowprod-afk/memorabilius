import { RARITY_COLOR, type PackCard } from '@/lib/packs'
import { packsText, rarityKey } from '@/lib/packsI18n'
import type { Lang } from '@/lib/LangContext'

// Affiche d'un tirage (1080 x 1350) : les cartes bien présentées, à envoyer sur Discord ou TikTok.
async function bmp(url: string): Promise<ImageBitmap | null> {
  try { const r = await fetch(url, { mode: 'cors' }); return r.ok ? await createImageBitmap(await r.blob()) : null } catch { return null }
}
export async function makePoster(cards: PackCard[], pseudo: string, lang: Lang = 'fr'): Promise<Blob | null> {
  const W = 1080, H = 1350
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d'); if (!x) return null
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0d2257'); g.addColorStop(1, '#030816'); x.fillStyle = g; x.fillRect(0, 0, W, H)
  const best = cards.reduce((m: number, k) => Math.max(m, k.rarity), 1) as 1 | 2 | 3 | 4 | 5
  const glow = x.createRadialGradient(W / 2, 560, 0, W / 2, 560, 760); glow.addColorStop(0, RARITY_COLOR[best] + '55'); glow.addColorStop(1, 'transparent'); x.fillStyle = glow; x.fillRect(0, 0, W, H)
  try { await document.fonts.load("400 60px Surfquest") } catch { /* police de repli */ }
  const DISPLAY = "Surfquest, Impact, 'Arial Narrow', sans-serif"
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'
  x.font = `400 86px ${DISPLAY}`; x.fillText(packsText(lang, 'posterOpened', { p: pseudo.toUpperCase().slice(0, 18) }), W / 2, 120, W - 80)
  x.font = `800 30px system-ui, sans-serif`; x.fillStyle = RARITY_COLOR[best]; x.fillText(packsText(lang, 'posterBest', { r: packsText(lang, rarityKey(best)).toUpperCase() }), W / 2, 175)
  const imgs = await Promise.all(cards.map(k => bmp(k.img)))
  const cw = 300, ch = 420, gap = 30, cols = 3, left = (W - (cols * cw + (cols - 1) * gap)) / 2
  cards.forEach((k, i) => {
    const cx = left + (i % cols) * (cw + gap), cy = 230 + Math.floor(i / cols) * (ch + 90)
    x.fillStyle = '#060f2c'; x.fillRect(cx, cy, cw, ch)
    const b = imgs[i]
    if (k.member) {
      // carte « Collectionneur » : fond violet, photo en médaillon (initiales sans photo)
      const f = x.createLinearGradient(0, cy, 0, cy + ch); f.addColorStop(0, '#2a0f55'); f.addColorStop(1, '#120825'); x.fillStyle = f; x.fillRect(cx, cy, cw, ch)
      const ox = cx + cw / 2, oy = cy + ch / 2 - 10, rr = 100
      x.save(); x.beginPath(); x.arc(ox, oy, rr, 0, Math.PI * 2); x.clip(); x.fillStyle = '#6d2fb5'; x.fillRect(ox - rr, oy - rr, rr * 2, rr * 2)
      if (b) { const e = Math.max((rr * 2) / b.width, (rr * 2) / b.height); x.drawImage(b, ox - (b.width * e) / 2, oy - (b.height * e) / 2, b.width * e, b.height * e) }
      else { x.fillStyle = '#e9d2ff'; x.font = `400 90px ${DISPLAY}`; x.fillText(k.player.slice(0, 2).toUpperCase(), ox, oy + 32) }
      x.restore(); x.beginPath(); x.arc(ox, oy, rr, 0, Math.PI * 2); x.lineWidth = 8; x.strokeStyle = '#e7b8ff'; x.stroke()
      x.fillStyle = '#f2e2ff'; x.font = `400 40px ${DISPLAY}`; x.fillText(packsText(lang, 'collector').toUpperCase(), ox, cy + 60, cw - 20)
    } else if (b) {
      x.save(); x.beginPath(); x.rect(cx, cy, cw, ch); x.clip()
      if (b.width > b.height * 1.05) { x.translate(cx + cw / 2, cy + ch / 2); x.rotate(Math.PI / 2); const f = Math.min(ch / b.width, cw / b.height); x.drawImage(b, -b.width * f / 2, -b.height * f / 2, b.width * f, b.height * f) }
      else { const f = Math.min(cw / b.width, ch / b.height); x.drawImage(b, cx + (cw - b.width * f) / 2, cy + (ch - b.height * f) / 2, b.width * f, b.height * f) }
      x.restore()
    }
    x.lineWidth = 8; x.strokeStyle = RARITY_COLOR[k.rarity]; x.strokeRect(cx, cy, cw, ch)
    x.fillStyle = RARITY_COLOR[k.rarity]; x.fillRect(cx, cy + ch - 34, cw, 34); x.fillStyle = '#07143a'; x.font = '800 20px system-ui, sans-serif'; x.fillText(packsText(lang, rarityKey(k.rarity)).toUpperCase(), cx + cw / 2, cy + ch - 11)
    x.fillStyle = '#fff'; x.font = '700 26px system-ui, sans-serif'; x.fillText(k.player.slice(0, 22), cx + cw / 2, cy + ch + 40, cw)
  })
  x.fillStyle = '#fdb927'; x.font = `400 52px ${DISPLAY}`; x.fillText(packsText(lang, 'posterFoot'), W / 2, H - 50, W - 60)
  return await new Promise(res => c.toBlob(b => res(b), 'image/png'))
}
