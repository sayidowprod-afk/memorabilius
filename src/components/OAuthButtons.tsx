'use client'
import { makeUseT } from '@/lib/i18nFeature'
import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/lib/ThemeContext'
import { useIsNative } from '@/lib/useIsNative'

type Provider = 'apple' | 'google' | 'twitter' | 'discord'

const PROVIDERS: { id: Provider; label: string; bg: string; color: string; border: string; logo: React.ReactNode }[] = [
  // Apple : uniquement dans l'app iPhone (voir signIn plus bas) ; exigé par l'App Store dès qu'une autre connexion sociale est proposée.
  {
    id: 'apple',
    label: 'Apple',
    bg: '#000',
    color: '#fff',
    border: '#000',
    logo: (
      <svg width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="white">
        <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/>
      </svg>
    ),
  },
  {
    id: 'google',
    label: 'Google',
    bg: '#fff',
    color: '#3c3c3c',
    border: '#dadce0',
    logo: (
      <svg width="18" height="18" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        <path fill="none" d="M0 0h48v48H0z"/>
      </svg>
    ),
  },
  {
    id: 'twitter',
    label: 'X / Twitter',
    bg: '#000',
    color: '#fff',
    border: '#000',
    logo: (
      <svg width="18" height="18" viewBox="0 0 1200 1227" xmlns="http://www.w3.org/2000/svg" fill="white">
        <path d="M714.163 519.284 1160.89 0h-105.86L667.137 450.887 357.328 0H0l468.492 681.821L0 1226.37h105.866l409.625-476.152 327.181 476.152H1200L714.137 519.284h.026ZM569.165 687.828l-47.468-67.894-377.686-540.24h162.604l304.797 435.991 47.468 67.894 396.2 566.721H892.476L569.165 687.854v-.026Z"/>
      </svg>
    ),
  },
  {
    id: 'discord',
    label: 'Discord',
    bg: '#5865F2',
    color: '#fff',
    border: '#5865F2',
    logo: (
      <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="white">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z"/>
      </svg>
    ),
  },
]

interface OAuthButtonsProps {
  mode: 'connexion' | 'inscription'
}

const useT = makeUseT({
  orSignIn: ['ou se connecter avec', 'or sign in with', 'oder anmelden mit', 'o inicia sesión con', 'oppure accedi con'],
  orContinue: ['ou continuer avec', 'or continue with', 'oder weiter mit', 'o continúa con', 'oppure continua con'],
  redirecting: ['Redirection…', 'Redirecting…', 'Weiterleitung…', 'Redirigiendo…', 'Reindirizzamento…'],
  continueWith: ['Continuer avec {p}', 'Continue with {p}', 'Weiter mit {p}', 'Continuar con {p}', 'Continua con {p}'],
})

export default function OAuthButtons({ mode }: OAuthButtonsProps) {
  const T = useT()
  const { dark } = useTheme()
  const isNative = useIsNative()
  const [loading, setLoading] = useState<Provider | null>(null)
  const [isIOSApp, setIsIOSApp] = useState(false)
  useEffect(() => { setIsIOSApp(Capacitor.getPlatform() === 'ios') }, [])

  async function signIn(provider: Provider) {
    setLoading(provider)

    if (provider === 'apple') {
      // Connexion Apple native (fenêtre du système + Face ID) : le jeton d'identité d'Apple est échangé contre une session Supabase.
      // Rien à renouveler côté Apple (contrairement à la connexion Apple par le web, dont la clé expire tous les 6 mois).
      try {
        const { SignInWithApple } = await import('@capacitor-community/apple-sign-in')
        const res = await SignInWithApple.authorize({ clientId: 'fr.memorabilius.app', redirectURI: `${window.location.origin}/auth/callback`, scopes: 'email name' })
        const token = res.response?.identityToken
        if (!token) throw new Error('jeton Apple manquant')
        const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token })
        if (error) throw error
        window.location.assign('/auth/callback')
      } catch { setLoading(null) }   // annulé par l'utilisateur ou refusé : on revient aux boutons
      return
    }

    if (isNative) {
      // Sur l'app, une redirection classique navigue la WebView elle-même vers
      // Google -- politique que Google bloque désormais pour toute WebView
      // "embarquée" ("This browser or app may not be secure"), qui bascule
      // alors vers le navigateur système. Le login s'y termine bien, mais
      // cette session vit dans le navigateur externe, jamais dans l'app : vue
      // par l'utilisateur comme "ça m'ouvre le site au lieu de me connecter
      // dans l'app". skipBrowserRedirect + Browser.open() ouvre Google dans un
      // onglet in-app (Custom Tabs/SFSafariViewController, autorisé par Google)
      // que NativeInit.tsx referme lui-même via appUrlOpen une fois le retour
      // vers /auth/callback détecté, en échangeant le code dans la session de
      // l'app plutôt que dans celle du navigateur.
      const { data } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          skipBrowserRedirect: true,
        },
      })
      if (!data?.url) { setLoading(null); return }
      try {
        const { Browser } = await import('@capacitor/browser')
        await Browser.open({ url: data.url })
      } catch {
        // Plugin natif pas encore present (ancienne version de l'app pas a
        // jour) -- repli sur l'ancien comportement plutot que de rester
        // bloque sur "Redirection..." indefiniment.
        window.location.href = data.url
      }
      return
    }

    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    // La redirection se fait automatiquement — pas besoin de reset loading
  }

  const dividerColor = dark ? '#333' : '#e5e7eb'
  const dividerTxt   = dark ? '#666' : '#9ca3af'

  return (
    <div>
      {/* Séparateur */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '24px 0' }}>
        <div style={{ flex: 1, height: 1, background: dividerColor }} />
        <span style={{ fontSize: 12, color: dividerTxt, fontWeight: 600, whiteSpace: 'nowrap' }}>
          {mode === 'connexion' ? T('orSignIn') : T('orContinue')}
        </span>
        <div style={{ flex: 1, height: 1, background: dividerColor }} />
      </div>

      {/* Boutons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {PROVIDERS.filter(p => p.id !== 'apple' || isIOSApp).map(p => (
          <button
            key={p.id}
            onClick={() => signIn(p.id)}
            disabled={loading !== null}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              background: p.bg, color: p.color,
              border: `1.5px solid ${p.border}`,
              borderRadius: 10, padding: '11px 16px',
              fontSize: 14, fontWeight: 600, cursor: loading ? 'wait' : 'pointer',
              opacity: loading && loading !== p.id ? 0.5 : 1,
              transition: 'opacity 0.2s, transform 0.15s',
              width: '100%',
            }}
            onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLButtonElement).style.opacity = '0.85' }}
            onMouseLeave={e => { if (!loading) (e.currentTarget as HTMLButtonElement).style.opacity = '1' }}
          >
            {loading === p.id
              ? <span style={{ width: 18, height: 18, border: `2px solid ${p.color}`, borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'oauthSpin 0.7s linear infinite' }} />
              : p.logo
            }
            {loading === p.id ? T('redirecting') : T('continueWith', { p: p.label })}
          </button>
        ))}
      </div>
      <style>{`@keyframes oauthSpin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
