'use client'
/* eslint-disable @next/next/no-img-element */
// Accueil : « Carte du jour » à gauche, « Packs » à droite (50 / 50). Le pack ouvre la page /packs.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createPortal } from 'react-dom'
import { supabase } from '@/lib/supabase'
import CardOfTheDay from '@/components/CardOfTheDay'
import dynamic from 'next/dynamic'
import { PackArt } from '@/components/PackArt'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  packs: ['Packs', 'Packs', 'Packs', 'Sobres', 'Pacchetti'],
  waiting: ['Un pack t’attend', 'A pack is waiting for you', 'Ein Pack wartet auf dich', 'Te espera un sobre', 'Un pacchetto ti aspetta'],
  free: ['Packs gratuits', 'Free packs', 'Kostenlose Packs', 'Sobres gratis', 'Pacchetti gratuiti'],
  meta: ['Un pack toutes les heures, 10 en réserve. 6 vraies cartes tirées au hasard : rookies, signées, numérotées…', 'A pack every hour, 10 in stock. 6 real cards drawn at random: rookies, autographs, numbered…', 'Jede Stunde ein Pack, 10 auf Vorrat. 6 echte, zufällig gezogene Karten: Rookies, Autogramme, nummerierte…', 'Un sobre cada hora, 10 en reserva. 6 cartas reales sacadas al azar: rookies, firmadas, numeradas…', 'Un pacchetto ogni ora, 10 di scorta. 6 vere carte estratte a caso: rookie, firmate, numerate…'],
  stock: ['{a} / {b} en réserve', '{a} / {b} in stock', '{a} / {b} auf Vorrat', '{a} / {b} en reserva', '{a} / {b} di scorta'],
  next: ['Prochain pack dans {t}', 'Next pack in {t}', 'Nächstes Pack in {t}', 'Próximo sobre en {t}', 'Prossimo pacchetto tra {t}'],
  login: ['Se connecter', 'Log in', 'Anmelden', 'Iniciar sesión', 'Accedi'],
  open: ['Ouvrir un pack', 'Open a pack', 'Ein Pack öffnen', 'Abrir un sobre', 'Apri un pacchetto'],
  seeMine: ['Voir mon pack', 'See my pack', 'Mein Pack ansehen', 'Ver mi sobre', 'Vedi il mio pacchetto'],
  history: ['Mes cartes tirées', 'My drawn cards', 'Meine gezogenen Karten', 'Mis cartas obtenidas', 'Le mie carte estratte'],
})
// la fenêtre du pack et l'historique ne sont chargés qu'à l'ouverture (hors du premier affichage de l'accueil)
const PacksClient = dynamic(() => import('@/app/packs/PacksClient'), { ssr: false })
const PackHistory = dynamic(() => import('@/components/PackHistory'), { ssr: false })
import '@/app/packs/packs.css'

type Stock = { stock: number; max: number; next: string | null; canFree: boolean }

function countdown(next: string | null, now: number): string {
  if (!next) return ''
  const sec = Math.max(0, Math.ceil((new Date(next).getTime() - now) / 1000))
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
}

function PackTeaser({ onOpen, onHistory, reloadKey }: { onOpen: () => void; onHistory: () => void; reloadKey: number }) {
  const T = useT()
  const [st, setSt] = useState<Stock | null>(null)
  const [logged, setLogged] = useState<boolean | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let off = false
    supabase.auth.getSession().then(async ({ data }) => {
      const t = data.session?.access_token
      if (off) return
      if (!t) { setLogged(false); return }
      setLogged(true)
      const r = await fetch('/api/packs', { headers: { Authorization: 'Bearer ' + t } }).catch(() => null)
      if (!r || !r.ok || off) return
      const j = await r.json()
      setSt({ stock: j.stock, max: j.max, next: j.next, canFree: j.canFree })
    })
    return () => { off = true }
  }, [reloadKey])
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])

  const ready = !!st && st.canFree
  return (
    <section className="pt" aria-label={T('packs')}>
      <div className="pt-info">
        <span className="pt-eyebrow">{T('packs')}</span>
        <h3 className="da-display">{ready ? T('waiting') : T('free')}</h3>
        <p className="pt-meta">{T('meta')}</p>
        {logged && st && (
          <div className="pt-stock">
            <div className="pt-pips">{Array.from({ length: st.max }, (_, i) => <i key={i} className={i < st.stock ? 'on' : ''} />)}</div>
            <b>{T('stock', { a: st.stock, b: st.max })}</b>
            {st.stock < st.max && st.next && <small>{T('next', { t: countdown(st.next, now) })}</small>}
          </div>
        )}
        <div className="pt-actions">
          {logged === false ? <Link href="/connexion" className="cdj-btn">{T('login')}</Link> : <button type="button" className="cdj-btn" onClick={onOpen}>{ready ? T('open') : T('seeMine')}</button>}
          {logged && <button type="button" className="cdj-btn alt" onClick={onHistory}>{T('history')}</button>}
        </div>
      </div>
      <button type="button" className="pt-pack" aria-label={T('open')} onClick={logged === false ? undefined : onOpen} disabled={logged === false}>
        <span className="pt-pack-in"><PackArt /></span>
        {ready && <span className="pt-badge">{st!.stock}</span>}
      </button>
    </section>
  )
}

export default function HomeDaily() {
  const [open, setOpen] = useState(false)
  const [history, setHistory] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  // lien « /packs » ou ?pack=1 : on ouvre directement la fenêtre du pack
  useEffect(() => { try { if (new URLSearchParams(window.location.search).get('pack')) setOpen(true) } catch { /* pas de paramètre */ } }, [])
  return (
    <div className="hd-row">
      <CardOfTheDay />
      <PackTeaser onOpen={() => setOpen(true)} onHistory={() => setHistory(true)} reloadKey={reloadKey} />
      {history && typeof document !== 'undefined' && createPortal(<PackHistory onClose={() => setHistory(false)} />, document.body)}
      {open && typeof document !== 'undefined' && createPortal(<PacksClient overlay onClose={() => { setOpen(false); setReloadKey(k => k + 1); try { const u = new URL(window.location.href); if (u.searchParams.has('pack')) { u.searchParams.delete('pack'); window.history.replaceState(null, '', u.pathname + u.search) } } catch { /* pas d'URL */ } }} />, document.body)}
    </div>
  )
}
