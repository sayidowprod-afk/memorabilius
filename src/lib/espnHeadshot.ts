import { espnCitizenshipToCode } from '@/lib/nbaCountries'
import { createServerServiceClient } from '@/lib/supabaseServer'

// Cache persistant (table player_photo_cache) des photos de joueurs --
// service role, car ce module n'est importe que depuis des Route Handlers /
// Server Components (jamais de composant client, voir les call sites). Role
// service pour ne pas dependre de policies RLS sur une simple table de cache
// technique, sans donnees utilisateur. Timeout (voir supabaseServer.ts) :
// sans ca, un hang Supabase bloquait la page joueur jusqu'au kill dur
// Vercel a 300s (meme classe de bug que /galerie/[userId] -- ce fichier
// n'avait pas ete couvert par le rollout initial, qui ne ciblait que
// page.tsx/route.ts, pas les modules lib/ partages).
const cacheDb = createServerServiceClient()
const PHOTO_CACHE_TTL_MS = 24 * 3600_000

// ── NBA CDN (tous les joueurs, actifs + retraités) ────────────────────────────
// stats.nba.com peut être bloqué en dev local mais fonctionne sur Vercel

let nbaMapCache: Map<string, number> | null = null
let nbaMapExpiry = 0

async function getNbaPlayerMap(): Promise<Map<string, number>> {
  if (nbaMapCache && Date.now() < nbaMapExpiry) return nbaMapCache
  if (Date.now() < nbaStatsDownUntil) return nbaMapCache ?? new Map()
  try {
    const r = await fetch(
      'https://stats.nba.com/stats/commonallplayers?LeagueID=00&Season=2024-25&IsOnlyCurrentSeason=0',
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Referer': 'https://www.nba.com/',
          'Accept': 'application/json, text/plain, */*',
          'Accept-Language': 'en-US,en;q=0.9',
          'x-nba-stats-origin': 'stats',
          'x-nba-stats-token': 'true',
        },
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 86400 },
      } as RequestInit
    )
    if (!r.ok) { nbaStatsDownUntil = Date.now() + 15 * 60_000; return nbaMapCache ?? new Map() }
    const data = await r.json()
    const rows: any[][] = data?.resultSets?.[0]?.rowSet ?? []
    const map = new Map<string, number>()
    for (const row of rows) {
      const id: number = row[0]
      const name: string = row[2] // DISPLAY_FIRST_LAST e.g. "Michael Jordan"
      if (id && name) map.set(name.toLowerCase(), id)
    }
    nbaMapCache = map
    nbaMapExpiry = Date.now() + 86400_000
    return map
  } catch {
    nbaStatsDownUntil = Date.now() + 15 * 60_000
    return nbaMapCache ?? new Map()
  }
}

async function fetchNbaHeadshot(name: string): Promise<string | null> {
  const map = await getNbaPlayerMap()
  if (map.size === 0) return null
  // Match exact uniquement — le fuzzy substring matchait parfois le mauvais joueur
  // (ex: Anthony Edwards → photo d'un joueur historique au nom proche)
  const id = map.get(name.toLowerCase())
  if (!id) return null
  return `https://cdn.nba.com/headshots/nba/latest/1040x760/${id}.png`
}

// ── ESPN search/v2 (fallback pour sports non-NBA et joueurs non matchés) ──────
const SPORT_MAP: Record<string, string> = {
  nba: 'basketball', nfl: 'football', nhl: 'hockey', mlb: 'baseball', football: 'soccer',
  hockey: 'hockey', baseball: 'baseball',
}

// Ligue ESPN attendue par sport interne
const LEAGUE_MAP: Record<string, string> = {
  nba: 'nba', nfl: 'nfl', nhl: 'nhl', mlb: 'mlb',
  hockey: 'nhl', baseball: 'mlb',
}

// ESPN defaultLeagueSlug → notre nom de sport interne
const ESPN_LEAGUE_TO_SPORT: Record<string, string> = {
  nba: 'nba', wnba: 'nba', fiba: 'nba',
  nfl: 'nfl',
  nhl: 'hockey',
  mlb: 'baseball',
  mls: 'football', 'premier-league': 'football', 'serie-a': 'football',
  'ligue-1': 'football', bundesliga: 'football', laliga: 'football',
}

