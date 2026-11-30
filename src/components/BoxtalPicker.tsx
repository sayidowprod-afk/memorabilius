'use client'
// Choix du point relais avec la carte officielle de Boxtal : réseau Mondial Relay ou Colissimo (La Poste), adresses et horaires réels.
// On cherche une adresse (suggestions de l'API adresse de l'État), la carte Boxtal affiche les points autour, et le point choisi remonte au formulaire.
import { useEffect, useId, useRef, useState } from 'react'
import type { BoxtalParcelPointMap as BoxtalMapType, ParcelPoint } from '@boxtal/parcel-point-map'
import AddressAutocomplete, { type AddressPick } from '@/components/AddressAutocomplete'
import { makeUseT } from '@/lib/i18nFeature'
import { currentLang } from '@/lib/uiLocale'
import type { RelayChoice } from '@/components/RelayPicker'

const useT = makeUseT({
  searchPh: ['Ton adresse ou ton code postal', 'Your address or postal code', 'Deine Adresse oder Postleitzahl', 'Tu dirección o código postal', 'Il tuo indirizzo o CAP'],
  search: ['Chercher', 'Search', 'Suchen', 'Buscar', 'Cerca'],
  hint: ['Cherche ton adresse, puis choisis un point sur la carte.', 'Search your address, then pick a point on the map.', 'Suche deine Adresse und wähle dann eine Abholstelle auf der Karte.', 'Busca tu dirección y elige un punto en el mapa.', 'Cerca il tuo indirizzo, poi scegli un punto sulla mappa.'],
  notFound: ['Adresse introuvable. Essaie avec la ville ou le code postal.', 'Address not found. Try the city or postal code.', 'Adresse nicht gefunden. Versuche es mit Stadt oder Postleitzahl.', 'Dirección no encontrada. Prueba con la ciudad o el código postal.', 'Indirizzo non trovato. Prova con la città o il CAP.'],
  chosen: ['✓ Point choisi', '✓ Chosen point', '✓ Gewählte Stelle', '✓ Punto elegido', '✓ Punto scelto'],
})

export default function BoxtalPicker({ carrier, dark, token, chosen, onChoose, onFail }: {
  carrier: 'mondial_relay' | 'laposte_colissimo' | 'laposte_lettre_suivie'
  dark: boolean
  token: string
  chosen: { lat: number; lng: number } | null
  onChoose: (c: RelayChoice) => void
  onFail: () => void
}) {
  const T = useT()
  const id = 'bx-' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const mapRef = useRef<BoxtalMapType | null>(null)
  const readyRef = useRef(false)
  const pending = useRef<AddressPick | null>(null)
  const [q, setQ] = useState('')
  const [err, setErr] = useState(false)
  const [started, setStarted] = useState(false)
  const sub = dark ? '#9aa7b8' : '#666'
  const border = dark ? '#2a3a5a' : '#d6def2'

  const choose = (p: ParcelPoint) => {
    const l = p.location
    const lat = l?.position?.latitude, lng = l?.position?.longitude
    const where = [l?.street, [l?.zipCode, l?.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')
    onChoose({ label: [p.name, where].filter(Boolean).join(' — ') + (p.code ? ` (${p.code})` : ''), lat: typeof lat === 'number' ? lat : 0, lng: typeof lng === 'number' ? lng : 0, postalCode: l?.zipCode || '', city: l?.city || '' })
  }

  const run = (a: AddressPick) => {
    const m = mapRef.current
    if (!m || !readyRef.current) { pending.current = a; return }
    setStarted(true)
    m.searchParcelPoints({ country: 'FR', zipCode: a.postalCode, city: a.city, street: a.street || undefined }, choose)
  }

  // Création de la carte (chargée seulement dans le navigateur).
  useEffect(() => {
    let off = false
    ;(async () => {
      try {
        const { BoxtalParcelPointMap } = await import('@boxtal/parcel-point-map')
        if (off) return
        const lang = currentLang()
        mapRef.current = new BoxtalParcelPointMap({
          domToLoadMap: '#' + id,
          accessToken: token,
          config: {
            locale: lang === 'fr' ? 'fr' : 'en',
            parcelPointNetworks: [{ code: carrier === 'mondial_relay' ? 'MONR_NETWORK' : 'POFR_NETWORK' }],
            options: { primaryColor: '#003DA6', autoSelectNearestParcelPoint: false },
          },
          onMapLoaded: () => { readyRef.current = true; if (pending.current) { const a = pending.current; pending.current = null; run(a) } },
        })
      } catch { if (!off) onFail() }
    })()
    return () => { off = true; mapRef.current = null; readyRef.current = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, carrier])

  const submitText = async () => {
    const term = q.trim()
    if (term.length < 2) return
    try {
      const res = await fetch(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(term)}&limit=1`)
      const f = (await res.json())?.features?.[0]
      if (!f) { setErr(true); return }
      setErr(false)
      run({ label: f.properties.label, street: f.properties.name, postalCode: f.properties.postcode || '', city: f.properties.city || '', lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] })
    } catch { setErr(true) }
  }

  const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${border}`, background: dark ? '#0f1824' : '#fff', color: dark ? '#eee' : '#1a1a1a', fontSize: 14 }
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
        <AddressAutocomplete locate value={q} onChange={v => { setQ(v); setErr(false) }} onPick={a => { setErr(false); run(a) }} placeholder={T('searchPh')} style={inp} dark={dark} onSubmitText={submitText} />
        <button type="button" onClick={submitText} style={{ padding: '9px 14px', borderRadius: 8, border: '1.5px solid #003DA6', background: '#003DA6', color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}>{T('search')}</button>
      </div>
      {err && <div style={{ fontSize: 12.5, color: '#c0392b', marginTop: 6 }}>{T('notFound')}</div>}
      {!started && !err && <div style={{ fontSize: 12.5, color: sub, marginTop: 6 }}>{T('hint')}</div>}
      <div id={id} style={{ marginTop: 8, height: 460, borderRadius: 10, overflow: 'hidden', border: `1.5px solid ${border}`, background: dark ? '#0f1824' : '#f3f5fa' }} />
      {chosen && <div style={{ fontSize: 12.5, fontWeight: 800, color: '#27ae60', marginTop: 8 }}>{T('chosen')}</div>}
    </div>
  )
}
