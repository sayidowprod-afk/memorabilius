// Tirage des cartes d'un pack (utilisé par le serveur). Séparé de la route pour pouvoir le simuler sur le contenu réel du pot.
import { BASE_ODDS, GUARANTEE_ODDS, MEMBER_SHARE, PITY_ODDS, PACK_CARDS, PACK_COMMONS, PACK_GUARANTEE, PACK_MAX_COMMONS, PITY_LIMIT, PLAYER_CAP_MIN, PLAYER_CAP_SHARE, type Rarity } from '@/lib/packs'

type Row = { entry_id: number; player_name: string; rarity: number }
export type DrawSource<T extends Row> = {
  rcount: Record<string, number>                              // nombre de cartes tirables par rareté
  card: (rarity: Rarity, index: number) => Promise<T | null>  // la carte à cette position dans la rareté
  playerCount: (rarity: Rarity, player: string) => Promise<number>
  owned: Set<number>
  members?: number                                            // nombre de cartes « Collectionneur » (0 dans un pack à thème)
  member?: (index: number) => Promise<T | null>
  rand: (max: number) => number                               // entier entre 0 et max - 1
}

// Rareté d'un emplacement qui exige au moins `min`, limitée aux raretés qui existent dans le pot
function pickRarity(odds: Record<number, number>, min: Rarity, have: (r: Rarity) => boolean, max: Rarity, rand: (m: number) => number): Rarity | null {
  const ok = ([1, 2, 3, 4, 5] as Rarity[]).filter(r => r >= min && r <= max && have(r))
  if (!ok.length) {
    for (let r = Math.min(min, max) - 1; r >= 1; r--) if (have(r as Rarity)) return r as Rarity   // plus rien d'aussi rare : la meilleure rareté en dessous
    for (let r = Math.max(min, max) + 1; r <= 5; r++) if (have(r as Rarity)) return r as Rarity   // sinon la plus proche au-dessus
    return null
  }
  const poids = ok.map(r => Math.round((odds[r] || 0) * 1000))
  const total = poids.reduce((s, p) => s + p, 0)
  if (!total) return ok[0]
  let x = rand(total)
  for (let i = 0; i < ok.length; i++) { x -= poids[i]; if (x < 0) return ok[i] }
  return ok[ok.length - 1]
}

// Une carte de cette rareté. Un joueur très présent dans le pot (un membre qui envoie des dizaines de photos du même) ne pèse pas
// plus que quelques cartes : sinon il sort sans arrêt. On retire une autre carte de LA MÊME rareté, les chances de rareté ne bougent pas.
async function pickCard<T extends Row>(src: DrawSource<T>, r: Rarity): Promise<T | null> {
  const total = src.rcount[String(r)] || 0
  const plafond = Math.max(PLAYER_CAP_MIN, Math.ceil(total * PLAYER_CAP_SHARE))
  let row: T | null = null
  for (let essai = 0; essai < 12; essai++) {
    const tiree: T | null = await src.card(r, src.rand(total || 1))
    if (!tiree) continue   // carte retirée depuis la dernière mise à jour : on en tire une autre
    row = tiree
    const n = await src.playerCount(r, row.player_name)
    if (n <= plafond || src.rand(n) < plafond) return row
  }
  return row
}

export async function drawPack<T extends Row>(src: DrawSource<T>, pity: number): Promise<T[]> {
  const garanti = pity >= PITY_LIMIT - 1
  // emplacements : 1 carte rare garantie (épique si la garantie « pity » est atteinte), au moins PACK_COMMONS communes, le reste suit les probabilités normales
  const slots: { min: Rarity; max: Rarity; odds: Record<number, number> }[] = [{ min: garanti ? 4 : PACK_GUARANTEE, max: 5, odds: garanti ? PITY_ODDS : GUARANTEE_ODDS }]
  for (let i = 0; i < PACK_COMMONS; i++) slots.push({ min: 1, max: 1, odds: BASE_ODDS })
  while (slots.length < PACK_CARDS) slots.push({ min: 1, max: 5, odds: BASE_ODDS })

  // trop de positions vides d'affilée : le pot n'est pas prêt. On abandonne vite (le pack est rendu) au lieu de dépasser le temps du serveur
  let vides = 0
  const lecture: DrawSource<T> = { ...src, card: async (r, k) => {
    const t = await src.card(r, k)
    if (t) vides = 0
    else if (++vides >= 30) throw new Error('le jeu est en cours de mise à jour')
    return t
  } }

  const taken = new Set<number>()
  const players = new Set<string>()   // jamais deux fois le même joueur dans un pack
  const usedHigh = new Set<number>()  // au plus 1 rare, 1 épique et 1 légendaire par pack
  const rows: T[] = []
  let commons = 0
  for (const m of slots) {
    // au plus PACK_MAX_COMMONS communes : au-delà, les emplacements libres sont tirés parmi les raretés supérieures
    const minR: Rarity = commons >= PACK_MAX_COMMONS && m.max > 1 ? (Math.max(m.min, 2) as Rarity) : m.min
    let r: Rarity | null = null
    for (let attempt = 0; attempt < 14; attempt++) {
      // la rareté est choisie une fois (rejouée seulement si aucune de ses cartes ne convient) : éviter les doublons ne change pas les chances
      if (attempt === 0 || attempt === 10) r = pickRarity(m.odds, minR, x => (src.rcount[String(x)] || 0) > 0 && !(x >= 3 && usedHigh.has(x)), m.max, src.rand)
      if (r == null) break
      // une partie des épiques sont des membres du site (carte « Collectionneur »)
      let row: T | null = r === 4 && src.members && src.member && src.rand(100) < MEMBER_SHARE ? await src.member(src.rand(src.members)) : null
      if (!row) row = await pickCard(lecture, r)
      if (row && src.owned.has(row.entry_id) && attempt < 9 && src.rand(100) < 80) continue   // déjà possédée : on retire, 4 fois sur 5
      const pk = row ? row.player_name.toLowerCase().replace(/[^a-z0-9]/g, '') : ''
      if (row && !taken.has(row.entry_id) && !players.has(pk)) { taken.add(row.entry_id); players.add(pk); rows.push(row); if (row.rarity === 1) commons++; if (row.rarity >= 3) usedHigh.add(row.rarity); break }
    }
  }
  return rows
}
