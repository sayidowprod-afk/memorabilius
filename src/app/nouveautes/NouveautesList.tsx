'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLang, localeFor } from '@/lib/LangContext'
import { makeUseT } from '@/lib/i18nFeature'
import { ENTRIES, loadNewsTr, localizedEntry, newsDate, type NewsTr } from '@/lib/nouveautes'

const useT = makeUseT({
  title: ['Nouveautés', 'What’s new', 'Neuigkeiten', 'Novedades', 'Novità'],
  intro: ['Ce qui change sur Memorabilius, de la plus récente à la plus ancienne. Une idée ?', 'What changes on Memorabilius, from newest to oldest. Got an idea?', 'Was sich bei Memorabilius ändert, von der neuesten zur ältesten Meldung. Eine Idee?', 'Lo que cambia en Memorabilius, de lo más reciente a lo más antiguo. ¿Tienes una idea?', 'Cosa cambia su Memorabilius, dalla più recente alla più vecchia. Hai un’idea?'],
  ideaLink: ['Parles-en dans les guides', 'Talk about it in the guides', 'Sprich in den Guides darüber', 'Habla de ello en las guías', 'Parlane nelle guide'],
  orReport: [' ou signale-la via', ' or report it via', ' oder melde sie über', ' o envíala mediante', ' oppure segnalala tramite'],
  bottom: ['en bas de page.', 'at the bottom of the page.', 'unten auf der Seite.', 'al final de la página.', 'in fondo alla pagina.'],
})

export default function NouveautesList() {
  const T = useT()
  const { lang, t } = useLang()
  const [tr, setTr] = useState<Record<string, NewsTr>>({})
  useEffect(() => {
    let off = false
    loadNewsTr(lang).then(t => { if (!off) setTr(t) })
    return () => { off = true }
  }, [lang])
  const locale = localeFor(lang)
  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '32px 16px 60px' }}>
      <h1 style={{ fontSize: 'clamp(2rem, 4.5vw, 2.75rem)', margin: '0 0 6px' }}>{T('title')}</h1>
      <p style={{ color: 'var(--text2, #666)', margin: '0 0 26px' }}>{T('intro')} <Link href="/guides" style={{ textDecoration: 'underline' }}>{T('ideaLink')}</Link>{T('orReport')} « {t('feedback_title')} » {T('bottom')}</p>
      <div style={{ display: 'grid', gap: 16 }}>
        {ENTRIES.map(e => {
          const x = localizedEntry(e, tr)
          return (
            <section key={e.date + e.titre} style={{ border: '2px solid var(--border, #243063)', background: 'var(--card-bg, transparent)', padding: '16px 18px' }}>
              <div style={{ font: '800 12px system-ui, sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#5b8def' }}>{newsDate(e.date, locale)}</div>
              <h2 style={{ fontSize: 24, margin: '4px 0 8px', fontFamily: "'Surfquest', Impact, sans-serif", fontWeight: 400, textTransform: 'uppercase' }}>{x.titre}</h2>
              <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>
                {x.points.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </section>
          )
        })}
      </div>
    </main>
  )
}
