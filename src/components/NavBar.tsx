'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getMyBasics, getUnreadNotifs, touchLastSeen } from '@/lib/sharedMe'
import { unsubscribeAllPush } from '@/lib/pushUnsubscribe'
import { clearOfflineUserData } from '@/lib/offline'
import { ownGalleryHref } from '@/lib/ownGallery'
import { useAuth } from '@/lib/AuthContext'
import { useTheme } from '@/lib/ThemeContext'
import { useLang } from '@/lib/LangContext'
import ThemeToggleButton from '@/components/ThemeToggleButton'
import HeaderSearch from '@/components/HeaderSearch'
import SettingsMenu, { SettingsInline } from '@/components/SettingsMenu'
import type { User } from '@supabase/supabase-js'
import Icon from '@/components/Icon'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  mesAchatsVentes: ['Mes achats & ventes', 'My purchases & sales', 'Meine Käufe & Verkäufe', 'Mis compras y ventas', 'I miei acquisti e vendite'],
  profil: ['Profil', 'Profile', 'Profil', 'Perfil', 'Profilo'],
  deco: ['Déco', 'Log out', 'Abmelden', 'Salir', 'Esci'],
  monProfil: ['Mon profil', 'My profile', 'Mein Profil', 'Mi perfil', 'Il mio profilo'],
  nouveautes: ['Nouveautés', 'What’s new', 'Neuigkeiten', 'Novedades', 'Novità'],
  seDeconnecter: ['Se déconnecter', 'Log out', 'Abmelden', 'Cerrar sesión', 'Disconnetti'],
})
type TFn = ReturnType<typeof useT>

const LANGS = [
  { code: 'fr' as const, flag: '🇫🇷', label: 'Français' },
  { code: 'en' as const, flag: '🇬🇧', label: 'English' },
  { code: 'de' as const, flag: '🇩🇪', label: 'Deutsch' },
  { code: 'es' as const, flag: '🇪🇸', label: 'Español' },
  { code: 'it' as const, flag: '🇮🇹', label: 'Italiano' },
]

