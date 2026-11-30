import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 30

// Points de retrait autour d'une position, depuis OpenStreetMap (service Overpass, données ouvertes ODbL). Aucune donnée personnelle :
// seulement une position arrondie. Réponses gardées en mémoire quelques heures, et au plus 30 recherches par minute et par adresse IP.
// Les relais Mondial Relay ne sont présents dans OpenStreetMap que s'ils y ont été saisis par des contributeurs : la liste peut être
// incomplète, d'où le choix manuel proposé dans le formulaire. Une source officielle (compte Mondial Relay) pourrait remplacer cette route.

const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
const UA = 'Memorabilius relay-points (https://www.memorabilius.fr)'
const TTL = 6 * 3600 * 1000

type Point = { id: string; name: string; address: string; postalCode: string; city: string; hours: string; lat: number; lng: number; distance: number }
const cache = new Map<string, { at: number; points: Point[] }>()
const hits = new Map<string, { n: number; reset: number }>()

const dist = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const R = 6371000, rad = Math.PI / 180
  const dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

function query(carrier: string, lat: number, lng: number, radius: number) {
  const a = `(around:${radius},${lat},${lng})`
  const sel = carrier === 'mondial_relay'
    ? ['brand', 'operator'].map(k => `nwr["${k}"="Mondial Relay"]${a}`) // valeurs exactes : bien plus rapide qu'une recherche par motif
    : [`nwr["amenity"="post_office"]${a}`, `nwr["post_office"="post_partner"]${a}`, `nwr["amenity"="parcel_locker"]["operator"~"La Poste|Colissimo|Pickup",i]${a}`]
  return `[out:json][timeout:20];(${sel.join(';')};);out center tags 80;`
}

// Les serveurs Overpass publics sont parfois lents ou saturés : on les interroge tous en même temps et on garde la première réponse valide.
async function overpass(q: string): Promise<{ elements: Record<string, unknown>[] } | null> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 20000)
  try {
    return await Promise.any(MIRRORS.map(async url => {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': UA, Accept: 'application/json' }, body: 'data=' + encodeURIComponent(q), signal: ctl.signal })
      if (!res.ok) throw new Error('http ' + res.status)
      const json = await res.json()
      if (!json || !Array.isArray(json.elements)) throw new Error('format')
      return json as { elements: Record<string, unknown>[] }
    }))
  } catch { return null } finally { clearTimeout(timer); ctl.abort() }
}

export async function GET(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim()
  const now = Date.now()
  const h = hits.get(ip)
  if (!h || h.reset < now) hits.set(ip, { n: 1, reset: now + 60000 })
  else if (++h.n > 30) return NextResponse.json({ error: 'Trop de recherches, réessaie dans une minute.' }, { status: 429 })

  const sp = req.nextUrl.searchParams
  const lat = Number(sp.get('lat')), lng = Number(sp.get('lng'))
  const carrier = sp.get('carrier') === 'mondial_relay' ? 'mondial_relay' : 'laposte'
  const radius = Math.min(Math.max(Number(sp.get('radius')) || 4000, 500), 10000)
  // France métropolitaine et Corse : une boîte large suffit à écarter les valeurs absurdes.
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 41 || lat > 51.5 || lng < -5.5 || lng > 9.8) return NextResponse.json({ error: 'Position invalide.' }, { status: 400 })

  // Position arrondie (≈ 1 km) : sert de clé de cache et évite de garder une position précise.
  const rLat = Math.round(lat * 100) / 100, rLng = Math.round(lng * 100) / 100
  const key = `${carrier}:${rLat},${rLng}:${radius}`
  const hit = cache.get(key)
  if (hit && now - hit.at < TTL) return NextResponse.json({ points: hit.points, cached: true })

  const data = await overpass(query(carrier, rLat, rLng, radius))
  if (!data) return NextResponse.json({ points: [], unavailable: true })

  const seen = new Set<string>()
  const points: Point[] = []
  for (const el of data.elements as Array<Record<string, any>>) { // eslint-disable-line @typescript-eslint/no-explicit-any
    const t = (el.tags || {}) as Record<string, string>
    const plat = el.lat ?? el.center?.lat, plng = el.lon ?? el.center?.lon
    if (typeof plat !== 'number' || typeof plng !== 'number') continue
    const id = `${el.type}/${el.id}`
    if (seen.has(id)) continue
    seen.add(id)
    const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ')
    points.push({
      id, name: (t.name || t.brand || t.operator || (carrier === 'mondial_relay' ? 'Point Relais' : 'La Poste')).slice(0, 80),
      address: street.slice(0, 120), postalCode: (t['addr:postcode'] || '').slice(0, 10), city: (t['addr:city'] || '').slice(0, 60),
      hours: (t.opening_hours || '').slice(0, 200), lat: plat, lng: plng, distance: Math.round(dist(lat, lng, plat, plng)),
    })
  }
  points.sort((a, b) => a.distance - b.distance)
  const out = points.slice(0, 40)
  cache.set(key, { at: now, points: out })
  if (cache.size > 500) cache.delete(cache.keys().next().value as string)
  return NextResponse.json({ points: out })
}
