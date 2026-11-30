'use client'
// Carte pour choisir son point relais / point de retrait : on cherche une adresse, les points proches s'affichent sur la carte (OpenStreetMap)
// et dans une liste, avec la distance et les horaires quand ils sont connus. Le choix remonte au formulaire de livraison.
import 'leaflet/dist/leaflet.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import type * as Leaflet from 'leaflet'
import { makeUseT } from '@/lib/i18nFeature'
import AddressAutocomplete, { type AddressPick } from '@/components/AddressAutocomplete'
import BoxtalPicker from '@/components/BoxtalPicker'

const useT = makeUseT({
  searchPh: ['Ton adresse ou ton code postal', 'Your address or postal code', 'Deine Adresse oder Postleitzahl', 'Tu dirección o código postal', 'Il tuo indirizzo o CAP'],
  search: ['Chercher', 'Search', 'Suchen', 'Buscar', 'Cerca'],
  nearMe: ['📍 Autour de moi', '📍 Near me', '📍 In meiner Nähe', '📍 Cerca de mí', '📍 Vicino a me'],
  loading: ['Recherche des points…', 'Searching for points…', 'Suche nach Abholstellen…', 'Buscando puntos…', 'Ricerca dei punti…'],
  notFound: ['Adresse introuvable. Essaie avec la ville ou le code postal.', 'Address not found. Try the city or postal code.', 'Adresse nicht gefunden. Versuche es mit Stadt oder Postleitzahl.', 'Dirección no encontrada. Prueba con la ciudad o el código postal.', 'Indirizzo non trovato. Prova con la città o il CAP.'],
  none: ['Aucun point trouvé ici. Agrandis la recherche ou saisis ton point à la main ci-dessous.', 'No point found here. Widen the search or enter your point by hand below.', 'Hier wurde keine Abholstelle gefunden. Erweitere die Suche oder gib die Stelle unten von Hand ein.', 'No se encontró ningún punto aquí. Amplía la búsqueda o escribe tu punto a mano abajo.', 'Nessun punto trovato qui. Amplia la ricerca o inserisci il punto a mano qui sotto.'],
  unavailable: ['La liste des points est indisponible pour le moment. Saisis ton point à la main ci-dessous.', 'The list of points is unavailable right now. Enter your point by hand below.', 'Die Liste der Abholstellen ist gerade nicht verfügbar. Gib die Stelle unten von Hand ein.', 'La lista de puntos no está disponible por ahora. Escribe tu punto a mano abajo.', 'L’elenco dei punti non è disponibile al momento. Inserisci il punto a mano qui sotto.'],
  geoDenied: ['Position non autorisée : tape ton adresse.', 'Location not allowed: type your address.', 'Standort nicht erlaubt: gib deine Adresse ein.', 'Ubicación no permitida: escribe tu dirección.', 'Posizione non consentita: digita il tuo indirizzo.'],
  choose: ['Choisir ce point', 'Choose this point', 'Diese Stelle wählen', 'Elegir este punto', 'Scegli questo punto'],
  chosen: ['✓ Point choisi', '✓ Chosen point', '✓ Gewählte Stelle', '✓ Punto elegido', '✓ Punto scelto'],
  hours: ['Horaires', 'Hours', 'Öffnungszeiten', 'Horario', 'Orari'],
  noHours: ['Horaires non renseignés', 'Hours not available', 'Öffnungszeiten nicht angegeben', 'Horario no disponible', 'Orari non disponibili'],
  mondialManual: ['La liste des points Mondial Relay n’est pas encore disponible ici. Trouve ton point sur le site de Mondial Relay (lien ci-dessous) et saisis-le à la main.', 'The Mondial Relay point list is not available here yet. Find your point on the Mondial Relay website (link below) and enter it by hand.', 'Die Liste der Mondial-Relay-Stellen ist hier noch nicht verfügbar. Finde deine Stelle auf der Mondial-Relay-Website (Link unten) und gib sie von Hand ein.', 'La lista de puntos Mondial Relay aún no está disponible aquí. Encuentra tu punto en el sitio de Mondial Relay (enlace abajo) y escríbelo a mano.', 'L’elenco dei punti Mondial Relay non è ancora disponibile qui. Trova il tuo punto sul sito di Mondial Relay (link qui sotto) e inseriscilo a mano.'],
  noteMondial: ['Liste issue d’OpenStreetMap, non officielle et peut-être incomplète : vérifie sur le site de Mondial Relay que ce point est bien un point relais.', 'List from OpenStreetMap, unofficial and possibly incomplete: check on the Mondial Relay website that this point really is a pickup point.', 'Liste aus OpenStreetMap, inoffiziell und möglicherweise unvollständig: Prüfe auf der Website von Mondial Relay, dass es sich wirklich um eine Abholstelle handelt.', 'Lista de OpenStreetMap, no oficial y posiblemente incompleta: comprueba en el sitio de Mondial Relay que este punto es realmente un punto de recogida.', 'Elenco da OpenStreetMap, non ufficiale e forse incompleto: verifica sul sito di Mondial Relay che questo punto sia davvero un punto di ritiro.'],
  notePoste: ['Points issus d’OpenStreetMap : la liste peut être incomplète.', 'Points from OpenStreetMap: the list may be incomplete.', 'Stellen aus OpenStreetMap: Die Liste kann unvollständig sein.', 'Puntos de OpenStreetMap: la lista puede estar incompleta.', 'Punti da OpenStreetMap: l’elenco può essere incompleto.'],
  moreRadius: ['Élargir la recherche', 'Widen the search', 'Suche erweitern', 'Ampliar la búsqueda', 'Amplia la ricerca'],
})