// Normalise pour comparaison insensible aux accents, ponctuation et casse
// "O.G. Anunoby" → "og anunoby" | "Nikola Jokić" → "nikola jokic"
function norm(s: string): string {
  return s.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function fetchEspnMap(query: string, sport = 'nba'): Promise<Map<string, string>> {
  const espnSport = SPORT_MAP[sport] || 'basketball'
  const expectedLeague = LEAGUE_MAP[sport]
  // Map double : clé exacte lowercase ET clé normalisée → même URL
  const result = new Map<string, string>()
  try {
    const url = `https://site.api.espn.com/apis/search/v2?query=${encodeURIComponent(query)}&limit=20&type=player&sport=${espnSport}`
    const r = await fetch(url, { signal: AbortSignal.timeout(3000), next: { revalidate: 86400 } } as RequestInit)
    if (!r.ok) return result
    const data = await r.json()
    for (const section of data.results ?? []) {
      for (const a of section.contents ?? []) {
        // Écarte les homonymes d'une autre ligue (ex: "Michael Jordan" NFL/NCAA
        // renvoyé par ESPN à côté du vrai joueur NBA du même nom)
        if (expectedLeague && a.defaultLeagueSlug && a.defaultLeagueSlug !== expectedLeague) continue
        const photo: string | undefined = a.image?.default
        if (a.displayName && photo) {
          const name = a.displayName as string
          result.set(name.toLowerCase(), photo)
          result.set(norm(name), photo) // clé normalisée en plus
        }
      }
    }
  } catch { /* ESPN unavailable */ }
  return result
}

// ── NBA Stats : IDs équipe pour récupérer les rosters historiques ─────────────
const NBA_TEAM_IDS: Record<string, number> = {
  'Atlanta Hawks': 1610612737,
  'Boston Celtics': 1610612738,
  'Brooklyn Nets': 1610612751,
  'Charlotte Hornets': 1610612766,
  'Chicago Bulls': 1610612741,
  'Cleveland Cavaliers': 1610612739,
  'Dallas Mavericks': 1610612742,
  'Denver Nuggets': 1610612743,
  'Detroit Pistons': 1610612765,
  'Golden State Warriors': 1610612744,
  'Houston Rockets': 1610612745,
  'Indiana Pacers': 1610612754,
  'Los Angeles Clippers': 1610612746,
  'Los Angeles Lakers': 1610612747,
  'Memphis Grizzlies': 1610612763,
  'Miami Heat': 1610612748,
  'Milwaukee Bucks': 1610612749,
  'Minnesota Timberwolves': 1610612750,
  'New Orleans Pelicans': 1610612740,
  'New York Knicks': 1610612752,
  'Oklahoma City Thunder': 1610612760,
  'Orlando Magic': 1610612753,
  'Philadelphia 76ers': 1610612755,
  'Phoenix Suns': 1610612756,
  'Portland Trail Blazers': 1610612757,
  'Sacramento Kings': 1610612758,
  'San Antonio Spurs': 1610612759,
  'Toronto Raptors': 1610612761,
  'Utah Jazz': 1610612762,
  'Washington Wizards': 1610612764,
  // Franchises historiques
  'New Jersey Nets': 1610612751,
  'Seattle SuperSonics': 1610612760,
  'Vancouver Grizzlies': 1610612763,
  'New Orleans Hornets': 1610612740,
  'New Orleans/Oklahoma City Hornets': 1610612740,
  'Charlotte Bobcats': 1610612766,
}

// stats.nba.com ne répond plus depuis les serveurs (mesuré : 8,1 s sur chaque page joueur et 5,1 s sur chaque page équipe = exactement les anciens délais d'attente de
// 8 s et 5 s, à chaque première visite). Délai court + « disjoncteur » : après un échec, on n'essaie plus pendant 15 min sur cette instance au lieu de rattendre à chaque page.
let nbaStatsDownUntil = 0
async function nbaStatsFetch(url: string, timeoutMs = 2500): Promise<Response | null> {
  if (Date.now() < nbaStatsDownUntil) return null
  try {
    const r = await fetch(url, { headers: NBA_HEADERS, signal: AbortSignal.timeout(timeoutMs), next: { revalidate: 86400 } } as RequestInit)
    if (!r.ok) { if (r.status >= 500 || r.status === 403 || r.status === 429) nbaStatsDownUntil = Date.now() + 15 * 60_000; return null }
    return r
  } catch { nbaStatsDownUntil = Date.now() + 15 * 60_000; return null }
}

const NBA_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Referer': 'https://www.nba.com/',
  'Accept': 'application/json, text/plain, */*',
  'x-nba-stats-origin': 'stats',
  'x-nba-stats-token': 'true',
}

function buildStints(career: { year: number; teamName: string }[]) {
  const sorted = [...career].filter(e => e.year > 0).sort((a, b) => a.year - b.year)
  const runs: { teamName: string; startYear: number; endYear: number }[] = []
  for (const { year, teamName } of sorted) {
    const last = runs[runs.length - 1]
    if (last && last.teamName === teamName && year <= last.endYear + 1) last.endYear = year
    else runs.push({ teamName, startYear: year, endYear: year })
  }
  return runs
}

