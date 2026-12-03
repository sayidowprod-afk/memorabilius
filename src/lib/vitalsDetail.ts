// Détail d'une réaction lente (INP) : quel genre d'élément a été touché, où passe le temps, sur quel genre d'appareil.
// Jamais de texte ni d'attribut libre : seulement la balise, les classes CSS et le type, pour qu'aucune donnée personnelle ne parte.
type Entry = PerformanceEntry & { processingStart?: number; processingEnd?: number; interactionId?: number; target?: Node | null }

export const describeNode = (node: Node | null | undefined) => {
  let el = node instanceof Element ? node : node?.parentElement ?? null
  const parts: string[] = []
  // l'élément puis, s'il n'a pas de classe, ses parents jusqu'au premier qui en a une
  for (let i = 0; el && i < 4; i++, el = el.parentElement) {
    const cls = [...el.classList].filter(c => /^[a-zA-Z][\w-]{0,30}$/.test(c)).slice(0, 3)
    const type = el instanceof HTMLInputElement || el instanceof HTMLButtonElement ? `[${el.type}]` : ''
    parts.push(el.tagName.toLowerCase() + type + cls.map(c => '.' + c).join(''))
    if (cls.length) break
  }
  return parts.join(' < ').slice(0, 160) || 'élément disparu'
}

export function slowDetail(m: { value: number; entries?: unknown[] }): Record<string, unknown> | null {
  try {
    const list = (m.entries || []) as Entry[]
    if (!list.length) return null
    const e = list.reduce((a, b) => (b.duration > a.duration ? b : a))
    const wait = Math.max(0, (e.processingStart ?? e.startTime) - e.startTime)
    // un appui produit plusieurs événements (pointerdown, pointerup, click) : le calcul est la somme de tous,
    // sinon le code lancé par « click » passerait pour du temps d'affichage
    const spent = (x: Entry) => Math.max(0, (x.processingEnd ?? x.startTime) - (x.processingStart ?? x.startTime))
    const run = Math.min(m.value, list.reduce((s, x) => s + spent(x), 0))
    const main = list.reduce((a, b) => (spent(b) > spent(a) ? b : a))
    const nav = navigator as Navigator & { deviceMemory?: number }
    return {
      el: describeNode(list.find(x => x.target)?.target ?? e.target), ev: main.name,
      wait: Math.round(wait), run: Math.round(run), paint: Math.max(0, Math.round(m.value - wait - run)),
      mem: nav.deviceMemory ?? null, cpu: nav.hardwareConcurrency ?? null,
      season: document.documentElement.getAttribute('data-season'),
    }
  } catch { return null }
}
