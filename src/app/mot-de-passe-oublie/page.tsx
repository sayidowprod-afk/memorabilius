'use client'
import { useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  emailEnvoye: ['Email envoyé !', 'Email sent!', 'E-Mail gesendet!', '¡Correo enviado!', 'Email inviata!'],
  unLienDeReinitialisation: ['Un lien de réinitialisation a été envoyé à', 'A reset link was sent to', 'Ein Link zum Zurücksetzen wurde gesendet an', 'Se ha enviado un enlace de restablecimiento a', 'Un link di reimpostazione è stato inviato a'],
  verifiezVosSpamsSi: ['. Vérifiez vos spams si besoin.', '. Check your spam folder if needed.', '. Prüfe bei Bedarf deinen Spam-Ordner.', '. Revisa tu carpeta de spam si hace falta.', '. Controlla la cartella dello spam se necessario.'],
  retourALaConnexion: ['Retour à la connexion', 'Back to sign in', 'Zurück zur Anmeldung', 'Volver al inicio de sesión', 'Torna all’accesso'],
  motDePasseOublie: ['Mot de passe oublié', 'Forgot your password', 'Passwort vergessen', 'Contraseña olvidada', 'Password dimenticata'],
  entrezVotreEmailPour: ['Entrez votre email pour recevoir un lien de réinitialisation.', 'Enter your email to receive a reset link.', 'Gib deine E-Mail-Adresse ein, um einen Link zum Zurücksetzen zu erhalten.', 'Introduce tu email para recibir un enlace de restablecimiento.', 'Inserisci la tua email per ricevere un link di reimpostazione.'],
  envoyerLeLien: ['Envoyer le lien', 'Send the link', 'Link senden', 'Enviar el enlace', 'Invia il link'],
  retourALaConnexion2: ['← Retour à la connexion', '← Back to sign in', '← Zurück zur Anmeldung', '← Volver al inicio de sesión', '← Torna all’accesso'],
})
type TFn = ReturnType<typeof useT>

export default function MotDePasseOublie() {
  const T = useT()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://www.memorabilius.fr/reset-password',
    })
    if (error) { setError(error.message); setLoading(false); return }
    setSent(true)
    setLoading(false)
  }

  if (sent) return (
    <div style={{ maxWidth: 480, margin: '80px auto', textAlign: 'center', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ fontSize: 64, marginBottom: 24 }}>📧</div>
      <h1 style={{ fontWeight: 900, fontSize: 28, marginBottom: 12 }}>{T('emailEnvoye')}</h1>
      <p style={{ color: 'var(--text2, #666)', fontSize: 16, lineHeight: 1.6, marginBottom: 32 }}>
        {T('unLienDeReinitialisation')} <strong>{email}</strong>{T('verifiezVosSpamsSi')}
      </p>
      <Link href="/connexion" className="btn-main btn-primary">{T('retourALaConnexion')}</Link>
    </div>
  )

  return (
    <div style={{ maxWidth: 460, margin: '60px auto', fontFamily: 'Inter, sans-serif', padding: '0 16px', boxSizing: 'border-box' }}>
      <div style={{ background: 'var(--card-bg, #fff)', borderRadius: 16, padding: 40, boxShadow: '0 10px 40px rgba(0,0,0,0.08)', maxWidth: '100%', boxSizing: 'border-box' }}>
        <h1 style={{ fontWeight: 900, fontSize: 28, marginBottom: 8 }}>{T('motDePasseOublie')}</h1>
        <p style={{ color: 'var(--text2, #666)', marginBottom: 30, fontSize: 14 }}>{T('entrezVotreEmailPour')}</p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="forgot-email" style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text3, #888)', display: 'block', marginBottom: 6 }}>Email</label>
            <input id="forgot-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="votre@email.com" />
          </div>
          {error && <p style={{ color: '#e74c3c', fontSize: 13 }}>{error}</p>}
          <button type="submit" className="btn-main btn-primary" disabled={loading}>
            {loading ? 'Envoi...' : T('envoyerLeLien')}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text2, #666)' }}>
          <Link href="/connexion" style={{ color: '#003DA6', fontWeight: 700 }}>{T('retourALaConnexion2')}</Link>
        </p>
      </div>
    </div>
  )
}