async function fetchRosterJersey(playerName: string, teamId: number, season: string): Promise<string | null> {
  try {
    const r = await nbaStatsFetch(`https://stats.nba.com/stats/commonteamroster?TeamID=${teamId}&Season=${season}`)
    if (!r) return null
    const data = await r.json()
    const headers: string[] = data?.resultSets?.[0]?.headers ?? []
    const rows: any[][] = data?.resultSets?.[0]?.rowSet ?? []
    const playerIdx = headers.indexOf('PLAYER')
    const jerseyIdx = headers.indexOf('NUM')
    if (playerIdx < 0 || jerseyIdx < 0) return null
    const nameParts = playerName.toLowerCase().split(' ')
    for (const row of rows) {
      const rn = (row[playerIdx] as string || '').toLowerCase()
      if (nameParts.every(p => rn.includes(p))) return String(row[jerseyIdx] ?? '').trim() || null
    }
    return null
  } catch { return null }
}

async function fetchNbaPlayerAwards(playerName: string): Promise<string[]> {
  const map = await getNbaPlayerMap()
  const id = map.get(playerName.toLowerCase())
  if (!id) return []
  try {
    const r = await nbaStatsFetch(`https://stats.nba.com/stats/playerawards?PlayerID=${id}`)
    if (!r) return []
    const data = await r.json()
    const hdrs: string[] = data?.resultSets?.[0]?.headers ?? []
    const rows: any[][] = data?.resultSets?.[0]?.rowSet ?? []
    const descIdx = hdrs.indexOf('DESCRIPTION')
    if (descIdx < 0) return []
    const counts = new Map<string, number>()
    for (const row of rows) {
      const desc = String(row[descIdx] || '').trim()
      if (desc) counts.set(desc, (counts.get(desc) || 0) + 1)
    }
    const priority: Record<string, number> = {
      'NBA Champion': 10, 'NBA Finals Most Valuable Player': 9, 'Most Valuable Player': 8,
      'Scoring Title': 7, 'Defensive Player of the Year': 6, 'Rookie of the Year': 5,
      'All-Star': 4, 'All-NBA First Team': 4, 'All-NBA Second Team': 3, 'All-NBA Third Team': 2,
      'All-Defensive First Team': 3, 'All-Defensive Second Team': 2,
      'Sixth Man of the Year': 2, 'Most Improved Player': 2,
    }
    return [...counts.entries()]
      .sort((a, b) => (priority[b[0]] ?? 1) - (priority[a[0]] ?? 1))
      .map(([desc, count]) => count > 1 ? `${desc} ×${count}` : desc)
  } catch { return [] }
}

// ── API publique ───────────────────────────────────────────────────────────────

export async function fetchEspnHeadshots(
  query: string,
  sport = 'nba'
): Promise<Map<string, string>> {
  if (sport === 'nba') {
    // ESPN d'abord — headshots corrects pour les joueurs actuels
    const espnMap = await fetchEspnMap(query, sport)
    if (espnMap.size > 0) return espnMap

    // Fallback NBA CDN pour les joueurs retraités absents d'ESPN
    const map = await getNbaPlayerMap()
    const result = new Map<string, string>()
    const q = query.toLowerCase()
    for (const [name, id] of map) {
      if (name.includes(q)) {
        result.set(name, `https://cdn.nba.com/headshots/nba/latest/1040x760/${id}.png`)
      }
    }
    return result
  }
  return fetchEspnMap(query, sport)
}

// ── Wikipedia (dernier recours pour les très vieux joueurs absents ────────────
// des bases ESPN/NBA modernes — ex: George Mikan, Dolph Schayes, Bill Russell)
const WIKI_SPORT_KEYWORDS: Record<string, string[]> = {
  nba: ['basketball'],
  nfl: ['american football', 'gridiron football'],
  nhl: ['ice hockey'],
  mlb: ['baseball'],
}

