'use client'
// Fenêtre « Quoi de neuf ? » : s'affiche une seule fois à l'arrivée d'un membre connecté après chaque mise à jour
// (quand la première entrée de lib/nouveautes.ts change), puis ne revient plus.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useLang, localeFor } from '@/lib/LangContext'
import { makeUseT } from '@/lib/i18nFeature'
import { ENTRIES, loadNewsTr, localizedEntry, newsDate, type NewsTr } from '@/lib/nouveautes'

const useT = makeUseT({
  title: ['Quoi de neuf ?', 'What’s new?', 'Was gibt’s Neues?', '¿Qué hay de nuevo?', 'Cosa c’è di nuovo?'],
  all: ['Tout voir', 'See all', 'Alle ansehen', 'Ver todo', 'Vedi tutto'],
  ok: ['Compris', 'Got it', 'Verstanden', 'Entendido', 'Capito'],
})

const KEY = 'mb_news_seen'
const SKIP = ['/connexion', '/sinscrire', '/confirm', '/mot-de-passe-oublie', '/reset-password', '/nouveautes', '/admin', '/scanner', '/partage']

export default function NewsPopup() {
  const pathname = usePathname()
  const T = useT()
  const { lang } = useLang()
  const [tr, setTr] = useState<Record<string, NewsTr>>({})
  const [show, setShow] = useState(false)
  const latest = ENTRIES[0]

  const markSeen = () => { try { localStorage.setItem(KEY, latest.date) } catch { /* stockage indisponible */ } }

  useEffect(() => {
    if (!latest || SKIP.some(p => pathname === p || pathname.startsWith(p + '/'))) return
    let seen: string | null = null
    try { seen = localStorage.getItem(KEY) } catch { return }
    if (seen === latest.date) return
    let cancelled = false
    const t = window.setTimeout(async () => {
      const { data } = await supabase.auth.getSession()
      if (!cancelled && data.session) setShow(true)
    }, 2500)
    return () => { cancelled = true; window.clearTimeout(t) }
  }, [pathname, latest])

  useEffect(() => {
    if (!show) return
    let off = false
    loadNewsTr(lang).then(x => { if (!off) setTr(x) })
    return () => { off = true }
  }, [show, lang])

  useEffect(() => {
    if (!show) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { markSeen(); setShow(false) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  if (!show || !latest) return null
  const close = () => { markSeen(); setShow(false) }
  const x = localizedEntry(latest, tr)
  return (
    <div className="da-confirm-back" onMouseDown={e => { if (e.target === e.currentTarget) close() }}>
      <div className="da-confirm da-news" role="dialog" aria-modal="true" aria-labelledby="da-news-title">
        <div className="da-news-date">{newsDate(latest.date, localeFor(lang))}</div>
        <div id="da-news-title" className="da-confirm-title">{T('title')}</div>
        <div className="da-news-sub">{x.titre}</div>
        <ul className="da-news-list">
          {x.points.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
        <div className="da-confirm-actions">
          <Link href="/nouveautes" className="da-confirm-btn" onClick={close}>{T('all')}</Link>
          <button type="button" className="da-confirm-btn news-ok" onClick={close} autoFocus>{T('ok')}</button>
        </div>
      </div>
    </div>
  )
}
