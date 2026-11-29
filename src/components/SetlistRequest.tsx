'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  asked: ['Demandée', 'Requested', 'Angefragt', 'Solicitada', 'Richiesta'],
  inprogress: ['En cours', 'In progress', 'In Arbeit', 'En curso', 'In corso'],
  added: ['Ajoutée ✓', 'Added ✓', 'Hinzugefügt ✓', 'Añadida ✓', 'Aggiunta ✓'],
  loginMeToo: ['Connecte-toi pour dire « moi aussi ».', 'Log in to say “me too”.', 'Melde dich an, um „ich auch“ zu sagen.', 'Inicia sesión para decir «yo también».', 'Accedi per dire «anch’io».'],
  notNow: ['Impossible pour le moment.', 'Not possible right now.', 'Im Moment nicht möglich.', 'No es posible por ahora.', 'Non è possibile al momento.'],
  sendFail: ['Envoi impossible, réessaie dans un instant.', 'Could not send, try again in a moment.', 'Senden nicht möglich, versuche es gleich noch einmal.', 'No se pudo enviar, inténtalo de nuevo en un momento.', 'Invio non riuscito, riprova tra un attimo.'],
  missing: ['Il manque une setlist ?', 'Missing a setlist?', 'Fehlt eine Setlist?', '¿Falta una setlist?', 'Manca una setlist?'],
  tellUs: ['Dis-nous laquelle (set, année, marque) et on l’ajoute dès que possible.', 'Tell us which one (set, year, brand) and we’ll add it as soon as possible.', 'Sag uns welche (Set, Jahr, Marke) und wir fügen sie so schnell wie möglich hinzu.', 'Dinos cuál (set, año, marca) y la añadiremos lo antes posible.', 'Dicci quale (set, anno, marca) e la aggiungeremo appena possibile.'],
  sent: ['✓ Demande envoyée, merci !', '✓ Request sent, thank you!', '✓ Anfrage gesendet, danke!', '✓ Solicitud enviada, ¡gracias!', '✓ Richiesta inviata, grazie!'],
  another: ['Une autre', 'Another one', 'Noch eine', 'Otra', 'Un’altra'],
  ask: ['Demander une setlist', 'Request a setlist', 'Setlist anfragen', 'Pedir una setlist', 'Richiedi una setlist'],
  phName: ['Ex : 2023-24 Panini Prizm Euroleague', 'E.g. 2023-24 Panini Prizm Euroleague', 'z. B. 2023-24 Panini Prizm Euroleague', 'Ej.: 2023-24 Panini Prizm Euroleague', 'Es.: 2023-24 Panini Prizm Euroleague'],
  phLink: ['Lien TCDB (facultatif)', 'TCDB link (optional)', 'TCDB-Link (optional)', 'Enlace TCDB (opcional)', 'Link TCDB (facoltativo)'],
  sending: ['Envoi…', 'Sending…', 'Wird gesendet…', 'Enviando…', 'Invio…'],
  submit: ['Envoyer la demande', 'Send request', 'Anfrage senden', 'Enviar solicitud', 'Invia richiesta'],
  cancel: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
  requests: ['Demandes de setlists', 'Setlist requests', 'Setlist-Anfragen', 'Solicitudes de setlists', 'Richieste di setlist'],
  mine: [' · ta demande', ' · your request', ' · deine Anfrage', ' · tu solicitud', ' · la tua richiesta'],
  wantOne: ['{n} membre la veut', '{n} member wants it', '{n} Mitglied möchte sie', '{n} miembro la quiere', '{n} membro la vuole'],
  wantMany: ['{n} membres la veulent', '{n} members want it', '{n} Mitglieder möchten sie', '{n} miembros la quieren', '{n} membri la vogliono'],
  view: ['Voir →', 'View →', 'Ansehen →', 'Ver →', 'Vedi →'],
  meToo: ['✓ Moi aussi', '✓ Me too', '✓ Ich auch', '✓ Yo también', '✓ Anch’io'],
  meTooAdd: ['＋ Moi aussi', '＋ Me too', '＋ Ich auch', '＋ Yo también', '＋ Anch’io'],
})

const SPORTS: [string, string][] = [
  ['nba', 'NBA'], ['euro-basketball', 'Basketball Europe'], ['wnba', 'WNBA'], ['nfl', 'NFL'], ['baseball', 'Baseball'], ['hockey', 'Hockey'],
  ['soccer-international', 'Football'], ['racing', 'Racing'], ['tennis', 'Tennis'], ['wrestling', 'Wrestling'], ['mma', 'MMA'], ['pokemon', 'Pokémon'], ['mtg', 'MTG'], ['non-sport', 'Non-Sport'], ['autre', 'Autre'],
]

