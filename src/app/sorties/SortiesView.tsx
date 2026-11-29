'use client'
import Link from 'next/link'
import AddToCalendarButton from '@/components/AddToCalendarButton'
import SubscribeCalendarLink from '@/components/SubscribeCalendarLink'
import SetWishlistMatch from '@/components/SetWishlistMatch'
import { releaseEvent } from '@/lib/eventIcs'
import { makeUseT } from '@/lib/i18nFeature'
import { currentLocale } from '@/lib/uiLocale'

export type Row = { name: string; release_date: string; formats: string[] | null; source_url: string | null; set_id?: number | null }

const useT = makeUseT({
  title: ['Sorties de cartes', 'Card releases', 'Karten-Veröffentlichungen', 'Lanzamientos de cartas', 'Uscite di carte'],
  subtitle: ['Les prochaines sorties de produits de basket (Panini, Topps…), mises à jour automatiquement chaque semaine.', 'Upcoming basketball product releases (Panini, Topps…), updated automatically every week.', 'Die nächsten Basketball-Produktveröffentlichungen (Panini, Topps…), jede Woche automatisch aktualisiert.', 'Los próximos lanzamientos de productos de baloncesto (Panini, Topps…), actualizados automáticamente cada semana.', 'Le prossime uscite di prodotti di basket (Panini, Topps…), aggiornate automaticamente ogni settimana.'],
  addToCal: ['Ajouter à mon agenda', 'Add to my calendar', 'Zu meinem Kalender hinzufügen', 'Añadir a mi agenda', 'Aggiungi alla mia agenda'],
  calAuto: ['L’agenda se met à jour tout seul.', 'The calendar updates itself.', 'Der Kalender aktualisiert sich von selbst.', 'La agenda se actualiza sola.', 'L’agenda si aggiorna da sola.'],
  filling: ['Calendrier en cours de remplissage', 'Calendar being filled in', 'Kalender wird gerade befüllt', 'Calendario en proceso de relleno', 'Calendario in fase di compilazione'],
  firstReleases: ['Les premières sorties arrivent après la prochaine mise à jour hebdomadaire.', 'The first releases arrive after the next weekly update.', 'Die ersten Veröffentlichungen erscheinen nach dem nächsten wöchentlichen Update.', 'Los primeros lanzamientos llegan tras la próxima actualización semanal.', 'Le prime uscite arrivano dopo il prossimo aggiornamento settimanale.'],
  add: ['Ajouter', 'Add', 'Hinzufügen', 'Añadir', 'Aggiungi'],
  checklist: ['Checklist →', 'Checklist →', 'Checkliste →', 'Checklist →', 'Checklist →'],
  datesNote: ['Les dates sont celles annoncées par les fabricants et peuvent changer.', 'Dates are those announced by the manufacturers and may change.', 'Die Termine stammen von den Herstellern und können sich ändern.', 'Las fechas son las anunciadas por los fabricantes y pueden cambiar.', 'Le date sono quelle annunciate dai produttori e possono cambiare.'],
  source: ['Source :', 'Source:', 'Quelle:', 'Fuente:', 'Fonte:'],
  backTo: ['Retour à l’', 'Back to the', 'Zurück zur', 'Volver al', 'Torna alla'],
  home: ['accueil', 'home page', 'Startseite', 'inicio', 'home'],
  today: ['Aujourd’hui', 'Today', 'Heute', 'Hoy', 'Oggi'],
  tomorrow: ['Demain', 'Tomorrow', 'Morgen', 'Mañana', 'Domani'],
  inDays: ['Dans {n} jours', 'In {n} days', 'In {n} Tagen', 'Dentro de {n} días', 'Tra {n} giorni'],
  yesterday: ['Hier', 'Yesterday', 'Gestern', 'Ayer', 'Ieri'],
  daysAgo: ['Il y a {n} jours', '{n} days ago', 'Vor {n} Tagen', 'Hace {n} días', '{n} giorni fa'],
})
type TFn = ReturnType<typeof useT>

function relDays(iso: string, today: Date): number {
  const d = new Date(iso + 'T00:00:00Z').getTime()
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  return Math.round((d - t) / 86400000)
}

function relative(iso: string, today: Date, T: TFn): string {
  const n = relDays(iso, today)
  if (n === 0) return T('today')
  if (n === 1) return T('tomorrow')
  if (n > 1) return T('inDays', { n })
  if (n === -1) return T('yesterday')
  return T('daysAgo', { n: -n })
}

