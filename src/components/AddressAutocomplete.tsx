'use client'
// Champ d'adresse avec suggestions pendant la saisie (API adresse de l'État : gratuite, sans clé, adresses de France).
import { useEffect, useRef, useState } from 'react'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  nearMe: ['📍 Autour de moi', '📍 Near me', '📍 In meiner Nähe', '📍 Cerca de mí', '📍 Vicino a me'],
  locating: ['Localisation…', 'Locating…', 'Standort wird ermittelt…', 'Localizando…', 'Localizzazione…'],
  denied: ['Position non autorisée : tape ton adresse.', 'Location not allowed: type your address.', 'Standort nicht erlaubt: gib deine Adresse ein.', 'Ubicación no permitida: escribe tu dirección.', 'Posizione non consentita: digita il tuo indirizzo.'],
  notHere: ['Adresse introuvable ici : tape ton adresse.', 'Address not found here: type your address.', 'Adresse hier nicht gefunden: gib deine Adresse ein.', 'Dirección no encontrada aquí: escribe tu dirección.', 'Indirizzo non trovato qui: digita il tuo indirizzo.'],
})

export interface AddressPick { label: string; street: string; postalCode: string; city: string; lat: number; lng: number }

export default function AddressAutocomplete({ value, onChange, onPick, placeholder, className, style, dark, autoComplete = 'off', onSubmitText, locate = false }: {
  value: string
  onChange: (v: string) => void
  onPick: (a: AddressPick) => void
  placeholder?: string
  className?: string
  style?: React.CSSProperties
  dark: boolean
  autoComplete?: string
  onSubmitText?: () => void // Entrée sans suggestion choisie
  locate?: boolean // bouton « Autour de moi » : position de l'appareil → adresse
}) {
  const [items, setItems] = useState<AddressPick[]>([])
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(-1)
  const T = useT()
  const [loc, setLoc] = useState<'idle' | 'busy' | 'denied' | 'nothere'>('idle')
  const box = useRef<HTMLDivElement>(null)
  const skip = useRef(false) // pas de nouvelle recherche juste après le choix d'une suggestion

  useEffect(() => {
    if (skip.current) { skip.current = false; return }
    const q = value.trim()
    if (q.length < 3) { setItems([]); setOpen(false); return }
    const ctl = new AbortController()
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(q)}&limit=5&autocomplete=1`, { signal: ctl.signal })
        const json = await res.json()
        const list: AddressPick[] = (json?.features || []).map((f: { properties: { label: string; name: string; postcode?: string; city?: string }; geometry: { coordinates: [number, number] } }) => ({
          label: f.properties.label, street: f.properties.name, postalCode: f.properties.postcode || '', city: f.properties.city || '',
          lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0],
        }))
        setItems(list); setOpen(list.length > 0); setHi(-1)
      } catch { /* annulé ou réseau indisponible : pas de suggestions */ }
    }, 250)
    return () => { clearTimeout(t); ctl.abort() }
  }, [value])

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const pick = (a: AddressPick) => { skip.current = true; setOpen(false); setItems([]); onChange(a.label); onPick(a) }

  // « Autour de moi » : position de l'appareil, convertie en adresse par l'API adresse de l'État (rien n'est gardé).
  const locateMe = () => {
    if (!navigator.geolocation) { setLoc('denied'); return }
    setLoc('busy')
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        const { latitude: lat, longitude: lng } = pos.coords
        const res = await fetch(`https://api-adresse.data.gouv.fr/reverse/?lon=${lng}&lat=${lat}`)
        const f = (await res.json())?.features?.[0]
        if (!f) { setLoc('nothere'); return }
        setLoc('idle')
        pick({ label: f.properties.label, street: f.properties.name, postalCode: f.properties.postcode || '', city: f.properties.city || '', lat, lng })
      } catch { setLoc('nothere') }
    }, () => setLoc('denied'), { timeout: 8000 })
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (open && items.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => (h + 1) % items.length); return }
      if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => (h <= 0 ? items.length - 1 : h - 1)); return }
      if (e.key === 'Enter' && hi >= 0) { e.preventDefault(); pick(items[hi]); return }
      if (e.key === 'Escape') { setOpen(false); return }
    }
    if (e.key === 'Enter') { setOpen(false); onSubmitText?.(); e.preventDefault() }
  }

  const border = dark ? '#2a3a5a' : '#d6def2'
  return (
    <div ref={box} style={{ position: 'relative', flex: 1, minWidth: 0 }}>
      <input value={value} onChange={e => onChange(e.target.value)} onKeyDown={onKey} onFocus={() => items.length && setOpen(true)}
        placeholder={placeholder} autoComplete={autoComplete} className={className} style={style} role="combobox" aria-expanded={open} aria-autocomplete="list" />
      {locate && (
        <div style={{ marginTop: 6 }}>
          <button type="button" onClick={locateMe} disabled={loc === 'busy'}
            style={{ padding: '6px 10px', borderRadius: 8, border: `1.5px solid ${border}`, background: dark ? '#1c2b44' : '#eef2fb', color: dark ? '#eee' : '#1a1a1a', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
            {loc === 'busy' ? T('locating') : T('nearMe')}
          </button>
          {loc === 'denied' && <span style={{ fontSize: 12, color: dark ? '#9aa7b8' : '#666', marginLeft: 8 }}>{T('denied')}</span>}
          {loc === 'nothere' && <span style={{ fontSize: 12, color: dark ? '#9aa7b8' : '#666', marginLeft: 8 }}>{T('notHere')}</span>}
        </div>
      )}
      {open && items.length > 0 && (
        <ul role="listbox" style={{ position: 'absolute', zIndex: 40, left: 0, right: 0, top: 'calc(100% + 4px)', margin: 0, padding: 4, listStyle: 'none', borderRadius: 10, border: `1px solid ${border}`,
          background: dark ? '#16202e' : '#fff', boxShadow: '0 10px 28px rgba(0,0,0,.35)', maxHeight: 260, overflowY: 'auto' }}>
          {items.map((a, i) => (
            <li key={a.label + i} role="option" aria-selected={i === hi} onMouseDown={e => { e.preventDefault(); pick(a) }} onMouseEnter={() => setHi(i)}
              style={{ padding: '9px 10px', borderRadius: 8, cursor: 'pointer', fontSize: 14, lineHeight: 1.3, color: dark ? '#eee' : '#1a1a1a', background: i === hi ? (dark ? '#1c2b44' : '#eaf0ff') : 'transparent' }}>
              <b style={{ fontWeight: 700 }}>{a.street}</b><span style={{ color: dark ? '#9aa7b8' : '#666' }}>{[a.postalCode, a.city].filter(Boolean).length ? ' · ' + [a.postalCode, a.city].filter(Boolean).join(' ') : ''}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
