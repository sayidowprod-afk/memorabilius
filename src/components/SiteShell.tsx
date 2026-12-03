'use client'
import { usePathname } from 'next/navigation'
import Navbar from './NavBar'
import Footer from './Footer'
import ChatBubble from './ChatBubble'
import Toaster from './Toaster'
import OnboardingTooltip from './OnboardingTooltip'
import GuidedTour from './GuidedTour'
import WebOnly from './WebOnly'
import AppOnly from './AppOnly'
import FederationBand from './FederationBand'
import MobileTopBar from './MobileTopBar'
import WrappedBanner from './WrappedBanner'
import MobileBottomNav from './MobileBottomNav'
import PageTransition from './PageTransition'
import InstallBanner from './InstallBanner'
import DemoAttractMode from './DemoAttractMode'
import KeyboardAvoid from './KeyboardAvoid'

// Le quiz en direct (page spectateur + overlay OBS/Streamlabs, /quiz/[code]*)
// a besoin d'un rendu plein écran SANS le chrome habituel du site (navbar,
// footer, marges du <main>) -- l'overlay doit rester transparent pour être
// composé par-dessus le flux vidéo dans OBS, et navbar/footer par-dessus
// casseraient totalement ce rendu (contrairement au presenter admin existant,
// qui peut se contenter de les recouvrir en position:fixed puisqu'il est
// opaque).
export default function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const bare = pathname?.startsWith('/quiz/')

  if (bare) return <>{children}</>

  // Écran de livraison : plein écran, sans barre du site ni pied de page (comme un écran d'achat d'application) ; il a son propre bouton retour.
  if (pathname === '/livraison') {
    return (
      <>
        <main style={{ margin: 0, padding: 0 }}><PageTransition>{children}</PageTransition></main>
        <Toaster />
        <KeyboardAvoid />
      </>
    )
  }

  return (
    <>
      <WebOnly><Navbar /></WebOnly>
      <MobileTopBar />
      {/* bandeau « Ton année en cartes » : sous la barre du haut (jamais au-dessus), il défile avec la page */}
      <WrappedBanner />
      {/* hauteur minimale : pendant le chargement d'une page, le bandeau rouge et le pied de page restent sous l'écran au lieu de remonter au milieu puis de redescendre */}
      <main style={{ maxWidth: 'var(--page-max, 1400px)', margin: '0 auto', padding: '20px 16px', minHeight: '100vh' }}>
        <PageTransition>{children}</PageTransition>
      </main>
      <WebOnly><Footer /></WebOnly>
      <AppOnly><div style={{ paddingBottom: 40 }}><FederationBand marginTop={24} compact /></div></AppOnly>
      <ChatBubble />
      <Toaster />
      <OnboardingTooltip />
      <GuidedTour />
      <WebOnly><InstallBanner /></WebOnly>
      <MobileBottomNav />
      <DemoAttractMode />
      <KeyboardAvoid />
    </>
  )
}
