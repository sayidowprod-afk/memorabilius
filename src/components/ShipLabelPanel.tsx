'use client'
// Bordereau Mondial Relay automatique (Boxtal) dans la fiche « Préparer l'envoi » du vendeur : il indique son nom et son adresse, le bordereau PDF et le suivi arrivent.
// Rien ne s'affiche si la fonction n'est pas activée côté serveur (clés Boxtal absentes) ou si l'envoi n'est pas un Mondial Relay en point relais.
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { makeUseT } from '@/lib/i18nFeature'
import AddressAutocomplete from '@/components/AddressAutocomplete'
import type { Shipment } from '@/lib/shipping'

const useT = makeUseT({
  title: ['Bordereau Mondial Relay', 'Mondial Relay label', 'Mondial-Relay-Versandschein', 'Etiqueta de Mondial Relay', 'Etichetta Mondial Relay'],
  test: ['MODE TEST : bordereau fictif, aucun frais', 'TEST MODE: dummy label, no charge', 'TESTMODUS: Test-Schein, keine Kosten', 'MODO DE PRUEBA: etiqueta ficticia, sin coste', 'MODALITÀ TEST: etichetta fittizia, nessun costo'],
  intro: ['Indique ton nom et ton adresse : le bordereau est créé tout de suite, tu n’as plus qu’à l’imprimer et déposer le colis dans un point relais.', 'Enter your name and address: the label is created right away, you just print it and drop the parcel at a pickup point.', 'Gib deinen Namen und deine Adresse an: Der Schein wird sofort erstellt, du druckst ihn nur noch aus und gibst das Paket an einer Abholstelle ab.', 'Indica tu nombre y tu dirección: la etiqueta se crea al instante, solo tienes que imprimirla y dejar el paquete en un punto de recogida.', 'Indica il tuo nome e il tuo indirizzo: l’etichetta viene creata subito, devi solo stamparla e lasciare il pacco in un punto di ritiro.'],
  firstName: ['Prénom', 'First name', 'Vorname', 'Nombre', 'Nome'],
  lastName: ['Nom', 'Last name', 'Nachname', 'Apellidos', 'Cognome'],
  phone: ['Mobile (06 ou 07)', 'Mobile (06 or 07)', 'Handy (06 oder 07)', 'Móvil (06 o 07)', 'Cellulare (06 o 07)'],
  email: ['E-mail', 'Email', 'E-Mail', 'Correo electrónico', 'E-mail'],
  address: ['Ton adresse (numéro et rue)', 'Your address (number and street)', 'Deine Adresse (Nummer und Straße)', 'Tu dirección (número y calle)', 'Il tuo indirizzo (numero e via)'],
  zip: ['Code postal', 'Postal code', 'Postleitzahl', 'Código postal', 'CAP'],
  city: ['Ville', 'City', 'Stadt', 'Ciudad', 'Città'],
  create: ['Créer le bordereau', 'Create the label', 'Schein erstellen', 'Crear la etiqueta', 'Crea l’etichetta'],
  creating: ['Création…', 'Creating…', 'Wird erstellt…', 'Creando…', 'Creazione…'],
  preparing: ['Le bordereau se prépare…', 'The label is being prepared…', 'Der Schein wird vorbereitet…', 'La etiqueta se está preparando…', 'L’etichetta è in preparazione…'],
  download: ['Télécharger le bordereau (PDF) ↗', 'Download the label (PDF) ↗', 'Versandschein herunterladen (PDF) ↗', 'Descargar la etiqueta (PDF) ↗', 'Scarica l’etichetta (PDF) ↗'],
  trackingNo: ['Numéro de suivi', 'Tracking number', 'Sendungsnummer', 'Número de seguimiento', 'Numero di tracciamento'],
  useTracking: ['Utiliser ce numéro ci-dessous', 'Use this number below', 'Diese Nummer unten verwenden', 'Usar este número abajo', 'Usa questo numero qui sotto'],
  printHint: ['Imprime-le et colle-le sur le colis, ou présente-le au point relais.', 'Print it and stick it on the parcel, or show it at the pickup point.', 'Drucke ihn aus und klebe ihn auf das Paket, oder zeige ihn in der Abholstelle vor.', 'Imprímela y pégala en el paquete, o preséntala en el punto de recogida.', 'Stampala e incollala sul pacco, oppure mostrala al punto di ritiro.'],
  addrNote: ['Ton adresse sera imprimée sur le bordereau : l’acheteur et le point relais pourront la voir.', 'Your address will be printed on the label: the buyer and the pickup point will be able to see it.', 'Deine Adresse wird auf den Versandschein gedruckt: Käufer und Abholstelle können sie sehen.', 'Tu dirección se imprimirá en la etiqueta: el comprador y el punto de recogida podrán verla.', 'Il tuo indirizzo sarà stampato sull’etichetta: l’acquirente e il punto di ritiro potranno vederlo.'],
  dropTitle: ['Où déposer le colis', 'Where to drop off the parcel', 'Wo du das Paket abgibst', 'Dónde dejar el paquete', 'Dove lasciare il pacco'],
  dropHint: ['Choisis un point relais près de chez toi (facultatif) : le bordereau l’indiquera.', 'Choose a pickup point near you (optional): the label will show it.', 'Wähle eine Abholstelle in deiner Nähe (optional): Der Versandschein zeigt sie an.', 'Elige un punto de recogida cerca de ti (opcional): la etiqueta lo indicará.', 'Scegli un punto di ritiro vicino a te (facoltativo): l’etichetta lo indicherà.'],
  dropChosen: ['Dépôt : ', 'Drop-off: ', 'Abgabe: ', 'Depósito: ', 'Deposito: '],
  failed: ['Création impossible.', 'Could not create the label.', 'Erstellung nicht möglich.', 'No se pudo crear.', 'Creazione impossibile.'],
})

