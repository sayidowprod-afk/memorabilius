// Lecture d'une carte par Claude Haiku 5.5 (Anthropic) : même résultat que /api/scan-card, environ 4 fois moins cher que Gemini.
// Mesures (tests du 2026-12-15, 25 à 60 cartes) : avec recto + verso, ~0,84 erreur par carte, année juste 88 %, ~0,00023 $ par scan.
// Réglages importants : la réflexion doit être désactivée (sinon x2,5 de coût et réponses coupées), et le paramètre `temperature` est refusé par ce modèle.
// Activé seulement si SCAN_PROVIDER=haiku et ANTHROPIC_API_KEY sont définis ; en cas d'échec, l'appelant retombe sur le circuit habituel.

import { cleanVariation } from '@/lib/scanCatalog'

const MODEL = 'claude-haiku-5-5'

const PROMPT = `Expert en cartes de collection (sport US, soccer, TCG). Lis la carte. Une carte = image 1 (recto), éventuellement image 2 (verso). Le VERSO fait autorité pour l'année, la marque, la collection, le numéro de catalogue, le tirage, rc/auto/patch. Champs absents = vide.
- nom: joueur/personnage (plusieurs: séparés par " / "; carte équipe: nom de l'équipe).
- equipe: sports US: ville+surnom (Los Angeles Lakers); soccer: club (nation si Coupe du monde); vide si TCG.
- annee: année/saison imprimée au verso (copyright ©, saison, logo du set), sinon sur le recto. Basket/hockey/foot: saison sur deux ans (2023-24). Les sets récents existent (2024-25, 2025-26, 2026): ne suppose pas un set ancien. Si rien n'est lisible, déduis-la du design et du set connu.
- marque: fabricant (Panini, Topps, Upper Deck, Leaf, Pokémon...). collection: set sans la marque (Prizm, Select, Mosaic, Optic, Donruss, Hoops, Chronicles, National Treasures, Immaculate, Chrome, Bowman, Finest, Stadium Club...). "Panini Prizm" => marque Panini, collection Prizm.
- variation: INSERT et/ou PARALLÈLE, tels qu'imprimés ou visibles. Ne la laisse vide que si la carte est de base.
  1) INSERT = sous-ensemble nommé avec un TITRE imprimé: gros texte stylisé ou bandeau sur le recto, souvent répété en tête du verso ou près du numéro (ex "NBA Debut", "Net Marvels", "Express Lane"). Cherche ce titre EN PREMIER ; le nom du joueur, de l'équipe ou de la marque n'est pas un insert. Lis-le lettre par lettre, ne le remplace pas par un mot plus courant.
  2) PARALLÈLE = couleur du cadre/fond/bordure (vive ou inhabituelle pour la collection) ou effet de surface (holo, ice, cracked ice, wave, laser, scope, mojo, disco, refractor...). Écris couleur puis effet: "Purple", "Red Ice", "Blue Wave", "Silver Prizm" (ajoute "Prizm" pour les sets Panini qui l'impriment). 
  3) Les deux se combinent: "<Insert> <Parallèle>" (ex "Express Lane Silver Prizm"). Numéro de tirage /25 /49 /99 = parallèle numéroté: cherche sa couleur.
  Écritures courantes à reprendre si elles correspondent à ce que tu vois: Panini basket: Winter, Net Marvels, Season Ticket, Franchise Features, Modern Strokes, Artistry in Motion, Great X-Pectations, Haunted Hoops, Tribute, Express Lane, Winner Stays, Instant Impact, Arriving Now, Skyview, My House, Magicians, Double Exposure, Epic Performers, Jam Masters, Frequent Flyers, Deep Space, Renaissance Men, Rated Rookie, City Edition, Icon Edition, Signatures; parallèles Silver Prizm, Cracked Ice Prizm, Hyper Prizm, Holo, Green Laser, Mirror, Premium. Topps: Refractor, X-Fractor, Mojo Refractor, Rainbow Foil, Holo Foil, Rookie Code, Members Only, Breakthrough Baller. Upper Deck: Young Guns, UD Canvas, UD Portraits, Dazzlers, Retrospective Rookies, Silver Skates, Star Quest, Electric Court. N'utilise ces noms QUE s'ils correspondent à ce que tu lis; sinon écris le titre lu tel quel. Select: les niveaux Concourse/Premier Level/Field Level ne sont PAS une variation.
- num: tirage limité imprimé "/Y" ou "X/Y" (ex 042/99). card_number: numéro de catalogue au verso, sans # (ex 87). Ne pas les confondre.
- grade: "Raw", ou slab "PSA 10"/"BGS 9.5" (l'étiquette du slab est la source prioritaire).
- jeu: seulement carte à jouer: pokemon, mtg, yugioh, lorcana, onepiece. TCG: collection=extension, rarete, langue (FR/EN/JP...), card_number=numéro dans l'extension, rc/auto/patch=false.
- rc: logo RC/Rookie/1st Bowman/Young Guns. auto: signature ou "Auto" imprimé. patch: fenêtre tissu/jersey (pas estampé).
- Image à l'envers, sleeve, slab: lis normalement; plusieurs cartes: la plus centrale.
Réponds UNIQUEMENT par des lignes "champ: valeur", une par champ, et n'écris QUE les champs remplis (rc/auto/patch: "oui" seulement si vrai; grade seulement si slab). Champs possibles: nom, equipe, annee, marque, collection, variation, num, card_number, grade, jeu, rarete, langue, rc, auto, patch.`

