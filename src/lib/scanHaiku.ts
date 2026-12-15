// Lecture d'une carte par Claude Haiku 5.5 (Anthropic) : même résultat que /api/scan-card, environ 4 fois moins cher que Gemini.
// Mesures (tests du 2026-12-15, 25 à 60 cartes) : avec recto + verso, ~0,84 erreur par carte, année juste 88 %, ~0,00023 $ par scan.
// Réglages importants : la réflexion doit être désactivée (sinon x2,5 de coût et réponses coupées), et le paramètre `temperature` est refusé par ce modèle.
// Activé seulement si SCAN_PROVIDER=haiku et ANTHROPIC_API_KEY sont définis ; en cas d'échec, l'appelant retombe sur le circuit habituel.

const MODEL = 'claude-haiku-5-5'

const PROMPT = `Expert en cartes de collection (sport US, soccer, TCG). Lis la carte. Une carte = image 1 (recto), éventuellement image 2 (verso). Le VERSO fait autorité pour l'année, la marque, la collection, le numéro de catalogue, le tirage, rc/auto/patch. Champs absents = vide.
- nom: joueur/personnage (plusieurs: séparés par " / "; carte équipe: nom de l'équipe).
- equipe: sports US: ville+surnom (Los Angeles Lakers); soccer: club (nation si Coupe du monde); vide si TCG.
- annee: année/saison imprimée au verso (copyright ©, saison, logo du set), sinon sur le recto. Basket/hockey/foot: saison sur deux ans (2023-24). Les sets récents existent (2024-25, 2025-26, 2026): ne suppose pas un set ancien. Si rien n'est lisible, déduis-la du design et du set connu.
- marque: fabricant (Panini, Topps, Upper Deck, Leaf, Pokémon...). collection: set sans la marque (Prizm, Select, Mosaic, Optic, Donruss, Hoops, Chronicles, National Treasures, Immaculate, Chrome, Bowman, Finest, Stadium Club...). "Panini Prizm" => marque Panini, collection Prizm.
- variation: parallèle/variante EXACTE imprimée. Panini: effet/couleur + set (Silver Prizm, Blue Mosaic, Holo Hoops). Insert: lis le nom imprimé (Stained Glass, Kaboom). Topps/Bowman: Refractor si miroir irisé. Select: les niveaux Concourse/Premier Level/Field Level ne sont PAS une variation. Vide si base.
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

export async function scanWithHaiku(
  imageBase64: string,
  imageBase64Verso: string | undefined,
  ebayHints: unknown,
): Promise<Record<string, string | boolean> | null> {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return null
  let prompt = PROMPT
  if (Array.isArray(ebayHints) && ebayHints.length > 0) {
    prompt += HINTS + ebayHints.slice(0, 5).map((t: string, i: number) => `${i + 1}. "${t}"`).join('\n')
  }
  const img = (data: string) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })
  const content = [img(imageBase64), ...(imageBase64Verso ? [img(imageBase64Verso)] : []), { type: 'text', text: prompt }]
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: MODEL, max_tokens: 700, thinking: { type: 'disabled' }, messages: [{ role: 'user', content }] }),
        signal: AbortSignal.timeout(12000),
      })
      if (res.status === 429 || res.status === 529) { await new Promise(r => setTimeout(r, 1000 * (attempt + 1))); continue }
      if (!res.ok) { console.warn('scan Haiku: erreur', res.status); return null }
      const j = await res.json()
      const txt = ((j.content ?? []) as { text?: string }[]).map(p => p.text ?? '').join('')
      return parse(txt)
    }
  } catch (e) {
    console.warn('scan Haiku: échec', e instanceof Error ? e.message : e)
  }
  return null
}
