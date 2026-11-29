'use client'
import { useEffect, useState } from 'react'
import { useTheme } from '@/lib/ThemeContext'
import { currentLocale } from '@/lib/uiLocale'
import { makeUseT, translate } from '@/lib/i18nFeature'
import { currentLang } from '@/lib/uiLocale'

const useT = makeUseT({
  down: ['● Indisponible', '● Unavailable', '● Nicht verfügbar', '● No disponible', '● Non disponibile'],
  statutDeMemorabilius: ['Statut de Memorabilius', 'Memorabilius status', 'Status von Memorabilius', 'Estado de Memorabilius', 'Stato di Memorabilius'],
  verificationEnDirectActualisee: ['Vérification en direct, actualisée automatiquement toutes les minutes.', 'Live check, refreshed automatically every minute.', 'Live-Prüfung, jede Minute automatisch aktualisiert.', 'Comprobación en directo, actualizada automáticamente cada minuto.', 'Verifica in tempo reale, aggiornata automaticamente ogni minuto.'],
  verification: ['Vérification…', 'Checking…', 'Wird geprüft…', 'Comprobando…', 'Verifica…'],
  tousLesSystemesFonctionnent: ['Tous les systèmes fonctionnent', 'All systems operational', 'Alle Systeme funktionieren', 'Todos los sistemas funcionan', 'Tutti i sistemi funzionano'],
  unProblemeEstEn: ['Un problème est en cours', 'An issue is ongoing', 'Es liegt ein Problem vor', 'Hay un problema en curso', 'È in corso un problema'],
  derniereVerification: ['Dernière vérification : {v0}', 'Last check: {v0}', 'Letzte Prüfung: {v0}', 'Última comprobación: {v0}', 'Ultima verifica: {v0}'],
  operationnel: ['● Opérationnel', '● Operational', '● Betriebsbereit', '● Operativo', '● Operativo'],
  unProblemePersistant: ['Un problème persistant ?', 'Persistent problem?', 'Anhaltendes Problem?', '¿Problema persistente?', 'Problema persistente?'],
})
type TFn = ReturnType<typeof useT>

interface StatusResult {
  ok: boolean
  checks: Record<string, boolean>
  checkedAt: string
}

const CHECK_LABELS: Record<string, string> = {
  api: 'API',
  get database() { return translate(['Base de données', 'Database', 'Datenbank', 'Base de datos', 'Database'], currentLang()) },
}

export default function StatusPage() {
  const T = useT()
  const { dark } = useTheme()
  const [result, setResult] = useState<StatusResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const check = async () => {
    setLoading(true)
    setError(false)
    try {
      const r = await fetch('/api/status', { cache: 'no-store' })
      const data = await r.json()
      setResult(data)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    check()
    const interval = setInterval(check, 60_000)
    return () => clearInterval(interval)
  }, [])

  const overallOk = result?.ok && !error

  return (
    <div style={{ maxWidth: 560, margin: '40px auto', padding: '0 16px' }}>
      <h1 style={{ fontWeight: 900, fontSize: 26, marginBottom: 6 }}>{T('statutDeMemorabilius')}</h1>
      <p style={{ color: dark ? '#999' : '#666', fontSize: 14, marginBottom: 24 }}>
        {T('verificationEnDirectActualisee')}
      </p>

      <div style={{
        background: dark ? '#1e1e1e' : 'white', borderRadius: 16, padding: 24,
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)', marginBottom: 20,
        display: 'flex', alignItems: 'center', gap: 14,
      }}>
        <div style={{
          width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
          background: loading ? '#ccc' : overallOk ? '#2ecc71' : '#e74c3c',
        }} />
        <div>
          <div style={{ fontWeight: 800, fontSize: 16 }}>
            {loading ? T('verification') : overallOk ? T('tousLesSystemesFonctionnent') : T('unProblemeEstEn')}
          </div>
          {result && !loading && (
            <div style={{ fontSize: 12, color: dark ? '#999' : '#888' }}>
              {T('derniereVerification', { v0: new Date(result.checkedAt).toLocaleTimeString(currentLocale()) })}
            </div>
          )}
        </div>
      </div>

      {result && (
        <div style={{ background: dark ? '#1e1e1e' : 'white', borderRadius: 16, padding: 8, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
          {Object.entries(result.checks).map(([key, ok]) => (
            <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}` }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>{CHECK_LABELS[key] || key}</span>
              <span style={{ fontWeight: 700, fontSize: 13, color: ok ? '#2ecc71' : '#e74c3c' }}>{ok ? T('operationnel') : T('down')}</span>
            </div>
          ))}
        </div>
      )}

      <p style={{ fontSize: 12, color: dark ? '#777' : '#aaa', marginTop: 20, textAlign: 'center' }}>
        {T('unProblemePersistant')} <a href="mailto:contact@memorabilius.fr" style={{ color: dark ? '#5b8def' : '#003DA6' }}>contact@memorabilius.fr</a>
      </p>
    </div>
  )
}
