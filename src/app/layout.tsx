import type { Metadata, Viewport } from 'next'
import PauseOffscreen from '@/components/PauseOffscreen'
import './globals.css'
import './da.css'
import { ThemeProvider } from '@/lib/ThemeContext'
import { LangProvider } from '@/lib/LangContext'
import { AuthProvider } from '@/lib/AuthContext'
import { NativeProvider } from '@/lib/useIsNative'
import TrackView from '@/components/TrackView'
import NativeInit from '@/components/NativeInit'
import OfflinePrepare from '@/components/OfflinePrepare'
import HoloLight from '@/components/HoloLight'
import SnowFall from '@/components/SnowFall'
import PullToRefresh from '@/components/PullToRefresh'
import PushInit from '@/components/PushInit'
import OfflineBanner from '@/components/OfflineBanner'
import LocalRemindersInit from '@/components/LocalRemindersInit'
import ChunkErrorReload from '@/components/ChunkErrorReload'
import HangWatchdog from '@/components/HangWatchdog'
import WebVitalsReporter from '@/components/WebVitalsReporter'
import SiteShell from '@/components/SiteShell'
import ConfirmHost from '@/components/ConfirmHost'
import CommandPalette from '@/components/CommandPalette'
import NewsPopup from '@/components/NewsPopup'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#003DA6',
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: {
    default: 'Memorabilius — La plateforme des collectionneurs de cartes',
    template: '%s | Memorabilius',
  },
  description: 'Gérez et partagez votre collection de cartes de sport en 3D. Galeries interactives, annuaire des collectionneurs, trades et teams.',
  keywords: ['cartes de sport', 'collection', 'NBA', 'galerie 3D', 'trade', 'collectionneurs', 'panini', 'prizm'],
  authors: [{ name: 'Memorabilius' }],
  creator: 'Memorabilius',
  metadataBase: new URL('https://www.memorabilius.fr'),
  manifest: '/manifest.json',
  alternates: {
    types: { 'application/rss+xml': '/rss.xml' },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Memorabilius',
  },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: 'https://www.memorabilius.fr',
    siteName: 'Memorabilius',
    title: 'Memorabilius — La plateforme des collectionneurs de cartes',
    description: 'Gérez et partagez votre collection de cartes de sport en 3D.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Memorabilius' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Memorabilius — La plateforme des collectionneurs de cartes',
    description: 'Gérez et partagez votre collection de cartes de sport en 3D.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  other: {
    'google': 'notranslate',
    'privacy-policy': 'https://www.memorabilius.fr/confidentialite',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        {/* Police des titres (Thernaly, déclarée dans da.css) préchargée : sans ça elle n'est demandée qu'une fois le CSS lu, et
            sur connexion lente les titres changent de taille en cours de route (la page « saute »). L'URL doit être identique à celle du @font-face. */}
        <link rel="preload" href="/Thernaly.ttf?v=1" as="font" type="font/ttf" crossOrigin="anonymous" />
        {supabaseOrigin && (
          <>
            {/* Quasiment toutes les données de l'app viennent de Supabase — établir
                la connexion (DNS + TLS) pendant que la page charge évite d'attendre
                ce round-trip au moment du tout premier fetch. */}
            <link rel="preconnect" href={supabaseOrigin} />
            <link rel="dns-prefetch" href={supabaseOrigin} />
          </>
        )}
      </head>
      <body>
        {/* Lit le thème depuis localStorage AVANT le premier rendu React pour éviter le flash light→dark (CLS) */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem('theme')!=='light'){document.documentElement.setAttribute('data-theme','dark')}}catch(e){document.documentElement.setAttribute('data-theme','dark')};try{var a=localStorage.getItem('mb_accent');if(a&&/^#[0-9a-f]{6}$/i.test(a)){document.documentElement.style.setProperty('--accent',a);document.documentElement.setAttribute('data-accent','1')}}catch(e){};try{var h=document.documentElement,q=new URLSearchParams(location.search).get('season'),d=new Date(),m=d.getMonth()+1,j=d.getDate(),z=null;if(m===12)z='noel';else if(m===2&&j<=20)z='allstar';else if((m===4&&j>=15)||m===5||(m===6&&j<=20))z='playoffs';if(q==='noel'||q==='allstar'||q==='playoffs')z=q;else if(localStorage.getItem('mb_season_off')==='1')z=null;if(z){h.setAttribute('data-season',z);if(!h.hasAttribute('data-accent')){h.style.setProperty('--accent',{noel:'#1f9d55',allstar:'#c47f00',playoffs:'#c0262d'}[z]);h.setAttribute('data-accent','1')}}}catch(e){};try{var l=new URLSearchParams(location.search).get('leger');if(l==='1'||l==='0')localStorage.setItem('mb_lite',l);var s=localStorage.getItem('mb_lite'),g=navigator.deviceMemory||8,c=navigator.hardwareConcurrency||8;if(s==='1'||(s!=='0'&&(g<=2||(g<=4&&c<=4))))document.documentElement.setAttribute('data-lite','1')}catch(e){}` }} />
        {/* Pas de fondus pendant le démarrage : le thème appliqué après coup lançait des centaines de transitions de couleur, qui
            figeaient les téléphones. Rétablis au premier geste, sinon 2,5 s après le chargement. Voir html[data-boot] dans globals.css. */}
        <script dangerouslySetInnerHTML={{ __html: `try{(function(){var h=document.documentElement,e=['pointerdown','keydown','wheel','touchstart'],o={capture:true,passive:true},f=function(){h.removeAttribute('data-boot');e.forEach(function(n){removeEventListener(n,f,o)})};h.setAttribute('data-boot','1');e.forEach(function(n){addEventListener(n,f,o)});addEventListener('load',function(){setTimeout(f,2500)});setTimeout(f,10000)})()}catch(_){}` }} />
        {/* Filet de secours "page blanche/bloquée" (voir HangWatchdog.tsx) : tourne
            avant même l'hydratation React, donc capte aussi un blocage qui empêche
            React de démarrer du tout, pas seulement un hang après coup. */}
        {/* Membre déjà connecté (session mémorisée) : repéré AVANT le premier affichage pour que l'accueil ne montre pas le grand bandeau
            des visiteurs puis ne le remplace par le tableau de bord (la page « sautait »). Voir NativeHomeGate + .home-hero-gate dans da.css. */}
        {supabaseOrigin && <script dangerouslySetInnerHTML={{ __html: `try{var r=new URL(${JSON.stringify(supabaseOrigin)}).hostname.split('.')[0],t=JSON.parse(localStorage.getItem('sb-'+r+'-auth-token')||'null');if(t&&t.access_token){document.documentElement.setAttribute('data-member','1');var d=new Date();if(d.getMonth()===11&&!localStorage.getItem('mb_wrapped_closed_'+d.getFullYear()))document.documentElement.setAttribute('data-yearbar','1')}}catch(e){}` }} />}
        <script dangerouslySetInnerHTML={{ __html: `setTimeout(function(){try{if(!window.__memAppMounted){var k='hang-reload-at';var last=Number(sessionStorage.getItem(k)||0);if(Date.now()-last>30000){sessionStorage.setItem(k,String(Date.now()));location.reload()}}}catch(e){}},9000)` }} />
        <NativeProvider>
        <AuthProvider>
        <ThemeProvider>
          <LangProvider>
            <ChunkErrorReload />
            <HangWatchdog />
            <WebVitalsReporter />
            <NativeInit />
            <HoloLight />
            <SnowFall />
            <PauseOffscreen />
            <PushInit />
            <LocalRemindersInit />
            <OfflineBanner />
            <OfflinePrepare />
            <PullToRefresh />
            <ConfirmHost />
            <CommandPalette />
            <NewsPopup />
            <SiteShell>{children}</SiteShell>
          </LangProvider>
        </ThemeProvider>
        </AuthProvider>
        </NativeProvider>
        <TrackView />
      </body>
    </html>
  )
}
