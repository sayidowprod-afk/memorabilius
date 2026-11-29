'use client'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  lesMotsDePasse: ['Les mots de passe ne correspondent pas', 'The passwords do not match', 'Die Passwörter stimmen nicht überein', 'Las contraseñas no coinciden', 'Le password non corrispondono'],
  minimum6Caracteres: ['Minimum 6 caractères', 'Minimum 6 characters', 'Mindestens 6 Zeichen', 'Mínimo 6 caracteres', 'Minimo 6 caratteri'],
  ceLienAExpire: ['Ce lien a expiré ou a déjà été utilisé. Redemandez un email de réinitialisation.', 'This link has expired or has already been used. Request a new reset email.', 'Dieser Link ist abgelaufen oder wurde bereits verwendet. Fordere eine neue E-Mail zum Zurücksetzen an.', 'Este enlace ha caducado o ya se ha usado. Solicita un nuevo correo de restablecimiento.', 'Questo link è scaduto o è già stato usato. Richiedi una nuova email di reimpostazione.'],
  verificationDuLienEn: ['Vérification du lien en cours...', 'Checking the link...', 'Link wird überprüft...', 'Comprobando el enlace...', 'Verifica del link...'],
  nouveauMotDePasse: ['Nouveau mot de passe', 'New password', 'Neues Passwort', 'Nueva contraseña', 'Nuova password'],
  choisissezUnNouveauMot: ['Choisissez un nouveau mot de passe pour votre compte.', 'Choose a new password for your account.', 'Wähle ein neues Passwort für dein Konto.', 'Elige una nueva contraseña para tu cuenta.', 'Scegli una nuova password per il tuo account.'],
  min6Caracteres: ['Min. 6 caractères', 'Min. 6 characters', 'Mind. 6 Zeichen', 'Mín. 6 caracteres', 'Min. 6 caratteri'],
  confirmer: ['Confirmer', 'Confirm', 'Bestätigen', 'Confirmar', 'Conferma'],
  repetezLeMotDe: ['Répétez le mot de passe', 'Repeat the password', 'Passwort wiederholen', 'Repite la contraseña', 'Ripeti la password'],
  miseAJour: ['Mise à jour...', 'Updating...', 'Wird aktualisiert...', 'Actualizando...', 'Aggiornamento...'],
  changerMonMotDe: ['Changer mon mot de passe', 'Change my password', 'Mein Passwort ändern', 'Cambiar mi contraseña', 'Cambia la mia password'],
})
type TFn = ReturnType<typeof useT>

export default function ResetPassword() {
  const T = useT()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  // Repli pour l'ancien format de lien (ConfirmationURL -> hash
  // #access_token=...&type=recovery) : Supabase etablit alors la session
  // automatiquement des le chargement de la page.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setReady(true)
    })
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true) })
    return () => subscription.unsubscribe()
  }, [])

  // Nouveau format : le lien pointe directement vers cette page avec
  // token_hash en query param (jamais vers l'endpoint /verify de Supabase).
  // On ne verifie ce token qu'au clic sur "Changer mon mot de passe", jamais
  // au simple chargement -- certains clients mail (scanners de securite
  // d'entreprise, previsualisation automatique) chargent les liens des
  // emails pour les analyser avant que la vraie personne ne clique. Si la
  // verification se declenchait au chargement, ce prefetch consommerait le
  // token a usage unique en premier, laissant la page bloquee sur
  // "Verification du lien..." indefiniment pour l'utilisateur reel -- bug
  // constate en prod. Voir aussi le template email (Supabase Dashboard >
  // Authentication > Emails > Reset password) qui doit utiliser ce format :
  // {{ .SiteURL }}/reset-password?token_hash={{ .TokenHash }}&type=recovery
  const tokenHash = searchParams.get('token_hash')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirm) { setError(T('lesMotsDePasse')); return }
    if (password.length < 6) { setError(T('minimum6Caracteres')); return }
    setLoading(true)
    setError('')

    if (!ready && tokenHash) {
      const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
      if (verifyError) {
        const expired = /expired|invalid/i.test(verifyError.message)
        setError(expired
          ? T('ceLienAExpire')
          : verifyError.message)
        setLoading(false)
        return
      }
    }

    const { error } = await supabase.auth.updateUser({ password })
    if (error) { setError(error.message); setLoading(false); return }
    router.push('/profil')
  }

  // Ni token_hash (nouveau format) ni session deja etablie (ancien format) :
  // on attend l'evenement PASSWORD_RECOVERY quelques instants.
  if (!ready && !tokenHash) return (
    <div style={{ maxWidth: 480, margin: '80px auto', textAlign: 'center', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ fontSize: 64, marginBottom: 24 }}>⏳</div>
      <p style={{ color: 'var(--text2, #666)' }}>{T('verificationDuLienEn')}</p>
    </div>
  )

  return (
    <div style={{ maxWidth: 460, margin: '60px auto', fontFamily: 'Inter, sans-serif', padding: '0 16px', boxSizing: 'border-box' }}>
      <div style={{ background: 'var(--card-bg, #fff)', borderRadius: 16, padding: 40, boxShadow: '0 10px 40px rgba(0,0,0,0.08)', maxWidth: '100%', boxSizing: 'border-box' }}>
        <h1 style={{ fontWeight: 900, fontSize: 28, marginBottom: 8 }}>{T('nouveauMotDePasse')}</h1>
        <p style={{ color: 'var(--text2, #666)', marginBottom: 30, fontSize: 14 }}>{T('choisissezUnNouveauMot')}</p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="reset-password-new" style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text3, #888)', display: 'block', marginBottom: 6 }}>{T('nouveauMotDePasse')}</label>
            <input id="reset-password-new" type="password" required placeholder={T('min6Caracteres')} value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <div>
            <label htmlFor="reset-password-confirm" style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text3, #888)', display: 'block', marginBottom: 6 }}>{T('confirmer')}</label>
            <input id="reset-password-confirm" type="password" required placeholder={T('repetezLeMotDe')} value={confirm} onChange={e => setConfirm(e.target.value)} />
          </div>
          {error && <p style={{ color: '#e74c3c', fontSize: 13 }}>{error}</p>}
          <button type="submit" className="btn-main btn-primary" disabled={loading}>
            {loading ? T('miseAJour') : T('changerMonMotDe')}
          </button>
        </form>
      </div>
    </div>
  )
}
