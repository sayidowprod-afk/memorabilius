'use client'
// Encadré « Prochaines sorties » (cartes de basket) : les 4 prochaines dates, avec un lien vers le calendrier complet.
// Ne s'affiche pas tant que le calendrier est vide ou indisponible.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import AddToCalendarButton from '@/components/AddToCalendarButton'
import SubscribeCalendarLink from '@/components/SubscribeCalendarLink'
import SetWishlistMatch from '@/components/SetWishlistMatch'
import { releaseEvent } from '@/lib/eventIcs'
import { makeUseT } from '@/lib/i18nFeature'
import { currentLocale } from '@/lib/uiLocale'

const useT = makeUseT({
  today: ['Aujourd’hui', 'Today', 'Heute', 'Hoy', 'Oggi'],
  tomorrow: ['Demain', 'Tomorrow', 'Morgen', 'Mañana', 'Domani'],
  inDays: ['Dans {n} jours', 'In {n} days', 'In {n} Tagen', 'En {n} días', 'Tra {n} giorni'],
  upcoming: ['📅 Prochaines sorties', '📅 Upcoming releases', '📅 Kommende Neuerscheinungen', '📅 Próximos lanzamientos', '📅 Prossime uscite'],
  ariaUp: ['Prochaines sorties de cartes', 'Upcoming card releases', 'Kommende Kartenneuerscheinungen', 'Próximos lanzamientos de cartas', 'Prossime uscite di carte'],
  addAllTitle: ['Ajoute toutes les sorties à ton agenda ; il se met ensuite à jour tout seul', 'Add all releases to your calendar; it then updates itself', 'Füge alle Neuerscheinungen zu deinem Kalender hinzu; er aktualisiert sich danach von selbst', 'Añade todos los lanzamientos a tu agenda; luego se actualiza solo', 'Aggiungi tutte le uscite alla tua agenda; poi si aggiorna da solo'],
  addAll: ['📅 Tout ajouter', '📅 Add all', '📅 Alle hinzufügen', '📅 Añadir todo', '📅 Aggiungi tutto'],
  fullCal: ['Tout le calendrier →', 'Full calendar →', 'Ganzer Kalender →', 'Todo el calendario →', 'Tutto il calendario →'],
  addOne: ['📅 Ajouter', '📅 Add', '📅 Hinzufügen', '📅 Añadir', '📅 Aggiungi'],
  checklist: ['Checklist →', 'Checklist →', 'Checkliste →', 'Checklist →', 'Checklist →'],
})
type TFn = ReturnType<typeof useT>

type Row = { name: string; release_date: string; formats: string[] | null; source_url?: string | null; set_id?: string | null }


function relative(iso: string, T: TFn): string {
  const now = new Date()
  const t = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const n = Math.round((new Date(iso + 'T00:00:00Z').getTime() - t) / 86400000)
  if (n === 0) return T('today')
  if (n === 1) return T('tomorrow')
  return T('inDays', { n })
}

export default function UpcomingReleases() {
  const T = useT()
  const [rows, setRows] = useState<Row[] | null>(null)

  useEffect(() => {
    let alive = true
    const today = new Date().toISOString().slice(0, 10)
    // set_id (lien vers la checklist) : si la colonne n'existe pas encore, on réessaie sans elle
    const q = (cols: string) => supabase.from('card_releases').select(cols).gte('release_date', today).order('release_date').limit(4)
    q('name, release_date, formats, source_url, set_id')
      .then(async ({ data, error }) => {
        if (!error) return data
        const r2 = await q('name, release_date, formats, source_url')
        return r2.error ? [] : r2.data
      })
      .then(data => { if (alive) setRows((data as unknown as Row[] | null) ?? []) })
    return () => { alive = false }
  }, [])

  if (!rows || rows.length === 0) return null
  return (
    <section className="da-sortbloc" aria-label={T('ariaUp')}>
      <div className="da-sortbloc-head">
        <h2>{T('upcoming')}</h2>
        <span style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <SubscribeCalendarLink title={T('addAllTitle')}>{T('addAll')}</SubscribeCalendarLink>
          <Link href="/sorties">{T('fullCal')}</Link>
        </span>
      </div>
      {rows.map(r => {
        const d = new Date(r.release_date + 'T00:00:00Z')
        return (
          <div key={r.name + r.release_date} className="da-sortbloc-row">
            <div className="da-sortbloc-date"><b>{d.getUTCDate()}</b><span>{d.toLocaleDateString(currentLocale(), { month: 'short', timeZone: 'UTC' })}</span></div>
            <div style={{ minWidth: 0 }}>
              <div className="da-sortbloc-name">{r.name}</div>
              <div className="da-sortbloc-sub"><span>{relative(r.release_date, T)}</span>{r.formats && r.formats.length > 0 ? ` · ${r.formats.join(' · ')}` : ''}</div>
              <div className="da-sortbloc-act">
                <AddToCalendarButton className="da-sortbloc-btn" ev={releaseEvent(r)} serverUrl={`/api/sorties/ics/une?date=${r.release_date}&name=${encodeURIComponent(r.name)}`} filename="sortie-cartes.ics">{T('addOne')}</AddToCalendarButton>
                {r.set_id && <Link href={`/setlist/${r.set_id}`}>{T('checklist')}</Link>}
              </div>
              {r.set_id && <SetWishlistMatch setId={r.set_id} className="da-sortbloc-sub" />}
            </div>
          </div>
        )
      })}
    </section>
  )
}