const HINTS = `\n\nTITRES EBAY — INDICES PRIORITAIRES. Ces annonces correspondent visuellement à cette carte exacte. Règles :
- Copie la variation telle qu'écrite dans le titre (ex: "Silver Prizm", "Blue Hyper Prizm").
- Copie l'année telle qu'écrite (ex: "2023-24 Panini" => annee 2023-24).
- Titre avec "RC" ou "Rookie" => rc: oui. Avec "Auto" ou "Autograph" => auto: oui.
- Titre avec "/XX" ou "XX/XX" => num.
- Ces indices font autorité sauf contradiction flagrante avec l'image.
`

const STR_FIELDS = ['nom', 'equipe', 'annee', 'marque', 'collection', 'variation', 'num', 'card_number', 'jeu', 'rarete', 'langue'] as const

function parse(txt: string): Record<string, string | boolean> | null {
  const raw: Record<string, string> = {}
  for (const l of txt.split('\n')) {
    const m = l.match(/^\s*([a-z_]+)\s*:\s*(.*)$/i)
    if (m) raw[m[1].toLowerCase()] = m[2].trim()
  }
  if (!raw.nom && !raw.collection && !raw.marque) return null // rien de lisible : on laisse le circuit habituel reprendre
  const out: Record<string, string | boolean> = {}
  for (const f of STR_FIELDS) out[f] = raw[f] ?? ''
  out.grade = raw.grade || 'Raw'
  for (const f of ['rc', 'auto', 'patch']) out[f] = /^(oui|true)/i.test(raw[f] || '')
  return out
}

type Part = { type: string; [k: string]: unknown }
async function callHaiku(content: Part[], maxTokens: number): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return null
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, thinking: { type: 'disabled' }, messages: [{ role: 'user', content }] }),
        signal: AbortSignal.timeout(12000),
      })
      if (res.status === 429 || res.status === 529) { await new Promise(r => setTimeout(r, 1000 * (attempt + 1))); continue }
      if (!res.ok) { console.warn('scan Haiku: erreur', res.status); return null }
      const j = await res.json()
      return ((j.content ?? []) as { text?: string }[]).map(p => p.text ?? '').join('')
    }
  } catch (e) {
    console.warn('scan Haiku: échec', e instanceof Error ? e.message : e)
  }
  return null
}

// Nettoyage local de la variation lue (aucun accès à la base, aucun délai) : sans commentaire entre parenthèses, sans niveaux Select, sans phrases parasites.
// Mesures du 2026-12-16 : le rattachement au catalogue (collection / variations du joueur) n'a rien apporté de plus que le prompt et coûtait ~0,3 s : retiré.
// Le nom de la collection est imprimé au verso, l'IA le lit directement.
export function cleanScan(card: Record<string, string | boolean>): Record<string, string | boolean> {
  return card.variation ? { ...card, variation: cleanVariation(String(card.variation)) } : card
}

const img = (data: string) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })

export async function scanWithHaiku(
  imageBase64: string,
  imageBase64Verso: string | undefined,
  ebayHints: unknown,
): Promise<Record<string, string | boolean> | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null
  let prompt = PROMPT
  if (Array.isArray(ebayHints) && ebayHints.length > 0) {
    prompt += HINTS + ebayHints.slice(0, 5).map((t: string, i: number) => `${i + 1}. "${t}"`).join('\n')
  }
  const txt = await callHaiku([img(imageBase64), ...(imageBase64Verso ? [img(imageBase64Verso)] : []), { type: 'text', text: prompt }], 450)
  return txt ? parse(txt) : null
}
