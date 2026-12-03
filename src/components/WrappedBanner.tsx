'use client'
// Bandeau « Ton année en cartes est prête », en haut du site, pendant le mois de décembre seulement (comme un bilan annuel).
// Il mène à la galerie du membre, où s'ouvre la vidéo (?bilan=1). Fermable : il ne revient plus pour cette année.
import { useEffect } from 'react'
import Link from 'next/link'
import { useAuth } from '@/lib/AuthContext'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  tonAnneeEnCartes: ['Ton année en cartes {v0} est prête.', 'Your {v0} year in cards is ready.', 'Dein Kartenjahr {v0} ist fertig.', 'Tu año en cartas {v0} está listo.', 'Il tuo anno in carte {v0} è pronto.'],
  decouvreTaVideo: ['Découvre ta vidéo →', 'See your video →', 'Dein Video ansehen →', 'Descubre tu vídeo →', 'Scopri il tuo video →'],
  fermerLeBandeau: ['Fermer le bandeau', 'Close the banner', 'Banner schließen', 'Cerrar el banner', 'Chiudi il banner'],
})
type TFn = ReturnType<typeof useT>

// Le bandeau est toujours dans la page, caché : le script du <head> (layout.tsx) le montre AVANT le premier affichage à un membre connu (html[data-yearbar]).
// Avant, il n'apparaissait qu'une fois la session lue, et poussait toute la page vers le bas (principal saut de page du site en décembre).
export default function WrappedBanner() {
  const T = useT()
  const { user, loading } = useAuth()
  const year = new Date().getFullYear()
  const key = `mb_wrapped_closed_${year}`

  useEffect(() => {
    if (loading) return
    let on = new Date().getMonth() === 11 && !!user
    if (on) try { if (localStorage.getItem(key)) on = false } catch { /* stockage indisponible : le bandeau s'affiche */ }
    document.documentElement.toggleAttribute('data-yearbar', on)
  }, [user, loading, key])

  const close = () => { document.documentElement.removeAttribute('data-yearbar'); try { localStorage.setItem(key, '1') } catch { /* tant pis */ } }
  return (
    <div className="year-bar" style={{ alignItems: 'center', gap: 10, padding: '9px 14px', background: 'linear-gradient(90deg,#08102b,#1b2f78)', color: '#fff', borderBottom: '2px solid #ffd84d' }}>
      <span aria-hidden style={{ fontSize: 18 }}>📅</span>
      <Link href={user ? `/galerie/${user.id}?bilan=1` : '/'} prefetch={false} style={{ flex: 1, minWidth: 0, color: '#fff', textDecoration: 'none', fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>
        <span style={{ color: '#ffd84d' }} suppressHydrationWarning>{T('tonAnneeEnCartes', { v0: year })}</span> <span style={{ color: '#b8c4ff', fontWeight: 600 }}>{T('decouvreTaVideo')}</span>
      </Link>
      <button type="button" onClick={close} aria-label={T('fermerLeBandeau')} style={{ background: 'none', border: 'none', color: '#b8c4ff', fontSize: 20, lineHeight: 1, cursor: 'pointer', padding: '2px 6px' }}>×</button>
    </div>
  )
}
