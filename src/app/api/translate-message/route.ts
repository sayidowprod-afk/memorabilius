import { NextRequest, NextResponse } from 'next/server'
import { createServerServiceClient } from '@/lib/supabaseServer'
import { rateLimited } from '@/lib/publicRateLimit'

export const maxDuration = 20

const admin = createServerServiceClient()
// Traduction d'un court message : le modèle « flash-lite » suffit et coûte nettement moins que « flash » (la lecture des cartes par IA, elle, n'est pas concernée).
// (le « 2.5 flash-lite » n'est plus proposé ; le 3.5 ne réfléchit pas par défaut et refuse thinkingBudget : ne pas le rajouter)
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'
const LANGS: Record<string, string> = { fr: 'français', en: 'anglais', de: 'allemand', es: 'espagnol', it: 'italien' }

// Détection grossière de la langue, sans appel IA : mots courants propres à chaque langue (les mots communs à plusieurs langues sont exclus).
// On ne conclut que si une langue domine nettement (au moins 3 mots reconnus et au moins le double de la deuxième) ; sinon on laisse le modèle traduire.
const STOP: Record<string, Set<string>> = {
  fr: new Set('les des du est pas pour qui dans avec je nous vous ils sur aux cette mais donc ne plus tout bonjour merci salut très aussi suis ai cartes ou'.split(' ')),
  en: new Set('the and are you your for with that this have has not but what can will from they we of to it is hello thanks please'.split(' ')),
  de: new Set('der die das und ist nicht ich du sie wir ihr mit für von zu auf ein eine den dem aber auch noch wie was hallo danke bitte'.split(' ')),
  es: new Set('los las por para del su mi tu yo nosotros pero muy hola gracias está tengo'.split(' ')),
  it: new Set('gli per suo mio tuo io noi ma molto ciao grazie sono ho è'.split(' ')),
}
function dominantLang(text: string): string | null {
  const words = text.toLowerCase().match(/[a-zàâäçéèêëîïôöùûüœñáíóúì']+/g) || []
  const score: Record<string, number> = {}
  for (const w of words) for (const [l, set] of Object.entries(STOP)) if (set.has(w)) score[l] = (score[l] || 0) + 1
  const ranked = Object.entries(score).sort((a, b) => b[1] - a[1])
  if (!ranked.length || ranked[0][1] < 3) return null
  return ranked[0][1] >= 2 * (ranked[1]?.[1] || 0) ? ranked[0][0] : null
}
// petite mémoire (par instance du serveur) : le même message demandé plusieurs fois n'est traduit qu'une fois
const CACHE = new Map<string, string>()

// POST { text, target } : traduit UN message reçu dans la langue du membre (sans rien enregistrer). Membre connecté uniquement, avec une limite d'usage.
export async function POST(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: { user } } = await admin.auth.getUser(token)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (rateLimited(req, 'translate-message', 40, 60 * 60 * 1000)) return NextResponse.json({ error: 'Trop de traductions : réessaie plus tard.' }, { status: 429 })

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Traduction indisponible' }, { status: 503 })
  const body = await req.json().catch(() => ({}))
  const text = String(body?.text || '').trim().slice(0, 1500)
  const target = LANGS[String(body?.target)] ? String(body.target) : 'fr'
  if (text.length < 2) return NextResponse.json({ error: 'Message vide' }, { status: 400 })
  // déjà dans la langue du membre : aucun appel au modèle
  if (dominantLang(text) === target) return NextResponse.json({ text, same: true })
  const ckey = target + '|' + text
  const hit = CACHE.get(ckey)
  if (hit) return NextResponse.json({ text: hit })

  const prompt = 'Traduis ce message d’un collectionneur de cartes en ' + LANGS[target] + '. Réponds UNIQUEMENT avec la traduction, sans commentaire ni guillemets. Garde tels quels les noms de joueurs, d’équipes, de sets, les prix, les liens et les émojis. Si le message est déjà en ' + LANGS[target] + ', renvoie-le identique.\n\nMessage :\n' + text
  try {
    const r = await fetch(GEMINI_URL + '?key=' + apiKey, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.1, maxOutputTokens: 1200 } }),
    })
    if (!r.ok) return NextResponse.json({ error: 'Traduction indisponible' }, { status: 502 })
    const d = await r.json()
    const out = String(d?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim()
    if (!out) return NextResponse.json({ error: 'Traduction vide' }, { status: 502 })
    if (CACHE.size >= 300) CACHE.delete(CACHE.keys().next().value as string)
    CACHE.set(ckey, out)
    return NextResponse.json({ text: out })
  } catch { return NextResponse.json({ error: 'Traduction indisponible' }, { status: 502 }) }
}
