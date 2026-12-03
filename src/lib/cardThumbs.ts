import type { SupabaseClient } from '@supabase/supabase-js'

// Ajoute la miniature (~520 px) aux cartes manuelles réellement affichées, en UNE requête par identifiant.
// La grille d'une page joueur chargeait les photos complètes (jusqu'à 650 Ko chacune) ; la photo complète reste dans `img` (lien, dédoublonnage, repli).
export async function withThumbs<T extends { id: string | number; source: string }>(sb: SupabaseClient, cards: T[]): Promise<(T & { thumb?: string })[]> {
  const ids = cards.filter(c => c.source === 'manuel').map(c => c.id)
  if (!ids.length) return cards
  const { data, error } = await sb.from('cartes_manuelles').select('id, image_recto_thumb').in('id', ids)
  if (error || !data) return cards   // sans miniature, la grille affiche la photo complète comme avant
  const byId = new Map(data.map((r: { id: string; image_recto_thumb: string | null }) => [r.id, r.image_recto_thumb]))
  return cards.map(c => ({ ...c, thumb: byId.get(String(c.id)) || undefined }))
}
