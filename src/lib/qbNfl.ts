// Fiches joueurs « QB NFL » (admin/player-sheets) : un quarterback par franchise, rangés par conférence.
// Les fiches sont enregistrées dans player_sheets avec team_abbr = 'QB-AFC' ou 'QB-NFC' (aucune collision avec les sigles NBA) ;
// la franchise de chaque QB est retrouvée ici à partir de son nom.
import { SPORTS_TEAMS } from '@/lib/sportsTeams'

export const QB_GROUPS = [
  {
    abbr: 'QB-AFC', name: 'QB AFC', color: '#c8102e',
    qbs: [
      ['Patrick Mahomes', 'KC'], ['Josh Allen', 'BUF'], ['Joe Burrow', 'CIN'], ['Lamar Jackson', 'BAL'],
      ['Drake Maye', 'NE'], ['Justin Herbert', 'LAC'], ['Bo Nix', 'DEN'], ['C.J. Stroud', 'HOU'],
      ['Cam Ward', 'TEN'], ['Fernando Mendoza', 'LV'], ['Trevor Lawrence', 'JAX'], ['Shedeur Sanders', 'CLE'],
      ['Anthony Richardson', 'IND'], ['Malik Willis', 'MIA'], ['Geno Smith', 'NYJ'], ['Mason Rudolph', 'PIT'],
    ],
  },
  {
    abbr: 'QB-NFC', name: 'QB NFC', color: '#013369',
    qbs: [
      ['Jayden Daniels', 'WSH'], ['Caleb Williams', 'CHI'], ['Jalen Hurts', 'PHI'], ['Jaxson Dart', 'NYG'],
      ['Jordan Love', 'GB'], ['Brock Purdy', 'SF'], ['Matthew Stafford', 'LAR'], ['Baker Mayfield', 'TB'],
      ['Dak Prescott', 'DAL'], ['Jared Goff', 'DET'], ['Bryce Young', 'CAR'], ['Sam Darnold', 'SEA'],
      ['Michael Penix Jr.', 'ATL'], ['Tyler Shough', 'NO'], ['Kirk Cousins', 'MIN'], ['Carson Beck', 'ARI'],
    ],
  },
] as const

export const isQbGroup = (abbr: string | null | undefined) => !!abbr && abbr.startsWith('QB-')
export const sheetSport = (abbr: string | null | undefined): 'nba' | 'nfl' => isQbGroup(abbr) ? 'nfl' : 'nba'

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

export function qbNflTeam(playerName: string | null | undefined) {
  const k = key(playerName || '')
  for (const g of QB_GROUPS) {
    const hit = g.qbs.find(([n]) => key(n) === k)
    if (hit) return SPORTS_TEAMS.find(t => t.sport === 'nfl' && t.abbr === hit[1]) ?? null
  }
  return null
}

// « Équipe » d'une page de fiches : franchise NBA, ou conférence de QB (avec, pour une fiche donnée, la franchise NFL du joueur).
export function sheetTeam(abbr: string, playerName?: string | null): { id: string; name: string; color: string } | null {
  const group = QB_GROUPS.find(g => g.abbr === abbr)
  if (!group) return SPORTS_TEAMS.find(t => t.sport === 'nba' && t.abbr === abbr) ?? null
  const t = qbNflTeam(playerName)
  return t ? { id: t.id, name: t.name, color: group.color } : { id: '', name: group.name, color: group.color }
}

// Description absente, en anglais ou sans accents : à régénérer.
export const badProfile = (t: string | null | undefined) => !t || !/[éèêàùçîô]/i.test(t) || /\b(the|with|and|of)\b/i.test(t)

// Description automatique des premières fiches QB (retirée) : on ne l'affiche plus, les notes écrites à la main restent.
export const qbNotes = (t: string | null | undefined) => /^\s*style de jeu\s*:/i.test(t || '') ? '' : (t || '')

// Colonnes de statistiques de player_sheets : mêmes colonnes pour les deux sports, libellés différents.
export const STAT_LABELS = {
  nba: { stat_points: 'Points', stat_rebonds: 'Rebonds', stat_passes: 'Passes', stat_matches: 'Matchs', stat_minutes: 'Min / match' },
  nfl: { stat_points: 'Yards', stat_passes: 'Touchdowns', stat_rebonds: 'Interceptions', stat_minutes: '% complétion', stat_poste: 'Rating', stat_matches: 'Matchs' },
} as const