// Demande d'ajout d'une setlist manquante : part dans le meme circuit que les retours utilisateurs (admin > signalements + e-mail),
// et (828) apparait dans « Demandes de setlists » : etat, « Moi aussi », notification quand la setlist est ajoutee.
type Req = { id: string; sport: string; name: string; status: 'demandee' | 'en_cours' | 'ajoutee' | 'refusee'; set_id: string | null; votes: number; voted: boolean; mine: boolean }
const STATUS: Record<string, ['asked' | 'inprogress' | 'added', string]> = { demandee: ['asked', '#5b6b8c'], en_cours: ['inprogress', '#c98a12'], ajoutee: ['added', '#1e9e57'] }
export default function SetlistRequest({ defaultSport }: { defaultSport: string }) {
  const T = useT()
  const [open, setOpen] = useState(false)
  const [sport, setSport] = useState(defaultSport)
  const [name, setName] = useState('')
  const [link, setLink] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [reqs, setReqs] = useState<Req[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      const r = await fetch('/api/setlist-requests', { headers: { Authorization: 'Bearer ' + session.access_token } })
      if (r.ok) { const d = await r.json(); setReqs(Array.isArray(d.requests) ? d.requests : []) }
    } catch { /* la liste est un plus : le formulaire marche sans */ }
  }, [])
  useEffect(() => { load() }, [load])

  const vote = async (q: Req) => {
    setBusyId(q.id)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { toast.error(T('loginMeToo')); return }
      const r = await fetch('/api/setlist-requests/' + q.id, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ on: !q.voted }) })
      if (r.ok) { const d = await r.json(); setReqs(list => list.map(x => (x.id === q.id ? { ...x, votes: d.votes, voted: d.voted } : x))) }
    } catch { toast.error(T('notNow')) }
    setBusyId(null)
  }

  const submit = async () => {
    if (name.trim().length < 3) return
    setSending(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const label = SPORTS.find(s => s[0] === sport)?.[1] || sport
      // Message destiné à l'équipe (admin > signalements) : toujours en français, quelle que soit la langue du membre.
      const message = `[Demande de setlist] ${label} : ${name.trim()}${link.trim() ? `
Lien TCDB / source : ${link.trim()}` : ''}`
      const r = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ type: 'suggestion', message, pageUrl: '/setlist' }),
      })
      if (!r.ok) throw new Error()
      // suivi de la demande (828) : en plus du retour envoyé à l'équipe ; sans effet si la fonction n'est pas encore installée
      if (session?.access_token) {
        await fetch('/api/setlist-requests', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ sport, name: name.trim(), link: link.trim() }) }).catch(() => {})
        load()
      }
      setSent(true); setName(''); setLink('')
    } catch { toast.error(T('sendFail')) }
    setSending(false)
  }

  return (
    <div className="sl-req">
      <div className="sl-req-t">{T('missing')}</div>
      <p className="sl-req-p">{T('tellUs')}</p>
      {sent ? (
        <div className="sl-req-ok">{T('sent')} <button type="button" onClick={() => { setSent(false); setOpen(true) }}>{T('another')}</button></div>
      ) : !open ? (
        <button type="button" className="sl-req-btn" onClick={() => setOpen(true)}>{T('ask')}</button>
      ) : (
        <div className="sl-req-form">
          <select value={sport} onChange={e => setSport(e.target.value)}>{SPORTS.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select>
          <input value={name} onChange={e => setName(e.target.value)} placeholder={T('phName')} maxLength={200} />
          <input value={link} onChange={e => setLink(e.target.value)} placeholder={T('phLink')} maxLength={300} />
          <div className="sl-req-act">
            <button type="button" className="sl-req-btn" disabled={sending || name.trim().length < 3} onClick={submit}>{sending ? T('sending') : T('submit')}</button>
            <button type="button" className="sl-req-cancel" onClick={() => setOpen(false)}>{T('cancel')}</button>
          </div>
        </div>
      )}
      {reqs.length > 0 && (
        <div style={{ width: '100%', marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="sl-req-t" style={{ fontSize: 15 }}>{T('requests')}</div>
          {reqs.map(q => {
            const [label, color] = STATUS[q.status] || STATUS.demandee
            const sportLabel = SPORTS.find(x => x[0] === q.sport)?.[1] || q.sport
            return (
              <div key={q.id} style={{ display: 'flex', alignItems: 'center', gap: 10, border: '1px solid rgba(128,128,128,.35)', padding: '8px 10px', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text, #111)', overflowWrap: 'anywhere' }}>{q.name}{q.mine ? T('mine') : ''}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2, #666)' }}>{sportLabel} · {T(q.votes > 1 ? 'wantMany' : 'wantOne', { n: q.votes })}</div>
                </div>
                <span style={{ background: color, color: '#fff', font: '800 10px system-ui', letterSpacing: '.06em', textTransform: 'uppercase', padding: '3px 8px' }}>{T(label)}</span>
                {q.status === 'ajoutee'
                  ? (q.set_id ? <Link href={'/setlist/' + q.set_id} style={{ fontSize: 12, fontWeight: 800 }}>{T('view')}</Link> : null)
                  : <button type="button" className="sl-req-cancel" disabled={busyId === q.id} onClick={() => vote(q)} aria-pressed={q.voted}
                      style={q.voted ? { fontWeight: 800 } : undefined}>{q.voted ? T('meToo') : T('meTooAdd')}</button>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