export interface RelayChoice { label: string; lat: number; lng: number; postalCode: string; city: string }
interface Pt { id: string; name: string; address: string; postalCode: string; city: string; hours: string; lat: number; lng: number; distance: number }

const fmtDist = (m: number) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`)
const labelOf = (p: Pt) => [p.name, [p.address, [p.postalCode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')].filter(Boolean).join(' — ')

function RelayPickerOsm({ carrier, dark, chosen, onChoose }: {
  carrier: 'mondial_relay' | 'laposte_colissimo' | 'laposte_lettre_suivie'
  dark: boolean
  chosen: { lat: number; lng: number } | null
  onChoose: (c: RelayChoice) => void
}) {
  const T = useT()
  const mapEl = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Leaflet.Map | null>(null)
  const layerRef = useRef<Leaflet.LayerGroup | null>(null)
  const LRef = useRef<typeof Leaflet | null>(null)
  const [q, setQ] = useState('')
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(null)
  const [radius, setRadius] = useState(4000)
  const [points, setPoints] = useState<Pt[]>([])
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'none' | 'unavailable' | 'notfound' | 'manual'>('idle')
  const [sel, setSel] = useState<string | null>(null)
  const [selId, setSelId] = useState<string | null>(null)

  const border = dark ? '#2a3a5a' : '#d6def2', sub = dark ? '#9aa7b8' : '#666', text = dark ? '#eee' : '#1a1a1a'

  // Carte (Leaflet est chargé seulement dans le navigateur).
  useEffect(() => {
    let off = false
    ;(async () => {
      const L = (await import('leaflet')).default
      if (off || !mapEl.current || mapRef.current) return
      LRef.current = L
      const m = L.map(mapEl.current, { scrollWheelZoom: false, zoomControl: true }).setView(chosen ? [chosen.lat, chosen.lng] : [46.6, 2.5], chosen ? 15 : 5)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' }).addTo(m)
      layerRef.current = L.layerGroup().addTo(m)
      mapRef.current = m
      if (chosen) L.marker([chosen.lat, chosen.lng], { icon: L.divIcon({ className: 'rp-pin on', html: '<span></span>', iconSize: [26, 26], iconAnchor: [13, 26] }) }).addTo(layerRef.current)
      setTimeout(() => m.invalidateSize(), 150)
    })()
    return () => { off = true; mapRef.current?.remove(); mapRef.current = null; layerRef.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Affichage des points sur la carte.
  useEffect(() => {
    const L = LRef.current, m = mapRef.current, g = layerRef.current
    if (!L || !m || !g) return
    g.clearLayers()
    const bounds: [number, number][] = []
    if (center) {
      L.circleMarker([center.lat, center.lng], { radius: 7, color: '#fff', weight: 2, fillColor: '#e0482b', fillOpacity: 1 }).addTo(g)
      bounds.push([center.lat, center.lng])
    }
    points.forEach(p => {
      const on = p.id === selId
      const mk = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: 'rp-pin' + (on ? ' on' : ''), html: '<span></span>', iconSize: [26, 26], iconAnchor: [13, 26] }) }).addTo(g)
      mk.on('click', () => { setSelId(p.id); document.getElementById('rp-' + p.id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) })
      bounds.push([p.lat, p.lng])
    })
    if (bounds.length > 1) m.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 })
    else if (bounds.length === 1) m.setView(bounds[0], 15)
  }, [points, center, selId])

  const load = useCallback(async (lat: number, lng: number, r: number) => {
    setPoints([]); setSelId(null)
    // Mondial Relay : pas de liste fiable sans accès officiel (les relais saisis dans OpenStreetMap sont trop incomplets) : saisie à la main.
    if (carrier === 'mondial_relay') { setState('manual'); return }
    setState('loading')
    try {
      const res = await fetch(`/api/relay-points?carrier=laposte&lat=${lat}&lng=${lng}&radius=${r}`)
      const json = await res.json()
      if (!res.ok || json.unavailable) { setState('unavailable'); return }
      const pts: Pt[] = json.points || []
      setPoints(pts); setState(pts.length ? 'ok' : 'none')
    } catch { setState('unavailable') }
  }, [carrier])

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const term = q.trim()
    if (term.length < 2) return
    setState('loading')
    try {
      const res = await fetch(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(term)}&limit=1`)
      const json = await res.json()
      const f = json?.features?.[0]
      if (!f) { setState('notfound'); setPoints([]); return }
      const [lng, lat] = f.geometry.coordinates as [number, number]
      setCenter({ lat, lng }); setRadius(4000)
      await load(lat, lng, 4000)
    } catch { setState('unavailable') }
  }

  // Une suggestion d'adresse choisie lance tout de suite la recherche des points autour.
  const pickAddress = (a: AddressPick) => { setCenter({ lat: a.lat, lng: a.lng }); setRadius(4000); load(a.lat, a.lng, 4000) }

  const nearMe = () => {
    if (!navigator.geolocation) { setState('notfound'); return }
    setState('loading')
    navigator.geolocation.getCurrentPosition(
      pos => { const c = { lat: pos.coords.latitude, lng: pos.coords.longitude }; setCenter(c); setRadius(4000); load(c.lat, c.lng, 4000) },
      () => { setState('idle'); setSel(T('geoDenied')) },
      { timeout: 8000 }
    )
  }

  const widen = () => { if (!center) return; const r = Math.min(radius * 2, 10000); setRadius(r); load(center.lat, center.lng, r) }

  const choose = (p: Pt) => {
    setSelId(p.id)
    onChoose({ label: labelOf(p), lat: p.lat, lng: p.lng, postalCode: p.postalCode, city: p.city })
  }

  const inp: React.CSSProperties = { flex: 1, minWidth: 0, boxSizing: 'border-box', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${border}`, background: dark ? '#0f1824' : '#fff', color: text, fontSize: 14 }
  const btn: React.CSSProperties = { padding: '9px 14px', borderRadius: 8, border: `1.5px solid ${border}`, background: dark ? '#1c2b44' : '#eef2fb', color: text, fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }

  return (
    <div style={{ marginTop: 8 }}>
      <form onSubmit={search} style={{ display: 'flex', gap: 6 }}>
        <AddressAutocomplete value={q} onChange={setQ} onPick={pickAddress} placeholder={T('searchPh')} style={{ ...inp, width: '100%' }} dark={dark} onSubmitText={() => search()} />
        <button type="submit" style={{ ...btn, background: '#003DA6', color: '#fff', borderColor: '#003DA6' }}>{T('search')}</button>
      </form>
      <div style={{ marginTop: 6 }}><button type="button" onClick={nearMe} style={{ ...btn, padding: '6px 10px', fontSize: 12 }}>{T('nearMe')}</button></div>
      {sel && <div style={{ fontSize: 12, color: sub, marginTop: 6 }}>{sel}</div>}

      <div ref={mapEl} className="rp-map" style={{ height: 250, marginTop: 8, borderRadius: 10, overflow: 'hidden', border: `1.5px solid ${border}`, zIndex: 0 }} />

      {state === 'loading' && <div style={{ fontSize: 12.5, color: sub, marginTop: 8 }}>{T('loading')}</div>}
      {state === 'notfound' && <div style={{ fontSize: 12.5, color: '#c0392b', marginTop: 8 }}>{T('notFound')}</div>}
      {state === 'manual' && <div style={{ fontSize: 12.5, color: sub, marginTop: 8 }}>{T('mondialManual')}</div>}
      {state === 'unavailable' && <div style={{ fontSize: 12.5, color: sub, marginTop: 8 }}>{T('unavailable')}</div>}
      {state === 'none' && (
        <div style={{ fontSize: 12.5, color: sub, marginTop: 8 }}>
          {T('none')} {radius < 10000 && <button type="button" onClick={widen} style={{ ...btn, padding: '4px 8px', fontSize: 12, marginLeft: 4 }}>{T('moreRadius')}</button>}
        </div>
      )}

      {points.length > 0 && (
        <div style={{ marginTop: 8, maxHeight: 230, overflowY: 'auto', border: `1.5px solid ${border}`, borderRadius: 10 }}>
          {points.map(p => {
            const on = p.id === selId
            return (
              <div key={p.id} id={'rp-' + p.id} onClick={() => setSelId(p.id)}
                style={{ padding: '9px 11px', borderBottom: `1px solid ${border}`, background: on ? (dark ? '#1c2b44' : '#eaf0ff') : 'transparent', cursor: 'pointer' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
                  <b style={{ fontSize: 13.5, color: text }}>{p.name}</b>
                  <span style={{ fontSize: 12, color: sub, whiteSpace: 'nowrap' }}>{fmtDist(p.distance)}</span>
                </div>
                <div style={{ fontSize: 12.5, color: sub }}>{[p.address, [p.postalCode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') || '—'}</div>
                <div style={{ fontSize: 11.5, color: sub, marginTop: 2 }}>🕒 {p.hours ? p.hours : T('noHours')}</div>
                {on && (
                  <button type="button" onClick={e => { e.stopPropagation(); choose(p) }}
                    style={{ ...btn, marginTop: 6, background: '#003DA6', color: '#fff', borderColor: '#003DA6' }}>{T('choose')}</button>
                )}
              </div>
            )
          })}
        </div>
      )}
      {chosen && <div style={{ fontSize: 12.5, fontWeight: 800, color: '#27ae60', marginTop: 8 }}>{T('chosen')}</div>}
      <div style={{ fontSize: 11, color: sub, marginTop: 6, lineHeight: 1.4 }}>{carrier === 'mondial_relay' ? null : T('notePoste')}</div>
    </div>
  )
}

// Choix du point de retrait : la carte officielle de Boxtal quand les clés sont configurées (adresses et horaires réels, réseaux Mondial Relay et Colissimo),
// sinon la carte de secours ci-dessus (La Poste via OpenStreetMap, saisie à la main pour Mondial Relay).
let tokenCache: { token: string; at: number } | null = null

export default function RelayPicker(props: {
  carrier: 'mondial_relay' | 'laposte_colissimo' | 'laposte_lettre_suivie'
  dark: boolean
  chosen: { lat: number; lng: number } | null
  onChoose: (c: RelayChoice) => void
}) {
  const [mode, setMode] = useState<'checking' | 'boxtal' | 'osm'>('checking')
  const [token, setToken] = useState('')
  useEffect(() => {
    let off = false
    if (tokenCache && Date.now() - tokenCache.at < 4 * 60 * 1000) { setToken(tokenCache.token); setMode('boxtal'); return }
    fetch('/api/boxtal-token').then(r => r.ok ? r.json() : null).then(j => {
      if (off) return
      if (j?.accessToken) { tokenCache = { token: j.accessToken, at: Date.now() }; setToken(j.accessToken); setMode('boxtal') } else setMode('osm')
    }).catch(() => { if (!off) setMode('osm') })
    return () => { off = true }
  }, [])
  if (mode === 'checking') return null
  if (mode === 'boxtal') return <BoxtalPicker {...props} token={token} onFail={() => setMode('osm')} />
  return <RelayPickerOsm {...props} />
}
