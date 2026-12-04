import type { SupabaseClient } from '@supabase/supabase-js'
import { resolveProfileBySlugParam } from '@/lib/resolveProfileSlug'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const memoire = new Map<string, { id: string | null; a: number }>()

// Les badges « vues de galerie » et le récapitulatif hebdomadaire comptent les chemins /galerie/<identifiant>. La barre d'adresse
// affichant le pseudo, une visite sur deux n'était pas comptée : le pseudo est remplacé par l'identifiant avant l'enregistrement.
export async function cheminVueGalerie(supabase: SupabaseClient, path: string): Promise<string> {
  const [, racine, segment, ...reste] = path.split('/')
  if (racine !== 'galerie' || !segment || UUID_RE.test(segment)) return path
  let connu = memoire.get(segment)
  if (!connu || Date.now() - connu.a > 10 * 60 * 1000) {
    const profil = await resolveProfileBySlugParam(supabase, segment)
    connu = { id: profil?.id ?? null, a: Date.now() }
    if (memoire.size >= 2000) memoire.clear()
    memoire.set(segment, connu)
  }
  return connu.id ? ['', 'galerie', connu.id, ...reste].join('/') : path
}
