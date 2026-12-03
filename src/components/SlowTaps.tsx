'use client'
// Administration › Vitesse réelle : les appuis lents (plus de 0,2 s) regroupés par page et par élément touché.
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Row = { page: string; device: string; el: string; ev: string; n: number; p75: number; attente: number; calcul: number; affichage: number; memoire: number | null }

export default function SlowTaps({ days, device }: { days: number; device: string }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    let dead = false
    supabase.rpc('web_vitals_slow', { p_days: days }).then(({ data, error }) => {
      if (dead) return
      setErr(error ? error.message : null); setRows((data || []) as Row[])
    })
    return () => { dead = true }
  }, [days])
  const list = (rows || []).filter(r => device === 'tous' || r.device === device)
  const ms = (v: number | null) => v == null ? '—' : v >= 1000 ? (v / 1000).toFixed(1) + ' s' : Math.round(v) + ' ms'
  const cell: React.CSSProperties = { padding: '6px', verticalAlign: 'top' }
  return (
    <section style={{ marginTop: 28 }}>
      <h2 style={{ fontWeight: 900, fontSize: 19, margin: '0 0 4px' }}>👆 Qu’est-ce qui rame ?</h2>
      <p style={{ color: '#888', fontSize: 13.5, margin: '0 0 12px' }}>Les appuis de plus de 0,2 s, par élément touché. « Attente » : le téléphone était déjà occupé. « Calcul » : le code lancé par l’appui. « Affichage » : le temps de redessiner.</p>
      {err && <p style={{ fontSize: 13.5, color: '#c98a12' }}>Détail pas encore disponible : la migration <code>supabase/migrations/20261209_web_vitals_detail.sql</code> n’est pas appliquée ({err}).</p>}
      {!err && rows && list.length === 0 && <p style={{ color: '#888', fontSize: 13.5 }}>Aucun appui lent détaillé pour l’instant.</p>}
      {!err && list.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr style={{ textAlign: 'left', borderBottom: '3px solid #333' }}>{['Page', 'Élément touché', 'Appareil', 'Nombre', 'Délai (75 %)', 'Attente', 'Calcul', 'Affichage', 'Mémoire'].map(h => <th key={h} style={cell}>{h}</th>)}</tr></thead>
            <tbody>{list.map((r, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #ddd' }}>
                <td style={{ ...cell, fontWeight: 800 }}>{r.page}</td>
                <td style={{ ...cell, fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all', maxWidth: 300 }}>{r.el} <span style={{ color: '#888' }}>({r.ev})</span></td>
                <td style={cell}>{r.device}</td><td style={cell}>{r.n}</td><td style={{ ...cell, fontWeight: 800 }}>{ms(r.p75)}</td>
                <td style={cell}>{ms(r.attente)}</td><td style={cell}>{ms(r.calcul)}</td><td style={cell}>{ms(r.affichage)}</td><td style={cell}>{r.memoire ? r.memoire + ' Go' : '—'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  )
}