async function fetchWikipediaHeadshot(name: string, sport: string): Promise<string | null> {
  try {
    const title = encodeURIComponent(name.trim().replace(/\s+/g, '_'))
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`, {
      signal: AbortSignal.timeout(3000),
      next: { revalidate: 86400 },
      headers: { 'User-Agent': 'Memorabilius/1.0 (card collection app)' },
    } as RequestInit)
    if (!r.ok) return null
    const data = await r.json()
    if (data.type === 'disambiguation') return null
    // Vérifie que la description Wikipedia correspond bien au sport attendu,
    // pour éviter d'afficher la photo d'un homonyme non-sportif
    const keywords = WIKI_SPORT_KEYWORDS[sport]
    const desc = (data.description || data.extract || '').toLowerCase()
    if (keywords && !keywords.some(k => desc.includes(k))) return null
    return data.thumbnail?.source || data.originalimage?.source || null
  } catch {
    return null
  }
}

export async function fetchEspnHeadshot(name: string, sport = 'nba'): Promise<string | null> {
  // ESPN d'abord (headshots propres pour joueurs actuels)
  const espnMap = await fetchEspnMap(name, sport)
  const espnHit = espnMap.get(name.toLowerCase()) ?? espnMap.get(norm(name)) ?? null
  if (espnHit) return espnHit

  // Fallback NBA CDN pour les retraités (Jordan, Kobe…)
  if (sport === 'nba') {
    const nba = await fetchNbaHeadshot(name)
    if (nba) return nba
  }

  // Dernier recours : Wikipedia, pour les légendes trop anciennes pour
  // avoir une fiche ESPN/NBA avec photo (ère pré-1990)
  const wiki = await fetchWikipediaHeadshot(name, sport)
  if (wiki) return wiki

  return null
}

// ── Cache persistant (table player_photo_cache) ───────────────────────────────
// A utiliser a la place de fetchEspnHeadshot() partout où le resultat doit
// "tenir" dans le temps (page joueur, recherche, checklist, objectifs...) :
// lit la table d'abord (quelques ms), ne retombe sur ESPN/NBA/Wikipedia que si
// absent ou perime (24h) -- y compris les echecs (photo_url NULL), pour ne
// pas re-tenter en boucle un joueur introuvable a chaque visite.
export async function getCachedHeadshot(name: string, sport = 'nba'): Promise<string | null> {
  const { data } = await cacheDb.from('player_photo_cache').select('photo_url, fetched_at').eq('sport', sport).eq('player_name', name).maybeSingle()
  if (data && Date.now() - new Date(data.fetched_at).getTime() < PHOTO_CACHE_TTL_MS) return data.photo_url
  const url = await fetchEspnHeadshot(name, sport)
  cacheDb.from('player_photo_cache').upsert({ sport, player_name: name, photo_url: url, fetched_at: new Date().toISOString() }).then(() => {})
  return url
}

// Variante par lots : une seule lecture pour tous les noms, puis ne va chercher
// en direct que les manquants/perimes (en parallele, par petits groupes pour ne
// pas saturer ESPN), puis une seule ecriture groupee. Mêmes garanties que
// getCachedHeadshot, pensee pour /api/player-photos (grilles de 10-48 joueurs).
export async function getCachedHeadshots(names: string[], sport = 'nba', deadline = Date.now() + 14_000): Promise<Record<string, string | null>> {
  const uniqueNames = [...new Set(names)]
  const result: Record<string, string | null> = {}
  if (uniqueNames.length === 0) return result

  const { data: cached } = await cacheDb.from('player_photo_cache').select('player_name, photo_url, fetched_at').eq('sport', sport).in('player_name', uniqueNames)
  const fresh = new Map((cached || []).filter(r => Date.now() - new Date(r.fetched_at).getTime() < PHOTO_CACHE_TTL_MS).map(r => [r.player_name, r.photo_url]))
  const todo = uniqueNames.filter(n => !fresh.has(n))
  for (const n of uniqueNames) if (fresh.has(n)) result[n] = fresh.get(n)!

  const toUpsert: { sport: string; player_name: string; photo_url: string | null; fetched_at: string }[] = []
  let i = 0
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < todo.length && Date.now() < deadline) {
      const name = todo[i++]
      let url: string | null = null
      try { url = await fetchEspnHeadshot(name, sport) } catch { url = null }
      result[name] = url
      toUpsert.push({ sport, player_name: name, photo_url: url, fetched_at: new Date().toISOString() })
    }
  }))
  if (toUpsert.length > 0) cacheDb.from('player_photo_cache').upsert(toUpsert).then(() => {})
  return result
}

// ── Bio ESPN (date de naissance, lieu, historique d'équipes) ──────────────────

export interface EspnPlayerBio {
  sport: string | null
  birthDate: string | null
  birthPlace: string | null
  teams: string[]
  position: string | null
  height: string | null
  weight: string | null
  jersey: string | null
  nationality: string | null
  age: number | null
  currentTeamId: string | null
  currentTeamLogo: string | null
  career: { year: number; teamName: string }[]
  honors: string[]
  jerseyHistory: { teamName: string; startYear: number; jersey: string }[]
}

// Noms écrits sans ponctuation dans les adresses de pages (« shaquille-o-neal ») : ESPN ne trouve « O'Neal » qu'avec l'apostrophe.
// On essaie donc le nom tel quel, puis ses variantes (apostrophe après une initiale seule : « O Neal » -> « O'Neal » ; trait d'union entre les deux premiers mots : « Karl Anthony » -> « Karl-Anthony »).
function nameVariants(name: string): string[] {
  const out = [name]
  const parts = name.split(' ').filter(Boolean)
  const apos = parts.map((w, i) => (w.length <= 2 && parts[i + 1] && i < parts.length - 1 && !/^(jr|sr|ii|iii|iv)$/i.test(parts[i + 1])) ? `${w}'${parts[i + 1]}` : null)
  if (apos.some(Boolean)) {
    const v: string[] = []
    for (let i = 0; i < parts.length; i++) { if (apos[i]) { v.push(apos[i]!); i++ } else v.push(parts[i]) }
    out.push(v.join(' '))
  }
  if (parts.length >= 3) out.push([`${parts[0]}-${parts[1]}`, ...parts.slice(2)].join(' '))
  return [...new Set(out)]
}

async function findEspnAthleteId(name: string, sportHint?: string): Promise<{ id: string; sport: string } | null> {
  for (const q of nameVariants(name)) {
    const found = await findEspnAthleteIdExact(q, name, sportHint)
    if (found) return found
  }
  return null
}

async function findEspnAthleteIdExact(query: string, originalName: string, sportHint?: string): Promise<{ id: string; sport: string } | null> {
  const name = query
  const espnSport = sportHint ? (SPORT_MAP[sportHint] || 'basketball') : undefined
  const expectedLeague = sportHint ? LEAGUE_MAP[sportHint] : undefined
  try {
    const url = espnSport
      ? `https://site.api.espn.com/apis/search/v2?query=${encodeURIComponent(name)}&limit=20&type=player&sport=${espnSport}`
      : `https://site.api.espn.com/apis/search/v2?query=${encodeURIComponent(name)}&limit=20&type=player`
    const r = await fetch(url, { signal: AbortSignal.timeout(3000), next: { revalidate: 86400 } } as RequestInit)
    if (!r.ok) return null
    const data = await r.json()
    const target = norm(originalName)
    let fallback: { id: string; sport: string } | null = null
    for (const section of data.results ?? []) {
      for (const a of section.contents ?? []) {
        // Egalite aussi a espaces pres ("C.J." -> "c j" vs "CJ" -> "cj"). Les
        // suffixes (II, Jr.) restent significatifs : Gary Payton != Gary Payton II.
        if (!a.displayName || !a.uid) continue
        const cand = norm(a.displayName)
        if (cand !== target && cand.replace(/ /g, '') !== target.replace(/ /g, '')) continue
        const m = /a:(\d+)/.exec(a.uid)
        if (!m) continue
        const espnLeague = (a.defaultLeagueSlug as string) || ''
        const detectedSport = ESPN_LEAGUE_TO_SPORT[espnLeague] ?? sportHint ?? 'nba'
        if (expectedLeague && a.defaultLeagueSlug === expectedLeague) return { id: m[1], sport: detectedSport }
        if (!fallback) fallback = { id: m[1], sport: detectedSport }
      }
    }
    return fallback
  } catch { /* ESPN unavailable */ }
  return null
}

export async function fetchEspnPlayerBio(name: string, sportHint?: string): Promise<EspnPlayerBio | null> {
  const found = await findEspnAthleteId(name, sportHint)
  if (!found) return null
  const { id, sport } = found
  const league = LEAGUE_MAP[sport] || 'nba'
  const espnSport = SPORT_MAP[sport] || 'basketball'

  // Fetch bio, statslog, and nba awards all in parallel — previously sequential
  const [bioData, statsData, nbaAwardsData] = await Promise.all([
    fetch(
      `https://sports.core.api.espn.com/v2/sports/${espnSport}/leagues/${league}/athletes/${id}?lang=en&region=us`,
      { signal: AbortSignal.timeout(3000), next: { revalidate: 86400 } } as RequestInit
    ).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch(
      `https://sports.core.api.espn.com/v2/sports/${espnSport}/leagues/${league}/athletes/${id}/statisticslog?lang=en&region=us`,
      { signal: AbortSignal.timeout(3000), next: { revalidate: 86400 } } as RequestInit
    ).then(r => r.ok ? r.json() : null).catch(() => null),
    sport === 'nba' ? fetchNbaPlayerAwards(name) : Promise.resolve([] as string[]),
  ])

  // Process bio
  let birthDate: string | null = null
  let birthPlace: string | null = null
  let position: string | null = null
  let height: string | null = null
  let weight: string | null = null
  let jersey: string | null = null
  let nationality: string | null = null
  let age: number | null = null
  let currentTeamId: string | null = null
  let currentTeamLogo: string | null = null
  let honors: string[] = []
  if (bioData) {
    birthDate = bioData.dateOfBirth ? String(bioData.dateOfBirth).slice(0, 10) : null
    const bp = bioData.birthPlace
    birthPlace = bp ? [bp.city, bp.state || bp.country].filter(Boolean).join(', ') : null
    position = bioData.position?.displayName || bioData.position?.abbreviation || null
    height = bioData.displayHeight || null
    weight = bioData.displayWeight || null
    jersey = bioData.jersey || null
    nationality = bioData.citizenship || null
    age = bioData.age || null
    if (Array.isArray(bioData.honors)) {
      for (const h of bioData.honors) {
        if (typeof h === 'string') honors.push(h)
        else if (h?.displayName) honors.push(h.displayName as string)
        else if (h?.name) honors.push(h.name as string)
      }
    } else if (Array.isArray(bioData.awards)) {
      for (const h of bioData.awards) {
        if (typeof h === 'string') honors.push(h)
        else if (h?.displayName) honors.push(h.displayName as string)
        else if (h?.name) honors.push(h.name as string)
      }
    }
    const teamRef: string | undefined = bioData.team?.$ref
    if (teamRef) {
      const m = /\/teams\/(\d+)/.exec(teamRef)
      if (m) {
        currentTeamId = m[1]
        currentTeamLogo = `https://a.espncdn.com/i/teamlogos/${league}/500/${m[1]}.png`
      }
    }
  }

  // Process statslog
  let teams: string[] = []
  let career: { year: number; teamName: string }[] = []
  if (statsData) {
    const teamIds = new Set<string>()
    const teamYears = new Map<string, Set<number>>()
    for (const entry of statsData.entries ?? []) {
      const seasonRef: string | undefined = entry.season?.$ref
      const yearMatch = seasonRef ? /\/seasons\/(\d{4})/.exec(seasonRef) : null
      const year: number | undefined =
        entry.year ?? entry.seasonYear ?? entry.season?.year ??
        (yearMatch ? parseInt(yearMatch[1]) : undefined)
      for (const s of entry.statistics ?? []) {
        const ref: string | undefined = s?.team?.$ref
        const m = ref ? /\/teams\/(\d+)/.exec(ref) : null
        if (m) {
          teamIds.add(m[1])
          if (year) {
            if (!teamYears.has(m[1])) teamYears.set(m[1], new Set())
            teamYears.get(m[1])!.add(year)
          }
        }
      }
    }
    const teamIdsArr = [...teamIds]
    const names = await Promise.all(teamIdsArr.map(async tid => {
      try {
        const tr = await fetch(
          `https://sports.core.api.espn.com/v2/sports/${espnSport}/leagues/${league}/teams/${tid}?lang=en&region=us`,
          { signal: AbortSignal.timeout(2500), next: { revalidate: 86400 } } as RequestInit
        )
        if (!tr.ok) return null
        const td = await tr.json()
        return td.displayName as string | undefined
      } catch { return null }
    }))
    teams = names.filter((n): n is string => !!n)

    const careerEntries: { year: number; teamName: string }[] = []
    for (let i = 0; i < teamIdsArr.length; i++) {
      const nm = names[i]
      if (!nm) continue
      const years = teamYears.get(teamIdsArr[i])
      if (years) {
        for (const y of years) careerEntries.push({ year: y, teamName: nm })
      } else {
        careerEntries.push({ year: 0, teamName: nm })
      }
    }
    career = careerEntries.sort((a, b) => a.year - b.year)
  }

  // Numéros de maillot historiques (en parallèle)
  const jerseyHistory: { teamName: string; startYear: number; jersey: string }[] = []
  if (career.length > 0) {
    const stints = buildStints(career)
    const results = await Promise.all(stints.map(async stint => {
      const teamId = NBA_TEAM_IDS[stint.teamName]
      if (!teamId) return null
      const season = `${stint.startYear}-${String(stint.startYear + 1).slice(2)}`
      const j = await fetchRosterJersey(name, teamId, season)
      return j ? { teamName: stint.teamName, startYear: stint.startYear, jersey: j } : null
    }))
    for (const r of results) { if (r) jerseyHistory.push(r) }
  }

  // Récompenses NBA (déjà fetché en parallèle ci-dessus)
  if (nbaAwardsData && nbaAwardsData.length > 0) honors = nbaAwardsData

  return { sport, birthDate, birthPlace, teams, position, height, weight, jersey, nationality, age, currentTeamId, currentTeamLogo, career, honors, jerseyHistory }
}

// ── Auto-remplissage fiche QB NFL (admin/player-sheets, onglet QB) ──────────
export interface EspnQbAutofill {
  age: number | null
  countryCode: string | null
  experience: string | null
  draft: { year: number; round: number; pick: number } | null
  college: string | null
  height: string | null
  weight: string | null
  season: string | null
  gamesPlayed: string | null
  yards: string | null
  touchdowns: string | null
  interceptions: string | null
  completion: string | null
  rating: string | null
  qbr: string | null
  rushYards: string | null
  rushTd: string | null
  teamHistory: TeamStint[]
}

// Noms écrits autrement chez ESPN
const QB_ESPN_ALIASES: Record<string, string> = { 'anthony richardson': 'Anthony Richardson Sr.' }

export async function fetchEspnQbAutofill(name: string): Promise<EspnQbAutofill | null> {
  const found = await findEspnAthleteId(QB_ESPN_ALIASES[name.trim().toLowerCase()] || name, 'nfl')
  if (!found) return null
  const base = `https://site.web.api.espn.com/apis/common/v3/sports/football/nfl/athletes/${found.id}`
  const get = (url: string) => fetch(url, { signal: AbortSignal.timeout(5000), next: { revalidate: 3600 } } as RequestInit)
    .then(r => r.ok ? r.json() : null).catch(() => null)
  const [athleteData, statsData] = await Promise.all([get(base), get(`${base}/stats`)])
  const athlete = athleteData?.athlete
  if (!athlete) return null

  const category = (n: string) => statsData?.categories?.find((c: any) => c.name === n)
  const passing = category('passing')
  const last = passing?.statistics?.[passing.statistics.length - 1]
  const at = (c: any, row: any, label: string): string | null => {
    const i = c?.labels?.indexOf(label) ?? -1
    return i >= 0 ? row?.stats?.[i] ?? null : null
  }
  // même saison pour le jeu au sol (la dernière ligne peut dater d'une autre année)
  const rushing = category('rushing')
  const rush = rushing?.statistics?.find((r: any) => r?.season?.displayName === last?.season?.displayName)

  const d = /(\d{4}): Rd (\d+), Pk (\d+)/.exec(String(athlete.displayDraft || ''))
  let birthCountry: string | undefined = typeof athlete.displayBirthPlace === 'string' ? athlete.displayBirthPlace.split(',').pop()?.trim() : undefined
  if (birthCountry && (/^[A-Z]{2}$/.test(birthCountry) || /^D\.?C\.?$/i.test(birthCountry))) birthCountry = 'United States'
  const exp = /^(\d+)/.exec(String(athlete.displayExperience || ''))

  return {
    age: athlete.age ?? null,
    countryCode: espnCitizenshipToCode(athlete.citizenship) ?? espnCitizenshipToCode(birthCountry),
    experience: exp ? `${exp[1] === '1' ? '1re' : `${exp[1]}e`} saison NFL` : (athlete.displayExperience || null),
    draft: d ? { year: +d[1], round: +d[2], pick: +d[3] } : null,
    college: athlete.college?.name || null,
    height: athlete.displayHeight || null,
    weight: athlete.displayWeight || null,
    season: last?.season?.displayName || null,
    gamesPlayed: at(passing, last, 'GP'),
    yards: at(passing, last, 'YDS'),
    touchdowns: at(passing, last, 'TD'),
    interceptions: at(passing, last, 'INT'),
    completion: at(passing, last, 'CMP%'),
    rating: at(passing, last, 'RTG'),
    qbr: at(passing, last, 'QBR'),
    rushYards: at(rushing, rush, 'YDS'),
    rushTd: at(rushing, rush, 'TD'),
    teamHistory: buildTeamHistory(statsData, 'passing'),
  }
}

// Valeurs prêtes à écrire dans les colonnes de la fiche (libellés QB : voir lib/qbNfl). Yards sans séparateur de milliers (tri des leaders).
export function qbSheetFields(d: EspnQbAutofill): Record<string, string> {
  const n = (v: string | null) => v == null ? null : String(v).replace(/,/g, '').replace('.', ',')
  const f: Record<string, string | null> = {
    stat_age: d.age != null ? `${d.age} ans` : null,
    stat_saison: d.experience,
    stat_matches: n(d.gamesPlayed),
    stat_points: n(d.yards),
    stat_passes: n(d.touchdowns),
    stat_rebonds: n(d.interceptions),
    stat_minutes: d.completion != null ? `${n(d.completion)} %` : null,
    stat_poste: n(d.rating),
    stat_autres: [
      d.rushYards != null ? `Au sol : ${n(d.rushYards)} yds, ${n(d.rushTd) ?? 0} TD` : null,
      d.qbr != null ? `QBR : ${n(d.qbr)}` : null,
    ].filter(Boolean).join(' · ') || null,
    stat_country: d.countryCode,
  }
  // Rookie drafté cette année : « Pick n°X » à la place de l'expérience.
  if (d.draft && d.draft.year === new Date().getFullYear()) f.stat_saison = `Pick n°${d.draft.pick}`
  return Object.fromEntries(Object.entries(f).filter(([, v]) => v != null)) as Record<string, string>
}

// ── Auto-remplissage fiche joueur (admin/player-sheets) ────────────────────
// Age, poste, nationalite, experience + stats moyennes de la derniere saison
// (regular season), en un minimum d'appels ESPN.

const ESPN_POSITION_TO_POSTE: Record<string, string> = {
  Guard: 'Meneur', Forward: 'Ailier', Center: 'Pivot',
}

// Un passage dans une equipe (saisons consecutives regroupees).
export interface TeamStint {
  slug: string
  abbr: string
  name: string
  logo: string | null
  logoDark: string | null
  from: string   // "2003-04"
  to: string     // "2009-10"
}

// Historique des equipes a partir des lignes de saison ESPN (categorie
// "averages") : chaque ligne porte teamSlug ; les lignes "Totals" d'un joueur
// echange en cours de saison n'ont pas de slug d'equipe valide (absentes du
// dictionnaire "teams") et sont ignorees.
export function buildTeamHistory(statsData: any, category = 'averages'): TeamStint[] {
  const teams = statsData?.teams || {}
  const avg = statsData?.categories?.find((c: any) => c.name === category)
  const stints: TeamStint[] = []
  for (const row of avg?.statistics || []) {
    const slug: string | undefined = row?.teamSlug
    const t = slug ? teams[slug] : null
    const label: string | undefined = row?.season?.displayName
    if (!slug || !t || !label) continue
    const last = stints[stints.length - 1]
    if (last && last.slug === slug) { last.to = label; continue }
    const logos: any[] = t.logos || []
    const pick = (rel: string) => logos.find(l => Array.isArray(l.rel) && l.rel.includes('default') && l.rel.includes(rel))?.href
    stints.push({
      slug, abbr: t.abbreviation || '', name: t.displayName || slug,
      logo: logos.find(l => l.rel?.includes('default') && !l.rel?.includes('dark'))?.href || pick('full') || null,
      logoDark: logos.find(l => l.rel?.includes('dark') && !l.rel?.includes('scoreboard'))?.href || null,
      from: label, to: label,
    })
  }
  return stints
}

export interface EspnPlayerAutofill {
  age: number | null
  // Devine large (Guard/Forward/Center) faute de granularite ESPN --
  // ne distingue pas Meneur/Arriere ni Ailier/Ailier Fort, l'admin ajuste au besoin.
  position: string | null
  countryCode: string | null
  experience: string | null
  season: string | null
  gamesPlayed: string | null
  minutes: string | null
  points: string | null
  rebounds: string | null
  assists: string | null
  teamHistory: TeamStint[]
}

function frenchifyExperience(displayExperience: string): string {
  const m = /^(\d+)/.exec(displayExperience)
  if (!m) return displayExperience
  const n = parseInt(m[1])
  return `${n === 1 ? '1re' : `${n}e`} saison NBA`
}

export async function fetchEspnPlayerAutofill(name: string, sportHint = 'nba'): Promise<EspnPlayerAutofill | null> {
  const found = await findEspnAthleteId(name, sportHint)
  if (!found) return null
  const { id, sport } = found
  const league = LEAGUE_MAP[sport] || 'nba'
  const espnSport = SPORT_MAP[sport] || 'basketball'

  const [athleteData, statsData] = await Promise.all([
    fetch(
      `https://site.web.api.espn.com/apis/common/v3/sports/${espnSport}/${league}/athletes/${id}`,
      { signal: AbortSignal.timeout(4000), next: { revalidate: 3600 } } as RequestInit
    ).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch(
      `https://site.web.api.espn.com/apis/common/v3/sports/${espnSport}/${league}/athletes/${id}/stats`,
      { signal: AbortSignal.timeout(4000), next: { revalidate: 3600 } } as RequestInit
    ).then(r => r.ok ? r.json() : null).catch(() => null),
  ])

  const athlete = athleteData?.athlete
  if (!athlete) return null

  const posName: string | undefined = athlete.position?.name
  const experience: string | null = athlete.displayExperience ? frenchifyExperience(athlete.displayExperience) : null

  let season: string | null = null
  let gamesPlayed: string | null = null, minutes: string | null = null
  let points: string | null = null, rebounds: string | null = null, assists: string | null = null
  const avg = statsData?.categories?.find((c: any) => c.name === 'averages')
  const last = avg?.statistics?.[avg.statistics.length - 1]
  if (last?.stats && Array.isArray(avg.labels)) {
    const idx = (label: string) => avg.labels.indexOf(label)
    const at = (label: string) => { const i = idx(label); return i >= 0 ? last.stats[i] ?? null : null }
    season = last.season?.displayName || null
    gamesPlayed = at('GP')
    minutes = at('MIN')
    rebounds = at('REB')
    assists = at('AST')
    points = at('PTS')
  }

  // citizenship est parfois absent (ex: Victor Wembanyama) alors que
  // displayBirthPlace ("Paris, France") est fiable -- on retombe sur le
  // dernier segment du lieu de naissance dans ce cas.
  let birthCountry: string | undefined = typeof athlete.displayBirthPlace === 'string'
    ? athlete.displayBirthPlace.split(',').pop()?.trim()
    : undefined
  // Lieu americain : ESPN donne "Milwaukee, WI" (code d'etat sur 2 lettres) ou
  // "Washington, D.C." au lieu du pays.
  if (birthCountry && (/^[A-Z]{2}$/.test(birthCountry) || /^D\.?C\.?$/i.test(birthCountry))) birthCountry = 'United States'
  const countryCode = espnCitizenshipToCode(athlete.citizenship) ?? espnCitizenshipToCode(birthCountry)

  return {
    age: athlete.age ?? null,
    position: posName ? (ESPN_POSITION_TO_POSTE[posName] || null) : null,
    countryCode,
    experience,
    season,
    gamesPlayed, minutes, points, rebounds, assists,
    teamHistory: buildTeamHistory(statsData),
  }
}
 