'use client'
import Link from 'next/link'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  connexionAnnulee: ['Connexion annulée', 'Connection cancelled', 'Verbindung abgebrochen', 'Conexión cancelada', 'Connessione annullata'],
  tonCompteEbayN: ['Ton compte eBay n’a pas été relié : rien n’a été importé. Tu peux réessayer quand tu veux.', 'Your eBay account was not linked: nothing was imported. You can try again whenever you like.', 'Dein eBay-Konto wurde nicht verknüpft: Es wurde nichts importiert. Du kannst es jederzeit erneut versuchen.', 'Tu cuenta de eBay no se ha vinculado: no se ha importado nada. Puedes volver a intentarlo cuando quieras.', 'Il tuo account eBay non è stato collegato: non è stato importato nulla. Puoi riprovare quando vuoi.'],
  retourAMesAchats: ['Retour à Mes achats', 'Back to My purchases', 'Zurück zu Meine Käufe', 'Volver a Mis compras', 'Torna ai miei acquisti'],
})
type TFn = ReturnType<typeof useT>

// Adresse de refus déclarée dans le portail eBay : le membre a annulé l'autorisation chez eBay.
export default function EbayRefus() {
  const T = useT()
  return (
    <div style={{ maxWidth: 520, margin: '80px auto', padding: '0 16px', textAlign: 'center' }}>
      <h1 style={{ fontSize: 30, margin: '0 0 14px' }}>{T('connexionAnnulee')}</h1>
      <p style={{ color: 'var(--text2)', lineHeight: 1.5, margin: '0 0 22px' }}>
        {T('tonCompteEbayN')}
      </p>
      <Link href="/mes-achats" className="btn-main" style={{ display: 'inline-block', padding: '12px 22px', textDecoration: 'none' }}>{T('retourAMesAchats')}</Link>
    </div>
  )
}
