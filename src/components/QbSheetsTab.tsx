'use client'
// Onglet « QB NFL » des fiches joueurs (admin) : les quarterbacks AFC et NFC, une fiche par joueur.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/lib/ThemeContext'
import TeamBadge from '@/components/TeamBadge'
import { QB_GROUPS, qbNflTeam } from '@/lib/qbNfl'

type Row = { id: string; team_abbr: string; player_name: string; card_image_recto: string | null; sort_order: number }

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

export default function QbSheetsTab({ wanted, toggleWanted, onChanged }: {
  wanted: Set<string> | null; toggleWanted: (abbr: string) => void; onChanged: () => void
}) {
  const { dark } = useTheme()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [run, setRun] = useState<{ done: number; total: number; failed: string[]; running: boolean } | null>(null)

  const load = async () => {
    const { data } = await supabase.from('player_sheets')
      .select('id, team_abbr, player_name, card_image_recto, sort_order')
      .in('team_abbr', QB_GROUPS.map(g => g.abbr)).order('sort_order', { ascending: true })
    setRows(data || [])
  }
  useEffect(() => { load() }, [])

  const missing = rows ? QB_GROUPS.flatMap(g => g.qbs
    .map(([name], i) => ({ team_abbr: g.abbr as string, player_name: name as string, sort_order: i }))
    .filter(m => !rows.some(r => r.team_abbr === m.team_abbr && key(r.player_name) === key(m.player_name)))) : []

  // Crée les fiches manquantes puis les remplit une par une (stats et historique), comme une « Nouvelle fiche ».
  const createMissing = async () => {
    if (run?.running || !missing.length) return
    setRun({ done: 0, total: missing.length, failed: [], running: true })
    const { data: { user } } = await supabase.auth.getUser()
    const { data: created, error } = await supabase.from('player_sheets')
      .insert(missing.map(m => ({ ...m, user_id: user!.id }))).select('id, player_name')
    if (error || !created) { setRun(null); alert(error?.message || 'Création impossible.'); return }
    await load()
    const failed: string[] = []
    for (const [i, s] of created.entries()) {
      const tok = (await supabase.auth.getSession()).data.session?.access_token
      const res = await fetch('/api/admin/player-sheets-fill', {
        method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ sheetId: s.id }),
      }).catch(() => null)
      if (!res?.ok) failed.push(s.player_name)
      setRun({ done: i + 1, total: created.length, failed: [...failed], running: i + 1 < created.length })
    }
    await load()
    onChanged()
  }

  if (!rows) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Chargement...</div>

  const done = rows.filter(r => r.card_image_recto).length

  return (
    <div>
      <p style={{ fontSize: 13.5, color: '#888', margin: '0 0 12px' }}>
        Les quarterbacks de la tier list (émission). <strong style={{ color: '#1b8a3a' }}>{done}/{rows.length || 32} fiches avec carte</strong>
      </p>
      {(missing.length > 0 || run) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          {missing.length > 0 && (
            <button onClick={createMissing} disabled={!!run?.running} style={{
              padding: '9px 16px', borderRadius: 20, border: 'none', background: '#003DA6', color: '#fff',
              fontWeight: 800, fontSize: 13, cursor: run?.running ? 'wait' : 'pointer', opacity: run?.running ? 0.6 : 1,
            }}>➕ Créer et remplir les {missing.length} fiches manquantes</button>
          )}
          {run && (
            <span style={{ fontSize: 12.5, color: '#888' }}>
              {run.running ? 'Remplissage en cours, garde la page ouverte… ' : 'Terminé. '}{run.done}/{run.total}
              {run.failed.length > 0 && ` · à compléter à la main : ${run.failed.join(', ')}`}
            </span>
          )}
        </div>
      )}
      {QB_GROUPS.map(g => {
        const list = rows.filter(r => r.team_abbr === g.abbr)
        return (
          <section key={g.abbr} style={{ marginBottom: 26 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '12px 16px', borderRadius: 14, background: g.color, color: '#fff', marginBottom: 12 }}>
              <div style={{ fontWeight: 900, fontSize: 19, flex: 1 }}>🏈 {g.name} <span style={{ fontSize: 13, opacity: 0.8 }}>({list.length})</span></div>
              {wanted && (
                <button type="button" onClick={() => toggleWanted(g.abbr)} aria-pressed={wanted.has(g.abbr)} title="Demander les stats cartes (TCDB + eBay) de cette conférence" style={{
                  borderRadius: 10, padding: '7px 12px', fontSize: 12.5, fontWeight: 800, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.6)',
                  background: wanted.has(g.abbr) ? '#fff' : 'transparent', color: wanted.has(g.abbr) ? g.color : '#fff',
                }}>{wanted.has(g.abbr) ? '☑' : '☐'} 💹 Stats cartes</button>
              )}
              <Link href={`/admin/player-sheets/${g.abbr}`} style={{ borderRadius: 10, padding: '7px 12px', fontSize: 12.5, fontWeight: 800, border: '1px solid rgba(255,255,255,0.6)', color: '#fff', textDecoration: 'none' }}>
                Gérer (ordre, rectos, leaders) →
              </Link>
            </div>
            {list.length === 0 ? (
              <div style={{ fontSize: 13, color: '#888', padding: '6px 4px' }}>Aucune fiche pour l’instant : {g.qbs.map(q => q[0]).join(', ')}.</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
                {list.map(s => {
                  const t = qbNflTeam(s.player_name)
                  return (
                    <div key={s.id} style={{
                      position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '18px 10px 12px', borderRadius: 14,
                      background: dark ? '#1a1a1a' : '#fff', border: `1px solid ${s.card_image_recto ? '#1b8a3a66' : dark ? '#2a2a2a' : '#eee'}`, borderTop: `3px solid ${t?.color || g.color}`,
                    }}>
                      {s.card_image_recto && <span title="Carte choisie" style={{ position: 'absolute', top: 6, right: 6, background: '#1b8a3a', color: '#fff', borderRadius: 20, padding: '2px 8px', fontSize: 11, fontWeight: 800 }}>✓</span>}
                      <Link href={`/admin/player-sheets/${g.abbr}/${s.id}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, color: 'inherit', textDecoration: 'none' }}>
                        {t ? <TeamBadge teamId={t.id} size={44} /> : <span style={{ fontSize: 32 }}>🏈</span>}
                        <div style={{ fontSize: 13, fontWeight: 800, textAlign: 'center', lineHeight: 1.25 }}>{s.player_name}</div>
                        <div style={{ fontSize: 11, color: '#888', textAlign: 'center' }}>{t?.name || g.name}</div>
                      </Link>
                      {s.card_image_recto && (
                        <Link href={`/admin/player-sheets/${g.abbr}/${s.id}/presenter`} style={{ padding: '5px 12px', borderRadius: 8, fontSize: 11.5, fontWeight: 800, background: g.color, color: '#fff', textDecoration: 'none' }}>🎬 Présentation</Link>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
