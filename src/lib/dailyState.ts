import { supabase } from '@/lib/supabase'

// Parties du jour partagées entre les appareils du même compte (route /api/daily-state). Sans compte connecté, ou si le serveur ne répond pas :
// ces fonctions ne font rien et le jeu continue avec ce qui est gardé dans le navigateur.
export type DailyKind = 'jj' | 'jj-stats' | 'cdj'

async function token() {
  try { return (await supabase.auth.getSession()).data.session?.access_token || '' } catch { return '' }
}

// état enregistré pour ces jours : { [jour]: données }
export async function pullDaily<T = unknown>(kind: DailyKind, days: string[]): Promise<Record<string, T>> {
  const t = await token()
  if (!t) return {}
  try {
    const r = await fetch(`/api/daily-state?kind=${kind}&days=${encodeURIComponent(days.join(','))}`, { headers: { Authorization: 'Bearer ' + t }, cache: 'no-store' })
    if (!r.ok) return {}
    const d = (await r.json()) as { rows?: { day: string; data: T }[] }
    const out: Record<string, T> = {}
    for (const row of d.rows || []) out[row.day] = row.data
    return out
  } catch { return {} }
}

export async function pushDaily(kind: DailyKind, day: string, data: object): Promise<void> {
  const t = await token()
  if (!t) return
  try { await fetch('/api/daily-state', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ kind, day, data }) }) } catch { /* sans importance : l'état reste dans le navigateur */ }
}
