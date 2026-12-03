'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getMyBasics, getUnreadNotifs } from '@/lib/sharedMe'
import { setAppBadge } from '@/lib/appBadge'
import { unsubscribeAllPush } from '@/lib/pushUnsubscribe'
import { useAuth } from '@/lib/AuthContext'
import { useTheme } from '@/lib/ThemeContext'
import { useLang } from '@/lib/LangContext'
import { useIsNative, useIsAppUI } from '@/lib/useIsNative'
import { ownGalleryHref } from '@/lib/ownGallery'
import { hapticTap } from '@/lib/haptics'
import { clearOfflineUserData } from '@/lib/offline'
import BottomSheet from '@/components/BottomSheet'
import { NAV_CONTENT_HEIGHT, NAV_SAFE_AREA_BOTTOM, NAV_TOTAL_HEIGHT_CSS } from '@/lib/nativeLayout'
import Icon from '@/components/Icon'

const COMMUNAUTE_PATHS = ['/annuaire', '/teams', '/trades', '/evenements', '/activite']
const OUTILS_PATHS = ['/scanner', '/gradation', '/setlist', '/guides', '/recherche', '/profil', '/mes-achats']

const UsersIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
)

const ToolIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  </svg>
)

export default function MobileBottomNav() {
  const isNative = useIsNative()
  const isApp = useIsAppUI()
  const { user } = useAuth()
  const { dark } = useTheme()
  const { t } = useLang()
  const router = useRouter()
  const pathname = usePathname()

  const [sheet, setSheet] = useState<'communaute' | 'outils' | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [notifs, setNotifs] = useState(0)
  const [keyboardOpen, setKeyboardOpen] = useState(false)

  const sheetRef = useRef(sheet)
  useEffect(() => { sheetRef.current = sheet }, [sheet])

  const pathnameRef = useRef(pathname)
  useEffect(() => { pathnameRef.current = pathname }, [pathname])

  useEffect(() => { setSheet(null) }, [pathname])

  useEffect(() => {
    if (!isNative) return
    let remove: (() => void) | undefined
    import('@capacitor/app').then(({ App }) => {
      App.addListener('backButton', () => {
        if (sheetRef.current) { setSheet(null); return }
        if (pathnameRef.current === '/') { App.exitApp(); return }
        router.back()
      }).then(listener => { remove = () => listener.remove() })
    })
    return () => { remove?.() }
  }, [isNative])

  useEffect(() => {
    if (!user) { setIsAdmin(false); return }
    getMyBasics(user.id).then(p => setIsAdmin(p?.is_admin ?? false)).catch(() => {})
  }, [user?.id])

  useEffect(() => {
    if (!user) { setNotifs(0); return }
    getUnreadNotifs(user.id).then(n => setNotifs(n)).catch(() => {})
  }, [user?.id, pathname])

  useEffect(() => {
    document.body.classList.toggle('native-bottom-nav', isApp)
    return () => { document.body.classList.remove('native-bottom-nav') }
  }, [isApp])

  // La barre est plus haute que les 56px prévus (icône centrale, taille de police du téléphone) : on donne aux barres
  // d'action des pages sa hauteur réelle, sinon leur bas passe dessous.
  const navRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = navRef.current
    if (!el) return
    const measure = () => { if (el.offsetHeight) document.body.style.setProperty('--bottom-nav-h', el.offsetHeight + 'px') }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el, { box: 'border-box' })
    return () => { observer.disconnect(); document.body.style.removeProperty('--bottom-nav-h') }
  }, [isApp, keyboardOpen])

  // L'icone carte flottante (marginTop:-20, depasse au-dessus de la barre) se
  // retrouvait par-dessus le champ de saisie quand le clavier remonte le
  // contenu (ex: page messages) -- la barre entiere se cache tant que le
  // clavier est ouvert, comme la plupart des apps de chat.
  useEffect(() => {
    if (!isNative) return
    let removeShow: (() => void) | undefined
    let removeHide: (() => void) | undefined
    import('@capacitor/keyboard').then(({ Keyboard }) => {
      Keyboard.addListener('keyboardWillShow', () => setKeyboardOpen(true)).then(l => { removeShow = () => l.remove() })
      Keyboard.addListener('keyboardWillHide', () => setKeyboardOpen(false)).then(l => { removeHide = () => l.remove() })
    })
    return () => { removeShow?.(); removeHide?.() }
  }, [isNative])

  // PWA installee : pas de plugin clavier, on detecte le clavier virtuel par la reduction de la zone visible
  useEffect(() => {
    if (!isApp || isNative) return
    const vv = window.visualViewport
    if (!vv) return
    const onResize = () => setKeyboardOpen(window.innerHeight - vv.height > 150)
    vv.addEventListener('resize', onResize)
    return () => vv.removeEventListener('resize', onResize)
  }, [isApp, isNative])

  if (!isApp || keyboardOpen) return null

  const toggle = (name: 'communaute' | 'outils') => {
    hapticTap()
    setSheet(cur => cur === name ? null : name)
  }

  const communauteActive = COMMUNAUTE_PATHS.some(p => pathname.startsWith(p))
  const outilsActive = OUTILS_PATHS.some(p => pathname.startsWith(p))
  // « Ma galerie » est actif sur ta propre galerie (et ses sous-pages), pas sur celle d'un autre membre
  const galerieActive = !!user && (pathname === `/galerie/${user.id}` || pathname.startsWith(`/galerie/${user.id}/`))

  const dropItemStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 10, padding: '13px 12px',
    color: dark ? '#eee' : '#222', fontWeight: 600, fontSize: 15, textDecoration: 'none',
    borderRadius: 10,
  }

  const tabColor = (active: boolean) => active ? 'var(--accent, #003DA6)' : (dark ? '#888' : '#888')

  const handleLogout = async () => {
    setSheet(null)
    await unsubscribeAllPush()
    setAppBadge(0)
    clearOfflineUserData()
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <>
      <div
        ref={navRef}
        className="mobile-bottom-nav-bar"
        role="navigation"
        aria-label={t('nav_communaute') + ' / ' + t('nav_galerie') + ' / ' + t('nav_outils')}
        style={{
          // z-index tres eleve, deliberement : c'est la navigation GLOBALE de l'app,
          // elle ne doit jamais se retrouver sous une bannière/barre d'action propre
          // a une page (plusieurs a 8500-9999 sur la galerie, ex: bannière d'inscription,
          // barre de sélection multiple) qui pourrait sinon peindre par-dessus son
          // libellé — signalé : "Ma galerie" caché/coupe en bas de l'app Android.
          position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 99999, minHeight: NAV_CONTENT_HEIGHT,
          background: dark ? '#1a1a1a' : 'white',
          borderTop: '2px solid var(--accent, #003DA6)',
          paddingBottom: NAV_SAFE_AREA_BOTTOM,
          display: 'flex', alignItems: 'center', justifyContent: 'space-around',
        }}
      >
        <button
          onClick={() => toggle('communaute')}
          className="nav-tap-bounce"
          aria-haspopup="menu"
          aria-expanded={sheet === 'communaute'}
          aria-current={communauteActive ? 'page' : undefined}
          aria-label={notifs > 0 ? `${t('nav_communaute')} (${notifs > 9 ? '9+' : notifs} notifications)` : t('nav_communaute')}
          style={{
            position: 'relative', flex: 1, background: 'none', border: 'none', cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3,
            padding: '4px 4px', color: tabColor(communauteActive || sheet === 'communaute'),
          }}
        >
          <span style={{ position: 'relative' }} aria-hidden="true">
            <UsersIcon />
            {notifs > 0 && (
              <span style={{
                position: 'absolute', top: -3, right: -6, background: '#e74c3c', color: 'white',
                borderRadius: '50%', minWidth: 15, height: 15, fontSize: 9, fontWeight: 900,
                display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px',
                border: `2px solid ${dark ? '#1a1a1a' : 'white'}`,
              }}>{notifs > 9 ? '9+' : notifs}</span>
            )}
          </span>
          <span style={{ fontSize: 11, fontWeight: 700, lineHeight: 1 }} aria-hidden="true">{t('nav_communaute')}</span>
          <span className={'nav-active-bar' + ((communauteActive || sheet === 'communaute') ? ' on' : '')} aria-hidden="true" />
        </button>

        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          <Link
            href={ownGalleryHref(user?.id)}
            onClick={() => hapticTap()}
            className="nav-tap-bounce"
            aria-label={t('nav_galerie')}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
              textDecoration: 'none', marginTop: -20,
            }}
          >
            <div className="nav-gallery-cards" style={{ position: 'relative', width: 70, height: 62 }} aria-hidden="true">
              <div className="nav-gallery-card-1" style={{
                position: 'absolute', top: 2, left: 8, width: 38, height: 52, borderRadius: 9,
                background: 'linear-gradient(160deg,#6d97ee,#2352c9)',
                transform: 'rotate(-15deg)',
                boxShadow: '0 3px 8px rgba(0,0,0,.28)',
                border: `2px solid ${dark ? '#1a1a1a' : 'white'}`,
              }} />
              <div className="nav-gallery-card-2" style={{
                position: 'absolute', top: 2, left: 24, width: 38, height: 52, borderRadius: 9,
                background: 'linear-gradient(160deg,#1e63e0,#00307e)',
                transform: 'rotate(12deg)',
                boxShadow: '0 6px 16px rgba(0,61,166,.5)',
                border: `2px solid ${dark ? '#1a1a1a' : 'white'}`,
              }} />
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent, #003DA6)' }} aria-hidden="true">{t('nav_galerie')}</span>
            <span className={'nav-active-bar' + (galerieActive ? ' on' : '')} aria-hidden="true" />
          </Link>
        </div>

        <button
          onClick={() => toggle('outils')}
          className="nav-tap-bounce"
          aria-haspopup="menu"
          aria-expanded={sheet === 'outils'}
          aria-current={outilsActive ? 'page' : undefined}
          aria-label={t('nav_outils')}
          style={{
            position: 'relative', flex: 1, background: 'none', border: 'none', cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3,
            padding: '4px 4px', color: tabColor(outilsActive || sheet === 'outils'),
          }}
        >
          <span aria-hidden="true"><ToolIcon /></span>
          <span style={{ fontSize: 11, fontWeight: 700, lineHeight: 1 }} aria-hidden="true">{t('nav_outils')}</span>
          <span className={'nav-active-bar' + ((outilsActive || sheet === 'outils') ? ' on' : '')} aria-hidden="true" />
        </button>
      </div>

      <BottomSheet open={sheet === 'communaute'} onClose={() => setSheet(null)} title={t('nav_communaute')} bottomOffset={NAV_TOTAL_HEIGHT_CSS}>
        <Link href="/annuaire" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="users" /> {t('nav_annuaire')}</Link>
        <Link href="/teams" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="trophy" /> {t('nav_teams')}</Link>
        <Link href="/trades" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="swap" /> {t('nav_trades')}</Link>
        <Link href="/evenements" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="calendar" /> {t('nav_evenements')}</Link>
        {user && <Link href="/activite" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="news" /> {t('nav_activite')}</Link>}
      </BottomSheet>

      <BottomSheet open={sheet === 'outils'} onClose={() => setSheet(null)} title={t('nav_outils')} bottomOffset={NAV_TOTAL_HEIGHT_CSS}>
        <Link href="/scanner" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="camera" /> {t('nav_scanner')}</Link>
        {user && <Link href="/mes-achats" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="cart" /> Mes achats & ventes</Link>}
        <Link href="/gradation" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="search" /> {t('nav_gradation')}</Link>
        <Link href="/setlist" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="list" /> {t('nav_setlist')}</Link>
        <Link href="/guides" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="book" /> {t('nav_guides')}</Link>
        <Link href="/recherche" style={dropItemStyle} onClick={() => setSheet(null)}>{t('nav_recherche')}</Link>
        {isAdmin && (
          <Link href="/admin" style={{ ...dropItemStyle, color: 'var(--accent, #003DA6)' }} onClick={() => setSheet(null)}><Icon name="tool" /> Admin</Link>
        )}

        {user && (
          <>
            <div style={{ margin: '6px 12px', borderTop: `1px solid ${dark ? '#2a2a2a' : '#f0f0f0'}` }} />
            <Link href="/profil" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="user" /> {t('nav_profil')}</Link>
          </>
        )}

        <Link href="/parametres" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="gear" /> {t('settings_title')}</Link>

        {!user && (
          <>
            <div style={{ margin: '6px 12px', borderTop: `1px solid ${dark ? '#2a2a2a' : '#f0f0f0'}` }} />
            <Link href="/connexion" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="key" /> {t('nav_connexion')}</Link>
            <Link href="/sinscrire" style={dropItemStyle} onClick={() => setSheet(null)}><Icon name="sparkle" /> {t('nav_inscription')}</Link>
          </>
        )}

        <div style={{ margin: '6px 12px', borderTop: `1px solid ${dark ? '#2a2a2a' : '#f0f0f0'}` }} />

        {user && (
          <button onClick={handleLogout} style={{ ...dropItemStyle, width: '100%', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', color: '#c0392b' }}>
            🚪 {t('nav_deconnexion')}
          </button>
        )}
      </BottomSheet>
    </>
  )
}
