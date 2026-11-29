import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabaseServer'
import SortiesView, { type Row } from './SortiesView'

export const revalidate = 3600
export const metadata: Metadata = {
  title: 'Calendrier des sorties de cartes basket | Memorabilius',
  description: 'Les prochaines sorties de produits de cartes de basket (Panini, Topps…), mises à jour automatiquement chaque semaine.',
  alternates: { canonical: '/sorties' },
}

export default async function SortiesPage() {
  const supabase = createServerClient()
  const today = new Date()
  const from = new Date(today.getTime() - 7 * 86400000).toISOString().slice(0, 10)
  let res = (await supabase.from('card_releases').select('name, release_date, formats, source_url, set_id').gte('release_date', from).order('release_date').limit(200)) as { data: Row[] | null; error: unknown }
  // colonne set_id pas encore créée (migration) : on affiche quand même le calendrier, sans bouton checklist
  if (res.error) res = (await supabase.from('card_releases').select('name, release_date, formats, source_url').gte('release_date', from).order('release_date').limit(200)) as { data: Row[] | null; error: unknown }
  const rows: Row[] = res.error ? [] : (res.data ?? [])
  return <SortiesView rows={rows} todayIso={today.toISOString()} />
}