export default function ShipLabelPanel({ shipment: s, dark, onTracking, demo, simulate, dropoff }: { shipment: Shipment; dark: boolean; onTracking: (n: string) => void; demo?: 'form' | 'preparing' | 'ready'; simulate?: boolean; dropoff?: { label: string; code: string } | null }) {
  const T = useT()
  const [state, setState] = useState<{ enabled: boolean; sandbox?: boolean; ordered?: boolean; canOrder?: boolean; label?: { url: string } | null; tracking?: { trackingNumber: string | null } | null } | null>(
    // aperçu (page de démonstration, développement seulement) : états fictifs, rien n'est lu ni envoyé
    simulate ? { enabled: true, sandbox: true, ordered: false, canOrder: true } :
    demo ? { enabled: true, sandbox: true, ordered: demo !== 'form', canOrder: demo === 'form', label: demo === 'ready' ? { url: '#' } : null, tracking: demo === 'ready' ? { trackingNumber: 'MR12345678' } : null } : null)
  const [f, setF] = useState({ firstName: '', lastName: '', phone: '', email: '', street: '', postalCode: '', city: '' })
  const drop = dropoff ?? null
  const [busy, setBusy] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const headers = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    return { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token ?? ''}` }
  }, [])

  const refresh = useCallback(async () => {
    if (demo || simulate) return
    try {
      const res = await fetch(`/api/shipments/${s.id}/label`, { headers: await headers() })
      if (!res.ok) { setState({ enabled: false }); return }
      const j = await res.json()
      setState(j)
      // Le bordereau est généré quelques secondes après la commande : on relit jusqu'à ce que le PDF arrive.
      if (j.enabled && j.ordered && !j.label) timer.current = setTimeout(refresh, 4000)
    } catch { setState({ enabled: false }) }
  }, [s.id, headers, demo, simulate])

  useEffect(() => { refresh(); return () => { if (timer.current) clearTimeout(timer.current) } }, [refresh])

  const create = async () => {
    if (demo) { toast.success('Aperçu : rien n’est créé.'); return }
    setBusy(true)
    if (simulate) {
      // Simulation (développement) : vraie commande de TEST chez Boxtal, sans base de données.
      try {
        const lab = String(s.relay_label || '')
        const [first, ...rest] = String(s.recipient_name || '').trim().split(/\s+/)
        const res = await fetch('/api/dev-boxtal-test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          from: f, dropoffCode: drop?.code || '', relayCode: (lab.match(/\(([A-Za-z0-9-]+)\)\s*$/) || [])[1] || '', value: s.declared_value || 1,
          to: { firstName: first, lastName: rest.join(' '), email: s.email, phone: s.phone, street: (lab.split(' — ')[1] || '').split(',')[0].trim(), postalCode: s.postal_code, city: s.city },
        }) })
        const j = await res.json().catch(() => ({}))
        if (!res.ok) { toast.error(j.error || T('failed')); setBusy(false); return }
        setState({ enabled: true, sandbox: true, ordered: true, canOrder: false, label: j.label, tracking: j.tracking })
        if (j.tracking?.trackingNumber) onTracking(j.tracking.trackingNumber)
      } catch { toast.error(T('failed')) }
      setBusy(false)
      return
    }
    try {
      const res = await fetch(`/api/shipments/${s.id}/label`, { method: 'POST', headers: await headers(), body: JSON.stringify({ ...f, dropoffCode: drop?.code || '' }) })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(j.error || T('failed')); setBusy(false); return }
      setBusy(false)
      refresh()
    } catch { toast.error(T('failed')); setBusy(false) }
  }

  if (!state || !state.enabled) return null
  const border = dark ? '#2a3a5a' : '#d6def2', sub = dark ? '#9aa7b8' : '#666', text = dark ? '#eee' : '#1a1a1a'
  const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${border}`, background: dark ? '#0f1824' : '#fff', color: text, fontSize: 14, marginTop: 8 }
  const trackingNo = state.tracking?.trackingNumber || null

  return (
    <div style={{ border: `1.5px solid ${border}`, borderRadius: 10, padding: 14, marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <b style={{ fontSize: 14 }}>{T('title')}</b>
        {state.sandbox && <span style={{ fontSize: 10.5, fontWeight: 800, color: '#b8860b', textAlign: 'right' }}>{T('test')}</span>}
      </div>

      {!state.ordered && state.canOrder && (
        <>
          <p style={{ fontSize: 12.5, color: sub, margin: '0 0 4px', lineHeight: 1.5 }}>{T('intro')}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <input style={inp} value={f.firstName} onChange={e => setF({ ...f, firstName: e.target.value })} placeholder={T('firstName')} autoComplete="given-name" />
            <input style={inp} value={f.lastName} onChange={e => setF({ ...f, lastName: e.target.value })} placeholder={T('lastName')} autoComplete="family-name" />
          </div>
          <input style={inp} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} placeholder={T('phone')} inputMode="tel" autoComplete="tel" />
          <input style={inp} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} placeholder={T('email')} inputMode="email" autoComplete="email" />
          <div style={{ marginTop: 8 }}>
            <AddressAutocomplete locate value={f.street} onChange={v => setF(p => ({ ...p, street: v }))} dark={dark} placeholder={T('address')} style={{ ...inp, marginTop: 0 }}
              onPick={a => setF(p => ({ ...p, street: a.street, postalCode: a.postalCode || p.postalCode, city: a.city || p.city }))} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input style={{ ...inp, flex: '0 0 110px' }} value={f.postalCode} onChange={e => setF({ ...f, postalCode: e.target.value })} placeholder={T('zip')} inputMode="numeric" autoComplete="postal-code" />
            <input style={inp} value={f.city} onChange={e => setF({ ...f, city: e.target.value })} placeholder={T('city')} autoComplete="address-level2" />
          </div>
          <p style={{ fontSize: 11.5, color: sub, margin: '8px 0 0', lineHeight: 1.4 }}>{T('addrNote')}</p>
          {drop && <div style={{ fontSize: 12.5, marginTop: 10 }}>{T('dropChosen')}<b>{drop.label}</b></div>}
          <button type="button" onClick={create} disabled={busy}
            style={{ marginTop: 12, width: '100%', padding: '11px 14px', borderRadius: 8, border: 'none', background: '#003DA6', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer', opacity: busy ? 0.6 : 1 }}>
            {busy ? T('creating') : T('create')}
          </button>
        </>
      )}

      {state.ordered && !state.label && <p style={{ fontSize: 13, color: sub, margin: 0 }}>{T('preparing')}</p>}

      {state.ordered && state.label && (
        <>
          <a href={state.label.url} target="_blank" rel="noopener noreferrer" onClick={demo ? (e => { e.preventDefault(); toast.success('Aperçu : le vrai lien est dans le bloc « Bordereau de test réel » plus bas.') }) : undefined}
            style={{ display: 'inline-block', padding: '10px 14px', borderRadius: 8, background: '#27ae60', color: '#fff', fontWeight: 800, fontSize: 14, textDecoration: 'none' }}>{T('download')}</a>
          <p style={{ fontSize: 12.5, color: sub, margin: '8px 0 0' }}>{T('printHint')}</p>
          {trackingNo && (
            <div style={{ marginTop: 10, fontSize: 13 }}>
              {T('trackingNo')} : <b>{trackingNo}</b>{' '}
              <button type="button" onClick={() => onTracking(trackingNo)} style={{ marginLeft: 6, padding: '4px 8px', borderRadius: 6, border: `1px solid ${border}`, background: 'transparent', color: text, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>{T('useTracking')}</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