export default function Navbar() {
  const T = useT()
  const { user } = useAuth()
  const [isAdmin, setIsAdmin] = useState(false)
  const [notifs, setNotifs] = useState(0)
  const [bellPulse, setBellPulse] = useState(false)
  const prevNotifsRef = useRef(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openDrop, setOpenDrop] = useState<'communaute' | 'outils' | 'lang' | 'user' | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const communauteRef = useRef<HTMLDivElement>(null)
  const outilsRef = useRef<HTMLDivElement>(null)
  const langRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const router = useRouter()
  const pathname = usePathname()
  const { dark } = useTheme()
  const { lang, setLang, t } = useLang()

  const toggleDrop = (name: 'communaute' | 'outils' | 'lang' | 'user') =>
    setOpenDrop(cur => cur === name ? null : name)

  const closeDrop = () => setOpenDrop(null)

  useEffect(() => {
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return
      if (e instanceof MouseEvent) {
        if (communauteRef.current?.contains(e.target as Node)) return
        if (outilsRef.current?.contains(e.target as Node)) return
        if (langRef.current?.contains(e.target as Node)) return
        if (userRef.current?.contains(e.target as Node)) return
      }
      closeDrop()
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close) }
  }, [])

  // Handle PASSWORD_RECOVERY redirect
  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((e) => {
      if (e === 'PASSWORD_RECOVERY' && pathname !== '/reset-password') {
        router.replace('/reset-password')
      }
    })
    return () => listener.subscription.unsubscribe()
  }, [pathname, router])

  // Load admin status and notifs when user becomes known
  useEffect(() => {
    if (!user) { setNotifs(0); setIsAdmin(false); return }
    loadNotifs(user.id)
    updateLastSeen(user.id)
    getMyBasics(user.id)
      .then(p => { setIsAdmin(p?.is_admin ?? false); setAvatarUrl(p?.avatar_url ?? null) })
      .catch(() => {})
  }, [user?.id])

  useEffect(() => {
    if (user) { loadNotifs(user.id); updateLastSeen(user.id) }
    setMenuOpen(false)
  }, [pathname])

  // Compteur de notifications non lues dans le titre de l'onglet : « (2) Memorabilius… » (réappliqué si Next change le titre)
  useEffect(() => {
    const el = document.querySelector('title')
    if (!el) return
    const apply = () => {
      const base = document.title.replace(/^\(\d+\)\s*/, '')
      const want = notifs > 0 ? `(${notifs}) ${base}` : base
      if (document.title !== want) document.title = want
    }
    apply()
    const mo = new MutationObserver(apply)
    mo.observe(el, { childList: true, characterData: true, subtree: true })
    return () => { mo.disconnect(); document.title = document.title.replace(/^\(\d+\)\s*/, '') }
  }, [notifs])

  const updateLastSeen = (uid: string) => { touchLastSeen(uid) }

  const loadNotifs = async (uid: string) => {
    const next = await getUnreadNotifs(uid).catch(() => prevNotifsRef.current)
    if (next > prevNotifsRef.current) {
      setBellPulse(true)
      setTimeout(() => setBellPulse(false), 700)
    }
    prevNotifsRef.current = next
    setNotifs(next)
  }

  const handleLogout = async () => {
    await unsubscribeAllPush()
    clearOfflineUserData()
    await supabase.auth.signOut()
    router.push('/')
  }

  const linkStyle = { color: dark ? '#ddd' : '#444', fontWeight: 600 as const, fontSize: 15, textDecoration: 'none' }
  const ls = { color: dark ? '#ddd' : '#444', fontWeight: 600 as const, fontSize: 15, padding: '12px 0', display: 'flex' as const, alignItems: 'center' as const, gap: 6, textDecoration: 'none', borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}`, width: '100%' }

  const dropBg = dark ? '#1a1a1a' : 'white'
  const dropBorder = dark ? '#2a2a2a' : '#eee'

  const dropItemStyle: React.CSSProperties = {
    display: 'block', padding: '10px 16px', color: dark ? '#ddd' : '#333',
    fontWeight: 600, fontSize: 14, textDecoration: 'none', whiteSpace: 'nowrap',
    borderRadius: 8, transition: '0.15s',
  }

  const Badge = ({ count }: { count: number }) => count > 0 ? (
    <span style={{ background: '#e74c3c', color: 'white', borderRadius: '50%', minWidth: 18, height: 18, fontSize: 10, fontWeight: 900, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>
      {count > 9 ? '9+' : count}
    </span>
  ) : null

  const DropTrigger = ({ label, name }: { label: string; name: 'communaute' | 'outils' | 'lang' }) => {
    const open = openDrop === name
    return (
      <button onClick={() => toggleDrop(name)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && toggleDrop(name)}
        aria-expanded={open} aria-haspopup="true"
        style={{ ...linkStyle, display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', userSelect: 'none', background: 'none', border: 'none', padding: 0, font: 'inherit' }}>
        {label}
        <svg width="10" height="6" viewBox="0 0 10 6" style={{ transition: '0.2s', transform: open ? 'rotate(180deg)' : 'none', opacity: 0.5 }}>
          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        </svg>
      </button>
    )
  }

  const currentLang = LANGS.find(l => l.code === lang) ?? LANGS[0]

  // Indicateur de section active — soulignement anime (transition color) plutot
  // qu'un changement instantane, comme un onglet actif.
  const COMMUNAUTE_PATHS = ['/annuaire', '/teams', '/trades', '/evenements', '/activite']
  const OUTILS_PATHS = ['/scanner', '/gradation', '/setlist', '/guides', '/recherche', '/tuto', '/mes-achats']
  const communauteActive = COMMUNAUTE_PATHS.some(p => pathname.startsWith(p))
  const outilsActive = OUTILS_PATHS.some(p => pathname.startsWith(p))
  const navUnderline = (active: boolean): React.CSSProperties => ({
    borderBottom: `2px solid ${active ? '#003DA6' : 'transparent'}`,
    transition: 'border-color 0.2s ease',
  })

  return (
    <>
      <nav className="da-nav" style={{ background: dark ? '#1a1a1a' : 'white', borderBottom: `1px solid ${dark ? '#2a2a2a' : '#eee'}`, padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60, position: 'sticky', top: 0, zIndex: 200 }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center' }}>
          <img src="/memorabilius-logo.png?v=2" alt="Memorabilius" width={150} height={30}
            style={{ height: 30, width: 'auto', mixBlendMode: dark ? 'screen' : 'multiply', filter: dark ? 'invert(1)' : 'none' }}
          />
        </Link>

        {/* Desktop */}
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }} className="nav-desktop">

          {/* Communauté + Outils restent affiches, fixes, a gauche -- seule la
              recherche (plus loin dans la rangee) grandit et pousse ce qui vient
              apres elle (Ma Galerie, notifs...) vers la droite. Pas de
              retraction/glissement ici : demande explicite de l'utilisateur
              apres deux essais ("je veux que les menus restent affiches a
              gauche de la barre"). */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Dropdown Communauté */}
          <div ref={communauteRef} style={{ position: 'relative' }}>
            <div style={{ padding: '0 12px', height: 60, display: 'flex', alignItems: 'center', ...navUnderline(communauteActive) }}>
              <DropTrigger label={t('nav_communaute')} name="communaute" />
            </div>
            {openDrop === 'communaute' && (
              <div style={{ position: 'absolute', top: 56, left: 0, background: dropBg, border: `1px solid ${dropBorder}`, borderRadius: 12, padding: 6, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: 160, zIndex: 300 }}>
                <Link href="/annuaire" style={dropItemStyle} onClick={closeDrop}><Icon name="users" /> {t('nav_annuaire')}</Link>
                <Link href="/teams" style={dropItemStyle} onClick={closeDrop}><Icon name="trophy" /> {t('nav_teams')}</Link>
                <Link href="/trades" style={dropItemStyle} onClick={closeDrop}><Icon name="swap" /> {t('nav_trades')}</Link>
                <Link href="/evenements" style={dropItemStyle} onClick={closeDrop}><Icon name="calendar" /> {t('nav_evenements')}</Link>
                {user && <Link href="/activite" style={dropItemStyle} onClick={closeDrop}><Icon name="news" /> {t('nav_activite')}</Link>}
              </div>
            )}
          </div>

          {/* Dropdown Outils */}
          <div ref={outilsRef} style={{ position: 'relative' }}>
            <div style={{ padding: '0 12px', height: 60, display: 'flex', alignItems: 'center', ...navUnderline(outilsActive) }}>
              <DropTrigger label={t('nav_outils')} name="outils" />
            </div>
            {openDrop === 'outils' && (
              <div style={{ position: 'absolute', top: 56, left: 0, background: dropBg, border: `1px solid ${dropBorder}`, borderRadius: 12, padding: 6, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: 160, zIndex: 300 }}>
                <Link href="/scanner" style={dropItemStyle} onClick={closeDrop}><Icon name="camera" /> {t('nav_scanner')}</Link>
                {user && <Link href="/mes-achats" style={dropItemStyle} onClick={closeDrop}><Icon name="cart" /> {T('mesAchatsVentes')}</Link>}
                <Link href="/gradation" style={dropItemStyle} onClick={closeDrop}><Icon name="search" /> {t('nav_gradation')}</Link>
                <Link href="/setlist" style={dropItemStyle} onClick={closeDrop}><Icon name="list" /> {t('nav_setlist')}</Link>
                <Link href="/guides" style={dropItemStyle} onClick={closeDrop}><Icon name="book" /> {t('nav_guides')}</Link>
                {/* Pas de lien Recherche ici en desktop : la loupe du header le remplace.
                    Reste present dans le menu mobile (plus bas) -- pas de loupe dediee la-bas. */}
                <Link href="/tuto" style={dropItemStyle} onClick={closeDrop}><Icon name="cap" /> {t('nav_tuto')}</Link>
                {isAdmin && (
                  <>
                    <div style={{ margin: '4px 8px', borderTop: `1px solid ${dropBorder}` }} />
                    <Link href="/admin" style={{ ...dropItemStyle, color: '#003DA6' }} onClick={closeDrop}><Icon name="tool" /> Admin</Link>
                  </>
                )}
              </div>
            )}
          </div>
          </div>

          <HeaderSearch open={searchOpen} onToggle={v => { setSearchOpen(v); if (v) closeDrop() }} />

          {user && (
            <Link href={ownGalleryHref(user.id)}
              style={{ background: '#003DA6', color: 'white', borderRadius: 20, padding: '8px 18px', fontWeight: 700, fontSize: 14, textDecoration: 'none', marginLeft: 8, whiteSpace: 'nowrap' }}>
              {t('nav_galerie')}
            </Link>
          )}

          <div style={{ width: 1, height: 24, background: dark ? '#333' : '#e0e0e0', margin: '0 8px' }} />

          {user === undefined ? (
            <div style={{ visibility: 'hidden', display: 'flex', gap: 8, alignItems: 'center', pointerEvents: 'none' }}>
              <span style={{ fontWeight: 600 }}><Icon name="bell" /></span>
              <span style={{ fontWeight: 600 }}>{T('profil')}</span>
              <button style={{ background: 'none', border: '1px solid #ddd', borderRadius: 20, padding: '4px 10px', fontSize: 12, fontWeight: 700 }}>FR</button>
              <button style={{ background: 'none', border: '1px solid #ddd', borderRadius: 20, padding: '4px 12px', fontSize: 14 }}>🌙</button>
              <button style={{ background: 'none', border: '1px solid #ddd', borderRadius: 20, padding: '6px 14px', fontSize: 13 }}>{T('deco')}</button>
            </div>
          ) : user ? (
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <div style={{ padding: '0 8px', height: 60, display: 'flex', alignItems: 'center' }}>
                <Link href="/notifications" aria-label="Notifications" style={{ ...linkStyle, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span className={bellPulse ? 'bell-pulse' : undefined} style={{ display: 'inline-block' }}><Icon name="bell" /></span> <Badge count={notifs} />
                </Link>
              </div>
              <SettingsMenu />
              {/* Menu avatar : Mon profil + Se déconnecter (remplace le lien Profil et le bouton Déconnexion) */}
              <div ref={userRef} style={{ position: 'relative', padding: '0 8px', height: 60, display: 'flex', alignItems: 'center' }}>
                <button type="button" aria-label={t('nav_profil')} aria-haspopup="menu" aria-expanded={openDrop === 'user'} onClick={() => toggleDrop('user')}
                  style={{ width: 36, height: 36, padding: 0, borderRadius: '50%', border: '2px solid #5b8def', background: '#003DA6', cursor: 'pointer', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 14 }}>
                  {avatarUrl
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={avatarUrl} alt="" width={36} height={36} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    : <span aria-hidden="true">{(user.email || '?').charAt(0).toUpperCase()}</span>}
                </button>
                {openDrop === 'user' && (
                  <div role="menu" style={{ position: 'absolute', top: 56, right: 0, background: dropBg, border: `1px solid ${dropBorder}`, borderRadius: 12, padding: 6, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: 190, zIndex: 300 }}>
                    <Link href="/profil" role="menuitem" style={dropItemStyle} onClick={closeDrop}><Icon name="user" /> {T('monProfil')}</Link>
                    <Link href="/nouveautes" role="menuitem" style={dropItemStyle} onClick={closeDrop}><Icon name="sparkle" /> {T('nouveautes')}</Link>
                    <div style={{ margin: '4px 8px', borderTop: `1px solid ${dropBorder}` }} />
                    <button type="button" role="menuitem" className="sm-out" onClick={() => { closeDrop(); handleLogout() }}
                      style={{ ...dropItemStyle, width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', color: dark ? '#ff8a8a' : '#b42318' }}>{T('seDeconnecter')}</button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <SettingsMenu />
              <Link href="/connexion" className="btn-main btn-primary" style={{ padding: '8px 18px', fontSize: 14 }}>{t('nav_connexion')}</Link>
            </div>
          )}
        </div>

        {/* Ma Galerie + Hamburger groupés (mobile uniquement) */}
        <div className="nav-hamburger" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {user && (
            <Link href={ownGalleryHref(user.id)}
              style={{ background: '#003DA6', color: 'white', borderRadius: 20, padding: '9px 18px', fontWeight: 700, fontSize: 14, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              {t('nav_galerie')}
            </Link>
          )}
          <button onClick={() => setMenuOpen(!menuOpen)} aria-label={t(menuOpen ? 'nav_menu_close' : 'nav_menu_open')} aria-expanded={menuOpen} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ display: 'block', width: 25, height: 2.5, background: dark ? '#ddd' : '#333', borderRadius: 2, transition: '0.3s', transform: menuOpen ? 'rotate(45deg) translate(5px, 5px)' : 'none' }} />
            <span style={{ display: 'block', width: 25, height: 2.5, background: dark ? '#ddd' : '#333', borderRadius: 2, transition: '0.3s', opacity: menuOpen ? 0 : 1 }} />
            <span style={{ display: 'block', width: 25, height: 2.5, background: dark ? '#ddd' : '#333', borderRadius: 2, transition: '0.3s', transform: menuOpen ? 'rotate(-45deg) translate(5px, -5px)' : 'none' }} />
          </button>
        </div>
      </nav>

      {/* Menu mobile */}
      {menuOpen && (
        <div style={{ position: 'fixed', top: 60, left: 0, right: 0, bottom: 0, background: dark ? '#1a1a1a' : 'white', zIndex: 199, padding: '16px 24px', display: 'flex', flexDirection: 'column', overflowY: 'auto' }} className="nav-mobile-menu">
          <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: '#999', letterSpacing: 1, padding: '4px 0 4px' }}>{t('nav_communaute')}</div>
          <Link href="/annuaire" style={ls} onClick={() => setMenuOpen(false)}><Icon name="users" /> {t('nav_annuaire')}</Link>
          <Link href="/teams" style={ls} onClick={() => setMenuOpen(false)}><Icon name="trophy" /> {t('nav_teams')}</Link>
          <Link href="/trades" style={ls} onClick={() => setMenuOpen(false)}><Icon name="swap" /> {t('nav_trades')}</Link>
          <Link href="/evenements" style={ls} onClick={() => setMenuOpen(false)}><Icon name="calendar" /> {t('nav_evenements')}</Link>
          {user && <Link href="/activite" style={ls} onClick={() => setMenuOpen(false)}><Icon name="news" /> {t('nav_activite')}</Link>}
          <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: '#999', letterSpacing: 1, padding: '16px 0 4px' }}>{t('nav_outils')}</div>
          <Link href="/scanner" style={ls} onClick={() => setMenuOpen(false)}><Icon name="camera" /> {t('nav_scanner')}</Link>
          {user && <Link href="/mes-achats" style={ls} onClick={() => setMenuOpen(false)}><Icon name="cart" /> {T('mesAchatsVentes')}</Link>}
          <Link href="/gradation" style={ls} onClick={() => setMenuOpen(false)}><Icon name="search" /> {t('nav_gradation')}</Link>
          <Link href="/setlist" style={ls} onClick={() => setMenuOpen(false)}><Icon name="list" /> {t('nav_setlist')}</Link>
          <Link href="/guides" style={ls} onClick={() => setMenuOpen(false)}><Icon name="book" /> {t('nav_guides')}</Link>
          <Link href="/recherche" style={ls} onClick={() => setMenuOpen(false)}>{t('nav_recherche')}</Link>
          <Link href="/tuto" style={ls} onClick={() => setMenuOpen(false)}>{t('nav_tuto')}</Link>
          {isAdmin && (
            <Link href="/admin" style={{ ...ls, color: '#003DA6', fontWeight: 700 }} onClick={() => setMenuOpen(false)}><Icon name="tool" /> Admin</Link>
          )}
          {user ? (
            <>
              <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: '#999', letterSpacing: 1, padding: '16px 0 4px' }}>{t('nav_my_account')}</div>
              <Link href="/notifications" style={ls} onClick={() => setMenuOpen(false)}>
                <span className={bellPulse ? 'bell-pulse' : undefined} style={{ display: 'inline-block' }}><Icon name="bell" /></span> Notifications <Badge count={notifs} />
              </Link>
              <Link href="/profil" style={ls} onClick={() => setMenuOpen(false)}>{t('nav_profil')}</Link>
              <SettingsInline />
              <div style={{ padding: '16px 0' }}>
                <button onClick={handleLogout} style={{ width: '100%', background: '#003DA6', color: 'white', border: 'none', borderRadius: 8, padding: '12px', fontWeight: 700, cursor: 'pointer', fontSize: 15 }}>{t('nav_deconnexion')}</button>
              </div>
            </>
          ) : (
            <>
              <SettingsInline />
              <div style={{ padding: '16px 0' }}>
                <Link href="/connexion" style={{ display: 'block', background: '#003DA6', color: 'white', borderRadius: 8, padding: '12px', fontWeight: 700, fontSize: 15, textAlign: 'center', textDecoration: 'none' }} onClick={() => setMenuOpen(false)}>{t('nav_connexion')}</Link>
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