const monthShort = (i: number) => new Date(Date.UTC(2000, i, 1)).toLocaleDateString(currentLocale(), { month: 'short', timeZone: 'UTC' }).replace('.', '')
const monthName = (i: number) => new Date(Date.UTC(2000, i, 1)).toLocaleDateString(currentLocale(), { month: 'long', timeZone: 'UTC' })

export default function SortiesView({ rows, todayIso }: { rows: Row[]; todayIso: string }) {
  const T = useT()
  const today = new Date(todayIso)
  const groups = new Map<string, Row[]>()
  for (const r of rows) {
    const [y, m] = r.release_date.split('-')
    const key = `${y}-${m}`
    groups.set(key, [...(groups.get(key) ?? []), r])
  }

  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '32px 16px 60px' }}>
      <h1 style={{ fontSize: 'clamp(2rem, 4.5vw, 2.75rem)', margin: '0 0 6px' }}>{T('title')}</h1>
      <p style={{ color: 'var(--text2, #666)', margin: '0 0 8px' }}>{T('subtitle')}</p>
      <div style={{ margin: '0 0 24px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <SubscribeCalendarLink className="btn-main btn-secondary" style={{ padding: '10px 16px', fontSize: 13 }}>📅 {T('addToCal')}</SubscribeCalendarLink>
        <span style={{ fontSize: 13, color: 'var(--text2, #666)', flex: '1 1 180px' }}>{T('calAuto')}</span>
      </div>

      {rows.length === 0 && (
        <div style={{ border: '2px dashed var(--border, #243063)', padding: 24, textAlign: 'center' }}>
          <b>{T('filling')}</b>
          <div style={{ color: 'var(--text2, #666)', marginTop: 4 }}>{T('firstReleases')}</div>
        </div>
      )}

      {[...groups.entries()].map(([key, list]) => {
        const [y, m] = key.split('-')
        return (
          <section key={key} style={{ marginBottom: 26 }}>
            <h2 style={{ fontFamily: "'Surfquest', Impact, sans-serif", fontWeight: 400, textTransform: 'uppercase', fontSize: 28, margin: '0 0 10px', paddingBottom: 6, borderBottom: '3px solid var(--accent, #003da6)' }}>{monthName(Number(m) - 1)} {y}</h2>
            <div style={{ display: 'grid', gap: 8 }}>
              {list.map(r => {
                const day = Number(r.release_date.slice(8, 10))
                const rel = relative(r.release_date, today, T)
                const past = relDays(r.release_date, today) < 0
                return (
                  <div key={r.name + r.release_date} style={{ display: 'flex', gap: 14, alignItems: 'center', border: '2px solid var(--border, #243063)', background: 'var(--card-bg, transparent)', padding: '12px 14px', opacity: past ? 0.65 : 1 }}>
                    <div style={{ textAlign: 'center', minWidth: 52 }}>
                      <div style={{ fontFamily: "'Surfquest', Impact, sans-serif", fontSize: 34, lineHeight: 1 }}>{day}</div>
                      <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--text2, #666)' }}>{monthShort(Number(m) - 1)}</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 16, overflowWrap: 'anywhere' }}>{r.name}</div>
                      <div style={{ fontSize: 13, color: 'var(--text2, #666)', marginTop: 2 }}>
                        <span style={{ fontWeight: 700, color: past ? undefined : '#3ddc97' }}>{rel}</span>
                        {r.formats && r.formats.length > 0 && <> · {r.formats.join(' · ')}</>}
                      </div>
                      {r.set_id && <SetWishlistMatch setId={r.set_id} style={{ fontSize: 13, color: 'var(--text2, #666)', marginTop: 3 }} />}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
                      {!past && <AddToCalendarButton ev={releaseEvent(r)} serverUrl={`/api/sorties/ics/une?date=${r.release_date}&name=${encodeURIComponent(r.name)}`} filename="sortie-cartes.ics" style={{ background: 'none', border: 0, padding: 0, color: 'inherit', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, textDecoration: 'underline', whiteSpace: 'nowrap' }}>📅 {T('add')}</AddToCalendarButton>}
                      {r.set_id && <Link href={`/setlist/${r.set_id}`} style={{ fontSize: 13, fontWeight: 700, textDecoration: 'underline', whiteSpace: 'nowrap' }}>{T('checklist')}</Link>}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}

      <p style={{ fontSize: 12, color: 'var(--text2, #666)', marginTop: 20 }}>{T('datesNote')} {T('source')} <a href="https://cardsmithsbreaks.com/release-calendar/basketball/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>Cardsmith’s Breaks</a>. {T('backTo')} <Link href="/" style={{ textDecoration: 'underline' }}>{T('home')}</Link>.</p>
    </main>
  )
}
