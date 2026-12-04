'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { SPORT_LABEL } from '@/lib/packs'

interface State {
  installed: boolean
  info?: { total: number; rarity: Record<string, number>; bySport: Record<string, Record<string, number>> } | null
  requested_at?: string | null; tried_at?: string | null; rebuilt_at?: string | null
  duration_ms?: number | null; last_error?: string | null; refus?: number
}
const RARETES = ['Commune', 'Peu commune', 'Rare', 'Épique', 'Légendaire']
const nb = (n: number) => n.toLocaleString('fr-FR')
const quand = (d?: string | null) => d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }) : 'jamais'

export default function AdminPacks() {
  const [d, setD] = useState<State | null>(null)
  const [err, setErr] = useState('')
  const [sending, setSending] = useState(false)

  const call = useCallback(async (method: 'GET' | 'POST') => {
    const { data: { session } } = await supabase.auth.getSession()
    const r = await fetch('/api/admin/packs', { method, headers: { Authorization: 'Bearer ' + (session?.access_token || '') }, signal: AbortSignal.timeout(30000) })
    if (r.status === 403) throw new Error('Accès réservé aux admins.')
    if (!r.ok) throw new Error('Erreur ' + r.status + '. Réessaie dans un instant.')
    return r.json()
  }, [])
  const [bloque, setBloque] = useState(false)   // demande en attente depuis trop longtemps
  const load = useCallback(() => call('GET').then((x: State) => {
    setD(x); setErr('')
    setBloque(!!x.requested_at && (!x.tried_at || x.requested_at > x.tried_at) && Date.now() - new Date(x.requested_at).getTime() > 12 * 60000)
  }).catch(e => setErr(e.message)), [call])

  const pending = !!d?.requested_at && (!d.tried_at || d.requested_at > d.tried_at)
  useEffect(() => { load() }, [load])
  useEffect(() => { if (!pending) return; const t = setInterval(load, 30000); return () => clearInterval(t) }, [pending, load])

  const refresh = async () => {
    setSending(true)
    try { await call('POST'); await load() } catch (e) { setErr((e as Error).message) }
    setSending(false)
  }

  const sports = Object.entries(d?.info?.bySport || {}).map(([sp, r]) => [sp, Object.values(r).reduce((x, y) => x + y, 0)] as const).sort((a, b) => b[1] - a[1])
  const td: React.CSSProperties = { padding: '7px 10px', fontSize: 13, borderBottom: '1px solid rgba(128,128,128,.2)' }
  const h3: React.CSSProperties = { fontSize: 18, fontWeight: 900, margin: '24px 0 6px' }

  return (
    <div style={{ maxWidth: 760, margin: '30px auto', padding: '0 16px 60px' }}>
      <Link href="/admin" style={{ fontSize: 13 }}>← Admin</Link>
      <h1 style={{ fontWeight: 900, fontSize: 26, margin: '10px 0 6px' }}>🎁 Jeu des packs</h1>
      {err && <p role="alert" style={{ color: '#c0392b' }}>{err}</p>}
      {!d && !err && <p>Chargement…</p>}
      {d && !d.installed && <p>La mise à jour de la base (migration 20261218_packs_toutes_cartes.sql) n’a pas encore été lancée.</p>}
      {d?.installed && <>
        <p style={{ fontSize: 14 }}>
          Les nouvelles cartes entrent dans le jeu toutes seules chaque nuit. Le bouton sert à les ajouter sans attendre.
          Une carte supprimée, rendue privée ou retirée par son propriétaire disparaît immédiatement.
        </p>
        <button type="button" onClick={refresh} disabled={sending || pending} style={{ background: '#003DA6', color: '#fff', border: 'none', borderRadius: 10, padding: '11px 20px', fontSize: 14, fontWeight: 800, cursor: sending || pending ? 'default' : 'pointer', opacity: sending || pending ? .6 : 1 }}>{pending ? 'Mise à jour en attente (moins de 5 minutes)…' : 'Mettre à jour le jeu'}</button>
        {bloque && <p role="alert" style={{ color: '#c0392b', fontSize: 13 }}>La demande attend depuis plus de 10 minutes : soit la mise à jour est encore en cours, soit la tâche planifiée (pg_cron) n’est pas active dans Supabase.</p>}
        <p style={{ fontSize: 13 }}>
          Dernière mise à jour réussie : <strong>{quand(d.rebuilt_at)}</strong>
          {d.duration_ms != null && ` (${Math.round(d.duration_ms / 1000)} s)`}
          <br />Membres ayant retiré leurs cartes : <strong>{nb(d.refus || 0)}</strong>
        </p>
        {d.last_error && <p role="alert" style={{ color: '#c0392b', fontSize: 13 }}>La dernière tentative ({quand(d.tried_at)}) a échoué : {d.last_error}</p>}
        {d.info && <>
          <h3 style={h3}>{nb(d.info.total)} cartes dans le jeu</h3>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}><tbody>
            {RARETES.map((n, i) => <tr key={n}><td style={td}>{n}</td><td style={{ ...td, textAlign: 'right' }}>{nb(d.info!.rarity?.[String(i + 1)] || 0)}</td></tr>)}
          </tbody></table>
          <h3 style={h3}>Par thème</h3>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}><tbody>
            {sports.map(([sp, n]) => <tr key={sp}><td style={td}>{SPORT_LABEL[sp] || sp}</td><td style={{ ...td, textAlign: 'right' }}>{nb(n)}</td></tr>)}
          </tbody></table>
          <p style={{ fontSize: 12, opacity: .75 }}>Les cartes dont le thème n’a pas pu être reconnu sortent dans les packs mixtes uniquement.</p>
        </>}
      </>}
    </div>
  )
}
