'use client'
// Palette de commandes : Ctrl / ⌘ + K, puis quelques lettres pour aller à une page ou lancer une action (ou chercher une carte).
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useLang } from '@/lib/LangContext'
import { makeUseT, translate } from '@/lib/i18nFeature'

type Cmd = { id: string; icon: string; label: string; hint: string; keywords: string; href: string; auth?: boolean }

const CMD_LABELS: Record<string, [string, string, string, string, string]> = {
  add: ['Ajouter une carte', 'Add a card', 'Karte hinzufügen', 'Añadir una carta', 'Aggiungi una carta'],
  gal: ['Ma galerie', 'My gallery', 'Meine Galerie', 'Mi galería', 'La mia galleria'],
  ach: ['Mes achats & ventes', 'My purchases & sales', 'Meine Käufe & Verkäufe', 'Mis compras y ventas', 'I miei acquisti e vendite'],
  prof: ['Mon profil', 'My profile', 'Mein Profil', 'Mi perfil', 'Il mio profilo'],
  notif: ['Notifications', 'Notifications', 'Benachrichtigungen', 'Notificaciones', 'Notifiche'],
  msg: ['Messages', 'Messages', 'Nachrichten', 'Mensajes', 'Messaggi'],
  set: ['Réglages', 'Settings', 'Einstellungen', 'Ajustes', 'Impostazioni'],
  wish: ['Wishlist', 'Wishlist', 'Wunschliste', 'Wishlist', 'Wishlist'],
  scan: ['Scanner', 'Scanner', 'Scanner', 'Escáner', 'Scanner'],
  rech: ['Recherche de cartes', 'Card search', 'Kartensuche', 'Búsqueda de cartas', 'Ricerca di carte'],
  ann: ['Annuaire des collectionneurs', 'Collector directory', 'Sammlerverzeichnis', 'Directorio de coleccionistas', 'Elenco dei collezionisti'],
  teams: ['Teams', 'Teams', 'Teams', 'Teams', 'Teams'],
  trades: ['Échanges', 'Trades', 'Tausche', 'Intercambios', 'Scambi'],
  evt: ['Événements', 'Events', 'Veranstaltungen', 'Eventos', 'Eventi'],
  act: ['Activité', 'Activity', 'Aktivität', 'Actividad', 'Attività'],
  grad: ['Gradation', 'Grading', 'Gradierung', 'Gradación', 'Gradazione'],
  setl: ['Setlists', 'Setlists', 'Setlists', 'Setlists', 'Setlist'],
  guides: ['Guides', 'Guides', 'Leitfäden', 'Guías', 'Guide'],
  tuto: ['Tutoriel', 'Tutorial', 'Tutorial', 'Tutorial', 'Tutorial'],
  sort: ['Calendrier des sorties', 'Release calendar', 'Veröffentlichungskalender', 'Calendario de lanzamientos', 'Calendario delle uscite'],
  new: ['Nouveautés', 'What’s new', 'Neuigkeiten', 'Novedades', 'Novità'],
}
const CMD_HINTS: Record<string, [string, string, string, string, string]> = {
  'Action': ['Action', 'Action', 'Aktion', 'Acción', 'Azione'],
  'Page': ['Page', 'Page', 'Seite', 'Página', 'Pagina'],
  'Outil': ['Outil', 'Tool', 'Werkzeug', 'Herramienta', 'Strumento'],
  'Communauté': ['Communauté', 'Community', 'Community', 'Comunidad', 'Community'],
  'Aide': ['Aide', 'Help', 'Hilfe', 'Ayuda', 'Aiuto'],
  'Recherche': ['Recherche', 'Search', 'Suche', 'Búsqueda', 'Ricerca'],
}
const useT = makeUseT({
  searchIn: ['Chercher « {q} » dans les cartes', 'Search “{q}” in cards', '„{q}“ in den Karten suchen', 'Buscar «{q}» en las cartas', 'Cerca «{q}» nelle carte'],
  title: ['Palette de commandes', 'Command palette', 'Befehlspalette', 'Paleta de comandos', 'Palette dei comandi'],
  placeholder: ['Aller à… ou chercher une carte', 'Go to… or search for a card', 'Gehe zu… oder suche eine Karte', 'Ir a… o buscar una carta', 'Vai a… o cerca una carta'],
  command: ['Commande', 'Command', 'Befehl', 'Comando', 'Comando'],
  none: ['Aucun résultat.', 'No results.', 'Keine Ergebnisse.', 'Sin resultados.', 'Nessun risultato.'],
  help: ['↑↓ naviguer · Entrée ouvrir · Échap fermer', '↑↓ navigate · Enter open · Esc close', '↑↓ navigieren · Enter öffnen · Esc schließen', '↑↓ navegar · Intro abrir · Esc cerrar', '↑↓ naviga · Invio apri · Esc chiudi'],
})

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function CommandPalette() {
  const router = useRouter()
  const { lang } = useLang()
  const T = useT()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [uid, setUid] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUid(data.session?.user.id ?? null))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUid(s?.user.id ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setQ(''); setSel(0)
        setOpen(o => !o)
      } else if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 0) }, [open])

  const base: Cmd[] = useMemo(() => [
    { id: 'add', icon: '＋', label: 'Ajouter une carte', hint: 'Action', keywords: 'ajouter nouvelle carte photo scanner', href: uid ? `/galerie/${uid}/ajouter` : '/connexion', auth: true },
    { id: 'gal', icon: '🖼', label: 'Ma galerie', hint: 'Page', keywords: 'galerie collection cartes', href: uid ? `/galerie/${uid}` : '/connexion', auth: true },
    { id: 'ach', icon: '🛒', label: 'Mes achats & ventes', hint: 'Page', keywords: 'achats ventes ebay vinted depenses', href: '/mes-achats', auth: true },
    { id: 'prof', icon: '👤', label: 'Mon profil', hint: 'Page', keywords: 'profil compte pseudo avatar', href: '/profil', auth: true },
    { id: 'notif', icon: '🔔', label: 'Notifications', hint: 'Page', keywords: 'notifications alertes', href: '/notifications', auth: true },
    { id: 'msg', icon: '✉️', label: 'Messages', hint: 'Page', keywords: 'messages conversations discussion', href: '/messages', auth: true },
    { id: 'set', icon: '⚙️', label: 'Réglages', hint: 'Page', keywords: 'reglages parametres notifications', href: '/parametres', auth: true },
    { id: 'wish', icon: '⭐', label: 'Wishlist', hint: 'Page', keywords: 'wishlist liste envies', href: '/wishlist', auth: true },
    { id: 'scan', icon: '📷', label: 'Scanner', hint: 'Outil', keywords: 'scanner scan prix photo', href: '/scanner' },
    { id: 'rech', icon: '🔍', label: 'Recherche de cartes', hint: 'Outil', keywords: 'recherche chercher carte joueur', href: '/recherche' },
    { id: 'ann', icon: '👥', label: 'Annuaire des collectionneurs', hint: 'Communauté', keywords: 'annuaire collectionneurs membres', href: '/annuaire' },
    { id: 'teams', icon: '🏆', label: 'Teams', hint: 'Communauté', keywords: 'teams equipes groupes', href: '/teams' },
    { id: 'trades', icon: '🔄', label: 'Échanges', hint: 'Communauté', keywords: 'echanges trades offres', href: '/trades' },
    { id: 'evt', icon: '📅', label: 'Événements', hint: 'Communauté', keywords: 'evenements salons events', href: '/evenements' },
    { id: 'act', icon: '📰', label: 'Activité', hint: 'Communauté', keywords: 'activite fil actualite', href: '/activite', auth: true },
    { id: 'grad', icon: '🔍', label: 'Gradation', hint: 'Outil', keywords: 'gradation psa bgs envois', href: '/gradation' },
    { id: 'setl', icon: '📋', label: 'Setlists', hint: 'Outil', keywords: 'setlist sets checklist', href: '/setlist' },
    { id: 'guides', icon: '📖', label: 'Guides', hint: 'Aide', keywords: 'guides tutoriels aide', href: '/guides' },
    { id: 'tuto', icon: '🎓', label: 'Tutoriel', hint: 'Aide', keywords: 'tuto tutoriel debuter', href: '/tuto' },
    { id: 'sort', icon: '📅', label: 'Calendrier des sorties', hint: 'Aide', keywords: 'sorties calendrier release panini topps produits', href: '/sorties' },
    { id: 'new', icon: '✨', label: 'Nouveautés', hint: 'Aide', keywords: 'nouveautes changelog mises a jour', href: '/nouveautes' },
  ].map(c => ({ ...c, label: translate(CMD_LABELS[c.id], lang), hint: translate(CMD_HINTS[c.hint], lang), keywords: c.keywords + ' ' + CMD_LABELS[c.id].join(' ') })), [uid, lang])

  const list = useMemo(() => {
    const t = norm(q.trim())
    const visible = base.filter(c => !c.auth || uid || c.id === 'add' || c.id === 'gal')
    const hits = t ? visible.filter(c => norm(c.label + ' ' + c.keywords).includes(t)) : visible.slice(0, 8)
    const out = [...hits]
    if (q.trim().length >= 2) out.push({ id: 'search', icon: '🔎', label: T('searchIn', { q: q.trim() }), hint: translate(CMD_HINTS['Recherche'], lang), keywords: '', href: `/recherche?q=${encodeURIComponent(q.trim())}` })
    return out
  }, [q, base, uid])

  const go = (c: Cmd | undefined) => { if (!c) return; setOpen(false); router.push(c.href) }

  if (!open) return null
  return (
    <div className="da-pal-back" onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false) }}>
      <div className="da-pal" role="dialog" aria-modal="true" aria-label={T('title')}>
        <input
          ref={inputRef} className="da-pal-input" value={q} placeholder={T('placeholder')}
          aria-label={T('command')} autoComplete="off" spellCheck={false}
          onChange={e => { setQ(e.target.value); setSel(0) }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, list.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)) }
            else if (e.key === 'Enter') { e.preventDefault(); go(list[sel]) }
          }}
        />
        <div className="da-pal-list" role="listbox">
          {list.length === 0 && <div className="da-pal-empty">{T('none')}</div>}
          {list.map((c, i) => (
            <button key={c.id} type="button" role="option" aria-selected={i === sel} className={`da-pal-item${i === sel ? ' on' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => go(c)}>
              <span className="da-pal-ic" aria-hidden="true">{c.icon}</span>
              <span className="da-pal-lb">{c.label}</span>
              <span className="da-pal-h">{c.hint}</span>
            </button>
          ))}
        </div>
        <div className="da-pal-foot">{T('help')}</div>
      </div>
    </div>
  )
}
